/** Browser side of the AI routes. Every call returns null when there is no AI, so the screens fall back to typing. */
import { validateAiRead } from '../engine/szamlak/ai'
import { getPreview } from '../engine/feltoltes/previews'
import { readLocal, writeLocal } from '../engine/lib/store'
import type { OcrPage } from '../engine/ocr/logic'
import type { InputFile } from '../engine/shared/types'
import { consentId, isUtility, parseStatus, type AiStatus } from './logic'
import { browserRoute, getModel, hasBrowserKey } from './browser'

let status: Promise<AiStatus | null> | null = null

/**
 * Is a model set up? The server's own model (Docker, desktop) first; without one, the key the
 * person typed into this browser (the web app has no server). Cached; null when there is none.
 */
export function getAiStatus(): Promise<AiStatus | null> {
  status ??= fetch('/api/ai/status')
    .then((r) => (r.ok ? (r.json() as Promise<unknown>) : null))
    .then(parseStatus)
    .catch(() => null)
    .then((srv) =>
      srv?.ai ? srv : hasBrowserKey() ? { ai: true, model: getModel(), provider: 'anthropic', local: false, browser: true } : srv,
    )
  return status
}

/** After the key or the model changed. */
export const resetAiStatus = () => {
  status = null
}

const CONSENT_KEY = 'esg.ai.consent'
export const hasConsent = (s: AiStatus) => readLocal<string>(CONSENT_KEY, '') === consentId(s)
export const giveConsent = (s: AiStatus) => writeLocal(CONSENT_KEY, consentId(s))

/** Turns an image URL (blob: or data:) into a data URL, shrunk to at most `max` px wide/high. */
export async function toDataUrl(url: string, max = 1600): Promise<string> {
  const blob = await (await fetch(url)).blob()
  try {
    const bmp = await createImageBitmap(blob)
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bmp.width * k))
    canvas.height = Math.max(1, Math.round(bmp.height * k))
    canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.85)
  } catch {
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = () => reject(r.error)
      r.readAsDataURL(blob)
    })
  }
}

async function post(path: string, body: { image?: string; text?: string }): Promise<unknown> {
  if ((await getAiStatus())?.browser) return browserRoute(path, body)
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    return res.ok ? ((await res.json()) as unknown) : null
  } catch {
    return null
  }
}

/** /api/ai/ocr: one fuel statement page, line by line. Null when AI is off or nothing was read. */
export async function readImage(imageUrl: string): Promise<OcrPage | null> {
  try {
    return (await post('/api/ai/ocr', { image: await toDataUrl(imageUrl) })) as OcrPage | null
  } catch {
    return null
  }
}

/** /api/ai/scan: one scanned invoice (any utility), the model's raw JSON (the code checks it). */
export async function extractFromImage(imageUrl: string): Promise<unknown> {
  try {
    return await post('/api/ai/scan', { image: await toDataUrl(imageUrl) })
  } catch {
    return null
  }
}

/** /api/ai/extract: the text of one invoice, the model's raw JSON (the code checks it). */
export const extractFromText = (text: string): Promise<unknown> => post('/api/ai/extract', { text })

/**
 * Asks the model about each target file and keeps only what passes the code's check
 * (`validateAiRead`); the engine then marks those as "MI olvasta – ellenőrizze".
 */
export async function readWithAi(files: InputFile[], targets: string[]): Promise<InputFile[]> {
  const out = [...files]
  for (const path of targets) {
    const i = out.findIndex((f) => f.path === path)
    const f = out[i]
    if (!f) continue
    const scanned = f.isImage || !(f.text ?? '').trim()
    if (scanned) {
      const url = getPreview(f.path)
      if (!url) continue
      const raw = await extractFromImage(url)
      const named = (raw as { kind?: unknown } | null)?.kind
      const kind = isUtility(f.kind) ? f.kind : isUtility(named) ? named : null
      if (kind && validateAiRead(raw, kind)) out[i] = { ...f, kind, json: { ai: raw } }
      continue
    }
    if (!isUtility(f.kind)) continue
    const raw = await extractFromText(f.text ?? '')
    if (validateAiRead(raw, f.kind)) out[i] = { ...f, json: { ai: raw } }
  }
  return out
}
