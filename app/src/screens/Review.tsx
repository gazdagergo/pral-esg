import clsx from 'clsx'
import { AlertTriangle, CheckCheck, ChevronRight, CircleHelp, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Badge, Button, Card, fmt, GROUP_LABEL, StatusBadge } from '../components/ui'
import { FIELDS } from '../mocks/fields'
import { activeReviews, fieldStatus, fieldValue, foundAnomalies, useStore } from '../store'
import type { FieldStatus } from '../types'

const ICON_TONE = { error: 'bg-error text-error-ink', review: 'bg-review text-review-ink', neutral: 'bg-ink/[.06] text-muted', env: 'bg-env text-env-ink' }

type Filter = 'attention' | 'missing' | 'review' | 'resolved' | 'all'

export function Review() {
  const { s, update, go, toast, setInspect } = useStore()
  const [filter, setFilter] = useState<Filter>('attention')
  const statuses = Object.fromEntries(FIELDS.map((f) => [f.id, fieldStatus(s, f.id)])) as Record<string, FieldStatus>
  const count = (st: FieldStatus) => Object.values(statuses).filter((x) => x === st).length
  const reviews = activeReviews(s)
  const open = reviews.filter((r) => !s.resolved.includes(r.id))
  const resolved = reviews.filter((r) => s.resolved.includes(r.id))
  const calculated = FIELDS.filter((f) => statuses[f.id] === 'calculated')

  const tabs: [Filter, string, number][] = [
    ['attention', 'Figyelmet igényel', count('missing') + count('review')],
    ['missing', 'Hiányzó adat', count('missing')],
    ['review', 'Ellenőrizendő', count('review')],
    ['resolved', 'Feloldott anomáliák', resolved.length],
    ['all', 'Mind az 54 mező', 54],
  ]

  const rows = FIELDS.filter((f) => {
    const st = statuses[f.id]
    if (filter === 'attention') return st === 'missing' || st === 'review'
    if (filter === 'missing') return st === 'missing'
    if (filter === 'review') return st === 'review'
    if (filter === 'resolved') return resolved.some((r) => r.fields.includes(f.id))
    return true
  })
  const groups = rows.reduce<Record<string, typeof rows>>((a, f) => ((a[f.id[0]] ??= []).push(f), a), {})

  const bulk = () => {
    update((p) => ({ approved: Array.from(new Set([...p.approved, ...calculated.map((f) => f.id)])) }))
    toast(`${calculated.length} mező jóváhagyva`)
  }

  return (
    <Page
      wide
      title="Ellenőrzés"
      lede="Először azt mutatjuk, ami figyelmet igényel. A többi számított értéket egy kattintással jóváhagyhatja, miután átnézte."
      actions={
        <Button variant="secondary" disabled={!calculated.length} onClick={bulk}>
          <CheckCheck className="size-4" /> {calculated.length} számított mező jóváhagyása
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-4">
        {(
          [
            ['missing', 'Hiányzó adat', CircleHelp, 'error'],
            ['review', 'Ellenőrizendő', AlertTriangle, 'review'],
            ['calculated', 'Számított', null, 'neutral'],
            ['approved', 'Jóváhagyva', ShieldCheck, 'env'],
          ] as const
        ).map(([st, label, Icon, tone]) => (
          <Card key={st} className="flex items-center gap-3 p-4">
            <span className={clsx('grid size-9 place-items-center rounded-lg', ICON_TONE[tone])}>
              {Icon ? <Icon className="size-[18px]" /> : <span className="text-sm font-semibold">Σ</span>}
            </span>
            <div className="flex flex-col">
              <span className="num text-xl font-semibold">{count(st)}</span>
              <span className="text-xs text-muted">{label}</span>
            </div>
          </Card>
        ))}
      </div>

      {open.length > 0 && filter !== 'resolved' && (
        <div className="grid gap-3 md:grid-cols-2">
          {open.map((r) => (
            <button key={r.id} onClick={() => setInspect(r.field)} className="flex items-start gap-3 rounded-xl border border-review-ink/20 bg-review p-4 text-left text-review-ink hover:border-review-ink/50">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-sm font-semibold">{r.title}</span>
                <span className="text-[13px] leading-relaxed">{r.detail}</span>
                <span className="text-xs">Érintett: {r.fields.join(', ')}</span>
              </span>
              <ChevronRight className="mt-0.5 size-4" />
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex gap-1 overflow-x-auto border-b border-line">
          {tabs.map(([id, label, n]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={clsx('-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm', filter === id ? 'border-primary font-medium text-ink' : 'border-transparent text-muted hover:text-ink')}
            >
              {label}
              <span className="num rounded-full bg-ink/[.06] px-1.5 text-xs">{n}</span>
            </button>
          ))}
        </div>

        {filter === 'resolved' && (
          <Card className="flex flex-wrap items-center gap-2 p-4 text-[13px]">
            <span className="text-muted">Felismert anomáliák a beadandóban:</span>
            {foundAnomalies(s).map((a) => (
              <code key={a} className="rounded bg-ink/[.06] px-1.5 py-0.5 font-mono text-xs">{a}</code>
            ))}
            <span className="text-muted">· feloldás után is megmaradnak</span>
          </Card>
        )}

        {rows.length === 0 ? (
          <Card className="flex flex-col items-center gap-2 p-10 text-center">
            <ShieldCheck className="size-8 text-env-ink" />
            <span className="font-medium">Nincs itt teendő</span>
            <span className="text-sm text-muted">Nézze meg a többi szűrőt, vagy lépjen tovább az eredményekhez.</span>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            {Object.entries(groups).map(([g, fs]) => (
              <div key={g}>
                <div className="border-b border-line bg-bg px-4 py-2 text-xs font-medium text-muted">{GROUP_LABEL[g]}</div>
                <ul className="divide-y divide-line">
                  {fs.map((f) => {
                    const st = statuses[f.id]
                    return (
                      <li key={f.id}>
                        <button
                          onClick={() => (st === 'missing' ? go('questions') : setInspect(f.id))}
                          className="grid w-full grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-left hover:bg-bg sm:grid-cols-[48px_minmax(0,1fr)_160px_130px_20px]"
                        >
                          <code className="font-mono text-xs text-muted">
                            {f.id}
                            {f.suly === 3 && <span className="ml-0.5 text-review-ink">•</span>}
                          </code>
                          <span className="truncate text-sm">{f.nev}</span>
                          <span className="num hidden text-right text-sm font-medium sm:block">
                            {fmt(fieldValue(s, f.id), f)} <span className="text-xs font-normal text-muted">{f.egyseg !== '–' ? f.egyseg : ''}</span>
                          </span>
                          <span className="flex justify-end"><StatusBadge status={st} /></span>
                          <ChevronRight className="hidden size-4 text-faint sm:block" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </Card>
        )}
        <p className="text-xs text-faint"><span className="text-review-ink">•</span> = energia- és kibocsátási mező (háromszoros súly a versenyen)</p>
      </div>

      <Footer>
        <Button variant="ghost" onClick={() => go('questions')}>Vissza</Button>
        <div className="flex items-center gap-3">
          {count('missing') > 0 && <Badge tone="error">{count('missing')} mező még hiányzik</Badge>}
          <Button onClick={() => go('results')}>Eredmények megtekintése</Button>
        </div>
      </Footer>
    </Page>
  )
}
