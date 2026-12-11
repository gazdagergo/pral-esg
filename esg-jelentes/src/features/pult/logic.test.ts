import { describe, expect, it } from "vitest";
import { FIELD_IDS } from "../shared/types";
import type { Anomaly, Question } from "../shared/types";
import {
  FIELD_META,
  GROUP_ORDER,
  anomalyKey,
  formatValue,
  groupOf,
  parseNumber,
  sumLines,
  statusOf,
} from "./logic";

describe("groupOf", () => {
  it("puts every field in a known group", () => {
    for (const id of FIELD_IDS) expect(GROUP_ORDER).toContain(groupOf(id));
  });
  it("maps by letter", () => {
    expect(groupOf("E05")).toBe("energia");
    expect(groupOf("G03")).toBe("kibocsatas");
    expect(groupOf("H02")).toBe("vizHulladek");
    expect(groupOf("J01")).toBe("emberek");
    expect(groupOf("P06")).toBe("szabalyzatok");
  });
  it("has metadata for all 54 fields", () => {
    expect(Object.keys(FIELD_META)).toHaveLength(54);
  });
});

describe("formatValue", () => {
  it("rounds to the field's decimals", () => {
    expect(formatValue({ type: "szam", decimals: 3 }, 12.34567, "en")).toBe("12.346");
    expect(formatValue({ type: "egesz", decimals: 0 }, 1234.6, "en")).toBe("1,235");
  });
  it("shows booleans and gaps", () => {
    expect(formatValue({ type: "logikai", decimals: 0 }, true, "hu")).toBe("Igen");
    expect(formatValue({ type: "logikai", decimals: 0 }, false, "en")).toBe("No");
    expect(formatValue({ type: "szam", decimals: 2 }, null, "hu")).toBe("–");
  });
});

describe("parseNumber", () => {
  it("accepts Hungarian and English input", () => {
    expect(parseNumber("1 234,5")).toBe(1234.5);
    expect(parseNumber("12.5")).toBe(12.5);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("abc")).toBeNull();
  });
});

describe("statusOf", () => {
  const q: Question[] = [
    { id: "a", text: "?", type: "igen-nem", fields: ["P01"] },
    { id: "b", text: "?", type: "szam", fields: ["E05"] },
  ];
  const an: Anomaly[] = [{ code: "HIANYZO_SZAMLA", message: "x", fields: ["E01"] }];
  it("counts open questions and warnings", () => {
    const s = statusOf(q, an, [], { a: true }, [], {});
    expect(s.openQuestions).toBe(1);
    expect(s.openWarnings).toBe(1);
    expect(s.ready).toBe(false);
  });
  it("is ready when all is answered and acknowledged", () => {
    const s = statusOf(q, an, [anomalyKey(an[0]!)], { a: true, b: 5 }, [], {});
    expect(s.ready).toBe(true);
    expect(s.missing).toBe(54);
  });
  it("an override fills a missing value", () => {
    const s = statusOf([], [], [], {}, [], { E01: 3 });
    expect(s.missing).toBe(53);
  });
});

describe("sumLines", () => {
  it("adds one number per line, with Hungarian decimals and spaces", () => {
    expect(sumLines("1 200,5\n300\n\n99,5")).toBe(1600);
    expect(sumLines("10 + 20")).toBe(30);
  });
  it("returns null for empty or bad input", () => {
    expect(sumLines("")).toBeNull();
    expect(sumLines("12\nabc")).toBeNull();
  });
});
