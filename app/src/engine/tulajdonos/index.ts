/**
 * The owner's own questions: what no document can tell (certificates, water stress, air
 * reporting, plans, why a vehicle left). They never change one of the 54 values; the answers
 * go into the report's own section. Pure.
 */
import type { Anomaly, Answers, InputFile, PartResult, Question, Report } from "../shared/types";
import { tt, type TextKey } from "./texts";

export const PREFIX = "tulajdonos.";
/** What a skipped text question stores: it counts as answered, and the report says "no data". */
export const SKIPPED = "–";

type Kind = "jarmu" | "cert" | "vizstressz" | "lair" | "tervek";

const PLATE = /\b[A-Z]{2,}-\d+\b/g;

/** Plates named by the FLOTTA_VALTOZAS anomalies (their message lists them). */
export function changedPlates(anomalies: Anomaly[]): string[] {
  const found = new Set<string>();
  for (const a of anomalies) {
    if (a.code !== "FLOTTA_VALTOZAS") continue;
    for (const m of a.message.match(PLATE) ?? []) found.add(m);
  }
  return [...found].sort();
}

const question = (kind: Kind, type: Question["type"], vars?: Record<string, string>): Question => ({
  id: PREFIX + kind,
  text: tt("hu", `q.${kind}` as TextKey, vars),
  type,
  fields: [],
  hint: tt("hu", `h.${kind}` as TextKey),
});

/**
 * The questions to ask. The vehicle question only appears when the other parts found a vehicle
 * that left the fleet list.
 */
export function processTulajdonos(
  _files: InputFile[],
  _answers: Answers,
  anomalies: Anomaly[],
): PartResult {
  const questions: Question[] = [];
  const plates = changedPlates(anomalies);
  if (plates.length > 0) {
    questions.push(question("jarmu", "szoveg", { plates: plates.join(", ") }));
  }
  questions.push(
    question("cert", "szoveg"),
    question("vizstressz", "igen-nem"),
    question("lair", "igen-nem"),
    question("tervek", "szoveg"),
  );
  return { fields: [], anomalies: [], questions };
}

/** The same question in the screen's language (the stored text is Hungarian). */
export function questionText(q: Question, lang: "hu" | "en") {
  if (lang === "hu" || !q.id.startsWith(PREFIX)) return { text: q.text, hint: q.hint };
  const kind = q.id.slice(PREFIX.length);
  const plates = (q.text.match(PLATE) ?? []).join(", ");
  return {
    text: tt(lang, `q.${kind}` as TextKey, { plates }),
    hint: tt(lang, `h.${kind}` as TextKey),
  };
}

export type OwnerRow = { id: string; label: string; answer: string; source: string };

/** The report section: one row per owner question; unanswered or skipped = "no data". */
export function ownerRows(report: Report, lang: "hu" | "en"): OwnerRow[] {
  return report.questions
    .filter((q) => q.id.startsWith(PREFIX))
    .map((q) => {
      const kind = q.id.slice(PREFIX.length);
      const a = report.answers[q.id];
      let answer = tt(lang, "r.noData");
      if (typeof a === "boolean") answer = tt(lang, a ? "r.yes" : "r.no");
      else if (typeof a === "string" && a.trim() !== "" && a !== SKIPPED) answer = a.trim();
      const has = answer !== tt(lang, "r.noData");
      return {
        id: q.id,
        label: tt(lang, `r.${kind}` as TextKey),
        answer,
        source: has ? tt(lang, "r.source") : "",
      };
    });
}
