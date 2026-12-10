# Kezdd itt – péntek 18:00

Ez a mappa a pénteki app. Benne van minden: az ügynökök, a szabályok, a robotpilóta, az
élesítés. A részletes forgatókönyv: `docs/HACKATHON.md`.

## 17:45 – egyszer

1. Claude alkalmazás → Code fül → **New session** → mappának ezt a mappát válaszd.
   Ha kérdezi, megbízol-e a mappában: igen.
2. Írj egy rövid üzenetet („Szia, kész vagy?”), hogy elinduljon a friss keret.
3. A szerverre a kulcs (ha még nincs fent), PowerShellben ebben a mappában:
   `powershell -File scripts\set-server-key.ps1`. A kulcsot soha ne írd a chatbe.

## Amit beírsz a chatbe, sorban

**1. A téma után** (a pontok helyére a valódit):

> Hackathon indul. Téma: „…”. Zsűri-szempontok: „…”. Indítsd a hk-tervezo ügynököt, 1. menet
> (ötletelés), és mutasd meg a docs/OTLETEK.md-t röviden.

**2. Ha kell még egy kör** (legfeljebb egy):

> Kérj a tervezőtől még egy kört: keverd a 2-est és az 5-öst.

**3. Ha döntöttetek:**

> A választás: … . Indítsd a hk-tervezo 2. menetét, és foglald össze 5 sorban a docs/PLAN.md-t.

**4. Ha a terv jó:**

> Mehet, robotpilóta be.

Ettől kezdve magától dolgozik a feladatlistán. Félretett apró kérdések: `docs/PARKOLO.md`.

**Méréskor (19:30, 20:30):**

> Mérd meg a használatot (python scripts/usage.py), és mondd meg egy mondatban, belefér-e.

**Megállítás:** „Állj.” Folytatás: „Robotpilóta be.”
