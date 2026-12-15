# Selqiro — Uudiste telefonirea paranduse paigaldamine

Seis: 15.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`.

## Paigaldatud alus ja leitud puudus

Telefoni väljalase **e5c45c8** on paigaldatud: Maci lõpetatud raport, puhas
main, üks kontrollitud push, ühendatud PR #20 ning **Ready 27s / Production**
kattuvad. Selle 26 testi, handoff ja build on vastu võetud failis
`mobile-layout-installed-strip-regression-20261215.json`.

Kasutaja telefonikontroll leidis, et Uudiste ühe avaldaja kaardid tõmbuvad
arvu kasvades kokku. Küljele kerimise asemel mahuvad kõik kaardid kitsalt
samasse ritta. Vana paigaldus on lõpetatud; järgmine on eraldi väike parandus.

Uus CSS-reegel hoiab kaardid telefonis sama laiad sõltumata sellest, kas
reas on kaks, kolm või neli kuulutust. Ülejäänud kaartideni saab küljele
kerides; järgmise kaardi serv jääb nähtavale. Töölaua veerud säilivad.
Päise, teate teksti, päringute ja sisu lepinguid selles paranduses ei muudeta.

## Üks uus paigalduskäsk

Laadi **selqiro-uudiste-kerimine-20261215.zip** alla ja paki Downloads-kausta.
Tavapärases Terminalis käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-uudiste-kerimine-20261215/uuenda.py" --publish
```

Uus pakett seob ühe uue commit’i täpse puu ja ainsa parent’iga `e5c45c8`.
Paigaldaja nõuab puhast canonical `~/selqiro` main-haru ja senist kontrollitud
GitHubi origin’i. Ta paigaldab täpse kandidaadi, käivitab **28 sihitud testi**,
genereeritud üleandmise kontrolli ning ühe värske build’i. Alles kinnitatud
sisendite ja väljundite järel saadetakse sama commit main’i. Eelvaate PR-i
enne selle jooksu lõppu ei ühendata. SQL-i ega sõltuvuste paigaldamist ei ole.

Saada lõpus `SAADA SEE FAIL:` real nimetatud JSON-fail, mille Finder valib.
Kui raportit ei teki, saada kuvatud `STOP:` rida. Raporti üleandmise tõrge
võib tekkida juba lõpetatud paigalduse järel; päevik säilib. Lõpetatud jooksu
kordamine ei korda installi, build’i ega push’i. Ebaselget push’i kontrollitakse
ainult remote’i lugemisega. Vanu raporteid ja väljastatud pakke ei kirjutata üle.

## Kontrollitud tulemus

28 rakenduse testi, kolme muudetud TS/TSX faili ESLint ning värske Next.js 16.4.6
build koos tüübikontrolliga läbisid. Build kasutas ainult sünteetilisi avalikke
Supabase’i seadeid; hosted-päringuid sellest ei järeldata.

Päris Chromium 158.0.8127.0 kordas vana kokkuvajumise ning kinnitas paranduse
15 võrdluses: kaks, kolm ja neli kaarti laiustel 320, 390, 430, 768 ja 1280 px.
Kontroll läbis ka värske build’i tegelike tootmisstiilidega. 390 px vaates on
uus kaart kõigi kolme arvu korral umbes 259 px lai; rea tegelik külgkerimine
liigutab kaarte ning kogu leht jääb oma laiusesse. Arvuti 2/4 veergu säilivad.

Tegelik React/CSS brauserikomplekt läbis ka 13 kasutusjuhtu, sealhulgas
klaviatuuriga viimase kaardini liikumise, detailist tagasitee, päise/menüüd,
teate avamise ja vestlusala. Need on kohalikud sünteetilised kasutusteed.

Õhukese paketisidumise viis kontrolli ja muutmata runtime’i 20 kontrolli
läbisid; 15 varasemat runtime-allikat ning vana pakk säilivad. Täpne tõend:
`proofs/news-mobile-strip-20261215/verification.json`.

## Pärast sama commit’i Ready / Production seisundit

1. Ava telefonis Uudised. Kahe, kolme ja nelja kuulutusega profiilidel peavad
   kaardid olema loetava laiusega ühes küljele keritavas reas.
2. Keri viimase kuulutuseni, ava see ja mine tagasi Uudistesse. Sama kaart
   peab olema jälle nähtaval ning leht ei tohi hakata küljele liikuma.

Varasemad telefoni järelkontrollid säilivad: päise peitumine/naasmine ja
keelemenüü, teate kogu teksti avamine/sulgemine ning sõnumivälja nähtavus
päris telefoni klaviatuuriga. Staatilised pildid ei kinnita kõiki tegevusi.
Seejärel jätkub kokkulepitud esiletõstmise etapp.

## Säilivad piirid

Uudistes on aktiivse profiili enda ja jälgitavate avalikud tavakuulutused,
hobusepakkumised ning teated. Nelja eelvaate piir, eraldi teade ja serveris
piiratud leheküljed säilivad. Teenused ja töö lisanduvad hiljem eraldi lepinguga.

Minu ala kustutamise ning pildihoolduse SQL-koondparanduse vastuvõtud säilivad.
`pending=3 / blocked=1 / no_work` järjekorra klassifikatsioon jääb avamiseelseks
eraldi tööks. Vana testisisu kustutab kasutaja ise.
