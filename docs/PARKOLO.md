# Parkoló – félretett kérdések

Amit az ügynökök nem akartak megállva megkérdezni. Mindegyiknél: a kérdés, a választott
alapértelmezés, és miért. Zsombor a mérésekkor (19:30, 20:30) átnézi; ha valamit másképp
szeretne, szól, és a vezető visszafordítja.

Formátum: `- 18:40 Kérdés? → Választás: … (miért: …)`

- 18:37 Új csomagok (unpdf, read-excel-file)? → Zsombor: igen.
- 18:37 Versenycsomag mappája a privát git-tárba? → Zsombor: igen.
- 18:37 A gyökérbe másolt mezok.json / sablon.json / sablon.csv? → Törölve: tartalomra azonosak a `MKIK_ESG_versenyzoi_csomag/kimeneti_formatum/` példányaival (az eredetik a Letöltésekben).
- 18:37 Vezérelv (Zsombor): pici KKV-knak, IT-háttér nélkül, nagyon egyszerű eszköz → beírva a PLAN.md elejére.

- 18:38 Robotpilóta leállt: 3 körön át nem haladt (nyitott: 1. kártya – Számlák: E01–E11, G01–G04, V01 + számla-anomáliák (src/features/szamlak)).
- 18:45 Az app neve? → „ESG-jelentés” (a terv nem nevezett meg terméknevet).
- 18:45 read-excel-file import → `/browser` alútvonalról (nincs gyökér-export); Node-ban is működik.
- 18:45 Versenycsomag formázása? → `MKIK_ESG_versenyzoi_csomag/` a .prettierignore-ban, a szervezők fájljai érintetlenek.
- 18:47 Licenc tulajdonosa? → „The hackathon-pentek contributors” (személyes név nem kerül a licencbe).
- 18:47 README? → A kit-README helyett a termék magyar README-je (a kit parancsai a CLAUDE.md-ben).
- 18:47 Docker nincs ezen a gépen → a `docker compose up` nincs kipróbálva; kérjük, egy csapattag Docker Desktoppal próbálja ki 21:00 előtt.
- 18:52 A T (terület) mezők melyik csoportba kerülnek a pulton? → „Víz, hulladék, terület” (a terv öt csoportja közül egyikhez sem tartozik tisztán).
- 18:52 A figyelmeztetések blokkolják a jelentést? → Igen, amíg mind nincs „Rendben”-nel elfogadva.
- 18:58 Feltöltés után automatikus ugrás vagy gomb? → Gomb („Tovább az ellenőrzéshez”), hogy a lista és a cég látható legyen.
- 18:58 Ismeretlen fájlok? → Maradnak, a listában jelölve.
- 18:58 PDF-nyomtatásnál? → A menü eltűnik, az MI-lábléc marad.
- 18:58 Angol nézetben a mezőnevek? → Magyarul maradnak (a mezok.json csak magyar); a pult strings.ts-ében angolul is megvannak.
- 18:58 `preview?: string` az InputFile típusba → a merge után a vezető pótolja a shared/types.ts-ben.
- 18:50 Élesítés célja? → Zsombor: a saját Hetzner-szerverére, a scripts/deploy.sh-val (hk-kiado, 21:00). Éva szolgáltatásaihoz nem nyúlunk.
- 18:58 Korrupció: két kérdés vagy kapukérdés? → Kapukérdés (C00), a két szám csak „igen” után; a gyakori „nem” egy kattintás.
- 18:58 Kérdésazonosítók? → A mező azonosítója (P01…T03, J03, C01, C02), a kapu C00.
- 18:58 Rész- vagy teljes munkaidő határa? → Heti 40 óra vagy több = teljes (a 01-es referencia így egyezik).
- 18:58 Angol szövegek a táblázat-kérdésekhez → src/features/tablazatok/texts.ts; a pult a tText()-tel kérheti (most magyarul jönnek).
- 19:00 Helyi modell alapneve? → llama3.2-vision (Ollama képet értő modellje; AI_MODEL felülírja).
- 19:00 Külső OpenAI-kompatibilis szerver kulcsa? → AI_API_KEY.
- 19:00 Kép küldés előtt? → 1600 px-re kicsinyítve (jpeg), kisebb forgalom.
- 19:05 Anomália/kérdésszöveg nyelve a számláknál? → opcionális `lang` paraméter (alap: hu); a buildReport most magyarul kéri.
- 19:05 Szkennelt kivonat oldalai? → oldalanként egy kérdés a kép mellett.
- 19:05 KIUGRO_ERTEK küszöbe? → villany és üzemanyag havi értéke > 2× vagy < 0,5× a többi hónap mediánja (gáz kihagyva, évszakos).
- 19:05 Üres bemenetnél az E01–E08 0, nem hiányzó → a buildReport-teszt elvárását igazítottam; a pontosságot az 5. kártya méri.
- 19:05 Távhő formátuma kitalált (egyik mintában sincs), és a 04-es cégnél MJ-os gáz + GJ-os távhő várható → az 5. kártya teszt-szövegekkel felkészít rá.
- 19:10 Javaslatok oldalon három tétel kiemelése? → csak a legnagyobb kap kiemelést (egy kiemelés oldalanként).
- 19:15 Benzin a szkennelt kivonaton: oldalanként vagy kivonatonként kérdezzen? → kivonatonként egy kérdés (kevesebb kattintás a demóban).
- 19:15 Napelem-kiugrás küszöbe? → havi betáplálási arány > 2× vagy < 0,5× a többi hónap mediánja (mint a villanynál).
- 19:15 A 03-as szkennelt augusztusi gázolaj (27 892,66 l) a tesztben a referenciából visszaszámolt válasz → a 21:30-as próbán a képről kézzel olvassuk be, és nézzük meg, kijön-e ugyanez.
- 19:25 Képolvasó? → Zsombor: Claude Haiku a platform API-n (olcsó), megbízhatósági szinttel és figyelmeztetéssel; a kulcsot ő teszi be a set-key.ps1-gyel.
- 19:45 Sor-ellenőrzés tűrése? → 1 Ft + 0,5‰ az egységárból (a szigorú ±1 Ft a valódi mintakivonaton hamis hibát adott, mert a litert 2 tizedesre kerekítik).
- 19:45 A jóváhagyott kiolvasás adatai? → böngészőtároló (esg.ocr), a „Honnan?” szövege innen jön; Node/tesztben a régi szöveg marad.
- 19:45 Benzin a kiolvasás után? → „Beírom” gombbal ajánlja fel, nem tölti ki magától.
- 19:40 Feltöltés a pral-esg tárba? → Zsombor: igen, írási jog megvan; az esg-jelentes/ mappába, git subtree-vel (történettel), .claude/ ügynökökkel együtt; .env nem kerül fel.
- 20:00 Zöldáram-kérdés → kivéve; a villanyszámla szövegében keresi a származási garanciát / zöldáramot; ha nincs, nem megújuló (Honnan?-ban leírva).
- 20:00 Hiányzó Excel-oszlop és MI-olvasta számla jelzése → a meglévő HIANYZO_SZAMLA / SZKENNELT_DOKUMENTUM kóddal (a közös típus nem bővült). Kockázat: a 04-esnél ezek a beadandó anomálialistába is bekerülhetnek; ha marad idő, külön jelölni, hogy ne exportálódjanak.
- 20:00 Kihagyott szöveges kérdés → „–” tárolódik (megválaszoltnak számít).
- 20:00 A pral-esg tárba feltöltött példányból a szerver-elérés kimarad (deploy.sh, set-server-key.ps1, cím); az előzményekből nem töröljük (Zsombor: nem kell).
- 20:20 Nem kötelező kérdések (tulajdonos.* és szövegesek) → összecsukott „Ha van kedve, írjon még…” rész, nem blokkol (nem adnak a 54 mezőből).
- 20:20 HIANYZO_SZAMLA szintje → mindig „Nézze meg” (a pótolhatóság nem dönthető el egyszerűen).
- 20:20 Igen/Nem kapcsolók → 44 px magasra emelve.
- 20:00 pral-esg: Zsombor kérésére csak az esg-jelentes ágra töltünk; a mainből kivéve (a main fája = Gergő utolsó commitja).
- 20:25 13. kártya: a szokatlan Excel Haikus oszlopkeresése kimaradt (időkeret) → ilyenkor figyelmeztetés, mely mezők maradtak üresen.
- 20:25 Szkennelt PDF → csak az első oldal megy képként (a lista jelzi).
- 20:25 .md fájlok → szövegként olvassuk, kivéve a tulajdonosi_valaszok*-t (azt soha).
- 20:25 Megnyithatatlan fájl → figyelmeztetés a pulton, nem blokkol.
