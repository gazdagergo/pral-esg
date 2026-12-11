# Terv – ESG-jelentés egy mappából (MKIK AI hackaton, 2026.12.11)

> **Vezérelv (Zsombor):** pici KKV-knak szól, erős IT-háttér nélkül. Nagyon egyszerű eszköz:
> egy böngészőablak, nincs fiók, nincs beállítás, nincs szakszó a felületen. A felhasználó egy
> mappát húz be, kérdésekre igen/nem-mel felel, és letölti a jelentést. A Docker Compose csak a
> zsűri/tanácsadó telepítéséhez kell; a KKV-vezető ebből semmit nem lát. Minden kártyánál ez
> dönt: ha valami bonyolítja a felhasználó dolgát, kimarad.

## 1. A választott ötlet

**„A” kombináció: szabályos számoló + lámpa-pult + „Honnan?” lenyíló.** A cégvezető behúzza
a 2025-ös mappáját. A program a PDF-ekből és az Excelekből kiolvassa a számokat, és a
`modszertan.md` szerint kiszámolja mind az 54 mezőt. Ez szabályos kód, nem nyelvi modell. A fő
képernyő egy lámpa-pult. Piros: a gép kérdez (igen/nem, néhány szám). Sárga: gyanús dolog
(hiányzó vagy helyesbítő számla, eladott jármű, AdBlue a kivonaton, MJ/GJ). Zöld: kész érték.
Minden zöld érték mellett van egy „Honnan?” gomb: képlet + fájl + a számla sora. A végén
letölthető a PDF-jelentés, a kitöltött kérdőív és a beadandó JSON.

**Miért ez:** a pontok 65%-a három szempontból jön: pontosság (30), használhatóság (20) és
forrás (15). Ez a terv mindhármat MI nélkül is hozza. Az adatvédelem (10) is jó: a fájlok a
böngészőben dolgozódnak fel, a modell csak a szkennelt képhez kell, és előtte a felület
megkérdezi, kiküldheti-e. A 21:50-es futás így ennyi: egy mappa feltöltése, kb. 10 válasz, egy
letöltés.

## 2. Kihagyva, és a demó-történet

A többi ötlet a `docs/OTLETEK.md`-ben van. Kimarad a csevegőablak, a helyi modell kötelező
letöltése és a több ügyfeles tanácsadói nézet.

**Demó-történet:** Anna, a (kitalált) Tiszaút Trans Kft. ügyvezetője 60 mp alatt behúzza a
2025-ös mappát. Megválaszol 9 igen/nem kérdést, és begépeli a szkennelt augusztusi kivonat két
számát. Elolvassa a sárga figyelmeztetést az eladott vontatóról, a Scope 1 mellett megnyitja a
„Honnan?”-t, aztán letölti a jelentést és a beadandó fájlt.

## Két döntés, ami minden kártyára érvényes

- **Új csomagok (Zsombor jóváhagyása kell, a vezető kéri):**
  - `unpdf`: PDF-ből szöveg, böngészőben és Node-ban is fut, MIT licenc.
  - `read-excel-file`: Excel (.xlsx) sorai. Böngészőben `read-excel-file`, Node-ban
    `read-excel-file/node`. MIT licenc.
  - Indok: kötelező a PDF- és Excel-kinyerés, ez a két legkisebb csomag, ami megoldja.
    Tartalék, ha a `read-excel-file` nem megy: `exceljs`.
  - A PDF-jelentéshez nem kell csomag: nyomtatható oldal, „Mentés PDF-be”.
- **A számolás tiszta függvény szövegen és táblázatsorokon.** A bájtokból szöveget és sorokat
  egyetlen közös fájl csinál (`convert.ts`, 0. kártya). A számoló kártyák csak szöveget és
  sorokat kapnak, ezért gyorsan tesztelhetők. **Kerekítés:** a JSON-ba kerekítés nélküli számot
  írunk (a formátum megengedi), az `egesz` mezőket egész számra kerekítjük, a felület kerekítve
  mutat.

## 3. 0. kártya – váz (egy Építő, haiku, ≤10 perc, a többi előtt)

Logika nincs benne, csak a helyek és a szerződés (típusok, üres függvények).

1. **Takarítás:** a jegyzet-demó törlése (`src/lib/notes.ts` és a tesztje, a `demo.*`
   szövegek). Commitolja a `MKIK_ESG_versenyzoi_csomag/` mappát és a `docs/FELADAT.md`-t (minden
   adat fiktív, a tesztek és a demó ebből dolgoznak).
2. **Csomagok:** `bun add unpdf read-excel-file` (csak ha Zsombor jóváhagyta).
3. **Közös adatok** másolatként: `src/features/shared/data/mezok.json`,
   `emisszios_tenyezok.json` (a `..._verseny_konvencio.json`-ból), `kerdoiv.json` (az
   `esg_kerdoiv_verseny_valtozat.json`-ból).
4. **`src/features/shared/types.ts`**, egyetlen fájl:
   - `FIELD_IDS` (mind az 54, a `mezok.json` sorrendjében), `FieldId`, `Value = number | boolean`
   - `DocKind`: `villamos | foldgaz | tavho | viz | uzemanyag | pb_gaz | napelem | flotta |
     letszam | baleset | hulladek | cegadatok | ismeretlen`
   - `InputFile { path; name; kind: DocKind; text?: string; sheets?: Record<string, unknown[][]>;
     json?: unknown; isImage: boolean }`
   - `Source { file: string; where: string }`: `where` = a számla sora vagy a táblázat sora
     szövegesen
   - `FieldResult { id: FieldId; value: Value | null; formula: string; sources: Source[] }`
   - `AnomalyCode` (a `mezok.json` 12 kódja), `Anomaly { code; message; file?; fields: FieldId[] }`
   - `Question { id; text; type: "igen-nem" | "szam"; fields: FieldId[]; imageFile?: string;
     hint?: string }`
   - `Answers = Record<string, boolean | number>`, `Overrides = Partial<Record<FieldId, Value>>`
   - `PartResult { fields: FieldResult[]; anomalies: Anomaly[]; questions: Question[] }`
   - `Report { ceg: string; cegnev: string; fields: FieldResult[]; anomalies; questions;
     answers; overrides }`
   - tárolókulcsok: `KEY_INPUTS = "esg.inputs"`, `KEY_ANSWERS = "esg.answers"`,
     `KEY_OVERRIDES = "esg.overrides"`, `KEY_CEG = "esg.ceg"`
5. **`src/features/shared/convert.ts`**, csak bekötés, nincs benne értelmezés.
   `toInputFile(path, bytes)` ad egy `InputFile`-t. A `kind` a mappa és a fájlnév alapján dől
   el (`szamlak/foldgaz/` → `foldgaz`, `hr/berszamfejtesi...` → `letszam` stb.). PDF esetén
   `unpdf` → `text`, xlsx esetén minden lap → `sheets`, json esetén `json`, jpg/png esetén
   `isImage`.
6. **`scripts/dump-docs.ts`** (Node, `bun scripts/dump-docs.ts 01`): a fenti átalakítással
   kiírja egy mintacég minden fájlját szövegként a `.hk/dump/<ceg>/` alá. Az 1. és 2. kártya
   ebből látja, hogyan néz ki a kiolvasott szöveg.
7. **Üres függvények (stub), hogy minden kártya párhuzamosan forduljon:**
   - `src/features/szamlak/index.ts`: `processSzamlak(files: InputFile[], answers: Answers):
     PartResult` → üres eredmény
   - `src/features/tablazatok/index.ts`: `processTablazatok(files, answers): PartResult` → üres
   - `src/features/folyamat/index.ts`: `buildReport(files, answers, overrides): Report` → üres
8. **Oldalak (üres route-fájlok):** `src/routes/feltoltes.tsx`, `src/routes/pult.tsx`,
   `src/routes/jelentes.tsx`. Menüpontok a `src/routes/__root.tsx`-ben: Feltöltés, Ellenőrzés,
   Jelentés.
9. **Kötelező felirat** a `__root.tsx` láblécében, minden oldalon: „Ez az eszköz MI-t használhat
   (csak a szkennelt képek olvasásához, és csak az Ön engedélyével). Az eredmény nem szakértői
   tanácsadás.” (Angolul is.)
10. **Főoldal** (`src/routes/index.tsx`, `src/i18n/hu.ts`, `en.ts`): cím „ESG-jelentés a
    számláiból, egy délután helyett tíz perc alatt”, egy bekezdés (mit kap, mi marad a gépén),
    egy gomb: „Mappa feltöltése” → `/feltoltes`.
11. **Színek** (`src/styles.css`): `--signal` mélyzöld, papír háttér, plusz a három
    lámpaszín: `--lampa-piros`, `--lampa-sarga`, `--lampa-zold`.

**Kész, ha:** `bun run check` zöld; a `bun scripts/dump-docs.ts 03` kiírja a fájlokat; a három
új oldal üresen megnyílik a menüből.

## 4. Első hullám: 4 kártya párhuzamosan (18:45–20:00)

Minden kártya **olvashatja**: `src/features/shared/*` (típusok, adatok, convert),
`MKIK_ESG_versenyzoi_csomag/*` (a `tulajdonosi_valaszok.md`-t csak tesztadatnak, a program
sosem olvassa), `.hk/dump/*`.

### 1. kártya – Számlák: energia, kibocsátás, víz

**Cél:** a PDF-számlákból és a kivonatokból egzakt E01–E11, G01–G04 és V01 érték, forrással és
anomáliával. Ez a legtöbbet érő kártya (×3 súly).

**Kész, ha:**

- A `processSzamlak` a 01-es cég fájljain visszaadja az E01–E11, G01–G04, V01 mezőt, és ezek a
  referencia-JSON-nal egyeznek (fél egységen belül a mező tizedesén). A tesztben a
  kérdésválaszok kézzel vannak megadva.
- Minden mezőnek van `formula`-ja (pl. „Σ havi kWh / 1000”) és `sources`-a (fájl + sor).
- Ezeket az anomáliákat jelzi: HIANYZO_SZAMLA, HELYESBITO_SZAMLA, IDOSZAK_ATNYULIK,
  SZKENNELT_DOKUMENTUM, NEM_UZEMANYAG_TETEL, MERTEKEGYSEG_MJ, MERTEKEGYSEG_GJ,
  MERTEKEGYSEG_DARAB_KG, KIUGRO_ERTEK.

**Szabályok, amiket be kell tartani** (`modszertan.md`):

- Tárgyév szerinti napi arányos megosztás.
- Helyesbítő számla esetén a helyesbítettet vesszük, a kettőt nem adjuk össze.
- Hiányzó hónap a mérőállásokból pótolható.
- MJ/3,6, m³×hőérték/3,6, GJ×277,78; PB: darab × 11,5 kg.
- Az AdBlue, a mosás és a bolti tétel nem üzemanyag.
- A tényezők az `emisszios_tenyezok.json`-ból jönnek.
- A G02 helyalapú.
- G04 = G03 / nettó árbevétel; az árbevétel a `cegadatok` json-ból.
- E02 a `napelem` Excelből, csak a helyben felhasznált rész.
- A szkennelt JPG-hez egy `szam` típusú `Question` kell `imageFile`-lal („Írja be a képről a
  gázolaj litert”). A válasz a számításba megy.
- A zöldáram-szerződés (származási garancia) igen/nem kérdés az E09-hez.

**Saját fájlok:** `src/features/szamlak/**` (`index.ts`, parserek, `szamol.ts`, tesztek).

**Idő:** 75 perc. **Vágható:** KIUGRO_ERTEK; a mérőállásos pótlás helyett piros kérdés („Írja
be a szeptemberi fogyasztást”).

**MI:** nem kell.

### 2. kártya – Táblázatok és tulajdonosi kérdések: terület, hulladék, emberek, szabályzatok

**Cél:** az Excelekből és a cégadatokból egzakt T, H, M, S, J, C és P mezők. Ami nincs a
dokumentumokban, arra egyszerű magyar kérdés.

**Kész, ha:**

- A `processTablazatok` a 01-es cégen a referenciával egyező T01–T03, H01–H07, M01–M10,
  S01–S04, J01–J06, C01–C02, P01–P06 értékeket ad. A tesztben a válaszok kézzel vannak megadva.
- A kérdések köznyelviek, és egy kattintással megválaszolhatók:
  - P01–P06 (szabályzatok, ISO 14001, visszaélés-bejelentés, beszállítói kódex);
  - C01–C02 (korrupció: elítélés, bírság Ft);
  - T03 (védett terület 1 km-en belül);
  - T01/T02, ha a cégadatokban nincs benne;
  - J03 (kollektív szerződés), ha a bérszámfejtésből nem derül ki.
- Anomáliák: FLOTTA_VALTOZAS (a flottalistából, a G01 mezőre utalva), MERTEKEGYSEG_TONNA,
  MINIMALBER_ALATT.

**Szabályok:**

- Létszám dec. 31-én.
- Fluktuáció = kilépők / ((nyitó + záró) / 2) × 100.
- Baleset = legalább 1 nap munkaképtelenség. A „csak elsősegély” nem baleset.
- Baleseti ráta = baleset / óra × 1 000 000.
- Minimálbér: 290 800 Ft × heti óra / 40.
- Bérszakadék órabérrel (havi alapbér / (heti óra × 52 / 12)), az év végi állománnyal.
- Képzési óra átlag nemenként.
- Veszélyes hulladék = a kódban `*`. R2–R11 újrahasznosítás, R1 energetikai, D ártalmatlanítás.

**Saját fájlok:** `src/features/tablazatok/**`.

**Idő:** 70 perc. **Vágható:** MINIMALBER_ALATT anomália szövege (a J01 érték marad).

**MI:** nem kell.

### 3. kártya – Lámpa-pult (`/pult`)

**Cél:** egy képernyő, amin a cégvezető szakértelem nélkül végigmegy: piros kérdések, sárga
figyelmeztetések, zöld értékek „Honnan?”-nal.

**Kész, ha:**

- A pult a tárolóból (`KEY_INPUTS`, `KEY_ANSWERS`, `KEY_OVERRIDES`) a `buildReport`-tal
  felépíti a jelentést. Bal oldalt a piros kérdések: igen/nem gomb vagy számmező. A szám
  típusú kérdésnél, ha van `imageFile`, a kép kicsiben látszik. Válaszra azonnal újraszámol, a
  kártya átkerül a kész oszlopba.
- A sárga lista minden anomáliát egy emberi mondattal mutat, „Rendben” gombbal. Mellette kis
  betűvel a kód (a zsűrinek).
- Zöld: az 54 mező csoportonként (Energia, Kibocsátás, Víz és hulladék, Emberek,
  Szabályzatok). Mindegyik kerekítve, mértékegységgel. A „Honnan?” lenyíló mutatja a képletet
  és a forráslistát. A „Javítom” gombbal felülírható; a felülírt érték jelölve van („kézzel
  javítva”), és bekerül a forrásba.
- Fent egy állapotsor: „3 kérdés van hátra · 4 figyelmeztetés”. Ha minden kész: „Mehet a
  jelentés” gomb → `/jelentes`.
- Üres állapot: „Még nincs feltöltött mappa” + link a `/feltoltes`-re.

**Saját fájlok:** `src/routes/pult.tsx`, `src/features/pult/**` (komponensek, `strings.ts`,
a mező → csoport besorolás és a tesztje).

**Idő:** 70 perc. **Vágható:** „Javítom” (felülírás); a csoportosítás (lehet egy lista).

**MI:** nem kell.

### 4. kártya – Feltöltés, folyamat és kimenetek (`/feltoltes`, `/jelentes`)

**Cél:** egy mappa behúzásától a három letölthető kimenetig.

**Kész, ha:**

- `/feltoltes`:
  - Egy nagy mező: mappa behúzása vagy kiválasztása (`webkitdirectory`).
  - Mellette a cégazonosító (`01`–`04`, alapból a mappanévből).
  - A fájlok a `convert.ts`-sel átalakulnak, a lista típus szerint látszik („12 villamosenergia-
    számla, 1 szkennelt kép …”), majd mentés a `KEY_INPUTS` alá (a kép bájtjai nem, csak a neve
    és egy kis előnézet a memóriában).
  - Utána a gép a `/pult`-ra visz.
  - Látható mondat: „A fájlok a böngészőjében dolgozódnak fel, nem töltjük fel sehova.”
- `src/features/folyamat/index.ts`:
  - `buildReport` = `processSzamlak` + `processTablazatok` összefésülve, a válaszokkal és a
    felülírásokkal.
  - `toSubmissionJson(report)`: pontosan a `FORMATUM.md` szerint. Benne: `formatum`, `ceg`,
    mind az 54 kulcs; számként szám, a logikai true/false; `anomaliak` egyedi kódlista;
    `forrasok` mezőnként egy sor. Hiányzó érték esetén 0 / false, és figyelmeztetés a pulton.
  - Teszt: a kimenet kulcsai és típusai megfelelnek a `mezok.json`-nak; ugyanaz a szabály, mint
    az `ellenorzo.py` formátum-ellenőrzésében.
- `/jelentes`:
  - Nyomtatható oldal: cégadatok; a VSME alapmodul táblái mezőkkel, mértékegységgel, forrással;
    anomáliák; és a kérdőív kitöltve (`kerdoiv.json` K01–K22 → mezők).
  - Gombok: „PDF mentése” (nyomtatás), „Beadandó JSON letöltése” (`MKIK-ESG-2026_<ceg>.json`).
  - Felül a kötelező MI- és „nem szakértői tanácsadás” szöveg.

**Saját fájlok:** `src/routes/feltoltes.tsx`, `src/routes/jelentes.tsx`,
`src/features/folyamat/**`, `src/features/feltoltes/**`, `src/features/jelentes/**`.

**Idő:** 75 perc. **Vágható:** a kérdőív a jelentésben (helyette a mezőtábla K-hivatkozással).

**MI:** nem kell.

## 5. Második hullám (20:00-tól, ha az első hullám össze van fésülve)

**Az 5–7. kártya kötelező feltételt teljesít** (pontosság, Docker, cserélhető modell), ezért
ezek nem tartalékok, hanem a 2. hullám első kártyái. A 8. az igazi tartalék.

### 5. kártya – Pontosság-vadász (kötelező)

**Cél:** a három mintacég teljes futása tesztben, pontosan a referenciára.

**Kész, ha:**

- Új teszt (`src/features/folyamat/referencia.test.ts`): a 01, 02 és 03 mappát Node-ban
  átalakítja, a válaszokat a teszt kézzel adja meg (a `tulajdonosi_valaszok.md` alapján, a
  program ezt nem olvassa), lefuttatja a `buildReport`-ot és a `toSubmissionJson`-t, majd
  mezőnként összeveti a `fejlesztesi_referencia/*.json`-nal az `ellenorzo.py` szabályával.
- Mindhárom cég 54/54, az anomálialista egyezik.
- Ahol eltér, a hibát a számlák vagy a táblázatok logikájában javítja.
- **A rejtett 04-es cégre felkészítés (a vezető kiegészítése, 19:05):** a szervezők példája a
  04-es cégről `"anomaliak": ["MERTEKEGYSEG_MJ", "MERTEKEGYSEG_GJ"]`-t mutat, vagyis ott
  **MJ-ban számlázott gáz és GJ-ban számlázott távhő** lesz – egyik mintacégnél sincs ilyen, az 1.
  kártya ezeket csak szabályból írta. Készíts teszt-szövegeket a meglévő gáz- és villanyszámlák
  szövegének mintájára (MJ-os gázszámla; m³ + hőérték MJ/m³ gázszámla; GJ-os távhőszámla, egy
  tárgyéven átnyúló időszakkal is), és ellenőrizd, hogy a kinyerés és az anomáliakód működik
  (kWh = MJ / 3,6; 1 GJ = 277,78 kWh; napok arányában osztás). Ismeretlen elrendezésnél a program
  ne írjon csendben 0-t: tegyen fel szám-kérdést.
- Az xlsx-olvasás jsdom alatt üres: a referencia-teszt fusson node-környezetben
  (`// @vitest-environment node`), vagy kapjon `typeof window` védelmet a `src/test/setup.ts`.

**Saját fájlok:** `src/features/folyamat/referencia.test.ts`, és javításra a
`src/features/szamlak/**` meg a `src/features/tablazatok/**` logikája. (Az első hullám ekkor
már kész, más kártya ezekhez nem nyúl.)

**Idő:** 45 perc. **Vágható:** semmi. Ha kifut, a maradék eltérés a `PARKOLO.md`-be kerül, és
21:30-kor a 03-as céggel próbafutás.

**MI:** nem kell.

### 6. kártya – Telepítés: Docker Compose és README (kötelező)

**Cél:** tiszta gépen egy parancs: `docker compose up`, utána `http://localhost:8080`.

**Kész, ha:**

- Megvan a `Dockerfile` (bun, build, indítás) és a `docker-compose.yml`. Az `app` szolgáltatás
  mindig fut. Az `ollama` szolgáltatás `profiles: ["helyi-modell"]` alatt van, csak kérésre
  indul.
- Megvan a `.env.example` (`AI_PROVIDER`, `AI_MODEL`, `AI_BASE_URL`, `ANTHROPIC_API_KEY` üresen).
- A `README.md` magyarul:
  - mi ez;
  - indítás egy paranccsal;
  - modellcsere (felhős / helyi / nincs);
  - mi kerül harmadik félhez (csak a szkennelt kép, és csak engedéllyel);
  - tesztek futtatása;
  - a 21:50-es menet lépésről lépésre.
- Megvan a `LICENSE` (MIT).
- Ha a gépen van Docker: `docker compose up` után a főoldal betölt. Ha nincs:
  `docker compose config` hibátlan, és ez a riportban szerepel.

**Saját fájlok:** `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.example`,
`README.md`, `LICENSE`.

**Idő:** 40 perc. **Vágható:** az `ollama` profil (a README leírja, hogyan kell kézzel
bekötni).

**MI:** nem kell.

### 7. kártya – Cserélhető modell és képolvasás (kötelező a modellcsere)

**Cél:** a modell beállításból cserélhető, és a szkennelt kép számait a modell előre kitölti.

**Kész, ha:**

- `src/ai/server.ts`:
  - Az `AI_PROVIDER` értéke `anthropic`, `openai` (OpenAI-kompatibilis, pl. helyi Ollama az
    `AI_BASE_URL`-en) vagy `none`.
  - Új útvonal: `/api/ai/ocr`. Képet kap, és ezt adja vissza: `{ liter, termek, datum }[]` vagy
    `null`.
- `src/features/ocr/**`: a böngészőoldali hívás.
  - Küldés előtt megerősítés: „Ez a kép a(z) <szolgáltató> modellhez kerül. Mehet?” Helyi
    modellnél: „a gépén marad”.
- A pult szám-kérdésénél egy „Kiolvastatom a képről” gomb. Az eredményt beírja a mezőbe, a
  jelölése „MI olvasta – ellenőrizze”, és a cégvezető hagyja jóvá.
- Modell nélkül a gomb nem látszik, a kézi beírás működik.

**Saját fájlok:** `src/ai/server.ts` (egyedül ez a kártya írja), `src/features/ocr/**`.
Szerkesztheti még a `src/features/pult/` kérdés-komponensét: csak azt az egy fájlt, ami a
kérdéseket rajzolja.

**Idő:** 40 perc. **Vágható:** a képolvasás (a modellcsere marad).

**MI:** igen, `/api/ai/ocr`.

### 8. kártya – Fejlesztési javaslatok (tartalék, bónusz)

**Cél:** a cég saját számaiból 3 javaslat, ami üzleti hasznot mutat.

**Kész, ha:**

- `/javaslatok`: a kibocsátás tételei sávdiagramon (földgáz, gázolaj, áram…), tiszta CSS-sel.
- A három legnagyobb tételhez egy-egy javaslat szabály alapján (pl. „a gázolaj adja a Scope 1
  60%-át: takarékos vezetési tréning, flottacsere vizsgálata”).
- Nincs kitalált támogatásnév, összeg vagy ár.

**Saját fájlok:** `src/routes/javaslatok.tsx`, `src/features/javaslatok/**`, és a
`src/routes/__root.tsx`-ben egy új menüpont (kijelölve: csak ez a kártya írja a 2. hullámban).

**Idő:** 30 perc. **Vágható:** a diagram.

**MI:** nem kell.

## 6. Ami szimulált lesz

- Minden cég, számla és személy fiktív, a versenycsomagból. A főoldal és a jelentés ezt kiírja.
- A tulajdonosi válaszokat a demóban ember gépeli be (a `tulajdonosi_valaszok.md` alapján). A
  program ezt a fájlt nem olvassa, csak a tesztek használják bemenetként.
- A képről MI által kiolvasott szám jelölve van („MI olvasta – ellenőrizze”).
- Nem lesz NAV Online Számla import, XBRL és évről évre összehasonlítás.

## 7. Kérdés Zsombornak

1. Jóváhagyod a két új csomagot (`unpdf`, `read-excel-file`)? (igen/nem)
2. Felkerülhet a versenycsomag (`MKIK_ESG_versenyzoi_csomag/`) a privát git-tárba, amit a
   beadáskor megosztunk a zsűrivel? Ebből futnak a tesztek. (igen/nem)

### 9. kártya – Képolvasás sorokkal, ellenőrzéssel és megbízhatósággal (Zsombor kérése, 19:25)

**Cél:** a szkennelt üzemanyag-kivonatot ne kézzel kelljen összeadni. A Claude Haiku (alap:
`claude-haiku-5-5`, `AI_MODEL`-lel cserélhető; a meglévő `src/ai/server.ts` `/api/ai/ocr` útja)
kiolvassa a képet **soronként**, a kód ellenőriz, és ha valami nem stimmel, figyelmeztet.

**Kész, ha:**

- A modell soronként ad vissza: dátum, rendszám, termék, mennyiség (l), egységár, összeg (Ft), és
  ha van az oldalon, a kivonat végösszegét. Olcsón: egy hívás oldalanként, rövid válasz (JSON).
- **Ellenőrzés kódban, nem a modellben:** soronként `mennyiség × egységár ≈ összeg` (±1 Ft
  kerekítés). Ha nem jön ki, a sor „Nézze meg” jelölést kap. Ha az oldalon van végösszeg, az
  összes oldal sorösszegét összeveti vele.
- **Megbízhatóság (confidence):** oldalanként és összesen: ellenőrzött sorok / összes sor, egy
  egyszerű szóval és százalékkal („Biztos – 30/30 sor ellenőrizve” / „Nézze át – 2 sor nem
  stimmel”). 100% alatt jól látható figyelmeztetés a kérdésnél, a hibás sorok kiemelve és
  javíthatók; a Mentés előtt a felhasználó látja, mit fogad el.
- A gázolaj-sorok összege a gázolaj-kérdés válasza, a benzin-sorok összege a benzin-kérdésé (a
  benzin-kérdés is kitöltődik, ha az oldalakat kiolvastuk). AdBlue, mosás, bolti tétel kimarad
  (`NEM_UZEMANYAG_TETEL` marad a meglévő logika szerint).
- Küldés előtt a meglévő engedélykérés marad („Ez a kép a(z) … modellhez kerül. Mehet?”). Ha
  nincs modell vagy hiba van, a kézi soronkénti beírás működik, és ez kiderül a felületen.
- A forrásnál („Honnan?”) látszik: „MI olvasta, N/M sor ellenőrizve, a felhasználó jóváhagyta”.
- Tiszta logika teszttel (sor-ellenőrzés, összegzés termék szerint, végösszeg-összevetés,
  confidence), a 03-as kivonat 3. oldalának mintasoraival kézzel beírva (a képről).

**Saját fájlok:** `src/features/ocr/**`, `src/ai/server.ts` (csak az OCR része),
`src/features/pult/QuestionCard.tsx`, és a `src/features/szamlak/` kérdés-/forrásszövegei, ha kell.

**Idő:** 40 perc. **MI:** Claude Haiku, a szerveren.

### 10. kártya – Bármilyen cég dokumentumaival működjön (Zsombor kérése, 19:40)

**Cél:** nagyon sok különböző cég adatait kapjuk (a rejtett 04-es nyomda is ilyen). A három
mintacég formátumán túl is működjön, és soha ne adjon csendben rossz vagy 0 értéket.

**Kész, ha:**

- **Fajta felismerése tartalomból is**, nem csak a mappa- és fájlnévből (villany, gáz, távhő, víz,
  üzemanyag, PB-gáz; Excel: HR, baleset, flotta, hulladék, napelem). Más mappanév, más fájlnév,
  egy mappában vegyesen is menjen. Amit nem ismer fel, az a feltöltési listán „ismeretlen”, és a
  felhasználó kiválaszthatja a fajtáját.
- **Számlaszöveg más elrendezéssel:** a szabályos kinyerő tűrje a címkék változatait
  („Elszámolt fogyasztás”, „Felhasznált mennyiség”, „Fogyasztás összesen”, kWh/MWh/MJ/GJ/m³,
  ezres szóköz/pont, tizedesvessző), és a számlaidőszakot többféle dátumformából.
- **MI-tartalék (Claude Haiku, csak szöveg, olcsó, a szerveren):** ha a szabályos kinyerő egy
  PDF-számlán nem talál mennyiséget, a szöveget elküldi a modellnek, ami JSON-t ad (fajta,
  mennyiség, mértékegység, időszak). A kód ellenőrzi (ismert mértékegység, időszak a tárgyév
  körül, átváltás a módszertan szerint), a forrásnál „MI olvasta a számla szövegéből – ellenőrizze”,
  és a pulton sárga jelzés, amit jóvá kell hagyni. Küldés előtt a meglévő engedélykérés. Modell
  nélkül a meglévő szám-kérdés marad.
- **Excel más fejlécekkel:** az oszlopokat fejléc-kulcsszavak alapján keresse (nem fix
  pozícióval), más munkalapnévvel is; ha egy kötelező oszlop nincs meg, kérdés vagy figyelmeztetés,
  nem csendes 0.
- **Teszt:** változat-szövegek (más szolgáltató, más címkék, más dátumforma, MJ/GJ/m³) és egy
  átnevezett mappaszerkezet; a 01–03 referencia-teszt (54/54) zöld marad.

**Saját fájlok:** `src/features/szamlak/**`, `src/features/tablazatok/**`,
`src/features/shared/convert.ts` (fajta-felismerés), `src/features/feltoltes/**` (fajta
kiválasztása), és az `src/ai/server.ts`-ben egy új `/api/ai/extract` út (az OCR részhez ne nyúlj).

**Idő:** 50 perc. **MI:** Claude Haiku, csak a tartaléknál.

### 11. kártya – A tulajdonosnak szóló teljes kérdéssor és a kérdőív kitöltése (Zsombor kérése, 19:50)

**Cél:** a szervezők `tulajdonosi_valaszok.md` fájljai megmutatják, **milyen kérdéseket vár a
zsűri az eszköztől** (mindhárom mintacégnél ugyanaz a kérdéssor). Az eszköz ezt a fájlt NEM
olvassa be; a kérdéseket mi építjük be, és a válaszokat a jelentésbe és a kérdőívbe tesszük. A
cégvezető csak olyat kapjon, amire a fájlban van válasz.

**A mintacégek kérdéssora** (a 01–03 fájlokból összevetve; a meglévők maradnak, a hiányzókat
pótold): környezetvédelmi szabályzat · ISO 14001 + egyéb tanúsítványok (szöveg) · munkavédelmi
szabályzat · etikai kódex · korrupciós elítélés/bírság · visszaélés-bejelentési rendszer ·
beszállítói kódex · védett terület közelsége (a válasz távolság is lehet: „kb. 400 m” → 1 km-en
belül = igen; adj számmezőt vagy igen/nem-et egyértelmű szöveggel: „1 km-en belül van?”) ·
telephely területe és beépített része · **vízstresszes terület** (igen/nem) · **légszennyezés-
jelentési kötelezettség, LAIR/E-PRTR** (igen/nem) · **tervezett fenntarthatósági lépések**
(szöveg) · **eladott/új jármű magyarázata**, ha van `FLOTTA_VALTOZAS` (szöveg, a rendszámmal).

**Kész, ha:**

- `Question.type` kap egy `"szoveg"` változatot (rövid szöveg, nem kötelező kitölteni: „Kihagyom”
  gomb); a `QuestionCard` kezeli.
- Az új kérdések egy új részből jönnek (`src/features/tulajdonos/`), a `buildReport` harmadik
  részként fűzi hozzá; a 54 mező értékét nem változtatják (a meglévő P/T/C kérdések maradnak a
  táblázatos részben).
- A `/jelentes` oldalon a kérdőív (K01–K22) minden pontja ki van töltve vagy „nincs adat”-tal
  jelölve; a szöveges válaszok (tanúsítványok, tervek, járműmagyarázat, vízstressz, LAIR) a
  jelentés megfelelő részében megjelennek, forrás: „a cégvezető válasza”.
- Logikai teszt az új rész kérdés-feltételeire (pl. járműkérdés csak `FLOTTA_VALTOZAS` esetén).
- A 01–03 referencia-teszt (54/54) zöld marad.

**Saját fájlok:** `src/features/tulajdonos/**`, `src/features/shared/types.ts` (csak a
`"szoveg"` típus), `src/features/pult/QuestionCard.tsx`, `src/features/folyamat/index.ts`,
`src/features/jelentes/**`. **Ne nyúlj** a `szamlak/`, `tablazatok/`, `feltoltes/`,
`shared/convert.ts` és `src/ai/server.ts` fájlokhoz (a 10. kártya dolgozik bennük).

**Idő:** 40 perc. **MI:** nem kell.

### 12. kártya – Egyszerű pult: kevés kérdés, csak a fontos figyelmeztetés, összefoglaló a végén (Zsombor kérése, 20:05)

**Cél:** a cégvezető ne kapjon falat. Most 12 kérdés és tucatnyi egyforma figyelmeztetés jön
(pl. minden üzemanyag-kivonatra külön „nem üzemanyag tétel”, mindegyikre „Rendben” kell). Ez túl
sok. A cégvezető csak a lényeget lássa, és a végén egy rövid kivonatot kapjon.

**Kész, ha:**

- **Figyelmeztetések csoportosítva, kódonként egy sor:** pl. „12 üzemanyag-kivonaton összesen 27
  nem üzemanyag tételt (AdBlue, autómosás) kihagytunk.” Részletek lenyitva (fájlonként).
- **Két szint:** *Tájékoztatás* (a gép már kezelte: NEM_UZEMANYAG_TETEL, HELYESBITO_SZAMLA,
  IDOSZAK_ATNYULIK, MERTEKEGYSEG_*, SZKENNELT_DOKUMENTUM ha ki van olvasva, FLOTTA_VALTOZAS) –
  nem kell elfogadni, alapból összecsukva, nem blokkolja a jelentést. *Nézze meg* (döntés kellhet:
  KIUGRO_ERTEK, HIANYZO_SZAMLA ha nem pótolható, MINIMALBER_ALATT, MI által olvasott, nem
  ellenőrzött érték) – ezek látszanak elöl, legfeljebb néhány, „Rendben” gombbal.
- **Kérdések tömören:** az igen/nem kérdések egy kompakt listában (egy sor = kérdés + Igen/Nem
  kapcsoló), a szöveges, nem kötelező kérdések („Milyen tanúsítványaik vannak”, „Milyen
  fenntarthatósági lépéseket terveznek”, járműmagyarázat) egy összecsukott „Ha van kedve, írjon
  még…” részben, nem kötelezők. A számos (kép) kérdések maradnak elöl.
- **Haladás:** fent egy sor: „Még 3 kérdés, aztán kész a jelentés.” Ha minden kötelező megvan,
  nagy gomb a jelentéshez.
- **Kivonat a végén:** a `/jelentes` tetején egy rövid, közérthető összefoglaló (5–7 sor, sima
  szöveg): energia összesen, ebből megújuló %, kibocsátás tonnában (saját: jármű/kazán, vásárolt
  áram), víz, hulladék és újrahasznosítás %, létszám és nők aránya, balesetek; plusz „ezekre
  figyeltünk” 2–3 pontban a fontos figyelmeztetésekből. Alatta a meglévő részletes jelentés.
- A beadandó JSON és a 01–03 referencia (54/54) nem változik; az anomálialista ugyanaz marad
  (csak a megjelenítés csoportosít).

**Saját fájlok:** `src/features/pult/**` (a `QuestionCard.tsx`-et is beleértve),
`src/features/jelentes/**`. **Ne nyúlj** a számoló részekhez (`szamlak/`, `tablazatok/`,
`tulajdonos/`, `folyamat/`).

**Idő:** 35 perc. **MI:** nem kell.

### 13. kártya – Minden fájl: olvassa el, vagy szóljon (Zsombor kérése, 20:05)

**Cél:** bármilyen cég bármilyen fájlt feltölthet. Amit lehet, a program elolvas; amit nem, arról
**mindig egyértelmű figyelmeztetést** ad. Egyetlen feltöltött fájl sem tűnhet el csendben.

**Kész, ha:**

- **Fájlonkénti állapot a feltöltési listán** (és a pulton egy összesítő sor): „feldolgozva” /
  „MI olvasta – ellenőrizze” / „nem tudtuk megnyitni – írja be kézzel vagy töltse fel PDF-ben /
  xlsx-ben”. A „nem tudtuk megnyitni” fájlok a pulton a „Nézze meg” részben jelennek meg.
- **Új formátumok csomag nélkül:** `.csv` és `.txt` (pontosvessző/vessző/tab, magyar
  tizedesvessző) → táblázatsorok / szöveg, ugyanabba az útba, mint az Excel/PDF szöveg; `.webp`,
  `.gif`, `.bmp` kép; `.xlsm` mint xlsx. `.xls` (régi Excel), `.docx`, `.doc`, `.heic`, `.zip`,
  `.eml` és minden más: figyelmeztetés a fájlnévvel és teendővel („Mentse el xlsx/PDF formátumban”).
- **Szkennelt PDF (nincs szövegréteg):** az `unpdf` `renderPageAsImage`-szel oldalanként képpé
  alakítva ugyanúgy kezelendő, mint a JPG (kérdés kép-előnézettel, MI-olvasás engedéllyel).
- **Bármilyen szkennelt számla, nem csak üzemanyag:** a meglévő `/api/ai/ocr` mellé (ne törd el)
  egy általános képolvasás: a Haiku megmondja a fajtát (villany/gáz/távhő/víz/üzemanyag/PB) és a
  mennyiséget + mértékegységet + időszakot JSON-ban; a kód ellenőrzi (ismert mértékegység, időszak
  a tárgyév körül, átváltás a módszertan szerint), forrás: „MI olvasta a képről – ellenőrizze”,
  „Nézze meg” szint. Modell nélkül szám-kérdés.
- **Szokatlan Excel/CSV** (összevont cellák, több tábla egy lapon, más fejlécek): ha a fejléc-
  keresés nem talál meg egy kötelező oszlopot, a lap első ~60 sorát szövegként a Haikunak küldi
  (engedéllyel), ami megmondja, melyik oszlop mi és hol kezdődnek az adatok; a kód ezzel olvas,
  és ellenőriz (pl. létszám = sorok száma, értékek számok). Ha így sem megy: figyelmeztetés, mely
  mezők maradtak üresen.
- **Próba „összekevert” céggel:** teszt, ami a 02-es cég fájljait átnevezett mappákba és
  fájlnevekkel, egy kupacba teszi, és a referencia továbbra is 54/54 (a válaszokkal). A 01–03
  referencia zöld marad.

**Saját fájlok:** `src/features/shared/convert.ts`, `src/features/feltoltes/**`,
`src/features/szamlak/**`, `src/features/tablazatok/**`, `src/features/ocr/**`, és az
`src/ai/server.ts`-ben új utak (a meglévő `/api/ai/ocr` és `/api/ai/extract` működjön tovább).
A pult kijelzéséhez szükséges kis változás a `src/features/pult/**`-ban megengedett.
Új csomag NEM (a `.docx`/`.xls` csak figyelmeztetés).

**Idő:** 35 perc (20:45 a freeze). Ha kifut: előbb a fájlonkénti állapot + figyelmeztetések, aztán
a szkennelt PDF, aztán az általános képolvasás, végül a szokatlan Excel.
