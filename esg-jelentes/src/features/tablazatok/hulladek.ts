/** Waste hand-over certificates: H01–H07. Pure. */
import type { Anomaly, FieldId, InputFile, PartResult } from "../shared/types";
import {
  field,
  firstOfKind,
  missingFields,
  norm,
  pct,
  columnsAnomaly,
  findTable,
  rowsText,
  src,
  TARGYEV,
  toIso,
  toNum,
} from "./tabla";
import { tText } from "./texts";

const H_IDS: FieldId[] = ["H01", "H02", "H03", "H04", "H05", "H06", "H07"];

export type WasteItem = {
  n: number;
  tonnes: number;
  hazardous: boolean;
  treatment: string;
  unit: "kg" | "t" | "?";
};

const unitOf = (u: unknown): WasteItem["unit"] => {
  const s = norm(u);
  if (s === "kg") return "kg";
  if (s === "t" || s === "tonna") return "t";
  return "?";
};

/** R2–R11 recycling, R1 energy recovery, D… disposal. Anything else counts only in the total. */
export function treatmentClass(code: string): "recycle" | "energy" | "dispose" | "other" {
  const c = code.trim().toUpperCase();
  if (c === "R1") return "energy";
  if (/^R([2-9]|1[01])$/.test(c)) return "recycle";
  if (c.startsWith("D")) return "dispose";
  return "other";
}

export function wasteFields(items: WasteItem[], file: string) {
  const sum = (xs: WasteItem[]) => xs.reduce((a, b) => a + b.tonnes, 0);
  const where = (xs: WasteItem[]) => [
    src(file, `Szállítások lap, ${rowsText(xs.map((x) => x.n))}`),
  ];
  const haz = items.filter((i) => i.hazardous);
  const recycle = items.filter((i) => treatmentClass(i.treatment) === "recycle");
  const energy = items.filter((i) => treatmentClass(i.treatment) === "energy");
  const dispose = items.filter((i) => treatmentClass(i.treatment) === "dispose");
  const total = sum(items);
  return [
    field("H01", total, where(items)),
    field("H02", sum(haz), where(haz)),
    field("H03", total - sum(haz), where(items.filter((i) => !i.hazardous))),
    field("H04", sum(recycle), where(recycle)),
    field("H05", sum(energy), where(energy)),
    field("H06", sum(dispose), where(dispose)),
    field("H07", pct(sum(recycle), total), where(items)),
  ];
}

export function processHulladek(files: InputFile[]): PartResult {
  const f = firstOfKind(files, "hulladek");
  const found = f
    ? findTable(f, "szallitas", "hulladekkod|ewc", {
        date: "atadas|datum",
        code: "hulladekkod|ewc",
        hazardous: "veszelyes",
        qty: "mennyiseg|tomeg",
        unit: "mertekegyseg|egyseg",
        treatment: "kezelesi kod|kezelesi mod|kezeles",
      })
    : null;
  const t = found?.table ?? null;
  if (!f || !t) {
    return {
      fields: missingFields(H_IDS, f?.name ?? "hulladékátadási igazolások"),
      anomalies: f && found ? [columnsAnomaly(f, found.missing, ["H01"])] : [],
      questions: [],
    };
  }
  const items: WasteItem[] = [];
  for (const { cells, n } of t.rows) {
    const year = toIso(cells[t.col.date])?.slice(0, 4);
    if (year && Number(year) !== TARGYEV) continue; // outside the reporting year
    const qty = toNum(cells[t.col.qty]);
    const unit = unitOf(cells[t.col.unit]);
    if (qty === null || unit === "?") continue;
    const code = String(cells[t.col.code] ?? "").trim();
    items.push({
      n,
      tonnes: unit === "kg" ? qty / 1000 : qty,
      hazardous: code.endsWith("*") || norm(cells[t.col.hazardous]) === "igen",
      treatment: String(cells[t.col.treatment] ?? ""),
      unit,
    });
  }
  const anomalies: Anomaly[] = [];
  const inTonnes = items.filter((i) => i.unit === "t");
  if (inTonnes.length > 0) {
    anomalies.push({
      code: "MERTEKEGYSEG_TONNA",
      message: tText("hu", "a.MERTEKEGYSEG_TONNA", { n: inTonnes.length }),
      file: f.name,
      fields: ["H01"],
    });
  }
  return { fields: wasteFields(items, f.name), anomalies, questions: [] };
}
