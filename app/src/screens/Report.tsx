import clsx from 'clsx'
import { AlertTriangle, ClipboardList, Eye, FileJson, FileText, Printer } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { printDocument } from '../components/Print'
import { QuestionnaireDocument } from '../components/QuestionnaireDocument'
import { KeyFigures, ReportDocument } from '../components/ReportDocument'
import { Footer } from '../components/Shell'
import { Button } from '../components/ui'
import { submissionFileName } from '../engine/folyamat'
import { buildExport, useStore } from '../store'
import { download, validation } from './Export'

type View = 'report' | 'k22' | null

function Deliverable({ icon, title, desc, children }: { icon: ReactNode; title: string; desc: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-md border border-line bg-surface p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-muted">{icon}</span>
        <div className="flex flex-col gap-0.5">
          <span className="text-[17px] font-semibold">{title}</span>
          <span className="text-[14px] text-muted">{desc}</span>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

/** The one thing still missing before download, if any: one line, one link. */
function OpenItems() {
  const { s, go } = useStore()
  const bad = validation(s).checks.filter((c) => !c.ok)
  if (!bad.length) return null
  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-review-ink/30 bg-review p-4 text-review-ink">
      {bad.map((c) => (
        <div key={c.label} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
          <AlertTriangle className="size-4 shrink-0" />
          <span className="font-medium">{c.label}</span>
          <button onClick={() => go(c.to)} className="underline underline-offset-2">Pótolom</button>
        </div>
      ))}
    </div>
  )
}

/** Step 4: done. Headline numbers, three things to take away, the full document on request. */
export function Report() {
  const { s, go, update } = useStore()
  const [view, setView] = useState<View>(null)
  const sub = buildExport(s)
  const idOk = s.competitionId.trim().length > 0
  const toggle = (v: Exclude<View, null>) => setView((cur) => (cur === v ? null : v))

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-[32px] leading-tight font-semibold">Elkészült a 2025-ös ESG-jelentése</h1>
        <p className="text-[16px] text-muted">{s.companyName}</p>
      </div>

      <div className="overflow-hidden rounded-md border border-line bg-surface">
        <KeyFigures interactive />
      </div>

      <OpenItems />

      <div className="grid gap-4 md:grid-cols-3">
        <Deliverable icon={<FileText className="size-5" />} title="ESG-jelentés" desc="A partnereinek és a bankjának.">
          <Button onClick={() => printDocument('report', s.companyName)}>
            <Printer className="size-4" /> PDF
          </Button>
          <Button variant="ghost" aria-pressed={view === 'report'} onClick={() => toggle('report')}>
            <Eye className="size-4" /> {view === 'report' ? 'Bezárom' : 'Megnézem'}
          </Button>
        </Deliverable>

        <Deliverable icon={<ClipboardList className="size-5" />} title="Beszállítói kérdőív" desc="A 22 kérdés, kitöltve.">
          <Button onClick={() => printDocument('questionnaire', s.companyName)}>
            <Printer className="size-4" /> PDF
          </Button>
          <Button variant="ghost" aria-pressed={view === 'k22'} onClick={() => toggle('k22')}>
            <Eye className="size-4" /> {view === 'k22' ? 'Bezárom' : 'Megnézem'}
          </Button>
        </Deliverable>

        <Deliverable icon={<FileJson className="size-5" />} title="Beadás a kamarának" desc="Adatfájl a kamarai azonosítóval.">
          <input
            id="ceg-id"
            value={s.competitionId}
            onChange={(e) => update(() => ({ competitionId: e.target.value.trim() }))}
            placeholder="azonosító"
            aria-label="Kamarai azonosító"
            className={clsx(
              'num h-10 w-24 rounded-md border bg-surface px-3 font-mono text-[16px] outline-none focus:ring-2 focus:ring-primary/20',
              idOk ? 'border-line focus:border-primary' : 'border-error-ink',
            )}
          />
          <Button disabled={!sub || !idOk} onClick={() => sub && download(submissionFileName(s.competitionId), JSON.stringify(sub, null, 2), 'application/json')}>
            Letöltés
          </Button>
        </Deliverable>
      </div>

      {view && (
        <div className="-mx-4 border-y border-line shadow-[0_8px_24px_-12px_#00000026] sm:mx-0 sm:border">
          {view === 'report' ? <ReportDocument interactive /> : <QuestionnaireDocument />}
        </div>
      )}

      <Footer>
        <Button variant="ghost" onClick={() => go('review')}>Vissza az átnézéshez</Button>
        <span className="text-[14px] text-muted">A PDF-hez a nyomtatási ablakban válassza a „Mentés PDF-be” lehetőséget.</span>
      </Footer>
    </div>
  )
}
