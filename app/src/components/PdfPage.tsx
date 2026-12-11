import { useEffect, useRef, useState } from 'react'
import { Spinner } from './ui'

type Box = { x: number; y: number; w: number; h: number }
type Rendered = { url: string; page: number; pages: number; boxes: Box[] }

const squash = (x: string) => x.replace(/[\s  ]/g, '')

/** One rendered page per file and set of needles, kept for the session. */
const cache = new Map<string, Promise<Rendered | null>>()

async function render(file: File, needles: string[]): Promise<Rendered | null> {
  try {
    const { getDocumentProxy, renderPageAsImage } = await import('unpdf')
    const bytes = new Uint8Array(await file.arrayBuffer())
    const pdf = await getDocumentProxy(bytes.slice())
    const want = needles.map(squash).filter(Boolean)
    let pageNo = 1
    let boxes: Box[] = []

    for (let p = 1; p <= pdf.numPages && want.length; p++) {
      const page = await pdf.getPage(p)
      const [x0, y0, x1, y1] = page.view
      const W = x1 - x0
      const H = y1 - y0
      const tc = await page.getTextContent()
      // group the text items into lines by their baseline
      const lines = new Map<number, { x: number; y: number; w: number; h: number; str: string }[]>()
      for (const it of tc.items) {
        if (!('str' in it) || !it.str.trim()) continue
        const t = it.transform as number[]
        const h = Math.abs(t[3]) || it.height || 10
        const item = { x: t[4] - x0, y: t[5] - y0, w: it.width, h, str: it.str }
        const key = Math.round(item.y / 2)
        const line = lines.get(key) ?? lines.get(key - 1) ?? lines.get(key + 1)
        if (line) line.push(item)
        else lines.set(key, [item])
      }
      const found: Box[] = []
      for (const items of lines.values()) {
        items.sort((a, b) => a.x - b.x)
        const text = squash(items.map((i) => i.str).join(''))
        if (!want.some((w) => text.includes(w))) continue
        const left = Math.min(...items.map((i) => i.x))
        const right = Math.max(...items.map((i) => i.x + i.w))
        const base = Math.min(...items.map((i) => i.y))
        const h = Math.max(...items.map((i) => i.h))
        const pad = 3
        found.push({ x: (left - pad) / W, y: (H - base - h * 0.9 - pad) / H, w: (right - left + pad * 2) / W, h: (h * 1.25 + pad * 2) / H })
      }
      if (found.length) {
        pageNo = p
        boxes = found
        break
      }
    }
    const url = await renderPageAsImage(pdf, pageNo, { scale: 2, toDataURL: true })
    return { url, page: pageNo, pages: pdf.numPages, boxes }
  } catch (e) {
    console.error(e)
    return null
  }
}

/**
 * The original PDF page with a highlighter over the lines the number was read from.
 * Calls onFail when the page cannot be drawn, so the caller can fall back to the text view.
 */
export function PdfPage({ file, path, needles, onFail }: { file: File; path: string; needles: string[]; onFail: () => void }) {
  const [r, setR] = useState<Rendered | null | undefined>(undefined)
  const box = useRef<HTMLDivElement>(null)
  const key = path + '|' + needles.join('|')

  useEffect(() => {
    let live = true
    setR(undefined)
    if (!cache.has(key)) cache.set(key, render(file, needles))
    void cache.get(key)!.then((x) => {
      if (!live) return
      if (!x) onFail()
      setR(x)
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  // bring the first highlight into view
  const onLoad = () => {
    const el = box.current
    const first = r?.boxes[0]
    if (el && first) el.scrollTop = Math.max(0, first.y * el.scrollHeight - 120)
  }

  if (r === undefined)
    return (
      <div className="grid h-80 place-items-center rounded-md border border-line bg-surface text-muted">
        <span className="flex items-center gap-2 text-[14px]"><Spinner /> Az eredeti oldal betöltése…</span>
      </div>
    )
  if (r === null) return null
  return (
    <div className="flex flex-col gap-1.5">
      <div ref={box} className="max-h-[62vh] overflow-auto rounded-md border border-line bg-white shadow-[0_8px_24px_-14px_#00000040]">
        <div className="relative">
          <img src={r.url} alt={`${path}, ${r.page}. oldal`} onLoad={onLoad} className="block w-full" />
          {r.boxes.map((b, i) => (
            <div
              key={i}
              data-highlight
              className="marker pointer-events-none absolute mix-blend-multiply"
              style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
            />
          ))}
        </div>
      </div>
      <span className="text-[13px] text-muted">
        {r.pages > 1 ? `${r.page}. oldal / ${r.pages} · ` : ''}
        {r.boxes.length ? 'Sárgával kiemelve, amiből számoltunk.' : 'Ezen az oldalon nem találtuk meg pontosan a számot; lásd a hivatkozást lent.'}
      </span>
    </div>
  )
}
