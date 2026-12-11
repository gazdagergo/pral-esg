# Ötletek – MKIK ESG-asszisztens (1. menet)

A feladat adott (`docs/FELADAT.md`). Az alábbi 6 ötlet ugyanarra a feladatra **6 különböző
megközelítés**: mi a fő képernyő, mennyit dolgozik az MI, és hogyan szerezzük meg a pontokat.

**Ami minden változatban kötelező, ezért nem pontozom külön:** Docker Compose egy paranccsal,
magyar felület, „MI-vel készült, nem szakértői tanács” felirat, beadható JSON (mind az 54 mező,
számok számként), PDF-jelentés (nyomtatható oldal → „Mentés PDF-be”), kitöltött kérdőív.

**Két tény, ami a döntést meghatározza:**

- A 100 pontból **30 a pontosság**, és ebből az E és G mezők háromszoros súlyúak. Ezt nem a
  nyelvi modell nyeri meg, hanem a szabályos kód: PDF-szöveg és Excel kiolvasása, majd a
  `modszertan.md` szerinti számítás. A 3 mintacég helyes megoldása megvan, erre tesztelhetünk.
- **21:50-kor 10 percünk van** a rejtett 04-es cégre (PapírPont Nyomda). A teljes futás legyen:
  egy mappa feltöltése, kb. 10 igen/nem kérdés, letöltés. Nyomdánál várható a távhő (GJ) és az
  MJ-ban számlázott gáz: ezt a mintacégek nem mind mutatják, tehát a kiolvasónak tűrőnek kell
  lennie.

Pontozás 1–5, a zsűri szempontjai szerint (zárójelben a szempont súlya), plusz a 4 órás
kivitelezhetőség.

| # | Ötlet | Pontosság (30) | Forrás (15) | Használható (20) | Adatvédelem (10) | Kód/telepítés (15) | Bónusz (10) | 4 óra alatt |
| - | ----- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| 1 | Mappa be, JSON ki | 5 | 3 | 2 | 4 | 5 | 1 | 5 |
| 2 | Beszélgető asszisztens | 2 | 2 | 5 | 2 | 3 | 2 | 3 |
| 3 | Forrásfa | 4 | 5 | 3 | 3 | 4 | 2 | 3 |
| 4 | Lámpa-pult a cégvezetőnek | 4 | 4 | 5 | 3 | 4 | 2 | 4 |
| 5 | Helyben marad | 4 | 3 | 3 | 5 | 3 | 2 | 2 |
| 6 | Tanácsadói pult | 3 | 3 | 3 | 3 | 3 | 5 | 2 |

---

## 1. Mappa be, JSON ki (a „számológép”)

**Kinek, mit old meg:** a cégvezetőnek (és nekünk 21:50-kor): behúzza a teljes mappát, a gép
fájlnév és tartalom alapján szétválogatja (áram, gáz, víz, üzemanyag, Excel), kiszámolja mind
az 54 mezőt, és kiadja a beadandó fájlt. Az MI csak a szkennelt JPG-hez kell; ha nincs MI, a
gép kéri, hogy a 2–3 számot a képről gépelje be.

**Wow a 60 mp-es demóban:** a 03-as cég mappáját behúzzuk, 5 mp múlva ott a 54 sor, mellette
egy zöld sáv: „a mintamegoldással egyezik: 54/54”.

**Fő kockázat:** a felület száraz táblázat, a „használhatóság” (20 pont) gyenge marad.

## 2. Beszélgető asszisztens (a „könyvelő barát”)

**Kinek, mit old meg:** annak a cégvezetőnek, aki fél a táblázatoktól: egy csevegőablak
végigvezeti („Feltöltené a gázszámlákat?”, „Van írásos munkavédelmi szabályzatuk?”), és a nyelvi
modell olvassa ki a számlákat.

**Wow:** természetes beszélgetés, a végén kész jelentés.

**Fő kockázat:** a nyelvi modell elszámolja a számokat, és a 30 pontos egzakt pontosság elúszik;
ráadásul minden dokumentum harmadik félhez kerül.

## 3. Forrásfa (minden szám mögé be lehet nézni)

**Kinek, mit old meg:** annak a vevőnek vagy banknak, aki nem hiszi el a számot: bármelyik
értékre kattintva lenyílik a képlet és alatta a forrás, egészen a számla soráig („G01 → gázolaj
96,07 MWh → augusztusi kivonat, 3. oldal, szkennelt, 412 liter”).

**Wow:** a zsűri tag mond egy mezőt, mi két kattintással megmutatjuk, melyik számla melyik
sorából jön. Pont ezt fogják szúrópróbázni.

**Fő kockázat:** a fa szép, de ha a motor alatta nem egzakt, csak a rossz számot magyarázza
szépen; a PDF-oldal kiemelése sok idő.

## 4. Lámpa-pult a cégvezetőnek

**Kinek, mit old meg:** a szakértelem nélküli KKV-vezetőnek: egyetlen képernyő három oszloppal.
Piros: „ezt meg kell kérdeznünk” (egyszerű igen/nem kérdések: szabályzat, ISO 14001, védett
terület, korrupció). Sárga: „ezt nézze meg” (hiányzó szeptemberi számla, helyesbítő számla,
eladott teherautó, AdBlue a kivonaton), mindegyik egy emberi mondattal és egy „Rendben” /
„Javítom” gombbal. Zöld: kész.

**Wow:** feltöltés után 9 piros kártya; a demózó 30 mp alatt végigkattintja, minden zöld lesz,
megjelenik a „Letöltés” gomb.

**Fő kockázat:** ha túl sok a sárga figyelmeztetés, a felület idegesítő lesz, és a demó elakad.

## 5. Helyben marad (adatvédelmi kapcsoló)

**Kinek, mit old meg:** annak a cégnek, amely nem akarja a számláit külföldi felhőbe küldeni:
a Docker Compose egy helyi modellt is indít (Ollama), a felület tetején egy kapcsoló:
„Helyi modell / Felhős modell / MI nélkül”, és minden olyan lépés előtt, ahol adat kimenne,
egy figyelmeztetés: „Ez a kép a(z) X szolgáltatóhoz kerül. Mehet?”

**Wow:** élőben lekapcsoljuk a hálózatot, és a jelentés ugyanúgy elkészül.

**Fő kockázat:** a helyi képolvasó modell nagy (több GB letöltés), lassú egy laptopon, és a
„tiszta gépen indul” próbánál elvérezhet.

## 6. Tanácsadói pult (több ügyfél, évek, javaslatok)

**Kinek, mit old meg:** a könyvelőnek vagy ESG-tanácsadónak, akinek 30 KKV ügyfele van: ügyfél-
lista, ügyfelenként állapot, év-év összehasonlítás, a kibocsátás legnagyobb tételéből gépi
fejlesztési javaslat („a kibocsátás 60%-a a gázolaj”), konfigurálható kérdőív-sablon.

**Wow:** a három mintacég egymás mellett, egy grafikonon, javaslatokkal.

**Fő kockázat:** a bónusz csak 10 pont; az idő elmegy a körítésre, a 30 pontos mag gyengül.

---

## Kombinációk

**A) „Számológép + lámpa-pult + forrásfa” (1 + 4 + 3, a fa egyszerűsítve).**
A motor az 1-es (szabályos kód, tesztek a 3 mintamegoldásra, MI csak a JPG-hez). A fő képernyő a
4-es lámpa-pult. Minden zöld érték mellett egy „Honnan?” lenyíló: képlet + fájlnév + sor
(PDF-kiemelés nélkül). Az adatvédelemből csak az olcsó rész: beállításban cserélhető modell
(felhős / helyi / nincs), és egy jelzés, ha kép kimegy.
Becsült pontok: pontosság erős, forrás erős, használhatóság erős.

**B) „Helyben marad + számológép” (5 + 1).**
Ugyanaz a motor, de a hangsúly az adatvédelmen: alapból MI nélkül fut, a JPG-t helyi modell
olvassa, a felület minden képernyőn mutatja, hol van az adat. Kisebb felület (egy táblázat
a forrásokkal), több idő a Docker-csomagra.
Erősebb az adatvédelem és a telepíthetőség, gyengébb a használhatóság.

## Ajánlásom

**Az A) kombináció**, mert a pontok 65%-a (pontosság 30 + használhatóság 20 + forrás 15) pont
ezen a három lábon áll, és mindhárom szabályos kóddal, MI nélkül is működik; a 21:50-es futás
így egy feltöltés + kb. 10 kattintás.

Gyakorlati megjegyzés a 2. menethez: a PDF-szöveg és az Excel kiolvasásához valószínűleg kell
két új csomag (PDF-olvasó és Excel-olvasó), ezt Zsombornak jóvá kell hagynia. A PDF-jelentés
nyomtatható oldalként csomag nélkül megoldható.

## Kérdések a csapatnak

1. Van köztetek, aki már kitöltött beszállítói ESG-kérdőívet vagy KKV-számlákat könyvelt?
   (Ha igen, ő írja a kérdések és figyelmeztetések szövegét.)
2. A 21:50-es futásnál melyik gépen dolgozunk, és fut-e rajta Docker? (Ettől függ, hogy a
   helyi modell, 5-ös ötlet, egyáltalán szóba jöhet-e.)
3. Inkább a zsűri szúrópróbáját nyernénk meg (forrásfa), vagy a cégvezető élményét (lámpa-pult),
   ha csak az egyikre jut idő?
