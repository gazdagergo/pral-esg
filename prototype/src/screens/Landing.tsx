import { ArrowRight, FileText, MessageSquareText, FileCheck2 } from 'lucide-react'
import { Button } from '../components/ui'
import { useStore } from '../store'
import { sampleDocuments } from '../mocks/documents'

const STEPS = [
  { icon: FileText, title: 'Töltse fel a számlákat', text: 'Villany-, gáz-, víz- és üzemanyagszámlák, bérösszesítő, hulladékigazolások. Egyben, akár ZIP-ben.' },
  { icon: MessageSquareText, title: 'Válaszoljon néhány kérdésre', text: 'Csak arra kérdezünk rá, ami a dokumentumokból nem derül ki. Kb. 5 perc.' },
  { icon: FileCheck2, title: 'Kész a jelentés', text: 'VSME-jelentés és kitöltött beszállítói kérdőív. Minden szám mellett ott a forrása.' },
]

export function Landing() {
  const { update, go } = useStore()
  const start = () => {
    update(() => ({ companyName: '', docs: [], processingDone: false }))
    go('company')
  }
  const sample = () => {
    update(() => ({ companyName: 'Kovászos Kenyér Kft.', docs: sampleDocuments(), processingDone: false, competitionId: '01' }))
    go('company')
  }
  return (
    <div className="fade-in mx-auto flex max-w-5xl flex-col gap-16 px-4 py-16 sm:px-6 sm:py-24">
      <div className="flex max-w-2xl flex-col gap-6">
        <span className="text-[13px] font-medium text-primary">Kis- és középvállalkozásoknak · 2025-ös tárgyév</span>
        <h1 className="text-5xl font-semibold tracking-tight text-balance sm:text-6xl">ESG-jelentés. Egyszerűen.</h1>
        <p className="text-lg leading-relaxed text-muted">
          Töltse fel az év számláit és nyilvántartásait, mi pedig elkészítjük belőlük a partnerei által kért ESG-jelentést, minden adat forrásával együtt.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={start}>
            Jelentés készítése <ArrowRight className="size-4" />
          </Button>
          <Button size="lg" variant="secondary" onClick={sample}>
            Kipróbálom mintaadatokkal
          </Button>
        </div>
      </div>

      <ol className="grid gap-4 sm:grid-cols-3">
        {STEPS.map((st, i) => (
          <li key={st.title} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="grid size-9 place-items-center rounded-lg bg-env text-env-ink">
                <st.icon className="size-[18px]" />
              </span>
              <span className="text-xs font-medium text-faint">{i + 1}. lépés</span>
            </div>
            <h2 className="text-[15px] font-semibold">{st.title}</h2>
            <p className="text-sm leading-relaxed text-muted">{st.text}</p>
          </li>
        ))}
      </ol>

      <p className="max-w-2xl text-sm text-faint">
        Miért kell ez? Az ESG-törvény miatt a nagyvállalatok és bankok egyre több beszállítójuktól kérnek fenntarthatósági adatokat. A jelentés az EU önkéntes KKV-szabványára (VSME) épül.
      </p>
    </div>
  )
}
