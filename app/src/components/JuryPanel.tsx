import clsx from 'clsx'
import { Layers, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { AiInfo } from '../ai/AiInfo'
import mezok from '../engine/shared/data/mezok.json'
import { submissionFileName, validateSubmission } from '../engine/folyamat'
import { FIELDS } from '../mocks/fields'
import { buildExport, canonicalStep, currentFiles, fieldStatus, foundAnomalies, uiQuestions, useStore } from '../store'
import type { AppState } from '../store'
import type { Step } from '../types'
import { InstallInfo } from './InstallInfo'
import { download, toCsv } from '../screens/Export'

/*
 * "A háttérben": everything the jury needs and the bakery owner does not. Hidden by default,
 * opened from the header or with the J key, and its content follows the current step.
 */

const CODES = mezok.anomalia_kodok as { kod: string; jelentes: string }[]

const MUST: Record<number, string> = {
  1: 'Dokumentumfeltöltés és kinyerés (PDF, kép, Excel)',
  2: 'Számítás a modszertan.md és a kiadott emissziós tényezők szerint',
  3: 'Forrás-visszakövethetőség: dokumentum + képlet minden érték mellett',
  4: 'Hiánypótló párbeszéd egyszerű magyar kérdésekkel',
  5: 'Áttekintés és jóváhagyás, gyanús értékek jelölése',
  6: 'Kimenetek: PDF-jelentés, kitöltött kérdőív, gépi beadási formátum',
}

const SCORE: Record<string, string> = {
  acc: 'Számszaki pontosság (30)',
  trace: 'Visszakövethetőség (15)',
  ux: 'Használhatóság KKV-tulajdonosnak (20)',
  priv: 'Adatvédelem, helyi futás (10)',
  code: 'Kódminőség, dokumentáció, telepíthetőség (15)',
  bonus: 'Bónuszfunkciók (10)',
}

type Stat = [string, string | number]

function stats(s: AppState): Stat[] {
  const sub = buildExport(s)
  const known = FIELDS.filter((f) => fieldStatus(s, f.id) !== 'missing').length
  return [
    ['Beolvasott dokumentum', currentFiles().length],
    ['Értékkel rendelkező mező', `${known} / 54`],
    ['Nyitott kérdés', uiQuestions(s).filter((q) => !q.optional && !(q.id in s.answers) && !s.unknown.includes(q.id)).length],
    ['Forrással ellátott mező (forrasok)', sub ? Object.keys(sub.forrasok).length : 0],
    ['Formátum-ellenőrzés', sub ? (validateSubmission(sub).length ? 'hibás' : 'rendben') : '–'],
  ]
}

function Block({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group border-b border-line py-3">
      <summary className="cursor-pointer list-none text-[14px] font-semibold marker:hidden">
        <span className="mr-1.5 inline-block text-muted transition-transform group-open:rotate-90">›</span>
        {title}
      </summary>
      <div className="mt-2 flex flex-col gap-2 pl-4 text-[13.5px] leading-relaxed text-muted">{children}</div>
    </details>
  )
}

function Must({ ids }: { ids: number[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {ids.map((i) => (
        <li key={i}>
          <span className="mr-1.5 font-mono text-ink">{i}.</span>
          {MUST[i]}
        </li>
      ))}
    </ul>
  )
}

function Score({ ids }: { ids: (keyof typeof SCORE)[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((i) => (
        <span key={i} className="rounded-sm bg-ink/[.06] px-2 py-0.5 text-[12.5px] text-ink">{SCORE[i]}</span>
      ))}
    </div>
  )
}

function Live() {
  const { s } = useStore()
  if (!s.processingDone) return <p>Még nincs betöltött cég.</p>
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
      {stats(s).map(([k, v]) => (
        <div key={k} className="contents">
          <dt>{k}</dt>
          <dd className="num text-right font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Codes() {
  const { s } = useStore()
  const found = new Set(foundAnomalies(s))
  return (
    <ul className="flex flex-col gap-1">
      {CODES.map((c) => (
        <li key={c.kod} className={clsx('flex gap-2', found.has(c.kod) ? 'text-ink' : 'opacity-60')}>
          <span className={clsx('mt-1.5 size-2 shrink-0 rounded-full', found.has(c.kod) ? 'bg-red' : 'bg-line')} />
          <span>
            <code className="font-mono text-[12px]">{c.kod}</code> – {c.jelentes}
            {found.has(c.kod) && <b className="ml-1 text-[12px] text-red">talált</b>}
          </span>
        </li>
      ))}
    </ul>
  )
}

function Submission() {
  const { s } = useStore()
  const sub = buildExport(s)
  if (!sub) return <p>Még nincs jelentés.</p>
  const json = JSON.stringify(sub, null, 2)
  return (
    <>
      <p>
        <code className="font-mono text-[12px]">{submissionFileName(sub.ceg)}</code>: <b>formatum</b>, <b>ceg</b>, mind az 54 <b>ertekek</b> (számként),
        <b> anomaliak</b> ({sub.anomaliak.join(', ') || 'nincs'}), <b>forrasok</b> ({Object.keys(sub.forrasok).length} mező, a zsűri szúrópróbájához).
        A fájl az eszköz kimenete, kézi javítás nélkül.
      </p>
      <div className="flex gap-2">
        <button className="rounded-md border border-line bg-surface px-2.5 py-1 text-[13px] text-ink hover:border-ink" onClick={() => download(submissionFileName(sub.ceg), json, 'application/json')}>
          JSON
        </button>
        <button className="rounded-md border border-line bg-surface px-2.5 py-1 text-[13px] text-ink hover:border-ink" onClick={() => download(`MKIK-ESG-2026_${sub.ceg}.csv`, toCsv(s), 'text/csv')}>
          CSV
        </button>
      </div>
      <pre className="max-h-64 overflow-auto rounded-md border border-line bg-bg p-2 font-mono text-[11px] text-ink">{json}</pre>
    </>
  )
}

const PRIVACY = (
  <>
    <p>A számítás és a kinyerés a böngészőben fut, a fájlok nem hagyják el a gépet. Nyelvi modell nem számol: a számok szabályalapú olvasókból és a módszertan képleteiből jönnek.</p>
    <p>MI csak szkennelt vagy olvashatatlan számlánál fut, és csak a felhasználó egyszeri engedélyével; az MI-olvasott érték sárga „MI olvasta – ellenőrizze” jelzést kap. A modell cserélhető helyi, nyílt modellre.</p>
  </>
)

function content(step: Step): ReactNode {
  switch (step) {
    case 'landing':
      return (
        <>
          <Block title="Mit mutat a bemutató" open>
            <p>Egy kisvállalkozás (01 – Kovászos Kenyér Kft.) mappájától a beadandó fájlig, négy lépésben, úgy, ahogy a tulajdonos használná.</p>
            <Must ids={[1, 2, 3, 4, 5, 6]} />
          </Block>
          <Block title="Adatvédelem és MI">
            <Score ids={['priv']} />
            {PRIVACY}
          </Block>
          <Block title="Telepítés, adattárolás">
            <Score ids={['code']} />
            <div className="[&_section]:grid-cols-1! [&_section]:gap-4 [&_section]:border-0 [&_section]:pt-0 [&_h2]:text-[15px]">
              <InstallInfo />
            </div>
          </Block>
        </>
      )
    case 'docs':
      return (
        <>
          <Block title="Kötelező funkció" open>
            <Must ids={[1, 2]} />
            <Score ids={['acc', 'ux']} />
          </Block>
          <Block title="Élő adatok" open>
            <Live />
          </Block>
          <Block title="Buktatók és anomáliakódok">
            <p>A szándékos buktatókat (hiányzó és helyesbítő számla, szkennelt kivonat, év közben eladott jármű, eltérő mértékegység) hivatalos kóddal jelöljük. A havi rácson a hiány és a helyesbítés azonnal látszik.</p>
            <Codes />
          </Block>
          <Block title="Adatvédelem és MI">
            <Score ids={['priv']} />
            {PRIVACY}
          </Block>
        </>
      )
    case 'questions':
      return (
        <>
          <Block title="Kötelező funkció" open>
            <Must ids={[4]} />
            <Score ids={['ux']} />
          </Block>
          <Block title="Hogyan kérdezünk" open>
            <p>Csak arra kérdezünk, ami a dokumentumokból nem derül ki. A <code className="font-mono text-[12px]">tulajdonosi_valaszok.md</code> fájlt az eszköz nem olvassa: a választ a tulajdonostól kérdezi.</p>
            <p>A „Nem tudom” sosem lesz csendben 0 vagy „nem”: üresen marad, és a beadás előtt jelezzük.</p>
          </Block>
          <Block title="Élő adatok">
            <Live />
          </Block>
        </>
      )
    case 'review':
      return (
        <>
          <Block title="Kötelező funkció" open>
            <Must ids={[3, 5]} />
            <Score ids={['trace', 'acc']} />
          </Block>
          <Block title="Visszakövethetőség" open>
            <p>Minden érték mellett ott a forrása; kattintásra az eredeti dokumentum nyílik meg, sárgán kiemelve a sor, amiből számoltunk, mellette a képlet és a módszertani hivatkozás.</p>
          </Block>
          <Block title="Anomáliakódok">
            <Codes />
          </Block>
        </>
      )
    default:
      return (
        <>
          <Block title="Kötelező funkció" open>
            <Must ids={[6]} />
            <Score ids={['acc', 'trace', 'bonus']} />
          </Block>
          <Block title="Beadandó fájl (MKIK-ESG-2026)" open>
            <Submission />
          </Block>
          <Block title="Élő adatok">
            <Live />
          </Block>
          <Block title="Bónuszfunkciók">
            <ul className="list-disc pl-4">
              <li>Fejlesztési javaslatok és támogatások a jelentésben (a cég saját számaiból)</li>
              <li>Saját MI-kulcs, cserélhető modell a szkennelt számlákhoz</li>
              <li>Telepíthető, internet nélkül is futó app; asztali változat</li>
            </ul>
          </Block>
          <Block title="MI-beállítás">
            <AiInfo />
          </Block>
        </>
      )
  }
}

export function JuryButton({ onClick, open }: { onClick: () => void; open: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={open}
      title="A zsűrinek: kötelező funkciók, pontozás, anomáliakódok (J)"
      className={clsx('flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] hover:bg-ink/5 hover:text-ink', open ? 'bg-ink/5 text-ink' : 'text-muted')}
    >
      <Layers className="size-4" />
      <span className="hidden sm:inline">A háttérben</span>
    </button>
  )
}

export function useJuryPanel() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable]')) return
      if (e.key === 'j' || e.key === 'J') setOpen((o) => !o)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  return [open, setOpen] as const
}

export function JuryPanel({ onClose }: { onClose: () => void }) {
  const { s } = useStore()
  const step = canonicalStep(s.step)
  return (
    <aside
      aria-label="A háttérben – információ a zsűrinek"
      className="slide-in fixed top-0 right-0 bottom-0 z-40 flex w-[min(420px,100vw)] flex-col border-l border-line bg-surface shadow-[-12px_0_30px_-20px_#00000055]"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <div className="flex flex-col">
          <span className="font-mono text-[11px] tracking-wide text-muted uppercase">MKIK ESG-hackathon</span>
          <span className="font-serif text-[18px] font-semibold">A háttérben</span>
        </div>
        <button onClick={onClose} aria-label="Bezárás" className="grid size-8 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink">
          <X className="size-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 pb-8">{content(step)}</div>
    </aside>
  )
}
