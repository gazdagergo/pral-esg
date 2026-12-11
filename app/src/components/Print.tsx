import { useEffect, useState } from 'react'
import { QuestionnaireDocument } from './QuestionnaireDocument'
import { ReportDocument } from './ReportDocument'

export type PrintKind = 'report' | 'questionnaire'

let show: ((k: PrintKind | null) => void) | null = null

const TITLE: Record<PrintKind, (name: string) => string> = {
  report: (n) => `ESG-jelentés 2025 – ${n}`,
  questionnaire: (n) => `Beszállítói ESG-kérdőív 2025 – ${n}`,
}

/**
 * Print one document to PDF without leaving the page: the document is rendered into the
 * print-only area, the browser's print dialog opens ("Mentés PDF-be"), then the area is cleared.
 * The document title becomes the suggested file name.
 */
export function printDocument(kind: PrintKind, companyName: string) {
  if (!show) return
  show(kind)
  const before = document.title
  document.title = TITLE[kind](companyName || 'vállalkozás')
  // let React paint the document before the dialog opens
  window.setTimeout(() => {
    window.print()
    document.title = before
  }, 120)
}

export function PrintArea() {
  const [kind, setKind] = useState<PrintKind | null>(null)
  useEffect(() => {
    show = setKind
    const done = () => setKind(null)
    window.addEventListener('afterprint', done)
    return () => {
      show = null
      window.removeEventListener('afterprint', done)
    }
  }, [])
  return <div className="print-area">{kind === 'report' ? <ReportDocument /> : kind === 'questionnaire' ? <QuestionnaireDocument /> : null}</div>
}
