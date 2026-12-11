import { ArrowRight } from 'lucide-react'
import { Button } from '../components/ui'
import { useStore } from '../store'

/** The product in one picture: a line on an invoice, highlighted, becomes a line of the report. */
function Evidence() {
  return (
    <div aria-hidden className="relative flex flex-col gap-4 select-none">
      <div className="rotate-[-1.2deg] rounded-sm border border-line bg-white p-5 font-mono text-[12.5px] leading-relaxed text-ink/80 shadow-[0_12px_30px_-18px_#00000055]">
        <div className="mb-2 flex justify-between font-sans text-[11px] tracking-wide text-muted uppercase">
          <span>Helyesbítő számla</span>
          <span>KMG-2025-0201003</span>
        </div>
        <div>Felhasználási hely  6000 Kecskemét</div>
        <div>Elszámolási időszak 2025.03.01. – 2025.03.31.</div>
        <div>Eredetileg elszámolt 4 475 m³ / 42 600 kWh</div>
        <div className="marker -mx-1 px-1 text-ink">Helyes mennyiség     3 625 m³ / 34 508 kWh</div>
        <div>Különbözet          −850 m³ / −8 092 kWh</div>
      </div>
      <div className="ml-10 h-8 w-px border-l border-dashed border-blue" />
      <div className="ml-4 flex items-baseline justify-between gap-4 border-y border-ink bg-surface px-4 py-3">
        <span className="font-serif text-[17px]">Földgáz, 2025</span>
        <span className="num font-serif text-[22px] font-semibold">402 <span className="font-sans text-[13px] font-normal text-muted">MWh</span></span>
        <span className="text-[13px] text-blue underline decoration-blue/30 underline-offset-2">13 gázszámla³</span>
      </div>
    </div>
  )
}

export function Landing() {
  const { go, reset } = useStore()
  const start = () => {
    reset()
    go('docs')
  }
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-14 sm:px-6 sm:py-20">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <h1 className="font-serif text-[40px] leading-[1.1] font-semibold text-balance sm:text-[48px]">
            ESG-jelentés a számláiból, minden szám mellett a forrásával.
          </h1>
          <p className="max-w-xl text-[18px] leading-relaxed text-muted">
            Húzza be az év számláit. Kiszámoljuk belőlük a jelentést és a beszállítói kérdőívet, amit a partnerei kérnek.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg" onClick={start}>
              Kezdjük a papírokkal <ArrowRight className="size-4" />
            </Button>
            <span className="text-[14px] text-muted">Kb. 10 perc · 2025-ös tárgyév</span>
          </div>
        </div>
        <Evidence />
      </div>

      <ol className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-4">
        {[
          ['Papírok', 'Az egész mappa egyben.'],
          ['Kérdések', 'Ami a papírokból nem derül ki.'],
          ['Átnézés', 'A gyanús tételek elöl.'],
          ['Jelentés', 'PDF és kamarai adatfájl.'],
        ].map(([t, d], i) => (
          <li key={t} className="flex flex-col gap-1.5 bg-surface p-5">
            <span className="font-mono text-[13px] text-muted">{i + 1}.</span>
            <span className="text-[17px] font-semibold">{t}</span>
            <span className="text-[14px] leading-relaxed text-muted">{d}</span>
          </li>
        ))}
      </ol>


    </div>
  )
}
