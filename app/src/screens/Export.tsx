import clsx from 'clsx'
import { AlertTriangle, CheckCircle2, Download, FileJson, FileSpreadsheet, FileText, ListChecks, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Badge, Button, Card } from '../components/ui'
import { FIELDS } from '../mocks/fields'
import { activeReviews, buildExport, FIELD_BY_ID, fieldStatus, fieldValue, useStore } from '../store'
import { submissionFileName, validateSubmission } from '../engine/folyamat'
import type { AppState } from '../store'
import { AiInfo } from '../ai/AiInfo'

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
    checks: [
      {
        ok: missing.length === 0,
        label: `${54 - missing.length} / 54 mező kitöltve`,
        detail: missing.length ? `Hiányzik: ${missing.map((f) => f.id).join(', ')} – a beadandóba 0 / hamis kerül, ha nem pótolja.` : undefined,
      },
      { ok: unresolved.length === 0, warn: true, label: unresolved.length ? `${unresolved.length} figyelmeztetés nincs átnézve` : 'Minden figyelmeztetés átnézve' },
      { ok: errs.length === 0, label: errs.length ? `Formátumhiba: ${errs.slice(0, 4).join(', ')}` : 'Az adatfájl formátuma rendben' },
      { ok: !!sub?.ceg, label: sub?.ceg ? `Kamarai azonosító: ${sub.ceg}` : 'Adja meg a kamarai azonosítót az adatfájlhoz (lent)' },
    ],
  }
}

const K22: [string, string, string][] = [
  ['K01', 'Írásos környezetvédelmi szabályzat', 'P01'],
  ['K02', 'Tanúsított környezetirányítási rendszer', 'P02'],
  ['K03', 'Teljes energiafelhasználás (MWh)', 'E08'],
  ['K04', 'Megújuló energia aránya (%)', 'E11'],
  ['K05', 'Scope 1 kibocsátás (tCO2e)', 'G01'],
  ['K06', 'Scope 2 kibocsátás, helyalapú (tCO2e)', 'G02'],
  ['K07', 'Vízkivétel (m³)', 'V01'],
  ['K08', 'Keletkezett hulladék (t)', 'H01'],
  ['K09', 'Ebből veszélyes (t)', 'H02'],
  ['K10', 'Újrahasznosítási arány (%)', 'H07'],
  ['K11', 'Védett terület 1 km-en belül', 'T03'],
  ['K12', 'Foglalkoztatottak száma', 'M01'],
  ['K13', 'Nők aránya (%)', 'M04'],
  ['K14', 'Munkabalesetek száma', 'S01'],
  ['K15', 'Halálos munkabalesetek', 'S02'],
  ['K16', 'Írásos munkavédelmi szabályzat', 'P03'],
  ['K17', 'Kollektív szerződés lefedettsége (%)', 'J03'],
  ['K18', 'Átlagos képzési óraszám', 'J06'],
  ['K19', 'Etikai kódex / korrupcióellenes szabályzat', 'P04'],
  ['K20', 'Korrupció miatti elítélés vagy bírság', 'C01'],
  ['K21', 'Visszaélés-bejelentési rendszer', 'P05'],
  ['K22', 'Beszállítói magatartási kódex', 'P06'],
]

export function Export() {
  const { s, go, update } = useStore()
  const [preview, setPreview] = useState<'k22' | 'json' | null>(null)
  const val = validation(s)
  const blocked = val.missing.length > 0
  const json = JSON.stringify(buildExport(s), null, 2)
  const slug = (s.companyName || 'ceg').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_')

  const exports = [
    { id: 'pdf', icon: FileText, title: 'VSME-jelentés', desc: 'Nyomtatható összefoglaló (Mentés PDF-be). Minden szám mellett a forrása.', action: () => { go('results'); window.setTimeout(() => window.print(), 400) } },
    { id: 'k22', icon: ListChecks, title: 'Beszállítói kérdőív', desc: 'A 22 kérdéses ESG-kérdőív, kitöltve.', action: () => setPreview(preview === 'k22' ? null : 'k22') },
    { id: 'json', icon: FileJson, title: 'Adatfájl (JSON)', desc: 'Gépi formátum (MKIK-ESG-2026) a kamarának vagy más rendszernek.', action: () => download(submissionFileName(s.competitionId || 'ceg'), json, 'application/json') },
    { id: 'csv', icon: FileSpreadsheet, title: 'CSV', desc: 'Pontosvesszővel tagolt, Excelben megnyitható.', action: () => download(`${slug}_esg_2025.csv`, toCsv(s), 'text/csv') },
  ]

  return (
    <Page title="Export" lede="Mielőtt letölti, nézze meg, mi hiányzik még. Hiányos adatokkal is exportálhat, de a hiányzó mezők üresen maradnak.">
      <Card className="divide-y divide-line">
        {val.checks.map((c) => (
          <div key={c.label} className="flex items-start gap-3 p-4">
            {c.ok ? <CheckCircle2 className="mt-0.5 size-5 text-env-ink" /> : c.warn ? <AlertTriangle className="mt-0.5 size-5 text-review-ink" /> : <XCircle className="mt-0.5 size-5 text-error-ink" />}
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium">{c.label}</span>
              {c.detail && <span className="text-[13px] break-words text-muted">{c.detail}</span>}
            </div>
            {!c.ok && (
              <Button size="sm" variant="ghost" className="ml-auto" onClick={() => go(c.warn ? 'review' : 'questions')}>
                Pótolom
              </Button>
            )}
          </div>
        ))}
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {exports.map((e) => (
          <button
            key={e.id}
            onClick={e.action}
            className={clsx('flex items-start gap-4 rounded-xl border bg-surface p-5 text-left transition-colors hover:border-faint', preview === e.id ? 'border-primary' : 'border-line')}
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-env text-env-ink">
              <e.icon className="size-5" />
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="flex items-center gap-2 text-[15px] font-medium">
                {e.title} {blocked && e.id !== 'k22' && <Badge tone="review">hiányos</Badge>}
              </span>
              <span className="text-[13px] text-muted">{e.desc}</span>
            </span>
            <Download className="ml-auto size-4 shrink-0 text-faint" />
          </button>
        ))}
      </div>

      <label className="flex flex-wrap items-center gap-3 text-[13px] text-muted">
        Kamarai azonosító az adatfájlban
        <input
          id="ceg-id"
          value={s.competitionId}
          onChange={(e) => update(() => ({ competitionId: e.target.value.trim() }))}
          placeholder="pl. 04"
          className="num h-8 w-24 rounded-lg border border-line bg-surface px-2 text-sm text-ink outline-none focus:border-primary"
        />
      </label>

      {preview === 'k22' && (
        <Card className="fade-in overflow-hidden">
          <div className="border-b border-line bg-bg px-4 py-2.5 text-[13px] font-medium">Beszállítói ESG-kérdőív · {s.companyName}</div>
          <ul className="divide-y divide-line">
            {K22.map(([k, q, f]) => {
              const x = fieldValue(s, f)
              const fd = FIELD_BY_ID[f]
              const ans =
                x === null ? null : k === 'K20' ? ((x as number) > 0 || (fieldValue(s, 'C02') as number) > 0 ? 'Igen' : 'Nem') : typeof x === 'boolean' ? (x ? 'Igen' : 'Nem') : (x as number).toLocaleString('hu-HU', { maximumFractionDigits: fd.tizedes ?? 0 })
              return (
                <li key={k} className="grid grid-cols-[44px_minmax(0,1fr)_auto] gap-3 px-4 py-2 text-[13px]">
                  <code className="font-mono text-xs text-muted">{k}</code>
                  <span>{q}</span>
                  <span className={clsx('num font-medium', ans === null && 'text-error-ink')}>{ans ?? 'hiányzik'}</span>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <details className="rounded-xl border border-line bg-surface">
        <summary className="cursor-pointer px-4 py-3 text-[13px] font-medium text-muted">JSON előnézet</summary>
        <pre className="max-h-80 overflow-auto border-t border-line p-4 font-mono text-xs leading-relaxed">{json}</pre>
      </details>

      <AiInfo />

      <Footer>
        <Button variant="ghost" onClick={() => go('results')}>Vissza</Button>
        <span className="text-[13px] text-muted">A jelentés a böngészőben mentve marad, bármikor visszatérhet.</span>
      </Footer>
    </Page>
  )
}
