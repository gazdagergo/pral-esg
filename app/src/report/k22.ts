import kerdoiv from '../engine/shared/data/kerdoiv.json'
import { FIELD_BY_ID, fieldValue } from '../store'
import type { AppState } from '../store'

/** Which report field answers which question of the 22-question supplier questionnaire. */
const FIELD_OF: Record<string, string> = {
  K01: 'P01', K02: 'P02', K03: 'E08', K04: 'E11', K05: 'G01', K06: 'G02', K07: 'V01', K08: 'H01',
  K09: 'H02', K10: 'H07', K11: 'T03', K12: 'M01', K13: 'M04', K14: 'S01', K15: 'S02', K16: 'P03',
  K17: 'J03', K18: 'J06', K19: 'P04', K20: 'C01', K21: 'P05', K22: 'P06',
}

/** Short labels, used where the full question does not fit (the export list). */
export const K22_SHORT: Record<string, string> = {
  K01: 'Írásos környezetvédelmi szabályzat', K02: 'Tanúsított környezetirányítási rendszer',
  K03: 'Teljes energiafelhasználás (MWh)', K04: 'Megújuló energia aránya (%)',
  K05: 'Scope 1 kibocsátás (t CO₂e)', K06: 'Scope 2 kibocsátás, helyalapú (t CO₂e)', K07: 'Vízkivétel (m³)',
  K08: 'Keletkezett hulladék (t)', K09: 'Ebből veszélyes (t)', K10: 'Újrahasznosítási arány (%)',
  K11: 'Védett terület 1 km-en belül', K12: 'Foglalkoztatottak száma', K13: 'Nők aránya (%)',
  K14: 'Munkabalesetek száma', K15: 'Halálos munkabalesetek', K16: 'Írásos munkavédelmi szabályzat',
  K17: 'Kollektív szerződés lefedettsége (%)', K18: 'Átlagos képzési óraszám',
  K19: 'Etikai kódex / korrupcióellenes szabályzat', K20: 'Korrupció miatti elítélés vagy bírság',
  K21: 'Visszaélés-bejelentési rendszer', K22: 'Beszállítói magatartási kódex',
}

type Raw = { id: string; terulet: string; kerdes: string; tipus: string; mertekegyseg?: string }

export type K22Row = { id: string; area: string; question: string; unit: string; field: string; answer: string | null }

/** The questionnaire as answered from the report. The answer uses the submission's precision. */
export function k22Rows(s: AppState): K22Row[] {
  return (kerdoiv.kerdesek as Raw[]).map((q) => {
    const field = FIELD_OF[q.id]
    const x = fieldValue(s, field)
    const fd = FIELD_BY_ID[field]
    let answer: string | null
    if (x === null) answer = null
    else if (q.id === 'K20') answer = (x as number) > 0 || ((fieldValue(s, 'C02') as number | null) ?? 0) > 0 ? 'Igen' : 'Nem'
    else if (typeof x === 'boolean') answer = x ? 'Igen' : 'Nem'
    else answer = x.toLocaleString('hu-HU', { maximumFractionDigits: fd?.tizedes ?? 0 })
    return { id: q.id, area: q.terulet, question: q.kerdes, unit: (q.mertekegyseg ?? '').replace('CO2', 'CO₂'), field, answer }
  })
}
