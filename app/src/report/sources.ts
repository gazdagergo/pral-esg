import { OVERRIDE_FILE } from '../engine/folyamat'
import type { DocKind, Source } from '../engine/shared/types'
import { INPUTS } from '../mocks/evidence'
import { currentFiles, fieldResult } from '../store'

/** The engine's marker for an answer given in the questions step. */
export const ANSWER_FILE = 'Cégvezetői válasz'
const NONE_FILE = '-'

const NOUN: Partial<Record<DocKind, string>> = {
  villamos: 'villanyszámla',
  foldgaz: 'gázszámla',
  uzemanyag: 'üzemanyagkártya-kivonat',
  viz: 'vízszámla',
  tavho: 'távhőszámla',
  pb_gaz: 'PB-gáz számla',
  napelem: 'napelem-kimutatás',
}

export const baseName = (p: string) => p.split('/').pop() ?? p

export function fileOf(ref: string) {
  return currentFiles().find((f) => f.path === ref || f.name === ref || f.path.endsWith('/' + ref))
}

export type SourceSummary = {
  /** what to print next to the value, e.g. "13 gázszámla", "bérösszesítő.xlsx", "Az Ön válasza" */
  label: string
  kind: 'docs' | 'answer' | 'override' | 'none'
  /** the documents behind the value, in the engine's order, without duplicates */
  files: string[]
  sources: Source[]
  formula: string
}

export function sourceSummary(id: string): SourceSummary {
  const res = fieldResult(id)
  const sources = res?.sources ?? []
  const formula = res?.formula ?? ''
  const files = Array.from(new Set(sources.map((s) => s.file))).filter((f) => f !== NONE_FILE && f !== ANSWER_FILE && f !== OVERRIDE_FILE)

  if (sources.some((s) => s.file === OVERRIDE_FILE)) return { label: 'Kézzel javítva', kind: 'override', files, sources, formula }
  if (!files.length && sources.some((s) => s.file === ANSWER_FILE)) return { label: 'Az Ön válasza', kind: 'answer', files, sources, formula }
  if (!files.length) {
    const why = sources.find((s) => s.file === NONE_FILE)?.where
    return { label: why ? why[0].toUpperCase() + why.slice(1) : 'Nincs forrás', kind: 'none', files, sources, formula }
  }
  if (INPUTS[id]) return { label: files.length === 1 ? `Számítva: ${baseName(files[0])}` : `Összesítve, ${files.length} dokumentumból`, kind: 'docs', files, sources, formula }
  if (files.length === 1) return { label: baseName(files[0]), kind: 'docs', files, sources, formula }

  const kinds = new Set(files.map((f) => fileOf(f)?.kind ?? 'ismeretlen'))
  const only = kinds.size === 1 ? NOUN[[...kinds][0] as DocKind] : undefined
  return { label: only ? `${files.length} ${only}` : `${files.length} dokumentum`, kind: 'docs', files, sources, formula }
}

/** What the company data file says about the company, when there is one. */
export function companyInfo(): { adoszam?: string; szekhely?: string; teaor?: string } {
  const f = currentFiles().find((x) => x.kind === 'cegadatok' && x.json && typeof x.json === 'object')
  const j = (f?.json ?? {}) as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : undefined)
  return { adoszam: str(j.adoszam), szekhely: str(j.szekhely), teaor: str(j.fo_tevekenyseg_teaor08) }
}
