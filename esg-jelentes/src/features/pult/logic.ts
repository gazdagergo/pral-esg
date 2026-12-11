/** Pure helpers of the dashboard: field grouping, number formatting, status counts. */
import mezok from "../shared/data/mezok.json";
import type { Anomaly, Answers, FieldId, FieldResult, Question, Value } from "../shared/types";

export type GroupId = "energia" | "kibocsatas" | "vizHulladek" | "emberek" | "szabalyzatok";

export const GROUP_ORDER: GroupId[] = [
  "energia",
  "kibocsatas",
  "vizHulladek",
  "emberek",
  "szabalyzatok",
];

/** E = energy, G = emissions, T/V/H = site, water, waste, M/S/J = people, C/P = policies. */
export function groupOf(id: FieldId): GroupId {
  switch (id[0]) {
    case "E":
      return "energia";
    case "G":
      return "kibocsatas";
    case "T":
    case "V":
    case "H":
      return "vizHulladek";
    case "M":
    case "S":
    case "J":
      return "emberek";
    default:
      return "szabalyzatok";
  }
}

export type FieldMeta = {
  id: FieldId;
  name: string;
  unit: string;
  type: "szam" | "egesz" | "logikai";
  decimals: number;
};

type RawField = {
  id: string;
  megnevezes: string;
  mertekegyseg: string;
  tipus: string;
  tizedes?: number;
};

export const FIELD_META: Record<string, FieldMeta> = Object.fromEntries(
  (mezok.mezok as RawField[]).map((m) => [
    m.id,
    {
      id: m.id as FieldId,
      name: m.megnevezes,
      unit: m.mertekegyseg === "–" ? "" : m.mertekegyseg,
      type: m.tipus as FieldMeta["type"],
      decimals: m.tipus === "egesz" ? 0 : (m.tizedes ?? 2),
    },
  ]),
);

/** Display value: rounded to the field's decimals (the JSON keeps the unrounded number). */
export function formatValue(
  meta: Pick<FieldMeta, "type" | "decimals">,
  value: Value | null | undefined,
  lang: "hu" | "en",
): string {
  if (value === null || value === undefined) return "–";
  if (typeof value === "boolean") {
    return value ? (lang === "hu" ? "Igen" : "Yes") : lang === "hu" ? "Nem" : "No";
  }
  if (!Number.isFinite(value)) return "–";
  const digits = meta.type === "egesz" ? 0 : meta.decimals;
  return value.toLocaleString(lang === "hu" ? "hu-HU" : "en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

export function anomalyKey(a: Anomaly): string {
  return `${a.code}|${a.file ?? ""}|${a.fields.join(",")}`;
}

export const isAnswered = (q: Question, answers: Answers) => answers[q.id] !== undefined;

export type Status = {
  openQuestions: number;
  openWarnings: number;
  missing: number;
  ready: boolean;
};

export function statusOf(
  questions: Question[],
  anomalies: Anomaly[],
  acked: string[],
  answers: Answers,
  fields: FieldResult[],
  overrides: Partial<Record<FieldId, Value>>,
): Status {
  const openQuestions = questions.filter((q) => !isAnswered(q, answers)).length;
  const openWarnings = anomalies.filter((a) => !acked.includes(anomalyKey(a))).length;
  const byId = new Map(fields.map((f) => [f.id, f]));
  const missing = Object.keys(FIELD_META).filter((id) => {
    const v = overrides[id as FieldId] ?? byId.get(id as FieldId)?.value;
    return v === null || v === undefined;
  }).length;
  return { openQuestions, openWarnings, missing, ready: openQuestions === 0 && openWarnings === 0 };
}

/** Parse the text of a number box: accepts "1 234,5" and "1234.5"; null when not a number. */
/** Adds up one number per line (or separated by "+"); null if any part is not a number. */
export function sumLines(text: string): number | null {
  const parts = text
    .split(/[\n+;]/)
    .map((p) => p.trim())
    .filter((p) => p !== "");
  if (parts.length === 0) return null;
  let total = 0;
  for (const p of parts) {
    const n = parseNumber(p);
    if (n === null) return null;
    total += n;
  }
  return total;
}

export function parseNumber(text: string): number | null {
  const t = text.replace(/\s/g, "").replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
