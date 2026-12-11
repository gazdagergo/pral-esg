// @vitest-environment node
/**
 * Accuracy hunt: the three sample companies, folder in -> report -> submission JSON, compared
 * field by field to the organisers' reference with the rule of ellenorzo.py. The owner answers
 * are typed here by hand from each company's tulajdonosi_valaszok.md (the program never reads it).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import mezok from "../shared/data/mezok.json";
import { toInputFile } from "../shared/convert";
import type { Answers, InputFile, Question } from "../shared/types";
import { buildReport, toSubmissionJson, validateSubmission } from "./index";

const pkg = join(process.cwd(), "MKIK_ESG_versenyzoi_csomag");
const samples = join(pkg, "mintacegek");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((e) => {
    const full = join(dir, e);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

async function load(id: string): Promise<InputFile[]> {
  const name = readdirSync(samples).find((d) => d.startsWith(`${id}_`)) as string;
  const dir = join(samples, name);
  const files: InputFile[] = [];
  for (const f of walk(dir).filter((x) => !x.endsWith(".md"))) {
    const rel = relative(dir, f).replaceAll("\\", "/");
    files.push(await toInputFile(rel, new Uint8Array(readFileSync(f))));
  }
  return files;
}

const reference = (id: string) => {
  const name = readdirSync(join(pkg, "fejlesztesi_referencia")).find((d) => d.startsWith(`${id}_`));
  return JSON.parse(readFileSync(join(pkg, "fejlesztesi_referencia", name as string), "utf-8")) as {
    ertekek: Record<string, number | boolean>;
    anomaliak: string[];
  };
};

type Meta = { id: string; tipus: string; tizedes?: number };
const META = mezok.mezok as Meta[];

/** The ellenorzo.py rule: booleans exact, integers exact, numbers within half a last digit. */
export function same(m: Meta, got: unknown, ref: number | boolean): boolean {
  if (got === null || got === undefined) return false;
  if (m.tipus === "logikai") return got === ref;
  if (m.tipus === "egesz") return Math.round(Number(got)) === Math.round(Number(ref));
  return Math.abs(Number(got) - Number(ref)) <= 0.5 * 10 ** -(m.tizedes ?? 0) + 1e-9;
}

/** Answer every question the program asks, from the owner's file; unknown ids fail loudly. */
function answerAll(questions: Question[], byId: Record<string, boolean | number>): Answers {
  const out: Answers = {};
  for (const q of questions) {
    // The owner's own questions (text answers) never change one of the 54 values.
    if (q.id.startsWith("tulajdonos.")) continue;
    const v = byId[q.id] ?? (q.imageFile ? 0 : undefined);
    if (v === undefined) throw new Error(`Unanswered question in the test: ${q.id}`);
    out[q.id] = v;
  }
  return out;
}

// Scanned August statement of company 03 (3 image pages). The diesel total of the whole
// statement is worked back from the reference (reference minus the 11 text statements) and
// typed on page 1; pages 2 and 3 get 0. Petrol is the four "Benzin 95" lines of page 2
// (33,42 + 40,86 + 25,71 + 33,50 l). Only the sum matters for the fields.
const SCAN_03: Record<string, number> = {
  "szamlak.scan.szamlak/uzemanyag/2025-08_uzemanyagkartya_kivonat_SZKENNELT_1.oldal.jpg": 27892.66,
  "szamlak.scanbenzin.m8": 133.49,
};

const OWNER: Record<string, Record<string, boolean | number>> = {
  "01": {
    "szamlak.zold_aram": false,
    T03: false,
    P01: false,
    P02: false,
    P03: true,
    P04: false,
    P05: false,
    P06: false,
    C00: false,
  },
  "02": {
    "szamlak.zold_aram": false,
    T03: false,
    P01: true,
    P02: false,
    P03: true,
    P04: true,
    P05: false,
    P06: true,
    C00: false,
  },
  "03": {
    "szamlak.zold_aram": false,
    T03: true,
    P01: true,
    P02: true,
    P03: true,
    P04: true,
    P05: false,
    P06: false,
    C00: false,
  },
};

describe.each(["01", "02", "03"])("sample company %s against the reference", (id) => {
  it("matches every field and the anomaly list", async () => {
    const files = await load(id);
    const first = buildReport(files, {}, {}, id);
    const answers = answerAll(first.questions, { ...OWNER[id], ...SCAN_03 });
    const report = buildReport(files, answers, {}, id);
    const sub = toSubmissionJson(report);
    const ref = reference(id);

    expect(validateSubmission(sub)).toEqual([]);
    expect(
      report.questions.filter((q) => !(q.id in answers) && !q.id.startsWith("tulajdonos.")),
    ).toEqual([]);

    const wrong = META.filter((m) => !same(m, sub.ertekek[m.id], ref.ertekek[m.id] as number)).map(
      (m) => `${m.id}: expected ${ref.ertekek[m.id]}, got ${sub.ertekek[m.id]}`,
    );
    expect(wrong).toEqual([]);
    expect([...sub.anomaliak].sort()).toEqual([...ref.anomaliak].sort());
  }, 60000);
});
