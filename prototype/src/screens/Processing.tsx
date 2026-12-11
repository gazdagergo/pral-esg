import clsx from 'clsx'
import { AlertCircle, Check, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Badge, Button, Card, Spinner } from '../components/ui'
import { QUESTIONS } from '../mocks/questions'
import { FIELDS } from '../mocks/fields'
import { activeReviews, fieldStatus, useStore } from '../store'
import { DocIcon } from './Documents'

type Phase = 'extract' | 'normalize' | 'calc' | 'validate' | 'done'
const PHASES: { id: Phase; label: string; text: string }[] = [
  { id: 'extract', label: 'Kinyerés', text: 'Mennyiségek, mértékegységek, időszakok és mérőállások kiolvasása' },
  { id: 'normalize', label: 'Egységesítés', text: 'MJ → kWh, kg → t, palack → kg, időszak-arányosítás' },
  { id: 'calc', label: 'Számítás', text: 'Energia, kibocsátás, víz, hulladék, munkaerő a módszertan szerint' },
  { id: 'validate', label: 'Ellenőrzés', text: 'Hiányzó számlák, helyesbítések, kiugró értékek keresése' },
]

export function Processing() {
  const { s, update, go } = useStore()
  const [phase, setPhase] = useState<Phase>(s.processingDone ? 'done' : 'extract')
  const work = s.docs.filter((d) => d.status !== 'excluded' && d.status !== 'unsupported')
  const pending = work.filter((d) => d.status === 'queued' || d.status === 'processing')

  // prototype: simulated pipeline, one document at a time
  useEffect(() => {
    if (phase !== 'extract') return
    const t = window.setTimeout(() => {
      update((p) => {
        const i = p.docs.findIndex((d) => d.status === 'processing')
        const docs = [...p.docs]
        if (i >= 0) {
          const d = docs[i]
          docs[i] = { ...d, status: d.failsOnce ? 'failed' : 'done', note: d.failsOnce ? 'Olvasási hiba: a 2. oldal sérült' : d.note }
        }
        const next = docs.findIndex((d) => d.status === 'queued')
        if (next >= 0) docs[next] = { ...docs[next], status: 'processing' }
        return { docs }
      })
    }, 70)
    return () => window.clearTimeout(t)
  }, [phase, s.docs, update])

  useEffect(() => {
    if (phase === 'extract' && pending.length === 0) setPhase('normalize')
    if (phase === 'normalize' || phase === 'calc' || phase === 'validate') {
      const nxt: Phase = phase === 'normalize' ? 'calc' : phase === 'calc' ? 'validate' : 'done'
      const t = window.setTimeout(() => {
        setPhase(nxt)
        if (nxt === 'done') update(() => ({ processingDone: true }))
      }, 900)
      return () => window.clearTimeout(t)
    }
  }, [phase, pending.length, update])

  const retry = (id: string) => {
    update((p) => ({ docs: p.docs.map((d) => (d.id === id ? { ...d, status: 'queued', failsOnce: false, note: undefined } : d)) }))
    if (phase === 'done') {
      update(() => ({ processingDone: false }))
      setPhase('extract')
    }
  }

  const done = work.filter((d) => d.status === 'done')
  const failed = work.filter((d) => d.status === 'failed')
  const obs = done.reduce((n, d) => n + d.observations, 0)
  const curIdx = PHASES.findIndex((p) => p.id === phase)
  const isDone = phase === 'done'
  const known = FIELDS.filter((f) => fieldStatus(s, f.id) !== 'missing').length
  const reviews = activeReviews(s).filter((r) => !s.resolved.includes(r.id)).length

  return (
    <Page
      wide
      title={isDone ? 'Feldolgozás kész' : 'Dokumentumok feldolgozása'}
      lede={isDone ? 'A legtöbb adatot megtaláltuk. Néhány dolgot csak Ön tud megmondani – ezeket kérdezzük meg most.' : 'A sikeresen beolvasott dokumentumokkal akkor is továbbhaladunk, ha valamelyik fájl hibás.'}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ['Feldolgozott dokumentum', `${done.length} / ${work.length}`],
          ['Kinyert adatpont', obs.toLocaleString('hu-HU')],
          ['Kiszámolt mező', isDone ? `${known} / 54` : '—'],
          ['Hiányzó információ', isDone ? `${QUESTIONS.filter((q) => !q.optional).length} kérdés` : '—'],
          ['Ellenőrizendő', isDone ? `${reviews} tétel` : '—'],
        ].map(([k, v]) => (
          <Card key={k} className="flex flex-col gap-1 p-4">
            <span className="text-xs text-muted">{k}</span>
            <span className="num text-2xl font-semibold tracking-tight">{v}</span>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="flex h-fit flex-col p-2">
          {PHASES.map((p, i) => {
            const st = isDone || i < curIdx ? 'done' : i === curIdx ? 'run' : 'wait'
            return (
              <div key={p.id} className={clsx('flex gap-3 rounded-lg p-3', st === 'run' && 'bg-bg')}>
                <span
                  className={clsx(
                    'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full',
                    st === 'done' && 'bg-primary text-white',
                    st === 'run' && 'text-primary',
                    st === 'wait' && 'border border-line',
                  )}
                >
                  {st === 'done' ? <Check className="size-3.5" strokeWidth={3} /> : st === 'run' ? <Spinner /> : null}
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className={clsx('text-sm font-medium', st === 'wait' && 'text-faint')}>{p.label}</span>
                  <span className="text-xs leading-relaxed text-muted">{p.text}</span>
                </div>
              </div>
            )
          })}
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          {failed.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-error-ink/25 bg-error p-4 text-error-ink">
              <AlertCircle className="size-5" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{d.name}</span>
                <span className="text-[13px]">{d.note}. A többi dokumentum feldolgozása folytatódik.</span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => retry(d.id)}>
                <RefreshCw className="size-3.5" /> Újrapróbálás
              </Button>
            </div>
          ))}
          <Card className="max-h-[420px] overflow-auto">
            <ul className="divide-y divide-line">
              {work.map((d) => (
                <li key={d.id} className="flex items-center gap-3 px-4 py-2 text-[13px]">
                  <DocIcon d={d} className="text-faint" />
                  <span className="min-w-0 flex-1 truncate">{d.name}</span>
                  <span className="hidden text-xs text-faint sm:inline">{d.category}</span>
                  {d.status === 'done' && <Badge tone="env">{d.observations} adatpont</Badge>}
                  {d.status === 'processing' && <Badge tone="neutral"><Spinner className="size-3" /> olvasás</Badge>}
                  {d.status === 'queued' && <Badge tone="neutral">sorban</Badge>}
                  {d.status === 'failed' && <Badge tone="error">hiba</Badge>}
                </li>
              ))}
            </ul>
          </Card>
          <p className="text-xs text-faint">Prototípus: a feldolgozás szimulált. Az éles rendszerben ez a háttérfolyamat valódi állapotát mutatja.</p>
        </div>
      </div>

      <Footer>
        <Button variant="ghost" onClick={() => go('docs')}>Vissza</Button>
        <Button disabled={!isDone} onClick={() => go('questions')}>
          Hiánypótlás indítása
        </Button>
      </Footer>
    </Page>
  )
}
