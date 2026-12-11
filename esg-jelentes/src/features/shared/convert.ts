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

export const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

/**
 * How a file went through the reader (kept next to the InputFile in storage, never lost silently):
 * ok = read; scan = a PDF with no text layer (rendered to an image for the person / the model);
 * unsupported = a format we cannot open; broken = a supported format that would not open.
 */
export type ReadStatus = "ok" | "scan" | "unsupported" | "broken";
export type ReadFile = InputFile & { read?: ReadStatus };

export const IMAGE_EXTS = ["jpg", "jpeg", "png", "webp", "gif", "bmp"];
const SHEET_EXTS = ["xlsx", "xlsm"];
const TEXT_EXTS = ["txt", "md"];
/** Files the system or an editor leaves behind: the only ones skipped without a word. */
export const isJunk = (path: string) => {
  const name = (path.split("/").pop() ?? path).toLowerCase();
  return (
    name.startsWith(".") ||
    name.startsWith("~$") ||
    name === "thumbs.db" ||
    name === "desktop.ini" ||
    name.endsWith(".tmp")
  );
};

/** Bytes to text: UTF-8, or Windows-1250 when the bytes are not valid UTF-8 (old Hungarian CSVs). */
export function decodeText(bytes: Uint8Array): string {
  const utf8 = new TextDecoder("utf-8").decode(bytes).replace(/^\uFEFF/, "");
  if (!utf8.includes("\uFFFD")) return utf8;
  try {
    return new TextDecoder("windows-1250").decode(bytes);
  } catch {
    return utf8;
  }
}

const cellOf = (raw: string, delim: string): unknown => {
  const v = raw.trim();
  if (v === "") return null;
  if (/^-?(0|[1-9]\d*|[1-9]\d{0,2}( \d{3})+)(,\d+)?$/.test(v))
    return Number(v.replace(/ /g, "").replace(",", "."));
  if (delim !== "," && /^-?(0|[1-9]\d*)\.\d+$/.test(v)) return Number(v);
  return v;
};

/** CSV/TSV text -> rows. Delimiter (; , tab) is guessed from the first line; Hungarian decimals. */
export function parseDelimited(text: string): unknown[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const count = (c: string) => first.split(c).length - 1;
  const delim = [";", "\t", ","].reduce((best, c) => (count(c) > count(best) ? c : best), ";");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    cell = "";
    if (row.some((c) => c.trim() !== "")) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") endRow();
    else if (ch !== "\r") cell += ch;
  }
  endRow();
  return rows.map((r) => r.map((c) => cellOf(c, delim)));
}

/**
 * `path` is the path inside the uploaded folder (e.g. `szamlak/foldgaz/2025-01_foldgaz_szamla.pdf`).
 * A file that cannot be parsed keeps its kind, gets no text/sheets and a `read` status: nothing is
 * dropped silently, the board shows it instead.
 */
export async function toInputFile(path: string, bytes: Uint8Array): Promise<ReadFile> {
  const name = path.replaceAll("\\", "/").split("/").pop() ?? path;
  const ext = extOf(name);
  const file: ReadFile = {
    path,
    name,
    kind: kindFromPath(path),
    isImage: IMAGE_EXTS.includes(ext),
    read: "ok",
  };

  try {
    if (ext === "pdf") {
      const { text } = await extractText(bytes, { mergePages: true });
      file.text = text;
      if (!text.trim()) file.read = "scan";
    } else if (SHEET_EXTS.includes(ext)) {
      const sheets = await readXlsxFile(new Blob([bytes as BlobPart]));
      file.sheets = Object.fromEntries(sheets.map((s) => [s.sheet, s.data as unknown[][]]));
    } else if (ext === "json") {
      file.json = JSON.parse(new TextDecoder().decode(bytes));
    } else if (ext === "csv") {
      const text = decodeText(bytes);
      file.sheets = { csv: parseDelimited(text) };
      if (kindFromContent({ sheets: file.sheets }) === "ismeretlen") file.text = text;
    } else if (TEXT_EXTS.includes(ext)) {
      file.text = decodeText(bytes);
    } else if (!file.isImage) {
      file.read = "unsupported";
    }
  } catch {
    // Unreadable file: left without content, see the doc comment above.
    file.read = "broken";
  }
  // The path told nothing: look inside (a renamed folder, mixed files in one folder).
  if (file.kind === "ismeretlen" && !file.isImage) file.kind = kindFromContent(file);
  if (file.kind === "ismeretlen" && (file.isImage || ext === "pdf" || file.read === "unsupported"))
    file.kind = kindFromWords(path);
  return file;
}
