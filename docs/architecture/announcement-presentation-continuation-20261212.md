# Teadete kujunduse build-kontrolli jätk

12.12.2026 Europe/Tallinn.

## Tõendatud peatus

Kasutaja Maci raport seob puhta kohaliku main-haru commit’iga `3b8b444`.
43 sihitud testi ja algse genereeritud tööüleandmise kontroll on läbitud.
Build-käsk lõpetas exit 0, kuid `EXTERNAL_INPUT_SYMLINK_REFUSED` katkestas
järelkontrolli enne väljundiräside ja build-check kirje salvestamist.
Push’i katset, SQL-i ega Storage’i toimingut ei olnud.

Raport ei nimeta konkreetset Maci tõrjutud linki. Siinse olemasoleva sama
rakenduse Next.js build’i `.next/node_modules` sisaldab `sharp` ja
`@aws-sdk/client-s3` suhtelisi linke oma projekti sõltuvuskausta. Algne
väljundikontroll tõrjub need ning uus piiratud kontroll kinnitab need.
See on konkreetne paigaldaja defekt; rakenduse allikaid ei muudeta.

## Parandus

Sõltuvuste algne range kontroll säilib. Ainult build’i väljundite lugeja
arvestab suhtelist linki, kui selle asukoht on `.next/node_modules` all ja
tegelik siht asub sama projekti päris `node_modules` kausta sees. Linki ei
läbita; tõend seob lingi tee, sõnasõnalise sihi ja lahendatud suhtelise sihi.
Sõltuvuskausta räsi kontrollitakse enne ja pärast väljundite lugemist.
Absoluutne, katki, ringis, vale asukohaga või projektist väljuv link peatab.
Kaustade asendamine lingiga, muutumine lugemise ajal ja route’i tee põgenemine
peatavad. Vahemälu sisu jääb endiselt väljunditõendist välja.

## Jätkamise leping

- Eraldi räsiga suletud pakett ja eraldi päevik. Algse paki üheksa faili on
  kaasas muutmata koopiana; neid laetakse kontrollitud privaatse moodulinimega.
- Algset päevikut ei avata kirjutava Journal-konstruktoriga. Olemasolev lukk
  avatakse ilma loomise ja kirjutuseta; cursor/checkpoint peab vastama täpselt
  kasutaja saadetud raporti SHA-256-le. Lukk säilib kogu jätkamise vältel.
- Uude päevikusse kopeeritakse algsed käsukirjed, sisendid ja testitõendid
  koos muutmata indeksitega ning selge päritolukirjega. Vanu faile ei kirjutata.
- Täpsed allikad, index, Node, sõltuvused ja keskkonnafailide metaandmed peavad
  endiselt kattuma. Keskkonnafailide sisu ei loeta ega lisata raportisse.
- 43 testi ja handoff-kontrolli ei korrata. Algset exit 0 build’i ei nimetata
  tagantjärele räsiga kinnitatud build’iks; üks uus build on vajalik.
- Uus build-intent salvestatakse enne käsku. Tulemuse ebakindlus ei käivita
  sama käsku pimesi uuesti. Kinnitatud väljundeid saab kordusel taaskasutada.
- Sama rakenduse `3b8b444` saadetakse remote main `3c92d96` pealt ühe tavalise
  täpse push’iga. Säilivad Git-hook’id ja sõltumatu järelpäring. Ebaselget
  push’i ei korrata. Force, reset, SQL ja Storage puuduvad.

Jätkamise lähtekood ja uuendatud üleandmine salvestatakse eraldi
`work/teadete-kujunduse-jatk-20261212` harule. Algne rakenduse tööharu jääb
`3b8b444` peale, et väljastatud paki sihti ei muudetaks. Jätk ei paigalda
runner’i uut tööharu kasutaja rakendusse; selle ülesanne on olemasolev
kontrollitud rakenduse commit lõpuni avaldada.

## Kontrollid ja piirid

Uue väljundilugeja 25 failisüsteemikatset ja olemasoleva päris build’i
sõltuvuslinkide lugemine on läbitud. Jätkamise Git-fixture’i kontrollid on
`tests/announcement-presentation-continue-proof.json`-is. Need ei ole Maci
käivitus ega koormuskatse. Rakenduse teste/build’i siin uuesti ei käivitata,
sest rakenduse lähtekood on täpselt sama kontrollitud `3b8b444`.

Uus Maci raport, sama commit’i Ready / Production ning kasutaja pisipiltide
ja nuppude katse jäävad eraldi kinnitatavateks tulemusteks.
