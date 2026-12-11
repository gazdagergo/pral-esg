import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { EditEntry, FieldDef, FieldStatus, Question, ReviewItem, Role, Step } from './types'
import { FIELDS, ANOMALY_CODES } from './mocks/fields'
import { buildReport, toSubmissionJson } from './engine/folyamat'
import type { Answers, DocKind, InputFile, Overrides, Report } from './engine/shared/types'
import { toInputFile, type ReadFile } from './engine/shared/convert'
import { cegFromFolder, isSupported, stripRoot } from './engine/feltoltes/logic'
import { makeThumb, renderScanPage, setPreviews, getPreview } from './engine/feltoltes/previews'
import { writeLocal } from './engine/lib/store'
import { KEY_OCR } from './engine/ocr/store'
import type { PickedFile } from './engine/feltoltes/dnd'
import { loadFiles, saveFiles } from './filesDb'
import { getAiStatus, hasConsent, readWithAi } from './ai/client'
import { aiTargets, changedPaths } from './ai/logic'

/* ---------- state ---------- */

export interface DocRow {
  id: string
  path: string
  name: string
  kind: DocKind | 'unsupported'
  status: 'queued' | 'processing' | 'done' | 'failed' | 'unsupported' | 'scan'
  note?: string
}

export interface AppState {
  step: Step
  visited: Step[]
  companyName: string
  periodConfirmed: boolean
  competitionId: string
  docs: DocRow[]
  processingDone: boolean
  /** engine answers, keyed by question id */
  answers: Answers
  /** questions the user marked "Nem tudom": stay open, never turned into 0 or false here */
  unknown: string[]
  assignees: Record<string, Role>
  approved: string[]
  /** accepted anomaly keys (the code still goes into the submission) */
  resolved: string[]
  overrides: Overrides
  history: Record<string, EditEntry[]>
}

const initial: AppState = {
  step: 'landing',
  visited: ['landing'],
  companyName: '',
  periodConfirmed: true,
  competitionId: '',
  docs: [],
  processingDone: false,
  answers: {},
  unknown: [],
  assignees: {},
  approved: [],
  resolved: [],
  overrides: {},
  history: {},
}

const KEY = 'esg-lens-v2'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initial, ...JSON.parse(raw) }
  } catch {
    /* storage unavailable */
  }
  return initial
}

/* ---------- the current report, readable from plain helper functions ---------- */

const CUR: { report: Report | null; files: InputFile[] } = { report: null, files: [] }
export const currentReport = () => CUR.report
export const currentFiles = () => CUR.files

/** company and processing live on the documents screen, export on the report screen */
export function canonicalStep(step: Step): Step {
  return step === 'company' || step === 'processing' ? 'docs' : step === 'export' ? 'results' : step
}

/* ---------- reading files ---------- */

export const KIND_LABEL: Record<DocKind | 'unsupported', string> = {
  villamos: 'Villamos energia',
  foldgaz: 'Földgáz',
  tavho: 'Távhő',
  viz: 'Víz',
  uzemanyag: 'Üzemanyag',
  pb_gaz: 'PB-gáz',
  napelem: 'Napelem',
  flotta: 'Flotta',
  letszam: 'HR és bér',
  baleset: 'Munkabaleset',
  hulladek: 'Hulladék',
  cegadatok: 'Cégadatok',
  ismeretlen: 'Nem felismert',
  unsupported: 'Nem támogatott',
}

/** raw files picked on the upload page, kept in memory until processing reads them */
const PENDING = new Map<string, File>()

/** The uploaded file itself (for showing the original page). In memory only: gone after a reload. */
export function rawFile(ref: string): File | undefined {
  const direct = PENDING.get(ref)
  if (direct) return direct
  for (const [path, file] of PENDING) if (path.endsWith('/' + ref)) return file
  return undefined
}

interface Ctx {
  s: AppState
  report: Report | null
  files: InputFile[]
  update: (fn: (s: AppState) => Partial<AppState>) => void
  go: (step: Step) => void
  reset: () => void
  toast: (msg: string) => void
  toastMsg: string | null
  inspect: string | null
  setInspect: (id: string | null) => void
  pick: (picked: PickedFile[]) => void
  processAll: () => Promise<void>
  retry: (id: string) => Promise<void>
  /** ask the model about scanned / unreadable invoices; how many it read of how many tried */
  runAi: () => Promise<{ read: number; tried: number }>
  aiBusy: boolean
}

const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<AppState>(load)
  const [files, setFiles] = useState<InputFile[]>([])
  const [toastMsg, setToast] = useState<string | null>(null)
  const [inspect, setInspect] = useState<string | null>(null)
  const [aiBusy, setAiBusy] = useState(false)
  const running = useRef(false)
  const sRef = useRef(s)
  sRef.current = s

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s))
    } catch {
      /* ignore */
    }
  }, [s])

  // the converted files survive a reload in IndexedDB (too big for localStorage)
  useEffect(() => {
    void loadFiles<InputFile>().then((f) => f && setFiles(f))
  }, [])

  const report = useMemo(() => {
    if (!s.processingDone || files.length === 0) return null
    try {
      return buildReport(files, s.answers, s.overrides, s.competitionId || undefined)
    } catch (e) {
      console.error(e)
      return null
    }
  }, [files, s.answers, s.overrides, s.competitionId, s.processingDone])
  CUR.report = report
  CUR.files = files

  // the company name and id from the documents, when the user did not give them
  useEffect(() => {
    if (!report) return
    setS((p) => ({
      ...p,
      companyName: p.companyName || report.cegnev,
      competitionId: p.competitionId || report.ceg,
    }))
  }, [report])

  const update = useCallback((fn: (s: AppState) => Partial<AppState>) => setS((p) => ({ ...p, ...fn(p) })), [])
  const go = useCallback((to: Step) => {
    // four steps for the user: the old names still work (the tour and saved sessions use them)
    const step = canonicalStep(to)
    setS((p) => ({ ...p, step, visited: p.visited.includes(step) ? p.visited : [...p.visited, step] }))
    window.scrollTo({ top: 0 })
  }, [])
  const reset = useCallback(() => {
    setS(initial)
    setFiles([])
    void saveFiles([])
    PENDING.clear()
    setInspect(null)
  }, [])
  const toast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3200)
  }, [])

  const pick = useCallback((picked: PickedFile[]) => {
    PENDING.clear()
    const rows: DocRow[] = []
    let root = ''
    picked.forEach((p, i) => {
      const { root: r, inner } = stripRoot(p.path)
      root ||= r
      const ok = isSupported(inner)
      if (ok) PENDING.set(inner, p.file)
      rows.push({
        id: `f${i}`,
        path: inner,
        name: p.file.name,
        kind: ok ? 'ismeretlen' : 'unsupported',
        status: ok ? 'queued' : 'unsupported',
        note: ok ? undefined : /\.(zip|rar|7z)$/i.test(p.file.name) ? 'Tömörített fájl: csomagolja ki, és a mappát húzza be.' : 'Ezt a formátumot nem tudjuk olvasni.',
      })
    })
    setFiles([])
    // a new folder starts a new session
    writeLocal(KEY_OCR, {})
    setS((p) => ({
      ...p,
      docs: rows,
      processingDone: false,
      answers: {},
      unknown: [],
      overrides: {},
      approved: [],
      resolved: [],
      history: {},
      competitionId: cegFromFolder(root) || p.competitionId,
    }))
  }, [])

  const readOne = useCallback(async (row: DocRow) => {
    const raw = PENDING.get(row.path)
    if (!raw) return { row: { ...row, status: 'failed' as const, note: 'A fájl nincs már a memóriában – töltse fel újra.' } }
    try {
      const bytes = new Uint8Array(await raw.arrayBuffer())
      const file: ReadFile = await toInputFile(row.path, bytes)
      let pic: File | undefined = file.isImage ? raw : undefined
      if (file.read === 'scan') pic = await renderScanPage(bytes, raw.name)
      if (pic) {
        const thumb = await makeThumb(pic)
        if (thumb) file.preview = thumb
      }
      const broken = file.read === 'broken'
      const status: DocRow['status'] = broken ? 'failed' : file.isImage || file.read === 'scan' ? 'scan' : 'done'
      return {
        file,
        pic: pic ? { path: row.path, file: pic } : undefined,
        row: {
          ...row,
          kind: file.kind,
          status,
          note: broken ? 'A fájl sérült vagy nem olvasható.' : status === 'scan' ? 'Szkennelt kép – a számokat rákérdezünk.' : undefined,
        },
      }
    } catch (e) {
      return { row: { ...row, status: 'failed' as const, note: `Olvasási hiba: ${(e as Error).message}` } }
    }
  }, [])

  const processAll = useCallback(async () => {
    if (running.current) return
    running.current = true
    const rows = sRef.current.docs
    const out: InputFile[] = []
    const pics: { path: string; file: File }[] = []
    for (const row of rows) {
      if (row.status === 'unsupported') continue
      setS((p) => ({ ...p, docs: p.docs.map((d) => (d.id === row.id ? { ...d, status: 'processing' } : d)) }))
      const r = await readOne(row)
      if (r.file && r.row.status !== 'failed') out.push(r.file)
      if (r.pic) pics.push(r.pic)
      setS((p) => ({ ...p, docs: p.docs.map((d) => (d.id === row.id ? r.row : d)) }))
    }
    setPreviews(pics)
    // With a model set up and the person's one-time consent given, the model reads what the rules could not.
    let done = out
    try {
      const st = await getAiStatus()
      const t = st?.ai && hasConsent(st) ? aiTargets(out) : []
      if (t.length) {
        setAiBusy(true)
        done = await readWithAi(out, t)
      }
    } catch {
      done = out
    }
    setAiBusy(false)
    setFiles(done)
    await saveFiles(done)
    running.current = false
    setS((p) => ({ ...p, processingDone: true }))
  }, [readOne])

  const retry = useCallback(
    async (id: string) => {
      const row = s.docs.find((d) => d.id === id)
      if (!row) return
      setS((p) => ({ ...p, docs: p.docs.map((d) => (d.id === id ? { ...d, status: 'processing', note: undefined } : d)) }))
      const r = await readOne(row)
      setS((p) => ({ ...p, docs: p.docs.map((d) => (d.id === id ? r.row : d)) }))
      if (r.file && r.row.status !== 'failed') {
        const next = [...files.filter((f) => f.path !== r.file!.path), r.file]
        setFiles(next)
        await saveFiles(next)
      }
    },
    [s.docs, files, readOne],
  )

  const runAi = useCallback(async () => {
    const before = CUR.files
    const targets = aiTargets(before)
    if (!targets.length) return { read: 0, tried: 0 }
    setAiBusy(true)
    try {
      const next = await readWithAi(before, targets)
      setFiles(next)
      await saveFiles(next)
      return { read: changedPaths(before, next).length, tried: targets.length }
    } catch {
      return { read: 0, tried: targets.length }
    } finally {
      setAiBusy(false)
    }
  }, [])

  // Hook for the pitch tour (public/tour): lets each tour step put the app into a known state.
  const api = useRef<Record<string, unknown>>({})
  api.current = {
    reset,
    apply: (p: Partial<AppState>) => setS((prev) => ({ ...prev, ...p })),
    inspect: (id: string | null) => setInspect(id),
    sample: async (id: string) => {
      const { sampleFiles } = await import('./samples')
      pick(await sampleFiles(id || '01'))
    },
    processed: async () => {
      // wait until React has the picked rows, then read them all
      await new Promise((r) => setTimeout(r, 50))
      await (api.current.processAllNow as () => Promise<void>)()
    },
    processAllNow: processAll,
    /** the sample company read and processed, reusing the last run when it is already there */
    ensureSample: async (id: string) => {
      const cur = sRef.current
      const sid = id || '01'
      if (cur.processingDone && cur.competitionId === sid && CUR.files.length) return
      const { sampleFiles } = await import('./samples')
      setS(initial)
      pick(await sampleFiles(sid))
      setS((p) => ({ ...p, competitionId: sid }))
      await new Promise((r) => setTimeout(r, 50))
      await processAll()
    },
  }
  useEffect(() => {
    ;(window as unknown as { __ESG_LENS__: unknown }).__ESG_LENS__ = new Proxy(
      {},
      { get: (_t, k: string) => api.current[k] },
    )
  }, [])

  const value = useMemo(
    () => ({ s, report, files, update, go, reset, toast, toastMsg, inspect, setInspect, pick, processAll, retry, runAi, aiBusy }),
    [s, report, files, update, go, reset, toast, toastMsg, inspect, pick, processAll, retry, runAi, aiBusy],
  )
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('StoreProvider missing')
  return c
}

/* ---------- derived data (the screens call these) ---------- */

export const FIELD_BY_ID: Record<string, FieldDef> = Object.fromEntries(FIELDS.map((f) => [f.id, f]))

export function fieldResult(id: string) {
  return CUR.report?.fields.find((f) => f.id === id) ?? null
}

export function fieldValue(_s: AppState, id: string): number | boolean | null {
  const f = fieldResult(id)
  return f ? f.value : null
}

const ANOMALY_LABEL: Record<string, string> = Object.fromEntries(ANOMALY_CODES.map((a) => [a.kod, a.jelentes]))

/** Titles in the owner's words; the code itself stays in the submission. */
const ANOMALY_TITLE: Record<string, string> = {
  HIANYZO_SZAMLA: 'Hiányzik egy számla',
  HELYESBITO_SZAMLA: 'Helyesbítő számla: a helyesbített mennyiséggel számoltunk',
  IDOSZAK_ATNYULIK: 'A számla időszaka átnyúlik az éven',
  KIUGRO_ERTEK: 'Szokatlanul magas vagy alacsony havi érték',
  SZKENNELT_DOKUMENTUM: 'Beszkennelt dokumentum: a számot kézzel kell megadni',
  NEM_UZEMANYAG_TETEL: 'Nem üzemanyag tétel a kártyakivonaton',
  FLOTTA_VALTOZAS: 'Év közben változott a járműpark',
  MERTEKEGYSEG_MJ: 'Eltérő mértékegység: MJ, kWh-ra váltottuk',
  MERTEKEGYSEG_GJ: 'Eltérő mértékegység: GJ, kWh-ra váltottuk',
  MERTEKEGYSEG_TONNA: 'Eltérő mértékegység: tonna',
  MERTEKEGYSEG_DARAB_KG: 'Eltérő mértékegység: darab, kg-ra váltottuk',
  MINIMALBER_ALATT: 'Valaki a minimálbér alatt keres',
}

/** "a(z)" templates -> the right Hungarian article ("az" before a vowel, 1 and 5). */
export function fixArticles(text: string): string {
  return text.replace(/\b([Aa])\(z\) (\S)/g, (_m, a: string, next: string) =>
    (/[aáeéiíoóöőuúüű15]/i.test(next) ? a + 'z ' : a + ' ') + next,
  )
}

export function activeReviews(_s: AppState): ReviewItem[] {
  const r = CUR.report
  if (!r) return []
  return r.anomalies.map((a) => ({
    id: [a.code, a.file ?? '', a.fields.join(',')].join('|'),
    title: ANOMALY_TITLE[a.code] ?? ANOMALY_LABEL[a.code] ?? a.code,
    detail: fixArticles(a.message),
    anomaly: a.code,
    field: a.fields[0] ?? '',
    fields: a.fields,
    file: a.file,
  }))
}

export function fieldStatus(s: AppState, id: string): FieldStatus {
  if (fieldValue(s, id) === null) return 'missing'
  if (activeReviews(s).some((r) => r.fields.includes(id) && !s.resolved.includes(r.id))) return 'review'
  if (s.approved.includes(id)) return 'approved'
  return 'calculated'
}

export function foundAnomalies(_s: AppState): string[] {
  const r = CUR.report
  return r ? Array.from(new Set(r.anomalies.map((a) => a.code))) : []
}

export function buildExport(_s: AppState) {
  const r = CUR.report
  return r ? toSubmissionJson(r) : null
}

/* ---------- questions in the UI's shape ---------- */

const WHY: Record<string, string> = {
  P: 'Szerepel a nagyvállalati beszállítói kérdőívben. Ezt a dokumentumokból nem lehet tudni, csak Ön tudja.',
  C: 'A VSME B11 adatpont. „Nem” válasz esetén 0 elítélést és 0 Ft bírságot rögzítünk.',
  T: 'A telephelyről szóló adatpont (VSME B5). A dokumentumokban nincs benne.',
  J: 'A bérösszesítőből nem derül ki, ezért megkérdezzük.',
  G: 'Az üvegházgáz-intenzitáshoz kell (kibocsátás / árbevétel).',
  E: 'Enélkül egy időszak energiafogyasztása és kibocsátása kimaradna.',
}

export type UiQuestion = Question & { image?: string; imageFile?: string; fuel?: boolean }

export function uiQuestions(_s: AppState): UiQuestion[] {
  const r = CUR.report
  if (!r) return []
  return r.questions.map((q) => {
    const first = q.fields[0]?.[0] ?? ''
    return {
      id: q.id,
      kind: q.type === 'igen-nem' ? 'bool' : q.type === 'szam' ? 'number' : 'text',
      title: q.text,
      why: q.hint || WHY[first] || 'Ezt a dokumentumokból nem tudtuk kiolvasni.',
      fields: q.fields,
      assignee: 'PCT'.includes(first) ? 'ceo' : 'admin',
      optional: q.id.startsWith('tulajdonos.'),
      imageFile: q.imageFile,
      fuel: q.imageFile ? CUR.files.find((f) => f.path === q.imageFile)?.kind === 'uzemanyag' : false,
      image: q.imageFile ? getPreview(q.imageFile) ?? CUR.files.find((f) => f.path === q.imageFile)?.preview : undefined,
    }
  })
}

export const isAnswered = (s: AppState, id: string) => id in s.answers
export const isUnknownQ = (s: AppState, id: string) => s.unknown.includes(id)
