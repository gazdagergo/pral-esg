// Card 1 (Számlák): E01-E11, G01-G04, V01 from the invoices, statements and the solar sheet.
import type { Answers, InputFile, PartResult } from "../shared/types";
import { szamol } from "./szamol";
import type { SzLang } from "./strings";

/** `lang` only changes the language of the texts (anomalies, questions, formulas, sources). */
export function processSzamlak(
  files: InputFile[],
  answers: Answers,
  lang: SzLang = "hu",
): PartResult {
  return szamol(files, answers, lang);
}
