// FIXTURE – the questions the tool would ask after processing company 01.
// Only information the documents can't provide (owner knowledge + one missing invoice).
import type { Question, ReviewItem } from '../types'

export const QUESTIONS: Question[] = [
  {
    id: 'q-may',
    kind: 'choice',
    title: 'Hiányzik a májusi villanyszámla. Hogyan pótoljuk?',
    why: 'Nélküle egy hónap áramfogyasztás kimaradna, és a villamosenergia-, a Scope 2- és az összesített kibocsátási adat is alacsonyabb lenne.',
    fields: ['E01', 'E08', 'E10', 'E11', 'G02', 'G03', 'G04'],
    assignee: 'admin',
    choices: [
      { value: 'meter', label: 'Számoljátok ki a mérőállásokból', hint: 'Áprilisi záró 241 200 kWh → júniusi nyitó 247 476 kWh = 6 276 kWh' },
      { value: 'upload', label: 'Feltöltöm a számlát', hint: 'Kérd újra a szolgáltatótól, vagy keresd meg az ügyfélportálon' },
    ],
  },
  {
    id: 'q-p01',
    kind: 'bool',
    title: 'Van írásos környezetvédelmi szabályzatuk vagy politikájuk?',
    why: 'A nagyvállalati beszállítói kérdőív első kérdése (K01). Egy egyoldalas, aláírt dokumentum is elég.',
    fields: ['P01'],
    assignee: 'ceo',
  },
  {
    id: 'q-p02',
    kind: 'bool',
    title: 'Van tanúsított környezetirányítási rendszerük, például ISO 14001?',
    why: 'Csak a tanúsított rendszer számít. Egy élelmiszer-biztonsági tanúsítvány (pl. IFS Food) nem ilyen.',
    fields: ['P02'],
    assignee: 'ceo',
  },
  {
    id: 'q-p03',
    kind: 'bool',
    title: 'Van írásos munkavédelmi szabályzatuk?',
    why: 'Ez szerepel a beszállítói kérdőívben (K16), és a munkabaleseti adatok mellé kerül.',
    fields: ['P03'],
    assignee: 'admin',
  },
  {
    id: 'q-p04',
    kind: 'bool',
    title: 'Van etikai kódexük vagy korrupcióellenes szabályzatuk?',
    why: 'Irányítási (G) kérdés a beszállítói kérdőívben (K19).',
    fields: ['P04'],
    assignee: 'ceo',
  },
  {
    id: 'q-p05',
    kind: 'bool',
    title: 'Működtetnek visszaélés-bejelentési rendszert?',
    why: 'A kérdőív rákérdez (K21). 50 fő alatt nem kötelező, a „nem” is elfogadható válasz.',
    fields: ['P05'],
    assignee: 'ceo',
  },
  {
    id: 'q-p06',
    kind: 'bool',
    title: 'Van beszállítói magatartási kódexük?',
    why: 'Azt mutatja, hogy Önök is elvárásokat támasztanak a saját beszállítóikkal szemben (K22).',
    fields: ['P06'],
    assignee: 'ceo',
  },
  {
    id: 'q-c',
    kind: 'bool',
    title: 'Volt a cégnek korrupció vagy vesztegetés miatti elítélése vagy bírsága az elmúlt 3 évben?',
    why: 'A VSME B11 adatpont. „Nem” válasz esetén 0 elítélést és 0 Ft bírságot rögzítünk.',
    fields: ['C01', 'C02'],
    assignee: 'ceo',
  },
  {
    id: 'q-t03',
    kind: 'bool',
    title: 'Van a telephelytől 1 km-en belül védett természeti terület, például Natura 2000?',
    why: 'A biodiverzitási adatpont (VSME B5). A cím alapján a térképen is ellenőrizhető.',
    hint: 'Telephely: 6000 Kecskemét, Sütőház utca 14.',
    fields: ['T03'],
    assignee: 'ceo',
  },
  {
    id: 'q-plans',
    kind: 'text',
    title: 'Milyen fenntarthatósági lépéseket terveznek a következő 1–2 évben?',
    why: 'Nem kötelező, de a VSME-jelentésben (B2) jól mutat, és a nagyvállalati partnerek kifejezetten keresik.',
    fields: [],
    assignee: 'ceo',
    optional: true,
  },
]

export const REVIEW_ITEMS: ReviewItem[] = [
  {
    id: 'r-may',
    title: 'Májusi villanyfogyasztás mérőállásokból pótolva',
    detail: 'A májusi számla hiányzik. A júniusi nyitó és az áprilisi záró mérőállás különbsége: 6 276 kWh.',
    anomaly: 'HIANYZO_SZAMLA',
    field: 'E01',
    fields: ['E01', 'E08', 'E10', 'E11', 'G02', 'G03', 'G04'],
    when: { q: 'q-may', value: 'meter' },
  },
  {
    id: 'r-gas',
    title: 'Helyesbítő földgázszámla, március',
    detail: 'Az eredeti számla 42 600 kWh-t, a helyesbítő 34 508 kWh-t tartalmaz. Csak a helyesbített mennyiséget számoltuk.',
    anomaly: 'HELYESBITO_SZAMLA',
    field: 'E03',
    fields: ['E03', 'E08', 'E10', 'E11', 'G01', 'G03', 'G04'],
  },
]
