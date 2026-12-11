// Card 4 (Folyamat) fills this in. Stub: an empty report so the other cards compile.
import type { Answers, InputFile, Overrides, Report } from "../shared/types";

export function buildReport(_files: InputFile[], answers: Answers, overrides: Overrides): Report {
  return {
    ceg: "",
    cegnev: "",
    fields: [],
    anomalies: [],
    questions: [],
    answers,
    overrides,
  };
}
