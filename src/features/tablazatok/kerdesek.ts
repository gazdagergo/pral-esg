/** Questions for what the documents cannot tell (policies, corruption, protected area) and the company data. Pure. */
import type {
  Answers,
  FieldId,
  FieldResult,
  InputFile,
  PartResult,
  Question,
  Source,
} from "../shared/types";
import { field, firstOfKind, src } from "./tabla";
import { tText, type TextKey } from "./texts";

const ANSWER_FILE = "Cégvezetői válasz";
const answerSource = (q: Question): Source => src(ANSWER_FILE, q.text);

const yesNo = (id: string, fields: FieldId[], hint = false): Question => ({
  id,
  text: tText("hu", `q.${id}` as TextKey),
  type: "igen-nem",
  fields,
  ...(hint ? { hint: tText("hu", `h.${id}` as TextKey) } : {}),
});

const number = (id: string, fields: FieldId[], hint = false): Question => ({
  id,
  text: tText("hu", `q.${id}` as TextKey),
  type: "szam",
  fields,
  ...(hint ? { hint: tText("hu", `h.${id}` as TextKey) } : {}),
});

const bool = (a: Answers, id: string): boolean | null =>
  typeof a[id] === "boolean" ? (a[id] as boolean) : null;
const num = (a: Answers, id: string): number | null =>
  typeof a[id] === "number" && Number.isFinite(a[id]) ? (a[id] as number) : null;

/** Sum of a numeric site property from the company data json; null if it is not there. */
export function siteTotal(json: unknown, key: string): number | null {
  const sites = (json as { telephelyek?: unknown })?.telephelyek;
  if (!Array.isArray(sites) || sites.length === 0) return null;
  let sum = 0;
  for (const s of sites) {
    const v = (s as Record<string, unknown>)?.[key];
    if (typeof v !== "number" || !Number.isFinite(v)) return null;
    sum += v;
  }
  return sum;
}

export function processKerdesek(files: InputFile[], answers: Answers): PartResult {
  const fields: FieldResult[] = [];
  const questions: Question[] = [];
  const cegadat = firstOfKind(files, "cegadatok");

  // T01, T02: from the company data, else a question
  for (const [id, key] of [
    ["T01", "osszterulet_m2"],
    ["T02", "burkolt_beepitett_terulet_m2"],
  ] as const) {
    const fromDoc = cegadat ? siteTotal(cegadat.json, key) : null;
    if (fromDoc !== null && cegadat) {
      fields.push(field(id, fromDoc, [src(cegadat.name, `telephelyek[].${key}`)]));
    } else {
      const q = number(id, [id]);
      questions.push(q);
      const a = num(answers, id);
      fields.push(field(id, a, a === null ? [] : [answerSource(q)]));
    }
  }

  // T03: never in the documents
  const t03 = yesNo("T03", ["T03"], true);
  questions.push(t03);
  const t03a = bool(answers, "T03");
  fields.push(field("T03", t03a, t03a === null ? [] : [answerSource(t03)]));

  // P01-P06
  for (const id of ["P01", "P02", "P03", "P04", "P05", "P06"] as const) {
    const q = yesNo(id, [id]);
    questions.push(q);
    const a = bool(answers, id);
    fields.push(field(id, a, a === null ? [] : [answerSource(q)]));
  }

  // C01, C02: one click when there was nothing; two numbers only when there was
  const c00 = yesNo("C00", ["C01", "C02"]);
  questions.push(c00);
  const happened = bool(answers, "C00");
  if (happened === true) {
    const q1 = number("C01", ["C01"], true);
    const q2 = number("C02", ["C02"], true);
    questions.push(q1, q2);
    const a1 = num(answers, "C01");
    const a2 = num(answers, "C02");
    fields.push(field("C01", a1, a1 === null ? [] : [answerSource(q1)]));
    fields.push(field("C02", a2, a2 === null ? [] : [answerSource(q2)]));
  } else {
    const s = happened === false ? [answerSource(c00)] : [];
    const v = happened === false ? 0 : null;
    fields.push(field("C01", v, s), field("C02", v, s));
  }

  return { fields, anomalies: [], questions };
}
