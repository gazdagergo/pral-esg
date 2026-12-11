import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from './ui'

type InstallEvent = Event & { prompt: () => Promise<void> }

/**
 * Landing: what the installable web app is, and where the data lives. The install button appears
 * only where the browser offers installing (Chrome, Edge); elsewhere the text says how.
 */
export function InstallInfo() {
  const [ev, setEv] = useState<InstallEvent | null>(null)
  const [installed, setInstalled] = useState(() => window.matchMedia?.('(display-mode: standalone)').matches ?? false)
  useEffect(() => {
    const offer = (e: Event) => {
      e.preventDefault()
      setEv(e as InstallEvent)
    }
    const done = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', offer)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', offer)
      window.removeEventListener('appinstalled', done)
    }
  }, [])

  return (
    <section className="grid gap-8 border-t border-line pt-10 text-[15px] leading-relaxed sm:grid-cols-3">
      <div className="flex flex-col gap-2">
        <h2 className="font-serif text-[19px] font-semibold">Telepíthető, internet nélkül is fut</h2>
        <p className="text-muted">
          Az ESG Lens webalkalmazásként telepíthető (PWA): saját ikonja és ablaka lesz, és az első megnyitás után internet nélkül is
          működik. A kamara csak a program fájljait szolgálja ki, céges adatot nem tárol.
        </p>
        {installed ? (
          <p className="text-[14px] font-medium">Telepítve, ebben az ablakban fut.</p>
        ) : ev ? (
          <Button variant="secondary" className="self-start" onClick={() => void ev.prompt().then(() => setEv(null))}>
            <Download className="size-4" /> Telepítés alkalmazásként
          </Button>
        ) : (
          <p className="text-[14px] text-muted">Telepítés: a böngésző címsorában vagy menüjében „Alkalmazás telepítése” / „Hozzáadás a kezdőképernyőhöz”.</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="font-serif text-[19px] font-semibold">Hol vannak az adatai?</h2>
        <p className="text-muted">
          Ebben a böngészőben, az Ön gépén: a beolvasott számok, a válaszai és a jelentés a böngésző tárhelyén maradnak, így bármikor
          folytathatja. Más gép vagy más böngésző nem látja. A böngészési adatok törlése vagy az „Újrakezdés” gomb mindent töröl.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <h2 className="font-serif text-[19px] font-semibold">Mikor megy ki adat?</h2>
        <p className="text-muted">
          Csak ha bekapcsolja az MI-olvasást a saját API-kulcsával, és egy szkennelt számlánál megnyomja a „Kiolvastatom MI-vel”
          gombot: akkor az az egy dokumentum az Anthropichoz kerül. Saját szerverre telepítve (Docker) ugyanez a cég gépén fut.{' '}
          <a href="/landing/index.html" className="text-primary underline">
            Részletek és telepítési módok
          </a>
        </p>
      </div>
    </section>
  )
}
