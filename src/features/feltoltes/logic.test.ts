import type { InputFile } from "../shared/types";
import { cegFromFolder, fileState, fixOf, isSupported, stripRoot, summarize } from "./logic";

const f = (kind: InputFile["kind"], isImage = false): InputFile => ({
  path: "x",
  name: "x",
  kind,
  isImage,
});

describe("feltoltes logic", () => {
  it("strips the folder name from a path", () => {
    expect(stripRoot("01_Kovaszos/szamlak/a.pdf")).toEqual({
      root: "01_Kovaszos",
      inner: "szamlak/a.pdf",
    });
    expect(stripRoot("a.pdf")).toEqual({ root: "", inner: "a.pdf" });
  });

  it("finds the company id in the folder name", () => {
    expect(cegFromFolder("03_Tiszaut_Trans_Kft")).toBe("03");
    expect(cegFromFolder("Dokumentumok")).toBe("");
    expect(cegFromFolder("2025_adatok")).toBe("");
    expect(cegFromFolder("123_x")).toBe("");
  });

  it("skips files the program cannot use", () => {
    expect(isSupported("szamlak/a.PDF")).toBe(true);
    expect(isSupported("a/tulajdonosi_valaszok.md")).toBe(false);
    expect(isSupported("a/.DS_Store")).toBe(false);
    expect(isSupported("a/~$tabla.xlsx")).toBe(false);
  });

  it("counts by kind and counts images apart", () => {
    const s = summarize([
      f("villamos"),
      f("villamos"),
      f("foldgaz"),
      f("uzemanyag", true),
      f("ismeretlen"),
    ]);
    expect(s.kinds).toEqual([
      { kind: "villamos", count: 2 },
      { kind: "foldgaz", count: 1 },
    ]);
    expect(s.images).toBe(1);
    expect(s.unknown).toBe(1);
    expect(s.total).toBe(5);
  });
});

describe("file states and fixes", () => {
  const mk = (name: string, extra: Record<string, unknown> = {}) =>
    ({ path: name, name, kind: "ismeretlen", isImage: false, ...extra }) as never;
  it("tells read, AI-read, scanned and failed files apart", () => {
    expect(fileState(mk("a.pdf", { read: "ok", text: "x" }))).toBe("ok");
    expect(fileState(mk("a.pdf", { json: { ai: {} } }))).toBe("ai");
    expect(fileState(mk("a.jpg", { isImage: true }))).toBe("scan");
    expect(fileState(mk("a.pdf", { read: "scan" }))).toBe("scan");
    expect(fileState(mk("a.docx", { read: "unsupported" }))).toBe("failed");
    expect(summarize([mk("a.docx", { read: "unsupported" }), mk("b.xlsx")]).failed).toBe(1);
  });
  it("names what to do with a file we could not open", () => {
    expect(fixOf(mk("a.xls", { read: "unsupported" }))).toBe("xlsx");
    expect(fixOf(mk("a.docx", { read: "unsupported" }))).toBe("pdf");
    expect(fixOf(mk("a.heic", { read: "unsupported" }))).toBe("image");
    expect(fixOf(mk("a.zip", { read: "unsupported" }))).toBe("unzip");
    expect(fixOf(mk("a.pdf", { read: "broken" }))).toBe("broken");
  });
});
