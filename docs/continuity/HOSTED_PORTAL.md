# Selqiro — mustandi fotoparandus on vastu võetud

10.12.2026: `main 87615f7` on kasutaja kuvatõmmise järgi **Ready / Production**.
Maci raporti ja Gitist eraldi loetud commit’i ning puu vastavus on kinnitatud.
Kasutaja avaldas olemasoleva hobusemustandi kahe fotoga nii arvutis kui ka
telefonis. Fotovaliku töö on selles kasutusulatuses lõpetatud.

## Praegu pole uut käivituskäsku

`selqiro-mustandi-fotovalik-20261210.zip` on edukalt käivitatud. Selle juhist,
vanemat SOURCE/Storage parandajat, diagnostikat ega õnnestunud mustandikatseid
pole vaja korrata. Väljastatud pakett, raportid ja senised tõendid säilivad.

Paigaldus lõppes 10.12 kell 15:20:55 Europe/Tallinn:

- commit `87615f785f1766c541ef74e641913456343acf48`;
- tree `8e74bd70b7dd504efea54f747ad2136f21665054`;
- üheksa sihitud Node-testi, üleandmise kontroll ja värske build läbisid;
- 26 paigaldatud faili, puhas lõplik lähtepuu/index ja push on kontrollitud;
- teenuse/API/SQL/Storage/Keychaini päringuid selles paigalduses ei tehtud.

Täpne vastuvõtuakt: `draft-photos-accepted-20261210.json`.
Raport ise ei kinnitanud Vercelit ega kasutajaliidest. Kasutaja 15:25:14
kuvatõmmis ja tema arvuti/telefoni kahe foto katsed lisavad need tõendid eraldi.

## Kasutaja küsimus lisamise aja kohta

Aktiivne avalik „Uuemad enne” järjestus kasutab hobusekuulutuse mustandi
loomise aega. Server salvestab esimese tegeliku avaldamisaja eraldi ning
90-päevane kehtivus algab avaldamisest. Avalikul otsingukaardil kellaaega
praegu ei näidata. Omaniku vaate „Loodud” tähendab mustandi loomist.

Järgmine töö on järjestuse sihitud parandus esimese avaldamisaja järgi,
koos olemasolevate tuletatud otsinguridade uuendamisega. Algset loomisaega,
avaldamissündmusi ega kehtivust selleks ümber ei kirjutata. Sama töö käigus
tuleb kontrollida tavakuulutuse avaldamisaja allikat.

See parandus ei ole veel ette valmistatud ega paigaldatud. Koodiauditi
leiud ja piirid: `../architecture/horse-publication-order-audit-20261210.md`.
Üks kehtiv järgmine tegevus on `CURRENT_STATE.json` väljal `next_action`.
