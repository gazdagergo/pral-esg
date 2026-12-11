/** Pure helpers for the upload page: paths, company id, the "what did we find" summary. */
import { parseUtility } from "../szamlak/parse";
import { aiReadOf } from "../szamlak/ai";
import mezok from "../shared/data/mezok.json";
import { extOf, isJunk, type ReadFile } from "../shared/convert";
import type { DocKind, InputFile } from "../shared/types";

export { extOf };

/**
 * Every file is kept and reported (a format we cannot open becomes a warning, not a gap). Only
 * system leftovers and the owner's answer sheet, which the program never reads, are skipped.
 */
export const isSupported = (path: string) => {
  const name = (path.split("/").pop() ?? path).toLowerCase();
  return !isJunk(path) && !name.startsWith("tulajdonosi_valaszok");
};

/** `01_Kovaszos/szamlak/x.pdf` -> `szamlak/x.pdf`. The first segment is the folder itself. */
export function stripRoot(path: string): { root: string; inner: string } {
  const parts = path.replaceAll("\\", "/").split("/").filter(Boolean);
  if (parts.length <= 1) return { root: "", inner: parts.join("/") };
  return { root: parts[0] ?? "", inner: parts.slice(1).join("/") };
}

/** Company id from a folder name such as `03_Tiszaut_Trans_Kft`; "" when it is not one we know. */
export function cegFromFolder(folder: string): string {
  const m = /^(\d{2})(?!\d)/.exec(folder.trim());
  const id = m?.[1] ?? "";
  return mezok.cegek.some((c) => c.azonosito === id) ? id : "";
}

export type Summary = {
  /** Count per document kind, only kinds that appear; scanned images are counted apart. */
  kinds: { kind: DocKind; count: number }[];
  images: number;
  total: number;
  unknown: number;
  /** Files we could not open at all (unsupported or broken). */
  failed: number;
};

const ORDER: DocKind[] = [
  "villamos",
  "foldgaz",
  "tavho",
  "viz",
  "uzemanyag",
  "pb_gaz",
  "napelem",
  "flotta",
  "letszam",
  "baleset",
  "hulladek",
  "cegadatok",
];

/** A file we could not open: the person must type the numbers or send another format. */
export const isFailed = (f: InputFile) => {
  const r = (f as ReadFile).read;
  return r === "unsupported" || r === "broken";
};

export type FixKey = "xlsx" | "pdf" | "image" | "unzip" | "eml" | "other" | "broken";

/** What to do with a file we could not open (the key of the instruction text). */
export function fixOf(f: InputFile): FixKey {
  if ((f as ReadFile).read === "broken") return "broken";
  const ext = extOf(f.name);
  if (["xls", "ods", "numbers"].includes(ext)) return "xlsx";
  if (["doc", "docx", "odt", "rtf", "pages", "ppt", "pptx"].includes(ext)) return "pdf";
  if (["heic", "heif", "tif", "tiff", "svg"].includes(ext)) return "image";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "unzip";
  if (["eml", "msg"].includes(ext)) return "eml";
  return "other";
}

export type FileState = "ok" | "ai" | "scan" | "failed";

/** One word per file for the list: read, read by the model (check it), a scan, or not opened. */
export function fileState(f: InputFile): FileState {
  if (isFailed(f)) return "failed";
  if ((f.json as { ai?: unknown } | undefined)?.ai) return "ai";
  if (f.isImage || (f as ReadFile).read === "scan") return "scan";
  return "ok";
}

export function summarize(files: InputFile[]): Summary {
  const counts = new Map<DocKind, number>();
  let images = 0;
  let failed = 0;
  for (const f of files) {
    if (isFailed(f)) failed++;
    else if (f.isImage || (f as ReadFile).read === "scan") images++;
    else counts.set(f.kind, (counts.get(f.kind) ?? 0) + 1);
  }
  return {
    kinds: ORDER.filter((k) => counts.has(k)).map((kind) => ({ kind, count: counts.get(kind)! })),
    images,
    total: files.length,
    unknown: counts.get("ismeretlen") ?? 0,
    failed,
  };
}

/** Kinds a person can pick for a file we could not place. */
export const PICKABLE: DocKind[] = ORDER.filter((k) => k !== "cegadatok");

/** Files we could not place (images included): the person chooses what they are. */
export const unknownFiles = (files: InputFile[]) =>
  files.filter((f) => f.kind === "ismeretlen" && !isFailed(f));

/** A utility invoice with text whose quantity the rule-based reader could not find. */
export function needsAi(f: InputFile): boolean {
  if (f.isImage || !(f.text ?? "").trim() || aiReadOf(f)) return false;
  const d = parseUtility(f);
  return !!d && !d.isCorrection && d.qty === null;
}

/**
 * A scanned utility bill (image, or a PDF without text) the model could read: not fuel statements
 * (the fuel page has its own line-by-line reader) and not already read.
 */
export function needsScanAi(f: InputFile): boolean {
  const scanned = f.isImage || (f as ReadFile).read === "scan";
  if (!scanned || isFailed(f) || aiReadOf(f)) return false;
  return (
    f.kind === "villamos" ||
    f.kind === "foldgaz" ||
    f.kind === "tavho" ||
    f.kind === "viz" ||
    f.kind === "ismeretlen"
  );
}

/** The file with a new kind (and without an old model reading, which belonged to the old kind). */
export const withKind = (f: InputFile, kind: DocKind): InputFile => {
  const { json: _json, ...rest } = f;
  void _json;
  return { ...rest, kind, ...(kind === "cegadatok" && f.json ? { json: f.json } : {}) };
};
