import clsx from 'clsx'
import { fmtDate } from '../report/format'
import { k22Rows } from '../report/k22'
import { sourceSummary } from '../report/sources'
import { useStore } from '../store'

const AREA: Record<string, string> = { E: 'Környezet', S: 'Társadalom', G: 'Irányítás' }

/** The filled-in 22-question supplier questionnaire, as a printable sheet. */
export function QuestionnaireDocument() {
  const { s } = useStore()
  const rows = k22Rows(s)
  const open = rows.filter((r) => r.answer === null).length
  return (
    <article className="mx-auto flex w-full max-w-[860px] flex-col gap-8 bg-surface px-6 py-10 sm:px-14 sm:py-14 [.print-area_&]:max-w-none [.print-area_&]:p-0">
      <header className="flex flex-col gap-3">
        <span className="font-mono text-[11px] tracking-[.12em] text-muted uppercase">Beszállítói ESG-kérdőív · 2025</span>
        <h1 className="font-serif text-[30px] leading-tight font-semibold">{s.companyName || 'Vállalkozás'}</h1>
        <p className="text-[14px] text-muted">
          Kitöltve az ESG Lens jelentés alapján, {fmtDate()} {open > 0 ? `${open} kérdésre nincs adat.` : 'Minden kérdés megválaszolva.'} A válaszok
          forrása a jelentés forrásjegyzékében található.
        </p>
      </header>
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr className="border-b-2 border-ink text-left text-[12px] tracking-wide text-muted uppercase">
            <th className="w-12 py-2 font-medium">#</th>
            <th className="py-2 font-medium">Kérdés</th>
            <th className="py-2 pl-4 text-right font-medium">Válasz</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className={clsx('border-b border-line align-top', i > 0 && rows[i - 1].area !== r.area && 'border-t-2 border-t-ink/40')}>
              <td className="py-2.5 font-mono text-[12px] text-muted">{r.id}</td>
              <td className="py-2.5">
                <span className="block">{r.question}</span>
                <span className="block text-[12px] text-muted">
                  {AREA[r.area]} · forrás: {sourceSummary(r.field).label}
                </span>
              </td>
              <td className={clsx('num py-2.5 pl-4 text-right font-medium whitespace-nowrap', r.answer === null && 'font-normal text-error-ink')}>
                {r.answer ?? 'nincs adat'} {r.answer !== null && r.unit && <span className="text-[12px] font-normal text-muted">{r.unit}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer className="mt-6 grid gap-10 text-[14px] sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <span className="h-10 border-b border-ink" />
          <span className="text-muted">Cégszerű aláírás</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="h-10 border-b border-ink" />
          <span className="text-muted">Dátum</span>
        </div>
      </footer>
    </article>
  )
}
