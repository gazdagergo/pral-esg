/** Pure helpers for reading a scanned fuel statement with a model (no browser or server APIs). */

/** One printed line of a fuel statement. A field is null when the model could not read it. */
export type OcrLine = {
  datum: string;
  rendszam: string;
  termek: string;
  liter: number | null;
  egysegar: number | null;
  osszeg: number | null;
};

/** One scanned page: its lines and the statement total if the page prints one. */
export type OcrPage = { lines: OcrLine[]; vegosszeg: number | null };

/** The prompt lives with the logic so the server and the tests share one definition. */
export const OCR_SYSTEM = `You read one page of a scanned fuel-card statement.
Return ONLY a JSON object, no prose, no markdown:
{"sorok":[{"d":"<date as printed>","r":"<plate>","t":"<product as printed>","l":<litres>,"u":<unit price per litre>,"o":<line amount>}],"vegosszeg":<statement total or null>}
One object per table line, in page order. Numbers are plain numbers (dot decimal, no spaces, no units).
Copy only what is printed; never calculate, guess or invent. Use null for an unreadable value.
"vegosszeg" is the statement total printed under the table, or null if this page has none.`;

export const OCR_PROMPT = "Read every table line of this page.";

/** Accepts the model's text (maybe wrapped in prose or a code fence) and returns a page, or null. */
export function parseOcrPage(text: string): OcrPage | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o["sorok"])) return null;
  const lines: OcrLine[] = [];
  for (const r of o["sorok"] as unknown[]) {
    if (!r || typeof r !== "object") continue;
    const l = r as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
    const line = {
      datum: str(l["d"]),
      rendszam: str(l["r"]),
      termek: str(l["t"]),
      liter: num(l["l"]),
      egysegar: num(l["u"]),
      osszeg: num(l["o"]),
    };
    if (line.termek || line.liter !== null || line.osszeg !== null) lines.push(line);
  }
  if (!lines.length) return null;
  return { lines, vegosszeg: num(o["vegosszeg"]) };
}

/** A finite number from a number or a string like "1 234,5"; null otherwise. */
export function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const t = v.replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Rounding slack on one line: 1 Ft, plus what a litre figure rounded to 2 decimals can hide. */
export const lineTolerance = (egysegar: number) => 1 + 0.005 * egysegar;

/** quantity x unit price must come out as the amount, within the rounding slack. */
export function lineOk(l: OcrLine): boolean {
  if (l.liter === null || l.egysegar === null || l.osszeg === null) return false;
  return Math.abs(l.liter * l.egysegar - l.osszeg) <= lineTolerance(l.egysegar);
}

export type FuelClass = "gazolaj" | "benzin" | "egyeb" | "nem";

const NOT_FUEL = /adblue|ad blue|mos[aá]s|wash|bolt|shop|k[aá]v[eé]|coffee/i;
const DIESEL = /g[aá]zolaj|diesel|d[ií]zel/i;
const PETROL = /benzin|petrol|gasoline|\b9[58]\b/i;

/** Diesel and petrol count; AdBlue, wash and shop items never do; other fuels are listed apart. */
export function classify(termek: string): FuelClass {
  if (NOT_FUEL.test(termek)) return "nem";
  if (DIESEL.test(termek)) return "gazolaj";
  if (PETROL.test(termek)) return "benzin";
  return "egyeb";
}

export type Sums = { gazolaj: number; benzin: number; egyeb: number; nem: number };

/** Litres per product class (a line without litres adds nothing). Rounded to 2 decimals. */
export function sumByClass(lines: OcrLine[]): Sums {
  const s: Sums = { gazolaj: 0, benzin: 0, egyeb: 0, nem: 0 };
  for (const l of lines) s[classify(l.termek)] += l.liter ?? 0;
  for (const k of Object.keys(s) as (keyof Sums)[]) s[k] = Math.round(s[k] * 100) / 100;
  return s;
}

export type Confidence = {
  checked: number;
  total: number;
  /** Whole percent of lines that passed. */
  pct: number;
  /** "biztos" only when every line passed. */
  level: "biztos" | "atnezni";
};

/** Share of lines whose quantity x price matches the amount. No lines means nothing to trust. */
export function confidence(lines: OcrLine[]): Confidence {
  const total = lines.length;
  const checked = lines.filter(lineOk).length;
  const pct = total ? Math.floor((checked / total) * 100) : 0;
  return { checked, total, pct, level: total > 0 && checked === total ? "biztos" : "atnezni" };
}

export type TotalCheck = { sum: number; expected: number; diff: number; ok: boolean };

/** Sum of line amounts (over `count` lines) against the printed statement total; null without one. */
export function totalCheck(
  amount: number,
  count: number,
  vegosszeg: number | null,
): TotalCheck | null {
  if (vegosszeg === null) return null;
  const sum = Math.round(amount);
  const diff = sum - vegosszeg;
  // Each line is rounded to a forint on its own, so allow half a forint per line.
  return { sum, expected: vegosszeg, diff, ok: Math.abs(diff) <= Math.max(1, count * 0.5) };
}

/** Total of the line amounts, in forints (a line without an amount adds nothing). */
export function sumAmounts(lines: OcrLine[]): number {
  return lines.reduce((a, l) => a + (l.osszeg ?? 0), 0);
}

/** Month group of a statement file, the same key the invoice part uses for its petrol question. */
export function monthGroup(file: string): string | null {
  const m = /(\d{4})-(\d{2})(?!\d)/.exec(file);
  const mm = m ? Number(m[2]) : 0;
  return mm >= 1 && mm <= 12 ? `m${mm}` : null;
}

/** Splits a data URL into media type and base64 body; null when it is not an allowed image. */
export function splitDataUrl(url: string): { mediaType: string; data: string } | null {
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(url);
  return m ? { mediaType: m[1]!, data: m[2]! } : null;
}

/** True when the model address points at the same machine (the image stays on it). */
export function isLocalUrl(base: string | undefined): boolean {
  if (!base) return false;
  try {
    const h = new URL(base).hostname;
    return (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h === "::1" ||
      h === "[::1]" ||
      h === "ollama" ||
      h === "host.docker.internal"
    );
  } catch {
    return false;
  }
}
