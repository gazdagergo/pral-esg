// FIXTURE – the sample company 01 folder (Kovászos Kenyér Kft.) as a list of uploaded documents.
// Prototype only: stands in for the real upload + classification result.
import type { Doc, DocKind } from '../types'

const months = ['01', '02', '03', '04', '06', '07', '08', '09', '10', '11', '12']
const all12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']

let n = 0
const d = (name: string, path: string, kind: DocKind, category: string, observations: number, extra: Partial<Doc> = {}): Doc => ({
  id: `d${++n}`,
  name,
  path,
  kind,
  category,
  status: 'queued',
  observations,
  ...extra,
})

export function sampleDocuments(): Doc[] {
  n = 0
  return [
    d('00_cegadatok.json', '', 'json', 'Cégadatok', 6, { note: 'Árbevétel, telephely, TEÁOR' }),
    ...months.map((m) =>
      d(`2025-${m}_villamos_energia_szamla.pdf`, 'szamlak/villamos_energia/', 'pdf', 'Villamos energia', 4),
    ),
    ...all12.flatMap((m) => {
      const base = d(`2025-${m}_foldgaz_szamla.pdf`, 'szamlak/foldgaz/', 'pdf', 'Földgáz', 5)
      if (m !== '03') return [base]
      return [base, d('2025-03_foldgaz_HELYESBITO_szamla.pdf', 'szamlak/foldgaz/', 'pdf', 'Földgáz', 4, { note: 'Helyesbítő számla' })]
    }),
    ...all12.map((m) =>
      d(`2025-${m}_uzemanyagkartya_kivonat.pdf`, 'szamlak/uzemanyag/', 'pdf', 'Üzemanyag', 21, m === '07' ? { failsOnce: true } : {}),
    ),
    ...['Q1', 'Q2', 'Q3', 'Q4'].map((q) => d(`2025-${q}_viz_csatorna_szamla.pdf`, 'szamlak/viz/', 'pdf', 'Víz', 3)),
    d('berszamfejtesi_letszam_osszesito_2025.xlsx', 'hr/', 'xlsx', 'HR és bér', 24),
    d('munkabaleseti_nyilvantartas_2025.xlsx', 'hr/', 'xlsx', 'Munkabaleset', 1),
    d('hulladekatadasi_igazolasok_2025.xlsx', 'hulladek/', 'xlsx', 'Hulladék', 56),
    d('flottalista_2025.xlsx', 'flotta/', 'xlsx', 'Flotta', 6),
    d('tulajdonosi_valaszok.md', '', 'md', 'Kizárva', 0, {
      status: 'excluded',
      note: 'Tulajdonosi válaszokat nem olvasunk be fájlból. Ezeket a Hiánypótlás lépésben kérdezzük meg.',
    }),
    d('IMG_2231.HEIC', '', 'other', 'Nem támogatott', 0, {
      status: 'unsupported',
      note: 'HEIC formátum. Mentsd el JPG-ként vagy PDF-ként, és töltsd fel újra.',
    }),
  ]
}
