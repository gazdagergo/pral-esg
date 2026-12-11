import clsx from 'clsx'
import { AiPanel } from '../ai/AiPanel'
import { AlertCircle, FileSpreadsheet, FileText, FolderUp, Image, RefreshCw, ShieldCheck, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Button, Spinner } from '../components/ui'
import { filesFromDrop, filesFromInput } from '../engine/feltoltes/dnd'
import { FIELDS } from '../mocks/fields'
import { billGrid, MONTHS } from '../report/months'
import { fmtDisplay, unitLabel } from '../report/format'
import { baseName, companyInfo } from '../report/sources'
import { activeReviews, FIELD_BY_ID, fieldStatus, fieldValue, KIND_LABEL, uiQuestions, useStore } from '../store'
import type { AppState } from '../store'

export function DocIcon({ d, className }: { d: { name: string }; className?: string }) {
  const n = d.name.toLowerCase()
  const C = /\.(xlsx|xls|csv)$/.test(n) ? FileSpreadsheet : /\.(jpe?g|png|webp|heic|gif|bmp)$/.test(n) ? Image : FileText
  return <C className={clsx('size-4 shrink-0', className)} />
}

/** One line about what a spreadsheet gave us, in plain words. */
const TABLES: { kind: string; label: string; say: (s: AppState) => string | null }[] = [
  { kind: 'letszam', label: 'Bér- és létszámösszesítő', say: (s) => (fieldValue(s, 'M01') === null ? null : `${fmtDisplay(fieldValue(s, 'M01'), FIELD_BY_ID.M01)} fő az év végén`) },
  { kind: 'baleset', label: 'Baleseti nyilvántartás', say: (s) => (fieldValue(s, 'S01') === null ? null : `${fieldValue(s, 'S01')} munkabaleset`) },
  { kind: 'hulladek', label: 'Hulladékátadási igazolások', say: (s) => (fieldValue(s, 'H01') === null ? null : `${fmtDisplay(fieldValue(s, 'H01'), FIELD_BY_ID.H01)} t hulladék`) },
  { kind: 'flotta', label: 'Flottalista', say: () => 'járművek és üzemanyagok' },
  { kind: 'napelem', label: 'Napelem-kimutatás', say: (s) => (fieldValue(s, 'E02') === null ? null : `${fmtDisplay(fieldValue(s, 'E02'), FIELD_BY_ID.E02)} ${unitLabel(FIELD_BY_ID.E02)} saját termelés`) },
  { kind: 'cegadatok', label: 'Cégadatok', say: () => 'név, székhely, árbevétel, telephely' },
]

function MonthGrid() {
  const { setInspect } = useStore()
  const rows = billGrid()
  if (!rows.length) return null
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif text-[22px] font-semibold">A számlák hónapról hónapra</h2>
        <span className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-[2px] border border-line bg-surface" /> megvan</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-[2px] border border-dashed border-error-ink bg-error" /> hiányzik</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-[2px] bg-marker" /> helyesbítve</span>
        </span>
      </div>
      <div className="overflow-x-auto rounded-md border border-line bg-surface">
        <table className="w-full min-w-[720px] border-collapse text-[13px]">
          <thead>
            <tr className="text-muted">
              <th className="sticky left-0 bg-surface px-3 py-2 text-left font-medium" />
              {MONTHS.map((m) => (
                <th key={m} className="px-1 py-2 text-center font-medium">{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.kind} className="border-t border-line">
                <th scope="row" className="sticky left-0 bg-surface px-3 py-2 text-left font-medium">
                  <button onClick={() => setInspect(r.field)} className="text-left text-[14px] text-blue underline decoration-blue/30 underline-offset-2">
                    {r.label}
                  </button>
                  {r.missing.length > 0 && <span className="block text-[12px] font-normal text-error-ink">{r.missing.length} hónap hiányzik</span>}
                </th>
                {r.cells.map((c, i) => (
                  <td key={i} className="px-0.5 py-1.5">
                    {c.files.length ? (
                      <button
                        onClick={() => setInspect(r.field)}
                        title={c.files.map(baseName).join('\n')}
                        className={clsx(
                          'grid h-9 w-full place-items-center rounded-[3px] border border-line text-[11px] hover:border-ink',
                          c.corrected ? 'bg-marker font-semibold' : 'bg-bg',
                        )}
                      >
                        {c.corrected ? 'helyesb.' : c.scan ? 'kép' : '✓'}
                      </button>
                    ) : (
                      <span className="grid h-9 w-full place-items-center rounded-[3px] border border-dashed border-error-ink bg-error text-[11px] font-medium text-error-ink">
                        nincs
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function CompanyFacts() {
  const { s, update } = useStore()
  const info = companyInfo()
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-[22px] font-semibold">Ezt olvastuk ki a papírokból</h2>
      <div className="grid gap-4 rounded-md border border-line bg-surface p-5 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-[14px] font-medium">Cégnév</span>
          <input
            id="company-name"
            value={s.companyName}
            onChange={(e) => update(() => ({ companyName: e.target.value }))}
            className="h-11 rounded-md border border-line bg-surface px-3 text-[16px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[14px] font-medium">Kamarai azonosító <span className="font-normal text-muted">(a beadáshoz)</span></span>
          <input
            id="ceg-id-docs"
            value={s.competitionId}
            onChange={(e) => update(() => ({ competitionId: e.target.value.trim() }))}
            placeholder="pl. 04"
            className={clsx('num h-11 rounded-md border bg-surface px-3 font-mono text-[16px] outline-none focus:ring-2 focus:ring-primary/15', s.competitionId ? 'border-line focus:border-primary' : 'border-error-ink')}
          />
        </label>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[14px] sm:col-span-2">
          {info.adoszam && (<><dt className="text-muted">Adószám</dt><dd>{info.adoszam}</dd></>)}
          {info.szekhely && (<><dt className="text-muted">Székhely</dt><dd>{info.szekhely}</dd></>)}
          {info.teaor && (<><dt className="text-muted">Fő tevékenység</dt><dd>{info.teaor}</dd></>)}
          <dt className="text-muted">Tárgyidőszak</dt>
          <dd>2025. január 1. – december 31. Az évet átlépő számláknál csak a 2025-re eső napokat számoljuk.</dd>
        </dl>
      </div>
    </section>
  )
}

/** Step 1: drop the folder; it is read at once, and the page shows what we found. */
export function Documents() {
  const { s, go, pick, processAll, retry } = useStore()
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const folder = useRef<HTMLInputElement>(null)

  const work = s.docs.filter((d) => d.status !== 'unsupported')
  const flagged = s.docs.filter((d) => d.status === 'unsupported')
  const failed = work.filter((d) => d.status === 'failed')
  const read = work.filter((d) => d.status === 'done' || d.status === 'scan').length
  const queued = work.some((d) => d.status === 'queued')
  const busy = work.some((d) => d.status === 'queued' || d.status === 'processing')

  // reading starts as soon as files arrive
  useEffect(() => {
    if (queued && !s.processingDone) void processAll()
  }, [queued, s.processingDone, processAll])

  const done = s.processingDone
  const known = done ? FIELDS.filter((f) => fieldStatus(s, f.id) !== 'missing').length : 0
  const questions = done ? uiQuestions(s).filter((q) => !q.optional && !(q.id in s.answers)).length : 0
  const reviews = done ? activeReviews(s).length : 0
  const tables = TABLES.filter((t) => work.some((d) => d.kind === t.kind))

  return (
    <Page
      wide
      title={done ? 'A papírokat elolvastuk' : 'Töltse fel a 2025-ös papírokat'}
      lede={
        done
          ? 'Nézze meg, mit találtunk. Ha valami hiányzik, húzza be azt is, vagy lépjen tovább a kérdésekre.'
          : 'Húzza ide az egész mappát: számlák (PDF, beszkennelt kép is), bér- és hulladék-nyilvántartások (Excel). A tartalmuk alapján ismerjük fel őket.'
      }
    >
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={async (e) => {
          e.preventDefault()
          setDrag(false)
          pick(await filesFromDrop(e.dataTransfer))
        }}
        className={clsx(
          'flex flex-col items-center gap-4 rounded-md border-2 border-dashed px-6 text-center transition-colors',
          s.docs.length ? 'py-6' : 'py-14',
          drag ? 'border-primary bg-primary/5' : 'border-line bg-surface',
        )}
      >
        <div className="flex flex-col gap-1">
          <span className="text-[17px] font-semibold">Húzza ide a mappát vagy a fájlokat</span>
          <span className="text-[14px] text-muted">PDF, Excel, CSV, JPG/PNG, JSON</span>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant={s.docs.length ? 'secondary' : 'primary'} onClick={() => folder.current?.click()}>
            <FolderUp className="size-4" /> Mappa kiválasztása
          </Button>
          <Button variant="ghost" onClick={() => input.current?.click()}>
            <Upload className="size-4" /> Egyes fájlok
          </Button>
        </div>
        <span className="flex items-center gap-1.5 text-[13px] text-env-ink">
          <ShieldCheck className="size-4" /> A fájlok a gépén maradnak: a böngészőben olvassuk őket, semmit nem töltünk fel.
        </span>
        <input ref={input} id="file-input" type="file" multiple hidden onChange={(e) => e.target.files && pick(filesFromInput(e.target.files))} />
        <input ref={folder} id="folder-input" type="file" hidden webkitdirectory="" onChange={(e) => e.target.files && pick(filesFromInput(e.target.files))} />
      </div>

      {busy && (
        <div className="flex items-center gap-3 rounded-md border border-line bg-surface p-4 text-[15px]">
          <Spinner className="text-primary" />
          Olvasás: {read} / {work.length} dokumentum…
        </div>
      )}

      {done && (
        <div data-tour="papir-summary" className="rounded-xl border border-line bg-surface p-5">
          <p className="font-serif text-[20px] leading-snug">
            <span>Kiszámolt mező: {known} az 54-ből.</span> {work.length} dokumentumot olvastunk be.{' '}
            {questions > 0 ? <>Még <b>{questions} kérdésünk</b> van, </> : 'Nincs nyitott kérdés, '}
            {reviews > 0 ? <>és <b>{reviews} dologra</b> kérjük, nézzen rá.</> : 'és nem találtunk gyanús tételt.'}
          </p>
        </div>
      )}

      {failed.map((d) => (
        <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-md border border-error-ink/30 bg-error p-4 text-error-ink">
          <AlertCircle className="size-5" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[15px] font-medium">{d.name}</span>
            <span className="text-[14px]">{d.note} A többi dokumentum feldolgozása ettől folytatódik.</span>
          </div>
          <Button variant="secondary" size="sm" onClick={() => retry(d.id)}>
            <RefreshCw className="size-3.5" /> Újrapróbálás
          </Button>
        </div>
      ))}
      {flagged.length > 0 && (
        <div className="rounded-md border border-line bg-surface p-4 text-[14px]">
          <span className="font-medium">Ezeket nem tudtuk megnyitni: </span>
          {flagged.map((d) => `${d.name} (${d.note})`).join('; ')}
        </div>
      )}

      {done && <AiPanel />}

      {done && <MonthGrid />}

      {done && tables.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-serif text-[22px] font-semibold">Nyilvántartások</h2>
          <ul className="divide-y divide-line rounded-md border border-line bg-surface">
            {tables.map((t) => {
              const d = work.find((x) => x.kind === t.kind)!
              return (
                <li key={t.kind} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                  <DocIcon d={d} className="text-muted" />
                  <span className="text-[15px] font-medium">{t.label}</span>
                  <span className="text-[14px] text-muted">{t.say(s) ?? baseName(d.path)}</span>
                  <span className="ml-auto truncate font-mono text-[12px] text-faint">{baseName(d.path)}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {done && <CompanyFacts />}

      {work.length > 0 && (
        <details className="rounded-md border border-line bg-surface">
          <summary className="cursor-pointer px-4 py-3 text-[14px] font-medium text-muted">Az összes fájl ({work.length})</summary>
          <ul className="max-h-80 divide-y divide-line overflow-auto border-t border-line">
            {work.map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-4 py-2 text-[13px]">
                <DocIcon d={d} className="text-faint" />
                <span className="min-w-0 flex-1 truncate">{d.path}</span>
                <span className="text-muted">
                  {d.status === 'queued' ? 'sorban' : d.status === 'processing' ? 'olvasás…' : d.status === 'failed' ? 'hiba' : d.status === 'scan' ? `${KIND_LABEL[d.kind]} · kép` : KIND_LABEL[d.kind]}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <Footer>
        <Button variant="ghost" onClick={() => go('landing')}>Vissza</Button>
        <Button size="lg" disabled={!done} onClick={() => go('questions')}>
          {questions > 0 ? 'Jöhetnek a kérdések' : 'Tovább'}
        </Button>
      </Footer>
    </Page>
  )
}
