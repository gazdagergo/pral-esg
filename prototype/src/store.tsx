import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Answer, Doc, EditEntry, FieldDef, FieldStatus, ReviewItem, Role, Step } from './types'
import { FIELDS } from './mocks/fields'
import { QUESTIONS, REVIEW_ITEMS } from './mocks/questions'
import { sampleDocuments } from './mocks/documents'

export interface AppState {
  step: Step
  visited: Step[]
  competition: boolean
  companyName: string
  periodConfirmed: boolean
  competitionId: string
  docs: Doc[]
  processingDone: boolean
  answers: Record<string, Answer>
  assignees: Record<string, Role>
  approved: string[]
  resolved: string[]
  overrides: Record<string, number | boolean>
  history: Record<string, EditEntry[]>
}

const initial: AppState = {
  step: 'landing',
  visited: ['landing'],
  competition: false,
  companyName: '',
  periodConfirmed: true,
  competitionId: '01',
  docs: [],
  processingDone: false,
  answers: {},
  assignees: {},
  approved: [],
  resolved: [],
  overrides: {},
  history: {},
}

const KEY = 'esg-lens-proto-v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initial, ...JSON.parse(raw) }
  } catch {
    /* storage unavailable */
  }
  return initial
}

interface Ctx {
  s: AppState
  update: (fn: (s: AppState) => Partial<AppState>) => void
  go: (step: Step) => void
  reset: () => void
  toast: (msg: string) => void
  toastMsg: string | null
  inspect: string | null
  setInspect: (id: string | null) => void
}

const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<AppState>(load)
  const [toastMsg, setToast] = useState<string | null>(null)
  const [inspect, setInspect] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s))
    } catch {
      /* ignore */
    }
  }, [s])

  const update = useCallback((fn: (s: AppState) => Partial<AppState>) => setS((p) => ({ ...p, ...fn(p) })), [])
  const go = useCallback(
    (step: Step) => {
      setS((p) => ({ ...p, step, visited: p.visited.includes(step) ? p.visited : [...p.visited, step] }))
      window.scrollTo({ top: 0 })
    },
    [],
  )
  const reset = useCallback(() => {
    setS(initial)
    setInspect(null)
  }, [])
  const toast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3200)
  }, [])

  // Hook for the pitch tour (public/tour): lets each tour step put the app into a known state.
  useEffect(() => {
    const api = {
      reset: () => {
        setS(initial)
        setInspect(null)
      },
      apply: (p: Partial<AppState>) => setS((prev) => ({ ...prev, ...p })),
      sample: () => setS((prev) => ({ ...prev, companyName: 'Kovászos Kenyér Kft.', docs: sampleDocuments(), processingDone: false })),
      processed: () =>
        setS((prev) => ({
          ...prev,
          processingDone: true,
          docs: prev.docs.map((d) => (d.status === 'excluded' || d.status === 'unsupported' ? d : { ...d, status: 'done', failsOnce: false })),
        })),
      inspect: (id: string | null) => setInspect(id),
    }
    ;(window as unknown as { __ESG_LENS__: typeof api }).__ESG_LENS__ = api
  }, [])

  const value = useMemo(
    () => ({ s, update, go, reset, toast, toastMsg, inspect, setInspect }),
    [s, update, go, reset, toast, toastMsg, inspect],
  )
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('StoreProvider missing')
  return c
}

/* ---------- derived data ---------- */

export const FIELD_BY_ID: Record<string, FieldDef> = Object.fromEntries(FIELDS.map((f) => [f.id, f]))

export const isUnknown = (a: Answer | undefined): a is { unknown: true } =>
  typeof a === 'object' && a !== null && 'unknown' in a

export function activeReviews(s: AppState): ReviewItem[] {
  return REVIEW_ITEMS.filter((r) => !r.when || s.answers[r.when.q] === r.when.value)
}

export function openQuestionFor(s: AppState, fieldId: string) {
  return QUESTIONS.find((q) => q.fields.includes(fieldId) && (s.answers[q.id] === undefined || isUnknown(s.answers[q.id])))
}

export function fieldValue(s: AppState, id: string): number | boolean | null {
  if (!s.processingDone) return null
  if (openQuestionFor(s, id)) return null
  if (id in s.overrides) return s.overrides[id]
  const a = (q: string) => s.answers[q]
  const bool = (q: string) => a(q) === true
  switch (id) {
    case 'P01': return bool('q-p01')
    case 'P02': return bool('q-p02')
    case 'P03': return bool('q-p03')
    case 'P04': return bool('q-p04')
    case 'P05': return bool('q-p05')
    case 'P06': return bool('q-p06')
    case 'T03': return bool('q-t03')
    case 'C01':
    case 'C02':
      return bool('q-c') ? null : 0
  }
  return FIELD_BY_ID[id].ertek
}

export function fieldStatus(s: AppState, id: string): FieldStatus {
  if (fieldValue(s, id) === null) return 'missing'
  if (activeReviews(s).some((r) => r.fields.includes(id) && !s.resolved.includes(r.id))) return 'review'
  if (s.approved.includes(id)) return 'approved'
  return 'calculated'
}

export function foundAnomalies(s: AppState): string[] {
  if (!s.processingDone) return []
  return Array.from(new Set(activeReviews(s).map((r) => r.anomaly).filter((x): x is string => !!x)))
}

export function buildExport(s: AppState) {
  const ertekek: Record<string, number | boolean> = {}
  for (const f of FIELDS) {
    const v = fieldValue(s, f.id)
    if (v !== null) ertekek[f.id] = v
  }
  return {
    formatum: 'MKIK-ESG-2026',
    ceg: s.competitionId,
    ertekek,
    anomaliak: foundAnomalies(s),
  }
}
