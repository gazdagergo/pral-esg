import { dictionaries, translate } from "@/i18n";

describe("i18n", () => {
  it("has every key in both languages", () => {
    expect(Object.keys(dictionaries.en).sort()).toEqual(Object.keys(dictionaries.hu).sort());
  });
  it("fills placeholders", () => {
    expect(translate("en", "footer.made", { hours: 4 })).toBe("Made in 4 hours");
  });
});
