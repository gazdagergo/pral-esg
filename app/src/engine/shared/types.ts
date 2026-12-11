/**
 * The contract between the cards. Every card reads these types and nobody changes them without
 * telling the lead: a change here touches all four builders.
 */

export const FIELD_IDS = [
  "E01",
  "E02",
  "E03",
  "E04",
  "E05",
  "E06",
  "E07",
  "E08",
  "E09",
  "E10",
  "E11",
  "G01",
  "G02",
  "G03",
  "G04",
  "T01",
  "T02",
  "T03",
  "V01",
  "H01",
  "H02",
  "H03",
  "H04",
  "H05",
  "H06",
  "H07",
  "M01",
  "M02",
  "M03",
  "M04",
  "M05",
  "M06",
  "M07",
  "M08",
  "M09",
  "M10",
  "S01",
  "S02",
  "S03",
  "S04",
  "J01",
  "J02",
  "J03",
  "J04",
  "J05",
  "J06",
  "C01",
  "C02",
  "P01",
  "P02",
  "P03",
  "P04",
  "P05",
  "P06",
] as const;

export type FieldId = (typeof FIELD_IDS)[number];
export type Value = number | boolean;

export type DocKind =
  | "villamos"
  | "foldgaz"
  | "tavho"
  | "viz"
  | "uzemanyag"
  | "pb_gaz"
  | "napelem"
  | "flotta"
  | "letszam"
  | "baleset"
  | "hulladek"
  | "cegadatok"
  | "ismeretlen";

/** One input file after convert.ts. Only the fields its kind needs are filled. */
export type InputFile = {
  path: string;
  name: string;
  kind: DocKind;
  /** PDF text (empty string when the PDF has no text layer, e.g. a scan). */
  text?: string;
  /** Excel: every sheet as rows of raw cells. */
  sheets?: Record<string, unknown[][]>;
  /** JSON file, parsed. */
  json?: unknown;
  isImage: boolean;
  /** Small data-URL thumbnail of a scanned image, for the board's question card. */
  preview?: string;
};

/** Where a number came from: the file and the invoice line or table row, as plain text. */
export type Source = { file: string; where: string };

export type FieldResult = {
  id: FieldId;
  value: Value | null;
  formula: string;
  sources: Source[];
};

export type AnomalyCode =
  | "HIANYZO_SZAMLA"
  | "HELYESBITO_SZAMLA"
  | "IDOSZAK_ATNYULIK"
  | "KIUGRO_ERTEK"
  | "SZKENNELT_DOKUMENTUM"
  | "NEM_UZEMANYAG_TETEL"
  | "FLOTTA_VALTOZAS"
  | "MERTEKEGYSEG_MJ"
  | "MERTEKEGYSEG_GJ"
  | "MERTEKEGYSEG_TONNA"
  | "MERTEKEGYSEG_DARAB_KG"
  | "MINIMALBER_ALATT";

export type Anomaly = {
  code: AnomalyCode;
  message: string;
  file?: string;
  fields: FieldId[];
};

export type Question = {
  id: string;
  text: string;
  type: "igen-nem" | "szam" | "szoveg";
  fields: FieldId[];
  imageFile?: string;
  hint?: string;
};

/** A text answer (type "szoveg") is a string; a skipped one is "–". */
export type Answers = Record<string, boolean | number | string>;
export type Overrides = Partial<Record<FieldId, Value>>;

export type PartResult = {
  fields: FieldResult[];
  anomalies: Anomaly[];
  questions: Question[];
};

export type Report = {
  ceg: string;
  cegnev: string;
  fields: FieldResult[];
  anomalies: Anomaly[];
  questions: Question[];
  answers: Answers;
  overrides: Overrides;
};

export const KEY_INPUTS = "esg.inputs";
export const KEY_ANSWERS = "esg.answers";
export const KEY_OVERRIDES = "esg.overrides";
export const KEY_CEG = "esg.ceg";
