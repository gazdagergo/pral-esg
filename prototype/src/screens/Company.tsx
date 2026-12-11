import { CalendarCheck2, Sparkles } from 'lucide-react'
import { Footer, Page } from '../components/Shell'
import { Button, Card } from '../components/ui'
import { useStore } from '../store'

const FROM_DOCS = ['Adószám', 'Székhely', 'TEÁOR-kód', 'Nettó árbevétel', 'Mérlegfőösszeg', 'Telephely területe']

export function Company() {
  const { s, update, go } = useStore()
  return (
    <Page title="Melyik vállalkozásról készül a jelentés?" lede="Elég a cégnév. A többi adatot a feltöltött dokumentumokból töltjük ki, és később ellenőrizheti őket.">
      <Card className="flex flex-col gap-6 p-6">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">Cégnév</span>
          <input
            id="company-name"
            autoFocus
            value={s.companyName}
            onChange={(e) => update(() => ({ companyName: e.target.value }))}
            placeholder="pl. Kovászos Kenyér Kft."
            className="h-11 rounded-lg border border-line bg-surface px-3 text-[15px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </label>

        <div className="flex items-start gap-3 rounded-lg bg-bg p-4">
          <CalendarCheck2 className="mt-0.5 size-5 text-primary" />
          <div className="flex flex-1 flex-col gap-1">
            <span className="text-sm font-medium">Tárgyidőszak: 2025. január 1. – december 31.</span>
            <span className="text-sm text-muted">Az időszakon átnyúló számláknál csak a 2025-re eső napokat számoljuk.</span>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              id="period-ok"
              type="checkbox"
              checked={s.periodConfirmed}
              onChange={(e) => update(() => ({ periodConfirmed: e.target.checked }))}
              className="size-4 accent-primary"
            />
            Rendben
          </label>
        </div>

        <div className="flex flex-col gap-3">
          <span className="flex items-center gap-2 text-sm font-medium">
            <Sparkles className="size-4 text-primary" /> Ezeket a dokumentumokból töltjük ki
          </span>
          <div className="flex flex-wrap gap-2">
            {FROM_DOCS.map((x) => (
              <span key={x} className="rounded-md border border-dashed border-line px-2.5 py-1 text-[13px] text-muted">
                {x}
              </span>
            ))}
          </div>
        </div>
      </Card>

      {s.competition && (
        <Card className="flex items-center justify-between gap-4 p-4">
          <div className="flex flex-col">
            <span className="text-sm font-medium">Versenyazonosító</span>
            <span className="text-xs text-muted">Csak a beadandó fájlba kerül, a jelentésben nem jelenik meg.</span>
          </div>
          <select
            id="comp-id"
            value={s.competitionId}
            onChange={(e) => update(() => ({ competitionId: e.target.value }))}
            className="h-9 rounded-lg border border-line bg-surface px-2 text-sm"
          >
            {['01', '02', '03', '04'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Card>
      )}

      <Footer>
        <Button variant="ghost" onClick={() => go('landing')}>Vissza</Button>
        <Button disabled={!s.companyName.trim() || !s.periodConfirmed} onClick={() => go('docs')}>
          Tovább a dokumentumokhoz
        </Button>
      </Footer>
    </Page>
  )
}
