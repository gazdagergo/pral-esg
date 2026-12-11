import { useState } from 'react'
import type { ReactNode } from 'react'
import { QuestionnaireDocument } from '../components/QuestionnaireDocument'
import { ReportDocument } from '../components/ReportDocument'
import { Footer, Page } from '../components/Shell'
import { Button } from '../components/ui'
import { useStore } from '../store'
import { PartnerDownloads, PreflightChecks, SubmissionBox } from './Export'

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-md border border-line bg-surface p-4">
      <h2 className="font-serif text-[19px] font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/**
 * Step 4: the report itself (what you see is what gets printed), and next to it everything
 * needed to send it: the pre-flight check, the PDFs for partners, the submission file.
 */
export function Report() {
  const { go } = useStore()
  const [showing, setShowing] = useState<'report' | 'k22'>('report')
  return (
    <Page
      wide
      title="Az Ön ESG-jelentése"
      lede="Ez pontosan így kerül a PDF-be. Bármelyik sorra kattintva megnézheti a dokumentumot, amelyből számoltunk, és a képletet."
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="-mx-4 min-w-0 border-y border-line shadow-[0_8px_24px_-12px_#00000026] sm:mx-0 sm:border">
          {showing === 'report' ? <ReportDocument interactive /> : <QuestionnaireDocument />}
        </div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-32">
          <Panel title="Letöltés előtt">
            <PreflightChecks />
          </Panel>
          <Panel title="A partnereinek">
            <PartnerDownloads showing={showing} onShow={setShowing} />
          </Panel>
          <Panel title="Beadás a kamarának">
            <SubmissionBox />
          </Panel>
        </aside>
      </div>
      <Footer>
        <Button variant="ghost" onClick={() => go('review')}>Vissza az átnézéshez</Button>
        <span className="text-[14px] text-muted">A jelentés a böngészőben mentve marad, bármikor visszatérhet.</span>
      </Footer>
    </Page>
  )
}
