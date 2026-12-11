import clsx from 'clsx'
import { AlertTriangle, CheckCircle2, Circle, FileSpreadsheet, FileText, FolderUp, Image, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Footer, Page } from '../components/Shell'
import { Badge, Button, Card } from '../components/ui'
import { filesFromDrop, filesFromInput } from '../engine/feltoltes/dnd'
import { kindFromWords } from '../engine/shared/convert'
import { SAMPLES, sampleFiles } from '../samples'
import { KIND_LABEL, useStore } from '../store'
import type { DocRow } from '../store'

const EXPECTED = [
  { kind: 'villamos', hint: 'havi villanyszámlák' },
  { kind: 'foldgaz', hint: 'havi gázszámlák' },
  { kind: 'uzemanyag', hint: 'üzemanyagkártya-kivonatok' },
  { kind: 'viz', hint: 'víz- és csatornaszámlák' },
  { kind: 'letszam', hint: 'bér- és létszámösszesítő' },
  { kind: 'baleset', hint: 'baleseti nyilvántartás' },
  { kind: 'hulladek', hint: 'átadási igazolások' },
  { kind: 'cegadatok', hint: 'árbevétel, telephely' },
] as const

export function DocIcon({ d, className }: { d: { name: string }; className?: string }) {
  const n = d.name.toLowerCase()
  const C = /\.(xlsx|xls|csv)$/.test(n) ? FileSpreadsheet : /\.(jpe?g|png|webp|heic|gif|bmp)$/.test(n) ? Image : FileText
  return <C className={clsx('size-4 shrink-0', className)} />
}

/** Before reading, a guess from the path; after reading, what the content said. */
const guess = (d: DocRow) => (d.kind === 'ismeretlen' && d.status === 'queued' ? kindFromWords(d.path) : d.kind)

export function Documents() {
  const { s, go, pick, toast } = useStore()
  const [drag, setDrag] = useState(false)
  const [loading, setLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const folder = useRef<HTMLInputElement>(null)

  const loadSample = async (id: string) => {
    setLoading(true)
    pick(await sampleFiles(id))
    setLoading(false)
    toast(`Mintacég betöltve: ${SAMPLES.find((x) => x.id === id)?.name}`)
  }

  const usable = s.docs.filter((d) => d.status !== 'unsupported')
  const flagged = s.docs.filter((d) => d.status === 'unsupported')
  const byCat = usable.reduce<Record<string, DocRow[]>>((acc, d) => ((acc[KIND_LABEL[guess(d)]] ??= []).push(d), acc), {})
  const kinds = new Set(usable.map(guess))

  return (
    <Page
      title="Töltse fel a 2025-ös dokumentumokat"
      lede="Húzza ide az egész mappát. A dokumentumokat a tartalmuk alapján ismerjük fel. A fájlok nem hagyják el a gépét."
    >
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={async (e) => {
          e.preventDefault()
          setDrag(false)
          pick(await filesFromDrop(e.dataTransfer))
        }}
        className={clsx(
          'flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed px-6 text-center transition-colors',
          s.docs.length ? 'py-8' : 'py-14',
          drag ? 'border-primary bg-env/50' : 'border-line bg-surface',
        )}
      >
        <span className="grid size-12 place-items-center rounded-full bg-env text-env-ink">
          <FolderUp className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <span className="text-[15px] font-medium">Húzza ide a mappát vagy a fájlokat</span>
          <span className="text-sm text-muted">PDF, Excel, CSV, JPG/PNG (beszkennelt is), JSON</span>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={() => folder.current?.click()}>
            <FolderUp className="size-4" /> Mappa kiválasztása
          </Button>
          <Button variant="ghost" onClick={() => input.current?.click()}>
            <Upload className="size-4" /> Fájlok
          </Button>
        </div>
        <input ref={input} id="file-input" type="file" multiple hidden onChange={(e) => e.target.files && pick(filesFromInput(e.target.files))} />
        <input
          ref={folder}
          id="folder-input"
          type="file"
          hidden
          webkitdirectory=""
          onChange={(e) => e.target.files && pick(filesFromInput(e.target.files))}
        />
        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line pt-4 text-[13px] text-muted">
          Nincs kéznél mappa? Mintacég:
          {SAMPLES.map((x) => (
            <Button key={x.id} size="sm" variant="ghost" disabled={loading} onClick={() => loadSample(x.id)}>
              {x.id} · {x.name}
            </Button>
          ))}
        </div>
      </div>

      {s.docs.length > 0 && (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_240px]">
          <div className="flex min-w-0 flex-col gap-4">
            {flagged.length > 0 && (
              <Card className="flex flex-col divide-y divide-line">
                {flagged.map((d) => (
                  <div key={d.id} className="flex items-start gap-3 p-4">
                    <AlertTriangle className="mt-0.5 size-4 text-review-ink" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        <span className="truncate">{d.name}</span>
                        <Badge tone="review">Nem támogatott</Badge>
                      </span>
                      <span className="text-[13px] text-muted">{d.note}</span>
                    </div>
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
                        <span className="truncate">{d.path}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </Card>
            <p className="text-xs text-faint">A tulajdonosi válaszokat nem olvassuk be fájlból: azokat a Hiánypótlás lépésben kérdezzük meg.</p>
          </div>

          <Card className="flex h-fit flex-col gap-3 p-4">
            <span className="text-[13px] font-medium">Ajánlott dokumentumok</span>
            <ul className="flex flex-col gap-2">
              {EXPECTED.map((x) => {
                const ok = kinds.has(x.kind)
                return (
                  <li key={x.kind} className="flex items-start gap-2 text-[13px]">
                    {ok ? <CheckCircle2 className="mt-0.5 size-4 text-env-ink" /> : <Circle className="mt-0.5 size-4 text-faint" />}
                    <span className="flex flex-col">
                      <span className={ok ? 'text-ink' : 'text-muted'}>{KIND_LABEL[x.kind]}</span>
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
        <Button disabled={!usable.length} onClick={() => go('processing')}>
          {usable.length} dokumentum feldolgozása
        </Button>
      </Footer>
    </Page>
  )
}
