import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import readXlsxFile from "read-excel-file/node";
import { describe, expect, it } from "vitest";
import mezok from "../shared/data/mezok.json";
import { toInputFile } from "../shared/convert";
import type { Answers, FieldId, InputFile } from "../shared/types";
import { fleetPlates, unknownPlates } from "./flotta";
import { accidentFields } from "./hr";
import { processTablazatok } from "./index";
import { rowsText, toIso, toNum } from "./tabla";
import { texts } from "./texts";
import { treatmentClass } from "./hulladek";

const pkg = join(process.cwd(), "..", "hackathon", "MKIK_ESG_versenyzoi_csomag");
const MINE = /^[THMSJCP]\d\d$/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((e) => {
    const full = join(dir, e);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

// jsdom has no working Blob for the Excel reader, so Excel files go through the Node reader here.
async function loadCompany(id: string): Promise<InputFile[]> {
  const dir = join(
    pkg,
    "mintacegek",
    readdirSync(join(pkg, "mintacegek")).find((d) => d.startsWith(`${id}_`))!,
  );
  const files = walk(dir).filter((p) => !p.endsWith(".md") && !/\.(jpg|png)$/i.test(p));
  return Promise.all(
    files.map(async (p) => {
      const path = relative(dir, p).replaceAll("\\", "/");
      const file = await toInputFile(path, new Uint8Array(readFileSync(p)));
      if (p.endsWith(".xlsx")) {
        const sheets = await readXlsxFile(p);
        file.sheets = Object.fromEntries(sheets.map((s) => [s.sheet, s.data as unknown[][]]));
      }
      return file;
    }),
  );
}

const reference = (id: string) => {
  const f = readdirSync(join(pkg, "fejlesztesi_referencia")).find((n) => n.startsWith(`${id}_`))!;
  return JSON.parse(readFileSync(join(pkg, "fejlesztesi_referencia", f), "utf8")) as {
    ertekek: Record<string, number | boolean>;
    anomaliak: string[];
  };
};

describe.each(["01", "02", "03"])("sample company %s against the reference", (id) => {
  it("matches every T, H, M, S, J, C, P field", async () => {
    const ref = reference(id);
    // The owner's answers (what tulajdonosi_valaszok.md says), typed in by hand: the reference holds them.
    const answers: Answers = { C00: false };
    for (const k of ["P01", "P02", "P03", "P04", "P05", "P06", "T03"]) {
      answers[k] = ref.ertekek[k] as boolean;
    }
    const result = processTablazatok(await loadCompany(id), answers);
    const wanted = mezok.mezok.filter((m) => MINE.test(m.id));
    expect(result.fields.map((f) => f.id).sort()).toEqual(wanted.map((m) => m.id).sort());
    for (const m of wanted) {
      const got = result.fields.find((f) => f.id === (m.id as FieldId))!;
      const want = ref.ertekek[m.id] as number | boolean;
      if (typeof want === "boolean") expect(got.value, m.id).toBe(want);
      else {
        expect(typeof got.value, m.id).toBe("number");
        const tol = 0.5 * 10 ** -(m.tizedes ?? 0);
        expect(
          Math.abs((got.value as number) - want),
          `${m.id} ${got.value} vs ${want}`,
        ).toBeLessThanOrEqual(tol + 1e-9);
      }
      expect(got.formula, m.id).not.toBe("");
      expect(got.sources.length, `${m.id} sources`).toBeGreaterThan(0);
    }
    // Anomalies this card owns must match the reference exactly.
    const mine = ["FLOTTA_VALTOZAS", "MERTEKEGYSEG_TONNA", "MINIMALBER_ALATT"];
    expect(result.anomalies.map((a) => a.code).sort()).toEqual(
      ref.anomaliak.filter((c) => mine.includes(c)).sort(),
    );
  });
});

describe("questions", () => {
  it("asks the policy questions and waits for answers without inventing values", async () => {
    const result = processTablazatok(await loadCompany("01"), {});
    const ids = result.questions.map((q) => q.id);
    expect(ids).toEqual(
      expect.arrayContaining(["P01", "P02", "P03", "P04", "P05", "P06", "T03", "C00"]),
    );
    expect(ids).not.toContain("C01");
    expect(result.fields.find((f) => f.id === "P01")!.value).toBeNull();
    expect(result.fields.find((f) => f.id === "C01")!.value).toBeNull();
  });
  it("asks the corruption numbers only after an 'igen'", async () => {
    const files = await loadCompany("01");
    const r = processTablazatok(files, { C00: true, C01: 1, C02: 500000 });
    expect(r.questions.map((q) => q.id)).toEqual(expect.arrayContaining(["C01", "C02"]));
    expect(r.fields.find((f) => f.id === "C02")!.value).toBe(500000);
  });
  it("has both languages for every key", () => {
    expect(Object.keys(texts.en).sort()).toEqual(Object.keys(texts.hu).sort());
  });
});

describe("pure helpers", () => {
  it("classifies treatment codes", () => {
    expect(treatmentClass("R1")).toBe("energy");
    expect(treatmentClass("R2")).toBe("recycle");
    expect(treatmentClass("R11")).toBe("recycle");
    expect(treatmentClass("R12")).toBe("other");
    expect(treatmentClass("D9")).toBe("dispose");
  });
  it("does not count first aid as an accident", () => {
    const f = accidentFields(
      [
        { n: 4, date: "2025-02-11", days: 12, fatal: false },
        { n: 5, date: "2025-06-02", days: 0, fatal: false },
      ],
      1_000_000,
      "x.xlsx",
    );
    expect(f.find((x) => x.id === "S01")!.value).toBe(1);
    expect(f.find((x) => x.id === "S04")!.value).toBeCloseTo(1);
  });
  it("finds plates that are not on the fleet list", () => {
    expect(unknownPlates(["MNT-101", "MNT-102"], ["MNT-101 x MNT-399 y MNT-399"])).toEqual([
      "MNT-399",
    ]);
    expect(unknownPlates([], ["MNT-399"])).toEqual([]);
  });
  it("reads cells and rows", () => {
    expect(toNum("1 234,5")).toBe(1234.5);
    expect(toNum("")).toBeNull();
    expect(toIso("2025.03.13.")).toBe("2025-03-13");
    expect(rowsText([4, 5, 6, 9])).toBe("4–6., 9. sor");
    expect(
      fleetPlates({
        path: "",
        name: "",
        kind: "flotta",
        isImage: false,
        sheets: { a: [["Rendszám"], ["A-1"]] },
      }),
    ).toEqual(["A-1"]);
  });
});
