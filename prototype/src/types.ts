export type FieldType = 'szam' | 'egesz' | 'logikai'

export interface FieldDef {
  id: string
  nev: string
  egyseg: string
  tipus: FieldType
  tizedes: number | null
  suly: number
  hivatkozas: string
  ertek: number | boolean
}

export interface AnomalyDef {
  kod: string
  jelentes: string
}

export type DocKind = 'pdf' | 'xlsx' | 'json' | 'jpg' | 'md' | 'other'
export type DocStatus = 'queued' | 'processing' | 'done' | 'failed' | 'excluded' | 'unsupported'

export interface Doc {
  id: string
  name: string
  path: string
  kind: DocKind
  category: string
  status: DocStatus
  observations: number
  note?: string
  /** prototype: this doc fails on first run, succeeds on retry */
  failsOnce?: boolean
}

export type Role = 'ceo' | 'admin'

export interface Choice {
  value: string
  label: string
  hint?: string
}

export interface Question {
  id: string
  kind: 'bool' | 'number' | 'text' | 'choice'
  title: string
  why: string
  fields: string[]
  assignee: Role
  hint?: string
  unit?: string
  choices?: Choice[]
  optional?: boolean
}

export type Answer = string | number | boolean | { unknown: true }

export interface ReviewItem {
  id: string
  title: string
  detail: string
  anomaly: string | null
  field: string
  fields: string[]
  /** only shown when this question has this answer */
  when?: { q: string; value: string }
}

export type FieldStatus = 'missing' | 'review' | 'approved' | 'calculated'

export interface EditEntry {
  at: string
  by: string
  from: string
  to: string
  reason: string
}

export type Step = 'landing' | 'company' | 'docs' | 'processing' | 'questions' | 'review' | 'results' | 'export'
