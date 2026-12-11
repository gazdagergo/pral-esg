/**
 * Reading numbers out of the extracted invoice text. Pure functions: text in, plain records out.
 * Hungarian number format: space as thousands separator, comma as decimal mark.
 */
import type { InputFile } from "../shared/types";

/** One number: "41 948", "6 694", "34,36", "-8 092", "−850". */
const NUM = String.raw`[-−]?(?:\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?)`;

export const UNIT_FACTORS = { kWh: 1, MWh: 1000, MJ: 1 / 3.6, GJ: 277.78 } as const;
export type EnergyUnit = keyof typeof UNIT_FACTORS;

export function norm(text: string): string {
  return text
    .replace(/[\u00a0\u202f\u2009]/g, " ")
    .replace(/\r/g, "")
    .replace(/\bm3\b/g, "m³");
}

/** Spelling variants of a unit as printed on invoices -> the one we use ("KWH" -> "kWh"). */
const canonUnit = (u: string): string => {
  const l = u.toLowerCase();
  if (l === "kwh") return "kWh";
  if (l === "mwh") return "MWh";
  if (l === "mj") return "MJ";
  if (l === "gj") return "GJ";
  return u;
};

export function parseHuNumber(s: string): number {
  const t = s.replace("−", "-").replace(/\s/g, "").replace(",", ".");
  return Number(t);
}

/** Days since 1970-01-01 for a calendar date. */
export const dayNum = (y: number, m: number, d: number) =>
  Math.round(Date.UTC(y, m - 1, d) / 864e5);
export const dayParts = (n: number) => {
  const dt = new Date(n * 864e5);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
};

export type Period = { start: number; end: number };

const MONTH_WORDS = [
  "január",
  "február",
  "március",
  "április",
  "május",
  "június",
  "július",
  "augusztus",
  "szeptember",
  "október",
  "november",
  "december",
];

/**
 * Dates as invoices print them: 2025.01.31. / 2025-01-31 / 2025. 01. 31. / 31.01.2025 /
 * 2025. január 31. Leftmost match first, so a range like "2025.01.01.–2025.01.31." gives two.
 */
const DATE_RE = new RegExp(
  String.raw`(\d{4})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})(?!\d)` +
    String.raw`|(?<![\d.])(\d{1,2})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{4})` +
    String.raw`|(\d{4})\.?\s*(${MONTH_WORDS.join("|")})\s*(\d{1,2})`,
  "gi",
);

/** All calendar dates in a piece of text, as day numbers; impossible dates are skipped. */
export function datesIn(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(DATE_RE)) {
    let y: number, mo: number, d: number;
    if (m[1]) [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    else if (m[6]) [y, mo, d] = [Number(m[6]), Number(m[5]), Number(m[4])];
    else [y, mo, d] = [Number(m[7]), MONTH_WORDS.indexOf(m[8]!.toLowerCase()) + 1, Number(m[9])];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
    out.push(dayNum(y, mo, d));
  }
  return out;
}

/** The billing period: the first two dates after a word like "időszak" / "időtartam". */
export function parsePeriod(text: string): Period | null {
  const t = norm(text);
  for (const m of t.matchAll(/id[őo]szak\w*|id[őo]tartam\w*/gi)) {
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 90).split("\n")[0] ?? "";
    const ds = datesIn(after);
    if (ds.length >= 2 && ds[1]! >= ds[0]!) return { start: ds[0]!, end: ds[1]! };
  }
  return null;
}

/** First "<label> <number> <unit>" match. */
export function findQty(
  text: string,
  labels: string[],
  units: string[],
): { value: number; unit: string } | null {
  const re = new RegExp(
    `(?:${labels.join("|")})[\\s:]+(${NUM})\\s*(${units.join("|")})(?![\\w/])`,
    "i",
  );
  const m = re.exec(norm(text));
  if (!m) return null;
  return { value: parseHuNumber(m[1]!), unit: canonUnit(m[2]!) };
}

/** All "<number> <unit>" pairs on the first line starting with `label`. */
export function pairsOnLine(text: string, label: string, units: string[]) {
  const line = norm(text)
    .split("\n")
    .find((l) => l.startsWith(label));
  if (!line) return [];
  const re = new RegExp(`(${NUM})\\s*(${units.join("|")})(?![\\w/])`, "gi");
  return [...line.matchAll(re)].map((m) => ({
    value: parseHuNumber(m[1]!),
    unit: canonUnit(m[2]!),
  }));
}

export type UtilityKind = "villamos" | "foldgaz" | "tavho" | "viz";

export type RawDoc = {
  file: string;
  kind: UtilityKind;
  period: Period | null;
  /** Quantity of the whole period in the base unit (kWh, or m3 for water). */
  qty: number | null;
  /** The unit the document itself used (MJ, GJ, m3 + heat value...), for the unit anomalies. */
  unitUsed: "kWh" | "MWh" | "MJ" | "GJ" | "m3-hoertek" | "m3";
  open: number | null;
  close: number | null;
  heat: number | null;
  invoiceNo: string | null;
  isCorrection: boolean;
  correctedNo: string | null;
  /** For a correction: the corrected (valid) quantity, or the difference to the original. */
  correctedQty: number | null;
  diffQty: number | null;
  /** Text of the line the quantity came from, for the source list. */
  line: string;
};

const ENERGY_UNITS = ["kWh", "MWh", "MJ", "GJ"];

function lineWith(text: string, needle: string): string {
  return (
    norm(text)
      .split("\n")
      .find((l) => l.includes(needle)) ?? ""
  ).trim();
}

export function parseUtility(
  file: InputFile,
  atvaltasok = { MJ_per_kWh: 3.6, kWh_per_GJ: 277.78 },
): RawDoc | null {
  if (
    file.kind !== "villamos" &&
    file.kind !== "foldgaz" &&
    file.kind !== "tavho" &&
    file.kind !== "viz"
  )
    return null;
  const text = norm(file.text ?? "");
  if (!text.trim()) return null;
  const kind = file.kind;
  const toKwh = (v: number, unit: string) =>
    unit === "kWh"
      ? v
      : unit === "MWh"
        ? v * 1000
        : unit === "MJ"
          ? v / atvaltasok.MJ_per_kWh
          : v * atvaltasok.kWh_per_GJ;

  const invoiceNo = /Számla sorszáma\s+(\S+)/.exec(text)?.[1] ?? null;
  const correctedNo = /Helyesbített számla\s+(\S+)/.exec(text)?.[1] ?? null;
  const isCorrection =
    /helyesb/i.test(file.name) || /^\s*Helyesbítő számla/im.test(text) || correctedNo !== null;

  const doc: RawDoc = {
    file: file.path,
    kind,
    period: parsePeriod(text),
    qty: null,
    unitUsed: kind === "viz" ? "m3" : "kWh",
    open: null,
    close: null,
    heat: null,
    invoiceNo,
    isCorrection,
    correctedNo,
    correctedQty: null,
    diffQty: null,
    line: "",
  };

  const meterUnit = kind === "viz" || kind === "foldgaz" ? "m³" : "kWh";
  const open = findQty(
    text,
    ["Nyitó mérőállás", "Előző mérőállás", "Kezdő mérőállás"],
    [meterUnit],
  );
  const close = findQty(
    text,
    ["Záró mérőállás", "Aktuális mérőállás", "Végső mérőállás"],
    [meterUnit],
  );
  doc.open = open?.value ?? null;
  doc.close = close?.value ?? null;
  const heat = findQty(text, ["Elszámolási hőérték", "Fűtőérték", "Égéshő", "Hőérték"], ["MJ/m³"]);
  doc.heat = heat?.value ?? null;

  if (kind === "viz") {
    const waterLabels = [
      "Vízfogyasztás",
      "Fogyasztás összesen",
      "Felhasznált mennyiség",
      "Felhasznált víz",
      "Fogyasztás",
    ];
    const q = findQty(text, waterLabels, ["m³"]);
    if (q) {
      doc.qty = q.value;
      doc.line = lineWith(text, waterLabels.find((l) => text.includes(l)) ?? "m³");
    }
    if (isCorrection) {
      const pairs = pairsOnLine(text, "Helyes mennyiség", ["m³"]);
      doc.correctedQty = pairs[0]?.value ?? null;
      doc.diffQty = pairsOnLine(text, "Különbözet", ["m³"])[0]?.value ?? null;
    }
    return doc;
  }

  // Longer labels first: the regex takes the first alternative that fits.
  const labels =
    kind === "villamos"
      ? [
          "Elszámolt fogyasztás",
          "Fogyasztás összesen",
          "Összes fogyasztás",
          "Összesített fogyasztás",
          "Felhasznált mennyiség",
          "Felhasznált villamos energia",
          "Villamos energia fogyasztás",
          "Fogyasztás",
        ]
      : kind === "foldgaz"
        ? [
            "Elszámolt energia",
            "Elszámolt hőmennyiség",
            "Felhasznált energia",
            "Energiafogyasztás",
            "Fogyasztás összesen",
            "Felhasznált mennyiség",
          ]
        : [
            "Felhasznált hőmennyiség",
            "Elszámolt hőmennyiség",
            "Hőmennyiség",
            "Hőfogyasztás",
            "Elszámolt energia",
            "Elszámolt fogyasztás",
            "Fogyasztás összesen",
            "Felhasznált mennyiség",
            "Felhasznált hő",
            "Fogyasztás",
          ];
  const q = isCorrection ? null : findQty(text, labels, ENERGY_UNITS);
  if (q) {
    doc.qty = toKwh(q.value, q.unit);
    doc.unitUsed = q.unit as RawDoc["unitUsed"];
    doc.line = lineWith(text, labels.find((l) => text.includes(l)) ?? "");
  } else if (!isCorrection && kind === "foldgaz") {
    const m3Labels = [
      "Elfogyasztott gázmennyiség",
      "Gázfogyasztás",
      "Felhasznált gázmennyiség",
      "Elszámolt gázmennyiség",
      "Fogyasztás",
    ];
    const m3 = findQty(text, m3Labels, ["m³"]);
    if (m3 && doc.heat !== null) {
      doc.qty = (m3.value * doc.heat) / atvaltasok.MJ_per_kWh;
      doc.unitUsed = "m3-hoertek";
      doc.line = lineWith(text, m3Labels.find((l) => text.includes(l)) ?? "m³");
    }
  }
  if (isCorrection) {
    const pick = (label: string) => {
      const pairs = pairsOnLine(text, label, ENERGY_UNITS);
      const p = pairs.find((x) => x.unit === "kWh") ?? pairs[0];
      return p ? toKwh(p.value, p.unit) : null;
    };
    doc.correctedQty = pick("Helyes mennyiség");
    doc.diffQty = pick("Különbözet");
    doc.line = lineWith(text, "Helyes mennyiség");
  }
  return doc;
}

export type FuelRow = {
  date: number;
  plate: string;
  product: string;
  qty: number;
  unit: string;
};

/** The rows of a fuel card statement. A row can wrap onto the next line (product names). */
export function parseFuelRows(text: string): FuelRow[] {
  const lines = norm(text).split("\n");
  const rows: string[] = [];
  for (const line of lines) {
    if (/^\d{4}\.\d{2}\.\d{2}\./.test(line)) rows.push(line.trim());
    else if (
      rows.length &&
      !/^(FIKTÍV|Kivonat végösszege|.*\d+\. oldal)/.test(line) &&
      line.trim()
    ) {
      if (!/^Kivonat/.test(line)) rows[rows.length - 1] += " " + line.trim();
    }
  }
  const re = new RegExp(
    `^(\\d{4})\\.(\\d{2})\\.(\\d{2})\\.\\s+(.*?)\\s+([A-Z]{2,3}-\\d{2,4})\\s+(.*?)\\s+(${NUM})\\s*(l|db|kg)\\s+(${NUM})\\s+(${NUM})(?:\\s.*)?$`,
  );
  const out: FuelRow[] = [];
  for (const r of rows) {
    const m = re.exec(r);
    if (!m) continue;
    out.push({
      date: dayNum(Number(m[1]), Number(m[2]), Number(m[3])),
      plate: m[5]!,
      product: m[6]!.trim(),
      qty: parseHuNumber(m[7]!),
      unit: m[8]!,
    });
  }
  return out;
}

export type FuelClass = "gazolaj" | "benzin" | "lpg";

export function fuelClass(product: string, unit: string): FuelClass | null {
  if (unit !== "l") return null;
  const p = product.toLowerCase();
  if (/adblue|mos|folyad|üveg/.test(p)) return null;
  if (/gázolaj|gazolaj|diesel/.test(p)) return "gazolaj";
  if (/benzin|e10|e5\b/.test(p)) return "benzin";
  if (/lpg|autógáz|autogaz|\bpb\b/.test(p)) return "lpg";
  return null;
}

/** Month (1-12) of a statement or scan from its file name like 2025-08_...; null if not there. */
export function monthFromName(name: string): { y: number; m: number } | null {
  const m = /(\d{4})-(\d{2})(?!\d)/.exec(name);
  if (!m) return null;
  const mm = Number(m[2]);
  return mm >= 1 && mm <= 12 ? { y: Number(m[1]), m: mm } : null;
}

export function quarterFromName(name: string): { y: number; q: number } | null {
  const m = /(\d{4})-Q([1-4])/i.exec(name);
  return m ? { y: Number(m[1]), q: Number(m[2]) } : null;
}

export type PbItem = { pieces: number | null; kg: number; line: string };

/** PB gas bottles: "<n> db" items (bottle swap) or a direct kg amount. */
export function parsePb(text: string, kgPerBottle: number): PbItem[] {
  const out: PbItem[] = [];
  for (const raw of norm(text).split("\n")) {
    const line = raw.trim();
    if (!/palack|pb-?gáz|töltet/i.test(line) || /kiszállít|díj\s*$/i.test(line)) continue;
    const kgInName = new RegExp(`(${NUM})\\s*kg`).exec(line);
    const pcs = new RegExp(`(${NUM})\\s*db(?![\\w/])`).exec(line);
    if (pcs) {
      const n = parseHuNumber(pcs[1]!);
      const per = kgInName ? parseHuNumber(kgInName[1]!) : kgPerBottle;
      out.push({ pieces: n, kg: n * per, line });
    } else if (kgInName && /mennyiség|gáz/i.test(line)) {
      out.push({ pieces: null, kg: parseHuNumber(kgInName[1]!), line });
    }
  }
  return out;
}

const HU_MONTHS = [
  "január",
  "február",
  "március",
  "április",
  "május",
  "június",
  "július",
  "augusztus",
  "szeptember",
  "október",
  "november",
  "december",
];

export type SolarMonth = { label: string; made: number; fed: number };

/** Solar sheet: the "locally used" column in kWh, per month row. Null if no such table. */
export function parseSolar(sheets: Record<string, unknown[][]>): {
  kwh: number;
  rows: number;
  usedFallback: boolean;
  /** Per month: produced and fed-into-grid kWh (NaN-free; only rows where both are numbers). */
  months: SolarMonth[];
} | null {
  for (const rows of Object.values(sheets)) {
    const headerIdx = rows.findIndex((r) =>
      r.some((c) =>
        String(c ?? "")
          .toLowerCase()
          .includes("hónap"),
      ),
    );
    if (headerIdx < 0) continue;
    const header = rows[headerIdx]!.map((c) => String(c ?? "").toLowerCase());
    const used = header.findIndex((h) => h.includes("helyben"));
    const made = header.findIndex((h) => h.includes("megtermelt"));
    const fed = header.findIndex((h) => h.includes("betáp"));
    if (used < 0 && (made < 0 || fed < 0)) continue;
    let kwh = 0;
    let count = 0;
    const months: SolarMonth[] = [];
    for (const r of rows.slice(headerIdx + 1)) {
      const label = String(r[0] ?? "").toLowerCase();
      if (!HU_MONTHS.some((mo) => label.includes(mo)) && !/^\d{1,2}$/.test(label.trim())) continue;
      const num = (i: number) =>
        Number(
          String(r[i] ?? "")
            .replace(/\s/g, "")
            .replace(",", "."),
        );
      const v = used >= 0 ? num(used) : num(made) - num(fed);
      if (Number.isFinite(v)) {
        kwh += v;
        count++;
      }
      if (made >= 0 && fed >= 0 && num(made) > 0 && Number.isFinite(num(fed))) {
        months.push({ label: String(r[0] ?? "").trim(), made: num(made), fed: num(fed) });
      }
    }
    return { kwh, rows: count, usedFallback: used < 0, months };
  }
  return null;
}
