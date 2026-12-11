// @vitest-environment node
import { decodeText, parseDelimited, toInputFile } from "./convert";

const bytes = (s: string) => new TextEncoder().encode(s);

describe("parseDelimited", () => {
  it("reads semicolons with Hungarian decimals and thousand spaces", () => {
    const rows = parseDelimited('Név;Óra;Bér\r\n"Kiss; Anna";40;1 234 567,5\r\n01;;3,0\r\n');
    expect(rows).toEqual([
      ["Név", "Óra", "Bér"],
      ["Kiss; Anna", 40, 1234567.5],
      ["01", null, 3],
    ]);
  });
  it("reads commas and tabs, with dot decimals", () => {
    expect(parseDelimited("a,b\n1.5,x")).toEqual([
      ["a", "b"],
      ["1.5", "x"],
    ]);
    expect(parseDelimited("a\tb\n1.5\t2")).toEqual([
      ["a", "b"],
      [1.5, 2],
    ]);
  });
  it("decodes old Windows-1250 bytes", () => {
    expect(decodeText(new Uint8Array([0xe1, 0xf5]))).toBe("áő");
  });
});

describe("toInputFile: every format gets a clear status", () => {
  it("reads csv and txt, and takes webp/gif/bmp as images", async () => {
    const csv = await toInputFile("x/valami.csv", bytes("Törzsszám;Alapbér\n1;300 000\n"));
    expect(csv.read).toBe("ok");
    expect(csv.sheets?.["csv"]?.[1]).toEqual([1, 300000]);
    expect(csv.kind).toBe("letszam");
    expect((await toInputFile("x/a.txt", bytes("Fogyasztás: 5 kWh"))).text).toContain("kWh");
    for (const e of ["webp", "gif", "bmp"])
      expect((await toInputFile(`x/a.${e}`, new Uint8Array([1]))).isImage).toBe(true);
  });
  it("warns about formats it cannot open", async () => {
    for (const e of ["xls", "docx", "doc", "heic", "zip", "eml", "odt"])
      expect((await toInputFile(`x/a.${e}`, new Uint8Array([1]))).read).toBe("unsupported");
    expect((await toInputFile("x/a.json", bytes("{nope"))).read).toBe("broken");
    expect((await toInputFile("x/a.xlsx", new Uint8Array([1, 2, 3]))).read).toBe("broken");
  });
});
