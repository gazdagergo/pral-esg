// FIXTURE – generated from hackathon/.../mezok.json and the 01 reference solution.
// Prototype only: these stand in for calculation-engine results. Never ship reference values as runtime output.
import type { FieldDef, AnomalyDef } from '../types'

export const FIELDS: FieldDef[] = [
 {
  "id": "E01",
  "nev": "Hálózatból vételezett villamos energia",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 78.512
 },
 {
  "id": "E02",
  "nev": "Saját napelemes termelés, helyben felhasználva",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 0.0
 },
 {
  "id": "E03",
  "nev": "Földgáz",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 402.44
 },
 {
  "id": "E04",
  "nev": "Távhő",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 0.0
 },
 {
  "id": "E05",
  "nev": "Gázolaj",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 96.0685
 },
 {
  "id": "E06",
  "nev": "Benzin",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 10.353069999999999
 },
 {
  "id": "E07",
  "nev": "LPG / PB-gáz",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 0.0
 },
 {
  "id": "E08",
  "nev": "Teljes energiafelhasználás",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3 · kérdőív K03",
  "ertek": 587.37357
 },
 {
  "id": "E09",
  "nev": "Ebből megújuló",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 0.0
 },
 {
  "id": "E10",
  "nev": "Ebből nem megújuló",
  "egyseg": "MWh",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 587.37357
 },
 {
  "id": "E11",
  "nev": "Megújuló energia aránya",
  "egyseg": "%",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 3,
  "hivatkozas": "VSME B3 · kérdőív K04",
  "ertek": 0.0
 },
 {
  "id": "G01",
  "nev": "Scope 1 kibocsátás",
  "egyseg": "tCO2e",
  "tipus": "szam",
  "tizedes": 2,
  "suly": 3,
  "hivatkozas": "VSME B3 · kérdőív K05",
  "ertek": 109.475188
 },
 {
  "id": "G02",
  "nev": "Scope 2 kibocsátás (helyalapú)",
  "egyseg": "tCO2e",
  "tipus": "szam",
  "tizedes": 2,
  "suly": 3,
  "hivatkozas": "VSME B3 · kérdőív K06",
  "ertek": 18.057760000000002
 },
 {
  "id": "G03",
  "nev": "Scope 1 + 2 összesen",
  "egyseg": "tCO2e",
  "tipus": "szam",
  "tizedes": 2,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 127.532948
 },
 {
  "id": "G04",
  "nev": "ÜHG-intenzitás",
  "egyseg": "tCO2e / millió Ft árbevétel",
  "tipus": "szam",
  "tizedes": 4,
  "suly": 3,
  "hivatkozas": "VSME B3",
  "ertek": 0.4082360691421255
 },
 {
  "id": "T01",
  "nev": "Telephely összterülete",
  "egyseg": "m²",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B5",
  "ertek": 1850
 },
 {
  "id": "T02",
  "nev": "Beépített vagy burkolt terület",
  "egyseg": "m²",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B5",
  "ertek": 1420
 },
 {
  "id": "T03",
  "nev": "Telephely védett terület közelében (1 km-en belül)",
  "egyseg": "–",
  "tipus": "logikai",
  "tizedes": null,
  "suly": 1,
  "hivatkozas": "VSME B5 · kérdőív K11",
  "ertek": false
 },
 {
  "id": "V01",
  "nev": "Vízkivétel",
  "egyseg": "m³",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B6 · kérdőív K07",
  "ertek": 733
 },
 {
  "id": "H01",
  "nev": "Keletkezett hulladék összesen",
  "egyseg": "t",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 1,
  "hivatkozas": "VSME B7 · kérdőív K08",
  "ertek": 19.432
 },
 {
  "id": "H02",
  "nev": "Ebből veszélyes",
  "egyseg": "t",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 1,
  "hivatkozas": "VSME B7 · kérdőív K09",
  "ertek": 0.0
 },
 {
  "id": "H03",
  "nev": "Ebből nem veszélyes",
  "egyseg": "t",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 1,
  "hivatkozas": "VSME B7",
  "ertek": 19.432
 },
 {
  "id": "H04",
  "nev": "Újrahasznosításra átadott (R2–R11)",
  "egyseg": "t",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 1,
  "hivatkozas": "VSME B7",
  "ertek": 13.254
 },
 {
  "id": "H05",
  "nev": "Energetikai hasznosításra átadott (R1)",
  "egyseg": "t",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 1,
  "hivatkozas": "VSME B7",
  "ertek": 0.0
 },
 {
  "id": "H06",
  "nev": "Ártalmatlanított (D kódok)",
  "egyseg": "t",
  "tipus": "szam",
  "tizedes": 3,
  "suly": 1,
  "hivatkozas": "VSME B7",
  "ertek": 6.178
 },
 {
  "id": "H07",
  "nev": "Újrahasznosítási arány",
  "egyseg": "%",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 1,
  "hivatkozas": "kérdőív K10",
  "ertek": 68.20708110333472
 },
 {
  "id": "M01",
  "nev": "Létszám 2025.12.31-én",
  "egyseg": "fő",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B8 · kérdőív K12",
  "ertek": 18
 },
 {
  "id": "M02",
  "nev": "Ebből férfi",
  "egyseg": "fő",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B8",
  "ertek": 12
 },
 {
  "id": "M03",
  "nev": "Ebből nő",
  "egyseg": "fő",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B8",
  "ertek": 6
 },
 {
  "id": "M04",
  "nev": "A nők aránya",
  "egyseg": "%",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 1,
  "hivatkozas": "kérdőív K13",
  "ertek": 33.33333333333333
 },
 {
  "id": "M05",
  "nev": "Határozatlan idejű szerződéssel",
  "egyseg": "fő",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B8",
  "ertek": 14
 },
 {
  "id": "M06",
  "nev": "Határozott idejű szerződéssel",
  "egyseg": "fő",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B8",
  "ertek": 4
 },
 {
  "id": "M07",
  "nev": "Teljes munkaidős",
  "egyseg": "fő",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B8",
  "ertek": 17
 },
 {
  "id": "M08",
  "nev": "Részmunkaidős",
  "egyseg": "fő",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B8",
  "ertek": 1
 },
 {
  "id": "M09",
  "nev": "2025-ben kilépők",
  "egyseg": "fő",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B8",
  "ertek": 3
 },
 {
  "id": "M10",
  "nev": "Fluktuáció",
  "egyseg": "%",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 1,
  "hivatkozas": "VSME B8",
  "ertek": 16.216216216216218
 },
 {
  "id": "S01",
  "nev": "Munkabalesetek száma",
  "egyseg": "db",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B9 · kérdőív K14",
  "ertek": 1
 },
 {
  "id": "S02",
  "nev": "Halálos munkabalesetek",
  "egyseg": "db",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B9 · kérdőív K15",
  "ertek": 0
 },
 {
  "id": "S03",
  "nev": "Ledolgozott órák",
  "egyseg": "óra",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B9",
  "ertek": 34227
 },
 {
  "id": "S04",
  "nev": "Baleseti ráta",
  "egyseg": "eset / 1 000 000 óra",
  "tipus": "szam",
  "tizedes": 2,
  "suly": 1,
  "hivatkozas": "VSME B9",
  "ertek": 29.21670026587197
 },
 {
  "id": "J01",
  "nev": "Minden munkavállaló legalább minimálbért kap",
  "egyseg": "–",
  "tipus": "logikai",
  "tizedes": null,
  "suly": 1,
  "hivatkozas": "VSME B10",
  "ertek": true
 },
 {
  "id": "J02",
  "nev": "Nemek közötti bérszakadék",
  "egyseg": "%",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 1,
  "hivatkozas": "VSME B10",
  "ertek": 11.004482136547063
 },
 {
  "id": "J03",
  "nev": "Kollektív szerződés lefedettsége",
  "egyseg": "%",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 1,
  "hivatkozas": "VSME B10 · kérdőív K17",
  "ertek": 0.0
 },
 {
  "id": "J04",
  "nev": "Átlagos képzési óra – férfiak",
  "egyseg": "óra/fő",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 1,
  "hivatkozas": "VSME B10",
  "ertek": 15.666666666666666
 },
 {
  "id": "J05",
  "nev": "Átlagos képzési óra – nők",
  "egyseg": "óra/fő",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 1,
  "hivatkozas": "VSME B10",
  "ertek": 13.333333333333334
 },
 {
  "id": "J06",
  "nev": "Átlagos képzési óra – összesen",
  "egyseg": "óra/fő",
  "tipus": "szam",
  "tizedes": 1,
  "suly": 1,
  "hivatkozas": "kérdőív K18",
  "ertek": 14.88888888888889
 },
 {
  "id": "C01",
  "nev": "Korrupció/vesztegetés miatti elítélések",
  "egyseg": "db",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B11",
  "ertek": 0
 },
 {
  "id": "C02",
  "nev": "Korrupció/vesztegetés miatti bírságok",
  "egyseg": "Ft",
  "tipus": "egesz",
  "tizedes": 0,
  "suly": 1,
  "hivatkozas": "VSME B11",
  "ertek": 0
 },
 {
  "id": "P01",
  "nev": "Írásos környezetvédelmi szabályzat",
  "egyseg": "–",
  "tipus": "logikai",
  "tizedes": null,
  "suly": 1,
  "hivatkozas": "VSME B2 · kérdőív K01",
  "ertek": false
 },
 {
  "id": "P02",
  "nev": "ISO 14001 tanúsítás",
  "egyseg": "–",
  "tipus": "logikai",
  "tizedes": null,
  "suly": 1,
  "hivatkozas": "VSME B2 · kérdőív K02",
  "ertek": false
 },
 {
  "id": "P03",
  "nev": "Írásos munkavédelmi szabályzat",
  "egyseg": "–",
  "tipus": "logikai",
  "tizedes": null,
  "suly": 1,
  "hivatkozas": "kérdőív K16",
  "ertek": true
 },
 {
  "id": "P04",
  "nev": "Etikai kódex / korrupcióellenes szabályzat",
  "egyseg": "–",
  "tipus": "logikai",
  "tizedes": null,
  "suly": 1,
  "hivatkozas": "kérdőív K19",
  "ertek": false
 },
 {
  "id": "P05",
  "nev": "Visszaélés-bejelentési rendszer",
  "egyseg": "–",
  "tipus": "logikai",
  "tizedes": null,
  "suly": 1,
  "hivatkozas": "kérdőív K21",
  "ertek": false
 },
 {
  "id": "P06",
  "nev": "Beszállítói magatartási kódex",
  "egyseg": "–",
  "tipus": "logikai",
  "tizedes": null,
  "suly": 1,
  "hivatkozas": "kérdőív K22",
  "ertek": false
 }
]

export const ANOMALY_CODES: AnomalyDef[] = [
 {
  "kod": "HIANYZO_SZAMLA",
  "jelentes": "Egy időszak számlája hiányzik"
 },
 {
  "kod": "HELYESBITO_SZAMLA",
  "jelentes": "Helyesbítő számla – nem szabad kétszer beszámítani"
 },
 {
  "kod": "IDOSZAK_ATNYULIK",
  "jelentes": "A számla időszaka átnyúlik a tárgyéven"
 },
 {
  "kod": "KIUGRO_ERTEK",
  "jelentes": "Szokatlanul magas vagy alacsony havi érték"
 },
 {
  "kod": "SZKENNELT_DOKUMENTUM",
  "jelentes": "Csak képként elérhető dokumentum (OCR kell)"
 },
 {
  "kod": "NEM_UZEMANYAG_TETEL",
  "jelentes": "Nem üzemanyag tétel az üzemanyag-kivonaton"
 },
 {
  "kod": "FLOTTA_VALTOZAS",
  "jelentes": "Év közben megszűnt vagy új jármű"
 },
 {
  "kod": "MERTEKEGYSEG_MJ",
  "jelentes": "MJ-ban elszámolt gáz"
 },
 {
  "kod": "MERTEKEGYSEG_GJ",
  "jelentes": "GJ-ban elszámolt távhő"
 },
 {
  "kod": "MERTEKEGYSEG_TONNA",
  "jelentes": "Tonnában megadott hulladéktétel"
 },
 {
  "kod": "MERTEKEGYSEG_DARAB_KG",
  "jelentes": "Darabszámban (palack) számlázott PB-gáz"
 },
 {
  "kod": "MINIMALBER_ALATT",
  "jelentes": "Munkavállaló alapbére a minimálbér alatt"
 }
]
