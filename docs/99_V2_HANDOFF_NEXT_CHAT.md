<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 18.12.2026 Europe/Tallinn — esiletõstetud rida ja TEST-õiguse alus kontrollitud; Productioni alus c426919

## Praegune checkpoint

Kuulutuste, Teenuste ja Töö esiletõstetud rida on teostatud tööharul work/esiletostetud-rida-20261218: kuni 15 kaarti, loomulik külgkerimine, arvuti nooled, Vaata kõiki, filtrite säilitamine ja detailist tagasitulek. Serveri õigus on eraldi privaatne TEST-alus; paigaldus ei esiletõsta päris pakkumisi. Tasuline ostmine jääb suletuks. Viimane vastu võetud Production on c426919; uut kandidaati ei ole selles arenduskeskkonnas Productionisse paigaldatud.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** c426919748203893aabf7317069625748aba5f9f, puu 979801fe8655267fe05e92735413d1713b7f39b3. PR #27 ja kasutaja Maci/Verceli/arvuti/telefoni vastuvõtt on minimeeritud failis docs/continuity/compact-discovery-accepted-20261218.json.
- **Käimasolev tööharu:** work/esiletostetud-rida-20261218. Kandidaat on ühe vanemaga otse c426919 peal. Paigalduspaki manifest seob täpse uue commit’i, puu, testide arvu ning kõik käivitatavad ja SQL-failid.
- **Paigalduspakk:** selqiro-esiletostetud-20261218.zip; koostaja scripts/releases/featured_discovery/package.py. Säilib kontrollitud Maci töövoog, kõige rohkem üks andmebaasi kirjutuspäring ja eraldi tagasilugemine enne täpse commit’i avaldamist. TEST-granti ega makset pakis ei käivitata.
- **Tõendi piir:** proofs/featured-discovery-20261218/verification.json koondab kohaliku Node/ESLint/Next build’i, sünteetilised brauserikatsed, isoleeritud PostgreSQLi ja paigaldaja offline-kontrollid. Need ei kinnita hosted-paigaldust ega päris kasutaja kampaaniat.
- **GitHubi luba:** Kasutaja antud lähtekoodi, testide ja minimeeritud tööjärje eraldi tööharule salvestamise luba kehtib. Main ja Production muutuvad kontrollitud Maci paigaldusega; otse Productionisse ega hosted-andmebaasi siin ei kirjutata.

## Tegelik kohalik katse

- 84/84 sihitud Node testi läbisid seitsmes failis; ebaõnnestunud ega vahele jäetud teste ei olnud. Ulatus: parserid, riik/koht/filtrid, testitud esiletõstmise kliendid, badge’i lõppajad, identiteedi vahetus, täpse ebaõnnestunud päringu korduskatse ja tagasitulek. ESLint 45 faili: 0 viga ja 0 hoiatust.
- Next.js 16.4.6 build bRHJv2lHeIo4ahC6KiOi1 lõppes koodiga 0; kompileerimine, tüübikontroll ja vajalikud teed läbisid. Kasutati sünteetilisi build’i seadistusi, mitte päris kontot.
- Samal build’il läbisid 36/36 esiletõstmise ja 20/20 kompaktse otsingu Chromiumi juhtu. Tegelikud komponendid ja tootmis-CSS, sünteetilised andmetranspordid ning Nexti navigeerimise, konto ja keele piir. Testid hõlmavad päris puutežesti, klaviatuuri, filtreid, aegumist ja tagasitulekut. Lehevigu ega allikate muutumist ei olnud. Isoleeritud PostgreSQLi lugejate, TEST-toimingute ja kaitstud paigalduse täpne ulatus on kontrollkoondis.
- Paigaldaja 11 offline-testi läbisid: täpne kandidaat/puu/räsid, muutunud sisendi keeld, sama testi/teede ulatus, ebaselge SQL-vastuse järel ainult lugemisega jätkamine, üks build ja üks kirjutus ning lõpetatud jooksu korduse ohutus.
- Toorlogid ja kontrollpildid jäävad eraldi; GitHubi koond ei sisalda päris sisu-ID-sid, autentimisandmeid ega kasutaja kohalikke kontoteid. Kohalikud katseandmed ei aktiveeri päris esiletõstmisi.

## Production / kasutajaliides

- Viimane vastu võetud paigaldus on c426919. Maci raport lõppes 18.12.2026 kell 15.31.55 Eesti aja järgi: stage complete, last_stop null, 47/47 testi, üleandmiskontroll ja Next.js 16.4.6 build läbisid; main-push kontrolliti eraldi tagasilugemisega.
- Värske GitHubi lugemine kinnitas main=c426919, täpset puud ja üht vanemat; PR #27 on ühendatud. Kasutaja Verceli pildil on sama c426919 Ready / Production. Raporti enda Verceli ja brauseri kontrollid on NOT_CHECKED, seega need eraldi pilditõendid ei tulene paigaldajast.
- Arvuti kuvatõmmised kinnitavad Kuulutuste, Teenuste ja Töö kompaktseid otsinguridu, riigi/piirkonna kokkuvõtteid ja kõigi kolme avatud filtripaneeli. Telefonipildid kinnitavad kolme otsingulehte, Kuulutuste ja Töö avatud paneele ning Töö paneeli keritud olekut koos nähtava päise ja alumiste nuppudega. Lisa otsetee säilib telefoni allservas.
- Paigalduse ja nähtava kujunduse vastuvõtt ei väida kõigi päris telefoni filtri-, asukoha- või tühjendamistoimingute uut läbimist. Kohalike automatiseeritud brauserikatsete 20/20 tulemus säilib oma tõendiulatuses. Esiletõstmise ostu ega reklaamikampaaniat pole selle tööga aktiveeritud.
- Uus esiletõstmise kandidaat ei ole selle töö jooksul main’i saadetud ega hosted-andmebaasi rakendatud. Uus Maci raport, sama commit’i Verceli Ready / Production ja päris tegevuskatse on veel vajalikud.

## Üks järgmine töö

Paigalda täpse kandidaadiga seotud selqiro-esiletostetud-20261218.zip kasutaja Macis README juhendi järgi ning kontrolli lõpetatud raportit ja sama commit’i Verceli Ready / Production seisu. Seejärel vali kasutajaga päris TEST-esiletõstmise avaldatud pakkumine, profiil, riik ja täpne algus/lõpp; kontrolli rida, filtreid ja tagasitulekut arvutis ning telefonis. Paigaldus ise ei vali ega aktiveeri TEST-granti. Tasulise avamise hinnad, perioodid ning ostu/makse/aktiveerimise tervik on eraldi töö. Lõpetatud c426919 paigaldust ei korrata.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — paigaldatud alus ja uue kandidaadi eraldi seis.
- docs/featured-discovery.md — kinnitatud kerimisloogika, filtrid, tagasitulek, TEST ja tasulise avamise piir.
- proofs/featured-discovery-20261218/verification.json — kontrollide täpne ulatus ja allikate räsid.
- supabase/releases/featured-discovery-v1/README.md — serveri õigused, kirjutuse-eelne leping ja isoleeritud PostgreSQLi piirid.
- docs/continuity/compact-discovery-accepted-20261218.json — viimase Productioni vastuvõtt. PRODUCT_WORK_QUEUE.md vanemat etapiseisu täpsustab käesolev kirje.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: Uudised ja kompaktne otsing on vastu võetud → esiletõstmise kandidaat koos TEST-alusega → päris kontroll → tasulise avamise eraldi tervik → reklaamid → avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne režiim jäävad eraldi töödeks.
- Tavaline osalemine ei sõltu Energy ostust. AI päringuteed jäävad suletuks. Uus privaatne esiletõstmise õigus ei usalda vanu owner-muudetavaid boost-välju; ainult aktiivse administraatori selge TEST-toiming. Hindasid, tasulisi perioode, kassat ega Energy debiteerimist selles töös ei lisata.
- Nähtavusvaatlused on diagnostilised: nähtavas vahelehes vähemalt 50% kaardi geomeetrilisest vaatealast ühe katkematu sekundi vältel, filtripaneeli ajal peatatud. Fikseeritud päise/alumise riba kattuvad pikslid pole eraldi lahutatud. See ei tõenda inimese tähelepanu ega ole maksete alus.
- V1 kasutajaliides on suletud; V2 vajalikud jagatud API-d ja Auth/konto/identiteedid säilivad. 09.12 otsuse järgi vana testisisu säilitamine pole nõue, kuid see otsingumuudatus sisu ei kustuta. Minu ala kustutamise valib ja kinnitab kasutaja. Konto sulgemine/taastamine jääb eraldi tööks; Auth/konto-oleku tehing tuleb lõpetada enne sisu/profiili lukkude võtmist.
- Tehinguliigi teadmata väärtus jääb teadmata kuni omaniku valikuni. Valuuta-, hinna-, rendiühiku-, kinnisvara seisukorra ja hobuste reeglid säilivad; ajaloolisi avaldamiskviitungeid ega sõnumikaarte ei kirjutata ümber.
- Pakkumiskaart lisatakse teadliku kontaktiavamise järel järgmisele sõnumile, kasutaja võib ootel kaardi eemaldada. Päis näitab viimati tegelikult jagatud pakkumist. Sama pakkumise uus teadlik avamine võib selle uuesti lisada; automaatset kaarti igale sõnumile ei lisata.
- Fotobaitide väline salvestus ja andmebaas pole üks tehing. Koristus nõuab täpset sihti, kehtivat õigust ja värsket puudumise tõendit. Avalike piltide senine 300 s CDN piir ning vaataja blokeeringut arvestav otsing säilivad; teatepildid on private/no-store. Alles oleva pildihooldusjärjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.
- Telefoni madal ühine päis, peitumine/taastumine kerimissuunaga, keelevalik menüüs, uudisteridade mittekahanevad kaardid ja kuni nelja rea teate eelvaade säilivad. Sisuliigid on nimetatud: kuulutused kollane, teenused türkiissinine, töö sinine, teated roosa.
- Põhidomeen on selqiro.com; DNS-i siin ei muudeta. E-posti saatmine, kinnitamine ja parooli taastamine peavad olema kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil. Varasemad vastuvõtud säilivad oma tõendifailide ulatuses.

## Keskkond

- Arenduskeskkonna, Maci paigalduse ja Productioni kasutajaliidese tõendid on eraldi. Varasem lõpetatud raport kinnitab c426919; see ei ole kasutaja Maci hilisema hetkeoleku uus lugemine. Uue kandidaadi paigaldus on ootel.
- Olemasolev Supabase projekt ja senine CLI pin 2.117.0 säilivad. Andmebaasitestid käivad isoleeritud PostgreSQLis sünteetiliste kasutajate ja pakkumistega. Toorraporte, kasutaja kuvatõmmiseid, kontoteid, sisu-ID-sid ega autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
