# Uudiste telefonirea laiuse parandus — 15.12.2026

## Kasutaja leitud puudus

Telefoni väljalase `e5c45c8` on Maci raporti ja sama commit'i Ready / Production
kuvatõmmise järgi paigaldatud. Kasutaja leidis, et kaks, kolm ja neli kuulutust
mahuvad kõik ühte ritta järjest väiksemate kaartidena. Küljele kerimist ei teki.
Paigalduse vastuvõtt ja ebaõnnestunud kasutustulemus on eraldi failis
`../continuity/mobile-layout-installed-strip-regression-20261215.json`.

Põhjus on väljastatud CSS-is: `grid-auto-columns: minmax(0, min(82%, 18rem))`
lubab raja nullini kokku tõmmata. Klass oli tootmisstiilis olemas; probleem
oli laiuse reeglis. Varasem testi klassinime kontroll ei mõõtnud brauseri
paigutust ning toonane brauserikäivitus jäi puuduva binaari tõttu tegemata.

## Parandatud käitumine

Üks scoped CSS moodul määrab telefonirea loomuliku horisontaalse flex-kerimise.
Iga kaart kasutab `flex: 0 0 82%` ja ülempiiri `18rem`: kaartide arv ei muuda
kaardi laiust. Järgmise kaardi serv annab märku lisasisust. Kogu leht jääb
vaate laiusesse, püstisuunas kerimine säilib ja klaviatuuriga saab kaartideni.

Alates 48rem on kaks ning alates 64rem neli ruudustiku veergu; mobiili
laiuse ülempiir eemaldatakse. Loendi semantika, fookus, andmeankrud,
lingid ja valitud kaardi tagasitoomine säilivad. Ühine väike abifunktsioon
toob osaliselt peidus kaardi nähtavale ka klaviatuurifookusega. See rakendub
ainult `:focus-visible` korral ega liiguta puudutatud kaarti või kogu lehte.
Päise ja teadete tegelikku lähtekoodi selles paranduses ei muudeta.

## Tõend ja väljalase

28 sihitud rakenduse testi sisaldavad kahte uut regressioonikontrolli, mis
kompileerivad ja parsivad väljastatud CSS-i. Päris Chromiumis võrreldakse
vana ja uut paigutust 2/3/4 kaardiga 320/390/430/768/1280 px laiustel.
Sama kontroll läbis ka värske Next.js build'i tegelike CSS-failide ja
sealt loetud klassinimedega. Täpsed mõõtmised, räsid ja piirid on failis
`../continuity/proofs/news-mobile-strip-20261215/verification.json`.

Uus `scripts/releases/news_mobile_strip/package.py` kasutab muutmata
vastu võetud pakendajat ja 15 varasemat runtime-allikat. Uus alus on
`e5c45c8`, haru `work/uudiste-kerimine-20261215` ja pakitunnus
`selqiro-uudiste-kerimine-20261215`. Nõutud on selle aluse ainus lapscommit,
täpne puu, testid, üleandmise kontroll ja värske build enne sama commit'i
main-push'i. SQL-i, sõltuvuste paigaldamist ega sisu muutmist ei lisata.
Üks järgmine käsk on `../continuity/HOSTED_PORTAL.md`-s.
