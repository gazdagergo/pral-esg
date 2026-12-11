import { kindFromContent, toInputFile } from "../shared/convert";
import type { InputFile } from "../shared/types";
import { processTablazatok } from "../tablazatok";
import { findTable } from "../tablazatok/tabla";
import { needsAi, withKind } from "../feltoltes/logic";
import { aiReadOf, parseExtractReply, validateAiRead } from "./ai";
import { datesIn, findQty, parsePeriod, parseUtility } from "./parse";
import { processSzamlak } from "./index";

const pdf = (kind: InputFile["kind"], text: string, name = "szamla.pdf"): InputFile => ({
  path: name,
  name,
  kind,
  text,
  isImage: false,
});
const day = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);

describe("period in other date forms", () => {
  it.each([
    ["Számlázott időszak: 2025.03.01-2025.03.31", "2025-03-01", "2025-03-31"],
    ["Fogyasztási időszak 2025-03-01 – 2025-03-31", "2025-03-01", "2025-03-31"],
    ["Időszak: 01.03.2025 – 31.03.2025", "2025-03-01", "2025-03-31"],
    ["Elszámolási időtartam 2025. 03. 01. – 2025. 03. 31.", "2025-03-01", "2025-03-31"],
    ["Számlázási időszak: 2025. március 1. – 2025. március 31.", "2025-03-01", "2025-03-31"],
  ])("%s", (text, a, b) => {
    const p = parsePeriod(text)!;
    expect([day(p.start), day(p.end)]).toEqual([a, b]);
  });
  it("gives null without two dates", () => {
    expect(parsePeriod("Elszámolási időszak: március")).toBeNull();
    expect(datesIn("2025.13.45.")).toEqual([]);
  });
});

describe("quantity labels and units", () => {
  it("reads label variants, thousands as space or no-break space, and unit spelling", () => {
    expect(
      findQty("Felhasznált mennyiség: 12 345,5 kWh", ["Felhasznált mennyiség"], ["kWh"]),
    ).toEqual({
      value: 12345.5,
      unit: "kWh",
    });
    expect(findQty("Fogyasztás összesen 1\u00a0200 KWH", ["Fogyasztás összesen"], ["kWh"])).toEqual(
      {
        value: 1200,
        unit: "kWh",
      },
    );
  });
  it("reads an invoice with other labels, MWh and GJ", () => {
    const el = parseUtility(
      pdf("villamos", "Időszak: 2025.02.01.–2025.02.28.\nFelhasznált mennyiség 2,5 MWh"),
    )!;
    expect(el.qty).toBeCloseTo(2500);
    const heat = parseUtility(
      pdf("tavho", "Számlázott időszak 2025-02-01 – 2025-02-28\nFelhasznált hő 10 GJ"),
    )!;
    expect(heat.qty).toBeCloseTo(2777.8);
    expect(heat.unitUsed).toBe("GJ");
  });
  it("gas in m3 with a heat value", () => {
    const g = parseUtility(
      pdf("foldgaz", "Időszak 2025.02.01.–2025.02.28.\nFűtőérték 36 MJ/m3\nGázfogyasztás 100 m3"),
    )!;
    expect(g.qty).toBeCloseTo((100 * 36) / 3.6);
  });
  it("an unreadable invoice is a question, never a silent 0", () => {
    const r = processSzamlak([pdf("villamos", "Valami számla, nincs benne mennyiség")], {});
    expect(r.questions.some((q) => q.type === "szam")).toBe(true);
    expect(r.fields.find((f) => f.id === "E01")!.value).toBeNull();
  });
});

describe("kind from content", () => {
  it("places invoices without help from the folder name", () => {
    expect(kindFromContent({ text: "Villamos energia számla\nKWh" })).toBe("villamos");
    expect(kindFromContent({ text: "Földgáz számla, hőérték" })).toBe("foldgaz");
    expect(kindFromContent({ text: "Távhő szolgáltatás GJ" })).toBe("tavho");
    expect(kindFromContent({ text: "Víz- és csatornadíj" })).toBe("viz");
    expect(kindFromContent({ text: "Nyomtatvány" })).toBe("ismeretlen");
  });
  it("places spreadsheets by their headers", () => {
    const sheet = (...h: string[]) => ({ Lap1: [h] });
    expect(kindFromContent({ sheets: sheet("Törzsszám", "Alapbér") })).toBe("letszam");
    expect(kindFromContent({ sheets: sheet("Dátum", "Munkaképtelenség (nap)") })).toBe("baleset");
    expect(kindFromContent({ sheets: sheet("Hulladékkód", "Mennyiség") })).toBe("hulladek");
    expect(kindFromContent({ sheets: sheet("Rendszám", "Típus") })).toBe("flotta");
    expect(kindFromContent({ json: { cegnev: "X" } })).toBe("cegadatok");
  });
  it("a renamed folder structure still gets a kind", async () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ cegnev: "Minta Kft." }));
    expect((await toInputFile("sajat_mappa/adatok.json", bytes)).kind).toBe("cegadatok");
    expect((await toInputFile("x/Foldgaz_2025/marc.json", new Uint8Array([123, 125]))).kind).toBe(
      "ismeretlen",
    );
  });
  it("the user's choice replaces the kind", () => {
    expect(withKind({ ...pdf("ismeretlen", "x"), json: { ai: 1 } }, "viz").kind).toBe("viz");
  });
});

describe("spreadsheets with other headers and sheet names", () => {
  const waste = (head: unknown[]): InputFile => ({
    path: "h.xlsx",
    name: "h.xlsx",
    kind: "hulladek",
    isImage: false,
    sheets: {
      Adatok: [
        head,
        ["2025-03-01", "20 01 01", "nem", 500, "kg", "R3"],
        ["2025-04-01", "17 09 03*", "igen", 1, "t", "D1"],
      ],
    },
  });
  const full = ["Átadás dátuma", "EWC kód", "Veszélyes?", "Tömeg", "Egység", "Kezelési mód"];
  it("finds the columns by header words in any sheet", () => {
    const r = processTablazatok([waste(full)], {});
    const h01 = r.fields.find((f) => f.id === "H01")!;
    expect(h01.value).toBeCloseTo(1.5);
  });
  it("warns about a missing column instead of a silent 0", () => {
    const r = processTablazatok([waste(["Átadás dátuma", "EWC kód"])], {});
    expect(r.fields.find((f) => f.id === "H01")!.value).toBeNull();
    const warn = r.anomalies.find((a) => a.fields.includes("H01"))!;
    expect(warn.message).toMatch(/Veszélyes|veszelyes|tomeg|mennyiseg/i);
  });
  it("reports a sheet without the header", () => {
    const f = { ...waste(full), sheets: { Lap: [["semmi"]] } };
    expect(findTable(f, undefined, "hulladekkod|ewc", { a: "x" }).missing).toEqual(["hulladekkod"]);
  });
});

describe("model reading of an unknown invoice layout", () => {
  const good = {
    kind: "villamos",
    mennyiseg: 3,
    egyseg: "MWh",
    kezdet: "2025-03-01",
    veg: "2025-03-31",
  };
  it("accepts a plausible answer and converts the unit", () => {
    const r = validateAiRead(good, "villamos")!;
    expect(r.qty).toBeCloseTo(3000);
    expect(r.unit).toBe("MWh");
  });
  it("rejects what does not fit", () => {
    expect(validateAiRead({ ...good, egyseg: "Ft" }, "villamos")).toBeNull();
    expect(validateAiRead({ ...good, mennyiseg: -1 }, "villamos")).toBeNull();
    expect(
      validateAiRead({ ...good, kezdet: "2019-01-01", veg: "2019-01-31" }, "villamos"),
    ).toBeNull();
    expect(validateAiRead({ ...good, egyseg: "m3" }, "foldgaz")).toBeNull();
    expect(validateAiRead(null, "viz")).toBeNull();
  });
  it("parses a fenced reply", () => {
    expect(parseExtractReply('```json\n{"mennyiseg": 5}\n```')).toEqual({ mennyiseg: 5 });
    expect(parseExtractReply("nem tudom")).toBeNull();
  });
  it("an AI-read invoice is counted, flagged, and no longer asks", () => {
    const f: InputFile = {
      ...pdf("villamos", "Ismeretlen elrendezés", "marc.pdf"),
      json: { ai: good },
    };
    expect(aiReadOf(f)).not.toBeNull();
    expect(needsAi(f)).toBe(false);
    expect(needsAi(pdf("villamos", "Ismeretlen elrendezés"))).toBe(true);
    const r = processSzamlak([f], {});
    expect(r.questions.some((q) => q.id.includes("marc.pdf"))).toBe(false);
    expect(r.anomalies.some((a) => a.message.includes("modell"))).toBe(true);
    const e01 = r.fields.find((x) => x.id === "E01")!;
    expect(e01.sources.some((s) => s.where.includes("MI olvasta"))).toBe(true);
  });
});
