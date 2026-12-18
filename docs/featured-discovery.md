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
tulemustes; seal jääb ta loomulikku järjekorda ühe korra ja kannab märki
„Esiletõstetud”. Märgi õigus ei sõltu sellest, kas pakkumine mahtus esimesse 15-sse.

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

Alus on kasutaja poolt vastu võetud `c426919` kompaktse otsingu paigaldus.
Uus tööharu on `work/esiletostetud-rida-20261218`. Paigalduspaki koostab
`scripts/releases/featured_discovery/package.py` ühest täpsest kandidaadist.
Maci paigaldaja kontrollib lähtekoode, sihitud teste, üleandmist, värsket build'i
ning andmebaasi täpset enne/pärast-lepingut. Ebaselget SQL-kirjutust, build'i või
push'i automaatselt ei korrata. Main'i avaldamisele eelneb eraldi andmebaasi
tagasilugemine.

Andmebaasi leping ja kohalikud native PostgreSQL kontrollid on kirjeldatud
`supabase/releases/featured-discovery-v1/README.md` failis. Kasutajaliidese
kontrolltõendid koondatakse faili `proofs/featured-discovery-20261218/verification.json`.
Sünteetilised kohalikud katsed ei asenda kasutaja Maci raportit, Verceli sama
commit'i Production kinnitust ega päris telefoni tegevuskatset.
