/** Pure helpers for the AI part of the screens (no browser APIs). */
import { parseUtility } from '../engine/szamlak/parse'
import type { InputFile } from '../engine/shared/types'

/** What /api/ai/status answers. `local`: the model runs on the same machine as the app. */
/** `browser`: no server model; the person's own key from this browser calls Claude directly. */
export type AiStatus = { ai: boolean; model: string; provider: string; local: boolean; browser?: boolean }

/** The status reply checked; null when the server is absent or answers something else (e.g. a web page). */
export function parseStatus(raw: unknown): AiStatus | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  if (typeof o['ai'] !== 'boolean') return null
  return {
    ai: o['ai'],
    model: typeof o['model'] === 'string' ? o['model'] : '',
    provider: typeof o['provider'] === 'string' ? o['provider'] : '',
    local: o['local'] === true,
  }
}

/** Short name of where the image goes. */
export function providerName(s: AiStatus): string {
  if (s.local) return `helyi modell${s.model ? ` (${s.model})` : ''}`
  if (s.provider === 'anthropic')
    return `Claude (Anthropic, felhő${s.model ? `, ${s.model}` : ''}${s.browser ? ', az Ön saját kulcsával' : ''})`
  return `külső, OpenAI-kompatibilis modell${s.model ? ` (${s.model})` : ''}`
}

/** The one-line state for the header. */
export function statusLine(s: AiStatus | null): string {
  if (!s?.ai) return 'MI: kikapcsolva'
  if (s.local) return 'MI: helyi modell'
  if (s.provider === 'anthropic') return s.browser ? 'MI: Claude (saját kulcs)' : 'MI: Claude (felhő)'
  return 'MI: külső modell'
}

/** One sentence on how to connect your own model. */
export const HOW_TO_CONNECT =
  'Az MI nem kötelező. Ha a szkennelt számlák kiolvasását (OCR) és a többi MI-funkciót használni szeretné, adja meg saját Anthropic API-kulcsát a fejléc „MI” gombjával (webalkalmazás), vagy telepítéskor a .env fájlban (Docker), illetve az asztali app beállításaiban. Nélküle minden más ugyanígy működik, a hiányzó számokat kérdésként kapja.'

/** What the person agreed to: the same provider and model again needs no new question. */
export const consentId = (s: AiStatus) => `${s.provider}|${s.model}|${s.local ? 'local' : 'remote'}`

/**
 * Files the model may be asked about: scanned utility invoices (or scans of unknown kind) and
 * invoice texts the rules cannot read a quantity from. Fuel statements go through the line reader.
 */
export function aiTargets(files: InputFile[]): string[] {
  const out: string[] = []
  for (const f of files) {
    const scanned = f.isImage || (f.text !== undefined && !f.text.trim())
    if (scanned) {
      if (f.kind === 'ismeretlen' || isUtility(f.kind)) out.push(f.path)
      continue
    }
    if (!isUtility(f.kind) || !f.text) continue
    const d = parseUtility(f)
    if (d && !d.isCorrection && d.qty === null) out.push(f.path)
  }
  return out
}

const UTILITY = ['villamos', 'foldgaz', 'tavho', 'viz'] as const
export const isUtility = (k: unknown): k is (typeof UTILITY)[number] =>
  UTILITY.includes(k as (typeof UTILITY)[number])

/** Files whose reading the model changed (it only counts when the code's check accepted it). */
export function changedPaths(before: InputFile[], after: InputFile[]): string[] {
  return after.filter((f, i) => f.json !== before[i]?.json).map((f) => f.path)
}
