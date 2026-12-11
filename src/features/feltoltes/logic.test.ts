import type { InputFile } from "../shared/types";
import { cegFromFolder, isSupported, stripRoot, summarize } from "./logic";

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
