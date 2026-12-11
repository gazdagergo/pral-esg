# ESG Lens – UX/UI roast review

**Állapot:** `main` @ `99a5206` (az utolsó commit csak a pitch tourt érinti, az app képernyői változatlanok) · végigkattintva a 01-es mintacéggel (Kovászos Kenyér Kft.), 1440 px desktop és 375 px mobil nézetben, plusz a teljes `app/src/screens` és `components` kód.
**Célközönség, amihez mérek:** egy 50 körüli pékségtulajdonos, aki életében nem hallott a „Scope 2”-ről, **és** egy hackathon-zsűri, akinek 5 perc alatt kell elhinnie, hogy minden szám a papírból jön.

---

## TL;DR

A motor jó: tesztelt, böngészőben fut, felismeri a helyesbítő számlát és a hiányzó hónapot, minden számhoz forrást tart. **A UI ezt elrejti egy sablonos SaaS-dashboard mögé.** Úgy néz ki, mint bármelyik v0/Lovable-kimenet 2025-ből: Geist betű, zsályazöld, pasztell badge-ek, ikon a színes négyzetben, KPI-csempék mindenhol. Semmi nem mondja, hogy ez **számlákról, papírról, egy magyar kisvállalkozásról** szól.

A három legnagyobb gond:

1. **A kötelező PDF-jelentés valójában a böngésző nyomtatása** az Eredmények oldalról, print CSS nélkül. Kinyomtatja a fejlécet, a léptetőt, a gombokat, és forrás sincs mellette. Ez a 6. kötelező funkció, és a 3. (forráskövethetőség) is elhasal rajta.
2. **A forráskövethetőség, a termék lelke, csak hoverre látszik**, és a „bizonyíték” egy monospace szövegdump, nem maga a számla.
3. **Az „Ellenőrzés” lépés jobb felső sarkában egy „45 számított mező jóváhagyása” gomb ül**, vagyis a UI arra tanít, hogy ellenőrzés nélkül pecsételj le mindent. Ez pont a 5. kötelező funkciót ássa alá.

---

## 1. Miért ennyire „AI-os”? (a konkrét árulkodó jelek)

| # | Jel | Hol | Miért szól AI-ról |
|---|---|---|---|
| 1 | **Geist + zsályazöld (`#244B42`) + törtfehér (`#F7F8F5`)** | `index.css` | Ez a 2025-ös „ízléses AI-startup” alappaletta. Ezer landingen láttuk. |
| 2 | **Ikon színezett, lekerekített négyzetben** minden kártyán | Landing 3 lépés, Export 4 kártya, Review 4 KPI, Documents dropzone | A shadcn-sablonok legismerősebb mintája. Az ikonok (FileText, MessageSquareText, FileCheck2) semmit nem mondanak, csak díszítenek. |
| 3 | **Hero = eyebrow + kétszavas punchline + gomb + 3 oszlopos „1. lépés” kártya** | `Landing.tsx` | „ESG-jelentés. Egyszerűen.” Ez a „X. Egyszerűen.” mém. Szóról szóra sablon. |
| 4 | **KPI-csempe sorok** | Processing (5 csempe), Review (4), Results (dashboard) | Szám + apró szürke címke csempében: a generált admin felületek jele. Háromszor ugyanazt a számot mutatják három formában. |
| 5 | **`Sparkles` ✨ ikon** a „dokumentumokból töltjük ki” mellett | `Company.tsx:45` | Az „AI-varázslat” szimbóluma, pont abban a termékben, amelynek az az üzenete, hogy *nem* a nyelvi modell találja ki a számokat. Önsorsrontás. |
| 6 | **Pasztell badge-leves** | `ui.tsx` tónusai (env/soc/gov/review/error) | Minden sorban egy színes pirula („Ellenőrizendő”, „beolvasva”, „sorban”). Ha minden kiemelt, akkor semmi sem az. |
| 7 | **`fade-in` / `slide-in` minden oldalon** | `Page`, kérdéskártya, drawer | Konzerv mozgás. Képernyőkép közben félig átlátszó az oldal, demón is „töltődőnek” látszik. |
| 8 | **E / S / G betű színes négyzetben** szekciófejlécként | `Results.tsx` Section | Generált dashboard-ikonográfia, információ nélkül. |
| 9 | **Kerek pirulás léptető, pipás körökkel** | `Shell.tsx` Stepper | Default „wizard” komponens, hét lépéssel. |
| 10 | **Pipeline-színház** a feldolgozásnál | `Processing.tsx` PHASES | „Kinyerés → Egységesítés → Számítás → Ellenőrzés”, és közben a kód `cur = isDone ? 4 : pending.length ? 0 : 2`. Az „Egységesítés” fázis sosem fut, csak dísz. A „látszó munka” a generált appok tipikus kelléke. |
| 11 | **Apró, szürke szöveg mindenhol** | 75 db `text-xs` / `text-[11–13px]` a screens + components alatt | Linear-esztétika fejlesztőknek, nem egy pékségtulajdonosnak. |
| 12 | **Mezőkódok a felhasználó arcába** | `E03`, `G04`, `P01` monospace-ben minden sorban, toastban („Mentve · újraszámolva (P01)”) | Belső azonosítók. Fejlesztőnek hasznos, a felhasználónak zaj. |

**Összegezve:** a UI-nak nincs *nézőpontja*. Bármilyen B2B SaaS-ra rá lehetne húzni (CRM, HR, számlázó), és senki nem venné észre.

---

## 2. Kötelező funkciók: hogyan áll a UI (nem a motor)

| Kötelező funkció | Motor | UI | Ítélet |
|---|---|---|---|
| 1. Feltöltés és kinyerés | ✅ PDF, Excel, CSV, kép | Dropzone rendben, de a felismert anyag összecsukott `<details>` listában van. A hónapok lefedettsége **nem látszik**. | 🟡 |
| 2. Számítás a módszertan szerint | ✅ | A képlet `font-mono text-xs` fejlesztői jelöléssel (`… / 1000`), a „VSME B3” hivatkozás csak a drawerben | 🟡 |
| 3. Forráskövethetőség | ✅ minden számhoz | Csak hoverre látszik („Forrás megtekintése →” `opacity-0`), touch-on egyáltalán nem. A forrás szövegdump, nem a dokumentum. **A PDF-ben nincs forrás.** | 🔴 |
| 4. Hiánypótló párbeszéd | ✅ | Kétféle mód (Egyenként / Összes kérdés), oldalsáv nyolc kérdéssel. Szöveges kérdésnél a kompakt mód zsákutca („Egyenként nézetben töltse ki”). | 🟡 |
| 5. Ellenőrzés és jóváhagyás | ✅ anomáliák, javítás indoklással, előzmények | A tömeges jóváhagyás gombja a legerősebb CTA; négyféle nézet mutatja ugyanazt; az anomália szövege robotikus („a(z)”). | 🔴 |
| 6. Kimenetek (PDF, kérdőív, JSON) | ✅ JSON, validátor | **PDF = `window.print()` print CSS nélkül.** A kérdőív kártyáján letöltés ikon van, de csak előnézetet nyit. A kamarai azonosító egy 24 px széles mezőben bújik meg alul. | 🔴 |

---

## 3. Képernyőről képernyőre

### 3.1 Landing
- **Nincs benne bizonyíték.** A termék varázsa ez: *számla → kiemelt szám → jelentéssor*. A landing ehelyett három ikonos kártyát mutat. Egyetlen képpel (egy számlarészlet, rajta egy bekarikázott szám, és nyíl a jelentés sorára) többet mondana, mint a teljes oldal.
- „Miért kell ez?” bekezdés `text-faint` színnel (kb. 3:1 kontraszt), pedig ez a legfontosabb érv egy KKV-nak.
- Az „Újrakezdés” gomb már a landingen kint van: nincs mit újrakezdeni.

### 3.2 Vállalkozás (Company)
- **Egy teljes oldal egyetlen input miatt**, plusz egy *előre bepipált* „Rendben” checkbox a tárgyidőszakra. Teljes súrlódás, nulla érték.
- A cégnév benne van a dokumentumokban (`00_cegadatok.json`, számlafejlécek), és a kamarai azonosító a mappanévből jön. **Ezt a lépést törölni kell:** feltöltés után előtöltve kérdezzük meg.
- „Ezeket a dokumentumokból töltjük ki” szaggatott keretes chipekkel és ✨ ikonnal. Ígéret, amit a UI később sehol nem vált be látványosan.

### 3.3 Dokumentumok
- A dropzone rendben van. Viszont **a feltöltés utáni állapot a termék legjobb pillanata lehetne, és elpazaroljuk**: kategóriánként összecsukott lista, „12 fájl ›”.
- Ami itt hiányzik, az a **12 hónap × közmű naptárrács**: minden cella egy számla, a hiányzó hónap piros lyuk, a helyesbítő számla jelölve. A tulajdonos ránéz, és két másodperc alatt látja, hogy „a májusi villanyszámla hiányzik”. Ma ezt csak az Ellenőrzés lépésben, egy sárga kártyán tudja meg.
- Az „Ajánlott dokumentumok” checklist jó ötlet, de 13 px-es oldalsávba szorult.
- „A tulajdonosi válaszokat nem olvassuk be fájlból” – ez a hackathon-szabálynak szól, nem a felhasználónak. Ki kell venni.

### 3.4 Feldolgozás
- **Átfutó oldal, amin kattintani kell.** A böngészős feldolgozás másodpercek alatt kész, utána meg kell nyomni a „Hiánypótlás indítása” gombot.
- Öt KPI-csempe („Szkennelt kép: 0”, „Figyelmeztetés: 2”), hamis fázislista és egy 45 soros fájllista, amely csupa „beolvasva” badge.
- Javaslat: olvadjon bele a Dokumentumok lépésbe. A fájlok mellett soronként fusson a státusz, a végén pedig **egyetlen összefoglaló mondat**: „45 dokumentumból 54 adatot számoltunk ki. 8 kérdésünk van, és 2 dolgot nézzen meg.”

### 3.5 Hiánypótlás
- Nyolc igen/nem kérdés két nézettel, oldalsávval, progress barral, „X. kérdés / 8” badge-dzsel és mezőkód badge-dzsel. **Túl van tervezve.** Nyolc kérdésre egy jól megírt, nagy betűs, egyoszlopos űrlap a legjobb.
- A „Nem tudom” és a „Később válaszolok” különbsége nem érthető. (A „Nem tudom” azt jelenti, hogy *tudatosan* üresen marad. Ezt ki kell mondani.)
- A léptető **pipát tesz a Hiánypótlásra, miközben 0/8 a válasz.** A `visited` itt `done`-ként jelenik meg, vagyis a UI hazudik.
- A kérdések száma (8) és a Review „Hiányzó adat” száma (9) nem egyezik (a C00 kérdés két mezőt tölt ki). A felhasználó ezt hibának látja.
- A „Miért kérdezzük?” doboz jó. Ez a fajta hang kellene mindenhova.

### 3.6 Ellenőrzés
- **Négy reprezentáció ugyanarról:** 4 KPI-csempe, 2 sárga anomáliakártya, 5 fül számlálóval, csoportosított táblázat. A szem nem tudja, hova nézzen.
- A **„45 számított mező jóváhagyása”** a legerősebb gomb a képernyőn, és jobb felül ül. Ez a „lepecsételem és kész” mintát tanítja. A jóváhagyásnak a végén kellene lennie, és csak azután, hogy a figyelmet igénylő tételek elfogytak.
- Anomáliaszöveg: „Hiányzik a(z) villamosenergia-számla a(z) 2025. május időszakra.” Ez sablonból generált magyar. A helyes változat: „Nincs meg a májusi villanyszámla.”
- „Érintett: E01, E08, E10, E11, G02, G03, G04”: kódlista a felhasználónak.
- Mobilon a négy KPI-csempe a teljes első képernyőt elviszi, és a tényleges teendő csak görgetés után jön.

### 3.7 Eredmények
- Generált dashboard: E / S / G betűfejlécek, csempék, stack-bar.
- **A megjelenítési pontosság a beadandó pontossága:** „587,374 MWh”, „0,4082 tCO2e / millió Ft”, „0,000 t”. Ember nem így olvas számot. A pontos érték a JSON-ba kell, a képernyőre kerekítve: „587 MWh”.
- `tCO2e` alsó index nélkül, magyarázat nélkül. Mit jelent 127 tonna? (Pontszám nélkül is lehet érthetővé tenni: „ennek 86%-a a saját fűtésből és a járművekből jön”.)
- A stack-bar paletta monokróm zöld: a Földgáz, a Gázolaj és a Villany alig különböztethető meg. Ráadásul a színek a komponensben vannak hardcode-olva (`bg-[#5E8C7E]`).
- A „Forrás megtekintése →” csak hoverre jelenik meg. **Pont az a funkció láthatatlan, amire a zsűri pontot ad.**

### 3.8 Export
- A checklist („54 / 54 mező kitöltve”, „2 figyelmeztetés nincs átnézve”) jó minta, ezt meg kell tartani.
- Négy egyforma kártya egyforma súllyal. Melyik kell nekem? A tulajdonosnak a **PDF-jelentés és a kérdőív** kell. A JSON a kamarának / a beadáshoz kell, ezért legyen egyértelműen a „Beadás” akció. A CSV nem kötelező, menjen „További formátumok” alá.
- **„VSME-jelentés” → átdob az Eredményekre és `window.print()`**: nincs `@media print`, nincs fejléc/lábléc a jelentésen, nincs forráslista, nincs dátum, nincs aláírás, nincs módszertani megjegyzés.
- A **„Beszállítói kérdőív” kártyán letöltés ikon van, de csak előnézetet nyit.** Hazug affordancia.
- **A kamarai azonosító** (a rejtett 04-es cég beadásánál kritikus) egy `h-8 w-24` inputban ül a kártyák alatt. Demón ez az egyik legnagyobb kockázat.
- A szöveg szerint a hiányzó mezők helyére a beadandóba „0 / hamis kerül”. Ez ütközik a Hiánypótlás ígéretével („Nem írunk be helyette 0-t vagy »nem«-et”). Ha ez így marad, a felhasználónak ezt nagyon világosan látnia kell.

### 3.9 Forrás-drawer (EvidenceDrawer)
- **A legjobb képernyő, és ez is a legfejlesztőibb.** A bal oldalon monospace szövegdump, benne egy sárgán kiemelt sor. Ez nem „a számla”, hanem a számla kinyert szövege.
  → A PDF-oldalt rendereljük ki (az `unpdf`/pdf.js már függőség), és a kiemelés legyen **rajta a papíron**. Ez lenne a demó „wow” pillanata.
- 1100 px széles overlay, amely az egész oldalt eltakarja. A jobb oldalon „Képlet: `1 havi földgáz kWh (számlák, tárgyévre arányosítva) / 1000`”, „Pontosság: 3 tizedesjegy · VSME B3”, „Ettől függ (6 mező): E08 E10 E11 G01 G03 G04”.
- A „Kezelés jóváhagyása” igét nem érteni. Helyette: „Rendben, így jó” / „Javítom”.
- Az előzményekben a „Cégvezető” szerző hardcode-olva van.

---

## 4. Rendszerszintű problémák

**Információs architektúra.** Hét lépés: Vállalkozás, Dokumentumok, Feldolgozás, Hiánypótlás, Ellenőrzés, Eredmények, Export. Ebből a felhasználónak **négy** van:
1. **Papírok** (feltöltés, és közben automatikus feldolgozás),
2. **Kérdések** (ami a papírból nem derül ki),
3. **Átnézés** (a gyanús tételek, a forrásokkal),
4. **Jelentés** (az eredmények és a letöltés egy helyen; a jelentés maga az előnézet).

**Tipográfia és olvashatóság.** 13 px-es törzsszöveg, 11–12 px-es metaadat, `#8A9690` a `#F7F8F5`-ön (kb. 3:1). A célcsoport egy része olvasószemüveget hord. A törzsszöveg legyen legalább 16 px, a szekunder szöveg legalább 14 px, és legyen AA kontrasztú.

**Nyelv.** Egyszerre kétféle hang szól: udvarias „Ön” és belső zsargon („VSME-adatpont”, „anomália”, „mező”, „Scope 1+2”, „TEÁOR”). Döntés kell: **a tulajdonos nyelvén** írjunk, és a szakkifejezés csak zárójelben vagy tooltipben jelenjen meg.

**Ismételt adatvédelmi szöveg.** „A fájlok nem hagyják el a gépét” háromszor szerepel (Documents lede, Processing lede, footer). Egyszer mondjuk, de akkor erősen, ikonnal, a feltöltésnél.

**Google Fonts az adatvédelmi ígéret mellett.** Az `index.html` a `fonts.googleapis.com`-ról tölti a Geistet. Ez kis dolog, de egy olyan terméknél, amelynek a fő üzenete, hogy „semmi nem hagyja el a gépét”, minden oldalbetöltés egy külső kérés. Ha a demó helyszínén rossz a wifi, a betűtípus sem jön le. Self-hostolni kell (`@fontsource/*`).

**Hover-only affordanciák.** A forrás link, a tooltipek a stack-baron (`title=`) és a sorok kattinthatósága csak egérrel fedezhető fel.

**Csak színnel jelölt státusz.** A státuszpöttyök és a badge tónusai színnel kódolnak, ikon/alak csak részben segít.

**Tour-függőség.** A `99a5206` óta a pitch élő demó: az előadó a *valódi* appban kattint, a buborékok pedig szöveg és szelektor alapján tapadnak az elemekhez („Húzza ide a mappát”, „Kiszámolt mező”, „Miért kérdezzük”, „Helyesbítő számla”, „Teljes energiafelhasználás”, „ESG-jelentés”, „Beszállítói kérdőív”, `pre .bg-review`, `h1`). Két következménye van: (1) **a zsűri szó szerint ezeket a képernyőket látja**, nem slide-okat, ezért minden UX-hiba élőben jön elő; (2) **minden szöveg- vagy struktúraváltozás eltöri a buborékokat**, ha a `steps.js` nem frissül vele. A UI-átírásnak ezért kötelező része a tour frissítése.

---

## 5. Ami jó, és meg kell tartani

- A **motor**: tesztek, a referencia-ellenőrzés, a böngészőben futó feldolgozás, az anomáliafelismerés (helyesbítő számla, hiányzó időszak).
- A **„Nem tudom” nem válik 0-vá** a felületen. Ez szakmailag tisztességes.
- **A javításhoz indoklás kell, és van előzmény.** Ez valódi audit trail.
- **„Nem adunk ESG-pontszámot”**: becsületes pozicionálás.
- **A „Miért kérdezzük?”** magyarázat a kérdéseknél.
- **Az Export checklist** mint „indulás előtti ellenőrzés”.
- A **hu-HU számformázás**, a `tabular-nums`, a `prefers-reduced-motion` figyelembevétele, az Esc a drawerben.
- A **pitch tour előadói ablakkal**: komoly munka, csak szinkronban kell tartani.

---

## 6. Prioritás (hackathon-idővel)

| Prio | Teendő | Miért |
|---|---|---|
| P0 | Valódi, nyomtatható **jelentésoldal** (`/report` nézet + `@media print`), benne forrás és képlet minden szám mellett | 6. és 3. kötelező funkció, a zsűri ezt kapja kézbe |
| P0 | **Forrás láthatóan minden szám mellett** (nem hoverre); a drawer a PDF-oldalt mutassa, rajta a kiemeléssel | 3. kötelező funkció, ez a demó „wow” pillanata |
| P0 | A kérdőív **letölthető** legyen (PDF vagy nyomtatható); a kamarai azonosító legyen hangsúlyos | 6. kötelező funkció, beadási kockázat |
| P1 | Négy lépésre szűkítés, a Company és a Processing lépés megszüntetése | Súrlódás, mentális modell |
| P1 | Átnézés: egy lista, a gyanúsak elöl, tömeges jóváhagyás csak a végén | 5. kötelező funkció hitelessége |
| P1 | Hónaprács a feltöltés után | A termék legerősebb vizuális bizonyítéka |
| P2 | Új vizuális irány (lásd a masterpromptot), tipográfia, szóhasználat | „AI-os” érzet megszüntetése |
| P0 | A tour szinkronban tartása minden UI-változással | Élő demó: ha eltörik, a pitch törik el |
