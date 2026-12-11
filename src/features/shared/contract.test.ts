import mezok from "./data/mezok.json";
import { FIELD_IDS } from "./types";

describe("shared contract", () => {
  it("FIELD_IDS matches mezok.json, in the same order", () => {
    expect([...FIELD_IDS]).toEqual(mezok.mezok.map((m) => m.id));
    expect(FIELD_IDS).toHaveLength(54);
  });
});
