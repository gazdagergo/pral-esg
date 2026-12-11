import clsx from 'clsx'
import { AlertCircle, Check, RefreshCw } from 'lucide-react'
import { useEffect } from 'react'
import { Footer, Page } from '../components/Shell'
import { Badge, Button, Card, Spinner } from '../components/ui'
import { FIELDS } from '../mocks/fields'
import { activeReviews, fieldStatus, KIND_LABEL, uiQuestions, useStore } from '../store'
import { DocIcon } from './Documents'
import { AiPanel } from '../ai/AiPanel'

const PHASES = [
  { label: 'Kinyerés', text: 'Szöveg és táblázatsorok a PDF-ekből és Excelekből, a fájlok felismerése tartalom alapján' },
  { label: 'Egységesítés', text: 'MJ → kWh, GJ → kWh, kg → t, palack → kg, időszak-arányosítás' },
  { label: 'Számítás', text: 'Mind az 54 VSME-adatpont kiszámolása, minden szám mellett a forrásával' },
  { label: 'Ellenőrzés', text: 'Hiányzó és helyesbítő számlák, kiugró értékek, flottaváltozás keresése' },
]

export function Processing() {
  const { s, go, processAll, retry, report } = useStore()
  const work = s.docs.filter((d) => d.status !== 'unsupported')
  const pending = work.filter((d) => d.status === 'queued' || d.status === 'processing')
  const failed = work.filter((d) => d.status === 'failed')
  const read = work.filter((d) => d.status === 'done' || d.status === 'scan')

  // start reading when the page opens with unread files
  useEffect(() => {
    if (!s.processingDone && work.some((d) => d.status === 'queued')) void processAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const isDone = s.processingDone && !!report
  const cur = isDone ? 4 : pending.length ? 0 : 2
  const known = isDone ? FIELDS.filter((f) => fieldStatus(s, f.id) !== 'missing').length : 0
  const questions = isDone ? uiQuestions(s).filter((q) => !q.optional && !(q.id in s.answers)).length : 0
  const reviews = isDone ? activeReviews(s).length : 0

  return (
    <Page
      wide
      title={isDone ? 'Feldolgozás kész' : 'Dokumentumok feldolgozása'}
      lede={
        isDone
          ? 'A dokumentumokból kiszámolható mezőket kiszámoltuk. Ami hiányzik, azt most megkérdezzük.'
          : 'A fájlokat a böngészőben olvassuk, nem töltjük fel sehova. Egy hibás fájl nem állítja meg a többit.'
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ['Beolvasott dokumentum', `${read.length} / ${work.length}`],
          ['Szkennelt kép', String(work.filter((d) => d.status === 'scan').length)],
          ['Kiszámolt mező', isDone ? `${known} / 54` : '—'],
          ['Nyitott kérdés', isDone ? String(questions) : '—'],
          ['Figyelmeztetés', isDone ? String(reviews) : '—'],
        ].map(([k, v]) => (
          <Card key={k} className="flex flex-col gap-1 p-4">
            <span className="text-xs text-muted">{k}</span>
            <span className="num text-2xl font-semibold tracking-tight">{v}</span>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="flex h-fit flex-col p-2">
          {PHASES.map((p, i) => {
            const st = i < cur ? 'done' : i === cur || (cur === 0 && i === 0) ? 'run' : 'wait'
            return (
              <div key={p.label} className={clsx('flex gap-3 rounded-lg p-3', st === 'run' && 'bg-bg')}>
                <span
                  className={clsx(
                    'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full',
                    st === 'done' && 'bg-primary text-white',
                    st === 'run' && 'text-primary',
                    st === 'wait' && 'border border-line',
                  )}
                >
                  {st === 'done' ? <Check className="size-3.5" strokeWidth={3} /> : st === 'run' ? <Spinner /> : null}
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className={clsx('text-sm font-medium', st === 'wait' && 'text-faint')}>{p.label}</span>
                  <span className="text-xs leading-relaxed text-muted">{p.text}</span>
                </div>
              </div>
            )
          })}
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          {failed.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-error-ink/25 bg-error p-4 text-error-ink">
              <AlertCircle className="size-5" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{d.name}</span>
                <span className="text-[13px]">{d.note} A többi dokumentum feldolgozása folytatódik.</span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => retry(d.id)}>
                <RefreshCw className="size-3.5" /> Újrapróbálás
              </Button>
            </div>
          ))}
          <AiPanel />
          <Card className="max-h-[420px] overflow-auto">
            <ul className="divide-y divide-line">
              {work.map((d) => (
                <li key={d.id} className="flex items-center gap-3 px-4 py-2 text-[13px]">
                  <DocIcon d={d} className="text-faint" />
                  <span className="min-w-0 flex-1 truncate">{d.path}</span>
                  <span className="hidden text-xs text-faint sm:inline">{d.status === 'queued' ? '' : KIND_LABEL[d.kind]}</span>
                  {d.status === 'done' && <Badge tone="env">beolvasva</Badge>}
                  {d.status === 'scan' && <Badge tone="review">kép</Badge>}
                  {d.status === 'processing' && <Badge tone="neutral"><Spinner className="size-3" /> olvasás</Badge>}
                  {d.status === 'queued' && <Badge tone="neutral">sorban</Badge>}
                  {d.status === 'failed' && <Badge tone="error">hiba</Badge>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Footer>
        <Button variant="ghost" onClick={() => go('docs')}>Vissza</Button>
        <Button disabled={!isDone} onClick={() => go('questions')}>
          Hiánypótlás indítása
        </Button>
      </Footer>
    </Page>
  )
}
