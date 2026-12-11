import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { FieldDef, FieldStatus } from '../types'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...p}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45',
        size === 'sm' && 'h-8 px-3 text-[13px]',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'lg' && 'h-12 px-6 text-[15px]',
        variant === 'primary' && 'bg-primary text-white hover:bg-primary-hover',
        variant === 'secondary' && 'border border-line bg-surface text-ink hover:border-faint',
        variant === 'ghost' && 'text-muted hover:bg-ink/5 hover:text-ink',
        variant === 'danger' && 'border border-error-ink/30 bg-error text-error-ink hover:border-error-ink/60',
        className,
      )}
    />
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={clsx('rounded-xl border border-line bg-surface', className)}>{children}</div>
}

export type Tone = 'env' | 'soc' | 'gov' | 'review' | 'error' | 'neutral' | 'primary'

const tones: Record<Tone, string> = {
  env: 'bg-env text-env-ink',
  soc: 'bg-soc text-soc-ink',
  gov: 'bg-gov text-gov-ink',
  review: 'bg-review text-review-ink',
  error: 'bg-error text-error-ink',
  neutral: 'bg-ink/[.06] text-muted',
  primary: 'bg-primary text-white',
}

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium', tones[tone], className)}>
      {children}
    </span>
  )
}

export const STATUS_LABEL: Record<FieldStatus, string> = {
  missing: 'Hiányzó adat',
  review: 'Ellenőrizendő',
  approved: 'Jóváhagyva',
  calculated: 'Számított',
}

export function StatusBadge({ status }: { status: FieldStatus }) {
  const tone: Tone = status === 'missing' ? 'error' : status === 'review' ? 'review' : status === 'approved' ? 'env' : 'neutral'
  return (
    <Badge tone={tone}>
      <span
        className={clsx(
          'size-1.5 rounded-full',
          status === 'missing' && 'bg-error-ink',
          status === 'review' && 'bg-review-ink',
          status === 'approved' && 'bg-env-ink',
          status === 'calculated' && 'bg-faint',
        )}
      />
      {STATUS_LABEL[status]}
    </Badge>
  )
}

export function pillarOf(id: string): 'E' | 'S' | 'G' {
  const c = id[0]
  if ('EGTVH'.includes(c)) return 'E'
  if ('MSJ'.includes(c)) return 'S'
  return 'G'
}

export const PILLAR_TONE: Record<'E' | 'S' | 'G', Tone> = { E: 'env', S: 'soc', G: 'gov' }

export const GROUP_LABEL: Record<string, string> = {
  E: 'Energia',
  G: 'Kibocsátás',
  T: 'Telephely',
  V: 'Víz',
  H: 'Hulladék',
  M: 'Munkavállalók',
  S: 'Munkabiztonság',
  J: 'Bér és képzés',
  C: 'Korrupció',
  P: 'Szabályzatok',
}

const hu = (n: number, d: number) =>
  n.toLocaleString('hu-HU', { minimumFractionDigits: d, maximumFractionDigits: d })

export function fmt(v: number | boolean | null, f: FieldDef): string {
  if (v === null) return '—'
  if (typeof v === 'boolean') return v ? 'Igen' : 'Nem'
  return hu(v, f.tizedes ?? 0)
}

export function fmtNum(n: number, d = 1) {
  return hu(n, d)
}

export function Spinner({ className }: { className?: string }) {
  return <span className={clsx('inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent', className)} />
}
