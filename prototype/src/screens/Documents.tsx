import clsx from 'clsx'
import { AlertTriangle, Ban, CheckCircle2, Circle, FileSpreadsheet, FileText, FolderUp, Image, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Badge, Button, Card } from '../components/ui'
import { sampleDocuments } from '../mocks/documents'
import { useStore } from '../store'
import type { Doc } from '../types'

const EXPECTED = [
  { cat: 'Villamos energia', hint: 'havi villanyszámlák' },
  { cat: 'Földgáz', hint: 'havi gázszámlák' },
  { cat: 'Üzemanyag', hint: 'üzemanyagkártya-kivonatok' },
  { cat: 'Víz', hint: 'víz- és csatornaszámlák' },
  { cat: 'HR és bér', hint: 'bér- és létszámösszesítő' },
  { cat: 'Munkabaleset', hint: 'baleseti nyilvántartás' },
  { cat: 'Hulladék', hint: 'átadási igazolások' },
  { cat: 'Cégadatok', hint: 'árbevétel, telephely' },
]

export function DocIcon({ d, className }: { d: Doc; className?: string }) {
  const C = d.kind === 'xlsx' ? FileSpreadsheet : d.kind === 'jpg' || d.kind === 'other' ? Image : FileText
  return <C className={clsx('size-4 shrink-0', className)} />
}

export function Documents() {
  const { s, update, go, toast } = useStore()
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const addFiles = (count: number) => {
    const docs = sampleDocuments()
    update(() => ({ docs, processingDone: false }))
    toast(count ? `Prototípus: a(z) ${count} fájl helyett a mintacég ${docs.length} fájlját töltöttük be` : 'Mintadokumentumok betöltve')
  }
  const remove = (id: string) => update((p) => ({ docs: p.docs.filter((d) => d.id !== id) }))

  const usable = s.docs.filter((d) => d.status !== 'excluded' && d.status !== 'unsupported')
  const flagged = s.docs.filter((d) => d.status === 'excluded' || d.status === 'unsupported')
  const byCat = usable.reduce<Record<string, Doc[]>>((acc, d) => ((acc[d.category] ??= []).push(d), acc), {})

  return (
    <Page
      title="Töltse fel a 2025-ös dokumentumokat"
      lede="Húzza ide az egész mappát vagy ZIP-fájlt. A dokumentumokat automatikusan felismerjük és kategorizáljuk."
    >
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          addFiles(e.dataTransfer.files.length)
        }}
        className={clsx(
          'flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed px-6 text-center transition-colors',
          s.docs.length ? 'py-8' : 'py-16',
          drag ? 'border-primary bg-env/50' : 'border-line bg-surface',
        )}
      >
        <span className="grid size-12 place-items-center rounded-full bg-env text-env-ink">
          <FolderUp className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <span className="text-[15px] font-medium">Húzza ide a fájlokat, mappát vagy ZIP-et</span>
          <span className="text-sm text-muted">PDF, JPG/PNG (beszkennelt is), Excel · egyszerre akár több száz fájl</span>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={() => input.current?.click()}>
            <Upload className="size-4" /> Fájlok kiválasztása
          </Button>
          {!s.docs.length && (
            <Button variant="ghost" onClick={() => addFiles(0)}>
              Mintadokumentumok használata
            </Button>
          )}
        </div>
        <input ref={input} id="file-input" type="file" multiple hidden onChange={(e) => addFiles(e.target.files?.length ?? 0)} />
      </div>

      {s.docs.length > 0 && (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_240px]">
          <div className="flex min-w-0 flex-col gap-4">
            {flagged.length > 0 && (
              <Card className="flex flex-col divide-y divide-line">
                {flagged.map((d) => (
                  <div key={d.id} className="flex items-start gap-3 p-4">
                    {d.status === 'excluded' ? <Ban className="mt-0.5 size-4 text-muted" /> : <AlertTriangle className="mt-0.5 size-4 text-review-ink" />}
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        <span className="truncate">{d.name}</span>
                        <Badge tone={d.status === 'excluded' ? 'neutral' : 'review'}>{d.status === 'excluded' ? 'Kizárva' : 'Nem támogatott'}</Badge>
                      </span>
                      <span className="text-[13px] text-muted">{d.note}</span>
                    </div>
                    <button onClick={() => remove(d.id)} className="rounded p-1 text-faint hover:bg-ink/5 hover:text-ink" aria-label="Eltávolítás">
                      <X className="size-4" />
                    </button>
                  </div>
                ))}
              </Card>
            )}
            <Card className="divide-y divide-line">
              {Object.entries(byCat).map(([cat, docs]) => (
                <details key={cat} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-bg">
                    <span className="flex-1 text-sm font-medium">{cat}</span>
                    <span className="num text-[13px] text-muted">{docs.length} fájl</span>
                    <span className="text-faint transition-transform group-open:rotate-90">›</span>
                  </summary>
                  <ul className="flex flex-col pb-2">
                    {docs.map((d) => (
                      <li key={d.id} className="flex items-center gap-3 px-4 py-1.5 pl-6 text-[13px] text-muted">
                        <DocIcon d={d} />
                        <span className="truncate">{d.name}</span>
                        {d.note && <Badge tone="review">{d.note}</Badge>}
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </Card>
          </div>

          <Card className="flex h-fit flex-col gap-3 p-4">
            <span className="text-[13px] font-medium">Ajánlott dokumentumok</span>
            <ul className="flex flex-col gap-2">
              {EXPECTED.map((x) => {
                const ok = !!byCat[x.cat]
                return (
                  <li key={x.cat} className="flex items-start gap-2 text-[13px]">
                    {ok ? <CheckCircle2 className="mt-0.5 size-4 text-env-ink" /> : <Circle className="mt-0.5 size-4 text-faint" />}
                    <span className="flex flex-col">
                      <span className={ok ? 'text-ink' : 'text-muted'}>{x.cat}</span>
                      <span className="text-xs text-faint">{x.hint}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
            <p className="border-t border-line pt-3 text-xs text-muted">Ha van: távhő, napelem-kimutatás, PB-gáz számla.</p>
          </Card>
        </div>
      )}

      <Footer>
        <Button variant="ghost" onClick={() => go('company')}>Vissza</Button>
        <Button
          disabled={!usable.length}
          onClick={() => go('processing')}
        >
          {usable.length} dokumentum feldolgozása
        </Button>
      </Footer>
    </Page>
  )
}
