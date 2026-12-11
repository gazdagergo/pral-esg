// FIXTURE – evidence and calculation explanations for company 01.
// Numbers are copied from the sample invoices so the inspector looks real.

export const FORMULAS: Record<string, string> = {
  E01: 'Σ havi elszámolt kWh (villanyszámlák) ÷ 1000',
  E02: 'Saját napelemes termelés − hálózatba betáplált rész',
  E03: 'Σ havi elszámolt kWh (gázszámlák, helyesbítéssel) ÷ 1000',
  E04: 'Távhő GJ × 277,78 ÷ 1000',
  E05: 'Gázolaj liter × 10,0 kWh ÷ 1000',
  E06: 'Benzin liter × 9,1 kWh ÷ 1000',
  E07: 'PB-gáz: palack × 11,5 kg × 12,8 kWh ÷ 1000',
  E08: 'E01 + E02 + E03 + E04 + E05 + E06 + E07',
  E09: 'E02 + származási garanciás zöldáram',
  E10: 'E08 − E09',
  E11: 'E09 ÷ E08 × 100',
  G01: '(földgáz kWh × 0,202 + gázolaj l × 2,66 + benzin l × 2,31 + PB) ÷ 1000',
  G02: '(hálózati kWh × 0,23 + távhő kWh × 0,18) ÷ 1000',
  G03: 'G01 + G02',
  G04: 'G03 ÷ nettó árbevétel (millió Ft)',
  T01: 'Cégadatok: telephely összterülete',
  T02: 'Cégadatok: beépített vagy burkolt terület',
  T03: 'Tulajdonosi válasz',
  V01: 'Σ negyedéves vízfogyasztás (m³)',
  H01: 'Σ átadott hulladék, tonnára váltva',
  H02: 'Σ csillaggal (*) jelölt hulladékkód',
  H03: 'H01 − H02',
  H04: 'Σ R2–R11 kezelési kód',
  H05: 'Σ R1 kezelési kód',
  H06: 'Σ D kezelési kód',
  H07: 'H04 ÷ H01 × 100',
  M01: 'Munkaviszonyban 2025.12.31-én',
  M02: 'Év végi állomány, férfi',
  M03: 'Év végi állomány, nő',
  M04: 'M03 ÷ M01 × 100',
  M05: 'Év végi állomány, határozatlan idejű',
  M06: 'Év végi állomány, határozott idejű',
  M07: 'Év végi állomány, teljes munkaidő',
  M08: 'Év végi állomány, részmunkaidő',
  M09: 'Kilépés dátuma 2025-ben',
  M10: 'M09 ÷ ((nyitó létszám + M01) ÷ 2) × 100',
  S01: 'Nyilvántartott eset ≥ 1 nap munkaképtelenséggel',
  S02: 'Halálos kimenetelű esetek',
  S03: 'Σ havi ledolgozott órák',
  S04: 'S01 ÷ S03 × 1 000 000',
  J01: 'Minden alapbér ≥ 290 800 Ft × heti óra ÷ 40',
  J02: '(férfi átl. órabér − női átl. órabér) ÷ férfi átl. órabér × 100',
  J03: 'Kollektív szerződés hatálya alatt ÷ M01 × 100',
  J04: 'Képzési órák átlaga, férfiak (év végi állomány)',
  J05: 'Képzési órák átlaga, nők (év végi állomány)',
  J06: 'Képzési órák átlaga, összesen',
  C01: 'Tulajdonosi válasz',
  C02: 'Tulajdonosi válasz',
  P01: 'Tulajdonosi válasz',
  P02: 'Tulajdonosi válasz',
  P03: 'Tulajdonosi válasz',
  P04: 'Tulajdonosi válasz',
  P05: 'Tulajdonosi válasz',
  P06: 'Tulajdonosi válasz',
}

/** which fields each field is computed from (for the "calculation chain" view) */
export const INPUTS: Record<string, string[]> = {
  E08: ['E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'E07'],
  E09: ['E02'],
  E10: ['E08', 'E09'],
  E11: ['E09', 'E08'],
  G01: ['E03', 'E05', 'E06', 'E07'],
  G02: ['E01', 'E04'],
  G03: ['G01', 'G02'],
  G04: ['G03'],
  H03: ['H01', 'H02'],
  H07: ['H04', 'H01'],
  M04: ['M03', 'M01'],
  M10: ['M09', 'M01'],
  S04: ['S01', 'S03'],
  J06: ['J04', 'J05'],
}

export interface DocLine {
  label: string
  value: string
  hl?: boolean
}

export interface Evidence {
  doc: string
  issuer: string
  docType: string
  lines?: DocLine[]
  table?: { head: string[]; rows: string[][]; hl?: number[] }
  sourceRef: string
  extracted: string
  origUnit: string
  period: string
  normalized: string
  breakdown?: { label: string; value: string; note?: string }[]
}

const elec = [
  ['Jan', '6 694'], ['Feb', '6 624'], ['Már', '6 617'], ['Ápr', '6 191'], ['Máj', '6 276'], ['Jún', '6 703'],
  ['Júl', '6 862'], ['Aug', '6 983'], ['Szep', '6 337'], ['Okt', '6 419'], ['Nov', '6 192'], ['Dec', '6 614'],
]
const gas = [
  ['Jan', '41 948'], ['Feb', '38 894'], ['Már', '34 508'], ['Ápr', '31 497'], ['Máj', '29 002'], ['Jún', '28 442'],
  ['Júl', '29 188'], ['Aug', '28 608'], ['Szep', '29 895'], ['Okt', '32 139'], ['Nov', '38 313'], ['Dec', '40 006'],
]

export const EVIDENCE: Record<string, Evidence> = {
  E01: {
    doc: '2025-06_villamos_energia_szamla.pdf',
    issuer: 'Duna-Tisza Minta Energia Zrt.',
    docType: 'Villamosenergia-számla',
    lines: [
      { label: 'Számla sorszáma', value: 'DTM-2025-0101006' },
      { label: 'Elszámolási időszak', value: '2025.06.01. – 2025.06.30.' },
      { label: 'Nyitó mérőállás', value: '247 476 kWh', hl: true },
      { label: 'Záró mérőállás', value: '254 179 kWh' },
      { label: 'Elszámolt fogyasztás', value: '6 703 kWh' },
      { label: 'Villamos energia díj', value: '6 703 kWh × 48,60 Ft' },
    ],
    sourceRef: '1. oldal · „Nyitó mérőállás” sor',
    extracted: '247 476',
    origUnit: 'kWh (mérőállás)',
    period: '2025.05.01. – 2025.05.31. (pótolt)',
    normalized: 'Május: 247 476 − 241 200 = 6 276 kWh',
    breakdown: elec.map(([m, v]) => ({ label: m, value: `${v} kWh`, note: m === 'Máj' ? 'mérőállásból' : undefined })),
  },
  E03: {
    doc: '2025-03_foldgaz_HELYESBITO_szamla.pdf',
    issuer: 'Kárpát Minta Gázszolgáltató Zrt.',
    docType: 'Helyesbítő számla (földgáz)',
    lines: [
      { label: 'Számla sorszáma', value: 'KMG-2025-H0201003' },
      { label: 'Helyesbített számla', value: 'KMG-2025-0201003' },
      { label: 'Helyesbítés oka', value: 'Téves mérőállás-rögzítés' },
      { label: 'Elszámolási időszak', value: '2025.03.01. – 2025.03.31.' },
      { label: 'Eredetileg elszámolt', value: '4 475 m³ / 42 600 kWh' },
      { label: 'Helyes mennyiség', value: '3 625 m³ / 34 508 kWh', hl: true },
      { label: 'Különbözet', value: '−850 m³ / −8 092 kWh' },
    ],
    sourceRef: '1. oldal · „Helyes mennyiség” sor',
    extracted: '34 508',
    origUnit: 'kWh',
    period: '2025.03.01. – 2025.03.31.',
    normalized: '34,508 MWh (az eredeti 42 600 kWh helyett)',
    breakdown: gas.map(([m, v]) => ({ label: m, value: `${v} kWh`, note: m === 'Már' ? 'helyesbítve' : undefined })),
  },
  V01: {
    doc: '2025-Q3_viz_csatorna_szamla.pdf',
    issuer: 'Alföldi Minta Víziközmű Zrt.',
    docType: 'Víz- és csatornaszámla',
    lines: [
      { label: 'Elszámolási időszak', value: '2025.07.01. – 2025.09.30.' },
      { label: 'Nyitó mérőállás', value: '3 236 m³' },
      { label: 'Záró mérőállás', value: '3 428 m³' },
      { label: 'Vízfogyasztás', value: '192 m³', hl: true },
    ],
    sourceRef: '1. oldal · „Vízfogyasztás” sor',
    extracted: '192',
    origUnit: 'm³',
    period: '2025. III. negyedév',
    normalized: '180 + 175 + 192 + 186 = 733 m³',
    breakdown: [
      { label: 'Q1', value: '180 m³' }, { label: 'Q2', value: '175 m³' },
      { label: 'Q3', value: '192 m³' }, { label: 'Q4', value: '186 m³' },
    ],
  },
  S01: {
    doc: 'munkabaleseti_nyilvantartas_2025.xlsx',
    issuer: 'Belső nyilvántartás',
    docType: 'Munkabaleseti nyilvántartás és eseménynapló',
    table: {
      head: ['Dátum', 'Munkakör', 'Leírás', 'Munkaképtelenség (nap)', 'Halálos'],
      rows: [['2025-03-18', 'pék', 'Égési sérülés a kemence ajtajánál (alkar)', '6', 'nem']],
      hl: [0],
    },
    sourceRef: 'Munkabalesetek munkalap · A4:E4',
    extracted: '1 eset, 6 nap',
    origUnit: 'eset',
    period: '2025',
    normalized: '1 munkabaleset (≥ 1 nap munkaképtelenség)',
  },
  H01: {
    doc: 'hulladekatadasi_igazolasok_2025.xlsx',
    issuer: 'ZöldKör Minta Hulladékkezelő Kft.',
    docType: 'Hulladékátadási igazolások összesítője',
    table: {
      head: ['Igazolás', 'Dátum', 'HAK', 'Megnevezés', 'Menny.', 'Egys.', 'Kezelés'],
      rows: [
        ['ZKM-…010001', '01-03', '02 06 01', 'Sütőipari maradék', '319', 'kg', 'R3'],
        ['ZKM-…010002', '01-03', '20 03 01', 'Vegyes települési', '579', 'kg', 'D1'],
        ['ZKM-…010003', '01-09', '15 01 02', 'Műanyag csomagolás', '123', 'kg', 'R3'],
        ['ZKM-…010004', '01-20', '02 06 01', 'Sütőipari maradék', '318', 'kg', 'R3'],
        ['ZKM-…010005', '01-26', '15 01 01', 'Papír és karton', '351', 'kg', 'R3'],
      ],
      hl: [1],
    },
    sourceRef: 'Szállítások munkalap · 56 sor',
    extracted: '56 tétel',
    origUnit: 'kg',
    period: '2025',
    normalized: '19 432 kg = 19,432 t',
  },
}
