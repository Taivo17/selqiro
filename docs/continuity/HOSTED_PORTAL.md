# Selqiro — esiletõstmise paigalduse jätkamine

Seis: 18.12.2026 Europe/Tallinn. Viimane vastu võetud Production ning eraldi
loetud remote main on **c426919**. Esiletõstmise kandidaat **51cb64f** on
kasutaja Macis, kuid selle andmebaasieelkontroll peatus enne kirjutust ja pushi.
Paranduse tööharu on `work/esiletostetud-lahteolukord-20261218`.

## Paigaldatud alus ja peatunud kandidaat

Main: `c426919748203893aabf7317069625748aba5f9f`, puu
`979801fe8655267fe05e92735413d1713b7f39b3`. Maci lõpetatud raport, GitHubi
lugemine ja kasutaja sama commit'i Verceli Ready / Production pilt kinnitavad
kompaktse otsingu paigaldust. Minimeeritud vastuvõtt:
`compact-discovery-accepted-20261218.json`.

Esiletõstmise algne kandidaat on `51cb64fbb0b7c6b24e6764f5921bfba95e59bc0c`,
puu `eaa370c8e609eecbe6a909f827f37f4cfe49c0e9`. Kasutaja 18.12 raport kinnitab:

- 84/84 testi, üleandmiskontroll ja Next.js 16.4.6 build läbisid.
- Üks lõpetatud ja nonce'iga seotud READ ONLY andmebaasieelkontroll.
- Peatumine `DATABASE_BASELINE_NOT_RECOGNIZED`.
- `database_apply_count=0`, `push_attempted=false`.

See on kohalike kontrollide ja peatunud lugemise tõend. See ei kinnita
esiletõstmise andmebaasiosa paigaldamist ega Productionisse jõudmist.
Algset pakki, raportit ja päevikut säilitatakse; sama vana paigaldajat ei korrata.
Minimeeritud tõend: `proofs/featured-discovery-recovery-20261218/stopped-installation.json`.

## Põhjus ja parandus

Sõltuvusleping nimetas pgcrypto 1.3 baidikujulise HMAC-funktsiooni, kuid jättis
välja sama laienduse standardse tekstivariandi `hmac(text,text,text)`. Range
ülekoormuste kontroll luges selle tundmatuks. Algse lähtekataloogi muutmine
ainult selle ühe kirje võrra taastab täpselt kasutaja raporti täheldatud räsi.

Parandus lisab tekstivariandi täpse definitsiooni ja omaniku kontrolli. Kõik muud
määratlemata ülekoormused, definitsioonierinevused ning omanikumuutused põhjustavad
endiselt keeldumise. Uus native-test kontrollib päris pgcrypto metaandmeid enne
fikstuuride kohandamist; nii ei saa sama viga kohaliku räsi kohandamise taha jääda.
Tõend: `supabase/releases/featured-discovery-v1/baseline-correction-proof.json`.

## Jätkamispakk

`selqiro-esiletostetud-jatk-20261218.zip` sisaldab `jatka.py --publish` töövoogu.
Koostaja on `scripts/releases/featured_discovery_recovery/package.py`.
Paki manifest seob paranduskandidaadi ühe vanemaga otse `51cb64f` peale ning
hoiab remote main'i lähteks `c426919`. Uus eraldi päevik lukustab ja kontrollib
algse peatunud päeviku muutumatust; vana ajalugu ümber ei kirjutata.

Parandatud täpne kandidaat läbib senised 84 testi, uue üleandmiskontrolli ja ühe
uue build'i. Põhjus: Tailwind v4 skannib automaatselt ka hoidla dokumente ja
paigaldajafaile. Nende muutus ei tõesta build'i sisendite samasust isegi siis,
kui rakenduse põhifailid on muutumatud. Vana õnnestunud build jääb vana kandidaadi
tõendiks. Uut ebaselge tulemusega build'i ei korrata automaatselt.

Järgnevad range ainult lugemisega eelkontroll, kõige rohkem üks päevikusse
salvestatud andmebaasikirjutus ja eraldi tagasilugemine. Alles siis avaldatakse
täpselt parandatud commit. Ebaselget kirjutust või pushi ei korrata automaatselt.

## Kasutuskäitumine ja järgmine kontroll

Kuulutuste, Teenuste ja Töö otsingu järel on sobivate pakkumiste olemasolul kuni
15 kaardiga külgsuunas keritav rida. Puuteplaadi ja sõrmega kerimist täiendavad
arvuti nooled ning klaviatuur. „Vaata kõiki” säilitab filtrid ja külastuse
järjestuse. Detailist tagasi tulles taastub avatud kaardi koht.
Käitumise täielik kirjeldus: `docs/featured-discovery.md`.

Paigaldus ei esiletõsta päris pakkumisi. Õiguste tabel alustab tühjana. Päris TEST
vajab valitud avaldatud pakkumist, profiili, riiki, algust, lõppu ja administraatori
toimingut. Sobivate aktiivsete esiletõstmisteta rida ruumi ei võta. Tasuline
ostmine, hinnad, kassa ja Energy debiteerimine jäävad eraldi tööks.

Pärast jätkamist kontrolli uut JSON-raportit ja sama commit'i Verceli Ready /
Production seisu. Seejärel kontrolli selgelt valitud TEST-esiletõstmisega rida,
filtreid ja tagasitulekut arvutis ning telefonis. Arenduskeskkonna kohalikke
katseid ei nimetata hosted-paigalduseks ega päris kasutaja tegevuskatseks.
