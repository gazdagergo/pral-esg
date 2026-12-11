import clsx from 'clsx'
import { HelpCircle } from 'lucide-react'
import { useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Button } from '../components/ui'
import { isUnknownQ, uiQuestions, useStore } from '../store'
import type { UiQuestion } from '../store'
import { OcrButton } from '../ai/OcrButton'
import { ocrGroup } from '../engine/ocr/store'

type UiQ = UiQuestion

const PETROL_PREFIX = 'szamlak.scanbenzin.'

/** The petrol question of a scanned statement: offer what the approved pages held. */
function PetrolHint({ q }: { q: UiQ }) {
  const answer = useAnswer()
  const petrol = ocrGroup(q.id.slice(PETROL_PREFIX.length))?.petrol ?? null
  if (petrol === null || petrol <= 0) return null
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm">A kiolvasott oldalakon összesen {petrol.toLocaleString('hu-HU')} l benzin volt (MI olvasta – ellenőrizze).</p>
      <Button variant="secondary" className="h-11" onClick={() => answer(q, petrol)}>
        Beírom
      </Button>
    </div>
  )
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
      toast('Rögzítve: ezt később pótolja. Nem írunk be helyette semmit.')
      return
    }
    update((p) => ({ answers: { ...p.answers, [q.id]: a }, unknown: p.unknown.filter((x) => x !== q.id) }))
    toast('Mentve. A jelentést frissítettük.')
  }
}

const choice = (on: boolean) =>
  clsx(
    'h-12 min-w-28 rounded-md border px-5 text-[16px] font-medium transition-colors',
    on ? 'border-primary bg-primary text-white' : 'border-line bg-surface hover:border-ink',
  )

function NumberAnswer({ q }: { q: UiQ }) {
  const { s } = useStore()
  const answer = useAnswer()
  const cur = s.answers[q.id]
  const [v, setV] = useState(typeof cur === 'number' ? String(cur) : '')
  const n = Number(v.replace(/\s/g, '').replace(',', '.'))
  const bad = v.trim() === '' || Number.isNaN(n)
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!bad) answer(q, n)
      }}
    >
      <input
        id={`num-${q.id}`}
        inputMode="decimal"
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder="pl. 1 250,5"
        aria-label={q.title}
        className="num h-12 w-56 rounded-md border border-line bg-surface px-3 text-[17px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
      <Button className="h-12" disabled={bad}>Mentés</Button>
    </form>
  )
}

function TextAnswer({ q }: { q: UiQ }) {
  const { s } = useStore()
  const answer = useAnswer()
  const a = s.answers[q.id]
  const [text, setText] = useState(typeof a === 'string' ? a : '')
  return (
    <div className="flex flex-col gap-2">
      <textarea
        id={`txt-${q.id}`}
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label={q.title}
        className="rounded-md border border-line bg-surface p-3 text-[16px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
      <Button className="self-start" disabled={!text.trim()} onClick={() => answer(q, text.trim())}>
        Mentés
      </Button>
    </div>
  )
}

function QuestionSheet({ q, n }: { q: UiQ; n: number }) {
  const { s } = useStore()
  const answer = useAnswer()
  const a = s.answers[q.id]
  const unknown = isUnknownQ(s, q.id)
  const answered = q.id in s.answers || unknown
  return (
    <li className={clsx('flex flex-col gap-4 rounded-md border bg-surface p-5 sm:p-6', answered ? 'border-line' : 'border-ink/40')}>
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[13px] text-muted">{n}.</span>
        <h2 className="text-[19px] leading-snug font-semibold text-balance">
          {q.title}
          {q.optional && <span className="ml-2 text-[14px] font-normal text-muted">(nem kötelező)</span>}
        </h2>
      </div>
      <div className="flex gap-2.5 rounded-xl bg-bg p-3 text-[14px] leading-relaxed text-muted">
        <HelpCircle className="mt-0.5 size-4 shrink-0" />
        <span>
          <span className="font-medium text-ink">Miért kérdezzük? </span>
          {q.why}
        </span>
      </div>
      {q.image && <img src={q.image} alt="A beszkennelt oldal" className="max-h-80 self-start rounded-md border border-line" />}
      <div className="flex flex-wrap items-center gap-2">
        {q.kind === 'bool' &&
          [true, false].map((v) => (
            <button key={String(v)} onClick={() => answer(q, v)} aria-pressed={a === v} className={choice(a === v)}>
              {v ? 'Igen' : 'Nem'}
            </button>
          ))}
        {q.kind === 'number' && <NumberAnswer key={q.id} q={q} />}
        {!q.optional && (
          <button onClick={() => answer(q, 'unknown')} aria-pressed={unknown} className={clsx(choice(unknown), unknown && 'border-review-ink bg-review text-review-ink')}>
            Nem tudom
          </button>
        )}
      </div>
      {q.kind === 'number' && q.fuel && q.imageFile && <OcrButton file={q.imageFile} onApprove={(v) => answer(q, v)} />}
      {q.id.startsWith(PETROL_PREFIX) && <PetrolHint q={q} />}
      {q.kind === 'text' && <TextAnswer key={q.id} q={q} />}
      {unknown && <p className="text-[14px] text-review-ink">Üresen marad a jelentésben, nem írunk be helyette semmit. Később is pótolhatja.</p>}
    </li>
  )
}

/** Step 2: everything the documents do not say, on one page. */
export function Questions() {
  const { s, go } = useStore()
  const all = uiQuestions(s)
  const required = all.filter((x) => !x.optional)
  const answered = required.filter((x) => x.id in s.answers || isUnknownQ(s, x.id)).length

  if (!all.length)
    return (
      <Page title="Nincs kérdésünk" lede="A papírokból minden kiderült.">
        <Footer>
          <Button variant="ghost" onClick={() => go('docs')}>Vissza</Button>
          <Button onClick={() => go('review')}>Tovább az átnézéshez</Button>
        </Footer>
      </Page>
    )

  return (
    <Page
      title="Néhány dolog, ami a papírokból nem derül ki"
      lede="Csak olyat kérdezünk, amit a feltöltött anyagokban nem találtunk. Ha valamit nem tud, válassza a „Nem tudom” gombot: azt később pótolhatja."
    >
      <div className="flex items-center gap-3">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
          <div className="h-full bg-primary transition-all" style={{ width: `${(answered / Math.max(required.length, 1)) * 100}%` }} />
        </div>
        <span className="num text-[14px] text-muted">
          {answered} / {required.length} megválaszolva
        </span>
      </div>

      <ol className="flex flex-col gap-4">
        {all.map((q, i) => (
          <QuestionSheet key={q.id} q={q} n={i + 1} />
        ))}
      </ol>

      <Footer>
        <Button variant="ghost" onClick={() => go('docs')}>Vissza</Button>
        <div className="flex items-center gap-3">
          {answered < required.length && <span className="text-[14px] text-muted">{required.length - answered} kérdés még nyitva; később is pótolható.</span>}
          <Button size="lg" onClick={() => go('review')}>Tovább az átnézéshez</Button>
        </div>
      </Footer>
    </Page>
  )
}
