import { useEffect, useState } from 'react'
import { getAiStatus } from './client'
import type { AiStatus } from './logic'

/** The AI status (null while loading or when there is no AI). */
export function useAiStatus(): AiStatus | null {
  const [st, setSt] = useState<AiStatus | null>(null)
  useEffect(() => {
    let live = true
    void getAiStatus().then((v) => live && setSt(v))
    return () => {
      live = false
    }
  }, [])
  return st
}
