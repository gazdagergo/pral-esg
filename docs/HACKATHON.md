# Hackathon forgatókönyv – péntek 18:00–22:00

Ez a lap neked szól, Zsombor. A cél: a témából 4 óra alatt működő, élő, bemutatható app, a
Claude-ügynökökkel, egyetlen 5 órás használati keretből.

## Pénteken, a verseny előtt

1. **12:00 után ne használd a Claude-ot.** Az 5 órás keret az első üzenettel indul. Ha délután
   már nem dolgozol vele, 17:45-kor egy friss, teljes keret indul, ami 22:45-ig tart, vagyis
   kitart a verseny végéig.
2. **17:30 – gép előkészítése** (Claude nélkül, csak PowerShell):
   - `cd C:\Users\kasza\Projects\hackathon-kit` és `git pull`
   - A Claude API-kulcs: ha a versenyen kapsz kulcsot (vagy a sajátodat használod), majd az új
     app mappájában futtasd: `powershell -File scripts\set-key.ps1`. A kulcsot rejtve kéri, és a
     `.env` fájlba írja, amit a git kihagy. **A kulcsot soha ne másold be a chatbe.**
   - Felesleges bővítmények kikapcsolva (ugyanaz, mint a Finoránál).
   - Töltő, stabil wifi, telefon-hotspot tartaléknak.
3. **17:45 – egy rövid üzenet** a Claude-nak („Szia, kész vagy?”), hogy elinduljon a keret.

## Idővonal

| Idő    | Ki                 | Mi történik                                                               |
| ------ | ------------------ | ------------------------------------------------------------------------- |
| 18:00  | te                 | Kihirdetik a témát. `bash scripts/new-app.sh <nev> --github` → új mappa.  |
| 18:00  | te                 | Új, friss munkamenet a Claude-ban az új mappában.                         |
| 18:02 | Tervező (opus) | Ötletelés: 6 ötlet pontozva a zsűri-szempontokra, 2 kombináció, ajánlás. |
| 18:07 | ti, csapat | Átbeszélitek (max 10 perc). Kérhettek egy kört: „keverd a 2-est az 5-össel”. |
| 18:20 | Tervező (opus) | A választott ötletből terv és kártyák (`docs/PLAN.md`, feladatlista). |
| 18:30 | te | „mehet” és „robotpilóta be”. |
| 18:30 | Építő (haiku) | 0. kártya: a váz (oldalak, menü, közös típusok, színek). ~10 perc. |
| 18:40 | 3–4 Építő (sonnet) | Az 1–4. kártya egyszerre, mindegyik a saját ágán. Max 75 perc / kártya. |
| 19:30  | te                 | Használat mérése (lásd lent). Ha túl gyors a fogyás: kártyát vágunk.      |
| ~20:00 | Ellenőrző (haiku)  | Kártyánként 5 perc, csak blokkoló hiba. Utána a vezető összefésüli.       |
| 20:30  | te                 | Második mérés.                                                            |
| 20:45  | —                  | **Feature freeze.** Ettől kezdve nincs új funkció.                        |
| 20:45  | UX (sonnet) + Demó | Egyszerre: 10 perces csiszolás böngészőben; README, pitch, kattintási út. |
| 21:00  | Kiadó (haiku)      | Élesítés. Ellenőrzi, hogy az élő cím válaszol.                            |
| 21:30  | ti, emberek        | Pitch-próba kétszer, a kattintási úttal, órával. Ügynök már nem kell.     |
| 22:00  | —                  | Bemutató.                                                                 |

**Az első üzenet 18:02-kor** (másold be, a téma helyére a valódit):

> Hackathon indul. Téma: „…”. Zsűri-szempontok: „…”. Indítsd a hk-tervezo ügynököt, 1. menet
> (ötletelés), és mutasd meg a docs/OTLETEK.md-t röviden.

**Ha kell egy kör:** „Kérj a tervezőtől még egy kört: keverd a 2-est és az 5-öst” (legfeljebb egy).

**Ha döntöttetek:** „A választás: … . Indítsd a hk-tervezo 2. menetét, és foglald össze 5 sorban
a docs/PLAN.md-t.” Utána: **„mehet, robotpilóta be”**.

### Robotpilóta (hogy ne álljon meg, és ne kérdezgessen)

A „mehet” után írd be: **„robotpilóta be”**. Ettől kezdve a vezető munkamenet nem áll meg
várni rád: a `docs/TASKS.md` feladatlistán megy végig (váz, kártyák, 2. hullám, csiszolás,
élesítés), és mindig elindítja a következőt, amint lehet. Amíg a háttérügynökök dolgoznak, pihen
(nem fogy a keret), és ha egy kész, folytatja.

- **Apró kérdéseket nem tesz fel**: választ egy józan alapértelmezést, és felírja a
  `docs/PARKOLO.md`-be. A 19:30-as és 20:30-as méréskor nézd át; ha valamit másképp akarsz, szólj.
- **Megállítás**: írd be, hogy „állj” vagy „robotpilóta ki”.
- **Ha elakad**: ugyanaz a feladat kétszer nem megy, akkor kivágja és továbblép; ha 3 körön át
  semmi nem változik, magától leáll, és a parkolóba írja, miért.
- A fontos döntéseket (élesítés máshova, új csomag, egész kártya kivágása) továbbra is megkérdezi.

## Használati keret – mennyi fér bele

Mértékegység: „súlyozott token” (a `scripts/usage.py` ezt számolja; nagyjából ez fogyasztja az 5
órás keretet). **Tegnap éjjel:** 16 ügynök-futás kb. 18M súlyozott tokent használt kb. 3 óra
alatt, és a keret kb. 3 óránál elfogyott. Egy építő 0,5–2M, egy böngészős átnézés kb. 1M volt.

**A pénteki terv** a főpróba mérései alapján (lent a részletek). A legnagyobb tétel a vezető
munkamenet, mert az végig fut, és minden lépésnél újraolvassa a beszélgetést:

| Szakasz                         | Ki, hány futás             | Mért (főpróba) | Péntekre becsült |
| ------------------------------- | -------------------------- | -------------- | ---------------- |
| Tervezés                        | Tervező (opus) ×1          | 0,08M          | 0,1M             |
| Váz (0. kártya)                 | Építő (haiku) ×1           | 0,18M          | 0,2M             |
| 1. hullám                       | Építő (sonnet) ×3–4        | 0,1M / kártya  | 0,8–1,2M         |
| 2. hullám (ha belefér)          | Építő (sonnet) ×2–3        | –              | 0,6M             |
| Ellenőrzés                      | Ellenőrző (haiku) / kártya | 0,06M / kártya | 0,4M             |
| Csiszolás böngészővel           | UX (sonnet) ×1             | 0,11M (böngésző nélkül) | 1M      |
| Demó-szövegek                   | Demó (sonnet) ×1           | 0,13M          | 0,15M            |
| Élesítés                        | Kiadó (haiku) ×1           | 0,03M          | 0,05M            |
| Vezető munkamenet (te + ő)      | végig                      | 0,52M / 13 perc | 3–5M            |
| **Összesen**                    |                            | **1,52M**      | **kb. 7–9M**     |

Ez a tegnap éjjeli tempó (kb. 18M 3 óra alatt) fele alatt van, tehát kényelmesen kitart.

Szabályok: **nincs újranézés** (egy ellenőrzés kártyánként), **böngésző csak a végén** (UX),
**nincs webes keresés** a terv után, és a vezető munkamenet nem olvassa a kódot, csak összefésül.

### Mérés egy paranccsal

Az app mappájában (PowerShell vagy Git Bash):

```powershell
python scripts/usage.py
```

Kiírja a legutóbbi munkamenet összesítését szerepenként (Tervező, Építő…), futásonként és
modellenként. Időablakra szűrve: `python scripts/usage.py <munkamenet-azonosító> 18:00 22:00`.
A Windows hosszú útvonalai miatt a szkript először átmásolja a fájlokat egy rövid helyre
(`%TEMP%\hk-usage`), és ott olvassa.

**Mikor vágj:** ha 19:30-kor már 4M fölött vagy, a 2. hullám elmarad. Ha 20:30-kor 7M
fölött, a csiszolás és a demó-szövegek maradnak, a böngészős UX-kör elmarad.

## Ha elfogy a keret – emberi B-terv

A Claude nélkül is be tudtok mutatni, ha ezek megvannak:

1. **Ami a mainen zöld, az a demó.** Ne kezdj új dolgot; a félkész ágakat hagyd.
2. **Élesítés kézzel:** `bash scripts/deploy.sh <sha>` (a sha: `git rev-parse origin/main`), vagy
   a szerver nélküli út: `bash scripts/deploy-local-tunnel.sh`. Ha semmi nem megy:
   `bun run dev`, és a saját gépedről mutatod be (`http://localhost:8080`).
3. **Szövegek kézzel:** a `docs/PLAN.md` demó-történetéből te mondod el a pitch-et:
   probléma (20 mp) → megoldás egy mondatban → élő demó (60 mp) → mi a következő lépés.
4. **Szövegjavítás kézzel:** a feliratok a `src/features/*/strings.ts` és `src/i18n/hu.ts`
   fájlokban vannak, sima szövegként; elírást ott javíts, mentés után a dev szerver frissül.
5. **Ha az AI nem válaszol:** az app magától a jelölt, szabály alapú válaszra vált. A pitch-ben
   mondd: „élesben a Claude válaszol, most a tartalék fut”.
6. A keret 22:45-kor újraindul – a verseny után már nem számít.

## Élesítés

### Szerver: be van állítva (dec. 8.)

Élő cím: **https://hack.178-105-171-46.sslip.io** (nyilvános, a zsűri is eléri; az AI-hívásoknak
van percenkénti és napi korlátja, `AI_DAILY_LIMIT`, alapból 300).

- Élesítés: `bash scripts/deploy.sh <a main teljes sha-ja>` – a szerveren dobozban épít, a
  `/opt/hackathon/releases/<sha>` mappába teszi, és a `/opt/hackathon/activate.sh` teszi élővé
  (a végén `live <sha>: 200`). Visszaállás: `ssh hetzner-eva /opt/hackathon/activate.sh <régi sha>`.
- Kulcs a szerverre (egyszer, pénteken a kezdés előtt): `powershell -File scripts\set-server-key.ps1`
  – rejtetten kéri, soha nem kerül chatbe, és újraindítja az appot.
- Ami a szerveren a hackathoné: `/opt/hackathon` (csak root olvassa), a `hackathon` konténer
  (`127.0.0.1:3200`, 384 MB), és az `/etc/nginx/sites-available/hackathon.conf` + HTTPS-tanúsítvány.
  Más szolgáltatáshoz (Finora, Éva) nem nyúl.

### Szerver nélkül (B-terv)

`bash scripts/deploy-local-tunnel.sh`: a gépeden építi és futtatja az appot, és ha telepítve van
a `cloudflared` (egyszer: `winget install Cloudflare.cloudflared`), ad egy ideiglenes nyilvános
https-címet. A gépnek ébren és neten kell maradnia a zsűrizés alatt. Fiók nem kell hozzá.

## Főpróba eredménye (dec. 8., 60 perces keretben)

Kitalált téma: „közösségi lomtalanítás / helyi csere-bere”. Az ügynökök a „Csere-lánc” ötletet
választották: Anna felírja, mit ad és mi kell neki, az app talál egy 3 fős cserekört a
(kitalált) szomszédokkal, és kinyomtatható átadási cetlit ad. Helyben van:
`hackathon-kit/rehearsal-1` (nem került fel sehova).

**Mi fért bele a 60 percbe:** minden, és **13 perc alatt** kész lett: terv, váz, 3 kártya
párhuzamosan, 3 ellenőrzés, 3 összefésülés ütközés nélkül, csiszolás, README + pitch +
kattintási út + zsűri-kérdések, helyi élesítési próba. `bun run check` zöld, 18 teszt.

**Idők:** terv 1 perc, váz 4 perc, egy kártya ~2 perc (kb. 200 sor), egy ellenőrzés 20–35 mp,
csiszolás és demó-szövegek 1–1 perc, élesítési próba 25 mp.

**Mérés szerepenként** (`python scripts/usage.py`, súlyozott token):

| Szerep                | Futás | Összesen | Egy futás |
| --------------------- | ----- | -------- | --------- |
| Vezető munkamenet     | –     | 0,52M    | –         |
| Építő (váz + 3 kártya)| 4     | 0,46M    | 0,08–0,18M |
| Ellenőrző             | 3     | 0,19M    | 0,05–0,08M |
| Demó-író              | 1     | 0,13M    | 0,13M     |
| UX (böngésző nélkül)  | 1     | 0,11M    | 0,11M     |
| Tervező               | 1     | 0,08M    | 0,08M     |
| Kiadó                 | 1     | 0,03M    | 0,03M     |
| **Összesen**          | 12    | **1,52M**|           |

**Ami nem sikerült, és amit javítottam az ügynökökön:**

1. A váz-építő nem mert a mainre commitolni (a szabálya tiltotta) → most a 0. kártya kivétel.
2. A terv és a napló formázása megakasztotta az ellenőrzést → a `docs/` kimarad a formázás-ellenőrzésből.
3. A UX-ügynök nem kapott böngésző-engedélyt, mert háttérben futott → most előtérben fut, és a
   vezető előtte egyszer megnyitja az oldalt.
4. Az `/about` oldal és a régi minta-demó gazdátlan maradt → a váz törli a mintát, az `/about`
   szövegét a Demó-író írja.
5. Az egyik ellenőrző nem nyitotta meg a kártyát → most mindig elolvassa a „kész, ha” pontokat.
6. A kártyák túl kicsik voltak a 4 órához képest → a Tervező most 2. hullámot is tervez tartaléknak.

**Tanulság péntekre:** az idő nem szűk keresztmetszet, a minőség és a demó-történet az. Bátran
lehet 4–5 nagyobb kártya és egy 2. hullám; a böngészős csiszolás egy menet maradjon.
