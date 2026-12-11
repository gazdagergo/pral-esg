/** Pure helpers for reading a scanned fuel statement with a model (no browser or server APIs). */

export type OcrItem = { liter: number; termek: string; datum: string };

/** The prompt lives with the logic so the server and the tests share one definition. */
export const OCR_SYSTEM = `You read a scanned fuel-card statement or fuel invoice.
Return ONLY a JSON array, no prose, no markdown. One object per line item:
{"liter": <number, litres>, "termek": "<product name as printed>", "datum": "<date as printed, YYYY-MM-DD if clear>"}
Rules: copy only what is printed; never guess or invent a number. If a value is unreadable, skip that line.
If nothing is readable, return [].`;

export const OCR_PROMPT = "Read every fuel line item from this image.";

/** Accepts the model's text (maybe wrapped in prose or a code fence) and returns clean items, or null. */
export function parseOcrItems(text: string): OcrItem[] | null {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start < 0 || end <= start) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!Array.isArray(raw)) return null;
  const items: OcrItem[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const liter = typeof o["liter"] === "string" ? toNumber(o["liter"]) : o["liter"];
    if (typeof liter !== "number" || !Number.isFinite(liter) || liter <= 0) continue;
    items.push({
      liter,
      termek: typeof o["termek"] === "string" ? o["termek"].trim() : "",
      datum: typeof o["datum"] === "string" ? o["datum"].trim() : "",
    });
  }
  return items.length ? items : null;
}

function toNumber(s: string): number {
  const n = Number(s.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

const NOT_FUEL = /adblue|ad blue|mos[aá]s|wash|bolt|shop|kávé|kave|coffee/i;
const DIESEL = /g[aá]zolaj|diesel|d[ií]zel/i;

/**
 * The litres to prefill: diesel lines when there are any, otherwise all fuel-like lines.
 * Non-fuel items (AdBlue, car wash, shop) never count. Returns null when nothing fits.
 */
export function pickLiters(items: OcrItem[]): number | null {
  const fuel = items.filter((i) => !NOT_FUEL.test(i.termek));
  const diesel = fuel.filter((i) => DIESEL.test(i.termek));
  const use = diesel.length ? diesel : fuel;
  if (!use.length) return null;
  const sum = use.reduce((a, i) => a + i.liter, 0);
  return Math.round(sum * 100) / 100;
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
