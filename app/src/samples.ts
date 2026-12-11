// The three sample companies of the competitor pack, bundled so "Kipróbálom mintaadatokkal" works
// without a folder. The owner-answer files (.md) are left out on purpose: the app asks instead.
import type { PickedFile } from './engine/feltoltes/dnd'

const URLS = import.meta.glob('../../hackathon/MKIK_ESG_versenyzoi_csomag/mintacegek/**/*.{pdf,xlsx,json,jpg}', {
  query: '?url',
  import: 'default',
}) as Record<string, () => Promise<string>>

export const SAMPLES = [
  { id: '01', name: 'Kovászos Kenyér Kft.', what: 'pékség' },
  { id: '02', name: 'Precízfém Kft.', what: 'fémmegmunkálás' },
  { id: '03', name: 'Tiszaút Trans Kft.', what: 'közúti fuvarozás' },
]

export async function sampleFiles(id: string): Promise<PickedFile[]> {
  const entries = Object.entries(URLS).filter(([p]) => p.includes(`/mintacegek/${id}_`))
  return Promise.all(
    entries.map(async ([p, url]) => {
      const href = await url()
      const blob = await (await fetch(href)).blob()
      // path from the company folder on, e.g. "01_Kovaszos_Kenyer_Kft/szamlak/foldgaz/…pdf"
      const path = p.slice(p.indexOf('/mintacegek/') + '/mintacegek/'.length)
      const name = path.split('/').pop() as string
      return { path, file: new File([blob], name) }
    }),
  )
}
