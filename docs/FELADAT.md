# A feladat (MKIK AI hackaton, 2026.12.11) – a szervezők oldaláról

Adatcsomag: `MKIK_ESG_versenyzoi_csomag/` (README, `tamogato_anyagok/modszertan.md`,
`kimeneti_formatum/FORMATUM.md` + `mezok.json` + `ellenorzo.py`, 3 mintacég, referencia-megoldások).
Minden adat fiktív.

## Menetrend

- 18:00 csapatmunka · **21:50 a rejtett cég (04, PapírPont Nyomda Kft.) dokumentumai kiadva, 10 perc a
  végső kimenet feltöltésére** · 22:00 beadási határidő + élő bemutató · 22:30 eredményhirdetés.
- Beadás 22:00-ig: feltöltés a csapatfelületre + e-mail a katona.david@mkik.hu címre (Git-tár / teljes
  forráskód + a rejtett cég generált jelentései, legalább 5 napig elérhető megosztással). Enélkül kizárás.

## A probléma

A magyar ESG-törvény (2023. évi CVIII.) miatt a nagyvállalatok átvilágítják a beszállítóikat; uniós szinten a
KKV-k önkéntes jelentési szabványa (VSME) a vevők és bankok adatkéréseinek alapja. Az adatok ott vannak a
kisvállalkozó számláiban és nyilvántartásaiban, csak nincs, aki összegyűjtse és kiszámolja.

## Mit kell elkészíteni

Magyar nyelvű webes alkalmazás, amely egy kisvállalkozás dokumentumaiból félautomatikusan elkészíti a VSME
alapmodul szerinti jelentést és a beszállítói ESG-kérdőív kitöltött változatát, úgy, hogy minden szám
visszavezethető a forrására.

### Kötelező funkciók

1. Dokumentumfeltöltés és -kinyerés: PDF- és képformátumú számlák (áram, gáz, távhő, víz, üzemanyag), Excel.
2. Mutatószámítás a `modszertan.md` és a kiadott emissziós tényezők szerint (NEM a nyelvi modell tudásából).
3. Forráskövethetőség: minden érték mellett hivatkozás a forrásdokumentumra és a képletre.
4. Hiánypótló párbeszéd: amit a dokumentumokból nem lehet kiolvasni, azt egyszerű magyar kérdésekkel kérdezze.
   (A `tulajdonosi_valaszok.md` azt szimulálja, amit a cégvezető felelne – az eszköz NE olvassa be.)
5. Ellenőrzés és jóváhagyás: értékek láthatók és javíthatók; gyanús értékek (hiány, kiugrás, ellentmondás) jelölve.
6. Kimenetek: PDF-jelentés, kitöltött kérdőív és a beadandó gépi formátum (JSON vagy CSV, MKIK-ESG-2026).

### Bónuszok

NAV Online Számla import (tesztadat) · EFRAG VSME digitális sablon / XBRL · évről évre összehasonlítás, célok ·
fejlesztési javaslatok, támogatások · tanácsadói nézet több ügyfélhez · konfigurálható kérdőív-sablonok.

### Szándékos buktatók

Hiányzó és helyesbítő számla, szkennelt kivonat (JPG), év közben eladott jármű, eltérő mértékegységek (MJ, GJ).
A jó eszköz felismeri és a kimenetben anomáliakóddal jelzi őket.

## Kimeneti formátum

Lásd `kimeneti_formatum/FORMATUM.md` és `mezok.json` (54 mező: E01–E11, G01–G04, T01–T03, V01, H01–H07,
M01–M10, S01–S04, J01–J06, C01–C02, P01–P06). Mind az 54 kötelező; szövegként küldött szám típushiba.
Szám: helyes, ha fél egységen belül van a megadott tizedesen. Közbenső értéket nem kerekítünk.

## Értékelés (100 pont)

| Szempont | Pont |
| --- | --- |
| Számszerű pontosság – a rejtett cég kimenetének egzakt összevetése (E és G ×3 súly) | 30 |
| Forráskövethetőség és átláthatóság – szúrópróba + az anomáliák minősége | 15 |
| Használhatóság KKV-vezetőnek – érthető-e szakértelem nélkül | 20 |
| Adatvédelem, helyi futtathatóság – helyi/EU-s modell; jelzi-e, ha adat harmadik félhez kerül | 10 |
| Kódminőség, dokumentáció, telepíthetőség – tiszta gépen indul a README alapján; van teszt | 15 |
| Bónuszfunkciók, üzleti hasznosíthatóság | 10 |

## Szabályok

- Nyílt licenc (EUPL-1.2, Apache-2.0 vagy MIT).
- Egyparancsos indítás (**Docker Compose**). A nyelvi modell konfigurációval cserélhető, helyi nyílt modell is
  beköthető.
- Felület és kimenetek magyarul.
- Az eszköz jelezze, hogy MI-vel dolgozik, és hogy a kimenete nem szakértői tanácsadás.
- A rejtett cég kimenetét a saját eszközzel kell előállítani, kézi utólagos javítás nem megengedett (a zsűri a
  bemutatón ellenőrizheti).

## Megjegyzés a tervezőnek (lead)

- A 30 pont döntő része determinisztikus kódon múlik: a kinyerés (PDF-szöveg, Excel) + a módszertan szerinti
  számítás. Az LLM csak ott kell, ahol muszáj (szkennelt kép OCR, ismeretlen elrendezés), és működjön nélküle is.
- A három mintacég referencia-megoldása megvan: a számító motor tesztjei ezekhez mérhetők
  (`ellenorzo.py` ugyanazzal a szabállyal számol, mint a felület).
- 21:50-kor 10 perc van a 04-es cégre: a teljes futás legyen egy feltöltés + néhány kérdés megválaszolása.
