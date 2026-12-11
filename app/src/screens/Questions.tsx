import clsx from 'clsx'
import { Check, HelpCircle, LayoutList, SquareStack } from 'lucide-react'
import { useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Badge, Button, Card } from '../components/ui'
import { isUnknownQ, uiQuestions, useStore } from '../store'
import type { AppState, UiQuestion } from '../store'
import { OcrButton } from '../ai/OcrButton'
import { ocrGroup } from '../engine/ocr/store'

type UiQ = UiQuestion

const PETROL_PREFIX = 'szamlak.scanbenzin.'

function answerLabel(s: AppState, q: UiQ) {
  if (isUnknownQ(s, q.id)) return 'Nem tudom'
  const a = s.answers[q.id]
  if (a === undefined) return null
  if (typeof a === 'boolean') return a ? 'Igen' : 'Nem'
  if (typeof a === 'number') return a.toLocaleString('hu-HU')
  return a
}

function useAnswer() {
  const { update, toast } = useStore()
  return (q: UiQ, a: boolean | number | string | 'unknown') => {
    if (a === 'unknown') {
      update((p) => {
        const answers = { ...p.answers }
        delete answers[q.id]
        return { answers, unknown: Array.from(new Set([...p.unknown, q.id])) }
      })
      toast('Rögzítve: később pótolandó. Nem írunk be helyette 0-t vagy „nem”-et.')
      return
    }
    update((p) => ({ answers: { ...p.answers, [q.id]: a }, unknown: p.unknown.filter((x) => x !== q.id) }))
    toast(q.fields.length ? `Mentve · újraszámolva (${q.fields.join(', ')})` : 'Mentve')
  }
}

function NumberInput({ q, onDone, compact }: { q: UiQ; onDone?: () => void; compact?: boolean }) {
  const { s } = useStore()
  const answer = useAnswer()
  const cur = s.answers[q.id]
  const [v, setV] = useState(typeof cur === 'number' ? String(cur) : '')
  const n = Number(v.replace(/\s/g, '').replace(',', '.'))
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (v.trim() === '' || Number.isNaN(n)) return
        answer(q, n)
        onDone?.()
      }}
    >
      <input
        id={`num-${q.id}`}
        inputMode="decimal"
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder="pl. 1 250,5"
        className={clsx('num min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 outline-none focus:border-primary', compact ? 'h-8 w-32 text-sm' : 'h-12 text-[17px]')}
      />
      <Button size={compact ? 'sm' : 'md'} className={compact ? '' : 'h-12'} disabled={v.trim() === '' || Number.isNaN(n)}>
        Mentés
      </Button>
    </form>
  )
}

/** The petrol question of a scanned statement: offer what the approved pages held. */
function PetrolHint({ q, onDone }: { q: UiQ; onDone?: () => void }) {
  const answer = useAnswer()
  const petrol = ocrGroup(q.id.slice(PETROL_PREFIX.length))?.petrol ?? null
  if (petrol === null || petrol <= 0) return null
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm">A kiolvasott oldalakon összesen {petrol.toLocaleString('hu-HU')} l benzin volt (MI olvasta – ellenőrizze).</p>
      <Button
        variant="secondary"
        className="h-11"
        onClick={() => {
          answer(q, petrol)
          onDone?.()
        }}
      >
        Beírom
      </Button>
    </div>
  )
}

function Controls({ q, onDone }: { q: UiQ; onDone?: () => void }) {
  const { s } = useStore()
  const answer = useAnswer()
  const a = s.answers[q.id]
  const [text, setText] = useState(typeof a === 'string' ? a : '')
  return (
    <div className="flex flex-col gap-4">
      {q.image && <img src={q.image} alt="A szkennelt oldal" className="max-h-72 self-start rounded-lg border border-line" />}
      {q.kind === 'bool' && (
        <div className="grid grid-cols-2 gap-3">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              onClick={() => {
                answer(q, v)
                onDone?.()
              }}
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
      {q.kind === 'number' && <NumberInput key={q.id} q={q} onDone={onDone} />}
      {q.kind === 'number' && q.fuel && q.imageFile && (
        <OcrButton
          file={q.imageFile}
          onApprove={(n) => {
            answer(q, n)
            onDone?.()
          }}
        />
      )}
      {q.id.startsWith(PETROL_PREFIX) && <PetrolHint q={q} onDone={onDone} />}
      {q.kind === 'text' && (
        <div className="flex flex-col gap-3">
          <textarea
            id={`txt-${q.id}`}
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="rounded-xl border border-line bg-surface p-3 text-[15px] outline-none focus:border-primary"
          />
          <Button
            className="self-start"
            disabled={!text.trim()}
            onClick={() => {
              answer(q, text.trim())
              onDone?.()
            }}
          >
            Mentés
          </Button>
        </div>
      )}
    </div>
  )
}

export function Questions() {
  const { s, go } = useStore()
  const answer = useAnswer()
  const QUESTIONS = uiQuestions(s)
  const [compact, setCompact] = useState(false)
  const open = (x: UiQ) => !(x.id in s.answers) && !isUnknownQ(s, x.id)
  const firstOpen = QUESTIONS.findIndex(open)
  const [i, setI] = useState(firstOpen < 0 ? 0 : firstOpen)
  const q = QUESTIONS[Math.min(i, QUESTIONS.length - 1)]
  const required = QUESTIONS.filter((x) => !x.optional)
  const answered = required.filter((x) => x.id in s.answers).length

  const next = () => {
    // the list can grow after an answer (e.g. "yes" to corruption adds two number questions)
    window.setTimeout(() => {
      const after = uiQuestions(s).findIndex((x, j) => j > i && open(x))
      setI((cur) => (after >= 0 ? after : Math.min(cur + 1, QUESTIONS.length - 1)))
    }, 0)
  }
  if (!q)
    return (
      <Page title="Nincs nyitott kérdés" lede="A dokumentumokból minden kiderült.">
        <Footer>
          <span />
          <Button onClick={() => go('review')}>Tovább az ellenőrzéshez</Button>
        </Footer>
      </Page>
    )

  return (
    <Page
      wide
      title="Néhány dolog, ami a dokumentumokból nem derül ki"
      lede="Csak olyat kérdezünk, amit a feltöltött anyagokban nem találtunk. Ha valamit nem tud, jelölje meg, és később pótolhatja."
      actions={
        <div className="flex rounded-lg border border-line bg-surface p-0.5 text-[13px]">
          {(
            [
              [false, 'Egyenként', SquareStack],
              [true, 'Összes kérdés', LayoutList],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={String(v)}
              onClick={() => setCompact(v)}
              className={clsx('flex h-8 items-center gap-1.5 rounded-md px-3', compact === v ? 'bg-ink text-white' : 'text-muted hover:text-ink')}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      }
    >
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(answered / Math.max(required.length, 1)) * 100}%` }} />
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
                const done = x.id in s.answers
                const unk = isUnknownQ(s, x.id)
                return (
                  <li key={x.id}>
                    <button
                      onClick={() => setI(j)}
                      className={clsx('flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px]', x.id === q.id ? 'bg-bg font-medium' : 'hover:bg-bg/70')}
                    >
                      <span
                        className={clsx(
                          'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full',
                          !done && !unk && 'border border-line',
                          done && 'bg-primary text-white',
                          unk && 'bg-review text-review-ink',
                        )}
                      >
                        {done && <Check className="size-2.5" strokeWidth={3.5} />}
                        {unk && <span className="text-[9px] font-bold">?</span>}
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
                {QUESTIONS.indexOf(q) + 1}. kérdés / {QUESTIONS.length}
              </Badge>
              {q.optional && <Badge tone="neutral">Nem kötelező</Badge>}
              {q.fields.length > 0 && <Badge tone="neutral">{q.fields.join(' · ')}</Badge>}
            </div>
            <h2 className="text-[22px] font-semibold leading-snug tracking-tight text-balance">{q.title}</h2>
            <div className="flex gap-3 rounded-xl bg-env/60 p-4 text-sm leading-relaxed text-env-ink">
              <HelpCircle className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="font-medium">Miért kérdezzük? </span>
                {q.why}
              </span>
            </div>
            <Controls q={q} onDone={next} />
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
              {!q.optional && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    answer(q, 'unknown')
                    next()
                  }}
                >
                  Nem tudom
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={next}>
                Később válaszolok
              </Button>
              {answerLabel(s, q) !== null && (
                <span className="ml-auto text-[13px] text-muted">
                  Válasz: <span className="font-medium text-ink">{answerLabel(s, q)}</span>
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
                    {answerLabel(s, x) !== null && <span>· válasz: {answerLabel(s, x)}</span>}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {x.kind === 'bool' &&
                    [true, false].map((v) => (
                      <Button key={String(v)} size="sm" variant={a === v ? 'primary' : 'secondary'} onClick={() => answer(x, v)}>
                        {v ? 'Igen' : 'Nem'}
                      </Button>
                    ))}
                  {x.kind === 'number' && <NumberInput q={x} compact />}
                  {x.kind === 'text' && <span className="text-[13px] text-muted">{typeof a === 'string' ? 'Kitöltve' : 'Egyenként nézetben töltse ki'}</span>}
                  {!x.optional && (
                    <Button size="sm" variant={isUnknownQ(s, x.id) ? 'primary' : 'ghost'} onClick={() => answer(x, 'unknown')}>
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
