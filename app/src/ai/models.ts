/**
 * The Claude models we trust to copy numbers from documents. Cheaper models are deliberately not
 * offered: a wrongly read number is worse than one typed by hand. Shared by the browser, the
 * server and the settings dialog.
 */
export const TRUSTED_MODELS = [
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', note: 'ajánlott – a legpontosabb kiolvasás' },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', note: 'minimum – gyorsabb, olcsóbb, még megbízható' },
] as const

export type TrustedModel = (typeof TRUSTED_MODELS)[number]['id']
export const DEFAULT_MODEL: TrustedModel = 'claude-opus-5-5'
export const isTrusted = (m: string): m is TrustedModel => TRUSTED_MODELS.some((x) => x.id === m)
