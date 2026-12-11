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

/** Lower case, no accents: "Villamos energia" -> "villamos energia". */
const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Kind from what is inside the file, for files whose folder or file name tell nothing.
 * PDF text: words typical of each invoice. Excel: header words. JSON: company data keys.
 * Returns "ismeretlen" when nothing fits: the upload page then lets the user choose.
 */
export function kindFromContent(content: {
  text?: string;
  sheets?: Record<string, unknown[][]>;
  json?: unknown;
}): DocKind {
  if (content.text) {
    const t = plain(content.text);
    const rows = (t.match(/^\d{4}\.\d{2}\.\d{2}\.\s.*[a-z]{2,3}-\d{2,4}\s/gm) ?? []).length;
    if (rows >= 2 || /uzemanyagkartya|uzemanyag-?kartya|kartya kivonat/.test(t)) return "uzemanyag";
    if (/pb-?gaz|propan|butan|gazpalack|palack/.test(t)) return "pb_gaz";
    if (/tavho|tavfutes|hoszolgaltat|fogyasztoi hoallomas/.test(t)) return "tavho";
    if (/viz-? ?es csatorna|vizdij|vizfogyasztas|vizszolgaltat|csatornadij/.test(t)) return "viz";
    if (/foldgaz|gazszolgaltat|gazdij|hoertek|futoertek/.test(t)) return "foldgaz";
    if (
      /villamos energia|villamosenergia|aramszolgaltat|aramdij|villanyszamla|halozathasznalat/.test(
        t,
      )
    )
      return "villamos";
    return "ismeretlen";
  }
  if (content.sheets) {
    const heads = Object.values(content.sheets)
      .flatMap((rows) => rows.slice(0, 15))
      .map((r) => (r ?? []).map((c) => plain(String(c ?? ""))).join("|"));
    const has = (re: RegExp) => heads.some((h) => re.test(h));
    if (has(/torzsszam|alapber/)) return "letszam";
    if (has(/munkakeptelenseg|munkabaleset/)) return "baleset";
    if (has(/hulladekkod|ewc/)) return "hulladek";
    if (has(/megtermelt|betaplalt|helyben felhasznalt/)) return "napelem";
    if (has(/rendszam/)) return "flotta";
    return "ismeretlen";
  }
  const j = content.json as Record<string, unknown> | undefined;
  if (j && typeof j === "object" && ("cegnev" in j || "netto_arbevetel_mft" in j))
    return "cegadatok";
  return "ismeretlen";
}

/** Loose words in the whole path, the last guess for scans (no text to look into). */
export function kindFromWords(path: string): DocKind {
  const p = plain(path);
  if (/pb-?gaz|palack/.test(p)) return "pb_gaz";
  if (/uzemanyag|kartya|tankol|gazolaj|benzin/.test(p)) return "uzemanyag";
  if (/tavho|tavfutes/.test(p)) return "tavho";
  if (/villam|villany|aram/.test(p)) return "villamos";
  if (/foldgaz|gazszamla|\bgaz\b/.test(p)) return "foldgaz";
  if (/\bviz|csatorna/.test(p)) return "viz";
  return "ismeretlen";
}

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
  // The path told nothing: look inside (a renamed folder, mixed files in one folder).
  if (file.kind === "ismeretlen" && !file.isImage) file.kind = kindFromContent(file);
  if (file.kind === "ismeretlen" && (file.isImage || ext === "pdf"))
    file.kind = kindFromWords(path);
  return file;
}
