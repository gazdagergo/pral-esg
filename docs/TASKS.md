# Feladatlista (a robotpilóta ezt követi)

A Tervező írja át a `docs/PLAN.md`-vel együtt. Jelek: `[ ]` még nincs elkezdve, `[~]` egy
háttérügynök dolgozik rajta, `[x]` kész (összefésülve), `[-]` kivágva (ok a `PARKOLO.md`-ben).
A vezető munkamenet frissíti, mindig egy commitban a munkával.

- [x] Terv (hk-tervezo) → docs/PLAN.md és ez a lista
- [x] 0. kártya – váz: takarítás, csomagok (unpdf, read-excel-file), közös típusok + adatok + convert.ts, dump-szkript, stubok, 3 üres oldal, menü, MI-felirat, főoldal, színek (hk-epito, haiku)
- [x] 1. kártya – Számlák: E01–E11, G01–G04, V01 + számla-anomáliák (src/features/szamlak)
- [x] 2. kártya – Táblázatok és tulajdonosi kérdések: T, H, M, S, J, C, P + anomáliák (src/features/tablazatok)
- [x] 3. kártya – Lámpa-pult /pult: kérdések, figyelmeztetések, értékek „Honnan?”-nal
- [x] 4. kártya – Feltöltés, folyamat, kimenetek: /feltoltes, buildReport, beadandó JSON, /jelentes (PDF + kérdőív)
- [x] 5. kártya – Pontosság-vadász: 01–03 teljes futás a referenciára, 54/54 (kötelező)
- [x] 6. kártya – Telepítés: Dockerfile, docker-compose.yml, README, .env.example, LICENSE (kötelező)
- [x] 7. kártya – Cserélhető modell (src/ai/server.ts) + képolvasás /api/ai/ocr (kötelező a modellcsere)
- [x] 8. kártya – Fejlesztési javaslatok /javaslatok (tartalék)
- [x] 9. kártya – Képolvasás sorokkal, soronkénti ellenőrzés (liter × egységár = összeg), megbízhatóság + figyelmeztetés (Zsombor kérése)
- [x] 10. kártya – Bármilyen cég dokumentumaival: fajta tartalomból, címke-változatok, MI-tartalék a számlaszövegre, Excel fejléc-keresés (Zsombor kérése)
- [x] 11. kártya – A tulajdonosi kérdéssor teljesen (vízstressz, LAIR, tanúsítványok, tervek, járműmagyarázat) + kérdőív kitöltése a jelentésben (Zsombor kérése)
- [x] 12. kártya – Egyszerű pult: csoportos, kétszintű figyelmeztetések, tömör kérdések, összefoglaló kivonat a jelentés tetején (Zsombor kérése)
- [~] 13. kártya – Minden fájl: CSV/TXT/más képek, szkennelt PDF, általános képolvasás, szokatlan Excel MI-vel, különben figyelmeztetés (Zsombor kérése)
- [ ] Feature freeze 20:45 után: hk-ux + hk-demo
- [ ] Élesítés (hk-kiado)
