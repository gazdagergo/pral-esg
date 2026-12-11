import type { FieldDef } from '../types'

/**
 * Numbers for people. The submission JSON keeps the exact precision of mezok.json;
 * the screen and the printed report round the way a person reads: 588 MWh, not 587,374 MWh.
 */
export function displayDecimals(v: number, f: FieldDef): number {
  const max = f.tizedes ?? 0
  if (f.tipus === 'egesz') return 0
  if (f.egyseg === '%') return Math.min(1, max)
  const a = Math.abs(v)
  const d = a === 0 ? 0 : a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3
  return Math.min(d, max)
}

export function fmtDisplay(v: number | boolean | null, f: FieldDef, empty = '—'): string {
  if (v === null) return empty
  if (typeof v === 'boolean') return v ? 'Igen' : 'Nem'
  const d = displayDecimals(v, f)
  return v.toLocaleString('hu-HU', { minimumFractionDigits: d, maximumFractionDigits: d })
}

/** Unit as printed: subscript in CO₂, nothing for unitless fields. */
export function unitLabel(f: FieldDef): string {
  if (!f.egyseg || f.egyseg === '–' || f.egyseg === '-') return ''
  return f.egyseg.replace(/CO2/g, 'CO₂').replace(/^t(CO₂)/, 't $1')
}

export const fmtDate = (d = new Date()) =>
  d.toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' })
