<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 18.12.2026 Europe/Tallinn — esiletõstetud rida f60de21 vastu võetud; lihtsa Minu ala TEST-juhtimise lisandus

## Praegune checkpoint

Esiletõstetud rea parandatud versioon f60de21 on paigaldatud: kasutaja Maci raport kinnitab lõpetatud kontrollid, ühe andmebaasikirjutuse, sõltumatu tagasilugemise ja kontrollitud main-pushi; sama versioon on kasutaja Verceli pildil Ready / Production. Omaniku Esiletõsta-nuppu selles versioonis polnud. Kasutaja kinnitas nüüd lihtsa Minu ala juhtimise: pakkumine, teadlik tasuta testiperioodi valik, kinnitus, nähtav lõpuaeg ja kinnitatud lõpetamine. Uus lisandus valmib eraldi tööharul; selle hosted-paigaldust ega päris TEST-aktiveerimist ei ole veel kinnitatud.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** f60de21fc14d504c861c144edb7857a81dbe6174, puu 91c0d7300600d19e3d1080ee22629e5e4e9e183d. Lõpetatud Maci raport, sama commit’i Verceli Ready / Production pilt ja värske remote main’i lugemine on minimeeritud failis docs/continuity/featured-discovery-accepted-20261218.json.
- **Käimasolev tööharu:** work/esiletostmine-minu-alas-20261218. Uus kandidaat on ühe vanemaga laps otse f60de21 peale. Ulatus: Minu ala haldusnupp, kinnituse aken, serveri autentitud kitsas liides, additive SQL, sihitud kontrollid ja minimeeritud tööjärg.
- **Paigalduspakk:** selqiro-esiletostmine-minu-alas-20261218.zip; koostaja scripts/releases/featured_management/package.py. Uus eraldi päevik ja täpne manifest, senise kontrollitud paigaldaja baas. Vana jätkamispakki ega selle päevikut uue töö jaoks ei muudeta.
- **Tõendi piir:** Testitud kohalik kontroller/brauser/API/SQL ja pakk ei tõesta päris konto administraatoriõigust, Maci paigaldust, uut Productionit ega päris TEST-granti. Uue build’i/brauseri koond seotakse väliselt lähtekoodiräsidega. Täpsem ulatus: docs/featured-management.md.
- **GitHubi luba:** Kasutaja Luban salvestada luba lähtekoodi, testide ja minimeeritud tööjärje eraldi tööharule salvestamiseks kehtib. PR-i see töö ei loo. Main/Production muutuvad kontrollitud Maci paigaldusega, hosted-andmebaasi siin ei kirjutata.

## Tegelik kohalik katse

- Varem paigaldatud f60de21 Maci raport: 84/84 testi, üleandmiskontroll ja värske Next.js 16.4.6 build läbisid samade sisenditega; andmebaasi üks kirjutus ja sõltumatu tagasilugemine kinnitatud.
- Uue töö kontrollide lähtekood: tests/featured-management, tests/featured-management-ui, tests/featured-management-browser ja tests/featured-management-release. Brauser kasutab tegelikku uut UI-d/kontrollerit/klienti ja kandidaadi tootmis-CSSi; konto, pakkumiste ümbrised ja HTTP vastused on sünteetilised.
- SQL-kontrollid kasutavad isoleeritud PostgreSQLi sünteetiliste kasutajate ja pakkumistega. Kaitstud paigalduse kontroll säilitab varem paigaldatud funktsioonid ning olemasolevad õiguste ja mõõtmise read.
- Uue kandidaadi tests/build/browser tulemused ja täpsed lähtekoodiräsid jäävad eraldi lõppkoondisse. Dokumentatsiooni muutuse järel on vaja uut build’i, sest Tailwind skannib ka hoidla teksti. Toorraporte, kasutaja kohalikke kontoteid ega autentimisteavet GitHubi ei lisata.

## Production / kasutajaliides

- Viimane vastu võetud Production ja eraldi loetud remote main on f60de21. Maci jooks lõppes 18.12.2026 kell 19.33.37 Eesti aja järgi: stage complete, last_stop null, database_apply_count=1, database_verified=true, push_verified=true.
- Raporti SQL-eelkontroll, kirjutus ja sõltumatu tagasilugemine vastavad allkirjastatud paki faasiräsidele ning eraldi nonce’idele. Paigaldatud esiletõstmise kataloogi räsi on 3bfb6d5329d898a6fa2b031f553d11dac5ef3efb24745d7b6a5ac482ada322b4.
- Kasutaja Verceli pildil on f60de21 Ready / Production. Raporti Verceli ja brauseri väljad ise on NOT_CHECKED; pilditõend on eraldi. Varasem kompaktse otsingu arvuti/telefoni vastuvõtt säilib compact-discovery-accepted-20261218.json ulatuses.
- Päris pakkumise TEST-esiletõstmist pole veel aktiveeritud ega tegevuskatsena kinnitatud. Uus Minu ala juhtimine vajab oma Maci raportit, sama uue commit’i Verceli kinnitust ning kasutaja testi. Päris konto administraatori liikmelisust ei ole siin kontrollitud.

## Üks järgmine töö

Paigalda täpse uue kandidaadiga seotud selqiro-esiletostmine-minu-alas-20261218.zip kasutaja Macis README käsuga uuenda.py --publish. Kontrolli raportit ja sama commit’i Verceli Ready / Production seisu. Seejärel ava Minu ala, vali oma avaldatud pakkumise Esiletõsta, teadlikult 1/3/7-päevane tasuta TEST-periood ja kinnita nähtav lõpuaeg. Kontrolli esiletõstetud rida, lõpuaega ning kinnitatud lõpetamist arvutis ja telefonis. Kui konto pole aktiivne administraator, kasuta serveri selget saadavuse teadet; õigusi ei anta vaikimisi.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/featured-discovery-accepted-20261218.json — f60de21 tegelik Maci/main/Verceli vastuvõtt.
- docs/continuity/HOSTED_PORTAL.md — paigaldatud alus ja uue halduslisanduse eraldi seis.
- docs/featured-management.md — kinnitatud lihtne voog, serveri õigus, katkestused ja tasulise avamise piir.
- scripts/releases/featured_management/README.txt — uue paigalduspaki kasutus, mitte vana jätkamiskäsk.
- supabase/releases/featured-management-v1/README.md — täpne additive SQL-leping ja kohaliku native-testi piir.
- docs/featured-discovery.md — varem paigaldatud kerimisloogika, filtrid, tagasitulek ja nähtavusvaatlused.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: Uudised, kompaktne otsing ja esiletõstetud rea alus on vastu võetud → lihtne Minu ala tasuta TEST-juhtimine → päris kontroll → tasulise avamise eraldi tervik → reklaamid → avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne režiim jäävad eraldi töödeks.
- Tavaline osalemine ei sõltu Energy ostust. AI päringuteed jäävad suletuks. Uus privaatne esiletõstmise õigus ei usalda vanu owner-muudetavaid boost-välju; ainult aktiivse administraatori selge TEST-toiming. Hindasid, tasulisi perioode, kassat ega Energy debiteerimist selles töös ei lisata.
- Nähtavusvaatlused on diagnostilised: nähtavas vahelehes vähemalt 50% kaardi geomeetrilisest vaatealast ühe katkematu sekundi vältel, filtripaneeli ajal peatatud. Fikseeritud päise/alumise riba kattuvad pikslid pole eraldi lahutatud. See ei tõenda inimese tähelepanu ega ole maksete alus.
- V1 kasutajaliides on suletud; V2 vajalikud jagatud API-d ja Auth/konto/identiteedid säilivad. 09.12 otsuse järgi vana testisisu säilitamine pole nõue, kuid see otsingumuudatus sisu ei kustuta. Minu ala kustutamise valib ja kinnitab kasutaja. Konto sulgemine/taastamine jääb eraldi tööks; Auth/konto-oleku tehing tuleb lõpetada enne sisu/profiili lukkude võtmist.
- Tehinguliigi teadmata väärtus jääb teadmata kuni omaniku valikuni. Valuuta-, hinna-, rendiühiku-, kinnisvara seisukorra ja hobuste reeglid säilivad; ajaloolisi avaldamiskviitungeid ega sõnumikaarte ei kirjutata ümber.
- Pakkumiskaart lisatakse teadliku kontaktiavamise järel järgmisele sõnumile, kasutaja võib ootel kaardi eemaldada. Päis näitab viimati tegelikult jagatud pakkumist. Sama pakkumise uus teadlik avamine võib selle uuesti lisada; automaatset kaarti igale sõnumile ei lisata.
- Fotobaitide väline salvestus ja andmebaas pole üks tehing. Koristus nõuab täpset sihti, kehtivat õigust ja värsket puudumise tõendit. Avalike piltide senine 300 s CDN piir ning vaataja blokeeringut arvestav otsing säilivad; teatepildid on private/no-store. Alles oleva pildihooldusjärjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.
- Telefoni madal ühine päis, peitumine/taastumine kerimissuunaga, keelevalik menüüs, uudisteridade mittekahanevad kaardid ja kuni nelja rea teate eelvaade säilivad. Sisuliigid on nimetatud: kuulutused kollane, teenused türkiissinine, töö sinine, teated roosa.
- Põhidomeen on selqiro.com; DNS-i siin ei muudeta. E-posti saatmine, kinnitamine ja parooli taastamine peavad olema kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil. Varasemad vastuvõtud säilivad oma tõendifailide ulatuses.
- Esimene omaniku Esiletõsta-voog on olemasoleva aktiivse administraatori tasuta TEST oma aktiivse profiili pakkumisele. 1/3/7 päeva valitakse teadlikult; need pole tasulise teenuse hinnad ega lubatud müügiperioodid. Paigaldaja ei aktiveeri pakkumisi ega lisa administraatoreid.

## Keskkond

- Arenduskeskkonna, Maci paigalduse ja Productioni UI tõendid on eraldi. 18.12 jätkamise lõpetatud raport ja Verceli pilt kinnitavad f60de21 paigalduse. Minu ala uus halduslisandus ei ole selle vana paigaldustõendi osa.
- Olemasolev Supabase projekt ja senine CLI pin 2.117.0 säilivad. Andmebaasitestid käivad isoleeritud PostgreSQLis sünteetiliste kasutajate ja pakkumistega. Toorraporte, kasutaja kuvatõmmiseid, kontoteid, sisu-ID-sid ega autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
