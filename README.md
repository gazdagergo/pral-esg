# pral-esg – ESG Lens

ESG-jelentés kisvállalkozásoknak a saját számláikból, minden szám mellett a forrásával. Az MKIK ESG-hackathonra készült.

Behúzza a 2025-ös mappát (számlák PDF-ben vagy beszkennelve, Excel-nyilvántartások), megválaszol néhány kérdést, átnézi a gyanús tételeket, és letölti:

- a **PDF ESG-jelentést** (összefoglaló, mind az 54 érték, forrásjegyzék, módszertani megjegyzések, fejlesztési javaslatok),
- a kitöltött **22 kérdéses beszállítói kérdőívet** (PDF),
- a kamarai **`MKIK-ESG-2026_<azonosító>.json`** beadandót (`ertekek`, `anomaliak`, `forrasok`), illetve CSV-ben.

## Indítás

Node.js 20+:

```
cd app
npm ci
npm run dev        # http://localhost:5173
npm test           # tesztek, köztük a 01–03 mintacégek referencia-összevetése
npm run build      # éles build a dist/ mappába
```

## Adatvédelem és mesterséges intelligencia

- **Minden a böngészőben fut.** A fájlokat a böngésző olvassa (pdf.js, Excel-olvasó); a szerver csak a statikus oldalt szolgálja ki. Nem töltünk fel semmit, és harmadik félnek nem adunk át adatot.
- **Nincs külső modell vagy betűtípus-szolgáltató.** A betűtípusok helyben vannak (`@fontsource`).
- **A számítást nem nyelvi modell végzi.** Az értékeket szabályalapú olvasók szedik ki a dokumentumokból, a számítás pedig a `modszertan.md` és a kiadott emissziós tényezők szerint, determinisztikusan történik (`app/src/engine`). Minden értékhez forrás (fájl + hely) és képlet tartozik.
- **MI-tartalék (opcionális, jelenleg nincs bekötve):** a `app/src/engine/szamlak/ai.ts` egy olvashatatlan számla szövegét tudná egy modellnek átadni, de a modell válaszát a kód ellenőrzi, és nem dönthet egyedül. Bekötéskor helyi, nyílt modellel (pl. OpenAI-kompatibilis helyi végpont) vagy EU-s szolgáltatóval kell futtatni, és a felhasználó beleegyezését kérni kell, mielőtt adat a gépről kikerül.
- Az eszköz jelzi a felületen és a jelentésben, hogy **automatikusan készült, és kimenete nem szakértői tanácsadás**.
- A `tulajdonosi_valaszok.md` fájlokat az eszköz nem olvassa (`app/src/samples.ts` kifejezetten kihagyja őket); amit a papírok nem mondanak meg, azt a cégvezetőtől kérdezi.

## Rejtett cég (04) futtatása

1. Nyitóoldal → **Kezdjük a papírokkal** → húzza be a `04_…` mappát. A beolvasás azonnal indul.
2. **Papírok:** ellenőrizze a havi számlarácsot és a **kamarai azonosítót** (`04`, a mappa nevéből).
3. **Kérdések:** válaszoljon (beszkennelt oldal számát kézzel adja meg), vagy „Nem tudom”.
4. **Átnézés:** a figyelmeztetéseket nézze át („Megnézem a forrást” → az eredeti oldal kiemelve).
5. **Jelentés:** PDF-ek letöltése, **Adatfájl letöltése (JSON)** → `MKIK-ESG-2026_04.json`.
   Ellenőrzés: `python ../hackathon/MKIK_ESG_versenyzoi_csomag/kimeneti_formatum/ellenorzo.py MKIK-ESG-2026_04.json`

## Mappák

| Mappa | Tartalom |
|---|---|
| [`app/`](app/) | **ESG Lens**: React-alkalmazás, a számítómotor az `app/src/engine`-ben. A pitch-túra: `/tour/index.html`. |
| [`hackathon/`](hackathon/) | A szervezők anyagai (csak olvasásra) és a jegyzeteink. |
| [`ux/`](ux/) | UX-átvilágítás és a felület átdolgozásának leírása. |

## Licenc

[MIT](LICENSE)
