/**
 * The invoice calculation (E01-E11, G01-G04, V01). Pure: parsed files and answers in, a
 * PartResult out. No rounding of intermediate values; only V01 (a whole-number field) is rounded.
 */
import tenyezok from "../shared/data/emisszios_tenyezok.json";
import type {
  Anomaly,
  Answers,
  FieldId,
  FieldResult,
  InputFile,
  PartResult,
  Question,
  Source,
} from "../shared/types";
import {
  dayNum,
  dayParts,
  fuelClass,
  monthFromName,
  parseFuelRows,
  parsePb,
  parseSolar,
  parsePeriod,
  parseUtility,
  quarterFromName,
  type FuelClass,
  type RawDoc,
  type UtilityKind,
} from "./parse";
import { aiReadOf } from "./ai";
import { ocrGroup, ocrNote } from "../ocr/store";
import { fmt, tr, type SzKey, type SzLang } from "./strings";

const T = tenyezok.tenyezok;
const A = tenyezok.atvaltasok;
const YEAR = 2025;
const Y0 = dayNum(YEAR, 1, 1);
const Y1 = dayNum(YEAR, 12, 31);

const qid = {
  scan: (file: string) => `szamlak.scan.${file}`,
  scanBenzin: (group: string) => `szamlak.scanbenzin.${group}`,
  gap: (kind: string, start: string) => `szamlak.hianyzo.${kind}.${start}`,
  arbevetel: "szamlak.arbevetel",
};

type Ctx = {
  lang: SzLang;
  answers: Answers;
  anomalies: Anomaly[];
  questions: Question[];
  t: (key: SzKey, vars?: Record<string, string | number>) => string;
};

/** What one source of energy (or water) adds up to. `pending`: an unanswered question blocks it. */
type Series = { total: number; sources: Source[]; pending: boolean };

const numAnswer = (ctx: Ctx, id: string): number | null => {
  const a = ctx.answers[id];
  return typeof a === "number" && Number.isFinite(a) ? a : null;
};

/** The invoice line that proves renewable power (guarantee of origin), or null. */
export function findGreenLine(text: string): string | null {
  const re = /származási\s+garanci|zöld\s*áram|zöldáram|megújuló\s+forrásból|\bGO\s+tanúsítvány/i;
  const line = text
    .replace(/[\u00a0\u202f]/g, " ")
    .split("\n")
    .find((l) => re.test(l));
  return line ? line.trim() : null;
}

/** A guarantee-of-origin certificate (not an invoice), e.g. szarmazasi_garancia_igazolas_2025.pdf. */
export function isGoCertificate(f: { path: string; text?: string }): boolean {
  if (/garancia|igazolas/i.test(f.path) && !/szamla/i.test(f.path.split("/").pop() ?? "")) return true;
  const t = f.text ?? "";
  return /^\s*Igazolás\b/im.test(t) && findGreenLine(t) !== null && !/számla\s+sorszáma/i.test(t);
}

// ---------- periods and months ----------

type Piece = {
  file: string;
  start: number;
  end: number;
  /** Quantity of the whole period in the base unit. */
  qty: number;
  open: number | null;
  close: number | null;
  heat: number | null;
  where: string;
  correctedBy?: string;
};

const share = (p: { start: number; end: number }) => {
  const total = p.end - p.start + 1;
  const inside = Math.max(0, Math.min(p.end, Y1) - Math.max(p.start, Y0) + 1);
  return total > 0 ? inside / total : 0;
};

const fmtDay = (n: number) => {
  const { y, m, d } = dayParts(n);
  return `${y}.${String(m).padStart(2, "0")}.${String(d).padStart(2, "0")}.`;
};
const periodText = (p: { start: number; end: number }) => `${fmtDay(p.start)} – ${fmtDay(p.end)}`;

/** Which months of the year a [start, end] period touches (1-12). */
const monthsOf = (p: { start: number; end: number }): number[] => {
  const out: number[] = [];
  for (let m = 1; m <= 12; m++) {
    const a = dayNum(YEAR, m, 1);
    const b = dayNum(YEAR, m + 1, 1) - 1;
    if (p.start <= b && p.end >= a) out.push(m);
  }
  return out;
};

const gapsOf = (covered: Set<number>): Array<[number, number]> => {
  const gaps: Array<[number, number]> = [];
  let from: number | null = null;
  for (let m = 1; m <= 13; m++) {
    const miss = m <= 12 && !covered.has(m);
    if (miss && from === null) from = m;
    if (!miss && from !== null) {
      gaps.push([from, m - 1]);
      from = null;
    }
  }
  return gaps;
};

const rangeText = (ctx: Ctx, m1: number, m2: number) =>
  m1 === m2
    ? ctx.t("range.one", { y: YEAR, m1: ctx.t(`month.${m1}` as SzKey) })
    : ctx.t("range.many", {
        y: YEAR,
        m1: ctx.t(`month.${m1}` as SzKey),
        m2: ctx.t(`month.${m2}` as SzKey),
      });

const monthStart = (m: number) => dayNum(YEAR, m, 1);
const monthEnd = (m: number) => dayNum(YEAR, m + 1, 1) - 1;

// ---------- utility invoices: electricity, gas, district heat, water ----------

const WHAT: Record<UtilityKind, SzKey> = {
  villamos: "what.villamos",
  foldgaz: "what.foldgaz",
  tavho: "what.tavho",
  viz: "what.viz",
};
const UNIT: Record<UtilityKind, string> = {
  villamos: "kWh",
  foldgaz: "kWh",
  tavho: "kWh",
  viz: "m³",
};

function utilitySeries(
  kind: UtilityKind,
  files: InputFile[],
  ctx: Ctx,
  fields: FieldId[],
): { series: Series; present: boolean; pieces: Piece[] } {
  // A guarantee-of-origin certificate is not an invoice: it only marks the power as renewable.
  const own = files.filter((f) => f.kind === kind && !isGoCertificate(f));
  const unit = UNIT[kind];
  const what = ctx.t(WHAT[kind]);
  const sources: Source[] = [];
  let pending = false;
  const docs: RawDoc[] = [];
  const aiLine = new Map<string, string>();

  // Scanned documents (images, or a PDF without text layer): ask for the number.
  const scans: Array<
    | { file: InputFile; start: number; end: number; unreadable?: boolean }
    | { file: InputFile; start: null; end: null; unreadable?: boolean }
  > = [];
  for (const f of own) {
    const hasText = !f.isImage && (f.text ?? "").trim().length > 0;
    if (hasText) {
      const d = parseUtility(f);
      // The model read it (user agreed, code checked): usable, but flagged for the user's eye.
      const ai = d && !d.isCorrection && d.qty === null ? aiReadOf(f) : null;
      const mo0 = monthFromName(f.name);
      const aiPeriod =
        ai?.period ??
        d?.period ??
        (mo0 ? { start: monthStart(mo0.m), end: monthEnd(mo0.m) } : null);
      if (d && ai && aiPeriod) {
        d.qty = ai.qty;
        d.period = aiPeriod;
        d.line = ctx.t("src.ai", { qty: fmt(ctx.lang, ai.printed, 3), unit: ai.unit });
        ctx.anomalies.push({
          code: "SZKENNELT_DOKUMENTUM",
          message: ctx.t("an.ai", { file: f.name }),
          file: f.path,
          fields,
        });
        aiLine.set(f.path, d.line);
        docs.push(d);
      } else if (d && !d.isCorrection && d.qty === null) {
        // A text we cannot read a quantity from (unknown layout): never a silent 0, ask for it.
        const mo = monthFromName(f.name);
        const start = d.period?.start ?? (mo ? monthStart(mo.m) : null);
        const end = d.period?.end ?? (mo ? monthEnd(mo.m) : null);
        scans.push(
          start !== null && end !== null
            ? { file: f, start, end, unreadable: true }
            : { file: f, start: null, end: null, unreadable: true },
        );
      } else if (d) docs.push(d);
      continue;
    }
    if (!f.isImage && f.text === undefined) continue; // unreadable, nothing to say about it
    const mo = monthFromName(f.name);
    const qu = quarterFromName(f.name);
    // A scanned invoice the model read (user agreed, code checked): usable, flagged for the user.
    const aiImg = aiReadOf(f);
    const imgPeriod =
      aiImg?.period ?? (mo ? { start: monthStart(mo.m), end: monthEnd(mo.m) } : null);
    if (aiImg && imgPeriod) {
      const line = ctx.t("src.ai.img", { qty: fmt(ctx.lang, aiImg.printed, 3), unit: aiImg.unit });
      ctx.anomalies.push({
        code: "SZKENNELT_DOKUMENTUM",
        message: ctx.t("an.ai.img", { file: f.name }),
        file: f.path,
        fields,
      });
      aiLine.set(f.path, line);
      docs.push({
        file: f.path,
        kind,
        period: imgPeriod,
        qty: aiImg.qty,
        unitUsed: kind === "viz" ? "m3" : "kWh",
        open: null,
        close: null,
        heat: null,
        invoiceNo: null,
        isCorrection: false,
        correctedNo: null,
        correctedQty: null,
        diffQty: null,
        line,
      });
      continue;
    }
    if (mo) scans.push({ file: f, start: monthStart(mo.m), end: monthEnd(mo.m) });
    else if (qu) scans.push({ file: f, start: monthStart(qu.q * 3 - 2), end: monthEnd(qu.q * 3) });
    else scans.push({ file: f, start: null, end: null });
  }

  const normal = docs.filter((d) => !d.isCorrection);
  const corrections = docs.filter((d) => d.isCorrection);
  const pieces: Piece[] = [];
  for (const d of normal) {
    if (!d.period || d.qty === null) continue;
    pieces.push({
      file: d.file,
      start: d.period.start,
      end: d.period.end,
      qty: d.qty,
      open: d.open,
      close: d.close,
      heat: d.heat,
      where: d.line,
    });
    if (d.unitUsed === "MJ" || d.unitUsed === "m3-hoertek")
      ctx.anomalies.push({
        code: "MERTEKEGYSEG_MJ",
        message: ctx.t("an.mj", { file: d.file }),
        file: d.file,
        fields,
      });
    if (d.unitUsed === "GJ")
      ctx.anomalies.push({
        code: "MERTEKEGYSEG_GJ",
        message: ctx.t("an.gj", { file: d.file }),
        file: d.file,
        fields,
      });
  }

  // Corrections: the corrected quantity replaces the original, the two are never added.
  for (const c of corrections) {
    if (!c.period) continue;
    const orig =
      pieces.find(
        (p) => c.correctedNo && normal.find((n) => n.file === p.file)?.invoiceNo === c.correctedNo,
      ) ?? pieces.find((p) => p.start === c.period!.start && p.end === c.period!.end);
    let qty = c.correctedQty;
    if (qty === null && orig && c.diffQty !== null) qty = orig.qty + c.diffQty;
    if (qty === null) continue;
    if (orig) {
      orig.qty = qty;
      orig.correctedBy = c.file;
      orig.where += ` | ${ctx.t("src.corrected", { qty: fmt(ctx.lang, qty, 3), unit })}`;
    } else {
      pieces.push({
        file: c.file,
        start: c.period.start,
        end: c.period.end,
        qty,
        open: null,
        close: null,
        heat: null,
        where: c.line,
      });
    }
    ctx.anomalies.push({
      code: "HELYESBITO_SZAMLA",
      message: ctx.t("an.helyesbito", {
        period: rangeFromPeriod(ctx, c.period),
        what,
        file: c.file,
      }),
      file: c.file,
      fields,
    });
    sources.push({
      file: c.file,
      where: ctx.t("src.corrected", { qty: fmt(ctx.lang, qty, 3), unit }),
    });
  }

  // Scans: the typed number counts, the month is covered.
  const extra: Piece[] = [];
  for (const s of scans) {
    const id = qid.scan(s.file.path);
    const key: SzKey =
      kind === "villamos" || kind === "foldgaz" || kind === "viz"
        ? `q.scan.${kind}`
        : "q.scan.generic";
    ctx.questions.push({
      id,
      text: s.unreadable
        ? ctx.t("q.unreadable", { file: s.file.name, unit })
        : ctx.t(key, { file: scanLabel(ctx, s.file.name) }),
      type: "szam",
      fields,
      ...(s.unreadable ? {} : { imageFile: s.file.path }),
    });
    if (!s.unreadable)
      ctx.anomalies.push({
        code: "SZKENNELT_DOKUMENTUM",
        message: ctx.t("an.szkennelt", { file: s.file.name }),
        file: s.file.path,
        fields,
      });
    const a = numAnswer(ctx, id);
    if (a === null) {
      pending = true;
      // The period is still covered: the question is the open item, not a "missing invoice".
      if (s.start !== null)
        extra.push({
          file: s.file.path,
          start: s.start,
          end: s.end,
          qty: 0,
          open: null,
          close: null,
          heat: null,
          where: "",
        });
    } else {
      extra.push({
        file: s.file.path,
        start: s.start ?? Y0,
        end: s.end ?? Y0,
        qty: a,
        open: null,
        close: null,
        heat: null,
        where: ctx.t("src.scan", { qty: fmt(ctx.lang, a, 3), unit }),
      });
      sources.push({
        file: s.file.path,
        where: ctx.t("src.scan", { qty: fmt(ctx.lang, a, 3), unit }),
      });
    }
  }

  const present = own.length > 0;
  let total = 0;

  for (const p of pieces) {
    const sh = share(p);
    if (sh <= 0) continue;
    const part = p.qty * sh;
    total += part;
    const per = periodText(p);
    const aiNote = aiLine.get(p.file);
    sources.push({
      file: p.file,
      where:
        (aiNote ? `${aiNote} | ` : "") +
        (sh < 1
          ? ctx.t("src.share", {
              period: per,
              qty: fmt(ctx.lang, p.qty, 3),
              unit,
              part: fmt(ctx.lang, part, 3),
            })
          : ctx.t("src.utility", { period: per, qty: fmt(ctx.lang, p.qty, 3), unit }) +
            (p.correctedBy
              ? ` (${ctx.t("src.corrected", { qty: fmt(ctx.lang, p.qty, 3), unit })})`
              : "")),
    });
    if (sh < 1)
      ctx.anomalies.push({
        code: "IDOSZAK_ATNYULIK",
        message: ctx.t("an.atnyulik", {
          file: p.file,
          period: per,
          share: fmt(ctx.lang, sh * 100, 1),
        }),
        file: p.file,
        fields,
      });
  }
  for (const e of extra) if (e.qty) total += e.qty;

  // Missing months: bridge from the neighbouring meter readings, otherwise ask.
  if (present) {
    const covered = new Set<number>();
    for (const p of [...pieces, ...extra])
      for (const m of monthsOf(p)) if (share(p) > 0 || p.qty === 0) covered.add(m);
    for (const [m1, m2] of gapsOf(covered)) {
      const gs = monthStart(m1);
      const ge = monthEnd(m2);
      const range = rangeText(ctx, m1, m2);
      const prev = [...pieces]
        .filter((p) => p.end < gs && p.close !== null)
        .sort((a, b) => b.end - a.end)[0];
      const next = [...pieces]
        .filter((p) => p.start > ge && p.open !== null)
        .sort((a, b) => a.start - b.start)[0];
      let bridged: number | null = null;
      let how = "";
      if (
        prev &&
        next &&
        prev.end === gs - 1 &&
        next.start === ge + 1 &&
        next.open! >= prev.close!
      ) {
        const diff = next.open! - prev.close!;
        if (kind === "foldgaz") {
          const heats = [prev.heat, next.heat].filter((h): h is number => h !== null);
          if (heats.length) {
            const heat = heats.reduce((a, b) => a + b, 0) / heats.length;
            bridged = (diff * heat) / A.MJ_per_kWh;
            how = ctx.t("src.bridge.gas", {
              diff: fmt(ctx.lang, diff, 3),
              heat: fmt(ctx.lang, heat, 2),
              qty: fmt(ctx.lang, bridged, 3),
            });
          }
        } else {
          bridged = diff;
          how = ctx.t("src.bridge", {
            open: fmt(ctx.lang, next.open!, 0),
            close: fmt(ctx.lang, prev.close!, 0),
            diff: fmt(ctx.lang, diff, 3),
            unit,
          });
        }
      }
      if (bridged !== null && prev && next) {
        total += bridged;
        sources.push(
          { file: next.file, where: `${range}: ${how}` },
          { file: prev.file, where: `${range}: ${how}` },
        );
        ctx.anomalies.push({
          code: "HIANYZO_SZAMLA",
          message: ctx.t("an.hianyzo.bridged", {
            range,
            what,
            qty: fmt(ctx.lang, bridged, 3),
            unit,
          }),
          fields,
        });
        continue;
      }
      const id = qid.gap(kind, `${YEAR}-${String(m1).padStart(2, "0")}`);
      ctx.questions.push({
        id,
        text: ctx.t(`q.gap.${kind}` as SzKey, { range }),
        type: "szam",
        fields,
        hint: ctx.t("q.gap.hint"),
      });
      ctx.anomalies.push({
        code: "HIANYZO_SZAMLA",
        message: ctx.t("an.hianyzo.ask", { range, what }),
        fields,
      });
      const a = numAnswer(ctx, id);
      if (a === null) pending = true;
      else {
        total += a;
        sources.push({
          file: "-",
          where: `${range}: ${ctx.t("src.gap", { qty: fmt(ctx.lang, a, 3), unit })}`,
        });
      }
    }
  }

  if (!present) sources.push({ file: "-", where: ctx.t("src.none") });
  return { series: { total, sources, pending }, present, pieces: [...pieces, ...extra] };
}

/** "2025. augusztus, 1. oldal" from a scan's file name; the plain name if it has no month. */
function scanLabel(ctx: Ctx, name: string): string {
  const mo = monthFromName(name);
  if (!mo) return name;
  const page = /(\d+)\.\s*oldal/i.exec(name)?.[1];
  const range = rangeText(ctx, mo.m, mo.m);
  return page ? ctx.t("scan.label", { range, page }) : range;
}

function rangeFromPeriod(ctx: Ctx, p: { start: number; end: number }) {
  const ms = monthsOf(p);
  return ms.length ? rangeText(ctx, ms[0]!, ms[ms.length - 1]!) : periodText(p);
}

// ---------- fuel card statements ----------

type Fuel = Record<FuelClass, number>;
const PRODUCT: Record<FuelClass, string> = { gazolaj: "gázolaj", benzin: "benzin", lpg: "LPG" };

function fuelSeries(files: InputFile[], ctx: Ctx, fields: FieldId[]) {
  const own = files.filter((f) => f.kind === "uzemanyag");
  const liters: Fuel = { gazolaj: 0, benzin: 0, lpg: 0 };
  const sources: Record<FuelClass, Source[]> = { gazolaj: [], benzin: [], lpg: [] };
  let pending = false;
  const covered = new Set<number>();
  const monthly: Record<number, number> = {}; // litres of fuel per month, for the outlier check
  const petrolAsked = new Set<string>(); // one petrol question per scanned statement

  for (const f of own) {
    const hasText = !f.isImage && (f.text ?? "").trim().length > 0;
    const mo = monthFromName(f.name);
    if (!hasText) {
      if (!f.isImage && f.text === undefined) continue;
      const id = qid.scan(f.path);
      ctx.questions.push({
        id,
        text: ctx.t("q.scan", { file: scanLabel(ctx, f.name) }),
        type: "szam",
        fields,
        imageFile: f.path,
        hint: ctx.t("q.scan.hint"),
      });
      ctx.anomalies.push({
        code: "SZKENNELT_DOKUMENTUM",
        message: ctx.t("an.szkennelt", { file: f.name }),
        file: f.path,
        fields,
      });
      if (mo) covered.add(mo.m);
      const a = numAnswer(ctx, id);
      if (a === null) pending = true;
      else {
        liters.gazolaj += a;
        if (mo) monthly[mo.m] = (monthly[mo.m] ?? 0) + a;
        const note = ocrNote(f.path, a);
        sources.gazolaj.push({
          file: f.path,
          where: note
            ? ctx.t("src.scan.ocr", {
                ok: note.checked,
                n: note.total,
                qty: fmt(ctx.lang, a, 2),
                unit: "l",
              })
            : ctx.t("src.scan", { qty: fmt(ctx.lang, a, 2), unit: "l" }),
        });
      }
      // The scanned statement can hold petrol lines too (other fleet cars). The diesel question
      // reads diesel only, so petrol gets its own number, asked once per statement.
      const group = mo ? `m${mo.m}` : f.path;
      if (!petrolAsked.has(group)) {
        petrolAsked.add(group);
        const pid = qid.scanBenzin(group);
        // When every scanned page of this statement was read and approved, the petrol litres are
        // already known from those lines: use them instead of asking (a typed 0 must not win).
        const read = ocrGroup(group);
        const scanPages = own.filter(
          (g) =>
            (g.isImage || (g.text !== undefined && !g.text.trim())) &&
            (mo ? monthFromName(g.name)?.m === mo.m : g.path === f.path),
        ).length;
        const auto = read !== null && read.pages >= scanPages ? read.petrol : null;
        if (auto === null)
          ctx.questions.push({
            id: pid,
            text: ctx.t("q.scan.benzin", { range: mo ? rangeText(ctx, mo.m, mo.m) : f.name }),
            type: "szam",
            fields,
            hint: ctx.t("q.scan.benzin.hint"),
          });
        const b = auto ?? numAnswer(ctx, pid);
        if (b === null) pending = true;
        else {
          liters.benzin += b;
          if (mo) monthly[mo.m] = (monthly[mo.m] ?? 0) + b;
          const note = read;
          const fromOcr = note !== null && Math.abs(note.petrol - b) < 0.005;
          if (b > 0)
            sources.benzin.push({
              file: f.path,
              where:
                fromOcr && note
                  ? ctx.t("src.scan.ocr", {
                      ok: note.checked,
                      n: note.total,
                      qty: fmt(ctx.lang, b, 2),
                      unit: "l",
                    })
                  : ctx.t("src.scan", { qty: fmt(ctx.lang, b, 2), unit: "l" }),
            });
        }
      }
      continue;
    }

    const rows = parseFuelRows(f.text ?? "").filter((r) => r.date >= Y0 && r.date <= Y1);
    const perClass: Fuel = { gazolaj: 0, benzin: 0, lpg: 0 };
    const count: Fuel = { gazolaj: 0, benzin: 0, lpg: 0 };
    const nonFuel = new Map<string, number>();
    for (const r of rows) {
      const c = fuelClass(r.product, r.unit);
      if (c) {
        perClass[c] += r.qty;
        count[c]++;
      } else {
        const name = r.product.replace(/\s+/g, " ").replace(/\s\d+\s*l$/i, "");
        nonFuel.set(name, (nonFuel.get(name) ?? 0) + 1);
      }
    }
    const month = mo?.m ?? (rows[0] ? dayParts(rows[0].date).m : null);
    if (month) {
      covered.add(month);
      monthly[month] = (monthly[month] ?? 0) + perClass.gazolaj + perClass.benzin + perClass.lpg;
    }
    for (const c of ["gazolaj", "benzin", "lpg"] as const) {
      liters[c] += perClass[c];
      if (count[c])
        sources[c].push({
          file: f.path,
          where: ctx.t("src.fuel", {
            n: count[c],
            product: PRODUCT[c],
            liters: fmt(ctx.lang, perClass[c], 2),
          }),
        });
    }
    if (nonFuel.size) {
      const n = [...nonFuel.values()].reduce((a, b) => a + b, 0);
      ctx.anomalies.push({
        code: "NEM_UZEMANYAG_TETEL",
        message: ctx.t("an.nemuzemanyag", {
          file: f.name,
          count: n,
          items: [...nonFuel.keys()].join(", "),
        }),
        file: f.path,
        fields,
      });
    }
  }

  if (own.length) {
    for (const [m1, m2] of gapsOf(covered)) {
      const range = rangeText(ctx, m1, m2);
      const id = qid.gap("uzemanyag", `${YEAR}-${String(m1).padStart(2, "0")}`);
      ctx.questions.push({
        id,
        text: ctx.t("q.gap.uzemanyag", { range }),
        type: "szam",
        fields,
        hint: ctx.t("q.gap.uzemanyag.hint"),
      });
      ctx.anomalies.push({
        code: "HIANYZO_SZAMLA",
        message: ctx.t("an.hianyzo.ask", { range, what: ctx.t("what.uzemanyag") }),
        fields,
      });
      const a = numAnswer(ctx, id);
      if (a === null) pending = true;
      else {
        liters.gazolaj += a;
        sources.gazolaj.push({
          file: "-",
          where: `${range}: ${ctx.t("src.gap", { qty: fmt(ctx.lang, a, 2), unit: "l" })}`,
        });
      }
    }
  }
  if (!own.length) sources.gazolaj.push({ file: "-", where: ctx.t("src.none") });
  return { liters, sources, pending, monthly };
}

// ---------- LPG bottles ----------

function pbSeries(files: InputFile[], ctx: Ctx, fields: FieldId[]) {
  const own = files.filter((f) => f.kind === "pb_gaz");
  let kg = 0;
  const sources: Source[] = [];
  for (const f of own) {
    const text = f.text ?? "";
    const items = parsePb(text, A.kg_per_PB_palack_11_5);
    if (!items.length) continue;
    const period = parsePeriod(text);
    const sh = period ? share(period) : 1;
    for (const it of items) {
      const part = it.kg * sh;
      kg += part;
      sources.push({
        file: f.path,
        where: ctx.t("src.pb", { what: it.line, kg: fmt(ctx.lang, part, 2) }),
      });
      if (it.pieces !== null)
        ctx.anomalies.push({
          code: "MERTEKEGYSEG_DARAB_KG",
          message: ctx.t("an.darabkg", {
            file: f.path,
            pieces: fmt(ctx.lang, it.pieces, 0),
            per: fmt(ctx.lang, it.kg / it.pieces, 1),
            kg: fmt(ctx.lang, it.kg, 1),
          }),
          file: f.path,
          fields,
        });
    }
    if (period && sh < 1 && sh > 0)
      ctx.anomalies.push({
        code: "IDOSZAK_ATNYULIK",
        message: ctx.t("an.atnyulik", {
          file: f.path,
          period: periodText(period),
          share: fmt(ctx.lang, sh * 100, 1),
        }),
        file: f.path,
        fields,
      });
  }
  if (!own.length) sources.push({ file: "-", where: ctx.t("src.none") });
  return { kg, sources };
}

// ---------- outliers (optional check) ----------

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
};

/** A month is an outlier if it is more than 2x or less than half of the median of the others. */
function outliers(
  monthly: Record<number, number>,
): Array<{ month: number; value: number; med: number; high: boolean }> {
  const entries = Object.entries(monthly).map(([m, v]) => [Number(m), v] as const);
  if (entries.length < 6) return [];
  const out: Array<{ month: number; value: number; med: number; high: boolean }> = [];
  for (const [m, v] of entries) {
    const med = median(entries.filter(([k]) => k !== m).map(([, x]) => x));
    if (med <= 0) continue;
    if (v > med * 2) out.push({ month: m, value: v, med, high: true });
    else if (v < med * 0.5) out.push({ month: m, value: v, med, high: false });
  }
  return out;
}

// ---------- everything together ----------

export function szamol(files: InputFile[], answers: Answers, lang: SzLang = "hu"): PartResult {
  const ctx: Ctx = {
    lang,
    answers,
    anomalies: [],
    questions: [],
    t: (key, vars) => tr(lang, key, vars),
  };
  const t = ctx.t;
  const F = (ids: FieldId[]) => ids;

  const el = utilitySeries(
    "villamos",
    files,
    ctx,
    F(["E01", "E08", "E10", "E11", "G02", "G03", "G04"]),
  );
  const gas = utilitySeries(
    "foldgaz",
    files,
    ctx,
    F(["E03", "E08", "E10", "E11", "G01", "G03", "G04"]),
  );
  const heat = utilitySeries(
    "tavho",
    files,
    ctx,
    F(["E04", "E08", "E10", "E11", "G02", "G03", "G04"]),
  );
  const water = utilitySeries("viz", files, ctx, F(["V01"]));
  const fuel = fuelSeries(files, ctx, F(["E05", "E06", "E08", "E10", "E11", "G01", "G03", "G04"]));
  const pb = pbSeries(files, ctx, F(["E07", "E08", "E10", "E11", "G01", "G03", "G04"]));

  if (!el.present)
    ctx.anomalies.push({
      code: "HIANYZO_SZAMLA",
      message: t("an.hianyzo.none", { what: t("what.villamos") }),
      fields: ["E01"],
    });
  if (!water.present)
    ctx.anomalies.push({
      code: "HIANYZO_SZAMLA",
      message: t("an.hianyzo.none", { what: t("what.viz") }),
      fields: ["V01"],
    });

  // Outliers: electricity per month and fuel per month (gas and heat follow the seasons).
  const elMonthly: Record<number, number> = {};
  for (const p of el.pieces) {
    const ms = monthsOf(p);
    const inOneMonth = p.start >= monthStart(ms[0] ?? 1) && p.end <= monthEnd(ms[0] ?? 1);
    if (ms.length === 1 && inOneMonth && p.qty > 0) elMonthly[ms[0]!] = p.qty;
  }
  const outlierChecks: Array<[Record<number, number>, string, string, FieldId[]]> = [
    [elMonthly, t("what.villamos"), "kWh", ["E01"]],
    [fuel.monthly, t("what.uzemanyag"), "l", ["E05", "E06"]],
  ];
  for (const [monthly, what, unit, fields] of outlierChecks)
    for (const o of outliers(monthly))
      ctx.anomalies.push({
        code: "KIUGRO_ERTEK",
        message: t("an.kiugro", {
          period: rangeText(ctx, o.month, o.month),
          what,
          dir: t(o.high ? "an.kiugro.high" : "an.kiugro.low"),
          qty: fmt(lang, o.value, 1),
          median: fmt(lang, o.med, 1),
          unit,
        }),
        fields,
      });

  // Solar (own use only)
  const solarFile = files.find((f) => f.kind === "napelem" && f.sheets);
  const solar = solarFile?.sheets ? parseSolar(solarFile.sheets) : null;
  const e02Kwh = solar?.kwh ?? 0;
  const e02Sources: Source[] = solar
    ? [
        {
          file: solarFile!.path,
          where: t("src.solar", { rows: solar.rows, kwh: fmt(lang, solar.kwh, 0) }),
        },
      ]
    : [{ file: "-", where: t("src.none") }];
  // Solar outlier: a month whose grid feed-in share is far from the other months (seasons
  // cancel out in the share, unlike in the kWh).
  const shares = (solar?.months ?? []).map((m) => ({ ...m, share: m.fed / m.made }));
  if (shares.length >= 6)
    for (const m of shares) {
      const med = median(shares.filter((x) => x !== m).map((x) => x.share));
      if (med <= 0) continue;
      const high = m.share > med * 2;
      if (!high && m.share >= med * 0.5) continue;
      ctx.anomalies.push({
        code: "KIUGRO_ERTEK",
        message: t("an.kiugro.solar", {
          month: m.label,
          dir: t(high ? "an.kiugro.high" : "an.kiugro.low"),
          share: fmt(lang, m.share * 100, 0),
          median: fmt(lang, med * 100, 0),
        }),
        file: solarFile!.path,
        fields: ["E02"],
      });
    }
  if (solar?.usedFallback)
    ctx.anomalies.push({
      code: "HIANYZO_SZAMLA",
      message: t("an.napelem.fallback"),
      file: solarFile!.path,
      fields: ["E02"],
    });

  // Green electricity (E09): no question. Only a guarantee of origin printed on an electricity
  // invoice counts; otherwise the bought power is not renewable.
  let zoldLine: { file: string; line: string } | null = null;
  for (const f of files) {
    if (f.kind !== "villamos" || !f.text) continue;
    const line = findGreenLine(f.text);
    if (line) {
      zoldLine = { file: f.path, line };
      break;
    }
  }
  const zold = zoldLine !== null;

  // Net revenue (G04)
  const cegadatok = files.find((f) => f.kind === "cegadatok")?.json as
    { netto_arbevetel_mft?: unknown } | undefined;
  let revenue: number | null =
    typeof cegadatok?.netto_arbevetel_mft === "number" ? cegadatok.netto_arbevetel_mft : null;
  let revenueSource: Source;
  if (revenue !== null) {
    revenueSource = {
      file: files.find((f) => f.kind === "cegadatok")!.path,
      where: t("src.cegadatok", { value: fmt(lang, revenue, 3) }),
    };
  } else {
    ctx.questions.push({
      id: qid.arbevetel,
      text: t("q.arbevetel"),
      type: "szam",
      fields: ["G04"],
      hint: t("q.arbevetel.hint"),
    });
    const a = numAnswer(ctx, qid.arbevetel);
    revenue = a !== null && a > 0 ? a : null;
    revenueSource = { file: "-", where: a !== null ? t("src.answer") : t("src.none") };
  }

  // Numbers
  const kwhEl = el.series.total;
  const kwhGas = gas.series.total;
  const kwhHeat = heat.series.total;
  const kwhDiesel = fuel.liters.gazolaj * T.gazolaj.kwh;
  const kwhPetrol = fuel.liters.benzin * T.benzin.kwh;
  const kwhLpg = fuel.liters.lpg * T.lpg_l.kwh + pb.kg * T.lpg_kg.kwh;

  const E01 = kwhEl / 1000;
  const E02 = e02Kwh / 1000;
  const E03 = kwhGas / 1000;
  const E04 = kwhHeat / 1000;
  const E05 = kwhDiesel / 1000;
  const E06 = kwhPetrol / 1000;
  const E07 = kwhLpg / 1000;
  const E08 = E01 + E02 + E03 + E04 + E05 + E06 + E07;
  const E09 = E02 + (zold ? E01 : 0);
  const E10 = E08 - E09;
  const E11 = E08 > 0 ? (E09 / E08) * 100 : 0;
  const G01 =
    (kwhGas * T.foldgaz.kgco2e +
      fuel.liters.gazolaj * T.gazolaj.kgco2e +
      fuel.liters.benzin * T.benzin.kgco2e +
      fuel.liters.lpg * T.lpg_l.kgco2e +
      pb.kg * T.lpg_kg.kgco2e) /
    1000;
  const G02 = (kwhEl * T.villamos_halozat.kgco2e + kwhHeat * T.tavho.kgco2e) / 1000;
  const G03 = G01 + G02;
  const G04 = revenue !== null ? G03 / revenue : 0;
  const V01 = Math.round(water.series.total);

  const pElec = el.series.pending;
  const pGas = gas.series.pending;
  const pHeat = heat.series.pending;
  const pFuel = fuel.pending;
  const pAny = pElec || pGas || pHeat || pFuel;
  const pRev = revenue === null;

  const fieldsOut: FieldResult[] = [];
  const add = (
    id: FieldId,
    value: number,
    pending: boolean,
    sources: Source[],
    formulaKey: SzKey,
  ) => fieldsOut.push({ id, value: pending ? null : value, formula: t(formulaKey), sources });

  add("E01", E01, pElec, el.series.sources, "f.E01");
  add("E02", E02, false, e02Sources, "f.E02");
  add("E03", E03, pGas, gas.series.sources, "f.E03");
  add("E04", E04, pHeat, heat.series.sources, "f.E04");
  add("E05", E05, pFuel, fuel.sources.gazolaj, "f.E05");
  add("E06", E06, pFuel, fuel.sources.benzin, "f.E06");
  add("E07", E07, false, [...pb.sources, ...fuel.sources.lpg], "f.E07");
  const fuelSources = [...fuel.sources.gazolaj, ...fuel.sources.benzin, ...fuel.sources.lpg];
  const allSources = [
    ...el.series.sources,
    ...e02Sources,
    ...gas.series.sources,
    ...heat.series.sources,
    ...fuelSources,
    ...pb.sources,
  ];
  add("E08", E08, pAny, allSources, "f.E08");
  add(
    "E09",
    E09,
    false,
    zoldLine
      ? [{ file: zoldLine.file, where: zoldLine.line }, ...e02Sources]
      : [{ file: "-", where: t("src.zold.nincs") }, ...e02Sources],
    zold ? "f.E09.igen" : "f.E09.nem",
  );
  add("E10", E10, pAny, allSources, "f.E10");
  add("E11", E11, pAny, allSources, "f.E11");
  add("G01", G01, pGas || pFuel, [...gas.series.sources, ...fuelSources, ...pb.sources], "f.G01");
  add("G02", G02, pElec || pHeat, [...el.series.sources, ...heat.series.sources], "f.G02");
  add(
    "G03",
    G03,
    pAny,
    [
      ...gas.series.sources,
      ...fuelSources,
      ...pb.sources,
      ...el.series.sources,
      ...heat.series.sources,
    ],
    "f.G03",
  );
  add("G04", G04, pAny || pRev, [revenueSource], "f.G04");
  add("V01", V01, water.series.pending, water.series.sources, "f.V01");

  return { fields: fieldsOut, anomalies: dedupe(ctx.anomalies), questions: ctx.questions };
}

/** One anomaly per (code, file, message): the same finding is not shown twice. */
function dedupe(list: Anomaly[]): Anomaly[] {
  const seen = new Map<string, Anomaly>();
  for (const a of list) {
    const key = `${a.code}|${a.file ?? ""}|${a.message}`;
    const old = seen.get(key);
    if (!old) seen.set(key, { ...a, fields: [...a.fields] });
    else for (const f of a.fields) if (!old.fields.includes(f)) old.fields.push(f);
  }
  return [...seen.values()];
}
