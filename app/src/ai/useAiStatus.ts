import { useEffect, useState } from 'react'
import { getAiStatus, resetAiStatus } from './client'
import { KEY_EVENT } from './browser'
import type { AiStatus } from './logic'

/** The AI status (null while loading or when there is no AI). */
export function useAiStatus(): AiStatus | null {
  const [st, setSt] = useState<AiStatus | null>(null)
  useEffect(() => {
    let live = true
    const load = () => void getAiStatus().then((v) => live && setSt(v))
    const changed = () => {
      resetAiStatus()
      load()
    }
    load()
    window.addEventListener(KEY_EVENT, changed)
    return () => {
      live = false
      window.removeEventListener(KEY_EVENT, changed)
    }
  }, [])
  return st
}
