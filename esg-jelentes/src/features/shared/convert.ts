/**
 * Bytes in, InputFile out. Wiring only: no interpretation of numbers here (the cards do that).
 * Works in the browser and in Node (scripts/dump-docs.ts).
 */
import { extractText } from "unpdf";
import readXlsxFile from "read-excel-file/browser";
import type { DocKind, InputFile } from "./types";

const kindFromPath = (path: string): DocKind => {
  const p = "/" + path.replaceAll("\\", "/").toLowerCase();
  const name = p.split("/").pop() ?? p;
  if (name.includes("cegadatok")) return "cegadatok";
  if (p.includes("/szamlak/foldgaz/")) return "foldgaz";
  if (p.includes("/szamlak/villamos")) return "villamos";
  if (p.includes("/szamlak/uzemanyag/")) return "uzemanyag";
  if (p.includes("/szamlak/pb_gaz")) return "pb_gaz";
  if (p.includes("/szamlak/viz/")) return "viz";
  if (p.includes("/szamlak/tavho")) return "tavho";
  if (name.includes("napelem")) return "napelem";
  if (p.includes("/flotta/")) return "flotta";
  if (p.includes("/hr/") && name.includes("berszam")) return "letszam";
  if (p.includes("/hr/") && name.includes("munkabaleset")) return "baleset";
  if (p.includes("/hulladek/")) return "hulladek";
  return "ismeretlen";
};

const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

/**
 * `path` is the path inside the uploaded folder (e.g. `szamlak/foldgaz/2025-01_foldgaz_szamla.pdf`).
 * A file that cannot be parsed keeps its kind and gets no text/sheets: the cards then raise an
 * anomaly instead of crashing.
 */
export async function toInputFile(path: string, bytes: Uint8Array): Promise<InputFile> {
  const name = path.replaceAll("\\", "/").split("/").pop() ?? path;
  const ext = extOf(name);
  const file: InputFile = {
    path,
    name,
    kind: kindFromPath(path),
    isImage: ["jpg", "jpeg", "png"].includes(ext),
  };

  try {
    if (ext === "pdf") {
      const { text } = await extractText(bytes, { mergePages: true });
      file.text = text;
    } else if (ext === "xlsx") {
      const sheets = await readXlsxFile(new Blob([bytes as BlobPart]));
      file.sheets = Object.fromEntries(sheets.map((s) => [s.sheet, s.data as unknown[][]]));
    } else if (ext === "json") {
      file.json = JSON.parse(new TextDecoder().decode(bytes));
    }
  } catch {
    // Unreadable file: left without content, see the doc comment above.
  }
  return file;
}
