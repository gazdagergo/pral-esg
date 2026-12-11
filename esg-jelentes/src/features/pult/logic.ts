/** Pure helpers of the dashboard: field grouping, number formatting, status counts. */
import mezok from "../shared/data/mezok.json";
import type {
  Anomaly,
  AnomalyCode,
  Answers,
  FieldId,
  FieldResult,
  Question,
  Value,
} from "../shared/types";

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

/** Info = the machine already handled it; check = the manager may need to decide. */
export type Level = "info" | "check";

const INFO_CODES: AnomalyCode[] = [
  "NEM_UZEMANYAG_TETEL",
  "HELYESBITO_SZAMLA",
  "IDOSZAK_ATNYULIK",
  "MERTEKEGYSEG_MJ",
  "MERTEKEGYSEG_GJ",
  "MERTEKEGYSEG_TONNA",
  "MERTEKEGYSEG_DARAB_KG",
  "FLOTTA_VALTOZAS",
];

/** Files of scanned documents whose questions are all answered (so the scan is "read out"). */
export function handledScans(questions: Question[], answers: Answers): Set<string> {
  const byFile = new Map<string, boolean>();
  for (const q of questions) {
    if (!q.imageFile) continue;
    byFile.set(q.imageFile, (byFile.get(q.imageFile) ?? true) && isAnswered(q, answers));
  }
  return new Set([...byFile].filter(([, ok]) => ok).map(([f]) => f));
}

export function levelOf(a: Anomaly, handled: Set<string> = new Set()): Level {
  if (INFO_CODES.includes(a.code)) return "info";
  if (a.code === "SZKENNELT_DOKUMENTUM" && a.file && handled.has(a.file)) return "info";
  return "check";
}

export type AnomalyGroup = {
  code: AnomalyCode;
  level: Level;
  items: Anomaly[];
  files: string[];
  /** Keys of every item (for acknowledging the whole group at once). */
  keys: string[];
};

/** One group per code and level; "check" groups first, otherwise in order of appearance. */
export function groupAnomalies(
  anomalies: Anomaly[],
  handled: Set<string> = new Set(),
): AnomalyGroup[] {
  const map = new Map<string, AnomalyGroup>();
  for (const a of anomalies) {
    const level = levelOf(a, handled);
    const k = `${level}|${a.code}`;
    let g = map.get(k);
    if (!g) {
      g = { code: a.code, level, items: [], files: [], keys: [] };
      map.set(k, g);
    }
    g.items.push(a);
    g.keys.push(anomalyKey(a));
    if (a.file && !g.files.includes(a.file)) g.files.push(a.file);
  }
  const all = [...map.values()];
  return [...all.filter((g) => g.level === "check"), ...all.filter((g) => g.level === "info")];
}

/** The owner part ("tulajdonos.") never feeds the 54 fields, so it is always optional. */
const OWNER_PREFIX = "tulajdonos.";
export const isRequired = (q: Question) => q.type !== "szoveg" && !q.id.startsWith(OWNER_PREFIX);

/** Yes/no questions with no picture fit a compact one-line row; the rest keep their card. */
export const isCompact = (q: Question) => isRequired(q) && q.type === "igen-nem" && !q.imageFile;

export type Status = {
  openQuestions: number;
  openWarnings: number;
  missing: number;
  ready: boolean;
};

/** Open text questions are optional and info warnings never block, so neither is counted. */
export function statusOf(
  questions: Question[],
  anomalies: Anomaly[],
  acked: string[],
  answers: Answers,
  fields: FieldResult[],
  overrides: Partial<Record<FieldId, Value>>,
): Status {
  const openQuestions = questions.filter((q) => isRequired(q) && !isAnswered(q, answers)).length;
  const handled = handledScans(questions, answers);
  const openWarnings = anomalies.filter(
    (a) => levelOf(a, handled) === "check" && !acked.includes(anomalyKey(a)),
  ).length;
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
