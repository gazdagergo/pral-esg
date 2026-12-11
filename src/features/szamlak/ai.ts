/**
 * Fallback for an invoice whose layout the rule-based reader does not know: the text goes to the
 * model once (with the user's consent), the model answers JSON, and THIS code checks it. Pure.
 * The model never decides on its own: unknown unit, odd period or non-positive quantity -> null.
 */
import { UNIT_FACTORS, dayNum, type Period } from "./parse";
import type { InputFile } from "../shared/types";

export const EXTRACT_SYSTEM = `You read the text of one utility invoice (Hungarian) and answer with ONE JSON object, nothing else.
Fields: "kind" ("villamos" | "foldgaz" | "tavho" | "viz" | "ismeretlen"), "mennyiseg" (the consumed quantity of the whole billing period, a number, not money), "egyseg" (one of "kWh", "MWh", "MJ", "GJ", "m3"), "kezdet" and "veg" (billing period, "YYYY-MM-DD").
Use null for anything you cannot see in the text. Never guess, never invent numbers.`;

export const extractPrompt = (text: string) =>
  `Invoice text:\n"""\n${text.slice(0, 6000)}\n"""\nJSON:`;

/** The model's reply (maybe in a code fence) -> the raw object, or null. */
export function parseExtractReply(reply: string): Record<string, unknown> | null {
  const m = /\{[\s\S]*\}/.exec(reply);
  if (!m) return null;
  try {
    const v: unknown = JSON.parse(m[0]);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export type AiRead = {
  /** Quantity in kWh (water: m3). */
  qty: number;
  /** The quantity and unit as the invoice printed them. */
  printed: number;
  unit: string;
  period: Period | null;
};

const isoDay = (v: unknown): number | null => {
  const m = typeof v === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim()) : null;
  if (!m) return null;
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return dayNum(Number(m[1]), mo, d);
};

/**
 * Checks the model's answer for a file of kind `expect`. The period must lie around the report
 * year (`year`), be at most ~13 months long; the unit must be a known one for that kind.
 */
export function validateAiRead(
  raw: unknown,
  expect: "villamos" | "foldgaz" | "tavho" | "viz",
  year = 2025,
): AiRead | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const printed = typeof r["mennyiseg"] === "number" ? r["mennyiseg"] : NaN;
  if (!Number.isFinite(printed) || printed <= 0) return null;
  const unit = String(r["egyseg"] ?? "")
    .replace("³", "")
    .trim();
  let qty: number;
  if (expect === "viz") {
    if (unit !== "m3") return null;
    qty = printed;
  } else {
    if (unit !== "kWh" && unit !== "MWh" && unit !== "MJ" && unit !== "GJ") return null;
    qty = printed * UNIT_FACTORS[unit];
  }
  const start = isoDay(r["kezdet"]);
  const end = isoDay(r["veg"]);
  let period: Period | null = null;
  if (start !== null && end !== null) {
    const ok =
      end >= start &&
      end - start <= 400 &&
      start >= dayNum(year - 1, 10, 1) &&
      end <= dayNum(year + 1, 3, 31);
    if (!ok) return null;
    period = { start, end };
  }
  return { qty, printed, unit: unit === "m3" ? "m³" : unit, period };
}

/** The checked reading stored on a file by the upload page (in `json`), or null. */
export function aiReadOf(file: InputFile): AiRead | null {
  const j = file.json as { ai?: unknown } | undefined;
  if (file.kind === "ismeretlen" || !j || typeof j !== "object" || !j.ai) return null;
  if (
    file.kind !== "villamos" &&
    file.kind !== "foldgaz" &&
    file.kind !== "tavho" &&
    file.kind !== "viz"
  )
    return null;
  return validateAiRead(j.ai, file.kind);
}
