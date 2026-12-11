import clsx from 'clsx'
import type { ReactNode } from 'react'
import { FIELDS } from '../mocks/fields'
import { INPUTS } from '../mocks/evidence'
import { fmtDate, fmtDisplay, unitLabel } from '../report/format'
import { baseName, companyInfo, sourceSummary } from '../report/sources'
import { activeReviews, FIELD_BY_ID, fieldStatus, fieldValue, isUnknownQ, uiQuestions, useStore } from '../store'
import type { AppState } from '../store'
import { GROUP_LABEL } from './ui'

const CHAPTERS: { title: string; groups: string[] }[] = [
  { title: 'Környezet', groups: ['E', 'G', 'T', 'V', 'H'] },
  { title: 'Társadalom', groups: ['M', 'S', 'J'] },
  { title: 'Irányítás', groups: ['C', 'P'] },
]

/** Footnote number of every field: its place in the 54-field catalogue. */
const NOTE: Record<string, number> = Object.fromEntries(FIELDS.map((f, i) => [f.id, i + 1]))

const ENERGY_MIX = [
  { id: 'E03', label: 'Földgáz', color: 'bg-c1' },
  { id: 'E05', label: 'Gázolaj', color: 'bg-c2' },
  { id: 'E01', label: 'Villany (hálózatból)', color: 'bg-c3' },
  { id: 'E06', label: 'Benzin', color: 'bg-c4' },
  { id: 'E07', label: 'PB-gáz', color: 'bg-c5' },
  { id: 'E04', label: 'Távhő', color: 'bg-c6' },
  { id: 'E02', label: 'Saját napelem', color: 'bg-c7' },
]

const num = (s: AppState, id: string) => {
  const v = fieldValue(s, id)
  return typeof v === 'number' ? v : null
}
const show = (s: AppState, id: string) => `${fmtDisplay(fieldValue(s, id), FIELD_BY_ID[id])} ${unitLabel(FIELD_BY_ID[id])}`.trim()
const pct = (part: number, whole: number) => Math.round((part / whole) * 100)

/** A few plain sentences about the year. Only what the numbers say; no score, no rating. */
function summary(s: AppState): string[] {
  const out: string[] = []
  const total = num(s, 'E08')
  if (total) {
    const top = ENERGY_MIX.map((p) => ({ ...p, v: num(s, p.id) ?? 0 })).sort((a, b) => b.v - a.v)[0]
    out.push(
      `2025-ben a vállalkozás ${show(s, 'E08')} energiát használt fel` +
        (top.v > 0 ? `; ennek a legnagyobb része, ${pct(top.v, total)}%-a ${top.label.toLowerCase()}.` : '.'),
    )
  }
  const ghg = num(s, 'G03')
  const s1 = num(s, 'G01')
  if (ghg) {
    out.push(
      `Az üvegházhatású gázok kibocsátása ${show(s, 'G03')}` +
        (s1 !== null ? `; ennek ${pct(s1, ghg)}%-a saját tüzelésből és járművekből (Scope 1), a többi a vásárolt áramból és hőből (Scope 2).` : '.'),
    )
  }
  const water = num(s, 'V01')
  const waste = num(s, 'H01')
  if (water !== null || waste !== null) {
    const parts = []
    if (water !== null) parts.push(`${show(s, 'V01')} vizet használt`)
    if (waste !== null) parts.push(`${show(s, 'H01')} hulladékot adott át` + (num(s, 'H07') !== null ? `, ennek ${fmtDisplay(fieldValue(s, 'H07'), FIELD_BY_ID.H07)}%-a újrahasznosításra került` : ''))
    out.push(`A cég ${parts.join(', és ')}.`)
  }
  const people = num(s, 'M01')
  if (people !== null) {
    const acc = num(s, 'S01')
    out.push(`Az év végén ${fmtDisplay(people, FIELD_BY_ID.M01)} fő dolgozott a vállalkozásnál` + (acc !== null ? `; az év során ${acc === 0 ? 'nem történt munkabaleset' : `${acc} munkabaleset történt`}.` : '.'))
  }
  return out
}

/** Next steps drawn only from the company's own numbers and answers. Informative, not advice. */
function suggestions(s: AppState): { title: string; text: string }[] {
  const out: { title: string; text: string }[] = []
  const total = num(s, 'E08') ?? 0
  const share = (id: string) => (total ? ((num(s, id) ?? 0) / total) * 100 : 0)
  const ren = num(s, 'E11')
  if (ren !== null && ren < 10)
    out.push({ title: 'Megújuló energia', text: `A felhasznált energia ${fmtDisplay(ren, FIELD_BY_ID.E11)}%-a megújuló. Saját napelem csökkentené a hálózati áramvételt, így a Scope 2 kibocsátást is.` })
  if (share('E03') > 40)
    out.push({ title: 'Fűtés és technológiai hő', text: `Az energia ${Math.round(share('E03'))}%-a földgáz. Egy energetikai felmérés (kazán, kemence, szigetelés) itt hozhatja a legnagyobb megtakarítást.` })
  if (share('E05') + share('E06') > 20)
    out.push({ title: 'Járművek', text: `Az energia ${Math.round(share('E05') + share('E06'))}%-a üzemanyag. Útvonaltervezés, vezetéstechnikai képzés vagy alacsony kibocsátású járművek csökkenthetik.` })
  const rec = num(s, 'H07')
  if (rec !== null && rec < 50) out.push({ title: 'Hulladék', text: `A hulladék ${fmtDisplay(rec, FIELD_BY_ID.H07)}%-a kerül újrahasznosításra. Szelektív gyűjtéssel ez növelhető.` })
  const no = (id: string) => fieldValue(s, id) === false
  if (no('P01')) out.push({ title: 'Környezetvédelmi szabályzat', text: 'Egy rövid, írásos szabályzattal a beszállítói kérdőív első kérdésére is „igen” lehetne a válasz.' })
  if (no('P04')) out.push({ title: 'Etikai kódex', text: 'Egy egyszerű etikai és korrupcióellenes nyilatkozat több partner kérdőívében is szerepel.' })
  if (no('P05'))
    out.push({
      title: 'Visszaélés-bejelentés',
      text: (num(s, 'M01') ?? 0) >= 50 ? '50 fő felett jogszabály írja elő belső visszaélés-bejelentési rendszer működtetését; érdemes ellenőrizni.' : 'Egy egyszerű bejelentési csatorna (pl. dedikált e-mail-cím) a kérdőívben is pozitív válasz.',
    })
  if (no('P06')) out.push({ title: 'Beszállítói kódex', text: 'Ha a saját beszállítóitól is elvár alapelveket, írja le őket: a nagyvállalati partnerek erre is rákérdeznek.' })
  return out
}

function Source({ id, interactive }: { id: string; interactive: boolean }) {
  const src = sourceSummary(id)
  return (
    <span className={clsx('text-[13px] leading-snug [overflow-wrap:anywhere]', src.kind === 'none' ? 'text-muted' : 'text-blue', interactive && src.kind !== 'none' && 'underline decoration-blue/30 underline-offset-2')}>
      {src.label}
      <sup className="ml-0.5 font-mono text-[10px] text-muted no-underline">{NOTE[id]}</sup>
    </span>
  )
}

const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] border-b border-line sm:grid-cols-[minmax(0,1fr)_8.5rem_14rem] [.print-area_&]:grid-cols-[minmax(0,1fr)_8.5rem_14rem]'

function Row({ id, interactive }: { id: string; interactive: boolean }) {
  const { s, setInspect } = useStore()
  const f = FIELD_BY_ID[id]
  const v = fieldValue(s, id)
  const st = fieldStatus(s, id)
  const cells = (
    <>
      <span className="flex flex-wrap items-baseline gap-x-2 pt-2 pr-4 text-[15px] sm:py-2">
        {f.nev}
        {interactive && st === 'review' && <span className="text-[12px] font-medium text-error-ink">nézze meg</span>}
        {interactive && st === 'approved' && <span className="stamp">rendben</span>}
      </span>
      <span className="num pt-2 text-right text-[15px] font-medium sm:py-2 sm:pr-4">
        {v === null ? (
          <span className="font-normal text-error-ink">nincs adat</span>
        ) : (
          <>
            <span className="whitespace-nowrap">{fmtDisplay(v, f)}</span> <span className="text-[13px] font-normal text-muted">{unitLabel(f)}</span>
          </>
        )}
      </span>
      <span className="col-span-2 flex items-center gap-2 pt-0.5 pb-2 sm:col-span-1 sm:py-2 [.print-area_&]:col-span-1">
        <Source id={id} interactive={interactive} />
      </span>
    </>
  )
  return interactive ? (
    <button
      onClick={() => setInspect(id)}
      className={clsx(
        ROW, 'w-full text-left hover:bg-bg/70',
        st === 'review' && 'border-l-[3px] border-l-error-ink pl-2',
      )}
    >
      {cells}
    </button>
  ) : (
    <div className={clsx(ROW, 'avoid-break')}>{cells}</div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-b-2 border-ink pb-1 font-serif text-[22px] font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/** The four headline numbers, each with its source. Used on top of the report and on the report screen. */
export function KeyFigures({ interactive = false }: { interactive?: boolean }) {
  const { s, setInspect } = useStore()
  return (
  <section data-tour="key-figures" className="avoid-break grid grid-cols-2 border-y border-ink sm:grid-cols-4">
    {[
      ['E08', 'Teljes energiafelhasználás'],
      ['G03', 'Üvegházgáz-kibocsátás (Scope 1+2)'],
      ['V01', 'Vízfelhasználás'],
      ['M01', 'Létszám az év végén'],
    ].map(([id, label], i) => {
      const f = FIELD_BY_ID[id]
      const body = (
        <>
          <span className="text-[13px] text-muted">{label}</span>
          <span className="num font-serif text-[30px] leading-none font-semibold">
            {fmtDisplay(fieldValue(s, id), f)} <span className="font-sans text-[14px] font-normal text-muted">{unitLabel(f)}</span>
          </span>
          <Source id={id} interactive={interactive} />
        </>
      )
      const cls = clsx('flex min-w-0 flex-col gap-2 p-4 text-left', i > 0 && 'sm:border-l border-line', i % 2 === 1 && 'border-l border-line', i > 1 && 'border-t border-line sm:border-t-0')
      return interactive ? (
        <button key={id} onClick={() => setInspect(id)} className={clsx(cls, 'hover:bg-bg/70')}>{body}</button>
      ) : (
        <div key={id} className={cls}>{body}</div>
      )
    })}
  </section>
  )
}

export function ReportDocument({ interactive = false }: { interactive?: boolean }) {
  const { s } = useStore()
  const info = companyInfo()
  const total = num(s, 'E08') ?? 0
  const mix = ENERGY_MIX.map((p) => ({ ...p, v: num(s, p.id) ?? 0 })).filter((p) => p.v > 0)
  const unknown = uiQuestions(s).filter((q) => isUnknownQ(s, q.id))
  const reviews = activeReviews(s)

  return (
    <article className="mx-auto flex w-full max-w-[860px] flex-col gap-10 bg-surface px-6 py-10 text-ink sm:px-14 sm:py-14 [.print-area_&]:max-w-none [.print-area_&]:p-0">
      {/* header */}
      <header className="flex flex-col gap-5">
        <span className="font-mono text-[11px] tracking-[.12em] text-muted uppercase">Fenntarthatósági (ESG) jelentés · VSME alapmodul · 2025</span>
        <h1 className="font-serif text-[34px] leading-tight font-semibold">{s.companyName || 'Vállalkozás'}</h1>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[14px] sm:grid-cols-[auto_1fr_auto_1fr]">
          {info.adoszam && (<><dt className="text-muted">Adószám</dt><dd>{info.adoszam}</dd></>)}
          {info.szekhely && (<><dt className="text-muted">Székhely</dt><dd>{info.szekhely}</dd></>)}
          {info.teaor && (<><dt className="text-muted">Fő tevékenység</dt><dd>{info.teaor}</dd></>)}
          <dt className="text-muted">Kamarai azonosító</dt>
          <dd className="num">{s.competitionId || <span className="text-error-ink">nincs megadva</span>}</dd>
          <dt className="text-muted">Tárgyidőszak</dt>
          <dd>2025. január 1. – december 31.</dd>
          <dt className="text-muted">Készült</dt>
          <dd>{fmtDate()}, ESG Lens</dd>
        </dl>
        <p className="border-l-2 border-line pl-3 text-[14px] text-muted">
          A jelentést az ESG Lens automatikusan készítette: csak azt tartalmazza, ami a feltöltött dokumentumokból és a cégvezető válaszaiból kiszámolható.
          ESG-pontszámot vagy minősítést nem adunk, és a jelentés nem szakértői tanácsadás. Minden szám mellett ott a forrása; a felső indexű szám a
          forrásjegyzék tételére utal.
        </p>
      </header>

      <KeyFigures interactive={interactive} />

      <Section title="Összefoglaló">
        <div className="flex flex-col gap-2 font-serif text-[17px] leading-relaxed">
          {summary(s).map((x) => <p key={x}>{x}</p>)}
        </div>
        {mix.length > 0 && (
          <div className="avoid-break flex flex-col gap-2">
            <span className="text-[13px] text-muted">Energiafelhasználás forrásonként</span>
            <div className="flex h-4 overflow-hidden rounded-sm">
              {mix.map((p) => (
                <div key={p.id} className={clsx(p.color, '[print-color-adjust:exact]')} style={{ width: `${(p.v / total) * 100}%` }} />
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
              {mix.map((p) => (
                <li key={p.id} className="flex items-center gap-1.5">
                  <span className={clsx('size-2.5 rounded-[2px] [print-color-adjust:exact]', p.color)} />
                  {p.label} <span className="num font-medium">{pct(p.v, total)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      {/* the 54 values */}
      {CHAPTERS.map((ch) => (
        <Section key={ch.title} title={ch.title}>
          {ch.groups.map((g) => (
            <div key={g} className="flex flex-col">
              <h3 className="pb-1 text-[13px] font-semibold tracking-wide text-muted uppercase">{GROUP_LABEL[g]}</h3>
              <div className="flex flex-col border-t border-line">
                {FIELDS.filter((f) => f.id[0] === g).map((f) => (
                  <Row key={f.id} id={f.id} interactive={interactive} />
                ))}
              </div>
            </div>
          ))}
        </Section>
      ))}

      {suggestions(s).length > 0 && (
        <Section title="Fejlesztési javaslatok és támogatások">
          <p className="text-[14px] text-muted">Tájékoztató jellegű, a fenti számokból levezetett ötletek; nem szakértői tanácsadás.</p>
          <ul className="flex flex-col gap-2.5 text-[15px] leading-relaxed">
            {suggestions(s).map((x) => (
              <li key={x.title} className="avoid-break">
                <span className="font-semibold">{x.title}.</span> {x.text}
              </li>
            ))}
          </ul>
          <p className="text-[14px] leading-relaxed">
            <span className="font-semibold">Támogatások.</span> Energiahatékonysági és megújulóenergia-beruházásokhoz rendszeresen nyílnak hazai és uniós
            pályázatok, valamint kedvezményes hitelek. Az aktuális lehetőségekről a területi kereskedelmi és iparkamara ad tájékoztatást.
          </p>
        </Section>
      )}

      {/* notes on method and open items */}
      <Section title="Módszertani megjegyzések">
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[14px] leading-relaxed">
          <li>A számítás az MKIK-verseny módszertana (<i>modszertan.md</i>) és a kiadott emissziós tényezők alapján történt, nem becsléssel.</li>
          <li>A Scope 2 kibocsátás helyalapú: a hálózati áram és a távhő átlagos tényezőjével számolunk; zöldáram-szerződés nem csökkenti.</li>
          <li>Az időszakon átnyúló számláknál csak a 2025-re eső napok arányát vettük figyelembe.</li>
          {reviews.map((r) => (
            <li key={r.id}>
              <span className="font-medium">{r.title}:</span> {r.detail}
            </li>
          ))}
          {unknown.length > 0 && (
            <li>
              A cégvezető ezekre nem tudott válaszolni, a hozzájuk tartozó értékek üresen maradtak: {unknown.map((q) => `„${q.title}”`).join('; ')}.
            </li>
          )}
        </ul>
      </Section>

      <Section title="Forrásjegyzék">
        <ol className="flex flex-col gap-3 text-[12.5px] leading-snug">
          {FIELDS.map((f) => {
            const src = sourceSummary(f.id)
            const ins = INPUTS[f.id]
            return (
              <li key={f.id} className="avoid-break grid grid-cols-[2.2rem_minmax(0,1fr)] gap-x-1">
                <span className="num font-mono text-muted">{NOTE[f.id]}.</span>
                <div className="flex flex-col gap-0.5">
                  <span>
                    <span className="font-medium">{f.nev}</span> <span className="text-muted">· {show(s, f.id) || '—'} · {f.hivatkozas}</span>
                  </span>
                  {src.formula && <span className="font-mono text-[11.5px] text-muted">Képlet: {src.formula}</span>}
                  {ins ? (
                    <span>
                      Számítva ezekből: {ins.map((x) => `${FIELD_BY_ID[x].nev} (${NOTE[x]})`).join(', ')}.
                    </span>
                  ) : src.kind === 'docs' ? (
                    <span className="text-muted">
                      {src.sources
                        .filter((x) => src.files.includes(x.file))
                        .slice(0, 14)
                        .map((x) => `${baseName(x.file)} – ${x.where}`)
                        .join(' · ')}
                      {src.sources.length > 14 && ` · és további ${src.sources.length - 14} tétel`}
                    </span>
                  ) : (
                    <span className="text-muted">{src.kind === 'answer' ? `A cégvezető válasza a Hiánypótlás lépésben.` : src.kind === 'override' ? 'Kézzel javított érték (indoklással, lásd előzmények).' : src.label}</span>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </Section>

      <footer className="avoid-break mt-6 grid gap-10 pt-6 text-[14px] sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <span className="h-10 border-b border-ink" />
          <span className="text-muted">Az adatokat átnéztem és jóváhagyom (név, aláírás)</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="h-10 border-b border-ink" />
          <span className="text-muted">Dátum</span>
        </div>
      </footer>
    </article>
  )
}
