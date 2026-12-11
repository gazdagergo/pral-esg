/**
 * Plain text tables of the owner-questions part (no React, so the pure logic and the tests can
 * use them). `strings.ts` wraps the same tables in `defineStrings` for components.
 * The questions carry Hungarian text (the shared Question type has one string); a screen in
 * English asks `tt("en", key)` with the key from `keyOf`.
 */
export const texts = {
  hu: {
    "q.jarmu": "Mi történt ezzel a járművel: {plates}? (például eladták, kivonták, lecserélték)",
    "h.jarmu":
      "Az üzemanyag-kivonaton szerepel, de a flottalistán már nincs rajta. Elég egy mondat.",
    "q.cert": "Milyen tanúsítványaik vannak (például ISO 14001, ISO 9001, IFS)?",
    "h.cert": "Ha nincs, nyomja meg a Kihagyom gombot.",
    "q.vizstressz": "Vízhiányos (vízstresszes) területen működnek?",
    "h.vizstressz": "Ha nem tudja, kérdezze meg a vízművet vagy a könyvelőjét.",
    "q.lair":
      "Jogszabály kötelezi önöket légszennyező-anyag kibocsátás jelentésére (LAIR, E-PRTR)?",
    "h.lair": "A legtöbb kisvállalkozásnál a válasz nem.",
    "q.tervek":
      "Milyen fenntarthatósági lépéseket terveznek (például napelem, járműcsere, tréning)?",
    "h.tervek": "Szabadon leírhatja. Ha még nincs terv, nyomja meg a Kihagyom gombot.",
    // Report
    "r.jarmu": "Az eladott vagy kivont jármű magyarázata",
    "r.cert": "Tanúsítványok",
    "r.vizstressz": "Vízstresszes területen működik",
    "r.lair": "Légszennyezés-jelentési kötelezettség (LAIR, E-PRTR)",
    "r.tervek": "Tervezett fenntarthatósági lépések",
    "r.source": "A cégvezető válasza",
    "r.noData": "nincs adat",
    "r.yes": "igen",
    "r.no": "nem",
    // Question card
    textLabel: "Az Ön válasza",
    skip: "Kihagyom",
    textHelp: "Nem kötelező. Egy-két mondat elég.",
  },
  en: {
    "q.jarmu": "What happened to this vehicle: {plates}? (for example sold, retired, replaced)",
    "h.jarmu":
      "It is on the fuel statements but no longer on the fleet list. One sentence is enough.",
    "q.cert": "Which certifications do you hold (for example ISO 14001, ISO 9001, IFS)?",
    "h.cert": "If none, press Skip.",
    "q.vizstressz": "Do you operate in a water-stressed area?",
    "h.vizstressz": "If unsure, ask the water utility or your accountant.",
    "q.lair": "Are you legally required to report air pollutant emissions (LAIR, E-PRTR)?",
    "h.lair": "For most small businesses the answer is no.",
    "q.tervek":
      "Which sustainability steps are you planning (for example solar, vehicle swap, training)?",
    "h.tervek": "Write freely. If there is no plan yet, press Skip.",
    "r.jarmu": "Explanation of the sold or retired vehicle",
    "r.cert": "Certifications",
    "r.vizstressz": "Operates in a water-stressed area",
    "r.lair": "Air-pollutant reporting duty (LAIR, E-PRTR)",
    "r.tervek": "Planned sustainability steps",
    "r.source": "The manager's answer",
    "r.noData": "no data",
    "r.yes": "yes",
    "r.no": "no",
    textLabel: "Your answer",
    skip: "Skip",
    textHelp: "Optional. One or two sentences are enough.",
  },
} as const;

export type TextKey = keyof (typeof texts)["hu"];

export function tt(
  lang: "hu" | "en",
  key: TextKey,
  vars?: Record<string, string | number>,
): string {
  let s: string = texts[lang][key] ?? texts.hu[key] ?? key;
  for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
