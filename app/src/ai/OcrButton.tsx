import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { Button } from '../components/ui'
import {
  classify,
  confidence,
  lineOk,
  monthGroup,
  num,
  sumAmounts,
  sumByClass,
  totalCheck,
  type OcrLine,
  type OcrPage,
} from '../engine/ocr/logic'
import { ocrGroup, saveOcrEntry } from '../engine/ocr/store'
import { getPreview } from '../engine/feltoltes/previews'
import { giveConsent, hasConsent, readImage } from './client'
import { providerName } from './logic'
import { useAiStatus } from './useAiStatus'

type Phase = 'idle' | 'confirm' | 'busy' | 'failed' | 'review'

/** A line while it is edited: numbers stay text so "12," can be typed. */
type Row = { datum: string; rendszam: string; termek: string; l: string; u: string; o: string }

const toRow = (l: OcrLine): Row => ({
  datum: l.datum,
  rendszam: l.rendszam,
  termek: l.termek,
  l: l.liter === null ? '' : String(l.liter),
  u: l.egysegar === null ? '' : String(l.egysegar),
  o: l.osszeg === null ? '' : String(l.osszeg),
})
const toLine = (r: Row): OcrLine => ({
  datum: r.datum,
  rendszam: r.rendszam,
  termek: r.termek,
  liter: num(r.l),
  egysegar: num(r.u),
  osszeg: num(r.o),
})

const fmt = (n: number) => n.toLocaleString('hu-HU', { maximumFractionDigits: 2 })
const cell = 'h-10 w-full min-w-16 rounded-lg border border-line bg-surface px-2 text-[15px] outline-none focus:border-primary'

/**
 * "Kiolvastatom MI-vel" for a scanned fuel statement: hidden without a model, asks once where the
 * image goes. The model reads line by line, the code checks every line, and nothing is saved
 * until the person has seen the result and accepts it.
 */
export function OcrButton({ file, onApprove }: { file: string; onApprove: (diesel: number) => void }) {
  const status = useAiStatus()
  const [phase, setPhase] = useState<Phase>('idle')
  const [rows, setRows] = useState<Row[]>([])
  const [vegosszeg, setVegosszeg] = useState<number | null>(null)

  const lines = useMemo(() => rows.map(toLine), [rows])
  const conf = useMemo(() => confidence(lines), [lines])
  const sums = useMemo(() => sumByClass(lines), [lines])

  if (!status?.ai) return null
  // Only the full-size image kept in memory is sent; the stored thumbnail is too small to read.
  const imageUrl = getPreview(file)
  if (!imageUrl)
    return (
      <p className="text-[13px] text-muted">
        MI-s kiolvasáshoz húzza be újra a mappát (a teljes kép csak a feltöltés alatt van a memóriában).
      </p>
    )

  const run = async () => {
    setPhase('busy')
    const page: OcrPage | null = await readImage(imageUrl)
    if (!page) return setPhase('failed')
    setRows(page.lines.map(toRow))
    setVegosszeg(page.vegosszeg)
    setPhase('review')
  }
  const start = () => {
    if (hasConsent(status)) void run()
    else setPhase('confirm')
  }

  const group = monthGroup(file)
  const others = group ? ocrGroup(group, file) : null
  const total = totalCheck(
    (others?.amount ?? 0) + sumAmounts(lines),
    lines.length + (others?.total ?? 0),
    vegosszeg ?? others?.vegosszeg ?? null,
  )
  const skipped = lines.filter((l) => classify(l.termek) === 'nem').length

  const accept = () => {
    saveOcrEntry(file, {
      diesel: sums.gazolaj,
      petrol: sums.benzin,
      checked: conf.checked,
      total: conf.total,
      amount: Math.round(sumAmounts(lines)),
      vegosszeg,
    })
    setPhase('idle')
    onApprove(sums.gazolaj)
  }
  const edit = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)))

  return (
    <div>
      {phase === 'idle' && (
        <Button variant="secondary" className="h-11 self-start" onClick={start}>
          Kiolvastatom MI-vel
        </Button>
      )}
      {phase === 'confirm' && (
        <div role="group" className="flex flex-col gap-3 rounded-lg border border-line p-4">
          <p className="text-sm">
            A szkennelt kép a(z) <b>{providerName(status)}</b> szolgáltatóhoz kerül kiolvasásra
            {status.local ? ', de a gépén marad' : ''}. Ezt egyszer kérdezzük meg. Mehet?
          </p>
          <div className="flex gap-2">
            <Button
              className="h-11"
              onClick={() => {
                giveConsent(status)
                void run()
              }}
            >
              Mehet
            </Button>
            <Button variant="ghost" className="h-11" onClick={() => setPhase('idle')}>
              Mégsem
            </Button>
          </div>
        </div>
      )}
      {phase === 'busy' && (
        <p role="status" className="text-sm text-muted">
          Olvasom a képet soronként…
        </p>
      )}
      {phase === 'failed' && (
        <div className="flex flex-col gap-2">
          <p role="alert" className="text-sm text-error-ink">
            Nem sikerült kiolvasni. Kérem, írja be kézzel az összeget.
          </p>
          <Button variant="secondary" className="h-11 self-start" onClick={() => setPhase('idle')}>
            Rendben
          </Button>
        </div>
      )}
      {phase === 'review' && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium">MI olvasta – ellenőrizze</p>
          <p
            role={conf.level === 'biztos' ? 'status' : 'alert'}
            className={clsx(
              'text-[15px] font-semibold',
              conf.level !== 'biztos' && 'rounded-lg bg-review px-3 py-2 text-review-ink',
            )}
          >
            {conf.level === 'biztos'
              ? `Minden sor stimmel (${conf.checked}/${conf.total} ellenőrizve)`
              : `Nézze át: ${conf.total - conf.checked} sor nem stimmel (${conf.checked}/${conf.total} ellenőrizve, ${conf.pct}%)`}
          </p>
          {conf.level !== 'biztos' && (
            <p className="text-sm text-muted">
              A sárga sorokban a liter × egységár nem adja ki az összeget. Nézze meg a képen, és javítsa a számot, vagy fogadja el így.
            </p>
          )}
          <div className="max-h-[26rem] overflow-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">Dátum, rendszám</th>
                  <th className="px-1 font-medium">Termék</th>
                  <th className="px-1 font-medium">Liter</th>
                  <th className="px-1 font-medium">Ft/l</th>
                  <th className="px-1 font-medium">Összeg (Ft)</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const ok = lineOk(lines[i]!)
                  return (
                    <tr key={i} className={ok ? '' : 'bg-review/60'}>
                      <td className="py-1 pr-2">
                        {r.datum} {r.rendszam}
                      </td>
                      <td className="px-1">
                        <input className={cell} aria-label="Termék" value={r.termek} onChange={(e) => edit(i, { termek: e.target.value })} />
                      </td>
                      {(['l', 'u', 'o'] as const).map((k) => (
                        <td key={k} className="px-1">
                          <input
                            inputMode="decimal"
                            className={cell}
                            aria-label={k === 'l' ? 'Liter' : k === 'u' ? 'Ft/l' : 'Összeg'}
                            value={r[k]}
                            onChange={(e) => edit(i, { [k]: e.target.value })}
                          />
                        </td>
                      ))}
                      <td className="whitespace-nowrap px-1">{ok ? 'Stimmel' : 'Nézze meg'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-1 text-sm">
            <p className="font-medium">Gázolaj: {fmt(sums.gazolaj)} l</p>
            <p className="font-medium">Benzin: {fmt(sums.benzin)} l</p>
            {sums.egyeb > 0 && <p>Más üzemanyag, nem számít bele: {fmt(sums.egyeb)} l</p>}
            {skipped > 0 && <p className="text-muted">AdBlue, mosás, bolti tétel: {skipped} sor kihagyva</p>}
            {total && (
              <p className={total.ok ? '' : 'font-medium'}>
                {total.ok
                  ? `A kiolvasott oldalak összege egyezik a kivonat végösszegével (${fmt(total.expected)} Ft).`
                  : `A kiolvasott oldalak összege ${fmt(total.sum)} Ft, a kivonat végösszege ${fmt(total.expected)} Ft. Ha még nem olvasta ki az összes oldalt, ez rendben van, különben nézze át a sorokat.`}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="h-11" onClick={accept}>
              {conf.level === 'biztos' ? 'Elfogadom' : 'Elfogadom így is'}: gázolaj {fmt(sums.gazolaj)} l
            </Button>
            <Button variant="ghost" className="h-11" onClick={() => setPhase('idle')}>
              Elvetem
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
