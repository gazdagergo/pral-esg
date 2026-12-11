import clsx from 'clsx'
import { Check, Forward, HelpCircle, LayoutList, MapPin, SquareStack, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Badge, Button, Card } from '../components/ui'
import { QUESTIONS } from '../mocks/questions'
import { isUnknown, useStore } from '../store'
import type { Answer, Question, Role } from '../types'

const ROLE: Record<Role, string> = { ceo: 'Cégvezető', admin: 'Adminisztrátor' }

function answerLabel(q: Question, a: Answer | undefined) {
  if (a === undefined) return null
  if (isUnknown(a)) return 'Nem tudom'
  if (typeof a === 'boolean') return a ? 'Igen' : 'Nem'
  if (q.choices) return q.choices.find((c) => c.value === a)?.label ?? String(a)
  return String(a)
}

function useAnswer() {
  const { update, toast } = useStore()
  return (q: Question, a: Answer) => {
    update((p) => ({ answers: { ...p.answers, [q.id]: a } }))
    if (isUnknown(a)) toast('Rögzítve: később pótolandó. Nem írunk be helyette 0-t vagy „nem”-et.')
    else if (q.fields.length) toast(`Mentve · ${q.fields.length} mező újraszámolva`)
    else toast('Mentve')
  }
}

function Controls({ q, onDone }: { q: Question; onDone?: () => void }) {
  const { s, update } = useStore()
  const answer = useAnswer()
  const a = s.answers[q.id]
  const [text, setText] = useState(typeof a === 'string' && !q.choices ? a : '')
  const set = (v: Answer) => {
    answer(q, v)
    onDone?.()
  }
  return (
    <div className="flex flex-col gap-4">
      {q.kind === 'bool' && (
        <div className="grid grid-cols-2 gap-3">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              onClick={() => (q.id === 'q-c' && v ? answer(q, v) : set(v))}
              className={clsx(
                'h-14 rounded-xl border text-[15px] font-medium transition-colors',
                a === v ? 'border-primary bg-primary/[.06] text-primary' : 'border-line bg-surface hover:border-faint',
              )}
            >
              {v ? 'Igen' : 'Nem'}
            </button>
          ))}
        </div>
      )}
      {q.id === 'q-c' && a === true && (
        <div className="grid gap-3 rounded-xl bg-bg p-4 sm:grid-cols-2">
          {[
            ['C01', 'Elítélések száma', 'db'],
            ['C02', 'Bírságok összege', 'Ft'],
          ].map(([id, label, unit]) => (
            <label key={id} className="flex flex-col gap-1.5 text-sm">
              {label}
              <span className="flex items-center rounded-lg border border-line bg-surface focus-within:border-primary">
                <input
                  id={`in-${id}`}
                  type="number"
                  min={0}
                  className="num h-10 min-w-0 flex-1 bg-transparent px-3 outline-none"
                  value={typeof s.overrides[id] === 'number' ? (s.overrides[id] as number) : ''}
                  onChange={(e) => update((p) => ({ overrides: { ...p.overrides, [id]: Number(e.target.value) } }))}
                />
                <span className="px-3 text-muted">{unit}</span>
              </span>
            </label>
          ))}
        </div>
      )}
      {q.kind === 'choice' &&
        q.choices?.map((c) => (
          <button
            key={c.value}
            onClick={() => set(c.value)}
            className={clsx(
              'flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors',
              a === c.value ? 'border-primary bg-primary/[.06]' : 'border-line bg-surface hover:border-faint',
            )}
          >
            <span className="text-[15px] font-medium">{c.label}</span>
            {c.hint && <span className="num text-[13px] text-muted">{c.hint}</span>}
          </button>
        ))}
      {q.kind === 'text' && (
        <div className="flex flex-col gap-3">
          <textarea
            id={`txt-${q.id}`}
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="pl. 2026-ban az egyik gázkemencét elektromosra cseréljük, és 30 kWp napelemet telepítünk."
            className="rounded-xl border border-line bg-surface p-3 text-[15px] outline-none focus:border-primary"
          />
          <Button className="self-start" disabled={!text.trim()} onClick={() => set(text.trim())}>
            Mentés
          </Button>
        </div>
      )}
    </div>
  )
}

export function Questions() {
  const { s, update, go, toast } = useStore()
  const answer = useAnswer()
  const [compact, setCompact] = useState(s.competition)
  const firstOpen = QUESTIONS.findIndex((q) => s.answers[q.id] === undefined)
  const [i, setI] = useState(firstOpen < 0 ? 0 : firstOpen)
  const q = QUESTIONS[i]
  const required = QUESTIONS.filter((x) => !x.optional)
  const answered = required.filter((x) => s.answers[x.id] !== undefined && !isUnknown(s.answers[x.id])).length
  const assignee = (x: Question): Role => s.assignees[x.id] ?? x.assignee

  const next = () => {
    const after = QUESTIONS.findIndex((x, j) => j > i && s.answers[x.id] === undefined)
    setI(after >= 0 ? after : Math.min(i + 1, QUESTIONS.length - 1))
  }
  const forward = (x: Question) => {
    const to: Role = assignee(x) === 'ceo' ? 'admin' : 'ceo'
    update((p) => ({ assignees: { ...p.assignees, [x.id]: to } }))
    toast(`Továbbítva: ${ROLE[to]} · a kérdés linkje a vágólapra került (szimulált)`)
  }

  return (
    <Page
      wide
      title="Néhány dolog, ami a dokumentumokból nem derül ki"
      lede="Csak olyat kérdezünk, amit a feltöltött anyagokban nem találtunk. Ha valamit nem tud, jelölje meg, és később pótolhatja."
      actions={
        <div className="flex rounded-lg border border-line bg-surface p-0.5 text-[13px]">
          {[
            [false, 'Egyenként', SquareStack],
            [true, 'Összes kérdés', LayoutList],
          ].map(([v, label, Icon]) => {
            const I = Icon as typeof SquareStack
            return (
              <button
                key={String(v)}
                onClick={() => setCompact(v as boolean)}
                className={clsx('flex h-8 items-center gap-1.5 rounded-md px-3', compact === v ? 'bg-ink text-white' : 'text-muted hover:text-ink')}
              >
                <I className="size-4" />
                {label as string}
              </button>
            )
          })}
        </div>
      }
    >
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(answered / required.length) * 100}%` }} />
        </div>
        <span className="num text-[13px] text-muted">
          {answered} / {required.length} megválaszolva
        </span>
      </div>

      {!compact ? (
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <Card className="h-fit p-1.5">
            <ol className="flex flex-col">
              {QUESTIONS.map((x, j) => {
                const a = s.answers[x.id]
                return (
                  <li key={x.id}>
                    <button
                      onClick={() => setI(j)}
                      className={clsx('flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px]', j === i ? 'bg-bg font-medium' : 'hover:bg-bg/70')}
                    >
                      <span
                        className={clsx(
                          'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full',
                          a === undefined && 'border border-line',
                          a !== undefined && !isUnknown(a) && 'bg-primary text-white',
                          isUnknown(a) && 'bg-review text-review-ink',
                        )}
                      >
                        {a !== undefined && !isUnknown(a) && <Check className="size-2.5" strokeWidth={3.5} />}
                        {isUnknown(a) && <span className="text-[9px] font-bold">?</span>}
                      </span>
                      <span className="line-clamp-2">{x.title}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </Card>

          <Card key={q.id} className="slide-in flex flex-col gap-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">
                {i + 1}. kérdés / {QUESTIONS.length}
              </Badge>
              {q.optional && <Badge tone="neutral">Nem kötelező</Badge>}
              <span className="ml-auto flex items-center gap-1.5 text-[13px] text-muted">
                <UserRound className="size-3.5" /> {ROLE[assignee(q)]}
                <button onClick={() => forward(q)} className="ml-1 flex items-center gap-1 rounded-md px-2 py-1 text-primary hover:bg-primary/[.06]">
                  <Forward className="size-3.5" /> Továbbítás
                </button>
              </span>
            </div>
            <h2 className="text-[22px] font-semibold leading-snug tracking-tight text-balance">{q.title}</h2>
            <div className="flex gap-3 rounded-xl bg-env/60 p-4 text-sm leading-relaxed text-env-ink">
              <HelpCircle className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="font-medium">Miért kérdezzük? </span>
                {q.why}
              </span>
            </div>
            {q.hint && (
              <p className="flex items-center gap-2 text-sm text-muted">
                <MapPin className="size-4" /> {q.hint}
                <a className="text-primary underline-offset-2 hover:underline" href="https://natura2000.eea.europa.eu/" target="_blank" rel="noreferrer">
                  Megnézem a térképen
                </a>
              </p>
            )}
            <Controls q={q} onDone={next} />
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
              {!q.optional && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    answer(q, { unknown: true })
                    next()
                  }}
                >
                  Nem tudom
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={next}>
                Később válaszolok
              </Button>
              {s.answers[q.id] !== undefined && (
                <span className="ml-auto text-[13px] text-muted">
                  Válasz: <span className="font-medium text-ink">{answerLabel(q, s.answers[q.id])}</span>
                </span>
              )}
            </div>
          </Card>
        </div>
      ) : (
        <Card className="divide-y divide-line">
          {QUESTIONS.map((x) => {
            const a = s.answers[x.id]
            return (
              <div key={x.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-sm font-medium">{x.title}</span>
                  <span className="flex flex-wrap gap-1.5 text-xs text-muted">
                    {x.fields.map((f) => (
                      <code key={f} className="font-mono">{f}</code>
                    ))}
                    <span>· {ROLE[assignee(x)]}</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {x.kind === 'bool' &&
                    [true, false].map((v) => (
                      <Button key={String(v)} size="sm" variant={a === v ? 'primary' : 'secondary'} onClick={() => answer(x, v)}>
                        {v ? 'Igen' : 'Nem'}
                      </Button>
                    ))}
                  {x.kind === 'choice' &&
                    x.choices?.map((c) => (
                      <Button key={c.value} size="sm" variant={a === c.value ? 'primary' : 'secondary'} onClick={() => answer(x, c.value)}>
                        {c.value === 'meter' ? 'Mérőállásból' : 'Feltöltöm'}
                      </Button>
                    ))}
                  {x.kind === 'text' && <span className="text-[13px] text-muted">{typeof a === 'string' ? 'Kitöltve' : 'Egyenként nézetben töltse ki'}</span>}
                  {!x.optional && (
                    <Button size="sm" variant={isUnknown(a) ? 'primary' : 'ghost'} onClick={() => answer(x, { unknown: true })}>
                      Nem tudom
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </Card>
      )}

      <Footer>
        <Button variant="ghost" onClick={() => go('processing')}>Vissza</Button>
        <div className="flex items-center gap-3">
          {answered < required.length && <span className="text-[13px] text-muted">A hiányzó válaszok később is pótolhatók.</span>}
          <Button onClick={() => go('review')}>Tovább az ellenőrzéshez</Button>
        </div>
      </Footer>
    </Page>
  )
}
