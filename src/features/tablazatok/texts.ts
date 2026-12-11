/**
 * Plain text tables of the Táblázatok card (no React imports, so the pure logic and the tests
 * can use them). `strings.ts` wraps the same tables in `defineStrings` for components.
 * The logic writes Hungarian into the shared result types (they carry a single string); a screen
 * in English asks `tText("en", key)` with the key from `questionKey`, `formulaKey`, `anomalyKey`.
 */
export const texts = {
  hu: {
    // Questions (plain words, one click)
    "q.P01": "Van írásos környezetvédelmi szabályzatuk vagy politikájuk?",
    "q.P02": "Van tanúsított környezetirányítási rendszerük (például ISO 14001)?",
    "q.P03": "Van írásos munkavédelmi szabályzatuk?",
    "q.P04": "Van etikai kódexük vagy korrupcióellenes szabályzatuk?",
    "q.P05":
      "Működtetnek visszaélés-bejelentési rendszert, ahol a dolgozók problémát jelezhetnek, akár név nélkül is?",
    "q.P06": "Van beszállítói magatartási kódexük, amelyet a beszállítóiktól elvárnak?",
    "q.C00": "Volt-e korrupció vagy vesztegetés miatti elítélésük vagy bírságuk 2025-ben?",
    "q.C01": "Hány elítélés volt korrupció vagy vesztegetés miatt 2025-ben?",
    "q.C02": "Mennyi volt a korrupció vagy vesztegetés miatti bírság összesen 2025-ben (forint)?",
    "q.T01": "Mekkora a telephely teljes területe négyzetméterben?",
    "q.T02": "Ebből mennyi a beépített vagy burkolt terület négyzetméterben?",
    "q.T03":
      "Van védett természeti terület (például Natura 2000 vagy nemzeti park) a telephelytől 1 kilométeren belül?",
    "q.J03": "A dolgozók hány százalékára vonatkozik kollektív szerződés?",
    "h.C01": "Egész szám.",
    "h.C02": "Egész forintösszeg. Ha nem volt bírság, írjon 0-t.",
    "h.T03": "Ha bizonytalan, nézze meg egy természetvédelmi térképen a telephely címét.",
    "h.J03": "Ha nincs kollektív szerződés, írjon 0-t.",
    // Formulas shown under "Honnan?"
    "f.T01": "A telephelyek összterületének összege a cégadatokból",
    "f.T02": "A telephelyek beépített vagy burkolt területének összege a cégadatokból",
    "f.T03": "A cégvezető válasza",
    "f.H01": "Σ átadott mennyiség (kg ÷ 1000, tonna változatlanul)",
    "f.H02": "Σ azon tételek mennyisége, amelyek hulladékkódja csillaggal (*) jelölt",
    "f.H03": "Összes hulladék − veszélyes hulladék",
    "f.H04": "Σ azon tételek mennyisége, amelyek kezelési kódja R2–R11",
    "f.H05": "Σ azon tételek mennyisége, amelyek kezelési kódja R1",
    "f.H06": "Σ azon tételek mennyisége, amelyek kezelési kódja D-vel kezdődik",
    "f.H07": "Újrahasznosításra átadott (R2–R11) ÷ összes hulladék × 100",
    "f.M01": "A 2025.12.31-én munkaviszonyban állók száma (nincs kilépési dátum)",
    "f.M02": "Az év végi állományból a férfiak száma",
    "f.M03": "Az év végi állományból a nők száma",
    "f.M04": "Nők száma ÷ év végi létszám × 100",
    "f.M05": "Az év végi állományból a határozatlan idejű szerződésesek száma",
    "f.M06": "Az év végi állományból a határozott idejű szerződésesek száma",
    "f.M07": "Az év végi állományból a heti 40 órás (teljes munkaidős) dolgozók száma",
    "f.M08": "Az év végi állományból a heti 40 óránál kevesebbet dolgozók száma",
    "f.M09": "A kilépési dátummal rendelkezők száma 2025-ben",
    "f.M10": "Kilépők ÷ ((nyitó létszám 01.01. + záró létszám 12.31.) ÷ 2) × 100",
    "f.S01":
      "A legalább 1 nap munkaképtelenséggel járó bejegyzések száma (a „csak elsősegély” nem baleset)",
    "f.S02": "A halálosként jelölt balesetek száma",
    "f.S03": "Σ havi ledolgozott órák a munkaidő-nyilvántartásból",
    "f.S04": "Balesetek száma ÷ ledolgozott órák × 1 000 000",
    "f.J01": "Minden év végi dolgozó alapbére ≥ 290 800 Ft × heti óra ÷ 40",
    "f.J02":
      "(férfi átlagos órabér − női átlagos órabér) ÷ férfi átlagos órabér × 100; órabér = havi alapbér ÷ (heti óra × 52 ÷ 12), év végi állomány",
    "f.J03": "A kollektív szerződés hatálya alá tartozók száma ÷ év végi létszám × 100",
    "f.J04": "Az év végi férfi állomány képzési óráinak átlaga",
    "f.J05": "Az év végi női állomány képzési óráinak átlaga",
    "f.J06": "Az év végi állomány képzési óráinak átlaga",
    "f.C01": "A cégvezető válasza (korrupció miatti elítélések száma)",
    "f.C02": "A cégvezető válasza (korrupció miatti bírság, Ft)",
    "f.P01": "A cégvezető válasza",
    "f.P02": "A cégvezető válasza",
    "f.P03": "A cégvezető válasza",
    "f.P04": "A cégvezető válasza",
    "f.P05": "A cégvezető válasza",
    "f.P06": "A cégvezető válasza",
    "a.OSZLOP_HIANYZIK":
      "A(z) {file} fájlban nem találtuk ezeket az oszlopokat: {cols}. Ezért a hozzájuk tartozó értékeket nem számoltuk. Nevezze át az oszlopfejlécet, vagy írja be az értéket kézzel.",
    "f.missing": "Hiányzik hozzá a feltöltött fájl, ezért nem számolható",
    // Anomalies. The Hungarian ones carry the details ({...}); the English ones are generic.
    "a.FLOTTA_VALTOZAS":
      "Ez a jármű szerepel az üzemanyag-kivonatokon, de a 2025.12.31-i flottalistán nincs rajta: {plates}. Valószínűleg év közben eladták vagy kivonták, az üzemanyaga viszont beleszámít a Scope 1-be.",
    "a.MERTEKEGYSEG_TONNA":
      "A hulladékigazolásokon {n} tétel tonnában van megadva, a többi kilogrammban. Átváltottuk, így nem keveredik össze.",
    "a.MINIMALBER_ALATT":
      "{n} dolgozó alapbére a heti munkaidejéhez tartozó minimálbér alatt van ({ids}). Ellenőrizze a bérszámfejtést.",
  },
  en: {
    "q.P01": "Does the company have a written environmental policy?",
    "q.P02": "Does it have a certified environmental management system (for example ISO 14001)?",
    "q.P03": "Does it have a written occupational health and safety policy?",
    "q.P04": "Does it have a code of ethics or an anti-corruption policy?",
    "q.P05":
      "Is there a whistleblowing channel where employees can report problems, even anonymously?",
    "q.P06": "Does it have a supplier code of conduct that suppliers are expected to follow?",
    "q.C00": "Was there a conviction or fine for corruption or bribery in 2025?",
    "q.C01": "How many convictions for corruption or bribery were there in 2025?",
    "q.C02": "What was the total fine for corruption or bribery in 2025 (HUF)?",
    "q.T01": "What is the total area of the site in square metres?",
    "q.T02": "How much of it is built-up or paved, in square metres?",
    "q.T03":
      "Is there a protected natural area (for example Natura 2000 or a national park) within 1 kilometre of the site?",
    "q.J03": "What percentage of employees are covered by a collective agreement?",
    "h.C01": "A whole number.",
    "h.C02": "A whole amount in forints. If there was no fine, enter 0.",
    "h.T03": "If unsure, look up the site address on a nature conservation map.",
    "h.J03": "If there is no collective agreement, enter 0.",
    "f.T01": "Sum of the total area of all sites, from the company data",
    "f.T02": "Sum of the built-up or paved area of all sites, from the company data",
    "f.T03": "The manager's answer",
    "f.H01": "Σ quantity handed over (kg ÷ 1000, tonnes unchanged)",
    "f.H02": "Σ quantity of items whose waste code is marked with an asterisk (*)",
    "f.H03": "Total waste − hazardous waste",
    "f.H04": "Σ quantity of items with treatment code R2–R11",
    "f.H05": "Σ quantity of items with treatment code R1",
    "f.H06": "Σ quantity of items whose treatment code starts with D",
    "f.H07": "Handed over for recycling (R2–R11) ÷ total waste × 100",
    "f.M01": "Employees on 31 Dec 2025 (no leaving date)",
    "f.M02": "Men among the year-end staff",
    "f.M03": "Women among the year-end staff",
    "f.M04": "Women ÷ year-end headcount × 100",
    "f.M05": "Year-end staff on permanent contracts",
    "f.M06": "Year-end staff on fixed-term contracts",
    "f.M07": "Year-end staff working a full 40 hours a week",
    "f.M08": "Year-end staff working fewer than 40 hours a week",
    "f.M09": "Employees with a leaving date in 2025",
    "f.M10": "Leavers ÷ ((opening headcount 1 Jan + closing headcount 31 Dec) ÷ 2) × 100",
    "f.S01": "Entries with at least 1 day of incapacity (first-aid only is not an accident)",
    "f.S02": "Accidents marked as fatal",
    "f.S03": "Σ monthly hours worked from the time records",
    "f.S04": "Accidents ÷ hours worked × 1 000 000",
    "f.J01": "Every year-end employee's base pay ≥ HUF 290,800 × weekly hours ÷ 40",
    "f.J02":
      "(men's average hourly pay − women's average hourly pay) ÷ men's average hourly pay × 100; hourly pay = monthly base ÷ (weekly hours × 52 ÷ 12), year-end staff",
    "f.J03": "Employees covered by a collective agreement ÷ year-end headcount × 100",
    "f.J04": "Average training hours of the year-end male staff",
    "f.J05": "Average training hours of the year-end female staff",
    "f.J06": "Average training hours of the year-end staff",
    "f.C01": "The manager's answer (convictions for corruption)",
    "f.C02": "The manager's answer (fines for corruption, HUF)",
    "f.P01": "The manager's answer",
    "f.P02": "The manager's answer",
    "f.P03": "The manager's answer",
    "f.P04": "The manager's answer",
    "f.P05": "The manager's answer",
    "f.P06": "The manager's answer",
    "a.OSZLOP_HIANYZIK":
      "We could not find these columns in {file}: {cols}. The values that need them were not calculated. Rename the column headers or type the value in by hand.",
    "f.missing": "The file it needs was not uploaded, so it cannot be calculated",
    "a.FLOTTA_VALTOZAS":
      "A vehicle appears on the fuel statements but not on the fleet list of 31 Dec 2025. It was probably sold or retired during the year, but its fuel still counts towards Scope 1.",
    "a.MERTEKEGYSEG_TONNA":
      "Some waste certificates are given in tonnes, the others in kilograms. We converted them so they do not get mixed up.",
    "a.MINIMALBER_ALATT":
      "Some employees' base pay is below the minimum wage for their weekly hours. Check the payroll.",
  },
};

export type TextKey = keyof typeof texts.hu;

/** Fills `{name}` placeholders. Used by the logic (Hungarian) and by screens (either language). */
export function tText(
  lang: "hu" | "en",
  key: TextKey,
  vars?: Record<string, string | number>,
): string {
  let s: string = texts[lang][key] ?? texts.hu[key] ?? key;
  for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** Keys a screen needs to translate what the logic returned (the results carry Hungarian). */
export const questionKey = (id: string) => `q.${id}` as TextKey;
export const hintKey = (id: string) => `h.${id}` as TextKey;
export const formulaKey = (id: string) => `f.${id}` as TextKey;
export const anomalyKey = (code: string) => `a.${code}` as TextKey;
