import { FIELDS } from '../mocks/fields'
import { activeReviews, buildExport, fieldStatus } from '../store'
import { validateSubmission } from '../engine/folyamat'
import type { AppState } from '../store'

/* Helpers for the report screen and the jury panel: file download, CSV, pre-flight checks. */

export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export function toCsv(s: AppState) {
  const e = buildExport(s)
  if (!e) return ''
  const lines = ['#formatum;MKIK-ESG-2026', `#ceg;${e.ceg}`, 'mezo;ertek']
  for (const [k, v] of Object.entries(e.ertekek)) lines.push(`${k};${typeof v === 'boolean' ? (v ? 'igen' : 'nem') : String(v).replace('.', ',')}`)
  lines.push(`#anomaliak;${e.anomaliak.join(',')}`)
  return lines.join('\n')
}

export function validation(s: AppState) {
  const missing = FIELDS.filter((f) => fieldStatus(s, f.id) === 'missing')
  const unresolved = activeReviews(s).filter((r) => !s.resolved.includes(r.id))
  const sub = buildExport(s)
  const errs = sub ? validateSubmission(sub) : ['Nincs még jelentés']
  return {
    missing,
    unresolved,
    errs,
    checks: [
      {
        ok: missing.length === 0,
        to: 'questions' as const,
        label: missing.length ? `${missing.length} értékhez nincs adat` : 'Mind az 54 érték megvan',
        detail: missing.length ? `Hiányzik: ${missing.map((f) => f.nev).join(', ')}. A beadandó fájlba ezek helyére 0 vagy „nem” kerül, ha nem pótolja.` : undefined,
      },
      {
        ok: unresolved.length === 0,
        warn: true,
        to: 'review' as const,
        label: unresolved.length ? `${unresolved.length} figyelmeztetést még nem nézett át` : 'Minden figyelmeztetést átnézett',
        detail: unresolved.length ? unresolved.map((r) => r.title).join(' · ') : undefined,
      },
      { ok: errs.length === 0, to: 'review' as const, label: errs.length ? `Az adatfájl formátuma hibás: ${errs.slice(0, 3).join(', ')}` : 'Az adatfájl formátuma rendben' },
    ],
  }
}
