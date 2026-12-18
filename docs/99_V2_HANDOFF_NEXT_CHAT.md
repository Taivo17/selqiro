<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 18.12.2026 Europe/Tallinn — standardse HMAC-variandi leping parandatud; kontrollitud jätkamispakk täpse paranduskandidaadi jaoks

## Praegune checkpoint

Esiletõstetud rea kandidaat 51cb64f jõudis kasutaja Maci: 84 testi, üleandmiskontroll ja Next.js 16.4.6 build läbisid. Ainult lugemisega andmebaasieelkontroll peatus DATABASE_BASELINE_NOT_RECOGNIZED; kirjutuskatseid ja main-pushi ei olnud. Põhjus on täpselt taastatud: pgcrypto 1.3 standardne hmac(text,text,text) puudus lubatud sõltuvustest. Parandus lisab selle täpse definitsiooni ja omaniku kontrolli ning säilitab tundmatute erinevuste keelu. Viimane vastu võetud Production ja eraldi loetud remote main on endiselt c426919.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** c426919748203893aabf7317069625748aba5f9f, puu 979801fe8655267fe05e92735413d1713b7f39b3. PR #27 ja kasutaja Maci/Verceli/arvuti/telefoni vastuvõtt on minimeeritud failis docs/continuity/compact-discovery-accepted-20261218.json.
- **Käimasolev tööharu:** work/esiletostetud-lahteolukord-20261218. Paranduskandidaat peab olema ühe vanemaga laps otse 51cb64f peal. Lubatud täpne muutuste loend sisaldab paigaldaja/andmebaasilepingu parandust, regressiooniteste ja minimeeritud tööjärge; rakenduse põhifailid ning sõltuvuste lukufail ei muutu.
- **Paigalduspakk:** selqiro-esiletostetud-jatk-20261218.zip; koostaja scripts/releases/featured_discovery_recovery/package.py. Uus eraldi päevik seotakse algse muutumatu peatunud raportiga. Parandatud kandidaadil tehakse senised kontrollid ja üks uus build, seejärel range andmebaasieelkontroll, kõige rohkem üks kirjutus ja sõltumatu tagasilugemine enne täpse commit’i pushi.
- **Tõendi piir:** Algne proofs/featured-discovery-20261218/verification.json säilitab varasema kandidaadi kohalike kontrollide ajaloo. proofs/featured-discovery-recovery-20261218/stopped-installation.json kirjeldab minimeeritult Maci õnnestunud kontrolle ja peatunud lugemispäringut. Algne native-paigalduse test kohandas kogu fikstuuri räsi ning jättis tavapärase HMAC-ülekoormuse väljajäämise märkamata; paranduse kontroll võrdleb krüptosõltuvusi enne kohandamist.
- **GitHubi luba:** Kasutaja antud lähtekoodi, testide ja minimeeritud tööjärje eraldi tööharule salvestamise luba kehtib. Main ja Production muutuvad kontrollitud Maci paigaldusega; otse Productionisse ega hosted-andmebaasi siin ei kirjutata.
- **Peatunud kandidaat:** 51cb64fbb0b7c6b24e6764f5921bfba95e59bc0c, puu eaa370c8e609eecbe6a909f827f37f4cfe49c0e9. Maci raporti kohalik main on sellel kandidaadil; remote main on endiselt c426919. Algne paigalduspakk ja päevik säilitatakse.

## Tegelik kohalik katse

- 84/84 sihitud Node testi läbisid seitsmes failis; ebaõnnestunud ega vahele jäetud teste ei olnud. Ulatus: parserid, riik/koht/filtrid, testitud esiletõstmise kliendid, badge’i lõppajad, identiteedi vahetus, täpse ebaõnnestunud päringu korduskatse ja tagasitulek. ESLint 45 faili: 0 viga ja 0 hoiatust.
- Next.js 16.4.6 build bRHJv2lHeIo4ahC6KiOi1 lõppes koodiga 0; kompileerimine, tüübikontroll ja vajalikud teed läbisid. Kasutati sünteetilisi build’i seadistusi, mitte päris kontot.
- Samal build’il läbisid 36/36 esiletõstmise ja 20/20 kompaktse otsingu Chromiumi juhtu. Tegelikud komponendid ja tootmis-CSS, sünteetilised andmetranspordid ning Nexti navigeerimise, konto ja keele piir. Testid hõlmavad päris puutežesti, klaviatuuri, filtreid, aegumist ja tagasitulekut. Lehevigu ega allikate muutumist ei olnud. Isoleeritud PostgreSQLi lugejate, TEST-toimingute ja kaitstud paigalduse täpne ulatus on kontrollkoondis.
- Paigaldaja 11 offline-testi läbisid: täpne kandidaat/puu/räsid, muutunud sisendi keeld, sama testi/teede ulatus, ebaselge SQL-vastuse järel ainult lugemisega jätkamine, üks build ja üks kirjutus ning lõpetatud jooksu korduse ohutus.
- Toorlogid ja kontrollpildid jäävad eraldi; GitHubi koond ei sisalda päris sisu-ID-sid, autentimisandmeid ega kasutaja kohalikke kontoteid. Kohalikud katseandmed ei aktiveeri päris esiletõstmisi.
- Jätkamise kontrollid on eraldi algse kandidaadi tõenditest. Tailwind v4 loeb automaatselt ka hoidla muud teksti, mistõttu ainult SQLi/dokumentatsiooni muutus ei tõesta build’i sisendite samasust. Parandatud täpne kandidaat läbib senised 84 testi, uue üleandmiskontrolli ja ühe uue build’i; algset lõpetatud build’i ei nimetata ümber uue kandidaadi tõendiks.
- Parandatud andmebaasilepingu native-test läbis 9/9 testi (8 stsenaariumi ja koondtest), 0 viga. Uue jätkaja 16/16 offline-testi läbisid; sõltumatu ülevaatus ei leidnud blokeerivaid vigu. Kontrollid hõlmavad algse päeviku muutumatust, täpset lähtekoodi, uusi kontrolle, katkestusi ja ühe kirjutuse järel ainult lugemisega jätkamist. Täpne ulatus: proofs/featured-discovery-recovery-20261218/verification.json; päris Maci/hosted-paigalduse kinnitus on veel eraldi.

## Production / kasutajaliides

- Viimane vastu võetud paigaldus on c426919. Maci raport lõppes 18.12.2026 kell 15.31.55 Eesti aja järgi: stage complete, last_stop null, 47/47 testi, üleandmiskontroll ja Next.js 16.4.6 build läbisid; main-push kontrolliti eraldi tagasilugemisega.
- Värske GitHubi lugemine kinnitas main=c426919, täpset puud ja üht vanemat; PR #27 on ühendatud. Kasutaja Verceli pildil on sama c426919 Ready / Production. Raporti enda Verceli ja brauseri kontrollid on NOT_CHECKED, seega need eraldi pilditõendid ei tulene paigaldajast.
- Arvuti kuvatõmmised kinnitavad Kuulutuste, Teenuste ja Töö kompaktseid otsinguridu, riigi/piirkonna kokkuvõtteid ja kõigi kolme avatud filtripaneeli. Telefonipildid kinnitavad kolme otsingulehte, Kuulutuste ja Töö avatud paneele ning Töö paneeli keritud olekut koos nähtava päise ja alumiste nuppudega. Lisa otsetee säilib telefoni allservas.
- Paigalduse ja nähtava kujunduse vastuvõtt ei väida kõigi päris telefoni filtri-, asukoha- või tühjendamistoimingute uut läbimist. Kohalike automatiseeritud brauserikatsete 20/20 tulemus säilib oma tõendiulatuses. Esiletõstmise ostu ega reklaamikampaaniat pole selle tööga aktiveeritud.
- Esiletõstmise algne kandidaat 51cb64f on Macis kontrollitud, kuid pole main’i saadetud ega andmebaasi rakendatud: raportis üks kinnitatud READ ONLY eelkontroll, database_apply_count=0, push_attempted=false. Raporti räsierinevuse ainus taastatud põhjus on standardse tekst-HMAC-variandi puudumine sõltuvuslepingus. Paranduse Maci raport, sama paranduskandidaadi Verceli Ready / Production ning päris tegevuskatse on veel vajalikud.

## Üks järgmine töö

Käivita kasutaja Macis täpse paranduskandidaadiga seotud selqiro-esiletostetud-jatk-20261218.zip paki jatka.py --publish README järgi; jäta algne pakett ja päevik alles. Muutmata vana paigaldajat ei korrata. Kontrolli uut raportit ja sama commit’i Verceli Ready / Production seisu. Seejärel vali kasutajaga päris TEST-esiletõstmise avaldatud pakkumine, profiil, riik ja täpne algus/lõpp ning kontrolli rida, filtreid ja tagasitulekut arvutis ja telefonis. Paigaldus ise ei aktiveeri TEST-granti ega tasulist esiletõstmist.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- proofs/featured-discovery-recovery-20261218/stopped-installation.json — täpselt seotud algne peatumine, selle põhjus ja jätkamise tõendipiir.
- proofs/featured-discovery-recovery-20261218/verification.json — parandatud leping, 16 jätkamiskatset, sõltumatu ülevaatus ja uue kandidaadi eraldi ehituse nõue.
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

- Arenduskeskkonna, Maci paigalduse ja Productioni kasutajaliidese tõendid on eraldi. Varasem lõpetatud raport kinnitab c426919. 18.12 esiletõstmise raport kinnitab kandidaadi 51cb64f kohalikud testid/build’i ja katkestatud ainult lugemisega andmebaasieelkontrolli; see ei kinnita esiletõstmise Productionisse jõudmist.
- Olemasolev Supabase projekt ja senine CLI pin 2.117.0 säilivad. Andmebaasitestid käivad isoleeritud PostgreSQLis sünteetiliste kasutajate ja pakkumistega. Toorraporte, kasutaja kuvatõmmiseid, kontoteid, sisu-ID-sid ega autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
