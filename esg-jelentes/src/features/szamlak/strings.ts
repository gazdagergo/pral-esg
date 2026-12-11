/**
 * Texts of the invoice part: anomaly messages, question texts, formulas and source notes.
 * `defineStrings` is a React hook and the calculation is pure, so this is the same hu/en
 * dictionary with a plain `tr(lang, key, vars)`; `{name}` placeholders as everywhere else.
 */
export type SzLang = "hu" | "en";

const hu = {
  // Month labels and short words
  "month.1": "január",
  "month.2": "február",
  "month.3": "március",
  "month.4": "április",
  "month.5": "május",
  "month.6": "június",
  "month.7": "július",
  "month.8": "augusztus",
  "month.9": "szeptember",
  "month.10": "október",
  "month.11": "november",
  "month.12": "december",
  "what.villamos": "villamosenergia-számla",
  "what.foldgaz": "földgázszámla",
  "what.tavho": "távhőszámla",
  "what.viz": "víz- és csatornaszámla",
  "what.uzemanyag": "üzemanyagkártya-kivonat",
  "what.pb": "PB-gázszámla",
  "range.one": "{y}. {m1}",
  "range.many": "{y}. {m1} – {m2}",

  // Anomaly messages
  "scan.label": "{range}, {page}. oldal",
  "an.hianyzo.bridged":
    "Hiányzik a(z) {what} a(z) {range} időszakra. A szomszédos számlák mérőállásából számoltuk ({qty} {unit}). Kérje újra a szolgáltatótól.",
  "an.hianyzo.ask":
    "Hiányzik a(z) {what} a(z) {range} időszakra, és a mérőállásokból sem pótolható. Kérjük, adja meg a számot lent.",
  "an.hianyzo.none": "Nincs {what} a mappában, ezért nullával számoltunk. Ha van, töltse fel.",
  "an.helyesbito":
    "A(z) {period} {what} helyesbítő számlával javított ({file}). A helyesbített mennyiséget vettük, a kettőt nem adtuk össze.",
  "an.atnyulik":
    "A(z) {file} időszaka ({period}) átnyúlik a tárgyéven. Csak a 2025-re eső napokat számoltuk ({share}%).",
  "an.szkennelt":
    "A(z) {file} csak képként érhető el. A számot Önnek kell beírnia a képről (lent kérdezzük).",
  "an.nemuzemanyag":
    "A(z) {file} kivonaton {count} tétel nem üzemanyag ({items}). Ezeket nem számoltuk bele.",
  "an.mj":
    "A(z) {file} gázszámla MJ-ban, vagy m³ és hőérték alapján számol. Átszámoltuk kWh-ra (MJ / 3,6).",
  "an.gj": "A(z) {file} távhőszámla GJ-ban számol. Átszámoltuk kWh-ra (1 GJ = 277,78 kWh).",
  "an.darabkg":
    "A(z) {file} PB-gázt darabszámban (palack) számláz: {pieces} db × {per} kg = {kg} kg. Kilogrammban számoltunk.",
  "an.kiugro":
    "A(z) {period} {what} szokatlanul {dir}: {qty} {unit} (a többi hónap középértéke {median} {unit}).",
  "an.kiugro.high": "magas",
  "an.kiugro.low": "alacsony",
  "an.kiugro.solar":
    "A napelem {month} havi betáplálási aránya szokatlanul {dir}: {share}% (a többi hónapban kb. {median}%). Ellenőrizze a kimutatást.",
  "an.napelem.fallback":
    "A napelem-kimutatásban nincs „helyben felhasznált” oszlop; a megtermelt és a betáplált különbségét vettük.",

  // Questions
  "q.scan": "Írja be a képről a gázolaj literek összegét ({file}).",
  "q.scan.hint": "Csak a gázolaj sorokat adja össze. Az AdBlue és a bolti tételek nem üzemanyag.",
  "q.scan.benzin":
    "Van benzin (Benzin 95) sor a szkennelt kivonaton ({range})? Írja be a benzin literek összegét az összes oldalról, vagy 0-t, ha nincs.",
  "q.scan.benzin.hint":
    "Nézze meg a kivonat minden oldalát (a fájlnévben „SZKENNELT” szerepel). Csak a benzin sorokat adja össze, a gázolajat már megkérdeztük.",
  "q.unreadable":
    "A(z) {file} számlából nem sikerült kiolvasni a mennyiséget. Írja be a számláról ({unit}).",
  "q.scan.villamos": "Írja be a képről a villamos fogyasztást kWh-ban ({file}).",
  "q.scan.foldgaz": "Írja be a képről az elszámolt gázmennyiséget kWh-ban ({file}).",
  "q.scan.viz": "Írja be a képről a vízfogyasztást m³-ben ({file}).",
  "q.scan.generic": "Olvassa le a számot a képről ({file}).",
  "q.gap.villamos": "Írja be a(z) {range} villamosenergia-fogyasztást (kWh).",
  "q.gap.foldgaz": "Írja be a(z) {range} gázfogyasztást (kWh).",
  "q.gap.tavho": "Írja be a(z) {range} távhő-fogyasztást (kWh).",
  "q.gap.viz": "Írja be a(z) {range} vízfogyasztást (m³).",
  "q.gap.uzemanyag": "Írja be a(z) {range} gázolaj-fogyasztást (liter).",
  "q.gap.hint": "Ez a számla hiányzik, és a szomszédos mérőállásokból sem számolható.",
  "q.gap.uzemanyag.hint":
    "A kártya havi kivonatát nem találjuk. Ha benzint is tankoltak, azt a pulton javíthatja.",
  "src.zold.nincs":
    "A villanyszámlákon nincs származási garanciával igazolt megújuló termék, ezért a vásárolt áram nem megújuló.",
  "q.arbevetel": "Mekkora volt a tavalyi nettó árbevételük (millió Ft)?",
  "q.arbevetel.hint": "A cégadatok fájlban nem találtuk. A kibocsátás-intenzitáshoz kell.",

  // Formulas
  "f.E01": "Σ havi hálózati villamos kWh (számlák, tárgyévre arányosítva) / 1000",
  "f.E02": "Σ napelem „helyben felhasznált” kWh / 1000 (a betáplált rész nem számít)",
  "f.E03": "Σ havi földgáz kWh (számlák, tárgyévre arányosítva) / 1000",
  "f.E04": "Σ távhő kWh (GJ × 277,78) / 1000",
  "f.E05": "Σ gázolaj liter × 10 kWh/l / 1000",
  "f.E06": "Σ benzin liter × 9,1 kWh/l / 1000",
  "f.E07": "Σ PB-gáz kg × 12,8 kWh/kg / 1000 (palack: darab × 11,5 kg)",
  "f.E08": "E01 + E02 + E03 + E04 + E05 + E06 + E07",
  "f.E09.nem": "E02 (saját napelem). A számlákon nincs származási garancia.",
  "f.E09.igen": "E02 + E01 (a számlán származási garancia szerepel)",
  "f.E10": "E08 − E09",
  "f.E11": "E09 / E08 × 100",
  "f.G01":
    "földgáz kWh × 0,202 + gázolaj l × 2,66 + benzin l × 2,31 + PB-gáz kg × 2,94 (kg CO2e), / 1000",
  "f.G02": "(hálózati villany kWh × 0,23 + távhő kWh × 0,18) / 1000, helyalapú",
  "f.G03": "G01 + G02",
  "f.G04": "G03 / nettó árbevétel (millió Ft)",
  "f.V01": "Σ vízfogyasztás m³ (víz- és csatornaszámlák, tárgyévre arányosítva), egészre kerekítve",

  // Sources
  "src.utility": "{period}: {qty} {unit}",
  "src.share": "{period}: {qty} {unit}, ebből 2025-re eső rész {part} {unit}",
  "src.corrected": "helyesbítő számla szerint {qty} {unit} (az eredeti helyett)",
  "src.bridge":
    "Nyitó mérőállás {open} − előző számla záró mérőállása {close} = {diff} {unit} a hiányzó időszakra",
  "src.bridge.gas":
    "mérőállás-különbség {diff} m³ × átlagos hőérték {heat} MJ/m³ / 3,6 = {qty} kWh",
  "src.fuel": "{n} {product} tétel: {liters} liter",
  "src.scan": "begépelt érték a képről: {qty} {unit}",
  "src.ai": "MI olvasta a számla szövegéből: {qty} {unit}. Ellenőrizze a számlán!",
  "an.ai":
    "A(z) {file} számla elrendezését nem ismertük, a mennyiséget a modell olvasta ki a szövegből. Nézze meg a számlán, és hagyja jóvá.",
  "src.ai.img": "MI olvasta a képről: {qty} {unit}. Ellenőrizze a számlán!",
  "an.ai.img":
    "A(z) {file} szkennelt számla mennyiségét a modell olvasta ki a képről. Nézze meg a számlán, és hagyja jóvá.",
  "src.scan.ocr":
    "MI olvasta a képről, {ok}/{n} sor ellenőrizve, a felhasználó jóváhagyta: {qty} {unit}",
  "src.gap": "begépelt érték a hiányzó időszakra: {qty} {unit}",
  "src.solar": "napelem-kimutatás, {rows} havi sor, helyben felhasznált: {kwh} kWh",
  "src.pb": "{what}: {kg} kg",
  "src.cegadatok": "cégadatok: nettó árbevétel {value} millió Ft",
  "src.answer": "a cégvezető válasza",
  "src.none": "nincs ilyen számla a mappában",
};

const en: Record<keyof typeof hu, string> = {
  "month.1": "January",
  "month.2": "February",
  "month.3": "March",
  "month.4": "April",
  "month.5": "May",
  "month.6": "June",
  "month.7": "July",
  "month.8": "August",
  "month.9": "September",
  "month.10": "October",
  "month.11": "November",
  "month.12": "December",
  "what.villamos": "electricity invoice",
  "what.foldgaz": "natural gas invoice",
  "what.tavho": "district heating invoice",
  "what.viz": "water and sewage invoice",
  "what.uzemanyag": "fuel card statement",
  "what.pb": "LPG invoice",
  "range.one": "{m1} {y}",
  "range.many": "{m1} – {m2} {y}",

  "scan.label": "{range}, page {page}",
  "an.hianyzo.bridged":
    "The {what} for {range} is missing. We worked it out from the meter readings of the neighbouring invoices ({qty} {unit}). Ask the supplier for a copy.",
  "an.hianyzo.ask":
    "The {what} for {range} is missing and cannot be worked out from meter readings. Please enter the number below.",
  "an.hianyzo.none":
    "There is no {what} in the folder, so we used zero. Upload it if you have one.",
  "an.helyesbito":
    "The {what} for {period} is corrected by a correction invoice ({file}). We used the corrected quantity and did not add the two.",
  "an.atnyulik":
    "The period of {file} ({period}) runs past the reporting year. Only the days in 2025 were counted ({share}%).",
  "an.szkennelt":
    "{file} is only available as an image. You need to type the number from the image (asked below).",
  "an.nemuzemanyag":
    "The statement {file} has {count} items that are not fuel ({items}). They were left out.",
  "an.mj":
    "The gas invoice {file} is in MJ, or in m³ with a heat value. Converted to kWh (MJ / 3.6).",
  "an.gj": "The district heating invoice {file} is in GJ. Converted to kWh (1 GJ = 277.78 kWh).",
  "an.darabkg":
    "The invoice {file} bills LPG by bottle: {pieces} pcs × {per} kg = {kg} kg. We calculated in kilograms.",
  "an.kiugro":
    "The {what} for {period} is unusually {dir}: {qty} {unit} (the other months are around {median} {unit}).",
  "an.kiugro.high": "high",
  "an.kiugro.low": "low",
  "an.kiugro.solar":
    "The grid feed-in share of the solar system in {month} is unusually {dir}: {share}% (about {median}% in the other months). Please check the sheet.",
  "an.napelem.fallback":
    "The solar sheet has no 'used on site' column; we took produced minus fed into the grid.",

  "q.scan": "Type the total litres of diesel from the image ({file}).",
  "q.scan.hint": "Add up the diesel lines only. AdBlue and shop items are not fuel.",
  "q.scan.benzin":
    "Is there a petrol (Benzin 95) line on the scanned statement ({range})? Type the total petrol litres over all pages, or 0 if there is none.",
  "q.scan.benzin.hint":
    "Check every page of the statement (the file name contains “SZKENNELT”). Add up the petrol lines only; diesel was already asked.",
  "q.unreadable":
    "We could not read the quantity from {file}. Please type it from the invoice ({unit}).",
  "q.scan.villamos": "Type the electricity consumption in kWh from the image ({file}).",
  "q.scan.foldgaz": "Type the settled gas amount in kWh from the image ({file}).",
  "q.scan.viz": "Type the water consumption in m³ from the image ({file}).",
  "q.scan.generic": "Read the number from the image ({file}).",
  "q.gap.villamos": "Enter the electricity consumption for {range} (kWh).",
  "q.gap.foldgaz": "Enter the gas consumption for {range} (kWh).",
  "q.gap.tavho": "Enter the district heating consumption for {range} (kWh).",
  "q.gap.viz": "Enter the water consumption for {range} (m³).",
  "q.gap.uzemanyag": "Enter the diesel consumption for {range} (litres).",
  "q.gap.hint":
    "This invoice is missing and cannot be worked out from the neighbouring meter readings.",
  "q.gap.uzemanyag.hint":
    "We cannot find the monthly card statement. If petrol was bought too, you can correct it on the dashboard.",
  "src.zold.nincs":
    "The electricity invoices show no renewable product proven by a guarantee of origin, so the purchased power is not renewable.",
  "q.arbevetel": "What was your net revenue last year (million HUF)?",
  "q.arbevetel.hint":
    "We did not find it in the company data file. It is needed for the emission intensity.",

  "f.E01": "Σ monthly grid electricity kWh (invoices, pro-rated to the year) / 1000",
  "f.E02": "Σ solar 'used on site' kWh / 1000 (the part fed into the grid does not count)",
  "f.E03": "Σ monthly natural gas kWh (invoices, pro-rated to the year) / 1000",
  "f.E04": "Σ district heating kWh (GJ × 277.78) / 1000",
  "f.E05": "Σ diesel litres × 10 kWh/l / 1000",
  "f.E06": "Σ petrol litres × 9.1 kWh/l / 1000",
  "f.E07": "Σ LPG kg × 12.8 kWh/kg / 1000 (bottle: pieces × 11.5 kg)",
  "f.E08": "E01 + E02 + E03 + E04 + E05 + E06 + E07",
  "f.E09.nem": "E02 (own solar). No green electricity contract.",
  "f.E09.igen": "E02 + E01 (green electricity contract, guarantees of origin)",
  "f.E10": "E08 − E09",
  "f.E11": "E09 / E08 × 100",
  "f.G01":
    "natural gas kWh × 0.202 + diesel l × 2.66 + petrol l × 2.31 + LPG kg × 2.94 (kg CO2e), / 1000",
  "f.G02": "(grid electricity kWh × 0.23 + district heating kWh × 0.18) / 1000, location-based",
  "f.G03": "G01 + G02",
  "f.G04": "G03 / net revenue (million HUF)",
  "f.V01":
    "Σ water m³ (water and sewage invoices, pro-rated to the year), rounded to a whole number",

  "src.utility": "{period}: {qty} {unit}",
  "src.share": "{period}: {qty} {unit}, of which in 2025: {part} {unit}",
  "src.corrected": "per the correction invoice {qty} {unit} (instead of the original)",
  "src.bridge":
    "Opening meter reading {open} − previous invoice closing reading {close} = {diff} {unit} for the missing period",
  "src.bridge.gas":
    "meter difference {diff} m³ × average heat value {heat} MJ/m³ / 3.6 = {qty} kWh",
  "src.fuel": "{n} {product} items: {liters} litres",
  "src.scan": "typed from the image: {qty} {unit}",
  "src.ai":
    "Read by the AI model from the invoice text: {qty} {unit}. Please check it on the invoice.",
  "an.ai":
    "We did not know the layout of {file}; the quantity was read from its text by the model. Check it on the invoice and approve it.",
  "src.ai.img":
    "Read by the AI model from the image: {qty} {unit}. Please check it on the invoice.",
  "an.ai.img":
    "The quantity of the scanned invoice {file} was read from the image by the model. Check it on the invoice and approve it.",
  "src.scan.ocr":
    "Read from the image by AI, {ok}/{n} lines checked, approved by the user: {qty} {unit}",
  "src.gap": "typed for the missing period: {qty} {unit}",
  "src.solar": "solar sheet, {rows} monthly rows, used on site: {kwh} kWh",
  "src.pb": "{what}: {kg} kg",
  "src.cegadatok": "company data: net revenue {value} million HUF",
  "src.answer": "the owner's answer",
  "src.none": "no such invoice in the folder",
};

export type SzKey = keyof typeof hu;
const dict: Record<SzLang, Record<SzKey, string>> = { hu, en };

export function tr(lang: SzLang, key: SzKey, vars?: Record<string, string | number>): string {
  let s = dict[lang][key] ?? hu[key] ?? key;
  for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** Number as shown in a sentence: Hungarian comma / English dot, at most `d` decimals. */
export function fmt(lang: SzLang, n: number, d = 0): string {
  return n.toLocaleString(lang === "hu" ? "hu-HU" : "en-GB", {
    maximumFractionDigits: d,
    minimumFractionDigits: 0,
  });
}
