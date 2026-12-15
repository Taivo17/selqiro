# Selqiro — Uudised on paigaldatud

Seis: 15.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`.

## Kinnitatud paigaldus

Uudised `cbf82d43a378e29ca8c94cd5f431bb838b2d01e6` on main-harus ja
kasutaja kuvatõmmisel **Ready 57s / Production**. GitHubi eraldi lugemine
kinnitab sama main'i, [ühendatud PR #18](https://github.com/Taivo17/selqiro/pull/18)
ja Verceli eduka kontrolli.

15.12 kell 10:43 Tallinn lõppenud Maci paigaldusraport kinnitab täpset
väljastatud paketti, 50 läbitud testi, genereeritud üleandmist ja üht
värsket build'i. Ühele SQL-eelkontrollile järgnes üks paigaldus ning eraldi
ainult lugemise järelpäring enne sama commit'i main-push'i. Tööpuu ja index
olid raporti lõpus puhtad.

**Lõpetatud paigaldajat ei korrata. Praegu uut terminalikäsku pole.**
ZIP, algne päevik ja raport säilivad. Täpne vastuvõtt ning tõendipiirid:
`profile-news-accepted-20261215.json`.

## Kuvatõmmistega kinnitatud

Uudised on töölaual nähtav kahe aktiivse profiiliga. Taivo Garaazi vaates
on tema enda kuulutused, eraldi teade ning Jaani Pood teise avaldajana.
Milline Vedu vaates on Jaani Pood ja Milline Vedu oma plokk. Märgis
„Sinu profiil” vastab nähtavale aktiivsele profiilile.

Kuulutuse eelvaadete pildid ja hinnad, teate lühendatud tekst ning
pisipildid on laaditud. „Näita kogu teksti”, perioodi avamise ning
uute postituste kontrolli nupud on nähtavad. Staatilised pildid kinnitavad
kuvamist; nende nuppude kasutamist ega telefoni ei loeta veel kontrollituks.

## Üks järgmine samm: lühike kasutuskontroll

1. Ava Uudised telefonis. Ava üks kuulutus ja tule tagasi; sama periood,
   avaldaja ning kerimiskoht peaksid säilima.
2. Ava pikemal teatel „Näita kogu teksti” ja pisipildist galerii, seejärel
   sulge galerii. Kontrolli neid tegevusi just Uudiste vaates.
3. Ava „Vaata selle perioodi teateid” ning tule tagasi. Liigu „Eelmised
   7 päeva” kaudu vanemasse perioodi ja sealt tagasi uuemasse perioodi.
4. Järgmise päris uue postitusega kontrolli, et avatud voog ise ei hüppa:
   „Kontrolli uusi postitusi” ja uue sisu kuvamise tegevus toovad selle nähtavale.

Jälgimise muutuse mõju ja profiilivahetuse üleminek jäävad eraldi
käitumistõendiks; praegused pildid näitavad kahe profiili lõppvaadet.
Pärast seda väikest kasutuskontrolli jätkub kokkulepitud **esiletõstmise** etapp.

## Säilivad piirid

Esimene Uudiste väljalase ühendab aktiivse profiili enda ja tema praeguste
jälgitavate avalikud tavakuulutused, hobusepakkumised ning teated.
Teenused ja töö lisanduvad hiljem eraldi sündmuslepinguga; senised vaated
ja haldus säilivad. Ettevalmistuse kontrollid on failis
`proofs/profile-news-20261215/verification.json`.

Pildihoolduse varem paigaldatud SQL-koondparanduse allikas ja vastuvõtt
on Uudiste lähtepuus kaasas; sama vana SQL-i ei käivitatud. Alles olev
`pending=3 / blocked=1 / no_work` on eraldi järjekorra seis. Kasutaja
kustutab vana testisisu ise. Järjekorra klassifikatsioon jääb avamiseelseks
piiratud tööks: `../architecture/photo-maintenance-backlog-20261214.md`.

Ettevalmistuse brauseriautomaatika jäi puuduva Chromiumi ja tavalise
allalaadimise HTTP 403 tõttu käivitamata. Kasutaja hilisemad kuvatõmmised
on eraldi tõend; seda ajaloolist automaatkatset ei märgita läbituks.
