# Demo-mód és zsűri-panel – terv

## Cél

Az app úgy nézzen ki a bemutatón, mintha egy valódi pék nyomkodná végig: kevés szöveg, egy döntés képernyőnként.
Ami a zsűrinek szól (melyik kötelező funkció, melyik pontozási szempont, anomáliakódok, beadási formátum), az **ne zavarja a felhasználót**,
de **egy kattintással lenyitható** legyen, hogy az előadó bármikor meg tudja mutatni.

## 1. Zsűri-panel („A háttérben”)

- A fejlécben egy halk gomb: **„A háttérben”** (billentyű: **J**). Jobb oldali fiókot nyit, az app mögötte használható marad.
- A tartalma **az aktuális lépéshez igazodik**, minden blokk `details` (lenyitható):
  - **Kötelező funkció** (1–6), amit ez a képernyő teljesít, egy mondattal.
  - **Pontozás**: melyik szempontra (pontosság 30, visszakövethetőség 15, használhatóság 20, adatvédelem 10, kód 15, bónusz 10).
  - **Élő bizonyíték** a betöltött cégből: beolvasott dokumentumok, kiszámolt mezők, talált anomáliakódok, `forrasok` darabszám, formátum-ellenőrzés.
  - **Buktatók**: hiányzó és helyesbítő számla, szkennelt kivonat, év közben eladott jármű, eltérő mértékegység → melyik kódot adtuk.
- A **Jelentés** lépésnél ide kerül a JSON-előnézet, a CSV és az MI-beállítás leírása (ezek nem a pékre tartoznak).
- A **nyitóoldalon** ide kerül a telepítés (PWA), az adattárolás és a „mikor megy ki adat” leírás.

## 2. Jelentés fül: „Elkészült”, nem egy hosszú oldal

- Felül egy sor: **„Elkészült a 2025-ös ESG-jelentése”** + 4 kulcsszám.
- Alatta **3 kártya**, mindegyiken egy fő gomb:
  1. ESG-jelentés – **PDF letöltése** · Megnézem
  2. Beszállítói kérdőív – **PDF letöltése** · Megnézem
  3. Kamarai adatfájl – azonosító mező + **Letöltés**
- Ellenőrzés csak akkor látszik, ha **valami hiányzik** (egy sor, „Pótolom” linkkel).
- A teljes jelentés csak a „Megnézem” után nyílik le a kártyák alatt.

## 3. Szövegcsökkentés

| Hol | Most | Lesz |
|---|---|---|
| Lábléc | 2 hosszú mondat | 1 sor: MI-t használ az Ön engedélyével · nem szakértői tanácsadás · a fájlok a gépén maradnak |
| Nyitóoldal | hero + 4 lépés + 3 + 3 magyarázó blokk | hero + 4 lépés; a többi a zsűri-panelben |
| Oldalcímek alatti bevezetők | 2–3 mondat | legfeljebb 1 rövid mondat |
| Kérdések | magyarázó doboz minden kérdésnél | „Miért kérdezzük?” egy kattintásra nyílik |
| Átnézés | „Érinti: …” mezőlista minden kártyán | csak a mondat; a mezők a forrásnézetben |
| Papírok | adatvédelmi sor a feltöltőben, hosszú tárgyidőszak-mondat | rövid |

## 4. Pitch-túra

A célpontok maradnak („Húzza ide a mappát”, „Kiszámolt mező”, „Miért kérdezzük”, „Helyesbítő számla”, `[data-highlight]`,
„Teljes energiafelhasználás”, „Beszállítói kérdőív”). A Jelentés lépésnél a túra a „Megnézem” gombbal nyitja a jelentést.
