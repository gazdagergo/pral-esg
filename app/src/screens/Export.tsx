import clsx from 'clsx'
import { AlertTriangle, CheckCircle2, Download, FileJson, Printer, XCircle } from 'lucide-react'
import { printDocument } from '../components/Print'
import { Button } from '../components/ui'
import { FIELDS } from '../mocks/fields'
import { activeReviews, buildExport, fieldStatus, useStore } from '../store'
import { submissionFileName, validateSubmission } from '../engine/folyamat'
import type { AppState } from '../store'
import { AiInfo } from '../ai/AiInfo'

/* The download and submission parts of the report screen. */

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

export function PreflightChecks() {
  const { s, go } = useStore()
  const val = validation(s)
  return (
    <ul className="flex flex-col divide-y divide-line">
      {val.checks.map((c) => (
        <li key={c.label} className="flex items-start gap-2.5 py-2.5">
          {c.ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-env-ink" /> : c.warn ? <AlertTriangle className="mt-0.5 size-5 shrink-0 text-review-ink" /> : <XCircle className="mt-0.5 size-5 shrink-0 text-error-ink" />}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-[15px] font-medium">{c.label}</span>
            {c.detail && <span className="text-[13px] break-words text-muted">{c.detail}</span>}
            {!c.ok && (
              <button onClick={() => go(c.to)} className="self-start text-[14px] text-blue underline underline-offset-2">
                Pótolom
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function PartnerDownloads({ showing, onShow }: { showing: 'report' | 'k22'; onShow: (x: 'report' | 'k22') => void }) {
  const { s } = useStore()
  const items = [
    { id: 'report' as const, title: 'ESG-jelentés', desc: 'Összefoglaló, mind az 54 érték, forrásjegyzék, aláírássor.' },
    { id: 'k22' as const, title: 'Beszállítói kérdőív', desc: 'A 22 kérdéses ESG-kérdőív kitöltve.' },
  ]
  return (
    <ul className="flex flex-col divide-y divide-line">
      {items.map((it) => (
        <li key={it.id} className="flex flex-col gap-2 py-3">
          <button
            onClick={() => onShow(it.id)}
            aria-pressed={showing === it.id}
            className={clsx('flex flex-col gap-0.5 rounded-md p-1.5 -m-1.5 text-left hover:bg-bg', showing === it.id && 'bg-bg')}
          >
            <span className="text-[16px] font-semibold">{it.title}</span>
            <span className="text-[13px] text-muted">{it.desc} {showing === it.id ? '(ezt látja balra)' : 'Megnézem →'}</span>
          </button>
          <Button onClick={() => printDocument(it.id === 'report' ? 'report' : 'questionnaire', s.companyName)}>
            <Printer className="size-4" /> {it.title}: PDF letöltése
          </Button>
        </li>
      ))}
      <li className="pt-2 text-[12px] text-muted">A PDF-hez a nyomtatási ablakban válassza a „Mentés PDF-be” lehetőséget.</li>
    </ul>
  )
}

export function SubmissionBox() {
  const { s, update } = useStore()
  const val = validation(s)
  const sub = buildExport(s)
  const json = JSON.stringify(sub, null, 2)
  const slug = (s.companyName || 'ceg').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_')
  const idOk = s.competitionId.trim().length > 0
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-[15px] font-medium">Kamarai azonosító</span>
        <input
          id="ceg-id"
          value={s.competitionId}
          onChange={(e) => update(() => ({ competitionId: e.target.value.trim() }))}
          placeholder="pl. 04"
          aria-invalid={!idOk}
          className={clsx(
            'num h-12 w-full rounded-md border bg-surface px-3 font-mono text-[20px] outline-none focus:ring-2 focus:ring-primary/20',
            idOk ? 'border-line focus:border-primary' : 'border-error-ink',
          )}
        />
        {idOk ? (
          <span className="text-[13px] text-muted">
            A mappa nevéből töltöttük ki. Fájlnév: <span className="font-mono text-ink">{submissionFileName(s.competitionId)}</span>
          </span>
        ) : (
          <span className="text-[13px] text-error-ink">Adja meg (a mappa nevének eleje, pl. „04”).</span>
        )}
      </label>
      <Button size="lg" disabled={!sub || !idOk} onClick={() => download(submissionFileName(s.competitionId), json, 'application/json')}>
        <FileJson className="size-5" /> Adatfájl letöltése (JSON)
      </Button>
      <span className={clsx('flex items-center gap-1.5 text-[13px]', val.errs.length ? 'text-error-ink' : 'text-env-ink')}>
        {val.errs.length ? <XCircle className="size-4" /> : <CheckCircle2 className="size-4" />}
        {val.errs.length ? 'A formátum-ellenőrzés hibát talált' : 'MKIK-ESG-2026 formátum, ellenőrizve, forrásokkal és anomáliakódokkal'}
      </span>
      <details className="rounded-md border border-line">
        <summary className="cursor-pointer px-3 py-2 text-[13px] font-medium text-muted">További formátumok és előnézet</summary>
        <div className="flex flex-col gap-2 border-t border-line p-3">
          <Button variant="secondary" size="sm" className="self-start" onClick={() => download(`${slug}_esg_2025.csv`, toCsv(s), 'text/csv')}>
            <Download className="size-4" /> CSV
          </Button>
          <pre className="max-h-60 overflow-auto rounded-md border border-line bg-bg p-3 font-mono text-[11px] leading-relaxed">{json}</pre>
        </div>
      </details>
      <AiInfo />
    </div>
  )
}
