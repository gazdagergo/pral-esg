/** Pure helpers for the upload page: paths, company id, the "what did we find" summary. */
import mezok from "../shared/data/mezok.json";
import type { DocKind, InputFile } from "../shared/types";

const SUPPORTED = ["pdf", "xlsx", "json", "jpg", "jpeg", "png"];

export const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

/** Files the program can use. Notes, thumbnails and the like are skipped silently. */
export const isSupported = (path: string) => {
  const name = path.split("/").pop() ?? path;
  return !name.startsWith(".") && !name.startsWith("~$") && SUPPORTED.includes(extOf(name));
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

export function summarize(files: InputFile[]): Summary {
  const counts = new Map<DocKind, number>();
  let images = 0;
  for (const f of files) {
    if (f.isImage) images++;
    else counts.set(f.kind, (counts.get(f.kind) ?? 0) + 1);
  }
  return {
    kinds: ORDER.filter((k) => counts.has(k)).map((kind) => ({ kind, count: counts.get(kind)! })),
    images,
    total: files.length,
    unknown: counts.get("ismeretlen") ?? 0,
  };
}
