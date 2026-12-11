/** Small helpers to read Excel rows by header name instead of by fixed column. Pure. */
import type { FieldId, FieldResult, InputFile, Source, Value } from "../shared/types";
import { tText, type TextKey } from "./texts";

export const TARGYEV = 2025;

export const norm = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function toNum(c: unknown): number | null {
  if (typeof c === "number") return Number.isFinite(c) ? c : null;
  if (typeof c !== "string") return null;
  const s = c.replace(/\s/g, "").replace(",", ".");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** "2025-03-13", "2025.03.13." or a Date: all become "2025-03-13". Anything else is null. */
export function toIso(c: unknown): string | null {
  if (c instanceof Date) return c.toISOString().slice(0, 10);
  if (typeof c !== "string") return null;
  const m = c.trim().match(/^(\d{4})[-./]\s?(\d{1,2})[-./]\s?(\d{1,2})/);
  if (!m) return null;
  return `${m[1]}-${(m[2] ?? "").padStart(2, "0")}-${(m[3] ?? "").padStart(2, "0")}`;
}

export type Row = { cells: unknown[]; n: number };
export type Table<K extends string = string> = { rows: Row[]; col: Record<K, number> };

export function pickSheet(file: InputFile, hint?: string): unknown[][] | null {
  const entries = Object.entries(file.sheets ?? {});
  if (entries.length === 0) return null;
  const hit = hint ? entries.find(([name]) => norm(name).includes(norm(hint))) : undefined;
  return (hit ?? entries[0])?.[1] ?? null;
}

/**
 * Finds the header row (the first row with a cell containing `anchor`), maps each wanted header
 * word to its column, and returns the data rows below it up to the first empty row. `n` is the
 * row number as Excel shows it (1-based). Returns null when the header or a column is missing.
 */
export function readTable<K extends string>(
  sheet: unknown[][] | null,
  anchor: string,
  wanted: Record<K, string>,
  optional: NoInfer<K>[] = [],
): Table<K> | null {
  if (!sheet) return null;
  const h = sheet.findIndex((r) => (r ?? []).some((c) => norm(c).includes(norm(anchor))));
  if (h < 0) return null;
  const header = (sheet[h] ?? []).map(norm);
  const col = {} as Record<K, number>;
  for (const key of Object.keys(wanted) as K[]) {
    const i = header.findIndex((c) => c.includes(norm(wanted[key])));
    if (i < 0 && !optional.includes(key)) return null;
    col[key] = i;
  }
  const rows: Row[] = [];
  for (let i = h + 1; i < sheet.length; i++) {
    const cells = sheet[i] ?? [];
    if (cells.every((c) => c == null || String(c).trim() === "")) break;
    if (norm(cells[0]).startsWith("fiktiv")) break;
    rows.push({ cells, n: i + 1 });
  }
  return { rows, col };
}

/** "4–29. sor" or "4., 9., 12–13. sor"; long lists are shortened. */
export function rowsText(numbers: number[]): string {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  if (sorted.length === 0) return "–";
  const runs: string[] = [];
  let start = sorted[0] ?? 0;
  let prev = start;
  const push = () => runs.push(start === prev ? `${start}.` : `${start}–${prev}.`);
  for (const n of sorted.slice(1)) {
    if (n === prev + 1) prev = n;
    else {
      push();
      start = prev = n;
    }
  }
  push();
  if (runs.length > 5) return `${runs.slice(0, 4).join(", ")} … (${sorted.length} sor)`;
  return `${runs.join(", ")} sor`;
}

export const src = (file: string, where: string): Source => ({ file, where });

export function field(
  id: FieldId,
  value: Value | null,
  sources: Source[],
  formulaKeyOverride?: TextKey,
): FieldResult {
  return { id, value, formula: tText("hu", formulaKeyOverride ?? (`f.${id}` as TextKey)), sources };
}

/** Every field of a part as "cannot calculate" (its file is missing or unreadable). */
export function missingFields(ids: FieldId[], file: string): FieldResult[] {
  return ids.map((id) => field(id, null, [src(file, "nincs feltöltve")], "f.missing"));
}

export const firstOfKind = (files: InputFile[], kind: InputFile["kind"]) =>
  files.find((f) => f.kind === kind);

export const pct = (part: number, whole: number) => (whole === 0 ? 0 : (part / whole) * 100);
export const avg = (xs: number[]) =>
  xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length;
