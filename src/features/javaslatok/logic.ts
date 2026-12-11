/** Pure helpers of the suggestions page: emission items, shares, rule-based advice keys. */
import factors from "../shared/data/emisszios_tenyezok.json";
import type { FieldResult, Report } from "../shared/types";

export type ItemId = "foldgaz" | "gazolaj" | "benzin" | "lpg" | "villamos" | "tavho";

export type Item = { id: ItemId; scope: 1 | 2; tonnes: number; share: number };

const num = (fields: FieldResult[], id: string): number => {
  const v = fields.find((f) => f.id === id)?.value;
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
};

const F = factors.tenyezok;
/** t CO2e per MWh of the fuel, from kg CO2e per unit and kWh per unit. */
const perMwh = (k: { kgco2e: number; kwh: number }) => k.kgco2e / k.kwh;

/**
 * Emission items from the report's energy fields (MWh) and the shared factors. LPG is the
 * remainder of Scope 1 (it is billed in litres and kg, so one factor would be a guess).
 */
export function emissionItems(fields: FieldResult[]): Item[] {
  const g01 = num(fields, "G01");
  const g02 = num(fields, "G02");
  const foldgaz = num(fields, "E03") * perMwh(F.foldgaz);
  const gazolaj = num(fields, "E05") * perMwh(F.gazolaj);
  const benzin = num(fields, "E06") * perMwh(F.benzin);
  const lpg = num(fields, "E07") > 0 ? Math.max(0, g01 - foldgaz - gazolaj - benzin) : 0;
  const villamos = g02 > 0 ? num(fields, "E01") * perMwh(F.villamos_halozat) : 0;
  const tavho = g02 > 0 ? Math.max(0, g02 - villamos) : 0;
  const raw: [ItemId, 1 | 2, number][] = [
    ["foldgaz", 1, foldgaz],
    ["gazolaj", 1, gazolaj],
    ["benzin", 1, benzin],
    ["lpg", 1, lpg],
    ["villamos", 2, villamos],
    ["tavho", 2, tavho],
  ];
  const total = raw.reduce((a, r) => a + r[2], 0);
  return raw
    .filter((r) => r[2] > 0)
    .map(([id, scope, tonnes]) => ({ id, scope, tonnes, share: total > 0 ? tonnes / total : 0 }))
    .sort((a, b) => b.tonnes - a.tonnes);
}

export const topThree = (items: Item[]) => items.slice(0, 3);

/** True when the report has no emission data to work from. */
export const hasNoData = (report: Pick<Report, "fields">) =>
  emissionItems(report.fields).length === 0;

export const percent = (share: number) => Math.round(share * 100);
