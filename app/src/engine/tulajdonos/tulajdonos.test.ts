import { buildReport } from "../folyamat";
import type { Anomaly } from "../shared/types";
import { changedPlates, ownerRows, processTulajdonos, questionText, SKIPPED } from "./index";

const fleet: Anomaly = {
  code: "FLOTTA_VALTOZAS",
  message: "Ez a jármű szerepel a kivonatokon: MNT-399. Valószínűleg eladták.",
  fields: ["G01"],
};

describe("owner questions", () => {
  it("asks the vehicle question only when a vehicle left the fleet list", () => {
    const without = processTulajdonos([], {}, []).questions.map((q) => q.id);
    expect(without).not.toContain("tulajdonos.jarmu");
    const withIt = processTulajdonos([], {}, [fleet]).questions;
    expect(withIt[0]?.id).toBe("tulajdonos.jarmu");
    expect(withIt[0]?.text).toContain("MNT-399");
    expect(withIt[0]?.type).toBe("szoveg");
  });

  it("reads the plates from the anomaly message, once each", () => {
    expect(changedPlates([fleet, fleet, { ...fleet, code: "KIUGRO_ERTEK" }])).toEqual(["MNT-399"]);
  });

  it("types: certificates and plans are text, water stress and LAIR are yes/no", () => {
    const t = Object.fromEntries(
      processTulajdonos([], {}, []).questions.map((q) => [q.id, q.type]),
    );
    expect(t).toEqual({
      "tulajdonos.cert": "szoveg",
      "tulajdonos.vizstressz": "igen-nem",
      "tulajdonos.lair": "igen-nem",
      "tulajdonos.tervek": "szoveg",
    });
  });

  it("never touches the 54 fields", () => {
    const base = buildReport([], {}, {});
    const answered = buildReport(
      [],
      { "tulajdonos.cert": "ISO 9001", "tulajdonos.lair": false },
      {},
    );
    expect(answered.fields).toEqual(base.fields);
    expect(answered.questions.map((q) => q.id)).toContain("tulajdonos.lair");
  });

  it("report rows: answers, skipped and unanswered as no data, with the source", () => {
    const r = buildReport(
      [],
      {
        "tulajdonos.cert": "ISO 9001",
        "tulajdonos.vizstressz": false,
        "tulajdonos.tervek": SKIPPED,
      },
      {},
    );
    const rows = Object.fromEntries(ownerRows(r, "hu").map((x) => [x.id, x]));
    expect(rows["tulajdonos.cert"]?.answer).toBe("ISO 9001");
    expect(rows["tulajdonos.cert"]?.source).toBe("A cégvezető válasza");
    expect(rows["tulajdonos.vizstressz"]?.answer).toBe("nem");
    expect(rows["tulajdonos.tervek"]?.answer).toBe("nincs adat");
    expect(rows["tulajdonos.tervek"]?.source).toBe("");
    expect(rows["tulajdonos.lair"]?.answer).toBe("nincs adat");
    expect(ownerRows(r, "en").find((x) => x.id === "tulajdonos.lair")?.answer).toBe("no data");
  });

  it("translates the question and keeps the plate", () => {
    const q = processTulajdonos([], {}, [fleet]).questions[0]!;
    expect(questionText(q, "en").text).toContain("MNT-399");
    expect(questionText(q, "en").text).toContain("What happened");
    expect(questionText(q, "hu").text).toBe(q.text);
  });
});
