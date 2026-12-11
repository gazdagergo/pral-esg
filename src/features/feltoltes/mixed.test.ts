// @vitest-environment node
/**
 * The "mixed up" company: the files of sample company 02 in one heap, with neutral names and no
 * folders. The kind of every file must come from its content, and the 54 values must not change.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import mezok from "../shared/data/mezok.json";
import { extOf, toInputFile } from "../shared/convert";
import type { Answers, InputFile } from "../shared/types";
import { buildReport, toSubmissionJson } from "../folyamat";

const pkg = join(process.cwd(), "MKIK_ESG_versenyzoi_csomag");
const dir = join(
  pkg,
  "mintacegek",
  readdirSync(join(pkg, "mintacegek")).find((d) => d.startsWith("02_")) as string,
);

function walk(d: string): string[] {
  return readdirSync(d).flatMap((e) => {
    const full = join(d, e);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const OWNER: Answers = {
  T03: false,
  P01: true,
  P02: false,
  P03: true,
  P04: true,
  P05: false,
  P06: true,
  C00: false,
};

async function load(rename: (rel: string, i: number) => string): Promise<InputFile[]> {
  const out: InputFile[] = [];
  const all = walk(dir).filter((x) => !x.endsWith(".md"));
  for (let i = 0; i < all.length; i++) {
    const rel = relative(dir, all[i]!).replaceAll("\\", "/");
    out.push(await toInputFile(rename(rel, i), new Uint8Array(readFileSync(all[i]!))));
  }
  return out;
}

const valuesOf = (files: InputFile[]) => {
  const first = buildReport(files, {}, {}, "02");
  const answers: Answers = {};
  for (const q of first.questions) {
    if (q.id.startsWith("tulajdonos.")) continue;
    answers[q.id] = OWNER[q.id] ?? 0;
  }
  return toSubmissionJson(buildReport(files, answers, {}, "02")).ertekek;
};

describe("a mixed-up folder of company 02", () => {
  it("gives the same 54 values as the tidy folder, and every file keeps its kind", async () => {
    const tidy = await load((rel) => rel);
    const mixed = await load(
      (rel, i) => `kupac/dokumentum_${String(i).padStart(3, "0")}.${extOf(rel)}`,
    );
    const kinds = (fs: InputFile[]) => fs.map((f) => f.kind);
    const unknown = mixed.filter((f) => f.kind === "ismeretlen").map((f) => f.path);
    expect(unknown).toEqual([]);
    expect(kinds(mixed)).toEqual(kinds(tidy));
    const a = valuesOf(tidy);
    const b = valuesOf(mixed);
    for (const m of mezok.mezok)
      expect([m.id, b[m.id as keyof typeof b]]).toEqual([m.id, a[m.id as keyof typeof a]]);
  }, 60000);
});
