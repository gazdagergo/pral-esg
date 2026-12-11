import clsx from 'clsx'
import { ArrowRight, Check, FileText, History, Pencil, Sigma, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FORMULAS, INPUTS } from '../mocks/evidence'
import { OVERRIDE_FILE } from '../engine/folyamat'
import type { Source } from '../engine/shared/types'
import { FIELDS } from '../mocks/fields'
import { activeReviews, currentFiles, FIELD_BY_ID, fieldResult, fieldStatus, fieldValue, useStore } from '../store'
import { Badge, Button, fmt, GROUP_LABEL, StatusBadge } from './ui'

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
  return [...quoted.map((q) => q.slice(1, -1)), ...nums.map((n) => n.trim())].filter((x) => x.length >= 3)
}

function SourceDoc({ src }: { src: Source }) {
  const files = currentFiles()
  const f = files.find((x) => x.name === src.file || x.path === src.file || x.path.endsWith('/' + src.file))
  const lines = (f?.text ?? '').split('\n').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim())
  const squash = (x: string) => x.replace(/[\s\u00a0\u202f]/g, '')
  const want = needles(src.where).map(squash)
  const hit = (l: string) => want.some((w) => squash(l).includes(w))
  const first = lines.findIndex(hit)
  const shown = first < 0 ? lines.slice(0, 18) : lines.slice(Math.max(0, first - 6), first + 10)
  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-2 text-[13px] font-medium text-muted">
        <FileText className="size-4" /> {f?.path ?? src.file}
      </span>
      {f?.preview && !lines.length && <img src={f.preview} alt="" className="max-h-80 self-start rounded-lg border border-line" />}
      {lines.length > 0 && (
        <pre className="max-h-80 overflow-auto rounded-lg border border-line bg-white p-4 font-mono text-[11.5px] leading-relaxed shadow-sm">
          {shown.map((l, i) => (
            <div key={i} className={clsx(hit(l) && 'rounded bg-review ring-1 ring-review-ink/40')}>
              {l}
            </div>
          ))}
        </pre>
      )}
      <span className="text-xs text-muted">Hivatkozás: {src.where}</span>
    </div>
  )
}

function Paper({ id }: { id: string }) {
  const { setInspect, s } = useStore()
  const res = fieldResult(id)
  const sources = (res?.sources ?? []).filter((x) => x.file !== OVERRIDE_FILE)
  const docSources = sources.filter((x) => currentFiles().some((f) => f.name === x.file || f.path === x.file || f.path.endsWith('/' + x.file)))
  const ins = INPUTS[id]
  const [n, setN] = useState(8)
  return (
    <div className="flex flex-col gap-5">
      {docSources.slice(0, 1).map((x, i) => (
        <SourceDoc key={i} src={x} />
      ))}
      {ins && (
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-2 text-[13px] font-medium text-muted">
            <Sigma className="size-4" /> Bemenetek
          </span>
          <ul className="flex flex-col gap-2">
            {ins.map((x) => (
              <li key={x}>
                <button
                  onClick={() => setInspect(x)}
                  className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 text-left text-sm hover:border-faint"
                >
                  <code className="font-mono text-xs text-muted">{x}</code>
                  <span className="min-w-0 flex-1 truncate">{FIELD_BY_ID[x].nev}</span>
                  <span className="num font-medium">
                    {fmt(fieldValue(s, x), FIELD_BY_ID[x])} <span className="text-xs font-normal text-muted">{FIELD_BY_ID[x].egyseg}</span>
                  </span>
                  <ArrowRight className="size-3.5 text-faint" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {sources.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-muted">Összes forrás ({sources.length})</span>
          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface text-xs">
            {sources.slice(0, n).map((x, i) => (
              <li key={i} className="flex flex-col gap-0.5 px-3 py-2">
                <span className="font-medium">{x.file}</span>
                <span className="text-muted">{x.where}</span>
              </li>
            ))}
          </ul>
          {sources.length > n && (
            <button onClick={() => setN(sources.length)} className="self-start text-xs text-primary hover:underline">
              Mind a {sources.length} forrás
            </button>
          )}
        </div>
      )}
      {!sources.length && !ins && (
        <div className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">Ennek a mezőnek még nincs forrása.</div>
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
              <span className="text-xs text-muted">Érték a jelentésben</span>
              <span className="num text-4xl font-semibold tracking-tight">
                {fmt(v, f)} <span className="text-lg font-normal text-muted">{f.egyseg}</span>
              </span>
              {st === 'missing' && (
                <button onClick={() => { setInspect(null); go('questions') }} className="self-start text-sm text-primary hover:underline">
                  Megválaszolom a hiányzó kérdést →
                </button>
              )}
            </div>

            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5 text-[13px]">
              <dt className="text-muted">Képlet</dt>
              <dd className="font-mono text-xs leading-relaxed">{res?.formula || FORMULAS[f.id]}</dd>
              <dt className="text-muted">Pontosság</dt>
              <dd>{f.tizedes === null ? 'igen / nem' : `${f.tizedes} tizedesjegy`} · {f.hivatkozas}</dd>
            </dl>

            {deps.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs text-muted">Ettől függ ({deps.length} mező)</span>
                <div className="flex flex-wrap gap-1.5">
                  {deps.map((d) => (
                    <button key={d} onClick={() => setInspect(d)} className="rounded-md border border-line bg-surface px-2 py-1 text-xs hover:border-faint">
                      <code className="font-mono">{d}</code> <span className="text-muted">{GROUP_LABEL[d[0]]}</span>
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
                    <Check className="size-4" /> {st === 'approved' ? 'Jóváhagyva' : review ? 'Kezelés jóváhagyása' : 'Jóváhagyás'}
                  </Button>
                  <Button variant="secondary" onClick={() => setEditing(true)}>
                    <Pencil className="size-4" /> Javítás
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
