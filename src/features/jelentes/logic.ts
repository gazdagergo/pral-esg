/** Pure helpers for the printable report: groups, number formatting, the questionnaire answers. */
import mezok from "../shared/data/mezok.json";
import kerdoiv from "../shared/data/kerdoiv.json";
import type { FieldId, FieldResult, Report, Source, Value } from "../shared/types";

type Meta = {
  id: FieldId;
  megnevezes: string;
  mertekegyseg: string;
  tipus: "szam" | "egesz" | "logikai";
  tizedes?: number;
  hivatkozas: string;
};
export const META = new Map<string, Meta>((mezok.mezok as Meta[]).map((m) => [m.id, m]));

/** VSME basic module sections, by the first letter of the field id. */
export const GROUPS = [
  { key: "B3", letters: ["E", "G"] },
  { key: "B5", letters: ["T"] },
  { key: "B6", letters: ["V"] },
  { key: "B7", letters: ["H"] },
  { key: "B8", letters: ["M"] },
  { key: "B9", letters: ["S"] },
  { key: "B10", letters: ["J"] },
  { key: "B11", letters: ["C"] },
  { key: "B2", letters: ["P"] },
] as const;
export type GroupKey = (typeof GROUPS)[number]["key"];

export function groupFields(fields: FieldResult[]) {
  return GROUPS.map((g) => ({
    key: g.key,
    fields: fields.filter((f) => (g.letters as readonly string[]).includes(f.id.charAt(0))),
  })).filter((g) => g.fields.length > 0);
}

export function formatValue(id: FieldId, value: Value | null, lang: "hu" | "en"): string {
  const m = META.get(id);
  if (value === null) return "–";
  if (!m || m.tipus === "logikai" || typeof value === "boolean") {
    return value ? (lang === "hu" ? "igen" : "yes") : lang === "hu" ? "nem" : "no";
  }
  const d = m.tipus === "egesz" ? 0 : (m.tizedes ?? 0);
  const num = value.toLocaleString(lang === "hu" ? "hu-HU" : "en-GB", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
  return m.mertekegyseg && m.mertekegyseg !== "–" ? `${num} ${m.mertekegyseg}` : num;
}

const baseName = (p: string) => p.split("/").pop() ?? p;

/** One short line for the report: the first source, and how many more there are. */
export function sourceLine(sources: Source[], more: (n: number) => string): string {
  if (sources.length === 0) return "";
  const first = sources[0];
  if (!first) return "";
  const head = first.where ? `${baseName(first.file)} – ${first.where}` : baseName(first.file);
  return sources.length > 1 ? `${head} (${more(sources.length - 1)})` : head;
}

export type QuestionnaireRow = {
  id: string;
  text: string;
  answer: string;
  fieldIds: FieldId[];
};

const KQ = kerdoiv.kerdesek as { id: string; kerdes: string }[];

/** K01–K22: each question points at its field through `hivatkozas` ("... · kérdőív K05"). */
export function questionnaire(report: Report, lang: "hu" | "en"): QuestionnaireRow[] {
  const byId = new Map(report.fields.map((f) => [f.id, f]));
  const noData = lang === "hu" ? "nincs adat" : "no data";
  const fieldFor = new Map<string, FieldId>();
  for (const m of META.values()) {
    const k = /K\d\d/.exec(m.hivatkozas)?.[0];
    if (k) fieldFor.set(k, m.id);
  }
  return KQ.map((q) => {
    if (q.id === "K20") {
      const c = [byId.get("C01"), byId.get("C02")];
      const known = c.some((f) => f && f.value !== null);
      const yes = c.some((f) => typeof f?.value === "number" && f.value > 0);
      const answer = !known ? noData : formatValue("P01", yes, lang);
      return { id: q.id, text: q.kerdes, answer, fieldIds: ["C01", "C02"] };
    }
    const id = fieldFor.get(q.id);
    const f = id ? byId.get(id) : undefined;
    return {
      id: q.id,
      text: q.kerdes,
      answer: id && f && f.value !== null ? formatValue(id, f.value, lang) : noData,
      fieldIds: id ? [id] : [],
    };
  });
}
