/**
 * Fleet list against the fuel statements: a plate on the statements that is not on the list of
 * 31 Dec means a vehicle left (or joined) during the year. Pure.
 */
import type { Anomaly, InputFile } from "../shared/types";
import { findTable, firstOfKind, norm } from "./tabla";
import { tText } from "./texts";

export function fleetPlates(file: InputFile): string[] | null {
  const t = findTable(file, undefined, "rendszam|forgalmi", { plate: "rendszam|forgalmi" }).table;
  if (!t) return null;
  return t.rows.map((r) => String(r.cells[t.col.plate] ?? "").trim()).filter(Boolean);
}

/** Plates on the statements that look like the fleet's plates (same prefix) but are not listed. */
export function unknownPlates(listed: string[], statementTexts: string[]): string[] {
  const prefixes = [
    ...new Set(listed.map((p) => p.split("-")[0] ?? "").filter((p) => p.length >= 2)),
  ];
  if (prefixes.length === 0) return [];
  const re = new RegExp(`\\b(?:${prefixes.map(reEscape).join("|")})-\\d+\\b`, "g");
  const known = new Set(listed.map(norm));
  const found = new Set<string>();
  for (const text of statementTexts) {
    for (const m of text.match(re) ?? []) if (!known.has(norm(m))) found.add(m);
  }
  return [...found].sort();
}

const reEscape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function processFlotta(files: InputFile[]): Anomaly[] {
  const fleet = firstOfKind(files, "flotta");
  if (!fleet) return [];
  const plates = fleetPlates(fleet);
  if (!plates) return [];
  const statements = files.filter((f) => (f.kind === "uzemanyag" || f.kind === "pb_gaz") && f.text);
  const extra = unknownPlates(
    plates,
    statements.map((f) => f.text ?? ""),
  );
  if (extra.length === 0) return [];
  const first = statements.find((f) => extra.some((p) => f.text?.includes(p)));
  return [
    {
      code: "FLOTTA_VALTOZAS",
      message: tText("hu", "a.FLOTTA_VALTOZAS", { plates: extra.join(", ") }),
      file: first?.name ?? fleet.name,
      fields: ["G01"],
    },
  ];
}
