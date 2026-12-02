> **Praegune seis 01.12.2026:** ASUKOHT-2 on commitis `8ff6207` paigaldatud.
> Järgmine töö on **PAKKUMISED-UX-1**. Praegune juhis on
> [OFFER_FORMS_INSTALL_20261201.et.md](OFFER_FORMS_INSTALL_20261201.et.md)
> ja selle faili lõpu uus sissekanne. Allolev vana ASUKOHT-2 jätkamisjuhis
> säilib ajaloona; selle `jatka.py` käsku ei korrata.

---

# ASUKOHT-2 — jätk pärast eelseisu võrdluse parandust

01.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`;
loetav üleandmine genereeritakse sellest faili `docs/99_V2_HANDOFF_NEXT_CHAT.md`.

## Tegelik seis

Ettevõtte aadressipunkt ja selgem valik/salvestamine on vastu võetud commitis
`9b338fa7bf1a8c72732a68cc91591872dd84a640` (Ready / Production ja kasutaja
vastuvõtt). Varasemaid profiili või kaardi paigaldajaid ei korrata.

ASUKOHT-2 114 faili on Macis paigaldatud. 01.12 läbisid 555 sihitud kontrolli,
üleandmise kontroll ja värske build. Järgnenud andmebaasi lugemiskontroll peatus
enne SQL rakendamist ning commit/push-i. 12.03 diagnostika kinnitas säilinud
allikad, indexi, sõltuvused, kontrollilogid ja build’i ning leidis ainult
kuulutuse/teenuse võrdluskataloogi testbaasist pärinenud erinevused.

## Üks järgmine tegevus

Kasuta ainult uut `selqiro-pakkumiste-asukoha-jatk-20261201.zip` paketti.
Pärast Downloads-kausta lahtipakkimist käivita üks kord:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pakkumiste-asukoha-jatk-20261201/jatka.py" --publish
```

Jätk kontrollib päris Maci/Giti seisu ja mõlema viimase käigu täpseid raporteid.
See parandab sama 114-failise muudatuse sees SQL-i võrdlusaluse ja dokumendid.
Rakendus, testid ja tegelik uus SQL-teostus säilivad bait-baidilt. Läbinud 555
rakenduskontrolli ja build’i ei korrata; muudetud üleandmist kontrollitakse.

Järgneb värske range andmebaasi eelseisukontroll, üks SQL-tehing koos kontrolliga
enne COMMIT-i, päris pärast-COMMIT kinnitus ja sõltumatu järelkontroll. Ainult
kinnitatud käik teeb commit/push-i. Kavandatud pealkiri on **Copy confirmed
profile location into new offer drafts**.

Saada real **SAADA SEE FAIL** näidatud uus JSON-raport. Finder valib täpselt selle
uue faili. Peatumisel säilivad tehtud sammud ja päevikud; ära korda ühtegi
paigaldajat ega SQL-i. Kui raportit ei tekkinud, saada `PEATATUD`-rida.

## Pärast kinnitatud raportit

Kontrolli sama uue commit’i Verceli Ready / Production olekut ja tee kolme vormi
vastuvõtt juhise `OFFER_LOCATION_INSTALL_20261130.et.md` järgi. Uue mustandi
algkoht pärineb aktiivsest profiilist; käsitsi muudetud koht ning taastatud
mustand säilivad. Pakkumise koht ei liigu profiili hilisema muutmise tõttu.

ASUKOHT-2 tootmise vastuvõtt on selle seisukirje koostamisel ootel. Vanu pakkumisi
ei täideta, hobuste töövoogu ei muudeta. ASUKOHT-3, ASUKOHT-4 ning konto
kustutamine järgnevad oma järjekorras.


## 01.12.2026 — praegune parandus PAKKUMISED-UX-1

ASUKOHT-2 eduka jätku raport (2 049 800 baiti, SHA256
`8f428058f606f3ef4dbb5d38a0212a9a0df9a5299ef34a8b2f4961eab069f8ba`)
kinnitab commit’i `8ff620783c73a57d48eb9631282a2d00c140b605`, ühte SQL
rakendamist koos pärast-COMMIT kinnituse ja sõltumatu järelkontrolliga ning
push-i. Sama versiooni Ready / Production on kasutaja ekraanipildil.
Rakendusteste/build’i jätk ei korranud: nende säilinud tõendid kontrolliti.

Kolme vormi kasutuskontroll on osaline. Uus parandus lisab meelde jäetava
valuuta, 30/25 kerimislaadimise kolmes avalikus otsingus, kuulutuse lisaväljade
ja asukoha muutmisosa ning selgema teenuse/töö laadimise ja taastamise.
Järgmise uue mustandi algkoht on endiselt aktiivse profiili linn/piirkond;
eelmise pakkumise eraldi asukoht profiili ei muuda.

Ettevalmistuse kontrollid läbinud uus pakett on
`selqiro-pakkumiste-parandused-20261201.zip`. Selle üks käsk on:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pakkumiste-parandused-20261201/uuenda.py" --publish
```

Seda uut parandust ei ole veel Maci ega tootmisse paigaldatud. Ettevalmistuses
läbisid 802 rakendustesti, 12 + 12 PostgreSQL-katset, 33 uuendaja kontrolli
ja värske Next.js 16.4.6 build. Uus brauseri
kasutuskontroll on keskkonna puuduva Chromiumi tõttu BLOCKED, 0 juhtu;
browser PASS-i ei väideta.

Uuendaja kontrollib uut täpset allikat, tööpuud/indexit, sõltuvusi ja
raportiahelat. Uue SQL-i ühe rakendamise järel on enne commit/push-i vajalikud
nii pärast-COMMIT kinnitus kui ka sõltumatu järelkontroll. Peatumisel saada
selle käigu real **SAADA SEE FAIL** näidatud uus JSON-raport; kui raportit
pole, saada **PEATATUD**-rida. Säilita olemasolevad failid ja päevikud.

Sama uue commit’i Ready / Production järel järgi kuut vastuvõtusammu uues
[paigaldusjuhises](OFFER_FORMS_INSTALL_20261201.et.md). Kinnitatud teenuse
salvestusele järgnev lugemisviga vajab salvestatud tulemuse kontrolli,
mitte sama teenuse uut avaldamist. ASUKOHT-3/4 ja konto kustutamine jäävad
järjekorda. Autoriteetne seis on jätkuvalt `CURRENT_STATE.json`.
