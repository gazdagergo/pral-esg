import { defineStrings } from "@/i18n";

export const useS = defineStrings({
  hu: {
    nav: "Javaslatok",
    title: "Hol érdemes kezdeni",
    intro:
      "Ez a cég saját számaiból, egyszerű szabályokkal készült. Nem tanács és nem ígéret: a lépések költségét és megtérülését Önnek kell felmérnie.",
    simulated: "Fiktív cég és fiktív adatok (versenycsomag).",
    emptyTitle: "Még nincs feltöltött mappa",
    emptyBody: "Előbb húzza be a cég mappáját, utána itt látja, mi adja a kibocsátást.",
    emptyLink: "Mappa feltöltése",
    noDataTitle: "Nincs elég adat a javaslatokhoz",
    noDataBody:
      "Még nincs kiszámolt kibocsátás. Válaszoljon a nyitott kérdésekre az ellenőrzésben.",
    noDataLink: "Az ellenőrzés megnyitása",
    chartTitle: "Mi adja a kibocsátást",
    chartUnit: "tonna CO2e",
    scope1: "1. hatókör",
    scope2: "2. hatókör",
    share: "{p}%",
    tonnes: "{t} t",
    adviceTitle: "Három javaslat a legnagyobb tételekhez",
    adviceShare: "Ez a kibocsátás {p}%-a.",
    ruleBased: "Szabály alapú javaslat, nem egyedi szakértői vélemény.",
    foldgaz: "Földgáz",
    gazolaj: "Gázolaj",
    benzin: "Benzin",
    lpg: "PB-gáz",
    villamos: "Villamos energia",
    tavho: "Távhő",
    "a.foldgaz":
      "Nézze meg, hol megy el a hő: szigetelés, légzárás, a fűtés hőmérséklet-szabályozása. Ellenőrizze, mikor üzemel a berendezés feleslegesen.",
    "a.gazolaj":
      "Takarékos vezetési tréning a sofőröknek, üresjárat és túlterhelés visszafogása, és a flotta legrégebbi járműveinek cseréjének vizsgálata.",
    "a.benzin":
      "Nézze át, mely utak kiválthatók (összevonás, online ügyintézés), és vizsgálja meg a ritkán használt autók cseréjét.",
    "a.lpg":
      "Ellenőrizze, mire megy a PB-gáz (targonca, fűtés), és hogy van-e rá kisebb fogyasztású vagy elektromos megoldás.",
    "a.villamos":
      "Mérje fel a legnagyobb fogyasztókat (világítás, hűtés, gépek), és nézze meg, mennyi áramot lehetne saját napelemmel kiváltani.",
    "a.tavho":
      "Szabályozza a fűtést zónánként és időben, és nézze át, nincs-e fűtve olyan terület, amit nem használnak.",
  },
  en: {
    nav: "Suggestions",
    title: "Where to start",
    intro:
      "This is built from the company's own numbers with simple rules. It is not advice and not a promise: you need to assess the cost and payback of each step.",
    simulated: "Fictional company and fictional data (competition pack).",
    emptyTitle: "No folder uploaded yet",
    emptyBody: "Drop the company folder first, then you can see what drives the emissions here.",
    emptyLink: "Upload a folder",
    noDataTitle: "Not enough data for suggestions",
    noDataBody: "No emissions have been calculated yet. Answer the open questions in the check.",
    noDataLink: "Open the check",
    chartTitle: "What drives the emissions",
    chartUnit: "tonnes CO2e",
    scope1: "Scope 1",
    scope2: "Scope 2",
    share: "{p}%",
    tonnes: "{t} t",
    adviceTitle: "Three suggestions for the biggest items",
    adviceShare: "This is {p}% of the emissions.",
    ruleBased: "Rule-based suggestion, not an individual expert opinion.",
    foldgaz: "Natural gas",
    gazolaj: "Diesel",
    benzin: "Petrol",
    lpg: "LPG",
    villamos: "Electricity",
    tavho: "District heat",
    "a.foldgaz":
      "Find where the heat goes: insulation, draught sealing, heating temperature control. Check when equipment runs without need.",
    "a.gazolaj":
      "Economical driving training for drivers, less idling and overloading, and look into replacing the oldest vehicles in the fleet.",
    "a.benzin":
      "Review which trips can be replaced (combining, online errands) and look into replacing rarely used cars.",
    "a.lpg":
      "Check what the LPG is used for (forklifts, heating) and whether a lower-consumption or electric option exists.",
    "a.villamos":
      "Survey the biggest consumers (lighting, cooling, machines) and see how much power your own solar panels could replace.",
    "a.tavho":
      "Control heating by zone and by time, and check that no unused area is being heated.",
  },
});
