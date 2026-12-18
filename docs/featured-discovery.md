# Esiletõstetud pakkumiste rida

## Kasutaja kinnitatud lahendus

Kuulutuste, Teenuste ja Töö lehel paikneb esiletõstetud pakkumiste rida
kompaktse otsingu ning asukoha/filtrite kokkuvõtte järel, enne tavalisi tulemusi.
See kasutab avaliku profiilivaate tuttavat horisontaalse kerimise põhimõtet.

- Ühes reas on kuni 15 sobivat pakkumist. Suuremal arvutiekraanil on korraga
  näha kolm või neli kaarti ja järgmise serv; telefonis üks kaart ja järgmise serv.
- Puuteplaadi, sõrme ja kerimisriba kasutamine jääb brauseri tavaliseks kerimiseks.
  Arvutis lisanduvad päises eelmise/järgmise nupud. Serval on vastav nupp välja
  lülitatud; ülevooluta real nooli pole. Klaviatuurifookus toob kaardi nähtavale.
- Rida ei liigu ise. Püstkerimist ei teisendata külgkerimiseks. Liikumise
  vähendamise süsteemiseadet arvestatakse noolenupuga kerimisel.
- „Vaata kõiki (N)” on kohe päises. See avab sama lehe `featured=all` vaate,
  säilitades märksõna, riigi, kinnitatud keskpunkti ja liigipõhised filtrid.
  Kõigi pakkumiste vaade küsib järgmisi kuni 30-kaardiseid serverilehekülgi.
- Valik on külastuse sees stabiilne. Uue külastuse juhuslik järjestus annab
  teistele sobivatele pakkumistele võimaluse jõuda esimesse ritta. Fookuse
  taastamine ega privaatsusseadete korduslugemine ei muuda sama külastuse seemet.
- Kaardi detailist tagasi tulles taastatakse sama rea külgkerimine ja avatud
  kaardi koht ekraanil. Tavalise loendi samasugune kaart ei ole taastamise siht.
  Kõigi pakkumiste vaates loetakse tagasi tulles värskelt avatud kaardi lehekülg;
  algusesse naasmiseks on eraldi tegevus.
- Aktiivse profiili vahetus peatab vanad päringud ja alustab uue profiili
  kontekstis. See kehtib ka siis, kui profiili vahetati teises vahelehes või ajal,
  mil otsinguleht polnud avatud.

Kuulutuste kollane, teenuste türkiissinine ja töö sinine teema säilivad.
Rea kaardid on tavakaartidest madalamad. Sama pakkumine võib olla ka tavalistes
tulemustes; seal jääb ta loomulikku järjekorda ühe korra ja kannab
esiletõstmise märki. Märgi õigus ei sõltu sellest, kas pakkumine mahtus
esimesse 15-sse. 18.12 kinnitatud visuaalne täpsustus asendab pika kaarditeksti
ühtse kuldse nurgatärniga ning lisab rea/kaardi toonid; leping on
`docs/featured-visuals.md`.

## Sobivus ja tühjad olekud

Esiletõstmine eeldab kehtivat serveris kontrollitud õigust ning praegu avalikku
ja otsingule sobivat pakkumist. Kasutatakse samu riigi-, asukoha-, kategooria-,
märksõna-, tööliigi-, konto saadavuse ning avaldaja peitmise/blokeerimise reegleid
nagu tavaotsingus. Kinnitatud keskpunkt ei tähenda uut vaikimisi raadiusepiiri.
Kaugtöö vaade säilitab riigi ning kasutab senist kaugtöö asukohaloogikat.

Sobivate esiletõstmiste puudumisel eraldi rida ruumi ei võta. Esiletõstmiste
lugemise tõrge ei peata tavalisi tulemusi. Kõigi esiletõstmiste vaates näidatakse
selget tühja või tõrkeolekut ja korduskatset. Filtrite tühjendamine säilitab
kehtiva „Vaata kõiki” režiimi ja asukohavaliku.

Kliendile teadaoleva esiletõstmise lõpuaja saabumisel kaob kaart reast. Töö
kaardi ja tavaloendi esiletõstmismärgi puhul arvestatakse ka varasemat tööpakkumise
lõpuaega. Kuulutuse/teenuse avalik kaardileping ei sisalda allika lõppaega;
server kontrollib nende praegust avalikkust ja kehtivust igal lugemisel ja
nähtavuse registreerimisel uuesti. Reaalajas eemaldamise tõuketeavitust see töö
ei lisa. Fookuse taastamisel kontrollitakse sobivust uuesti.

## Esiletõstmise õigus ja testimine

See versioon sisaldab uut privaatset õiguste alust ja ainult selgelt nimetatud
administraatori TEST-aktiveerimist. Vanad `listing_boosts`, `is_boosted` ja
`is_featured` väärtused ei anna õigust uude ritta pääseda.

Paigaldus ei esiletõsta olemasolevaid pakkumisi ega lisa näidissisu. Päris TEST
nõuab eraldi valitud avaldatud pakkumist, avaldaja profiili, riiki, algust, lõppu,
põhjendust ning aktiivse administraatori serveritoimingut. Toiming on sama
operatsioonitunnusega korduskindel. Ebaselget kirjutust selgitatakse eraldi
lugemisega. Kehtivusaja või pakkumise varjatud vaikimisi valikut pole.

Tasuline ostmine jääb suletuks. Hindasid ja tasulisi perioode pole kinnitatud;
see töö ei loo maksepakkujat, kassat ega Energy debiteerimist. Tavaline osalemine
jääb sellest sõltumatuks. Enne tasulist avamist on vaja eraldi kinnitatud hindu,
perioode ning ostu, makse kinnituse, aktiveerimise ja vea taastamise terviklikku teed.

## Nähtavuse tehniline mõõtmine

Andmete küsimine ei loe nähtavuseks. Brauser saadab allkirjastatud lühikese
kehtivusega tunnuse pärast seda, kui vähemalt pool kaardist on olnud nähtava
vahelehe vaatealas ühe katkematu sekundi. Filtripaneeli ajal loendamine peatub.
Server kontrollib kehtivat õigust ja sobivust uuesti ning väldib sama pakkumise
kordusloendamist ühe külastuse piires. Tunnus ei kanna vaataja ega aktiivse
profiili ID-d loetavas sisus. Korduste tõkestamise räside säilitusaeg on 48 tundi;
päevakokkuvõtted sisaldavad õiguse tunnust, päeva ja arvu.

Need on diagnostilised nähtavusvaatlused, mitte arveldatavad või garanteeritud
reklaaminäitamised. Mõõdetakse kaardi geomeetrilist lõikumist vaatealaga; fikseeritud
päise ja telefoni alumise navigeerimise katvaid piksleid eraldi maha ei arvata.
Kliendivaatlus ei tõesta inimese tähelepanu. Eraldi reklaamiriba
ja reklaamikampaaniate müük ei kuulu sellesse paigaldusse.

## Paigaldus ja tõendite piir

18.12.2026 jätkamise paigaldus on vastu võetud versioonil **f60de21**.
Maci lõpetatud raport kinnitab 84/84 testi, värsket build'i, üht
andmebaasikirjutust, eraldi tagasilugemist ja sama commit'i main-pushi.
Kasutaja Verceli pilt kinnitab sama versiooni Ready / Production seisus.
Minimeeritud vastuvõtt: `docs/continuity/featured-discovery-accepted-20261218.json`.
Järgmised lõigud kirjeldavad säilitatud paranduse ajalugu, mitte uut käivituskäsku.

Pärast paigaldust teatas kasutaja, et esiletõstmise valikut veel pole. Selle
versiooni haldustoiming oli ainult privaatne TEST-liides; „Minu ala” nuppu
polnud lisatud. Kasutaja kinnitas lihtsa pakkumise-põhise juhtimise lisamise.
Selle eraldi lisanduse kirjeldus ja paigalduse piir on `docs/featured-management.md`.

Productioni alus on kasutaja poolt vastu võetud `c426919` kompaktse otsingu
paigaldus. Esiletõstmise algne kandidaat `51cb64f` jõudis kasutaja Maci: 84 testi,
üleandmiskontroll ja build läbisid. Selle ainus andmebaasieelkontroll peatus
`DATABASE_BASELINE_NOT_RECOGNIZED`; kirjutuskatseid ja main-pushi ei olnud.

Põhjus on täpselt taastatud: pgcrypto 1.3 standardne `hmac(text,text,text)` jäi
sõltuvuslepingus deklareerimata. Parandus lisab selle omaniku ja definitsiooni
kontrolli ning jätab tundmatute erinevuste keelu alles. Algne native-test kohandas
kogu fikstuuri räsi; uus test kontrollib krüptosõltuvusi enne seda kohandamist.

Jätkamise tööharu on `work/esiletostetud-lahteolukord-20261218` ning koostaja
`scripts/releases/featured_discovery_recovery/package.py`. Eraldi jätkamispakk
seob muutumatu algse raporti, parandatud SQLi ja ühe vanemaga paranduskandidaadi.
Vana pakki ega päevikut ei muudeta. Parandatud kandidaat läbib senised 84 testi,
üleandmiskontrolli ja ühe uue build'i, sest Tailwind skannib ka hoidla muid
tekstifaile. Algse kandidaadi build'i ei omistata paranduskandidaadile.

Andmebaasi eelkontroll ja eraldi tagasilugemine jäävad kohustuslikuks; kirjutusi
saab olla kõige rohkem üks. Ebaselget kirjutust, build'i või pushi automaatselt
ei korrata. Main'i avaldamisele eelneb parandatud lepingule vastav tagasilugemine.

Algne kohalike kontrollide ajalugu:
`proofs/featured-discovery-20261218/verification.json`.
Peatumise minimeeritud tõend ja paranduse kontrollid:
`proofs/featured-discovery-recovery-20261218/`.
Andmebaasi leping ja isoleeritud PostgreSQLi kontrollide piir:
`supabase/releases/featured-discovery-v1/README.md`.
Need ei asenda Maci raportit ega sama commit'i Verceli Production kinnitust;
need tõendid on nüüd eraldi vastu võetud. Järgnev 5f94056 Minu ala lisandus
on samuti paigaldatud ning kasutaja arvutipildid kinnitavad esimesed TEST-
aktiveerimised ja kõigi kolme liigi read. Selle täpne vastuvõtu ulatus on
`docs/continuity/featured-management-accepted-20261218.json`.
