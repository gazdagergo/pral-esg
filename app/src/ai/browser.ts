/**
 * The company's own Anthropic key, used straight from the browser. This is what the installable
 * web app (PWA) uses, because there is no server of ours behind it. In Docker or the desktop app
 * the server's own key (.env / settings) wins; this is the fallback when the server has none.
 *
 * The key and the chosen model stay in this browser (localStorage). A document goes to Anthropic
 * only when the person presses a "read it with AI" button. The answers have the same shape as the
 * server's /api/ai routes, so the screens do not know which one answered.
 */
import Anthropic from '@anthropic-ai/sdk'
import { OCR_PROMPT, OCR_SYSTEM, parseOcrPage, splitDataUrl } from '../engine/ocr/logic'
import { EXTRACT_SYSTEM, extractPrompt, parseExtractReply } from '../engine/szamlak/ai'
import { DEFAULT_MODEL, isTrusted, type TrustedModel } from './models'

const KEY = 'esg-lens-ai-key'
const MODEL_KEY = 'esg-lens-ai-model'
export const KEY_EVENT = 'esg-ai-key'

const read = (k: string) => {
  try {
    return localStorage.getItem(k) ?? ''
  } catch {
    return ''
  }
}
const write = (k: string, v: string) => {
  try {
    if (v) localStorage.setItem(k, v)
    else localStorage.removeItem(k)
  } catch {
    /* storage blocked: lost after a reload */
  }
}

export const getKey = () => read(KEY)
export const hasBrowserKey = () => getKey().startsWith('sk-')
export function getModel(): TrustedModel {
  const m = read(MODEL_KEY)
  return isTrusted(m) ? m : DEFAULT_MODEL
}

export function saveBrowserAi(key: string, model: TrustedModel) {
  write(KEY, key.trim())
  write(MODEL_KEY, model)
  client = null
  window.dispatchEvent(new Event(KEY_EVENT))
}

let client: Anthropic | null = null
const api = () =>
  (client ??= new Anthropic({ apiKey: getKey(), dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 120_000 }))

type Image = { mediaType: string; data: string }

async function ask(system: string, prompt: string, image?: Image): Promise<string> {
  const res = await api().beta.messages.create({
    model: getModel(),
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // Copying printed numbers is transcription, not reasoning.
    output_config: { effort: 'low' },
    system,
    messages: [
      {
        role: 'user',
        content: image
          ? [
              { type: 'image', source: { type: 'base64', media_type: image.mediaType as 'image/jpeg', data: image.data } },
              { type: 'text', text: prompt },
            ]
          : prompt,
      },
    ],
  })
  if (res.stop_reason === 'refusal') return ''
  return res.content
    .map((b) => (b.type === 'text' ? b.text : ''))
    .join('')
    .trim()
}

/** A short Hungarian error for the person (never the key). */
export function aiError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'Az API-kulcs érvénytelen.'
  if (e instanceof Anthropic.PermissionDeniedError) return 'Ehhez a kulcshoz nincs hozzáférés a választott modellhez.'
  if (e instanceof Anthropic.NotFoundError) return 'A választott modell ezzel a kulccsal nem érhető el.'
  if (e instanceof Anthropic.RateLimitError) return 'Az MI most túlterhelt, próbálja újra egy perc múlva.'
  if (e instanceof Anthropic.APIConnectionError) return 'Nem érhető el az Anthropic (nincs internet?).'
  if (e instanceof Anthropic.APIError) return `Az MI-hívás nem sikerült (${e.status ?? 'hiba'}).`
  return 'Az MI-hívás nem sikerült.'
}

/** One tiny call to check the key and the model; null when it works. */
export async function testBrowserKey(): Promise<string | null> {
  try {
    await ask('Answer with OK.', 'OK?')
    return null
  } catch (e) {
    return aiError(e)
  }
}

/** The browser twin of the server's /api/ai/ocr, /scan and /extract routes. Null on any failure. */
export async function browserRoute(path: string, body: { image?: string; text?: string }): Promise<unknown> {
  try {
    const image = body.image ? splitDataUrl(body.image) : null
    if (path === '/api/ai/ocr' && image) return parseOcrPage(await ask(OCR_SYSTEM, OCR_PROMPT, image))
    if (path === '/api/ai/scan' && image)
      return parseExtractReply(await ask(EXTRACT_SYSTEM, 'Read the invoice in the image. JSON:', image))
    if (path === '/api/ai/extract' && body.text) return parseExtractReply(await ask(EXTRACT_SYSTEM, extractPrompt(body.text)))
    return null
  } catch (e) {
    console.warn('[ai]', aiError(e))
    return null
  }
}
