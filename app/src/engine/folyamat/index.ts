/**
 * The pipeline: files + answers + overrides -> one Report -> the submission JSON.
 * Pure functions, no browser APIs, so the whole thing runs in tests and in Node.
 */
import mezok from "../shared/data/mezok.json";
import { processSzamlak } from "../szamlak";
import { tr } from "../szamlak/strings";
import { processTablazatok } from "../tablazatok";
import { processTulajdonos } from "../tulajdonos";
import {
  FIELD_IDS,
  type Anomaly,
  type Answers,
  type FieldId,
  type FieldResult,
  type InputFile,
  type Overrides,
  type Question,
  type Report,
  type Value,
} from "../shared/types";

/** Marker used as the "file" of a source when the owner typed the value over the computed one. */
export const OVERRIDE_FILE = "kézzel javítva";

type FieldMeta = { id: string; tipus: "szam" | "egesz" | "logikai"; tizedes?: number };
const META = new Map<string, FieldMeta>((mezok.mezok as FieldMeta[]).map((m) => [m.id, m]));
const CEGEK = mezok.cegek as { azonosito: string; cegnev: string }[];

/**
 * Only real cases go into the submitted anomaly list. A missing table column (a
 * HIANYZO_SZAMLA with a file) and a model-read invoice (an.ai / an.ai.img) keep their warning on
 * the dashboard but do not borrow an official code.
 */
export function isOfficialAnomaly(a: Anomaly): boolean {
  if (a.code === "HIANYZO_SZAMLA" && a.file) return false;
  if (a.code === "SZKENNELT_DOKUMENTUM" && a.file) {
    const name = a.file.split(/[\\/]/).pop() ?? a.file;
    for (const lang of ["hu", "en"] as const)
      for (const key of ["an.ai", "an.ai.img"] as const)
        if (a.message === tr(lang, key, { file: name })) return false;
  }
  return true;
}

const describe = (v: Value | null) => (v === null ? "nincs érték" : String(v));

/** Same field twice (should not happen): keep the one that has a value. */
function mergeFields(parts: FieldResult[][]): Map<FieldId, FieldResult> {
  const map = new Map<FieldId, FieldResult>();
  for (const f of parts.flat()) {
    const old = map.get(f.id);
    if (!old || (old.value === null && f.value !== null)) map.set(f.id, f);
  }
  return map;
}

function dedupeAnomalies(list: Anomaly[]): Anomaly[] {
  const seen = new Set<string>();
  return list.filter((a) => {
    const key = [a.code, a.file ?? "", a.fields.join(",")].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function dedupeQuestions(list: Question[]): Question[] {
  const seen = new Set<string>();
  return list.filter((q) => !seen.has(q.id) && !!seen.add(q.id));
}

/** Company name and (when the folder name did not tell) its id, from the company data file. */
export function companyOf(files: InputFile[], ceg?: string) {
  const json = files.find((f) => f.kind === "cegadatok")?.json as { cegnev?: unknown } | undefined;
  const cegnev = typeof json?.cegnev === "string" ? json.cegnev : "";
  const byId = CEGEK.find((c) => c.azonosito === ceg);
  const byName = CEGEK.find((c) => cegnev !== "" && c.cegnev === cegnev);
  return {
    ceg: ceg ?? byName?.azonosito ?? "",
    cegnev: cegnev || byId?.cegnev || "",
  };
}

/**
 * `ceg` is optional so callers with three arguments keep working; without it the id is guessed
 * from the company name in the data file.
 */
export function buildReport(
  files: InputFile[],
  answers: Answers,
  overrides: Overrides,
  ceg?: string,
): Report {
  const a = processSzamlak(files, answers);
  const b = processTablazatok(files, answers);
  const c = processTulajdonos(files, answers, [...a.anomalies, ...b.anomalies]);
  const byId = mergeFields([a.fields, b.fields, c.fields]);

  const fields: FieldResult[] = FIELD_IDS.map((id) => {
    const computed = byId.get(id) ?? { id, value: null, formula: "", sources: [] };
    const over = overrides[id];
    if (over === undefined) return computed;
    return {
      id,
      value: over,
      formula: OVERRIDE_FILE,
      sources: [
        ...computed.sources,
        {
          file: OVERRIDE_FILE,
          where: `Az érték kézzel javítva. Számolt érték: ${describe(computed.value)}.`,
        },
      ],
    };
  });

  return {
    ...companyOf(files, ceg),
    fields,
    anomalies: dedupeAnomalies([...a.anomalies, ...b.anomalies]),
    questions: dedupeQuestions([...a.questions, ...b.questions, ...c.questions]),
    answers,
    overrides,
  };
}

/** Fields with no value at all (neither computed nor typed in): the submission fills 0/false. */
export function missingFields(report: Report): FieldId[] {
  return report.fields.filter((f) => f.value === null).map((f) => f.id);
}

export type Submission = {
  formatum: string;
  ceg: string;
  ertekek: Record<string, number | boolean>;
  anomaliak: string[];
  forrasok: Record<string, string>;
};

function coerce(meta: FieldMeta, value: Value | null): number | boolean {
  if (meta.tipus === "logikai") return value === null ? false : Boolean(value);
  const n = value === null ? 0 : Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  // Whole-number fields are rounded; the others go out unrounded (the format allows it).
  return meta.tipus === "egesz" ? Math.round(safe) : safe;
}

/** Exactly the shape of FORMATUM.md. All 54 keys, numbers as numbers, booleans as booleans. */
export function toSubmissionJson(report: Report): Submission {
  const ertekek: Submission["ertekek"] = {};
  const forrasok: Submission["forrasok"] = {};
  for (const f of report.fields) {
    const meta = META.get(f.id);
    if (!meta) continue;
    ertekek[f.id] = coerce(meta, f.value);
    if (f.sources.length > 0) {
      forrasok[f.id] = f.sources.map((s) => `${s.file} – ${s.where}`).join("; ");
    }
  }
  return {
    formatum: mezok.formatum,
    ceg: report.ceg,
    ertekek,
    anomaliak: [...new Set(report.anomalies.filter(isOfficialAnomaly).map((x) => x.code))],
    forrasok,
  };
}

/** The format check of ellenorzo.py (validate), for the tests and as a last guard. Empty = fine. */
export function validateSubmission(d: Submission): string[] {
  const errs: string[] = [];
  if (d.formatum !== mezok.formatum) errs.push("formatum");
  if (!CEGEK.some((c) => c.azonosito === d.ceg)) errs.push("ceg");
  for (const [k, v] of Object.entries(d.ertekek)) {
    const m = META.get(k);
    if (!m) errs.push(`Ismeretlen mező: ${k}`);
    else if (m.tipus === "logikai" && typeof v !== "boolean") errs.push(`${k}: logikai kell`);
    else if (m.tipus === "egesz" && !(typeof v === "number" && Number.isInteger(v)))
      errs.push(`${k}: egész kell`);
    else if (m.tipus === "szam" && typeof v !== "number") errs.push(`${k}: szám kell`);
  }
  for (const id of META.keys()) if (!(id in d.ertekek)) errs.push(`Hiányzik: ${id}`);
  const codes = new Set(mezok.anomalia_kodok.map((x) => x.kod));
  for (const c of d.anomaliak) if (!codes.has(c)) errs.push(`Ismeretlen anomáliakód: ${c}`);
  return errs;
}

export const submissionFileName = (ceg: string) => `MKIK-ESG-2026_${ceg}.json`;
