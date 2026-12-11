# ESG-jelentés a mappából

Kis- és középvállalkozásoknak: behúzza a 2025-ös mappát (számlák, kivonatok, táblázatok), a
program kérdez, és a végén letölthető a jelentés és a beadandó JSON. Nincs fiók, nincs beállítás.

A mintacégek (Tiszaút Trans Kft. és társai) és minden számla, személy és adat **fiktív**, a
versenycsomagból való.

## Indítás egy paranccsal

Docker Compose kell (Docker Desktop vagy Docker Engine). A projekt mappájában:

```
docker compose up
```

Utána a böngészőben: **http://localhost:8080**

Ha nincs `.env` fájl, az app modell nélkül fut: minden kérdést és számot kézzel lehet megadni.

## Modellcsere

A modell a `.env` fájlból választható (a sablon: `.env.example`).

| Mód            | Beállítás                                                                                                                        | Mi kerül a gépen kívülre                         |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Felhő (Claude) | `AI_PROVIDER=anthropic`, `ANTHROPIC_API_KEY=…`                                                                                   | csak a szkennelt kép, és csak az Ön engedélyével |
| Helyi (Ollama) | `docker compose --profile helyi-modell up`, `AI_PROVIDER=openai`, `AI_BASE_URL=http://ollama:11434/v1`, `AI_MODEL=<modell neve>` | semmi, a kép a gépén marad                       |
| Nincs modell   | `AI_PROVIDER=none` (vagy nincs `.env`)                                                                                           | semmi                                            |

A helyi modellt először le kell tölteni az Ollama konténerbe, például:
`docker compose exec ollama ollama pull <modell neve>`.

Ha a helyi modell nem fut, a szkennelt képről a számot kézzel kell beírni. A többi funkció ettől
nem változik.

## Adatvédelem

- A mappa fájljai a böngészőben dolgozódnak fel. Nem töltődnek fel sehova.
- Harmadik félhez csak a szkennelt kép kerülhet, és csak a felület megerősítése után.
- A „Mentés PDF-be” a böngésző nyomtatási párbeszédével történik.

Ez az eszköz MI-t használhat (csak a szkennelt képek olvasásához, és csak az Ön engedélyével).
Az eredmény nem szakértői tanácsadás.

## Tesztek

Node-ban, a projekt mappájában:

```
bun install
bun run check
```

A `check` futtatja a formázást, a kódellenőrzést, a build-et, a típusellenőrzést és a teszteket.
A tesztek logikát ellenőriznek (számolás, formátum, a három mintacég referencia-összevetése),
felületet nem.

## A 21:50-es menet lépésről lépésre

1. Nyissa meg a http://localhost:8080 oldalt, kattintson a **Mappa feltöltése** gombra.
2. A Feltöltés oldalon húzza be a 2025-ös mappát (vagy válassza ki). Ellenőrizze a cégazonosítót.
3. A Pult oldalon válaszoljon a piros kérdésekre (igen / nem, vagy egy szám).
4. Olvassa el a sárga figyelmeztetéseket. A „Honnan?” gombbal bármelyik zöld értéknél látszik a
   képlet és a forrás.
5. Ha minden kész, kattintson a **Mehet a jelentés** gombra.
6. A Jelentés oldalon: **PDF mentése**, majd **Beadandó JSON letöltése**.

## Felépítés

- `src/features/shared/` – közös típusok, adatok (`mezok.json`, tényezők, kérdőív), a fájlok
  átalakítása.
- `src/features/szamlak/`, `src/features/tablazatok/` – a számolás (tiszta függvények).
- `src/features/folyamat/` – a jelentés és a beadandó JSON.
- `src/ai/server.ts` – a modellhívás, csak a szerveren.

## Licenc

MIT, lásd a `LICENSE` fájlt.
