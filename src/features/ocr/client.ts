import type { OcrPage } from "./logic";

export type AiStatus = { ai: boolean; model: string; provider: string; local: boolean };

let status: Promise<AiStatus | null> | null = null;

/** Is a model configured? Cached; null on any failure (then the button stays hidden). */
export function getAiStatus(): Promise<AiStatus | null> {
  status ??= fetch("/api/ai/status")
    .then((r) => (r.ok ? (r.json() as Promise<AiStatus>) : null))
    .catch(() => null);
  return status;
}

/** Turns an image URL (blob: or data:) into a data URL, shrunk to at most `max` px wide/high. */
export async function toDataUrl(url: string, max = 1600): Promise<string> {
  const blob = await (await fetch(url)).blob();
  try {
    const bmp = await createImageBitmap(blob);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * k));
    canvas.height = Math.max(1, Math.round(bmp.height * k));
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }
}

/** Sends the image to the server's /api/ai/ocr. Returns null when AI is off or nothing was read. */
export async function readImage(imageUrl: string): Promise<OcrPage | null> {
  try {
    const image = await toDataUrl(imageUrl);
    const res = await fetch("/api/ai/ocr", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ image }),
    });
    if (!res.ok) return null;
    return (await res.json()) as OcrPage | null;
  } catch {
    return null;
  }
}
