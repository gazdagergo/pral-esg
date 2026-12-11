import mezok from "../shared/data/mezok.json";
import type { Anomaly, FieldResult, Report } from "../shared/types";
import {
  buildReport,
  companyOf,
  missingFields,
  OVERRIDE_FILE,
  toSubmissionJson,
  validateSubmission,
} from "./index";

const emptyReport = (over: Partial<Report> = {}): Report => ({
  ceg: "03",
  cegnev: "Tiszaút Trans Kft.",
  fields: [],
  anomalies: [],
  questions: [],
  answers: {},
  overrides: {},
  ...over,
});

describe("buildReport", () => {
  it("always returns all 54 fields in order, inputs with no document stay null", () => {
    const r = buildReport([], {}, {});
    expect(r.fields).toHaveLength(54);
    expect(r.fields.map((f) => f.id)).toEqual(mezok.mezok.map((m) => m.id));
    expect(missingFields(r)).toEqual(expect.arrayContaining(["G04", "M01"]));
  });

  it("applies an override and marks it in the sources", () => {
    const r = buildReport([], {}, { M01: 33, T03: true }, "03");
    const m01 = r.fields.find((f) => f.id === "M01") as FieldResult;
    expect(m01.value).toBe(33);
    expect(m01.formula).toBe(OVERRIDE_FILE);
    expect(m01.sources.at(-1)?.file).toBe(OVERRIDE_FILE);
    expect(missingFields(r)).not.toContain("M01");
  });

  it("reads company name and id from the company data file", () => {
    const f = [
      { path: "00_cegadatok.json", name: "00_cegadatok.json", kind: "cegadatok" as const },
    ];
    const files = f.map((x) => ({ ...x, isImage: false, json: { cegnev: "Tiszaút Trans Kft." } }));
    expect(companyOf(files)).toEqual({ ceg: "03", cegnev: "Tiszaút Trans Kft." });
    expect(companyOf([], "02").cegnev).toBe("Precízfém Kft.");
  });
});

describe("toSubmissionJson", () => {
  it("has all 54 keys with the right types, even for an empty report", () => {
    const sub = toSubmissionJson(buildReport([], {}, {}, "03"));
    expect(Object.keys(sub.ertekek)).toHaveLength(54);
    expect(validateSubmission(sub)).toEqual([]);
    for (const m of mezok.mezok) {
      const v = sub.ertekek[m.id];
      expect(typeof v).toBe(m.tipus === "logikai" ? "boolean" : "number");
    }
  });

  it("rounds whole-number fields, keeps the others unrounded", () => {
    const r = buildReport([], {}, { M01: 33.4, E01: 78.5123456 }, "01");
    const sub = toSubmissionJson(r);
    expect(sub.ertekek["M01"]).toBe(33);
    expect(sub.ertekek["E01"]).toBe(78.5123456);
  });

  it("turns missing values into 0 / false and fixes wrong types", () => {
    const sub = toSubmissionJson(buildReport([], {}, { P01: true }, "01"));
    expect(sub.ertekek["E01"]).toBe(0);
    expect(sub.ertekek["T03"]).toBe(false);
    expect(sub.ertekek["P01"]).toBe(true);
  });

  it("lists anomaly codes once and one source line per field", () => {
    const an = (file: string): Anomaly => ({
      code: "MERTEKEGYSEG_MJ",
      message: "x",
      file,
      fields: ["E03"],
    });
    const fields: FieldResult[] = [
      { id: "E03", value: 1, formula: "f", sources: [{ file: "a.pdf", where: "1. sor" }] },
    ];
    const sub = toSubmissionJson(emptyReport({ fields, anomalies: [an("a"), an("b")] }));
    expect(sub.anomaliak).toEqual(["MERTEKEGYSEG_MJ"]);
    expect(sub.forrasok["E03"]).toBe("a.pdf – 1. sor");
  });

  it("the check rejects a wrong type or an unknown code", () => {
    const sub = toSubmissionJson(emptyReport());
    expect(validateSubmission({ ...sub, ceg: "99" })).toContain("ceg");
    expect(validateSubmission({ ...sub, anomaliak: ["NINCS"] }).length).toBeGreaterThan(0);
    expect(
      validateSubmission({ ...sub, ertekek: { ...sub.ertekek, E01: "1" as unknown as number } }),
    ).toContain("E01: szám kell");
  });
});

describe("isOfficialAnomaly", () => {
  const base = { message: "x", fields: [] as never[] };
  it("drops a missing-column warning but keeps a real missing invoice", async () => {
    const { isOfficialAnomaly } = await import("./index");
    expect(isOfficialAnomaly({ ...base, code: "HIANYZO_SZAMLA", file: "t.xlsx" })).toBe(false);
    expect(isOfficialAnomaly({ ...base, code: "HIANYZO_SZAMLA" })).toBe(true);
    expect(isOfficialAnomaly({ ...base, code: "KIUGRO_ERTEK", file: "a.pdf" })).toBe(true);
  });
});
