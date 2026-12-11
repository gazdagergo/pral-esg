/** Browser side of /api/ai/extract: one invoice text in, the model's raw JSON out (or null). */
import { validateAiRead } from "../szamlak/ai";
import type { InputFile } from "../shared/types";

export async function extractFromText(text: string): Promise<unknown> {
  try {
    const res = await fetch("/api/ai/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    return res.ok ? ((await res.json()) as unknown) : null;
  } catch {
    return null;
  }
}

/** Asks the model about each file; keeps only what passes the code's check. */
export async function readWithAi(files: InputFile[], targets: string[]): Promise<InputFile[]> {
  const out = [...files];
  for (const path of targets) {
    const i = out.findIndex((f) => f.path === path);
    const f = out[i];
    if (
      !f ||
      (f.kind !== "villamos" && f.kind !== "foldgaz" && f.kind !== "tavho" && f.kind !== "viz")
    )
      continue;
    const raw = await extractFromText(f.text ?? "");
    if (validateAiRead(raw, f.kind)) out[i] = { ...f, json: { ai: raw } };
  }
  return out;
}
