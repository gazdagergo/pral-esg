import clsx from 'clsx'
import { ArrowRight, Check, FileText, History, Pencil, Sigma, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { EVIDENCE, FORMULAS, INPUTS } from '../mocks/evidence'
import { FIELDS } from '../mocks/fields'
import { activeReviews, FIELD_BY_ID, fieldStatus, fieldValue, useStore } from '../store'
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

function Paper({ id }: { id: string }) {
  const ev = EVIDENCE[id]
  const { setInspect, s } = useStore()
  if (!ev) {
    const ins = INPUTS[id]
    return (
      <div className="flex flex-col gap-4">
        <span className="flex items-center gap-2 text-[13px] font-medium text-muted">
          <Sigma className="size-4" /> {ins ? 'Számított mező – bemenetek' : 'Forrás'}
        </span>
        {ins ? (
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
        ) : (
          <div className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">
            {FORMULAS[id] === 'Tulajdonosi válasz'
              ? 'Ez az érték a cégvezető válaszából származik (Hiánypótlás lépés).'
              : 'A forrásdokumentum előnézete a prototípusban csak néhány mezőnél érhető el: E01, E03, V01, H01, S01.'}
          </div>
        )}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      <span className="flex items-center gap-2 text-[13px] font-medium text-muted">
        <FileText className="size-4" /> {ev.doc}
      </span>
      <div className="rounded-lg border border-line bg-white p-6 shadow-sm">
        <div className="mb-1 text-[10px] tracking-wide text-faint uppercase">Fiktív mintaadat – MKIK AI hackaton</div>
        <div className="text-sm font-semibold">{ev.issuer}</div>
        <div className="mb-5 text-[13px] text-muted">{ev.docType}</div>
        {ev.lines && (
          <dl className="flex flex-col text-[13px]">
            {ev.lines.map((l) => (
              <div
                key={l.label}
                className={clsx('grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-b border-line/70 px-2 py-1.5', l.hl && 'rounded bg-review ring-2 ring-review-ink/40')}
              >
                <dt className="text-muted">{l.label}</dt>
                <dd className="num font-medium">{l.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {ev.table && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr>
                  {ev.table.head.map((h) => (
                    <th key={h} className="border-b border-line px-2 py-1.5 text-left font-medium text-muted">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ev.table.rows.map((r, i) => (
                  <tr key={i} className={clsx(ev.table?.hl?.includes(i) && 'bg-review')}>
                    {r.map((c, j) => (
                      <td key={j} className="num border-b border-line/60 px-2 py-1.5 whitespace-nowrap">{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <span className="text-xs text-muted">Hivatkozás: {ev.sourceRef}</span>
      {ev.breakdown && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-muted">Összes forrás ebben a mezőben</span>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {ev.breakdown.map((b) => (
              <div key={b.label} className={clsx('flex flex-col rounded-md border px-2 py-1.5', b.note ? 'border-review-ink/40 bg-review' : 'border-line bg-surface')}>
                <span className="text-[11px] text-muted">{b.label}</span>
                <span className="num text-xs font-medium">{b.value}</span>
                {b.note && <span className="text-[10px] text-review-ink">{b.note}</span>}
              </div>
            ))}
          </div>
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
  const ev = EVIDENCE[f.id]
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
    toast(`Javítás mentve · ${deps.length} függő mező újraszámolva (szimulált)`)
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
              {ev && (
                <>
                  <dt className="text-muted">Kinyert érték</dt><dd className="num font-medium">{ev.extracted}</dd>
                  <dt className="text-muted">Eredeti egység</dt><dd>{ev.origUnit}</dd>
                  <dt className="text-muted">Időszak</dt><dd className="num">{ev.period}</dd>
                  <dt className="text-muted">Egységesítve</dt><dd className="num">{ev.normalized}</dd>
                </>
              )}
              <dt className="text-muted">Képlet</dt>
              <dd className="font-mono text-xs leading-relaxed">{FORMULAS[f.id]}</dd>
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
                  <span className="text-muted">Automatikusan számolva {ev ? `· ${ev.doc}` : ''}</span>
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
