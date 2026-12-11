import clsx from 'clsx'
import { CheckCircle2, Download, FileJson, Play, XCircle } from 'lucide-react'
import { Badge, Button, Card, fmt, StatusBadge } from '../components/ui'
import { ANOMALY_CODES, FIELDS } from '../mocks/fields'
import { buildExport, fieldStatus, fieldValue, foundAnomalies, uiQuestions, useStore } from '../store'
import { submissionFileName } from '../engine/folyamat'
import { download, toCsv, validation } from './Export'

export function Competition() {
  const { s, update, setInspect, go } = useStore()
  const work = s.docs.filter((d) => d.status !== 'unsupported')
  const done = work.filter((d) => d.status === 'done' || d.status === 'scan').length
  const val = validation(s)
  const anomalies = foundAnomalies(s)
  const open = uiQuestions(s).filter((q) => !q.optional && !(q.id in s.answers))
  const high = FIELDS.filter((f) => f.suly === 3)

  return (
    <div className="fade-in mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Verseny mód</h1>
        <Badge tone="neutral">ceg: {s.competitionId}</Badge>
        <select
          id="comp-id-top"
          value={s.competitionId}
          onChange={(e) => update(() => ({ competitionId: e.target.value }))}
          className="h-8 rounded-lg border border-line bg-surface px-2 text-[13px]"
        >
          {['01', '02', '03', '04'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <span className="text-[13px] text-muted">Rejtett cégnél (04) pontosságot nem mutatunk – referencia nélkül nem mérhető.</span>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => { update(() => ({ competition: false })); go('docs') }}>
            <Play className="size-3.5" /> Mappa feltöltése
          </Button>
          <Button size="sm" variant="secondary" disabled={!s.processingDone} onClick={() => download(`kimenet_${s.competitionId}.csv`, toCsv(s), 'text/csv')}>
            CSV
          </Button>
          <Button size="sm" disabled={!s.processingDone} onClick={() => download(submissionFileName(s.competitionId), JSON.stringify(buildExport(s), null, 2), 'application/json')}>
            <FileJson className="size-3.5" /> JSON letöltése
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          ['Dokumentumok', `${done} / ${work.length}`],
          ['Kitöltött mezők', `${54 - val.missing.length} / 54`],
          ['Nagy súlyú (E, G)', `${high.filter((f) => fieldStatus(s, f.id) !== 'missing').length} / 15`],
          ['Nyitott kérdés', String(open.length)],
          ['Anomáliakód', String(anomalies.length)],
        ].map(([k, v]) => (
          <Card key={k} className="flex flex-col px-3 py-2">
            <span className="text-[11px] text-muted">{k}</span>
            <span className="num text-lg font-semibold">{s.processingDone || k === 'Dokumentumok' ? v : '—'}</span>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[12.5px]">
            <thead className="sticky top-0 bg-bg">
              <tr className="text-left text-[11px] text-muted">
                <th className="px-3 py-2 font-medium">Mező</th>
                <th className="px-3 py-2 font-medium">Megnevezés</th>
                <th className="px-3 py-2 text-right font-medium">Érték</th>
                <th className="px-3 py-2 font-medium">Egység</th>
                <th className="px-3 py-2 font-medium">Tizedes</th>
                <th className="px-3 py-2 font-medium">Súly</th>
                <th className="px-3 py-2 font-medium">Állapot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {FIELDS.map((f) => {
                const st = fieldStatus(s, f.id)
                return (
                  <tr key={f.id} onClick={() => setInspect(f.id)} className={clsx('cursor-pointer hover:bg-bg', f.suly === 3 && 'bg-review/25')}>
                    <td className="px-3 py-1.5 font-mono">{f.id}</td>
                    <td className="max-w-[280px] truncate px-3 py-1.5">{f.nev}</td>
                    <td className="num px-3 py-1.5 text-right font-medium">{fmt(fieldValue(s, f.id), f)}</td>
                    <td className="px-3 py-1.5 text-muted">{f.egyseg}</td>
                    <td className="num px-3 py-1.5 text-muted">{f.tizedes ?? '–'}</td>
                    <td className="num px-3 py-1.5">{f.suly === 3 ? <b>×3</b> : '×1'}</td>
                    <td className="px-3 py-1.5">{s.processingDone ? <StatusBadge status={st} /> : <span className="text-faint">—</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-2 p-4">
            <span className="text-[13px] font-medium">Nyitott tulajdonosi kérdések</span>
            {open.length === 0 && <span className="text-[13px] text-muted">Nincs nyitott kérdés.</span>}
            {open.map((q) => (
              <div key={q.id} className="flex flex-col gap-1.5 border-t border-line pt-2">
                <span className="text-[12.5px] leading-snug">{q.title}</span>
                <div className="flex flex-wrap gap-1">
                  {q.kind === 'bool' &&
                    [true, false].map((v) => (
                      <Button key={String(v)} size="sm" variant="secondary" onClick={() => update((p) => ({ answers: { ...p.answers, [q.id]: v } }))}>
                        {v ? 'Igen' : 'Nem'}
                      </Button>
                    ))}
                  {q.kind !== 'bool' && (
                    <form
                      className="flex gap-1"
                      onSubmit={(e) => {
                        e.preventDefault()
                        const raw = String(new FormData(e.currentTarget).get('v') ?? '').trim()
                        if (!raw) return
                        const n = Number(raw.replace(/\s/g, '').replace(',', '.'))
                        update((p) => ({ answers: { ...p.answers, [q.id]: q.kind === 'number' ? n : raw } }))
                      }}
                    >
                      <input name="v" className="num h-8 w-28 rounded-md border border-line px-2 text-[12px]" placeholder={q.kind === 'number' ? 'szám' : 'szöveg'} />
                      <Button size="sm" variant="secondary">OK</Button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <span className="text-[13px] font-medium">Anomáliakódok</span>
            <ul className="flex flex-col gap-1">
              {ANOMALY_CODES.map((a) => {
                const on = anomalies.includes(a.kod)
                return (
                  <li key={a.kod} className={clsx('flex items-center gap-2 text-[12px]', !on && 'text-faint')} title={a.jelentes}>
                    {on ? <CheckCircle2 className="size-3.5 text-env-ink" /> : <span className="size-3.5 rounded-full border border-line" />}
                    <code className="font-mono">{a.kod}</code>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <span className="text-[13px] font-medium">Export-ellenőrzés</span>
            {val.checks.map((c) => (
              <div key={c.label} className="flex items-start gap-2 text-[12px]">
                {c.ok ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-env-ink" /> : <XCircle className="mt-0.5 size-3.5 shrink-0 text-error-ink" />}
                <span>{c.label}</span>
              </div>
            ))}
            <Button size="sm" className="mt-2" disabled={!s.processingDone} onClick={() => download(submissionFileName(s.competitionId), JSON.stringify(buildExport(s), null, 2), 'application/json')}>
              <Download className="size-3.5" /> {submissionFileName(s.competitionId)}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  )
}
