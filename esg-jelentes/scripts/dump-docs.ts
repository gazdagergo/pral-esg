/**
 * Dumps every file of one sample company as plain text, so the cards can see what the parsed
 * input looks like. Usage: bun scripts/dump-docs.ts 01   ->   .hk/dump/01/<relative path>.txt
 * The tulajdonosi_valaszok.md files are skipped: the program never reads them.
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { toInputFile } from "../src/features/shared/convert";

const root = fileURLToPath(new URL("../", import.meta.url));
const sampleRoot = join(root, "MKIK_ESG_versenyzoi_csomag", "mintacegek");
const id = process.argv[2];
if (!id) {
  console.error("Usage: bun scripts/dump-docs.ts <01|02|03>");
  process.exit(1);
}

const companyDir = readdirSync(sampleRoot).find((d) => d.startsWith(`${id}_`));
if (!companyDir) {
  console.error(`No sample company starts with ${id}_ in ${sampleRoot}`);
  process.exit(1);
}
const companyPath = join(sampleRoot, companyDir);
const outRoot = join(root, ".hk", "dump", id);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(companyPath).filter((f) => !f.endsWith("tulajdonosi_valaszok.md"));
for (const full of files) {
  const rel = relative(companyPath, full).replaceAll("\\", "/");
  const file = await toInputFile(rel, new Uint8Array(readFileSync(full)));
  const lines: string[] = [`# ${rel}`, `kind: ${file.kind}`];
  if (file.isImage) lines.push("[szkennelt kép]");
  if (file.text !== undefined) lines.push(file.text.trim() || "[nincs szöveges réteg]");
  if (file.sheets) {
    for (const [sheet, rows] of Object.entries(file.sheets)) {
      lines.push(`## lap: ${sheet}`);
      for (const row of rows) lines.push(row.map((c) => c ?? "").join(" | "));
    }
  }
  if (file.json !== undefined) lines.push(JSON.stringify(file.json, null, 2));

  const outFile = join(outRoot, `${rel}.txt`);
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, lines.join("\n") + "\n", "utf8");
  console.log(`${file.kind.padEnd(12)} ${rel}`);
}
console.log(`Written: ${outRoot}`);
