/**
 * Card 2: everything from the spreadsheets and the company data (T, H, M, S, J, C, P fields)
 * plus the plain questions for what documents cannot tell.
 * `questions` lists every question that applies, answered or not (look at `answers[q.id]`);
 * a follow-up question (C01/C02) appears once C00 is answered "igen".
 * Question ids: the field id (P01…P06, T01…T03, J03, C01, C02) and C00 for the corruption gate.
 */
import type { Answers, InputFile, PartResult } from "../shared/types";
import { processFlotta } from "./flotta";
import { processHr } from "./hr";
import { processHulladek } from "./hulladek";
import { processKerdesek } from "./kerdesek";

export function processTablazatok(files: InputFile[], answers: Answers): PartResult {
  const parts = [
    processKerdesek(files, answers),
    processHulladek(files),
    processHr(files, answers),
    { fields: [], anomalies: processFlotta(files), questions: [] } satisfies PartResult,
  ];
  return {
    fields: parts.flatMap((p) => p.fields),
    anomalies: parts.flatMap((p) => p.anomalies),
    questions: parts.flatMap((p) => p.questions),
  };
}

export { tText, questionKey, hintKey, formulaKey, anomalyKey } from "./texts";
