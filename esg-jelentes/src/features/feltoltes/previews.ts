/**
 * Small in-memory previews of the uploaded images (path -> object URL). Image bytes are never
 * written to storage; after a reload the previews are gone and `getPreview` returns undefined.
 */
const previews = new Map<string, string>();

export function setPreviews(entries: { path: string; file: File }[]) {
  for (const url of previews.values()) URL.revokeObjectURL(url);
  previews.clear();
  for (const { path, file } of entries) previews.set(path, URL.createObjectURL(file));
}

/** `ref` may be the path inside the folder or just the file name. */
export function getPreview(ref: string): string | undefined {
  const direct = previews.get(ref);
  if (direct) return direct;
  for (const [path, url] of previews) if (path === ref || path.endsWith("/" + ref)) return url;
  return undefined;
}

/** A small (about 160 px) JPEG data URL for storage next to the file name; undefined on failure. */
export async function makeThumb(file: File, max = 160): Promise<string | undefined> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * k));
    canvas.height = Math.max(1, Math.round(bmp.height * k));
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.6);
  } catch {
    return undefined;
  }
}

/**
 * A PDF without a text layer is a scan: its first page becomes a picture, so the question card and
 * the model can use it like a JPG. Browser only; undefined when the page cannot be drawn.
 * (Only the first page: a longer scan says so on the board.)
 */
export async function renderScanPage(bytes: Uint8Array, name: string): Promise<File | undefined> {
  try {
    const { renderPageAsImage } = await import("unpdf");
    const jpeg = await renderPageAsImage(bytes.slice(), 1, {
      scale: 1.6,
      format: "jpeg",
      quality: 0.85,
    });
    return new File([jpeg as BlobPart], name.replace(/\.pdf$/i, "") + ".jpg", {
      type: "image/jpeg",
    });
  } catch {
    return undefined;
  }
}
