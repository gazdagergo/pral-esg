// Az ESG Lens 5 perces pitch lépései. A tour.js futtatja őket.
//
// Dia:       { kind: 'slide', title, html, notes, time, actions?, center? }
// Bemutató:  { kicker, title, body, notes, time, actions: [...], target, place?, scroll?, wide? }
//   actions: { app: [...] } · { click: cél } · { clickIf: cél } · { type: { target: cél, text } } · { scrollTo: cél } · { wait: ms }
//   app:     'reset' | ['ensureSample', '01'] | { részleges állapot } | ['inspect', 'E03']   (src/store.tsx → window.__ESG_LENS__)
//   manual: true – nem állít semmit az alkalmazásban, a buborék megvárja, amíg az előadó odakattint
//   target / cél: CSS-szelektor, vagy { sel, text, within, closest, nth }
// title: a diák címe csak az előadói nézetben látszik. notes: az előadói nézet szövege. time: tervezett másodperc.

const slide = (html, extra) => Object.assign({ kind: 'slide', html }, extra);

// The live demo drives the real app: each → runs the step's actions (screen change, loading the
// sample folder, the owner's answers, opening a source), then the bubble points at its element.
// The presenter only presses →; clicking in the app still works for questions from the audience.
const FOLDER = 'hackathon/MKIK_ESG_versenyzoi_csomag/mintacegek/01_Kovaszos_Kenyer_Kft';
// the owner's answers for sample 01 (tulajdonosi_valaszok.md), typed in by the tour on the questions step
const OWNER_ANSWERS = { T03: false, P01: false, P02: false, P03: true, P04: false, P05: false, P06: false, C00: false };

window.TOUR_STEPS = [
  /* ---------------- nyitás ---------------- */

  slide(`
    <div class="row" style="justify-content:space-between">
      <div style="max-width:60vw">
        <div class="kicker">MKIK AI hackaton · KKV ESG-jelentés asszisztens</div>
        <h1 style="font-size:12vh">ESG Lens</h1>
        <p class="lead" style="margin-top:3vh; font-size:4.4vh; color:#fff; font-weight:700">ESG-jelentés. <span class="gold">Egyszerűen.</span></p>
        <p class="lead" style="margin-top:2vh">Egy kisvállalkozás éves papírjaiból kész ESG-jelentés – minden szám mellett a forrásával.</p>
      </div>
      <div style="width:24vh; height:24vh; border-radius:5vh; background:var(--gold-soft); display:grid; place-items:center; color:var(--gold)">
        <svg viewBox="0 0 20 20" style="width:12vh; height:12vh" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4" stroke-linecap="round"/></svg>
      </div>
    </div>`, {
    title: 'Nyitás: ESG Lens',
    time: 15,
    notes:
      '<p>Sziasztok, mi vagyunk a <b>PRAL</b> csapat.</p>' +
      '<p>Az <b>ESG Lens</b>-t hoztuk: egy kisvállalkozás egyéves papírhalmazából elkészíti azt az ESG-jelentést, amit a nagy partnerei és a bankja kérnek tőle.</p>' +
      '<p class="do">→ lapozz</p>',
  }),

  slide(`
    <div class="kicker">A probléma</div>
    <div class="cols" style="grid-template-columns: 1.1fr 1fr">
      <div>
        <h2 style="max-width:none">A partner ESG-adatot kér. A pék <span class="gold">nem ESG-szakértő.</span></h2>
        <p class="lead" style="max-width:none">Az ESG-törvény miatt a nagyvállalatok és a bankok a beszállítóiktól is adatot kérnek. A válasz ott van a számlákban – csak senki nem olvassa ki.</p>
      </div>
      <div class="panel" style="display:grid; gap:3.4vh">
        <p class="muted" style="font-weight:700; letter-spacing:.1em; text-transform:uppercase; margin:0">Kovászos Kenyér Kft. · 18 fő · Kecskemét</p>
        <div><div class="num">45</div><div class="num-label" style="max-width:none">dokumentum egy évből: villany, gáz, üzemanyag, víz, bér, hulladék</div></div>
        <div><div class="num">54</div><div class="num-label" style="max-width:none">adatpont: energia, kibocsátás, víz, hulladék, munkaerő, szabályzatok</div></div>
        <div><div class="num">22</div><div class="num-label" style="max-width:none">kérdés a beszállítói ESG-kérdőívben</div></div>
      </div>
    </div>`, {
    title: 'A probléma',
    time: 35,
    notes:
      '<p>Képzeljétek el a <b>Kovászos Kenyér Kft.</b>-t: 18 fős pékség Kecskeméten.</p>' +
      '<p>Az ESG-törvény miatt a nagy áruházlánc partnere és a bankja ESG-kérdőívet küld neki: <b>22 kérdés</b>, mögötte <b>54 adatpont</b>.</p>' +
      '<p>A válaszok ott vannak a tavalyi papírokban – <b>45 dokumentum</b>: villany-, gáz-, vízszámla, üzemanyagkártya, bérösszesítő, hulladékigazolás.</p>' +
      '<p>A tulajdonos nem ESG-szakértő, és nincs ideje ezt Excelben összerakni.</p>' +
      '<p class="do">→ lapozz</p>',
  }),

  slide(`
    <div class="kicker">Miért nehéz?</div>
    <h2 style="max-width:none">A számlák tele vannak <span class="gold">csapdával</span></h2>
    <div class="cols" style="grid-template-columns: repeat(3, 1fr); gap:2vh 1.6vw">
      <div class="panel trap"><b>Helyesbítő számla</b><span>Márciusi gáz: <span class="mono">42 600 → 34 508 kWh</span>. Kétszer számolva 8 MWh-val több.</span></div>
      <div class="panel trap"><b>Hiányzó számla</b><span>Elveszett a májusi villanyszámla. A mérőállásokból pótolható: <span class="mono">6 276 kWh</span>.</span></div>
      <div class="panel trap"><b>Évhatáron átnyúló</b><span>2024. december és 2025. január egy számlán. Csak a 2025-ös napok számítanak.</span></div>
      <div class="panel trap"><b>Mértékegységek</b><span>MJ, GJ, m³, PB-palack, kg és tonna – mind kWh-ra és tonnára váltva.</span></div>
      <div class="panel trap"><b>Szkennelt kivonat</b><span>Egy hónap üzemanyag csak fényképen. Képről kell kiolvasni.</span></div>
      <div class="panel trap"><b>Nem üzemanyag</b><span>Autómosó és ablakmosó folyadék a tankolások között a kártyakivonaton.</span></div>
    </div>
    <p class="lead" style="margin-top:3.4vh; max-width:none">A pontozás mezőnként egzakt: <span class="gold">egy rosszul olvasott számla hét mezőt ront el.</span></p>`, {
    title: 'Miért nehéz?',
    time: 30,
    notes:
      '<p>Ez nem egyszerű összeadás. Valódi csapdák vannak benne – ezek mind a mintacégek számláiban vannak.</p>' +
      '<p>A márciusi gázszámlát <b>helyesbítették</b>: ha mindkettőt beszámoljuk, 8 MWh-val több jön ki. A májusi villanyszámla <b>elveszett</b>. Van számla, ami <b>átnyúlik az évhatáron</b>, van gáz MJ-ban, palackban mért PB-gáz, és egy <b>csak fotón</b> létező üzemanyag-kivonat.</p>' +
      '<p>És egy rosszul olvasott számla nem egy mezőt ront el: az energia, a kibocsátás és az intenzitás is elcsúszik.</p>' +
      '<p class="do">→ lapozz</p>',
  }),

  slide(`
    <div class="kicker">A megoldás</div>
    <h2>Papírból jelentés, <span class="gold">három lépésben</span></h2>
    <div class="cols" style="grid-template-columns: repeat(3, 1fr); gap:2vw">
      <div class="panel pillar"><div class="ico">1</div><h3>Feltöltés</h3><p>Egy mappa, egy mozdulattal. Felismerjük a számlát, a bérösszesítőt, a hulladékigazolást – a szkennelt fotót is.</p></div>
      <div class="panel pillar"><div class="ico">2</div><h3>Hiánypótlás</h3><p>Csak azt kérdezzük, ami a papírokból nem derül ki. Igen/nem gombok, nem chatbot.</p></div>
      <div class="panel pillar"><div class="ico">3</div><h3>Ellenőrzés és export</h3><p>Minden szám mellett a forrása. VSME-jelentés, kitöltött kérdőív, beadható JSON.</p></div>
    </div>
    <div class="chips">
      <span>Minden szám visszakövethető</span><span>Nincs kitalált ESG-pontszám</span><span>A hiányzó adat nem lesz nulla</span><span>Magyarul, nem szakértőknek</span>
    </div>`, {
    title: 'A megoldás',
    time: 20,
    notes:
      '<p>Az ESG Lens ezt <b>három lépésre</b> bontja: feltöltöd a mappát, válaszolsz néhány kérdésre, és ellenőrzöd az eredményt.</p>' +
      '<p>Két elvünk van: <b>minden szám visszakövethető</b> a forrásdokumentumig, és amit nem tudunk, azt <b>megkérdezzük</b> – nem találjuk ki.</p>' +
      '<p class="do">→ lapozz, indul a demó</p>',
  }),

  slide(`
    <div>
      <div class="kicker" style="justify-content:center">Élő bemutató</div>
      <h1 style="font-size:8vh">Nézzük a prototípust</h1>
      <p class="lead" style="margin:3vh auto 0; max-width:60vw">A Kovászos Kenyér Kft. 45 mintadokumentumával – minden szám élőben, a böngészőben számolódik.</p>
    </div>`, {
    title: 'Átvezetés a demóhoz',
    time: 5,
    center: true,
    // a clean app behind the slide, so the live demo starts from the landing page
    actions: [{ app: ['reset'] }],
    notes: '<p>Nézzük meg, hogyan látja ezt a pék.</p><p class="do">→ lapozz</p>',
  }),

  /* ---------------- élő bemutató (a tour lépteti az appot, → minden lépésnél) ---------------- */

  {
    kicker: 'Kezdőlap',
    title: 'Egy cél, egy gomb',
    body: '<p>A tulajdonos nem dashboardot kap, hanem egy <strong>végigvezetett folyamatot</strong> – mint egy online adóbevallásnál.</p>',
    actions: [{ app: ['reset'] }],
    target: { sel: 'h1', text: 'ESG-jelentés' },
    place: 'right',
    time: 15,
    notes:
      '<p>Ez a kezdőlap. Nincs dashboard, nincs ESG-szakszó: egy gomb.</p>' +
      '<p class="do">→ lapozz: a tour maga lép tovább az appban</p>',
  },
  {
    kicker: '1 · Papírok',
    title: 'Egy mappa, minden papír',
    body:
      '<p>PDF, Excel, szkennelt kép – az egész mappa egyben. A fájlokat <strong>a tartalmuk alapján</strong> ismerjük fel.</p>' +
      '<p>A fájlok <strong>nem hagyják el a gépet</strong>: a böngészőben dolgozzuk fel őket.</p>',
    actions: [{ app: [{ step: 'docs', visited: ['landing', 'docs'] }] }],
    target: { sel: 'span', text: 'Húzza ide a mappát', closest: '.border-dashed' },
    place: 'bottom',
    time: 20,
    notes:
      '<p>A pék behúzza az egész mappát. A program a tartalom alapján felismeri, mi a villanyszámla, mi a bérösszesítő, mi a hulladékigazolás.</p>' +
      '<p>Fontos: <b>semmit nem töltünk fel</b> – minden a böngészőben fut.</p>' +
      '<p class="do">Mondd: „itt húzza be a mappát” → lapozz (→), és a következő lépésben kiválasztod a mappát</p>',
  },
  {
    kicker: '1 · Papírok',
    title: '45 dokumentum, pár másodperc',
    body: '<p>Kinyerés, egységesítés, számítás, ellenőrzés – <strong>valódi feldolgozás</strong>, nem animáció. Egy hibás fájl nem állítja meg a többit.</p>',
    manual: true, // the presenter selects the folder; the bubble waits, then lands on the summary
    target: { sel: 'span', text: 'Kiszámolt mező', closest: '.rounded-xl' },
    place: 'bottom',
    time: 15,
    notes:
      '<p>Ez a valódi motor: a 45 dokumentumból <b>45 mezőt kiszámolt</b> az 54-ből, mindegyiket forrással.</p>' +
      '<p>Két figyelmeztetést is talált: egy <b>hiányzó</b> és egy <b>helyesbítő</b> számlát. Ami még hiányzik, azt csak a tulajdonos tudja.</p>' +
      '<p>Lejjebb a havi számlarács: egy pillantásra látszik a hiányzó májusi villany és a helyesbített márciusi gáz.</p>' +
      '<p class="do">VÁLASZD KI a mappát: „Mappa kiválasztása” → <b>' + FOLDER + '</b> (vagy húzd be a Finderből, utána kattints egyszer az oldalra). Várd meg az összegző mondatot → lapozz (→)</p>',
  },
  {
    kicker: '2 · Kérdések',
    title: 'Csak azt kérdezzük, ami hiányzik',
    body:
      '<p>Minden kérdés mellett ott van, <strong>miért fontos</strong>. Igen/nem gombok, nem chatbot. A válasz után a mező azonnal újraszámolódik.</p>' +
      '<p>A „Nem tudom” soha nem lesz nulla vagy „nem”.</p>',
    actions: [{ app: [{ step: 'questions' }] }, { wait: 1800 }, { app: [{ answers: OWNER_ANSWERS }] }],
    target: { sel: 'span', text: 'Miért kérdezzük', closest: '.rounded-xl' },
    place: 'left',
    time: 30,
    notes:
      '<p>Nyolc kérdés maradt – olyanok, amiket <b>semmilyen számla nem tud</b>: van-e védett terület a közelben, van-e környezetvédelmi szabályzat, volt-e korrupciós bírság.</p>' +
      '<p>Ha egy szkennelt kivonatot nem tud kiolvasni, megmutatja a képet, és a számot kérdezi meg.</p>' +
      '<p class="do">A tour beírja a tulajdonos válaszait (védett terület Nem · szabályzat Nem · ISO Nem · munkavédelem Igen · etikai kódex Nem · bejelentő Nem · beszállítói kódex Nem · korrupció Nem) → lapozz (→)</p>',
  },
  {
    kicker: '3 · Átnézés',
    title: 'Ami figyelmet igényel, az elöl van',
    body: '<p>A program magától észrevette a <strong>hiányzó májusi villanyszámlát</strong> (mérőállásokból pótolta) és a <strong>helyesbítő gázszámlát</strong>.</p>',
    actions: [{ app: [{ step: 'review' }] }],
    target: { sel: 'span', text: 'Helyesbítő számla', closest: '[data-review-card]' },
    place: 'bottom',
    time: 12,
    notes:
      '<p>Nem kell 54 sort végigkattintani. Felül az, ami <b>figyelmet igényel</b>: a májusi villanyszámla hiányzik – a program a mérőállásokból pótolta –, és a márciusi gázszámlát helyesbítették.</p>' +
      '<p class="do">→ lapozz: a tour megnyitja a helyesbítő számla forrását</p>',
  },
  {
    kicker: '3 · Átnézés',
    title: 'Minden szám mögött ott a forrás',
    body:
      '<p>Bal oldalt <strong>az eredeti számla</strong>, sárgával kiemelve a sor, amiből számoltunk. Jobb oldalt a képlet – és <strong>mire hat</strong> ez a szám.</p>',
    actions: [{ click: { sel: 'button', text: 'Megnézem a forrást', nth: 1 } }, { wait: 600 }],
    target: '[data-highlight]',
    place: 'bottom',
    wide: true,
    time: 18,
    notes:
      '<p>Ez a lényeg: <b>minden szám visszakövethető</b>. Itt a helyesbítő gázszámla, kiemelve a sor: 34 508 kWh – nem az eredeti 42 600.</p>' +
      '<p>Alatta mind a 13 gázszámla, jobbra a képlet és a függő mezők.</p>' +
      '<p class="do">→ lapozz: a tour bezárja és a jelentésre vált</p>',
  },
  {
    kicker: '4 · Jelentés',
    title: 'A jelentés, ahogy a PDF-be kerül',
    body: '<p>Összefoglaló, mind az 54 érték, és <strong>minden szám mellett a forrása</strong> – a nyomtatott PDF-ben is, forrásjegyzékkel. Kitalált pontszám nincs.</p>',
    actions: [{ app: [['inspect', null], { step: 'results' }] }],
    target: { sel: 'span', text: 'Teljes energiafelhasználás', closest: '[data-tour="key-figures"]' },
    place: 'bottom',
    time: 12,
    notes:
      '<p>Az eredmény: 587 MWh energia, 127,5 tonna CO₂-egyenérték. A gáz dominál – ez a pékség kemencéje.</p>' +
      '<p>Szándékosan <b>nincs ESG-pontszám</b> vagy minősítés: csak az, ami a papírokból tényleg kiszámolható.</p>' +
      '<p class="do">Jobbra az ellenőrzés és a letöltések; a forrásjegyzék a jelentés végén → lapozz (→)</p>',
  },
  {
    kicker: '4 · Jelentés',
    title: 'Kitöltött kérdőív, gépi adatfájl',
    body: '<p>A 22 kérdéses beszállítói kérdőív kitöltve, mellette a <strong>gépi adatfájl</strong>. Exportálás előtt megmutatjuk, mi hiányzik még.</p>',
    actions: [{ click: { sel: 'span', text: 'Beszállítói kérdőív', closest: 'button' } }, { wait: 600 }],
    target: { sel: 'span', text: 'Beszállítói kérdőív', closest: 'button' },
    place: 'left',
    time: 15,
    notes:
      '<p>A végén az, amiért az egész kellett: a <b>22 kérdéses kérdőív kitöltve</b> – ezt küldi vissza a partnernek.</p>' +
      '<p>Mellette a gépi adatfájl: <b>54 mezőből 54</b> egyezik a szervezők referenciájával ennél a cégnél.</p>' +
      '<p class="do">A tour megnyitja a kitöltött kérdőívet → lapozz (→)</p>',
  },

  /* ---------------- zárás ---------------- */

  slide(`
    <div class="kicker">A háttér</div>
    <div class="cols" style="grid-template-columns: 1fr 1.2fr">
      <div>
        <h2 style="max-width:none">Pontos, mert <span class="gold">ellenőrizhető</span></h2>
        <div class="cols" style="grid-template-columns: repeat(2, 1fr); gap:2vw">
          <div><div class="num">54/54</div><div class="num-label">mező egyezik a szervezők referenciájával</div></div>
          <div><div class="num">3/3</div><div class="num-label">mintacégen, automatikus teszttel</div></div>
        </div>
      </div>
      <div class="panel" style="display:grid; gap:2.2vh">
        <p class="muted" style="font-weight:700; letter-spacing:.1em; text-transform:uppercase; margin:0">Minden szám útja</p>
        <p class="lead" style="max-width:none; color:#fff">Dokumentum → kinyert adat → egységesítés → számítás → ellenőrzés</p>
        <p class="lead" style="max-width:none; font-size:2.3vh">Minden lépés mellett a forrás: fájl, oldal, sor. Az anomáliák kódja a beadott fájlban is ott van.</p>
        <p class="lead" style="max-width:none; font-size:2.3vh">Amit a papírokból nem lehet tudni, azt megkérdezzük – nem találjuk ki.</p>
      </div>
    </div>`, {
    title: 'A háttér és a pontosság',
    time: 20,
    notes:
      '<p>A háttérrendszer a szervezők módszertanával számol. A három mintacégen az automatikus tesztünk szerint <b>mind az 54 mező egyezik</b> a referenciával.</p>' +
      '<p class="do">[Lábjegyzet, ha kérdezik: a 03-as cég szkennelt augusztusi kivonatának összegét a tesztben kézzel adjuk meg – élőben ezt a felhasználó gépeli be a kép alapján.]</p>' +
      '<p>Minden szám mellett ott a forrása – fájl, oldal, sor –, ezért a zsűri és a partner is ellenőrizni tudja.</p>' +
      '<p class="do">→ lapozz</p>',
  }),

  slide(`
    <div class="kicker">Telepítés és adatvédelem</div>
    <h2>A cég adata <span class="gold">a cégnél marad</span></h2>
    <div class="cols" style="grid-template-columns: repeat(3, 1fr); gap:2vw">
      <div class="panel pillar"><div class="ico">▢</div><h3>Böngészőben</h3><p>Telepíthető webalkalmazás. A kamara csak a program fájljait szolgálja ki, céges adatot nem tárol; minden a felhasználó böngészőjében fut, internet nélkül is.</p></div>
      <div class="panel pillar"><div class="ico">⌂</div><h3>Saját szerveren</h3><p>Egy Docker-paranccsal a cég saját gépén vagy szerverén. Windowsra asztali alkalmazás is van.</p></div>
      <div class="panel pillar"><div class="ico">✦</div><h3>MI csak ha kéri</h3><p>Kulcs nélkül is működik. Szkennelt számlákhoz a cég saját API-kulcsa, csak megbízható modellekkel (Claude Opus 5.5 / Sonnet 5.5).</p></div>
    </div>`, {
    title: 'Telepítés és adatvédelem',
    time: 10,
    notes:
      '<p>A kamara nem akar céges adatot tárolni – és nem is kell. Az ESG Lens <b>a felhasználó böngészőjében fut</b>, telepíthető alkalmazásként, internet nélkül is.</p>' +
      '<p>Aki saját gépen szeretné, egy Docker-paranccsal elindítja, vagy Windowsra telepíti.</p>' +
      '<p>Az MI <b>nem kötelező</b>: csak a szkennelt számlákhoz kell, a cég saját kulcsával, és csak olyan modellel, amelyben megbízunk – egy rosszul kiolvasott szám rosszabb, mint egy begépelt.</p>' +
      '<p class="do">→ lapozz</p>',
  }),

  slide(`
    <div class="kicker">Ahol a vállalkozó megtalálja</div>
    <iframe src="/landing/index.html" title="ESG Lens ismertető oldal"
      style="width:100%; height:76vh; margin-top:2vh; border:0; border-radius:1.2vh; background:#fff; box-shadow:0 2vh 6vh rgba(0,0,0,.35)"></iframe>`, {
    title: 'Az ismertető oldal',
    time: 15,
    notes:
      '<p>Ez az ismertető oldal: <b>mit csinál</b>, <b>hol marad az adat</b>, és a <b>három futtatási mód</b> – böngésző, saját szerver, Windows. Az MI itt is opcionális, saját kulccsal.</p>' +
      '<p class="do">Görgess le benne egérrel (a „Futtatás” részig), majd a lapozáshoz kattints a dián kívülre vagy használd az előadói ablakot → lapozz (→)</p>',
  }),

  slide(`
    <div class="kicker">Hogyan tovább</div>
    <h2>Kinek szól, és <span class="gold">mi a következő lépés</span></h2>
    <div class="cols" style="grid-template-columns: repeat(3, 1fr); gap:2vw">
      <div class="panel pillar"><div class="ico">◎</div><h3>Kinek</h3><p>Kis- és középvállalkozásoknak, akiktől a partnerük vagy a bankjuk ESG-adatot kér.</p></div>
      <div class="panel pillar"><div class="ico">⇄</div><h3>Hogyan jut el hozzájuk</h3><p>A kamara a tagjainak, a könyvelők az ügyfeleiknek kínálhatják – ismertető oldal: /landing/.</p></div>
      <div class="panel pillar"><div class="ico">→</div><h3>Következő lépés</h3><p>A hivatalos kérdőív betöltése konfigurációból, és használat közvetlenül a Claude-ból is (MCP).</p></div>
    </div>`, {
    title: 'Hogyan tovább',
    time: 12,
    notes:
      '<p>Kinek szól? Minden kisvállalkozásnak, akitől a partnere vagy a bankja ESG-adatot kér – és ez egyre több.</p>' +
      '<p>Hogyan jut el hozzájuk? A kamara a tagjainak, a könyvelők az ügyfeleiknek adhatják.</p>' +
      '<p>Következő lépés: a kérdőív szerkezete konfigurálható, így a hivatalos változat egyszerűen betölthető. És mivel a számoló motor önálló, a Claude-ból is elérhetővé tehető: a vállalkozó felület nélkül, beszélgetve is elkészítheti a jelentést.</p>' +
      '<p class="do">→ lapozz</p>',
  }),

  slide(`
    <div class="row" style="justify-content:space-between; align-items:center; gap:4vw; width:100%">
      <div style="flex:1; min-width:0">
        <div style="width:12vh; height:12vh; border-radius:3vh; background:var(--gold-soft); display:grid; place-items:center; color:var(--gold); margin-bottom:3vh">
          <svg viewBox="0 0 20 20" style="width:6vh; height:6vh" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4" stroke-linecap="round"/></svg>
        </div>
        <h1 style="font-size:10vh">ESG Lens</h1>
        <p class="lead" style="margin-top:2vh; font-size:4vh; color:#fff; font-weight:700">ESG-jelentés. <span class="gold">Egyszerűen.</span></p>
        <p class="lead" style="margin-top:4vh; font-size:3vh; color:#fff">Csapat: <span class="gold" style="font-weight:700">PRAL</span></p>
        <p class="muted" style="margin-top:3vh; font-size:2.6vh">Köszönjük a figyelmet – várjuk a kérdéseket.</p>
      </div>
      <img src="/tour/pral-csapat.jpeg" alt="A PRAL csapat a hackatonon"
        style="flex:0 0 auto; width:min(52vw, 82vh); aspect-ratio:4/3; object-fit:cover; border-radius:2vh; box-shadow:0 2vh 6vh rgba(0,0,0,.4)" />
    </div>`, {
    title: 'Zárás',
    time: 7,
    // leaves the prototype clean for anyone who opens it after the pitch
    actions: [{ app: ['reset'] }],
    notes: '<p>Ez az ESG Lens: ESG-jelentés, egyszerűen. A <b>PRAL</b> csapat <b>köszöni</b> a figyelmet, várjuk a kérdéseket.</p>',
  }),
];
