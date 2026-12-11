/**
 * Preparing for the hidden company: gas billed in MJ or as m3 + heat value, district heat in GJ,
 * a period that runs past the year, and an invoice layout we do not know. Texts follow the layout
 * of the real sample invoices.
 */
import type { InputFile } from "../shared/types";
import { processSzamlak } from "./index";

const MONTH_END = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const mm = (m: number) => String(m).padStart(2, "0");

function doc(kind: "foldgaz" | "tavho", name: string, lines: string[]): InputFile {
  return {
    path: `szamlak/${kind}/${name}`,
    name,
    kind,
    isImage: false,
    text: ["Számla sorszáma T-1", ...lines].join("\n"),
  };
}

const period = (m: number) =>
  `Elszámolási időszak 2025.${mm(m)}.01. – 2025.${mm(m)}.${MONTH_END[m - 1]}.`;
const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const value = (r: ReturnType<typeof processSzamlak>, id: string) =>
  r.fields.find((f) => f.id === id)?.value;
const codes = (r: ReturnType<typeof processSzamlak>) => r.anomalies.map((a) => a.code);

describe("gas billed in MJ", () => {
  // 36 000 MJ = 10 000 kWh each month, 12 months = 120 MWh
  const files = months.map((m) =>
    doc("foldgaz", `${mm(m)}.pdf`, [period(m), "Elszámolt energia 36 000 MJ"]),
  );
  it("converts MJ to kWh (3,6 MJ per kWh) and flags the unit", () => {
    const r = processSzamlak(files, {});
    expect(value(r, "E03")).toBeCloseTo(120, 3);
    expect(codes(r)).toContain("MERTEKEGYSEG_MJ");
    expect(r.questions.filter((q) => q.id.startsWith("szamlak.hianyzo"))).toEqual([]);
  });
});

describe("gas billed as m3 with a heat value", () => {
  const files = months.map((m) =>
    doc("foldgaz", `${mm(m)}.pdf`, [
      period(m),
      `Nyitó mérőállás ${1000 * m} m³`,
      `Záró mérőállás ${1000 * m + 1000} m³`,
      "Elfogyasztott gázmennyiség 1 000 m³",
      "Elszámolási hőérték 36,00 MJ/m³",
    ]),
  );
  it("uses m3 x MJ/m3 / 3,6 and flags the unit", () => {
    const r = processSzamlak(files, {});
    // 1000 m3 x 36 MJ/m3 = 36 000 MJ = 10 000 kWh a month
    expect(value(r, "E03")).toBeCloseTo(120, 3);
    expect(codes(r)).toContain("MERTEKEGYSEG_MJ");
  });
});

describe("district heat billed in GJ", () => {
  const heat = (m: number, gj: string) =>
    doc("tavho", `${mm(m)}.pdf`, [period(m), `Elszámolt hőmennyiség ${gj} GJ`]);
  it("converts GJ (1 GJ = 277,78 kWh) and flags the unit", () => {
    const r = processSzamlak(
      months.map((m) => heat(m, "10,00")),
      {},
    );
    expect(codes(r)).toContain("MERTEKEGYSEG_GJ");
    expect(value(r, "E04")).toBeCloseTo((12 * 10 * 277.78) / 1000, 3);
  });

  it("splits a period that runs past the year by days", () => {
    // 2024-12-01 .. 2025-01-31 = 62 days, 31 of them in 2025: half of 20 GJ
    const first = doc("tavho", "a.pdf", [
      "Elszámolási időszak 2024.12.01. – 2025.01.31.",
      "Elszámolt hőmennyiség 20,00 GJ",
    ]);
    const rest = months.slice(1).map((m) => heat(m, "10,00"));
    const r = processSzamlak([first, ...rest], {});
    expect(codes(r)).toContain("IDOSZAK_ATNYULIK");
    expect(codes(r)).toContain("MERTEKEGYSEG_GJ");
    expect(value(r, "E04")).toBeCloseTo((10 * 277.78 + 11 * 10 * 277.78) / 1000, 3);
  });
});

describe("an invoice layout we do not know", () => {
  const odd = doc("foldgaz", "01.pdf", [period(1), "Fogyasztott mennyiség: sok"]);
  const rest = months
    .slice(1)
    .map((m) => doc("foldgaz", `${mm(m)}.pdf`, [period(m), "Elszámolt energia 10 000 kWh"]));

  it("asks for the number instead of writing a silent 0", () => {
    const r = processSzamlak([odd, ...rest], {});
    const q = r.questions.find((x) => x.id.startsWith("szamlak.scan."));
    expect(q?.type).toBe("szam");
    expect(q?.imageFile).toBeUndefined();
    expect(value(r, "E03")).toBeNull();
  });

  it("uses the typed number once it is answered", () => {
    const first = processSzamlak([odd, ...rest], {});
    const q = first.questions.find((x) => x.id.startsWith("szamlak.scan."))!;
    const r = processSzamlak([odd, ...rest], { [q.id]: 10000 });
    expect(value(r, "E03")).toBeCloseTo(120, 3);
  });
});
