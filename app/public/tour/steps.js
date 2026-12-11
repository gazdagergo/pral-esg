// Az ESG Lens 5 perces pitch lépései. A tour.js futtatja őket.
//
// Dia:       { kind: 'slide', title, html, notes, time, actions?, center? }
// Bemutató:  { kicker, title, body, notes, time, actions: [...], target, place?, scroll?, wide? }
//   actions: { app: [...] } · { click: cél } · { clickIf: cél } · { type: { target: cél, text } } · { scrollTo: cél } · { wait: ms }
//   app:     'reset' | 'sample' | 'processed' | { részleges állapot } | ['inspect', 'E03']   (src/store.tsx → window.__ESG_LENS__)
//   target / cél: CSS-szelektor, vagy { sel, text, within, closest, nth }
// title: a diák címe csak az előadói nézetben látszik. notes: az előadói nézet szövege. time: tervezett másodperc.

const slide = (html, extra) => Object.assign({ kind: 'slide', html }, extra);

const ORDER = ['landing', 'company', 'docs', 'processing', 'questions', 'review', 'results', 'export'];
const upTo = (step) => ORDER.slice(0, ORDER.indexOf(step) + 1);
// at a step: fresh state, the sample company, and the stepper showing every step up to here as visited
const at = (step, extra) => ['reset', 'sample', ...(step === 'docs' || step === 'processing' ? [] : ['processed']), Object.assign({ step, visited: upTo(step) }, extra)];

// what the owner of the sample company answers (hackathon/.../01_Kovaszos_Kenyer_Kft/tulajdonosi_valaszok.md)
const ANSWERS = {
  'q-may': 'meter', 'q-p01': false, 'q-p02': false, 'q-p03': true, 'q-p04': false,
  'q-p05': false, 'q-p06': false, 'q-c': false, 'q-t03': false,
};
const DONE = { answers: ANSWERS, resolved: ['r-may', 'r-gas'] };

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
      '<p>Sziasztok, mi vagyunk a <b>[csapatnév]</b>.</p>' +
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
      <div class="panel pillar"><div class="ico">1</div><h3>Feltöltés</h3><p>Egy mappa vagy ZIP. Felismerjük a számlát, a bérösszesítőt, a hulladékigazolást – a szkennelt fotót is.</p></div>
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
      <p class="lead" style="margin:3vh auto 0; max-width:60vw">A Kovászos Kenyér Kft. mintaadataival. A felület kattintható, a háttérrendszer bekötése folyamatban.</p>
    </div>`, {
    title: 'Átvezetés a demóhoz',
    time: 5,
    center: true,
    notes: '<p>Nézzük meg, hogyan látja ezt a pék.</p><p class="do">→ lapozz</p>',
  }),

  /* ---------------- élő bemutató ---------------- */

  {
    kicker: 'Kezdőlap',
    title: 'Egy cél, egy gomb',
    body: '<p>A tulajdonos nem dashboardot kap, hanem egy <strong>végigvezetett folyamatot</strong> – mint egy online adóbevallásnál.</p>',
    actions: [{ app: ['reset'] }],
    target: { sel: 'h1', text: 'ESG-jelentés' },
    place: 'right',
    time: 10,
    notes:
      '<p>Ez a kezdőlap. Nincs dashboard, nincs ESG-szakszó: egy gomb, <b>„Jelentés készítése”</b>.</p>' +
      '<p>Úgy vezetjük végig, mint egy online adóbevallás.</p>',
  },
  {
    kicker: '1 · Dokumentumok',
    title: 'Egy mappa, minden papír',
    body:
      '<p>PDF, Excel, szkennelt kép – akár egy ZIP-ben. A fájlokat <strong>automatikusan kategorizáljuk</strong>.</p>' +
      '<p>A tulajdonosi válaszfájlt szándékosan kizárjuk: azt <strong>megkérdezzük</strong>, nem beolvassuk.</p>',
    actions: [{ app: at('docs') }],
    target: { sel: 'span', text: 'Húzza ide a fájlokat', closest: '.border-dashed' },
    place: 'bottom',
    time: 15,
    notes:
      '<p>A pék bedobja az egész mappát. Mi felismerjük, mi a villanyszámla, mi a bérösszesítő, mi a hulladékigazolás.</p>' +
      '<p>Lent látszik: a nem támogatott fájlt jelezzük, a tulajdonosi válaszokat <b>nem olvassuk be</b> – azokat megkérdezzük.</p>',
  },
  {
    kicker: '2 · Feldolgozás',
    title: 'Egy hibás fájl nem állít meg semmit',
    body: '<p>A júliusi kivonat sérült. A többi dokumentum feldolgozása megy tovább, a hibás <strong>egy kattintással újrapróbálható</strong>.</p>',
    actions: [{ app: at('processing') }],
    target: { sel: 'span', text: '2025-07_uzemanyagkartya', closest: '.bg-error' },
    place: 'bottom',
    time: 15,
    notes:
      '<p>A feldolgozás fázisokra bontva látszik: kinyerés, egységesítés, számítás, ellenőrzés.</p>' +
      '<p>Ha egy fájl hibás – itt a júliusi üzemanyag-kivonat –, <b>nem áll meg</b> az egész, és egy kattintással újrapróbálható.</p>',
  },
  {
    kicker: '2 · Feldolgozás',
    title: '38 mező kész, 9 kérdés maradt',
    body: '<p>A papírokból kiszámolható mezőket kiszámoltuk. Ami hiányzik, azt <strong>nem nullázzuk ki</strong>, hanem megkérdezzük.</p>',
    actions: [{ app: at('processing') }, { app: ['processed'] }],
    target: { sel: 'span', text: 'Hiányzó információ', closest: '.rounded-xl' },
    place: 'bottom',
    time: 10,
    notes: '<p>Kész: <b>54-ből 38 mező</b> megvan a dokumentumokból. Kilenc dolgot csak a tulajdonos tud – ezekre jönnek a kérdések.</p>',
  },
  {
    kicker: '3 · Hiánypótlás',
    title: 'Az eszköz észreveszi, ami hiányzik',
    body: '<p>Nincs májusi villanyszámla. Az eszköz ezt maga veszi észre, megmondja, <strong>miért fontos</strong>, és megoldást kínál.</p>',
    actions: [{ app: at('questions') }],
    target: { sel: 'span', text: 'Miért kérdezzük', closest: '.rounded-xl' },
    place: 'left',
    time: 15,
    notes:
      '<p>Az első kérdés nem sablon: az eszköz <b>maga vette észre</b>, hogy hiányzik a májusi villanyszámla.</p>' +
      '<p>Elmondja, miért számít – enélkül a kibocsátás is alacsonyabb lenne –, és felajánlja, hogy kiszámolja a mérőállásokból.</p>',
  },
  {
    kicker: '3 · Hiánypótlás',
    title: 'Egy kattintás, és újraszámol',
    body:
      '<p>A válasz után <strong>7 mező</strong> frissült. A kérdés továbbítható a könyvelőnek vagy az irodavezetőnek.</p>' +
      '<p>A „Nem tudom” soha nem lesz nulla vagy „nem”.</p>',
    actions: [{ app: at('questions') }, { click: { sel: 'span', text: 'Számoljátok ki', closest: 'button' } }],
    target: { sel: 'button', text: 'Továbbítás' },
    place: 'bottom',
    time: 12,
    notes:
      '<p>Egy kattintás: <b>hét mező</b> újraszámolódik. A többi kérdés igen/nem gomb.</p>' +
      '<p>Kisvállalkozásnál ketten csinálják ezt: a cégvezető és az irodavezető vagy a könyvelő – a kérdést <b>át lehet adni</b> a másiknak. És ha valaki nem tudja a választ, az nem lesz nulla.</p>',
  },
  {
    kicker: '4 · Ellenőrzés',
    title: 'Ami figyelmet igényel, az elöl van',
    body: '<p>Nem kell 54 mezőt egyenként jóváhagyni. A gyanús tételek felül, a többi <strong>egy kattintással</strong> elfogadható.</p>',
    actions: [{ app: at('review', { answers: ANSWERS }) }],
    target: { sel: 'span', text: 'Helyesbítő földgázszámla', closest: 'button' },
    place: 'bottom',
    time: 12,
    notes:
      '<p>Az ellenőrzésnél nem kell 54 sort végigkattintani. Felül az, ami <b>figyelmet igényel</b>: a pótolt májusi áram és a helyesbített márciusi gáz.</p>' +
      '<p class="do">Nézzük meg a gázt.</p>',
  },
  {
    kicker: '4 · Ellenőrzés',
    title: 'Minden szám mögött ott a forrás',
    body:
      '<p>Bal oldalt az eredeti számla, kiemelve a sor, amiből számoltunk. Jobb oldalt egység, időszak, képlet – és <strong>mely mezők függnek tőle</strong>.</p>',
    actions: [{ app: at('review', { answers: ANSWERS }) }, { app: [['inspect', 'E03']] }],
    target: { sel: 'dt', text: 'Helyes mennyiség', closest: 'div' },
    place: 'bottom',
    wide: true,
    time: 18,
    notes:
      '<p>Ez a lényeg: <b>minden szám visszakövethető</b>. Itt a helyesbítő gázszámla, kiemelve a sor: 34 508 kWh, nem az eredeti 42 600.</p>' +
      '<p>Jobbra a képlet és a függő mezők: ha ezt javítom, a kibocsátás és az intenzitás is újraszámolódik, és a javítás előzménye megmarad.</p>',
  },
  {
    kicker: '5 · Eredmények',
    title: 'Érthető számok, kitalált pontszám nélkül',
    body: '<p>Energia, kibocsátás, víz, hulladék, munkavállalók, szabályzatok. Bármelyik számra kattintva látszik a forrása.</p>',
    actions: [{ app: at('results', DONE) }],
    target: { sel: 'span', text: 'Teljes energiafelhasználás', closest: '.rounded-xl' },
    place: 'bottom',
    time: 12,
    notes:
      '<p>Az eredmény: 587 MWh energia, 127,5 tonna CO₂-egyenérték. A gáz dominál – ez a pékség kemencéje.</p>' +
      '<p>Szándékosan <b>nincs ESG-pontszám</b> vagy minősítés: csak az, ami a papírokból tényleg kiszámolható.</p>',
  },
  {
    kicker: '6 · Export',
    title: 'Kitöltött kérdőív, beadható fájl',
    body: '<p>A 22 kérdéses beszállítói kérdőív kitöltve, mellette VSME-jelentés, és a verseny <strong>MKIK-ESG-2026 JSON</strong> formátuma.</p>',
    actions: [{ app: at('export', DONE) }, { click: { sel: 'span', text: 'Beszállítói kérdőív', closest: 'button' } }],
    target: { sel: 'div', text: 'Beszállítói ESG-kérdőív', closest: '.rounded-xl' },
    place: 'left',
    scroll: 'top',
    time: 15,
    notes:
      '<p>A végén az, amiért az egész kellett: a <b>22 kérdéses kérdőív kitöltve</b> – ezt küldi vissza a partnernek.</p>' +
      '<p>Mellette a VSME-jelentés és a beadható JSON. Exportálás előtt megmutatjuk, mi hiányzik még.</p>',
  },
  {
    kicker: 'Verseny mód',
    title: 'Mind az 54 mező egy nézetben',
    body: '<p>A rejtett cégre: feldolgozási állapot, a háromszoros súlyú energia- és kibocsátási mezők kiemelve, anomáliakódok, JSON. <strong>Kitalált pontosságot nem mutatunk.</strong></p>',
    actions: [{ app: at('export', Object.assign({ competition: true }, DONE)) }],
    target: 'table',
    place: 'left',
    time: 10,
    notes:
      '<p>És a versenyhez: egy sűrű munkanézet mind az 54 mezővel, kiemelve a háromszoros súlyú energia- és kibocsátási mezőket.</p>' +
      '<p>A rejtett cégnél nem írunk ki pontosságot – referencia nélkül nem mérhető.</p>' +
      '<p class="do">→ lapozz</p>',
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
      '<p class="do">[Előadás előtt ellenőrizzétek a csapattal: a referenciateszt 54/54-et mutat-e, és hogy a szkennelt kivonat a tesztben a referenciából van-e visszaszámolva.]</p>' +
      '<p>Minden szám mellett ott a forrása – fájl, oldal, sor –, ezért a zsűri és a partner is ellenőrizni tudja.</p>' +
      '<p class="do">→ lapozz</p>',
  }),

  slide(`
    <div class="kicker">Hogyan tovább</div>
    <h2>Kinek szól, és <span class="gold">mi a következő lépés</span></h2>
    <div class="cols" style="grid-template-columns: repeat(3, 1fr); gap:2vw">
      <div class="panel pillar"><div class="ico">◎</div><h3>Kinek</h3><p>Kis- és középvállalkozásoknak, akiktől a partnerük vagy a bankjuk ESG-adatot kér.</p></div>
      <div class="panel pillar"><div class="ico">⇄</div><h3>Hogyan jut el hozzájuk</h3><p>A kamara a tagjainak, a könyvelők az ügyfeleiknek kínálhatják.</p></div>
      <div class="panel pillar"><div class="ico">→</div><h3>Következő lépés</h3><p>A felület és a háttérrendszer összekötése, a hivatalos kérdőív betöltése konfigurációból.</p></div>
    </div>`, {
    title: 'Hogyan tovább',
    time: 18,
    notes:
      '<p>Kinek szól? Minden kisvállalkozásnak, akitől a partnere vagy a bankja ESG-adatot kér – és ez egyre több.</p>' +
      '<p>Hogyan jut el hozzájuk? A kamara a tagjainak, a könyvelők az ügyfeleiknek adhatják.</p>' +
      '<p>Következő lépés: a most látott felületet összekötjük a háttérrendszerrel, és a kérdőív szerkezete konfigurálható, így a hivatalos változat egyszerűen betölthető.</p>' +
      '<p class="do">→ lapozz</p>',
  }),

  slide(`
    <div style="width:16vh; height:16vh; border-radius:4vh; background:var(--gold-soft); display:grid; place-items:center; color:var(--gold); margin-bottom:4vh">
      <svg viewBox="0 0 20 20" style="width:8vh; height:8vh" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4" stroke-linecap="round"/></svg>
    </div>
    <h1 style="font-size:11vh">ESG Lens</h1>
    <p class="lead" style="margin-top:2vh; font-size:4.2vh; color:#fff; font-weight:700">ESG-jelentés. <span class="gold">Egyszerűen.</span></p>
    <p class="muted" style="margin-top:6vh; font-size:2.6vh">Köszönjük a figyelmet – várjuk a kérdéseket.</p>`, {
    title: 'Zárás',
    time: 7,
    center: true,
    // leaves the prototype clean for anyone who opens it after the pitch
    actions: [{ app: ['reset'] }],
    notes: '<p>Ez az ESG Lens: ESG-jelentés, egyszerűen. <b>Köszönjük</b>, várjuk a kérdéseket.</p>',
  }),
];
