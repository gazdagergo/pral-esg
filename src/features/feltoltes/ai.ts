/** Browser side of /api/ai/extract: one invoice text in, the model's raw JSON out (or null). */
import { validateAiRead } from "../szamlak/ai";
import { toDataUrl } from "../ocr/client";
import { getPreview } from "./previews";
import type { InputFile } from "../shared/types";

/** Browser side of /api/ai/scan: one scanned invoice image in, the model's raw JSON out (or null). */
export async function extractFromImage(imageUrl: string): Promise<unknown> {
  try {
    const image = await toDataUrl(imageUrl);
    const res = await fetch("/api/ai/scan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ image }),
    });
    return res.ok ? ((await res.json()) as unknown) : null;
  } catch {
    return null;
  }
}

const UTILITY = ["villamos", "foldgaz", "tavho", "viz"] as const;
type Utility = (typeof UTILITY)[number];
const isUtility = (k: unknown): k is Utility => UTILITY.includes(k as Utility);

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

/**
 * Asks the model about each file; keeps only what passes the code's check. A scanned image (or a
 * scanned PDF's page) goes the same way: the model names the kind and the quantity, the code checks.
 */
export async function readWithAi(files: InputFile[], targets: string[]): Promise<InputFile[]> {
  const out = [...files];
  for (const path of targets) {
    const i = out.findIndex((f) => f.path === path);
    const f = out[i];
    if (!f) continue;
    const scanned = f.isImage || !(f.text ?? "").trim();
    if (scanned) {
      const url = getPreview(f.path);
      if (!url) continue;
      const raw = await extractFromImage(url);
      const kind = isUtility(f.kind)
        ? f.kind
        : isUtility((raw as { kind?: unknown } | null)?.kind)
          ? (raw as { kind: Utility }).kind
          : null;
      if (kind && validateAiRead(raw, kind)) out[i] = { ...f, kind, json: { ai: raw } };
      continue;
    }
    if (!isUtility(f.kind)) continue;
    const raw = await extractFromText(f.text ?? "");
    if (validateAiRead(raw, f.kind)) out[i] = { ...f, json: { ai: raw } };
  }
  return out;
}
