import type { DocKind } from '../engine/shared/types'
import { currentFiles, currentReport } from '../store'

/** The utilities that come as one bill per period, in the order of the month grid. */
export const BILL_ROWS: { kind: DocKind; label: string; field: string }[] = [
  { kind: 'villamos', label: 'Villany', field: 'E01' },
  { kind: 'foldgaz', label: 'Földgáz', field: 'E03' },
  { kind: 'tavho', label: 'Távhő', field: 'E04' },
  { kind: 'uzemanyag', label: 'Üzemanyag', field: 'E05' },
  { kind: 'pb_gaz', label: 'PB-gáz', field: 'E07' },
  { kind: 'viz', label: 'Víz', field: 'V01' },
]

export const MONTHS = ['jan', 'febr', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec']

export type Cell = { files: string[]; corrected: boolean; scan: boolean }
export type BillRow = { kind: DocKind; label: string; field: string; cells: Cell[]; missing: number[] }

/** Months of 2025 (0–11) that a "2025.01.01. – 2025.03.31." range in a source text covers. */
function monthsOfRange(where: string): number[] {
  const m = where.match(/(\d{4})\.(\d{2})\.(\d{2})\.?\s*[–-]\s*(\d{4})\.(\d{2})\.(\d{2})/)
  if (!m) return []
  const from = (Number(m[1]) - 2025) * 12 + Number(m[2]) - 1
  const to = (Number(m[4]) - 2025) * 12 + Number(m[5]) - 1
  const out: number[] = []
  for (let i = Math.max(0, from); i <= Math.min(11, to); i++) out.push(i)
  return out
}

/** Fallback when the content gives no period: "2025-03_…", "2025-Q2_…" in the file name. */
function monthsOfName(path: string): number[] {
  const name = path.split('/').pop() ?? path
  const q = name.match(/2025-Q([1-4])/i)
  if (q) return [0, 1, 2].map((i) => (Number(q[1]) - 1) * 3 + i)
  const m = name.match(/2025[-_.](\d{2})/)
  return m && Number(m[1]) >= 1 && Number(m[1]) <= 12 ? [Number(m[1]) - 1] : []
}

/**
 * Which month of 2025 each bill covers, per utility. The period comes from what the engine read
 * (the billing period on the invoice); the file name is only a fallback.
 */
export function billGrid(): BillRow[] {
  const report = currentReport()
  const files = currentFiles()
  const anomalies = report?.anomalies ?? []
  const where = new Map<string, string[]>()
  for (const f of report?.fields ?? []) for (const s of f.sources) where.set(s.file, [...(where.get(s.file) ?? []), s.where])

  const rows: BillRow[] = []
  for (const r of BILL_ROWS) {
    const mine = files.filter((f) => f.kind === r.kind)
    if (!mine.length) continue
    const cells: Cell[] = MONTHS.map(() => ({ files: [], corrected: false, scan: false }))
    for (const f of mine) {
      const fromContent = Array.from(new Set((where.get(f.path) ?? []).flatMap(monthsOfRange)))
      const months = fromContent.length ? fromContent : monthsOfName(f.path)
      const corrected =
        /helyesbit/i.test(f.path) || anomalies.some((a) => a.code === 'HELYESBITO_SZAMLA' && a.file && (a.file === f.path || f.path.endsWith(a.file)))
      for (const m of months) {
        const c = cells[m]
        if (!c.files.includes(f.path)) c.files.push(f.path)
        c.corrected ||= corrected
        c.scan ||= f.isImage || !f.text
      }
    }
    const missing = cells.flatMap((c, i) => (c.files.length ? [] : [i]))
    rows.push({ ...r, cells, missing })
  }
  return rows
}
