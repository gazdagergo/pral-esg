# Masterprompt – ESG Lens UX/UI újratervezés

> Másold be egészben egy kódoló agentnek (Claude Code stb.), a repó gyökeréből indítva.
> A háttér a `ux/01_roast_review.md` fájlban van, ezt a prompt is olvastatja.

---

## SZEREP

Senior product designer és frontend mérnök vagy egy személyben. Olyan szoftvereket terveztél már, amelyeket könyvelők, kisvállalkozók és hatósági ügyintézők használnak. Utálod a sablonos „AI-startup” felületeket. A célod, hogy egy magyar kisvállalkozás tulajdonosa (pl. egy 50 éves pék) **megértse és megbízzon benne**, és hogy egy hackathon-zsűri 5 perces élő demón **lássa**: minden szám a számlából jön.

## KONTEXTUS

- Repó: `pral-esg`. Az app az `app/` mappában van (React 19 + Vite + Tailwind v4 + TypeScript).
- A termék neve **ESG Lens**. Egy KKV 2025-ös számláiból (PDF, kép), Excel-nyilvántartásaiból és néhány kérdésre adott válaszából elkészíti a VSME-alapú ESG-jelentést, a 22 kérdéses beszállítói kérdőívet és a `MKIK-ESG-2026` beadandó JSON-t.
- **A számítási motor (`app/src/engine/`) kész és tesztelt. NE nyúlj hozzá**, legfeljebb a UI-hoz szükséges, tisztán olvasó helper-ekkel bővítheted. Minden UI-réteg a `store.tsx`-en keresztül éri el.
- A pitch **élő demó a valódi appban**: a `app/public/tour/steps.js` szöveg- és CSS-szelektorok alapján tapad a UI elemeihez (`text: 'Húzza ide a mappát'`, `'Kiszámolt mező'`, `'Miért kérdezzük'`, `'Helyesbítő számla'`, `'Teljes energiafelhasználás'`, `'ESG-jelentés'`, `'Beszállítói kérdőív'`, `target: 'pre .bg-review'`, `sel: 'h1'` stb.). A tour az `window.__ESG_LENS__` API-t is használja (`store.tsx`).
- Mielőtt bármit írsz, olvasd el ezeket: `ux/01_roast_review.md`, `app/README.md`, `app/src/store.tsx`, az összes `app/src/screens/*.tsx` és `app/src/components/*.tsx`, a `app/public/tour/steps.js`, valamint a `hackathon/MKIK_ESG_versenyzoi_csomag/tamogato_anyagok/modszertan.md` (a szakmai tartalomhoz).

### A hackathon kötelező funkciói (ezeknek a UI-ban láthatóan és demózhatóan teljesülniük kell)

1. **Dokumentumfeltöltés és -kinyerés:** PDF- és képformátumú számlák (áram, gáz, távhő, víz, üzemanyag), Excel-táblák.
2. **Mutatószámítás** a `modszertan.md` és a kiadott emissziós tényezők szerint (nem a nyelvi modell „tudásából”).
3. **Forráskövethetőség:** minden érték mellett hivatkozás a forrásdokumentumra és a képletre.
4. **Hiánypótló párbeszéd:** amit a dokumentumokból nem lehet kiolvasni, azt egyszerű magyar kérdésekkel kérdezze meg.
5. **Ellenőrzés és jóváhagyás:** az értékek láthatók és javíthatók, a gyanús értékeket (hiány, kiugrás, ellentmondás) jelzi.
6. **Kimenetek:** PDF-jelentés, kitöltött kérdőív és a beadandó gépi formátum (JSON).

---

## A FELADAT LÉNYEGE EGY MONDATBAN

**Szüntesd meg a sablonos SaaS-dashboard érzetet, és építs egy „könyvelői irat” jellegű felületet, ahol a papír (a számla) és a bizonyíték van a középpontban; négy világos lépés legyen, és egy valódi, nyomtatható jelentés.**

---

## 1. VIZUÁLIS IRÁNY: „Könyvelői irat”

A metafora: **egy rendezett iratgyűjtő a könyvelő asztalán.** Papír, tinta, kiemelő, piros ceruza a hibákra, pecsét a jóváhagyásra. Ne legyen giccses, skeuomorf vagy retró. A metaforát a színek, a tipográfia és néhány aláírás-gesztus hordozza, nem textúrák.

### 1.1 Színek (cseréld le az `index.css` `@theme` blokkját)

| Token | Érték | Használat |
|---|---|---|
| `--color-paper` | `#F5F2EA` | Oldalháttér (meleg, papírszerű, nem szürkészöld) |
| `--color-sheet` | `#FFFDF8` | „Lap”: kártyák, dokumentumfelületek |
| `--color-ink` | `#1D1C1A` | Elsődleges szöveg |
| `--color-ink-2` | `#4A4740` | Másodlagos szöveg (AA kontraszt a paperen!) |
| `--color-rule` | `#DAD4C6` | Vonalak, elválasztók (vonalas füzet) |
| `--color-blue` | `#1E3A8A` | **Golyóstoll-kék:** linkek, forráshivatkozások, elsődleges akció |
| `--color-red` | `#B42318` | **Piros ceruza:** hiány, hiba, anomália |
| `--color-red-wash` | `#FBE9E6` | Anomália háttér |
| `--color-marker` | `#FFE873` | **Szövegkiemelő:** forráskiemelés a dokumentumon, *csak* erre használd |
| `--color-stamp` | `#2E6B3F` | **Pecsétzöld:** jóváhagyva |

Szabályok:
- **Nincs pasztell badge-leves.** Állapotot elsősorban szöveg és ikon/alak jelez, színt csak a piros (baj), a pecsétzöld (kész) és a kiemelő (forrás) kap.
- Az E/S/G pillérek **nem** kapnak saját színt. A csoportosítás címsorral és sorrenddel történik.
- Diagramokhoz külön, jól elkülönülő kategóriapaletta kell (földgáz, gázolaj, villany, benzin, PB-gáz, távhő, napelem). Legyen színvak-barát, és ne a primer zöld árnyalataiból álljon. Tokenként definiáld, a komponensben ne legyen hex.

### 1.2 Tipográfia

- **UI:** `IBM Plex Sans` (teljes magyar ékezetkészlet, ő/ű).
- **Számok, kódok, kinyert dokumentumszöveg:** `IBM Plex Mono`, `tabular-nums`.
- **A jelentés címsorai és a nagy számok a jelentésben:** `Source Serif 4`. Ettől lesz „irat” érzete.
- **Self-hostolva** `@fontsource/*` csomagokkal. A Google Fonts linket töröld az `index.html`-ből. (Az üzenetünk az, hogy semmi nem hagyja el a gépet, és demón offline is működnie kell.)
- **Méretek:** törzsszöveg legalább 16 px, másodlagos legalább 14 px, a 12 px csak jogi/meta szövegnek jár. A felhasználói felületen ne legyen `text-[11px]`.
- Címsorok: nyugodt, nem óriás. Landing hero max. 48 px, oldalcím 28–32 px.

### 1.3 Formák és gesztusok

- Lekerekítés **4–6 px** (papírlap), nem 12–16 px-es „pill” kártyák.
- Kártyák helyett **lapok és vonalak**: vékony `--color-rule` elválasztók, sok fehér tér, táblázatos rend.
- **Pecsét-gesztus:** a jóváhagyott tétel mellett egy kicsi, enyhén elforgatott (−4°), körvonalas „RENDBEN” vagy „JÓVÁHAGYVA” pecsét jelenik meg pecsétzöldben. Ez az egyetlen „játékos” elem, takarékosan használd.
- **Kiemelő-gesztus:** a forrásszám a dokumentumon sárga kiemelővel jelölve, enyhén szabálytalan széllel (CSS `border-radius` variációval, nem képpel).
- **Piros ceruza:** az anomália bal oldalán 3 px piros függőleges vonal, és piros, kézírásszerűen *nem* stilizált, egyszerű szöveg.

### 1.4 TILTÓLISTA (ezek az „AI-os” jelek; egyik se maradjon)

- ❌ Ikon színes, lekerekített négyzetben dekorációként (Landing, Export, Review KPI, dropzone)
- ❌ `Sparkles` ✨ vagy bármilyen „AI-varázs” ikon és szóhasználat
- ❌ KPI-csempesorok (szám + apró szürke címke 4–5 dobozban)
- ❌ „X. Egyszerűen.” típusú kétszavas hero-punchline, eyebrow-szöveg a hero fölött
- ❌ E / S / G betű színes négyzetben
- ❌ `fade-in` / `slide-in` animáció minden oldalváltásnál (csak a drawer csúszhat be, 150 ms)
- ❌ Hamis „feldolgozási fázis” lista, amely nem a valós állapotot mutatja
- ❌ Gradiens, glassmorphism, `backdrop-blur` fejléc, árnyékfelhő
- ❌ Mezőkódok (`E03`, `G04`, `P01`) a felhasználó elsődleges nézetében. A forrásnézetben vagy egy „technikai részletek” lenyílóban maradhatnak.
- ❌ Hover-only információ (`opacity-0 group-hover:opacity-100`)
- ❌ Hazug affordancia (letöltés ikon olyan gombon, amely nem tölt le)

---

## 2. INFORMÁCIÓS ARCHITEKTÚRA: 7 lépésből 4

| Új lépés | Mi kerül bele | Mi szűnik meg |
|---|---|---|
| **1. Papírok** | Feltöltés, soronkénti élő feldolgozás, **hónaprács**, előtöltött cégadatok (név, kamarai azonosító) | `Company` és `Processing` mint külön lépés |
| **2. Kérdések** | A hiánypótló kérdések egy oldalon | Az „Egyenként / Összes” kettősség |
| **3. Átnézés** | Gyanús tételek elöl, majd minden érték forrással; javítás, jóváhagyás | A 4 KPI-csempe, az 5 fül |
| **4. Jelentés** | A jelentés *maga* az előnézet; letöltések; beadás | Külön `Results` és `Export` |

- A léptető legyen egyszerű, számozott szöveges lista (`1 Papírok · 2 Kérdések · 3 Átnézés · 4 Jelentés`). **Pipát csak akkor kapjon egy lépés, ha ténylegesen kész** (pl. minden kötelező kérdés megválaszolva vagy tudatosan „nem tudom”-ra állítva). A `visited` nem `done`.
- A `Step` típus és a `store.tsx` `go/visited` logikája ehhez igazodik. A `window.__ESG_LENS__.apply({ step })` továbbra is működjön az új lépésnevekkel, és legyen visszafelé kompatibilis alias a régi nevekre (`company`/`docs`/`processing` → `papirok`, `results`/`export` → `jelentes`), hogy a tour ne törjön.

---

## 3. KÉPERNYŐNKÉNTI SPECIFIKÁCIÓ

### 3.0 Nyitóoldal (Landing)
- **A bizonyíték legyen a hero.** Bal oldalon rövid szöveg, jobb oldalon egy élethű számlarészlet (HTML/CSS-ben, nem képként), rajta egy kiemelővel jelölt sor („Fogyasztás: 34 508 kWh”), és ebből egy vékony kék vonal vezet egy jelentéssorhoz („Földgáz · 402 MWh · forrás: 2025-03 helyesbítő számla”). Ez a termék egy képben.
- Címsor-javaslat (döntsd el, de ne punchline legyen): „A számláiból ESG-jelentés, minden szám mellett a forrásával.”
- Alatta egyetlen elsődleges gomb: **„Kezdjük a papírokkal”**. Az „Újrakezdés” gomb itt ne látszódjon.
- Egy sor a lényegről, ikonnal: „A fájlok a gépén maradnak. Semmit nem töltünk fel.”
- „Miért kérik ezt öntől?” rövid bekezdés, normál kontraszttal.

### 3.1 Papírok (Documents + Company + Processing egyben)
- Nagy dropzone (mappa vagy fájlok). Dropzone-ikon nem kell, elég a tipográfia és a szaggatott keret.
- Feltöltés után **azonnal induljon a feldolgozás** (nincs külön gomb). Minden fájlsor élő állapotot mutat: *olvasás…* → *villanyszámla, 2025. március* (felismert típus és időszak emberi nyelven).
- **HÓNAPRÁCS (kulcselem):** sorok = közmű/forrás (Villany, Földgáz, Üzemanyag, Víz, Távhő, PB-gáz), oszlopok = jan–dec. Minden cella egy kis „papírlap”:
  - megvan → sheet színű cella, kattintásra megnyílik a dokumentum,
  - hiányzik → üres cella piros szaggatott kerettel, „hiányzik” felirattal,
  - helyesbítő számla → cella sarkában jelölés („helyesbítve”),
  - negyedéves számla (víz) → négy cellát átfogó lap,
  - szkennelt kép → „kép” jelölés.
  Alatta a táblázatos nyilvántartások listája (létszám, baleset, hulladék, flotta, napelem), mindegyik mellett egy emberi összefoglaló („18 fő, 2 baleset”).
- **„Ezt olvastuk ki a papírokból”** blokk: cégnév, adószám, székhely, árbevétel, **kamarai azonosító** (a mappanévből előtöltve). Mind szerkeszthető inline mező. A kamarai azonosító a beadáshoz kell, legyen jól látható, és hiány esetén jelezze.
- A végén egyetlen összefoglaló mondat és gomb: „45 dokumentumot olvastunk be, az 54 adatból 45-öt kiszámoltunk. **8 kérdésünk van**, és **2 dolgot nézzen meg**.” → **„Jöhetnek a kérdések”**.
- Hibás fájl: inline, a sorában, „Újrapróbálás” gombbal. A többi fájl ettől halad tovább.
- Tour-kompatibilitás: maradjon meg szó szerint a „Húzza ide a mappát” szöveg és a „Kiszámolt mező” címke (vagy frissítsd a `steps.js`-t, lásd 5. fejezet).

### 3.2 Kérdések
- **Egyetlen oldal, egyoszlopos űrlap**, kérdésenként egy „lap”. Nincs módválasztó, oldalsáv vagy „X / 8” badge.
- Minden kérdésnél:
  - a kérdés 20–22 px-en, egyszerű magyarsággal,
  - **„Miért kérdezzük?”** egy sorban, mindig látható (ez a szöveg maradjon, a tour erre tapad),
  - nagy válaszgombok (min. 48 px magas): **Igen / Nem / Nem tudom**,
  - a „Nem tudom” alatt egy sor magyarázat: „Üresen marad a jelentésben, nem írunk be helyette semmit. Később pótolhatja.” Ha az export ezt mégis 0/hamis értékkel adja be, **azt írd ki őszintén**.
  - számkérdésnél nagy input mértékegységgel a mezőben, szöveges kérdésnél textarea.
- A „Később válaszolok” megszűnik: egyszerűen tovább lehet görgetni.
- Ha egy válasz új kérdést nyit (pl. korrupció „igen” → két számkérdés), az **közvetlenül alatta** jelenjen meg, finom kiemeléssel.
- Az oldal tetején egy sor: „8 kérdésből 5 megválaszolva.” Vékony progress vonal, nem vastag sáv.
- Toast **mezőkód nélkül**: „Mentve. A jelentést frissítettük.”

### 3.3 Átnézés
- **Felül: „Ezeket nézze meg” lista** (az anomáliák és a hiányok), mindegyik egy piros ceruzás sor:
  - emberi címmel: „Nincs meg a májusi villanyszámla.” / „A márciusi gázszámlát helyesbítették, a helyesbített mennyiséggel számoltunk.”
  - egy mondat arról, mit csináltunk vele, és mit kell tennie,
  - két gombbal: **„Megnézem a forrást”** (drawer) és **„Rendben, így jó”** (pecsét).
  - A „Helyesbítő számla” kifejezés maradjon benne (tour).
  - **Az anomáliaszövegeket írd át emberire.** A „a(z)” sablonok helyett a UI-rétegben, a `store.tsx`-ben vagy egy `copy.ts`-ben készüljön szövegleképezés anomáliakód szerint; az engine szövegeit ne írd át.
- **Alatta: „Minden érték”**, csoportosítva (Energia, Kibocsátás, Víz, Hulladék, Munkavállalók, Munkabiztonság, Bér és képzés, Szabályzatok). Soronként:
  - emberi név, kerekített érték mértékegységgel,
  - **mindig látható forrás-hivatkozás kék, aláhúzott szövegként**: „12 gázszámla” / „bérösszesítő.xlsx” / „Ön válaszolta”,
  - állapot ikonnal és szóval: *rendben* (pecsét) / *nézze meg* (piros) / *hiányzik* (piros, üres).
- **A tömeges jóváhagyás** („A többit átnéztem, mind rendben”) **csak a lista alján** jelenjen meg, és **csak akkor legyen aktív**, ha a felső „Ezeket nézze meg” lista üres. Másodlagos gomb legyen, ne elsődleges CTA.
- Mobilon a felső lista az első, statisztikai csempe nincs.

### 3.4 Forrásnézet (EvidenceDrawer átírása)
- **Bal oldalon a valódi dokumentum.** PDF esetén rendereld ki az oldalt canvasra (`unpdf` / pdf.js már függőség, vö. `engine/feltoltes/previews.ts`), és tegyél a megtalált szám/sor fölé **kiemelő-overlayt** (a szöveg pozícióját a pdf.js `getTextContent` itemjeinek transzformációiból számold). Ha ez időben nem fér bele, **fallback** a mostani szövegnézet, de papírszerűen tördelve (sheet háttér, Plex Mono, kiemelő a soron). A `pre .bg-review` szelektor a tour miatt maradjon meg a fallbackben, vagy frissítsd a `steps.js`-t.
- Szkennelt képnél a kép jelenjen meg.
- **Jobb oldalon, ebben a sorrendben:**
  1. Nagy érték (Source Serif), mértékegység, emberi név.
  2. **„Hogyan számoltuk”**: a képlet emberi mondatban („A 12 havi gázszámla fogyasztását összeadtuk, a 2025-re eső napok arányában, majd kWh-ból MWh-ba váltottuk.”), alatta kicsiben a gépi képlet és a módszertani hivatkozás (`modszertan.md`, VSME B3). Ez teljesíti a 3. kötelező funkciót.
  3. **Források listája**: minden dokumentum kattintható, a bal oldali nézet arra vált.
  4. Ha van anomália: piros ceruzás blokk emberi szöveggel.
  5. Akciók: **„Rendben, így jó”** (pecsét) és **„Javítom”** (érték + kötelező indoklás).
  6. **„Mire hat ez?”**: a függő értékek emberi névvel, kattinthatóan.
  7. **Előzmények**: idővonal (automatikus számítás → javítás: régi → új, indoklás, időpont).
- Szélesség max. 960 px, Esc-re és a háttérre kattintva záródik, fókuszcsapda, `aria-modal`.

### 3.5 Jelentés (Results + Export egyben)
- **A képernyő maga a jelentés**: egy A4-arányú „lap” középen, ugyanaz a komponens, amit nyomtatunk. Nincs külön dashboard.
- A jelentés felépítése:
  1. **Fejléc:** cégnév, adószám, tárgyév, készítés dátuma, „ESG Lens · VSME alapmodul”.
  2. **Összefoglaló:** 4–5 mondat emberi nyelven („2025-ben a vállalkozás 587 MWh energiát használt, ennek 69%-a földgáz. Az üvegházgáz-kibocsátás 128 tonna CO₂e, ennek 86%-a saját tüzelésből és a járművekből (Scope 1) származik…”). **Pontszám és minősítés nincs**, ezt a mostani becsületes disclaimer is kimondja; tartsd meg.
  3. **Környezet / Szociális / Irányítás** fejezetek, táblázatos sorokkal: *megnevezés · érték · mértékegység · forrás (lábjegyzetszám)*. Egy-egy egyszerű vízszintes megoszlásdiagram (energiamix, Scope 1/2, hulladékkezelés) a kategóriapalettával.
  4. **Forrásjegyzék:** számozott lábjegyzetek; minden számhoz dokumentumlista és képlet. **Ez a nyomtatott PDF-ben is ott van.** Ez teljesíti a 3. és a 6. kötelező funkciót.
  5. **Módszertani megjegyzés:** emissziós tényezők forrása, helyalapú Scope 2, a „nem tudom” válaszok listája.
  6. **Nyilatkozat- és aláírássor:** „Az adatokat átnéztem és jóváhagytam: ____ dátum ____”.
- **Kerekítés a megjelenítésben:** a képernyőn és a PDF-ben emberi pontosság (MWh egészre, t CO₂e egészre vagy 1 tizedesre, % 1 tizedesre); a **JSON a `mezok.json` szerinti pontos értéket** kapja. Ezt egy `displayFormat(field)` helper intézze, és a `fmt()` exportnál maradjon pontos.
- `CO₂e` alsó indexszel.
- **Jobb oldali vagy alsó „Letöltés és beadás” panel:**
  - **Indulás előtti ellenőrzés** (a mostani Export checklist, megtartva): mezők, nyitott figyelmeztetések, formátum, kamarai azonosító. Hiba esetén a „Pótolom” gomb a *konkrét* helyre visz.
  - **Elsődleges:** „Jelentés letöltése (PDF)”, valódi print-oldal (lásd lent). A tour az „ESG-jelentés” szövegre tapad, tartsd meg vagy frissítsd.
  - **Elsődleges:** „Kitöltött beszállítói kérdőív (PDF)”, a 22 kérdés saját nyomtatható lapon, **valóban letölthető vagy nyomtatható**. A „Beszállítói kérdőív” szöveg maradjon meg.
  - **Beadás:** „Beadandó adatfájl (JSON)” + a kamarai azonosító mező mellette, jól láthatóan + a validátor eredménye.
  - „További formátumok” lenyíló: CSV, JSON előnézet.
- **PDF megvalósítása:** külön `ReportDocument` komponens + `@media print` stílus (A4, `@page { size: A4; margin: 18mm }`, fejléc/lábléc oldalszámmal, `break-inside: avoid` a táblázatsorokon). Nyomtatáskor **csak** a jelentés lap látszik: az app shell, a léptető, a gombok és a drawer `display:none`. Nem kell külső PDF-könyvtár; a `window.print()` maradhat, de a felhasználó **ne navigálódjon el** az oldalról.

### 3.6 Shell
- Fejléc: bal oldalon a „ESG Lens” szóvédjegy (a nagyító ikon maradhat, de ne színes négyzetben), mellette a cégnév és az év. Jobb oldalon az „Újrakezdés” csak a landingen kívül, megerősítő dialógussal („Minden feltöltött adat és válasz törlődik.”).
- Nincs `backdrop-blur`. Egyszerű, paper hátterű fejléc alsó vonallal.
- A lábléc adatvédelmi szövege maradhat, de egyszer szerepeljen (a Papírok oldalon kiemelten, a láblécben halkan).

---

## 4. SZÖVEG ÉS HANG

- **Önözés**, rövid mondatok, igék. A tulajdonos nyelvén: „villanyszámla”, nem „villamosenergia-számla”; „gázfűtés”, nem „Scope 1”.
- Szakkifejezés csak zárójelben vagy tooltipben: „üvegházhatású gázok (Scope 1 + 2)”.
- Tilos: „a(z)”, „mező”, „adatpont”, „anomália” a felhasználói szövegben. (Az anomália a „figyelmeztetés” vagy „nézze meg”.)
- Hibaüzenetben mondjuk meg, mi történt és mit tegyen: „Ezt a fájlt nem tudtuk megnyitni (sérült PDF). A többi feldolgozása folytatódik. Próbálja újra, vagy töltse fel újból.”
- Minden szöveg egy helyen legyen: `app/src/copy.ts` (UI-szövegek). Az engine `strings.ts` fájljait ne írd át.

---

## 5. KORLÁTOK ÉS NEM-FUNKCIONÁLIS KÖVETELMÉNYEK

1. **Az engine-hez ne nyúlj.** A `npm test` (`cd app && npm test`) legyen zöld minden commit után, a referencia-ellenőrzéssel együtt.
2. **`npm run build` és `npm run lint` hibátlan.**
3. **A tour nem törhet el.** Minden olyan szövegnél vagy szelektornál, amelyre a `app/public/tour/steps.js` hivatkozik, két lehetőséged van: vagy szó szerint megtartod, vagy ugyanabban a commitban frissíted a `steps.js`-t. A munka végén nyisd meg a `/tour/index.html`-t, és **minden demólépésnél ellenőrizd, hogy a buborék a helyes elemre tapad.** A `window.__ESG_LENS__` API (`reset`, `apply`, `inspect`, `ensureSample`, …) maradjon működőképes.
4. **Akadálymentesség:** WCAG 2.2 AA kontraszt; minden interaktív elem billentyűzettel elérhető, látható fókuszjelzővel; állapot soha nem csak színnel jelölve; érintési célok legalább 44×44 px; `prefers-reduced-motion` tisztelve.
5. **Reszponzivitás:** 375 px mobilon is használható, a hónaprács ott vízszintesen görgethető, ragadós sorfejléccel.
6. **Teljesítmény:** a PDF-oldal renderelése lusta legyen (csak a drawer megnyitásakor), és a renderelt oldalt gyorsítótárazd.
7. **Adatvédelem:** semmilyen külső kérés (fontok self-hostolva, analitika nincs).
8. **Állapotkompatibilitás:** a `localStorage` kulcsát (`esg-lens-v2`) emeld `v3`-ra, ha a `Step` típus változik, és migráld vagy dobd el a régit, hogy ne legyen fehér képernyő.

---

## 6. MUNKASORREND (commitonként, mindegyik után teszt + build)

1. **Alapok:** design tokenek, self-hostolt fontok, új `ui.tsx` primitívek (Button, Sheet, Rule, Stamp, Marker, StatusText), `copy.ts`, `displayFormat`. A régi tónusok (`env/soc/gov/review`) kivezetése.
2. **Jelentés + print (P0):** `ReportDocument`, a `@media print` stílus, a kérdőív nyomtatható lapja, és az új Jelentés lépés a letöltés/beadás panellel. *Ez a legfontosabb, mert két kötelező funkciót teljesít.*
3. **Forrásnézet (P0):** a drawer átírása, a PDF-oldal renderelése kiemeléssel (fallbackkel), a „Hogyan számoltuk” blokk, és a mindig látható forrás-hivatkozás minden értéksorban.
4. **IA (P1):** 4 lépés, léptető valódi „kész” állapottal, a régi lépésnevek aliasai, store-migráció.
5. **Papírok (P1):** egyesített feltöltés + feldolgozás, hónaprács, „Ezt olvastuk ki” blokk a kamarai azonosítóval.
6. **Kérdések (P1)** és **Átnézés (P1)** az új specifikáció szerint, emberi anomáliaszövegekkel.
7. **Landing (P2)** a számla → jelentéssor bizonyíték-heróval.
8. **Tour szinkron + végső QA:** a teljes demó végigkattintása a 01-es mintacéggel (és a 02/03-mal is), mobil nézet, nyomtatási előnézet, billentyűzetes bejárás.

## 7. ELFOGADÁSI KRITÉRIUMOK (pipáld ki a végén, bizonyítékkal)

- [ ] A tiltólista egyetlen eleme sem fordul elő (grep: `Sparkles`, `fade-in`, `backdrop-blur`, `rounded-xl` dekorikon-dobozok, `text-[11px]`).
- [ ] Minden megjelenített számérték mellett **hover nélkül** látszik a forrás, és egy kattintással megnyílik a dokumentum a kiemeléssel.
- [ ] A „Jelentés letöltése (PDF)” nyomtatási előnézetében csak a jelentés látszik, A4-en, forrásjegyzékkel, képletekkel és oldalszámmal.
- [ ] A kitöltött 22 kérdéses kérdőív külön nyomtatható/letölthető.
- [ ] A JSON letöltése `MKIK-ESG-2026_<azonosító>.json` néven megtörténik, és a `python3 hackathon/MKIK_ESG_versenyzoi_csomag/kimeneti_formatum/ellenorzo.py <fájl> hackathon/MKIK_ESG_versenyzoi_csomag/fejlesztesi_referencia/01_Kovaszos_Kenyer_Kft_referencia.json` eredménye nem romlik a mostanihoz képest.
- [ ] A 01-es mintacégnél a Papírok oldalon a hónaprácsban látszik a hiányzó májusi villanyszámla és a márciusi helyesbítő gázszámla.
- [ ] A léptető pipája csak valóban kész lépésen jelenik meg.
- [ ] A tömeges jóváhagyás csak akkor aktív, ha nincs nyitott figyelmeztetés.
- [ ] A képernyőn kerekített értékek, a JSON-ban a `mezok.json` szerinti pontos értékek szerepelnek.
- [ ] `npm test`, `npm run build`, `npm run lint` zöld.
- [ ] A `/tour/index.html` minden demólépése a helyes elemre tapad.
- [ ] 375 px-en és billentyűzettel is végigvihető a teljes folyamat.
- [ ] A hálózati fülön nincs külső kérés.

## 8. AMIT A VÉGÉN ADJ ÁT

- Rövid changelog képernyőnként.
- Előtte/utána képernyőképek a 4 lépésről, a drawerről és a nyomtatási előnézetről (1440 px és 375 px).
- Lista a tour `steps.js` módosításairól.
- Bármi, amit szándékosan kihagytál (pl. a PDF-overlay fallbacken maradt), és hogy miért.
