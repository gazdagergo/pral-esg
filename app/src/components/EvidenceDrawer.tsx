import clsx from 'clsx'
import { ArrowRight, Check, FileText, History, Pencil, Sigma, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FORMULAS, INPUTS } from '../mocks/evidence'
import { OVERRIDE_FILE } from '../engine/folyamat'
import type { Source } from '../engine/shared/types'
import { FIELDS } from '../mocks/fields'
import { getPreview } from '../engine/feltoltes/previews'
import { fmtDisplay, unitLabel } from '../report/format'
import { ANSWER_FILE, baseName, fileOf } from '../report/sources'
import { activeReviews, FIELD_BY_ID, fieldResult, fieldStatus, fieldValue, rawFile, useStore } from '../store'
import { PdfPage } from './PdfPage'
import { Badge, Button, fmt, StatusBadge } from './ui'

export function dependentsOf(id: string): string[] {
  const out = new Set<string>()
  const walk = (x: string) => {
    for (const [k, ins] of Object.entries(INPUTS)) {
      if (ins.includes(x) && !out.has(k)) {
        out.add(k)
        walk(k)
      }
    }
  }
  walk(id)
  return FIELDS.map((f) => f.id).filter((f) => out.has(f))
}

/** The words of a source's "where" text that are worth looking for in the document. */
function needles(where: string): string[] {
  const nums = where.match(/\d[\d\s.,]*\d/g) ?? []
  const quoted = where.match(/„([^”]+)”|"([^"]+)"/g) ?? []
  const keys = where.match(/[a-z]+_[a-z0-9_]+/g) ?? []
  return [...quoted.map((q) => q.slice(1, -1)), ...nums.map((n) => n.trim().replace(/[.,]$/, '')), ...keys].filter((x) => x.length >= 3)
}

const squash = (x: string) => x.replace(/[\s\u00a0\u202f]/g, '')

/** Excel row numbers named in a "where" text such as "Munkavállalók lap, 4–21. sor" or "5., 10., 17. sor". */
function rowsOf(where: string): Set<number> {
  const out = new Set<number>()
  const head = where.split(':')[0]
  for (const m of head.matchAll(/(\d+)\s*[–-]\s*(\d+)\.|(\d+)\./g)) {
    if (m[3]) out.add(Number(m[3]))
    else for (let i = Number(m[1]); i <= Number(m[2]) && i - Number(m[1]) < 500; i++) out.add(i)
  }
  return out
}

function SheetView({ sheets, where }: { sheets: Record<string, unknown[][]>; where: string }) {
  const names = Object.keys(sheets)
  const name = names.find((n) => where.startsWith(n)) ?? names[0]
  const rows = sheets[name] ?? []
  const hl = rowsOf(where.slice(name.length))
  const firstHl = Math.min(...hl)
  const shown = rows.slice(0, Math.max(30, Number.isFinite(firstHl) ? Math.max(...hl) + 2 : 30)).slice(0, 80)
  const cell = (v: unknown) => (v instanceof Date ? v.toLocaleDateString('hu-HU') : v === null || v === undefined ? '' : String(v))
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] text-muted">Munkalap: <span className="font-medium text-ink">{name}</span></span>
      <div className="max-h-[62vh] overflow-auto rounded-md border border-line bg-white">
        <table className="border-collapse font-mono text-[12px]">
          <tbody>
            {shown.map((r, i) => {
              const n = i + 1
              const on = hl.has(n)
              return (
                <tr key={i} data-highlight={on && n === firstHl ? '' : undefined} className={clsx(on && 'bg-marker/70')}>
                  <td className="sticky left-0 border-r border-line bg-bg px-2 py-1 text-right text-faint">{n}</td>
                  {(r as unknown[]).map((c, j) => (
                    <td key={j} title={cell(c)} className="max-w-56 truncate border-b border-line/60 px-2 py-1 whitespace-nowrap">{cell(c)}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {hl.size > 0 && <span className="text-[13px] text-muted">Sárgával kiemelve a sorok, amelyekből számoltunk.</span>}
    </div>
  )
}

function TextView({ text, where }: { text: string; where: string }) {
  const lines = text.split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim())
  const want = needles(where).map(squash)
  const hit = (l: string) => want.some((w) => squash(l).includes(w))
  const first = lines.findIndex(hit)
  const shown = first < 0 ? lines.slice(0, 24) : lines.slice(Math.max(0, first - 8), first + 14)
  return (
    <pre className="max-h-[62vh] overflow-auto rounded-md border border-line bg-white p-5 font-mono text-[12.5px] leading-relaxed">
      {shown.map((l, i) => (
        <div key={i} data-highlight={hit(l) ? '' : undefined} className={clsx(hit(l) && 'marker')}>
          {l}
        </div>
      ))}
    </pre>
  )
}

/** The document a number was read from: the real PDF page when we have it, otherwise its text or table. */
function SourceDoc({ src }: { src: Source }) {
  const f = fileOf(src.file)
  const path = f?.path ?? src.file
  const raw = rawFile(path)
  const [pdfFailed, setPdfFailed] = useState(false)
  useEffect(() => setPdfFailed(false), [path, src.where])
  const isPdf = /\.pdf$/i.test(path)
  const image = f?.isImage ? getPreview(path) ?? f.preview : undefined

  let body
  if (isPdf && raw && !pdfFailed) body = <PdfPage file={raw} path={path} needles={needles(src.where)} onFail={() => setPdfFailed(true)} />
  else if (f?.sheets) body = <SheetView sheets={f.sheets} where={src.where} />
  else if (image) body = <img src={image} alt={path} className="max-h-[62vh] self-start rounded-md border border-line" />
  else if (f?.json) body = <TextView text={JSON.stringify(f.json, null, 2)} where={src.where} />
  else if (f?.text) body = <TextView text={f.text} where={src.where} />
  else body = <div className="rounded-md border border-dashed border-line p-6 text-center text-[14px] text-muted">A dokumentum tartalma nem érhető el (töltse fel újra a mappát).</div>

  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-2 text-[14px] font-medium">
        <FileText className="size-4 text-muted" /> {path}
      </span>
      {body}
      <span className="text-[13px] text-muted">Hivatkozás: {src.where}</span>
    </div>
  )
}

function Paper({ id }: { id: string }) {
  const { setInspect, s } = useStore()
  const res = fieldResult(id)
  const sources = (res?.sources ?? []).filter((x) => x.file !== OVERRIDE_FILE)
  const docSources = sources.filter((x) => fileOf(x.file))
  const answer = sources.find((x) => x.file === ANSWER_FILE)
  const ins = INPUTS[id]
  const [active, setActive] = useState(0)
  const [n, setN] = useState(8)
  useEffect(() => setActive(0), [id])
  const cur = docSources[Math.min(active, docSources.length - 1)]
  return (
    <div className="flex flex-col gap-5">
      {cur && <SourceDoc key={cur.file + cur.where} src={cur} />}
      {!cur && answer && (
        <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-5">
          <span className="text-[13px] text-muted">A cégvezető válasza a Hiánypótlás lépésben</span>
          <span className="text-[16px]">{answer.where}</span>
        </div>
      )}
      {ins && (
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-2 text-[14px] font-medium text-muted">
            <Sigma className="size-4" /> Ezekből számoltuk
          </span>
          <ul className="flex flex-col gap-2">
            {ins.map((x) => (
              <li key={x}>
                <button
                  onClick={() => setInspect(x)}
                  className="flex w-full items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5 text-left text-[15px] hover:border-faint"
                >
                  <span className="min-w-0 flex-1 truncate">{FIELD_BY_ID[x].nev}</span>
                  <span className="num font-medium">
                    {fmtDisplay(fieldValue(s, x), FIELD_BY_ID[x])} <span className="text-[13px] font-normal text-muted">{unitLabel(FIELD_BY_ID[x])}</span>
                  </span>
                  <ArrowRight className="size-3.5 text-faint" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {docSources.length > 1 && (
        <div className="flex flex-col gap-2">
          <span className="text-[14px] font-medium text-muted">Mind a {docSources.length} forrás</span>
          <ul className="flex flex-col divide-y divide-line rounded-md border border-line bg-surface text-[13px]">
            {docSources.slice(0, n).map((x, i) => (
              <li key={i}>
                <button
                  onClick={() => setActive(i)}
                  aria-current={i === active ? 'true' : undefined}
                  className={clsx('flex w-full flex-col gap-0.5 px-3 py-2 text-left hover:bg-bg', i === active && 'bg-bg')}
                >
                  <span className={clsx('font-medium', i === active ? 'text-ink' : 'text-blue')}>{baseName(x.file)}</span>
                  <span className="text-muted">{x.where}</span>
                </button>
              </li>
            ))}
          </ul>
          {docSources.length > n && (
            <button onClick={() => setN(docSources.length)} className="self-start text-[13px] text-blue hover:underline">
              Mind a {docSources.length} forrás mutatása
            </button>
          )}
        </div>
      )}
      {!docSources.length && !answer && !ins && (
        <div className="rounded-md border border-dashed border-line p-6 text-center text-[14px] text-muted">
          {sources[0]?.where ? sources[0].where[0].toUpperCase() + sources[0].where.slice(1) : 'Ennek az értéknek még nincs forrása.'}
        </div>
      )}
    </div>
  )
}

export function EvidenceDrawer() {
  const { s, inspect, setInspect, update, toast, go } = useStore()
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState('')
  const [reason, setReason] = useState('')

  useEffect(() => {
    setEditing(false)
    setVal('')
    setReason('')
  }, [inspect])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setInspect(null)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [setInspect])

  if (!inspect) return null
  const f = FIELD_BY_ID[inspect]
  const v = fieldValue(s, f.id)
  const st = fieldStatus(s, f.id)
  const res = fieldResult(f.id)
  const deps = dependentsOf(f.id)
  const review = activeReviews(s).find((r) => r.field === f.id)
  const hist = s.history[f.id] ?? []

  const approve = () => {
    update((p) => ({
      approved: Array.from(new Set([...p.approved, f.id])),
      resolved: review ? Array.from(new Set([...p.resolved, review.id])) : p.resolved,
    }))
    toast(review ? 'Jóváhagyva · az anomália kódja megmarad a jelentésben' : 'Jóváhagyva')
  }
  const save = () => {
    const num = Number(val.replace(',', '.'))
    if (Number.isNaN(num)) return
    update((p) => ({
      overrides: { ...p.overrides, [f.id]: num },
      approved: Array.from(new Set([...p.approved, f.id])),
      history: {
        ...p.history,
        [f.id]: [...(p.history[f.id] ?? []), { at: new Date().toLocaleString('hu-HU'), by: 'Cégvezető', from: fmt(v, f), to: fmt(num, f), reason }],
      },
    }))
    toast(deps.length ? `Javítás mentve · nézze át a függő mezőket is (${deps.join(', ')})` : 'Javítás mentve')
    setEditing(false)
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/25" onClick={() => setInspect(null)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${f.id} forrása`}
        onClick={(e) => e.stopPropagation()}
        className="slide-in flex h-full w-full max-w-[1100px] flex-col bg-bg shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-line bg-surface px-5 py-3">
          <code className="font-mono text-xs text-muted">{f.id}</code>
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{f.nev}</span>
          <StatusBadge status={st} />
          <button onClick={() => setInspect(null)} className="rounded-md p-1.5 text-muted hover:bg-ink/5" aria-label="Bezárás">
            <X className="size-5" />
          </button>
        </div>
        <div className="grid min-h-0 flex-1 overflow-auto md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="min-w-0 border-line p-5 md:border-r md:overflow-auto">
            <Paper id={f.id} />
          </div>
          <div className="flex min-w-0 flex-col gap-5 p-5 md:overflow-auto">
            {review && !s.resolved.includes(review.id) && (
              <div className="flex flex-col gap-1.5 rounded-xl border border-review-ink/25 bg-review p-4 text-review-ink">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {review.title} {review.anomaly && <code className="font-mono text-[11px] font-normal">{review.anomaly}</code>}
                </span>
                <span className="text-[13px] leading-relaxed">{review.detail}</span>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-muted">Érték a jelentésben</span>
              <span className="num font-serif text-[40px] leading-tight font-semibold">
                {fmtDisplay(v, f)} <span className="font-sans text-lg font-normal text-muted">{unitLabel(f)}</span>
              </span>
              {typeof v === 'number' && fmt(v, f) !== fmtDisplay(v, f) && (
                <span className="num text-[13px] text-muted">Pontos érték a beadandó fájlban: {fmt(v, f)} {unitLabel(f)}</span>
              )}
              {st === 'missing' && (
                <button onClick={() => { setInspect(null); go('questions') }} className="self-start text-sm text-primary hover:underline">
                  Megválaszolom a hiányzó kérdést →
                </button>
              )}
            </div>

            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5 text-[14px]">
              <dt className="text-muted">Képlet</dt>
              <dd className="font-mono text-[13px] leading-relaxed">{res?.formula || FORMULAS[f.id]}</dd>
              <dt className="text-muted">Módszertan</dt>
              <dd>{f.hivatkozas} · modszertan.md, kiadott emissziós tényezők</dd>
            </dl>

            {deps.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-[13px] text-muted">Mire hat ez az érték? ({deps.length})</span>
                <div className="flex flex-wrap gap-1.5">
                  {deps.map((d) => (
                    <button key={d} onClick={() => setInspect(d)} className="rounded-md border border-line bg-surface px-2 py-1 text-[13px] text-blue hover:border-faint">
                      {FIELD_BY_ID[d].nev}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {editing ? (
              <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
                <label className="flex flex-col gap-1.5 text-[13px]">
                  Helyes érték ({f.egyseg})
                  <input id="edit-val" autoFocus value={val} onChange={(e) => setVal(e.target.value)} className="num h-10 rounded-lg border border-line px-3 text-sm outline-none focus:border-primary" />
                </label>
                <label className="flex flex-col gap-1.5 text-[13px]">
                  Indoklás
                  <input id="edit-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="pl. a szolgáltató új számlát küldött" className="h-10 rounded-lg border border-line px-3 text-sm outline-none focus:border-primary" />
                </label>
                <div className="flex gap-2">
                  <Button size="sm" disabled={!val || !reason} onClick={save}>Mentés és újraszámolás</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Mégse</Button>
                </div>
              </div>
            ) : (
              st !== 'missing' && f.tipus !== 'logikai' && (
                <div className="flex flex-wrap gap-2">
                  <Button onClick={approve} disabled={st === 'approved'}>
                    <Check className="size-4" /> {st === 'approved' ? 'Jóváhagyva' : 'Rendben, így jó'}
                  </Button>
                  <Button variant="secondary" onClick={() => setEditing(true)}>
                    <Pencil className="size-4" /> Javítom
                  </Button>
                </div>
              )
            )}

            <div className="flex flex-col gap-2 border-t border-line pt-4">
              <span className="flex items-center gap-1.5 text-xs text-muted"><History className="size-3.5" /> Előzmények</span>
              <ol className="flex flex-col gap-2 text-[13px]">
                <li className="flex gap-2">
                  <Badge tone="neutral">Forrás</Badge>
                  <span className="text-muted">Automatikusan számolva · {res?.sources.length ?? 0} forrásból</span>
                </li>
                {hist.map((h, i) => (
                  <li key={i} className="flex flex-wrap gap-2">
                    <Badge tone="review">Javítás</Badge>
                    <span className="num">{h.from} → <b>{h.to}</b></span>
                    <span className="text-muted">· {h.by}, {h.at} · „{h.reason}”</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
