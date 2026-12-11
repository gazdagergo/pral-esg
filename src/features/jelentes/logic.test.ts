import { buildReport } from "../folyamat";
import { formatValue, groupFields, questionnaire, sourceLine, summarize } from "./logic";

describe("jelentes logic", () => {
  it("puts all 54 fields into groups", () => {
    const r = buildReport([], {}, {});
    const groups = groupFields(r.fields);
    expect(groups.flatMap((g) => g.fields)).toHaveLength(54);
    expect(groups[0]?.key).toBe("B3");
  });

  it("formats numbers with unit and decimals, booleans as words, null as a dash", () => {
    expect(formatValue("E01", 78.5123, "hu")).toBe("78,512 MWh");
    expect(formatValue("M01", 33, "en")).toBe("33 fő");
    expect(formatValue("T03", true, "hu")).toBe("igen");
    expect(formatValue("T03", false, "en")).toBe("no");
    expect(formatValue("E01", null, "hu")).toBe("–");
  });

  it("answers K01-K22 from the fields", () => {
    const r = buildReport([], {}, { P01: true, G01: 109.475, C01: 0, C02: 0, E08: 587.4 }, "01");
    const q = Object.fromEntries(questionnaire(r, "hu").map((x) => [x.id, x.answer]));
    expect(Object.keys(q)).toHaveLength(22);
    expect(q["K01"]).toBe("igen");
    expect(q["K05"]).toBe("109,48 tCO2e");
    expect(q["K20"]).toBe("nem");
    expect(q["K03"]).toBe("587,400 MWh");
    expect(q["K22"]).toBe("nincs adat");
  });

  it("K20 is yes when there was a conviction or a fine", () => {
    const r = buildReport([], {}, { C01: 0, C02: 150000 }, "01");
    expect(questionnaire(r, "hu").find((x) => x.id === "K20")?.answer).toBe("igen");
  });

  it("shortens the source list", () => {
    const more = (n: number) => `+${n}`;
    expect(sourceLine([], more)).toBe("");
    expect(sourceLine([{ file: "a/b.pdf", where: "1. sor" }], more)).toBe("b.pdf – 1. sor");
    expect(
      sourceLine(
        [
          { file: "a/b.pdf", where: "" },
          { file: "c.pdf", where: "x" },
        ],
        more,
      ),
    ).toBe("b.pdf (+1)");
  });
});

describe("summarize", () => {
  it("has a value text for every figure, even for an empty folder", () => {
    const s = summarize(buildReport([], {}, {}), "hu");
    expect(Object.values(s.v).every((x) => x.length > 0)).toBe(true);
    expect(s.watch.length).toBeLessThanOrEqual(3);
  });
  it("lists only check-level warnings, most important first, at most three", () => {
    const r = buildReport([], {}, {});
    const mk = (code: "KIUGRO_ERTEK" | "MINIMALBER_ALATT" | "NEM_UZEMANYAG_TETEL") => ({
      code,
      message: "m",
      fields: [],
    });
    r.anomalies = [
      mk("KIUGRO_ERTEK"),
      mk("NEM_UZEMANYAG_TETEL"),
      mk("MINIMALBER_ALATT"),
      mk("KIUGRO_ERTEK"),
    ];
    expect(summarize(r, "en").watch).toEqual([
      { code: "MINIMALBER_ALATT", n: 1 },
      { code: "KIUGRO_ERTEK", n: 2 },
    ]);
  });
});
