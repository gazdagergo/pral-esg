import clsx from 'clsx'
import { Check, CheckCheck, ChevronRight, FileSearch } from 'lucide-react'
import { useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Button, Card, GROUP_LABEL, StatusBadge } from '../components/ui'
import { FIELDS } from '../mocks/fields'
import { fmtDisplay, unitLabel } from '../report/format'
import { sourceSummary } from '../report/sources'
import { activeReviews, FIELD_BY_ID, fieldStatus, fieldValue, foundAnomalies, useStore } from '../store'
import type { FieldStatus } from '../types'

/** Where the value comes from, always visible next to it (not only on hover). */
function SourceLabel({ id }: { id: string }) {
  const src = sourceSummary(id)
  return <span className={clsx('truncate text-[13px]', src.kind === 'none' ? 'text-muted' : 'text-blue')}>Forrás: {src.label}</span>
}

type Filter = 'attention' | 'all' | 'resolved'

/** Step 3: what needs a look comes first, then every value with its source. */
export function Review() {
  const { s, update, go, toast, setInspect } = useStore()
  const [filter, setFilter] = useState<Filter>('attention')
  const statuses = Object.fromEntries(FIELDS.map((f) => [f.id, fieldStatus(s, f.id)])) as Record<string, FieldStatus>
  const reviews = activeReviews(s)
  const open = reviews.filter((r) => !s.resolved.includes(r.id))
  const resolved = reviews.filter((r) => s.resolved.includes(r.id))
  const missing = FIELDS.filter((f) => statuses[f.id] === 'missing')
  const calculated = FIELDS.filter((f) => statuses[f.id] === 'calculated')
  const attention = FIELDS.filter((f) => statuses[f.id] === 'missing' || statuses[f.id] === 'review')

  const accept = (id: string, fields: string[]) => {
    update((p) => ({ resolved: Array.from(new Set([...p.resolved, id])), approved: Array.from(new Set([...p.approved, ...fields])) }))
    toast('Rendben. A figyelmeztetés kódja a beadandóban megmarad.')
  }
  const bulk = () => {
    update((p) => ({ approved: Array.from(new Set([...p.approved, ...calculated.map((f) => f.id)])) }))
    toast(`${calculated.length} érték jóváhagyva`)
  }

  const tabs: [Filter, string, number][] = [
    ['attention', 'Figyelmet igényel', attention.length],
    ['all', 'Mind az 54 érték', 54],
    ['resolved', 'Rendben lévő figyelmeztetések', resolved.length],
  ]
  const rows = FIELDS.filter((f) =>
    filter === 'attention' ? attention.includes(f) : filter === 'resolved' ? resolved.some((r) => r.fields.includes(f.id)) : true,
  )
  const groups = rows.reduce<Record<string, typeof rows>>((a, f) => ((a[f.id[0]] ??= []).push(f), a), {})

  return (
    <Page
      wide
      title="Nézze át, amit találtunk"
      lede="Elöl az, amire érdemes ránéznie. Minden érték mellett ott a forrása; egy kattintással megnézheti a dokumentumot és a képletet, és javíthat is."
    >
      {/* what needs a look */}
      <section className="flex flex-col gap-3">
        <h2 className="font-serif text-[22px] font-semibold">
          {open.length ? `Ezeket nézze meg (${open.length})` : 'Minden figyelmeztetést átnézett'}
        </h2>
        {open.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {open.map((r) => (
              <li key={r.id} data-review-card className="flex flex-col gap-3 rounded-md border border-line border-l-[3px] border-l-error-ink bg-surface p-4 sm:flex-row sm:items-start">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-[16px] font-semibold">{r.title}</span>
                  <span className="text-[14px] leading-relaxed text-muted">{r.detail}</span>
                  <span className="text-[13px] text-muted">Érinti: {r.fields.map((x) => FIELD_BY_ID[x]?.nev ?? x).join(', ')}</span>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => setInspect(r.field)}>
                    <FileSearch className="size-4" /> Megnézem a forrást
                  </Button>
                  <Button onClick={() => accept(r.id, r.fields)}>
                    <Check className="size-4" /> Rendben, így jó
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-muted">Nincs nyitott figyelmeztetés. A felismert buktatók kódjai a beadandó fájlban megmaradnak.</p>
        )}
        {missing.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-error-ink bg-error p-4 text-[15px] text-error-ink">
            <span className="flex-1">{missing.length} értékhez nincs adat: {missing.map((f) => f.nev).join(', ')}.</span>
            <Button variant="secondary" onClick={() => go('questions')}>Kérdések pótlása</Button>
          </div>
        )}
      </section>

      {/* every value */}
      <section className="flex flex-col gap-3">
        <div className="flex gap-1 overflow-x-auto border-b border-line">
          {tabs.map(([id, label, n]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
              className={clsx('-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-[15px] whitespace-nowrap', filter === id ? 'border-primary font-medium text-ink' : 'border-transparent text-muted hover:text-ink')}
            >
              {label}
              <span className="num text-[13px] text-muted">{n}</span>
            </button>
          ))}
        </div>

        {filter === 'resolved' && foundAnomalies(s).length > 0 && (
          <p className="text-[14px] text-muted">
            Felismert buktatók a beadandó fájlban:{' '}
            {foundAnomalies(s).map((a) => (
              <code key={a} className="mr-1 rounded bg-ink/[.06] px-1.5 py-0.5 font-mono text-[12px]">{a}</code>
            ))}
          </p>
        )}

        {rows.length === 0 ? (
          <Card className="p-8 text-center text-[15px] text-muted">Itt nincs teendő. Nézze meg a többi fület, vagy lépjen tovább a jelentéshez.</Card>
        ) : (
          <Card className="overflow-hidden">
            {Object.entries(groups).map(([g, fs]) => (
              <div key={g}>
                <div className="border-b border-line bg-bg px-4 py-2 text-[13px] font-semibold tracking-wide text-muted uppercase">{GROUP_LABEL[g]}</div>
                <ul className="divide-y divide-line">
                  {fs.map((f) => {
                    const st = statuses[f.id]
                    return (
                      <li key={f.id}>
                        <button
                          onClick={() => (st === 'missing' ? go('questions') : setInspect(f.id))}
                          className={clsx(
                            'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-bg sm:grid-cols-[minmax(0,1fr)_150px_130px_20px]',
                            st === 'review' && 'border-l-[3px] border-l-error-ink pl-[13px]',
                          )}
                        >
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate text-[15px]">{f.nev}</span>
                            <SourceLabel id={f.id} />
                          </span>
                          <span className="num hidden text-right text-[15px] font-medium sm:block">
                            {fmtDisplay(fieldValue(s, f.id), f)} <span className="text-[13px] font-normal text-muted">{unitLabel(f)}</span>
                          </span>
                          <span className="flex justify-end">
                            {st === 'approved' ? <span className="stamp">rendben</span> : <StatusBadge status={st} />}
                          </span>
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
      </section>

      {/* bulk approval comes last, and only once nothing is open */}
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface p-4">
        <span className="flex-1 text-[15px]">
          {open.length
            ? `Előbb nézze át a fenti ${open.length} figyelmeztetést; utána a többi értéket egyszerre is jóváhagyhatja.`
            : `${calculated.length} értéket még nem hagyott jóvá. Ha átnézte őket, egyszerre is megteheti.`}
        </span>
        <Button variant="secondary" disabled={open.length > 0 || !calculated.length} onClick={bulk}>
          <CheckCheck className="size-4" /> A többit átnéztem, mind rendben
        </Button>
      </div>

      <Footer>
        <Button variant="ghost" onClick={() => go('questions')}>Vissza</Button>
        <Button size="lg" onClick={() => go('results')}>Tovább a jelentéshez</Button>
      </Footer>
    </Page>
  )
}
