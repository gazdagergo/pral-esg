import clsx from 'clsx'
import { Check, Info, Minus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Footer, Page } from '../components/Shell'
import { Button, Card, fmt, fmtNum } from '../components/ui'
import { FIELD_BY_ID, fieldValue, useStore } from '../store'

function useV() {
  const { s } = useStore()
  return (id: string) => fieldValue(s, id)
}

function Metric({ id, label, big, sub }: { id: string; label?: string; big?: boolean; sub?: ReactNode }) {
  const { s, setInspect } = useStore()
  const f = FIELD_BY_ID[id]
  const v = fieldValue(s, id)
  return (
    <button onClick={() => setInspect(id)} className="group flex flex-col gap-1 rounded-lg p-2 -m-2 text-left hover:bg-ink/[.03]">
      <span className="text-xs text-muted">{label ?? f.nev}</span>
      {v === null ? (
        <span className="text-sm font-medium text-error-ink">Hiányzó adat</span>
      ) : (
        <span className={clsx('num font-semibold tracking-tight', big ? 'text-3xl' : 'text-xl')}>
          {fmt(v, f)} <span className="text-sm font-normal text-muted">{f.egyseg !== '–' ? f.egyseg : ''}</span>
        </span>
      )}
      {sub && <span className="text-xs text-muted">{sub}</span>}
      <span className="text-[11px] text-faint opacity-0 transition-opacity group-hover:opacity-100">Forrás megtekintése →</span>
    </button>
  )
}

function Stack({ parts, unit }: { parts: { label: string; value: number; color: string }[]; unit: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0)
  const shown = parts.filter((p) => p.value > 0)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-3 overflow-hidden rounded-full bg-line">
        {shown.map((p) => (
          <div key={p.label} className={p.color} style={{ width: `${(p.value / total) * 100}%` }} title={`${p.label}: ${fmtNum(p.value)} ${unit}`} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-1.5 text-[13px]">
        {shown.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className={clsx('size-2.5 rounded-sm', p.color)} />
            <span className="whitespace-nowrap text-muted">{p.label}</span>
            <span className="num font-medium">{fmtNum(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Section({ tone, letter, title, children }: { tone: string; letter: string; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className={clsx('grid size-8 place-items-center rounded-lg text-sm font-semibold', tone)}>{letter}</span>
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  )
}

const POLICIES: [string, string][] = [
  ['P01', 'Környezetvédelmi szabályzat'],
  ['P02', 'ISO 14001 tanúsítás'],
  ['P03', 'Munkavédelmi szabályzat'],
  ['P04', 'Etikai kódex / korrupcióellenes szabályzat'],
  ['P05', 'Visszaélés-bejelentési rendszer'],
  ['P06', 'Beszállítói magatartási kódex'],
]

export function Results() {
  const { go, setInspect } = useStore()
  const v = useV()
  const n = (id: string) => (typeof v(id) === 'number' ? (v(id) as number) : 0)

  return (
    <Page wide title="Eredmények" lede="A 2025-ös év számokban. Bármelyik értékre kattintva megnézheti, melyik dokumentumból és hogyan számoltuk.">
      <div className="flex gap-3 rounded-xl border border-line bg-surface p-4 text-[13px] text-muted">
        <Info className="mt-0.5 size-4 shrink-0" />
        Nem adunk ESG-pontszámot vagy minősítést. Csak azt mutatjuk, ami a dokumentumokból és az Ön válaszaiból kiszámolható.
      </div>

      <Section tone="bg-env text-env-ink" letter="E" title="Környezet">
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="flex flex-col gap-5 p-5 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <Metric id="E08" label="Teljes energiafelhasználás" big />
              <Metric id="E11" label="Megújuló arány" />
            </div>
            <Stack
              unit="MWh"
              parts={[
                { label: 'Földgáz', value: n('E03'), color: 'bg-[#244B42]' },
                { label: 'Gázolaj', value: n('E05'), color: 'bg-[#5E8C7E]' },
                { label: 'Villamos energia', value: n('E01'), color: 'bg-[#9CC3B0]' },
                { label: 'Benzin', value: n('E06'), color: 'bg-[#C9DDD1]' },
                { label: 'PB-gáz', value: n('E07'), color: 'bg-[#D9C9A0]' },
                { label: 'Távhő', value: n('E04'), color: 'bg-[#B9A4D6]' },
                { label: 'Saját napelem', value: n('E02'), color: 'bg-[#E3B341]' },
              ]}
            />
          </Card>
          <Card className="flex flex-col gap-5 p-5">
            <Metric id="G03" label="Üvegházgáz-kibocsátás (Scope 1+2)" big />
            <Stack
              unit="t"
              parts={[
                { label: 'Scope 1', value: n('G01'), color: 'bg-[#244B42]' },
                { label: 'Scope 2', value: n('G02'), color: 'bg-[#9CC3B0]' },
              ]}
            />
            <Metric id="G04" label="Intenzitás" />
          </Card>
          <Card className="flex flex-col gap-4 p-5">
            <Metric id="V01" label="Vízfelhasználás" big />
          </Card>
          <Card className="flex flex-col gap-4 p-5 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <Metric id="H01" label="Keletkezett hulladék" big />
              <Metric id="H07" label="Újrahasznosítási arány" />
              <Metric id="H02" label="Ebből veszélyes" />
            </div>
            <Stack
              unit="t"
              parts={[
                { label: 'Újrahasznosítva', value: n('H04'), color: 'bg-[#244B42]' },
                { label: 'Energetikai hasznosítás', value: n('H05'), color: 'bg-[#9CC3B0]' },
                { label: 'Ártalmatlanítva', value: n('H06'), color: 'bg-[#C9B8A0]' },
              ]}
            />
          </Card>
        </div>
      </Section>

      <Section tone="bg-soc text-soc-ink" letter="S" title="Munkavállalók">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="flex flex-col gap-3 p-5">
            <Metric id="M01" label="Létszám (2025.12.31.)" big sub={`${fmt(v('M02'), FIELD_BY_ID.M02)} férfi · ${fmt(v('M03'), FIELD_BY_ID.M03)} nő`} />
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <Metric id="M10" label="Fluktuáció" />
            <Metric id="J02" label="Nemek közötti bérszakadék" />
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <Metric id="S01" label="Munkabalesetek" />
            <Metric id="S04" label="Baleseti ráta" />
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <Metric id="J06" label="Átlagos képzés" />
            <Metric id="J01" label="Mindenki legalább minimálbért kap" />
          </Card>
        </div>
      </Section>

      <Section tone="bg-gov text-gov-ink" letter="G" title="Működés és szabályzatok">
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="divide-y divide-line lg:col-span-2">
            {POLICIES.map(([id, label]) => {
              const x = v(id)
              return (
                <button key={id} onClick={() => setInspect(id)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-bg">
                  <span
                    className={clsx(
                      'grid size-5 place-items-center rounded-full',
                      x === true && 'bg-env text-env-ink',
                      x === false && 'bg-ink/[.06] text-muted',
                      x === null && 'bg-error text-error-ink',
                    )}
                  >
                    {x === true ? <Check className="size-3" strokeWidth={3} /> : x === false ? <Minus className="size-3" /> : <span className="text-[10px] font-bold">?</span>}
                  </span>
                  <span className="flex-1">{label}</span>
                  <span className={clsx('text-[13px]', x === null ? 'text-error-ink' : 'text-muted')}>{x === null ? 'Hiányzó válasz' : x ? 'Van' : 'Nincs'}</span>
                </button>
              )
            })}
          </Card>
          <Card className="flex flex-col gap-4 p-5">
            <Metric id="C01" label="Korrupció miatti elítélések" />
            <Metric id="C02" label="Korrupció miatti bírságok" />
          </Card>
        </div>
      </Section>

      <Footer>
        <Button variant="ghost" onClick={() => go('review')}>Vissza</Button>
        <Button onClick={() => go('export')}>Tovább az exporthoz</Button>
      </Footer>
    </Page>
  )
}
