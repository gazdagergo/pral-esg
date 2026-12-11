import clsx from 'clsx'
import { HOW_TO_CONNECT, providerName, statusLine } from './logic'
import { useAiStatus } from './useAiStatus'

/** Small state line for the header; the title carries the how-to. */
export function AiBadge() {
  const st = useAiStatus()
  const on = !!st?.ai
  return (
    <span
      className="hidden h-8 items-center gap-2 px-2 text-[13px] text-muted lg:inline-flex"
      title={HOW_TO_CONNECT}
    >
      <span className={clsx('size-2 rounded-full', on ? 'bg-primary' : 'bg-faint')} aria-hidden />
      {statusLine(st)}
    </span>
  )
}

/** Longer note (Export page): the state, where the images go, and how to connect your own model. */
export function AiInfo() {
  const st = useAiStatus()
  return (
    <section className="flex flex-col gap-1 border-t border-line pt-4 text-sm">
      <h2 className="font-medium">{statusLine(st)}</h2>
      {st?.ai && (
        <p className="text-muted">
          A szkennelt képeket kiolvasásra a(z) {providerName(st)} kapja, csak az Ön jóváhagyása után. Amit az MI olvasott, az
          sárga „MI olvasta – ellenőrizze” jelzést kap.
        </p>
      )}
      <p className="text-muted">{HOW_TO_CONNECT}</p>
    </section>
  )
}
