import { describe, expect, it } from "vitest";
import type { FieldResult } from "../shared/types";
import { emissionItems, percent, topThree } from "./logic";

const f = (id: string, value: number): FieldResult =>
  ({ id, value, formula: "", sources: [] }) as FieldResult;

describe("emissionItems", () => {
  it("returns nothing for an empty report", () => {
    expect(emissionItems([])).toEqual([]);
  });

  it("sorts by size and shares add up to 1", () => {
    const items = emissionItems([
      f("E03", 100),
      f("E05", 200),
      f("E01", 50),
      f("G01", 100 * 0.202 + 200 * 0.266),
      f("G02", 50 * 0.23),
    ]);
    expect(items[0]?.id).toBe("gazolaj");
    expect(items.reduce((a, i) => a + i.share, 0)).toBeCloseTo(1);
    expect(topThree(items)).toHaveLength(3);
  });

  it("takes LPG as the Scope 1 remainder", () => {
    const items = emissionItems([f("E07", 10), f("G01", 5), f("G02", 0)]);
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe("lpg");
    expect(percent(items[0]?.share ?? 0)).toBe(100);
  });
});
