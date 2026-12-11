import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import mezok from "../shared/data/mezok.json";
import { toInputFile } from "../shared/convert";
import type { Answers, InputFile } from "../shared/types";
import { fuelClass, parseFuelRows, parseHuNumber, parsePeriod, parsePb } from "./parse";
import { processSzamlak } from "./index";
import { findGreenLine } from "./szamol";

const value = (r: ReturnType<typeof processSzamlak>, id: string) =>
  r.fields.find((f) => f.id === id)?.value;
const codes = (r: ReturnType<typeof processSzamlak>) => r.anomalies.map((a) => a.code);

describe("number and period parsing", () => {
  it("reads Hungarian numbers", () => {
    expect(parseHuNumber("41 948")).toBe(41948);
    expect(parseHuNumber("34,36")).toBeCloseTo(34.36);
    expect(parseHuNumber("−850")).toBe(-850);
  });
  it("reads the period", () => {
    const p = parsePeriod("Elszámolási időszak 2024.12.01. – 2025.01.31.")!;
    expect(p.end - p.start + 1).toBe(62);
  });
  it("reads fuel rows, including a wrapped product name, and ignores non-fuel", () => {
    const text = [
      "2025.01.04. M1 Tatabánya pihenő MNT-203 Gázolaj 45,62 l 626,52 28 582",
      "2025.01.09. Győr, Fehérvári út MNT-201 Autómosó – prémium",
      "program",
      "1,00 db 4 990,00 4 990",
      "2025.01.11. Győr MNT-201 Benzin 95 34,77 l 612,40 21 293",
      "Kivonat végösszege (bruttó): 1 Ft.",
    ].join("\n");
    const rows = parseFuelRows(text);
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => fuelClass(r.product, r.unit))).toEqual(["gazolaj", null, "benzin"]);
    expect(rows[0]!.qty).toBeCloseTo(45.62);
  });
  it("reads PB bottles as pieces times 11.5 kg", () => {
    const items = parsePb(
      "Targoncagáz palack 11,5 kg (töltetcsere) 23 db 9 850,00 Ft/db 226 550\nKiszállítási díj 1 alkalom",
      11.5,
    );
    expect(items).toHaveLength(1);
    expect(items[0]!.kg).toBeCloseTo(264.5);
  });
});

const invoice = (
  kind: "villamos" | "foldgaz",
  name: string,
  period: string,
  qty: string,
  open?: number,
  close?: number,
): InputFile => ({
  path: `szamlak/${kind}/${name}`,
  name,
  kind,
  isImage: false,
  text: [
    "Számla sorszáma X-1",
    `Elszámolási időszak ${period}`,
    open !== undefined ? `Nyitó mérőállás ${open} kWh` : "",
    close !== undefined ? `Záró mérőállás ${close} kWh` : "",
    kind === "villamos"
      ? `Elszámolt fogyasztás ${qty} kWh`
      : `Elszámolt energia ${qty} kWh (= 1 MJ)`,
  ].join("\n"),
});

describe("synthetic invoices", () => {
  it("shares an invoice that runs past the year by days", () => {
    const r = processSzamlak(
      [invoice("villamos", "a.pdf", "2024.12.01. – 2025.01.31.", "6 200")],
      {},
    );
    expect(codes(r)).toContain("IDOSZAK_ATNYULIK");
    // 31 of 62 days in 2025, then Feb-Dec are missing: answered below
    const gap = r.questions.find((q) => q.id.startsWith("szamlak.hianyzo.villamos"));
    expect(gap).toBeTruthy();
    expect(value(r, "E01")).toBeNull();
    const r2 = processSzamlak(
      [invoice("villamos", "a.pdf", "2024.12.01. – 2025.01.31.", "6 200")],
      { [gap!.id]: 1000 },
    );
    expect(value(r2, "E01")).toBeCloseTo((3100 + 1000) / 1000);
  });

  it("fills a missing month from the meter readings", () => {
    const files = [
      ...Array.from({ length: 12 }, (_, i) => i + 1)
        .filter((m) => m !== 5)
        .map((m) => {
          const mm = String(m).padStart(2, "0");
          const last = new Date(2025, m, 0).getDate();
          return invoice(
            "villamos",
            `${mm}.pdf`,
            `2025.${mm}.01. – 2025.${mm}.${last}.`,
            "1 000",
            m * 1000,
            m * 1000 + 1000,
          );
        }),
    ];
    // April closes at 4000 + 1000 = 5000, June opens at 6000: May = 1000
    const r = processSzamlak(files, {});
    expect(codes(r)).toContain("HIANYZO_SZAMLA");
    expect(r.questions.some((q) => q.id.startsWith("szamlak.hianyzo"))).toBe(false);
    expect(value(r, "E01")).toBeCloseTo(12);
  });

  it("takes the corrected quantity and does not add the two", () => {
    const orig = invoice("foldgaz", "orig.pdf", "2025.03.01. – 2025.03.31.", "42 600");
    orig.text = "Számla sorszáma KMG-1\n" + orig.text;
    const corr: InputFile = {
      path: "szamlak/foldgaz/HELYESBITO.pdf",
      name: "HELYESBITO.pdf",
      kind: "foldgaz",
      isImage: false,
      text: [
        "Helyesbítő számla (földgáz)",
        "Helyesbített számla KMG-1",
        "Elszámolási időszak 2025.03.01. – 2025.03.31.",
        "Helyes mennyiség 3 625 m³ / 34 508 kWh",
      ].join("\n"),
    };
    const r = processSzamlak([orig, corr], {});
    expect(codes(r)).toContain("HELYESBITO_SZAMLA");
    const gas = r.questions.filter((q) => q.id.startsWith("szamlak.hianyzo.foldgaz"));
    expect(gas.length).toBeGreaterThan(0); // the other months are missing, only March exists
    const answers: Answers = Object.fromEntries(gas.map((q) => [q.id, 0]));
    expect(value(processSzamlak([orig, corr], answers), "E03")).toBeCloseTo(34.508);
  });

  it("answers in English when asked", () => {
    const r = processSzamlak(
      [invoice("villamos", "a.pdf", "2025.01.01. – 2025.01.31.", "1 000")],
      {},
      "en",
    );
    expect(r.questions.find((q) => q.id === "szamlak.zold_aram")).toBeUndefined();
    const e09 = r.fields.find((f) => f.id === "E09")!;
    expect(e09.value).toBe(0);
    expect(e09.sources[0]!.where).toMatch(/guarantee of origin/);
  });

  it("green electricity only when the invoice says so", () => {
    const green = invoice("villamos", "g.pdf", "2025.01.01. – 2025.01.31.", "1 000");
    green.text += "\nSzármazási garancia: 1 000 kWh megújuló forrásból";
    expect(findGreenLine(green.text!)).toMatch(/Származási garancia/);
    expect(findGreenLine("Elszámolt fogyasztás 1 000 kWh")).toBeNull();
    expect(value(processSzamlak([green], {}), "E09")).toBeCloseTo(1);
  });
});

const root = join(__dirname, "../../../../hackathon/MKIK_ESG_versenyzoi_csomag");

async function loadCompany(prefix: string): Promise<InputFile[]> {
  const base = join(
    root,
    "mintacegek",
    readdirSync(join(root, "mintacegek")).find((d) => d.startsWith(prefix + "_"))!,
  );
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((e) => {
      const f = join(d, e);
      return statSync(f).isDirectory() ? walk(f) : [f];
    });
  const out: InputFile[] = [];
  for (const f of walk(base).filter((x) => !x.endsWith("tulajdonosi_valaszok.md")))
    out.push(
      await toInputFile(relative(base, f).replaceAll("\\", "/"), new Uint8Array(readFileSync(f))),
    );
  return out;
}

describe("sample company 01 against the reference", () => {
  it("matches E01-E11, G01-G04 and V01 within half a unit of the last decimal", async () => {
    const files = await loadCompany("01");
    const ref = JSON.parse(
      readFileSync(
        join(root, "fejlesztesi_referencia/01_Kovaszos_Kenyer_Kft_referencia.json"),
        "utf8",
      ),
    ).ertekek as Record<string, number>;
    const r = processSzamlak(files, {});
    const mine = [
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
      "V01",
    ];
    expect(r.fields.map((f) => f.id)).toEqual(mine);
    for (const id of mine) {
      const tizedes = mezok.mezok.find((m) => m.id === id)!.tizedes ?? 0;
      const v = value(r, id) as number;
      expect(Math.abs(v - ref[id]!)).toBeLessThanOrEqual(0.5 * 10 ** -tizedes);
    }
    for (const f of r.fields) {
      expect(f.formula.length).toBeGreaterThan(5);
      expect(f.sources.length).toBeGreaterThan(0);
    }
    expect(codes(r)).toEqual(expect.arrayContaining(["HELYESBITO_SZAMLA", "HIANYZO_SZAMLA"]));
  });
});

describe("sample company 02 and 03", () => {
  it("02: solar own use, LPG bottles and non-fuel items", async () => {
    // The xlsx reader does not run in the jsdom test environment, so the solar sheet is given by hand.
    const solar: InputFile = {
      path: "egyeb/napelem_termeles_2025.xlsx",
      name: "napelem_termeles_2025.xlsx",
      kind: "napelem",
      isImage: false,
      sheets: {
        "Havi termelés": [
          [
            "Hónap",
            "Megtermelt energia (kWh)",
            "Hálózatba betáplált (kWh)",
            "Helyben felhasznált (kWh)",
          ],
          ["január", 2198, 396, 1802],
          ["február", 2943, 530, 2413],
          ["március", 5093, 917, 4176],
          ["április", 7106, 1279, 5827],
          ["május", 7809, 1406, 6403],
          ["június", 8191, 1474, 6717],
          ["július", 7926, 1427, 6499],
          ["augusztus", 7236, 3980, 3256],
          ["szeptember", 5526, 995, 4531],
          ["október", 3784, 681, 3103],
          ["november", 2143, 386, 1757],
          ["december", 1415, 255, 1160],
        ],
      },
    };
    const files = (await loadCompany("02")).filter((f) => f.kind !== "napelem");
    const r = processSzamlak([...files, solar], {});
    expect(value(r, "E02")).toBeCloseTo(47.644, 3);
    expect(value(r, "E07")).toBeCloseTo((954.5 * 12.8) / 1000, 3);
    expect(codes(r)).toEqual(
      expect.arrayContaining(["MERTEKEGYSEG_DARAB_KG", "NEM_UZEMANYAG_TETEL"]),
    );
  });

  it("03: scanned statement asks for the numbers and blocks the fuel fields until answered", async () => {
    const files = await loadCompany("03");
    const r = processSzamlak(files, {});
    const scans = r.questions.filter((q) => q.imageFile);
    expect(scans).toHaveLength(3);
    expect(scans.every((q) => q.type === "szam")).toBe(true);
    expect(codes(r)).toEqual(
      expect.arrayContaining(["SZKENNELT_DOKUMENTUM", "IDOSZAK_ATNYULIK", "NEM_UZEMANYAG_TETEL"]),
    );
    expect(value(r, "E05")).toBeNull();
    expect(value(r, "G03")).toBeNull();
    expect(value(r, "E01")).not.toBeNull();

    const answers: Answers = {};
    for (const q of scans) answers[q.id] = 1000;
    // the scanned statement also asks once for its petrol litres (no image, answer 0 = none)
    const petrol = r.questions.filter((q) => q.id.startsWith("szamlak.scanbenzin."));
    expect(petrol).toHaveLength(1);
    for (const q of petrol) answers[q.id] = 0;
    const done = processSzamlak(files, answers);
    expect(value(done, "E05")).not.toBeNull();
    const diff = (value(done, "E05") as number) - 3 * 10; // 3000 l scanned = 30 MWh
    expect(diff).toBeGreaterThan(0);
    expect(value(done, "G04")).toBeCloseTo((value(done, "G03") as number) / 642, 6);
  });
});
