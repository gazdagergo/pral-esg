import clsx from 'clsx'
import { KeyRound, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Spinner } from '../components/ui'
import { getKey, getModel, hasBrowserKey, saveBrowserAi, testBrowserKey } from './browser'
import { statusLine } from './logic'
import { TRUSTED_MODELS, type TrustedModel } from './models'
import { useAiStatus } from './useAiStatus'

/** Header: the AI state as a button; it opens the "own API key" dialog. */
export function AiSettings() {
  const st = useAiStatus()
  const [open, setOpen] = useState(false)
  const [key, setKeyV] = useState('')
  const [model, setModel] = useState<TrustedModel>(getModel)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const server = !!st?.ai && !st.browser

  const show = () => {
    setKeyV(getKey())
    setModel(getModel())
    setMsg(null)
    setOpen(true)
  }
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const save = async () => {
    saveBrowserAi(key, model)
    if (!key.trim()) return setMsg({ ok: true, text: 'Kulcs törölve. Az MI ki van kapcsolva; a hiányzó számokat kérdésként kapja.' })
    setBusy(true)
    const err = await testBrowserKey()
    setBusy(false)
    setMsg(err ? { ok: false, text: err } : { ok: true, text: 'A kulcs működik, az MI-olvasás bekapcsolva.' })
  }

  return (
    <>
      <button
        onClick={show}
        className="flex h-8 items-center gap-2 rounded-lg px-2.5 text-[13px] text-muted hover:bg-ink/5 hover:text-ink"
        title="MI-olvasás (OCR) beállítása saját API-kulccsal"
      >
        <span className={clsx('size-2 rounded-full', st?.ai ? 'bg-primary' : 'bg-faint')} aria-hidden />
        <span className="hidden sm:inline">{statusLine(st)}</span>
        <span className="sm:hidden">MI</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/30 p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-title"
            className="fade-in flex w-full max-w-lg flex-col gap-4 rounded-md border border-line bg-surface p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 size-5 shrink-0 text-primary" />
              <div className="flex flex-1 flex-col gap-1.5">
                <h2 id="ai-title" className="text-lg font-semibold">
                  MI-olvasás saját API-kulccsal (nem kötelező)
                </h2>
                <p className="text-[14px] leading-relaxed text-muted">
                  Kulcs nélkül is minden működik: a szkennelt számlák és az ismeretlen formátumú számlák számait kérdésként kapja.
                  Ha a szkennelt oldalak kiolvasását (OCR) és a többi MI-funkciót használni szeretné, itt adhatja meg a saját
                  Anthropic API-kulcsát.
                </p>
                <p className="text-[14px] leading-relaxed text-muted">
                  A kulcs csak ebben a böngészőben marad. Egy dokumentum csak akkor kerül az Anthropichoz, amikor Ön a „Kiolvastatom
                  MI-vel” gombot megnyomja. Amit az MI olvas, azt a program ellenőrzi és „MI olvasta – ellenőrizze” jelzést kap.
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-ink" aria-label="Bezárás">
                <X className="size-5" />
              </button>
            </div>

            {server && (
              <p className="rounded-md bg-bg p-3 text-[14px]">
                Ezen a telepítésen a kiszolgáló saját MI-je van bekötve ({st?.model}); az itt megadott kulcs csak akkor számít, ha azt
                kikapcsolják.
              </p>
            )}

            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                void save()
              }}
            >
              <label className="flex flex-col gap-1 text-[14px] font-medium">
                Anthropic API-kulcs
                <input
                  type="password"
                  autoComplete="off"
                  value={key}
                  onChange={(e) => setKeyV(e.target.value)}
                  placeholder="sk-ant-…"
                  className="h-11 rounded-md border border-line bg-surface px-3 font-mono text-sm font-normal outline-none focus:border-primary"
                />
              </label>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-[14px] font-medium">Modell</legend>
                {TRUSTED_MODELS.map((m) => (
                  <label key={m.id} className={clsx('flex cursor-pointer items-start gap-3 rounded-md border p-3', model === m.id ? 'border-primary bg-primary/[.04]' : 'border-line')}>
                    <input type="radio" name="model" className="mt-1" checked={model === m.id} onChange={() => setModel(m.id)} />
                    <span className="flex flex-col">
                      <span className="text-[14px] font-medium">{m.name}</span>
                      <span className="text-[13px] text-muted">{m.note}</span>
                    </span>
                  </label>
                ))}
                <span className="text-[12px] leading-relaxed text-faint">
                  Olcsóbb modelleket szándékosan nem kínálunk: egy rosszul kiolvasott szám rosszabb, mint egy kézzel beírt. Egy oldal
                  kiolvasása néhány forint.
                </span>
              </fieldset>
              <div className="flex flex-wrap items-center gap-2">
                <Button disabled={busy}>
                  {busy && <Spinner className="size-4" />}
                  Mentés és próba
                </Button>
                {hasBrowserKey() && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setKeyV('')
                      saveBrowserAi('', model)
                      setMsg({ ok: true, text: 'Kulcs törölve.' })
                    }}
                  >
                    Kulcs törlése
                  </Button>
                )}
                <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer" className="ml-auto text-[13px] text-primary underline">
                  Kulcs létrehozása
                </a>
              </div>
              {msg && (
                <p role="status" className={clsx('text-[14px]', msg.ok ? 'text-primary' : 'text-error-ink')}>
                  {msg.text}
                </p>
              )}
            </form>
          </div>
        </div>
      )}
    </>
  )
}
