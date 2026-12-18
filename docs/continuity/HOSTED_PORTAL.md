# Selqiro — esiletõstetud rida on valmis paigaldamiseks

Seis: 18.12.2026 Europe/Tallinn. Viimane vastu võetud Production on
kompaktse otsingu versioon **c426919**. Uus esiletõstmise kandidaat on
eraldi tööharul `work/esiletostetud-rida-20261218`.

## Paigaldatud alus

Main: `c426919748203893aabf7317069625748aba5f9f`, puu
`979801fe8655267fe05e92735413d1713b7f39b3`.
Maci lõpetatud raport, GitHubi eraldi lugemine ja kasutaja sama commit'i
Verceli Ready / Production pilt kinnitavad seda paigaldust.
Arvuti- ja telefonipildid kinnitavad kompaktseid otsinguridu ning nähtavaid
filtripaneele; staatilised pildid ei tõenda kõiki filtrite tegevusi.
Minimeeritud vastuvõtt: `compact-discovery-accepted-20261218.json`.

Sama versiooni ega varasemaid Uudiste paigaldusi ei korrata. Kasutaja Maci
hilisemat tööpuud siin värskelt loetud ei ole.

## Uus kandidaat

Kuulutuste, Teenuste ja Töö kompaktse otsingu järel on sobivate pakkumiste
olemasolul keritav esiletõstetud rida. Reas on kuni 15 kaarti; telefonis üks
kaart ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulikku
puuteplaadi/sõrme kerimist täiendavad arvuti nooled ja klaviatuur. Rida ei
liigu ise. „Vaata kõiki” säilitab otsingu ja asukoha tingimused ning avab
serveris lehekülgedeks jaotatud vaate. Detailist tagasi tulles taastub
külastuse järjestus ja avatud kaardi koht.

Tavaloendi loomulik järjestus säilib. Kehtiva õigusega pakkumine saab seal
märgi ka juhul, kui ta ei mahtunud esimesse 15-sse. Aktiivse profiili vahetus
peatab vana konteksti päringud. Riigi, filtrite, avalikkuse ja avaldaja
privaatsusreeglid rakenduvad ka esiletõstetud sisule.

Täielik käitumine ja piirid: `docs/featured-discovery.md`.

## Kontrollid ja tõendite piir

- 84/84 sihitud Node testi seitsmes failis; ESLint 45 faili, 0 viga ja hoiatust.
- Next.js 16.4.6 build `bRHJv2lHeIo4ahC6KiOi1`: kompileerimine, tüübid ja teed läbisid.
- Samal build'il 36/36 esiletõstmise ja 20/20 kompaktse otsingu Chromiumi juhtu.
  Tegelikud komponendid ja tootmis-CSS, sünteetilised andmetranspordid ning
  Nexti navigeerimise, konto ja keele piir. Lehevigu ega lähtekoodide muutumist
  kontrolli ajal ei olnud. Päris Nexti ajaloo ja hosted-andmete kontroll on eraldi.
- Isoleeritud PostgreSQL 17.6 kontrollid: lugejad, TEST-aktiveerimine,
  nähtavustunnused, õigused, täpne paigaldusleping ja tehingu tagasipööre.
- Paigaldaja 11 offline-testi läbisid. Töövoog säilitab ühe kirjutuse,
  eraldi tagasilugemise, täpse commit'i ja ebaselge seisu korral peatumise.

Koond: `proofs/featured-discovery-20261218/verification.json`.
Kohalikud katsed ei võrdu kasutaja Maci paigalduse ega Productioni testiga.

## Paigaldus ja järgmine kontroll

`selqiro-esiletostetud-20261218.zip` sisaldab täpse kandidaadiga seotud
Maci paigaldajat. Järgi paki README-d. Kontrolli lõpetatud JSON-raportit ning
seejärel sama commit'i Verceli Ready / Production seisu.

**Paigaldus ei esiletõsta ühtegi päris pakkumist.** Uus õiguste tabel on tühi.
Pärisportaalis TEST-kontrolliks on vaja selgelt valitud avaldatud pakkumist,
profiili, riiki, algust, lõppu ja administraatori toimingut. Paigaldaja ei vali
neid ise. Sobiva aktiivse esiletõstmiseta rida ruumi ei võta.

Tasuline ostmine, hinnad, tasulised perioodid, kassa ja Energy debiteerimine
jäävad eraldi tööks. Diagnostilised nähtavusvaatlused ei ole arvelduse alus.
Ükski selle töö lokaalne katse ei ole hosted-andmebaasi kirjutanud, main'i
muutnud ega päris kampaaniat aktiveerinud.

Pärast paigaldust ja selgelt valitud TEST-esiletõstmist kontrolli rida,
filtreid ja tagasitulekut arvutis ning telefonis. Seejärel jätkuvad tasulise
avamise tervik, reklaamid ja avamiseelne lõpetamine. Pikem ajalooline
`PRODUCT_WORK_QUEUE.md` säilib; praegune etapp on selles failis ja
`CURRENT_STATE.json` kirjes.
