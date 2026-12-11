import { useState } from 'react'
import { Button, Card } from '../components/ui'
import { giveConsent, hasConsent } from './client'
import { aiTargets, providerName } from './logic'
import { useAiStatus } from './useAiStatus'
import { currentFiles, useStore } from '../store'

/**
 * Processing page: offers the model for scanned (non-fuel) invoices and unreadable invoice texts.
 * Hidden without a model or without such files. After the one-time consent it also runs by itself.
 */
export function AiPanel() {
  const st = useAiStatus()
  const { runAi, aiBusy, files } = useStore()
  const [result, setResult] = useState<{ read: number; tried: number } | null>(null)
  if (!st?.ai) return null
  const targets = aiTargets(currentFiles().length ? currentFiles() : files)
  // With the one-time consent given the model already ran by itself while the files were read.
  if (!aiBusy && !result && (!targets.length || hasConsent(st))) return null

  const go = async () => {
    giveConsent(st)
    setResult(await runAi())
  }

  return (
    <Card className="flex flex-col gap-2 p-4">
      <h2 className="text-sm font-medium">Szkennelt és olvashatatlan számlák</h2>
      {aiBusy && (
        <p role="status" className="text-sm text-muted">
          Az MI olvassa a számlákat…
        </p>
      )}
      {!aiBusy && result && (
        <p role="status" className="text-sm">
          {result.read} / {result.tried} számlát sikerült kiolvasni. Ami nem sikerült, azt a következő lépésben kézzel kérdezzük.
          Az MI által olvasottak „MI olvasta – ellenőrizze” jelzést kapnak.
        </p>
      )}
      {!aiBusy && !result && (
        <>
          <p className="text-sm text-muted">
            {targets.length} számlát nem tudtunk szabályokkal kiolvasni. {hasConsent(st) ? '' : `A kép, illetve a szöveg a(z) ${providerName(st)} szolgáltatóhoz kerül${st.local ? ', de a gépén marad' : ''}. `}
            Mehet?
          </p>
          <Button className="h-11 self-start" onClick={() => void go()}>
            Kiolvastatom MI-vel
          </Button>
        </>
      )}
    </Card>
  )
}
