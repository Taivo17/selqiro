# Salvestatud kuulutuste andmebaasileping

Üks salvestus kuulub ühele sisselogitud kasutajale ja tema ühele aktiivsele
profiilile. Tabelis on kolm viidet ning salvestamise ja aegumise aeg. Pealkiri,
hind ja fotod tulevad iga lugemise ajal samast avalikust detailivaatest. Peidetud
avaldaja või kummaski suunas blokeeritud konto pakkumist ei kuvata. Ajutine
peitmine ei kustuta kehtivat salvestust.

## Kehtivus ja koristus

- Salvestus kestab kuni 90 ööpäeva. Sama kuulutuse korduv salvestamine säilitab
  algse tähtaja. Eemaldamine ja uus teadlik salvestamine alustavad uut perioodi.
- Kuulutuse lühem avaldamisperiood piirab salvestuse kehtivust. Enne lõppu
  pikendatud avaldamine võib salvestust pikendada ainult algse 90 päeva piires.
- Paus, müüdud olek ja muu mitteaktiivne olek kustutavad viited samas
  andmebaasitehingus. Pärast aegumist uuesti aktiveerimine ei taasta salvestusi.
  Kuulutuse, profiili või kasutaja kustutamisel kustuvad seotud viited.
- Aegunud viited ei ilmu päringutes. Iga lubatud päring koristab kuni 16
  aegunud kirjet. Kui olemasolev pg_cron on saadaval, lisab paigaldus ka
  iga kümne minuti järel kuni 2000 kirjet eemaldava töö. Laiendust ei
  paigaldata. Ilma ajastajata võib füüsiline kustutamine oodata järgmist
  päringut. Koristus ei kustuta kuulutust ega ühtegi fotot.

## Kontroll ja paigaldus

Paigaldaja kasutab eraldi lugemist enne tehingut ja pärast kinnitamist.
`preflight.sql` annab sobiva uue lähteolukorra korral `ready`.
`release.sql` teeb ühe tehingu ning `verify.sql` peab näitama `applied`.
`cleanup` näitab režiimi `on_access` või `pg_cron`. Tundmatu seisuga
ega ebaselge kirjutusvastusega ei tohi teha automaatset korduskirjutust.
Kontroll hõlmab uusi õigusi, privaatset tabelit, eemaldamise päästikut ja
sõltuvate funktsioonide tunnuseid. PostgRESTi kaudu saab uut funktsiooni
kasutada ainult roll `authenticated`.

Kohalik andmebaasikatse kasutab Node.js-i paketti `pg` ja PostgreSQL 17
programme. Vajadusel määra `PG_BINDIR` kohaliku PostgreSQL-i binaaride kaustaks
ja `NODE_PATH` testikeskkonna moodulite kaustaks. Käsk hoidla juurkaustas on
`node --test tests/saved-listings-db/native.mjs`. Kasutatakse uut ajutist
andmebaasi, juhuslikku parooli, kohalikku ühendust ja sünteetilisi kontosid.
Valikulise ajastaja protokolli katsetatakse simulatsiooniga. See ei kinnita
päris ajastaja käivitumist ega avaldatud andmebaasi seisu.

## SQL-i uuesti koostamine

Käivita selles kaustas `python3 -IB source/generate.py --check`. See võrdleb
lähtekoodist koostatud kolme faili olemasolevate failidega bait-baidilt. Ainult
`--write` kirjutab need failid üle. Võrgu- ja andmebaasiühendusi ei tehta.
`source/body.sql` määrab salvestuse käitumise ning `source/checks.sql`
kirjeldab eel- ja järelkontrolli. Uue versiooni koostamine ei muuda juba
väljastatud paigalduspakke.

Lähteversioon on aa65758. Avaliku lugeja kontrollväärtus on
`listing-offer-terms-v1/06_detail.sql` funktsiooni keha SHA-256. Sama
määratlus leidub 05.12.2026 vastu võetud `guarded/apply.sql` failis.
06.12.2026 seisukorra ja valuuta muudatus säilitas selle avaliku funktsiooni
kataloogikirje. Konto ja profiili kontrollid kasutavad sama hoidla
`tests/profile-following-v1/sql-fixture.sql` kinnitatud sõltuvusi. Tundmatu
erinevuse korral tuleb enne paigaldust võrrelda andmebaasi tegelikku määratlust
oletatava lähteversiooniga.
