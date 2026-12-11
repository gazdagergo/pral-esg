import clsx from 'clsx'
import { Check, RotateCcw, Trophy } from 'lucide-react'
import type { ReactNode } from 'react'
import { useStore } from '../store'
import type { Step } from '../types'

export const STEPS: { id: Step; label: string }[] = [
  { id: 'company', label: 'Vállalkozás' },
  { id: 'docs', label: 'Dokumentumok' },
  { id: 'processing', label: 'Feldolgozás' },
  { id: 'questions', label: 'Hiánypótlás' },
  { id: 'review', label: 'Ellenőrzés' },
  { id: 'results', label: 'Eredmények' },
  { id: 'export', label: 'Export' },
]

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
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
  const cur = STEPS.findIndex((x) => x.id === s.step)
  return (
    <nav aria-label="Lépések" className="overflow-x-auto border-b border-line bg-surface">
      <ol className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-2 sm:px-6">
        {STEPS.map((st, i) => {
          const done = s.visited.includes(st.id) && i < cur
          const active = st.id === s.step
          const reachable = s.visited.includes(st.id)
          return (
            <li key={st.id} className="flex items-center gap-1">
              {i > 0 && <span className={clsx('h-px w-4 sm:w-6', i <= cur ? 'bg-primary/40' : 'bg-line')} />}
              <button
                disabled={!reachable}
                onClick={() => go(st.id)}
                aria-current={active ? 'step' : undefined}
                className={clsx(
                  'flex items-center gap-2 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] transition-colors',
                  active && 'bg-primary/[.08] font-semibold text-primary',
                  !active && reachable && 'text-ink hover:bg-ink/5',
                  !reachable && 'text-faint',
                )}
              >
                <span
                  className={clsx(
                    'grid size-5 place-items-center rounded-full text-[11px] font-semibold',
                    done ? 'bg-primary text-white' : active ? 'border-[1.5px] border-primary text-primary' : 'border border-line text-faint',
                  )}
                >
                  {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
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
  const { s, update, reset, toastMsg, go } = useStore()
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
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
            <button
              onClick={() => update((p) => ({ competition: !p.competition }))}
              className={clsx(
                'flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] font-medium transition-colors',
                s.competition ? 'bg-ink text-white' : 'text-muted hover:bg-ink/5 hover:text-ink',
              )}
              aria-pressed={s.competition}
            >
              <Trophy className="size-4" />
              <span className="hidden sm:inline">Verseny mód</span>
            </button>
            <button
              onClick={reset}
              className="flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] text-muted hover:bg-ink/5 hover:text-ink"
              title="Minden adat törlése és újrakezdés"
            >
              <RotateCcw className="size-4" />
              <span className="hidden sm:inline">Újrakezdés</span>
            </button>
          </div>
        </div>
        {!s.competition && s.step !== 'landing' && <Stepper />}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line px-4 py-4 text-center text-xs text-faint">
        Kattintható prototípus · minden adat és feldolgozás szimulált · mintacég: Kovászos Kenyér Kft. (fiktív)
      </footer>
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
    <div className={clsx('fade-in mx-auto flex flex-col gap-8 px-4 py-10 sm:px-6', wide ? 'max-w-6xl' : 'max-w-3xl')}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-2xl flex-col gap-2">
          <h1 className="text-[28px] font-semibold tracking-tight text-balance">{title}</h1>
          {lede && <p className="text-[15px] leading-relaxed text-muted">{lede}</p>}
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
