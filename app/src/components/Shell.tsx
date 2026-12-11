import clsx from 'clsx'
import { Check, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { activeReviews, canonicalStep, isUnknownQ, uiQuestions, useStore } from '../store'
import type { AppState } from '../store'
import type { Step } from '../types'
import { AiSettings } from '../ai/AiSettings'
import { JuryButton, JuryPanel, useJuryPanel } from './JuryPanel'

export const STEPS: { id: Step; label: string }[] = [
  { id: 'docs', label: 'Papírok' },
  { id: 'questions', label: 'Kérdések' },
  { id: 'review', label: 'Átnézés' },
  { id: 'results', label: 'Jelentés' },
]

/** A step gets its tick only when its work is really done, not when it was merely opened. */
function stepDone(s: AppState, id: Step): boolean {
  if (!s.processingDone) return false
  if (id === 'docs') return true
  if (id === 'questions') return uiQuestions(s).filter((q) => !q.optional).every((q) => q.id in s.answers || isUnknownQ(s, q.id))
  if (id === 'review') return activeReviews(s).every((r) => s.resolved.includes(r.id))
  return false
}

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 font-serif text-[19px] font-semibold">
      <span className="grid size-7 place-items-center rounded-lg bg-primary text-white">
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="9" cy="9" r="5.5" />
          <path d="M13 13l4 4" strokeLinecap="round" />
        </svg>
      </span>
      ESG Lens
    </button>
  )
}

function Stepper() {
  const { s, go } = useStore()
  const cur = canonicalStep(s.step)
  return (
    <nav aria-label="Lépések" className="overflow-x-auto border-b border-line bg-surface">
      <ol className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-2 sm:px-6">
        {STEPS.map((st, i) => {
          const done = stepDone(s, st.id)
          const active = st.id === cur
          const reachable = st.id === 'docs' || s.processingDone
          return (
            <li key={st.id} className="flex items-center gap-1">
              {i > 0 && <span className="h-px w-4 bg-line sm:w-8" />}
              <button
                disabled={!reachable}
                onClick={() => go(st.id)}
                aria-current={active ? 'step' : undefined}
                className={clsx(
                  'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[15px] whitespace-nowrap',
                  active && 'font-semibold text-ink underline decoration-2 decoration-primary underline-offset-[9px]',
                  !active && reachable && 'text-muted hover:text-ink',
                  !reachable && 'text-faint',
                )}
              >
                <span
                  className={clsx(
                    'grid size-6 place-items-center rounded-full font-mono text-[12px] font-semibold',
                    done ? 'bg-stamp text-white' : active ? 'border-[1.5px] border-primary text-primary' : 'border border-line',
                  )}
                >
                  {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                {st.label}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const { s, reset, toastMsg, go } = useStore()
  const [jury, setJury] = useJuryPanel()
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Logo onClick={() => go('landing')} />
          {s.companyName && (
            <div className="hidden min-w-0 items-center gap-2 text-sm text-muted md:flex">
              <span className="text-line">/</span>
              <span className="truncate font-medium text-ink">{s.companyName}</span>
              <span className="rounded-md bg-ink/[.06] px-1.5 py-0.5 text-xs">2025</span>
            </div>
          )}
          <div className="ml-auto flex items-center gap-1">
            <JuryButton open={jury} onClick={() => setJury(!jury)} />
            <AiSettings />
            {s.step !== 'landing' && <button
              onClick={() => window.confirm('Minden feltöltött adat és válasz törlődik. Biztosan újrakezdi?') && reset()}
              className="flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] text-muted hover:bg-ink/5 hover:text-ink"
              title="Minden adat törlése és újrakezdés"
            >
              <RotateCcw className="size-4" />
              <span className="hidden sm:inline">Újrakezdés</span>
            </button>}
          </div>
        </div>
        {s.step !== 'landing' && <Stepper />}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line px-4 py-4 text-center text-[13px] text-muted">
        MI-támogatott segédeszköz, nem szakértői tanácsadás · A fájlok a gépén maradnak; MI csak az Ön engedélyével olvas
      </footer>
      {jury && <JuryPanel onClose={() => setJury(false)} />}
      {toastMsg && (
        <div role="status" className="fade-in fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2.5 text-sm text-white shadow-lg">
          {toastMsg}
        </div>
      )}
    </div>
  )
}

export function Page({ title, lede, children, actions, wide }: { title: string; lede?: ReactNode; children: ReactNode; actions?: ReactNode; wide?: boolean }) {
  return (
    <div className={clsx('mx-auto flex flex-col gap-8 px-4 py-10 sm:px-6', wide ? 'max-w-6xl' : 'max-w-3xl')}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-2xl flex-col gap-2">
          <h1 className="font-serif text-[32px] leading-tight font-semibold text-balance">{title}</h1>
          {lede && <p className="text-[16px] leading-relaxed text-muted">{lede}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  )
}

export function Footer({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">{children}</div>
}
