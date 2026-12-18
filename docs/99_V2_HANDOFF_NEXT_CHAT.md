<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 18.12.2026 Europe/Tallinn — Uudiste logod/töö vastu võetud; kompaktne otsing kontrollitud, paigaldus ootel

## Praegune checkpoint

Uudiste versioon 46d5142 on vastu võetud: Maci lõpetatud raport, main/Production ning kasutaja kinnitus „logod on olemas ja töö on olemas” kattuvad oma tõendiulatuses. Kuulutuste, Teenuste ja Töö kompaktne otsing on kontrollitud kui kasutaja kinnitatud esiletõstmise paigutuse alus. Märksõna ja valitud asukoha kokkuvõte jäävad nähtavale, täpsemad valikud avanevad Filtrid-paneelis. Uut kandidaati pole veel Macis ega Productionis paigaldatud.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** 46d5142395e1a57f60e72d4c713120ff0c5bd747, puu f5c12ba92234ef7485cb3c6ba6ef42bfe7256de3. Vastuvõtt: docs/continuity/news-jobs-logos-accepted-20261217.json. Rakenduse PR #25 on ühendatud.
- **Käimasolev tööharu:** work/otsingu-ruum-20261218. Kompaktse otsingu kandidaat on 46d5142 ainus laps; väljastatava paigalduspaki manifest seob täpse commit’i ja puu. Kontrollide koond: proofs/compact-discovery-20261218/verification.json.
- **Paigalduspakk:** scripts/releases/compact_discovery/package.py koostab selqiro-otsingu-ruum-20261218.zip. Kasutab muutmata vastu võetud pakendajat ja 15 käitusfaili. SQL-i, sõltuvuste muutust, Energy kasutust ega tasulise kampaania aktiveerimist pole.
- **Vastuvõtu päritolu:** 17.12 minimeeritud logode/töö vastuvõtt loeti commit’ist 1e1273b31b0bdeafc0ea64061b2833b7ba71fa4a (docs-only PR #26). See on tõendiparandus, mitte selle kompaktse otsingu kandidaadi paigaldus.
- **GitHubi luba:** Kasutaja antud lähtekoodi, testide ja minimeeritud tööjärje eraldi tööharule salvestamise luba kehtib. Main/Production muutub alles täpse paigalduspaki kontrollitud Maci käivituse järel.

## Tegelik kohalik katse

- 47/47 sihitud rakendustesti läbisid; ebaõnnestunud ja vahele jäetud teste pole. Ulatus: asukoha/otsingufiltrite leping, asukoha ja tulemuste hook’id, tööotsingu liigid ning otse otsingusse sisenemine. Kõigi 11 muudetud TS/TSX faili ESLint läbis.
- Värske Next.js 16.4.6 build lõpetas koodiga 0; kompileerimine, tüübikontroll ja nõutud teed läbisid. Build ID: vAsY_iTUX3oChGlnmFDVy. See on arenduskeskkonna kontroll, mitte uus Maci paigaldus.
- Brauserikontroll läbis 20/20 juhtu laiustel 1280/390/320 px tegelike komponentide ja tootmis-CSS-iga. Avalikud andmetranspordid ning Nexti navigeerimise, autentimise ja keele piir olid kontrollitud sünteetilised asendused. Lehevigu ega kontrolli ajal allikate muutumist ei olnud. Esimeste kaartide ülaserv oli töölaual 368 px, telefoni kuulutuste/teenuste vaates 418 px ning töö vaates 470 px. See ei ole päris telefoni ega Productioni katse.
- Minimeeritud koond on proofs/compact-discovery-20261218/verification.json. Toorraportid ja kuvatõmmised jäävad privaatseks. Õhukese paigalduspaki Python 3.9 süntaks ja scope’i sidumine läbisid; väljastamisel seob manifest täpse kandidaadi. Varasemad 104 testi kuuluvad 46d5142 Maci jooksule, mitte sellele kandidaadile.

## Production / kasutajaliides

- Viimane vastu võetud versioon on 46d5142. 16.12 lõppenud Maci raport kinnitab 104 testi, tööüleandmise kontrolli, build’i, ühe SQL-paigalduse ja eraldi readback’i ning täpse commit’i main-pushi. 17.12 kasutaja Production-kuvatõmmis ja „logod on olemas ja töö on olemas” kinnitavad nähtavat tulemust.
- Uudistes on kuulutused, teenused, tööpakkumised ja teated ning praegused avaldajalogod. Varasemad värvide ja telefoni külgkerimise vastuvõtud säilivad; see vastuvõtt ei lisa uut telefoni tegevuskatset.
- Kompaktse otsingu uus Maci raport, sama kandidaadi Ready / Production ning kasutaja arvuti/telefoni kontroll on ootel. Esiletõstmise ostu ega reklaamikampaaniat pole selle tööga aktiveeritud.

## Üks järgmine töö

Pärast kontrollitud ZIP-i väljastamist käivita ainult uus selqiro-otsingu-ruum-20261218/uuenda.py --publish HOSTED_PORTAL.md järgi. Kontrolli selle Maci raportit, sama commit’i Ready / Production ning filtrite ja asukoha kasutust arvutis ja telefonis. Uudiste varasemaid paigaldusi ei korrata. Kompaktse otsingu järel jätkub esiletõstetud pakkumiste rida koos toimiva ostu/aktiveerimise teega, siis reklaamid ning avamiseelne lõpetamine.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva kandidaadi ulatus, paigaldus ja tõendipiirid.
- scripts/releases/compact_discovery/README.txt — uue paigalduspaki kasutus.
- proofs/compact-discovery-20261218/verification.json — kandidaadi 47 testi, ESLint, build ja 20 brauserijuhtu koos tõendipiiridega.
- docs/continuity/news-jobs-logos-accepted-20261217.json — vastu võetud 46d5142, uut paigaldust ei nõua.
- docs/continuity/PRODUCT_WORK_QUEUE.md — varasem pikem tööjärg ja ajalugu. Selle 15.12 etapi staatust asendab käesolev 18.12 seis: Uudised on vastu võetud; käimas on kompaktne otsing esiletõstmise aluseks.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest eemaldatakse lisamistegevused; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstmise kavand: töölaual kuni neli loetavat kaarti, telefonis üks kaart ja järgmise serv külgkerimisega. Rida ei vahetu vaatamise ajal automaatselt. Hinnad ja kestused pole numbriliselt kinnitatud; ostu, makse kinnituse ja kasutusõiguse teostus on eraldi vajalik enne tasulist avamist.
- Järjekord on Uudised (vastu võetud) → esiletõstmise alusena kompaktne otsing → esiletõstmine → reklaamid → avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne režiim jäävad eraldi töödeks. See 18.12 seis täpsustab PRODUCT_WORK_QUEUE.md vanemat 15.12 staatust; ajaloolist faili ei kirjutata ümber.
- Tavaline osalemine ei sõltu Energy ostust. AI päringuteed jäävad suletuks. Kompaktne otsing ei muuda SQL-i, Storage’it, makseid ega avaldamis-/vestlusõigusi. Tavakonto eraisiku/ettevõtte valik, omaniku serverikontroll ja senised testierandid säilivad; uut liikme-, rolli- ega omandiüleandmise süsteemi ei lisata.
- V1 kasutajaliides on suletud; V2 vajalikud jagatud API-d ja Auth/konto/identiteedid säilivad. 09.12 otsuse järgi vana testisisu säilitamine pole nõue, kuid see otsingumuudatus sisu ei kustuta. Minu ala kustutamise valib ja kinnitab kasutaja. Konto sulgemine/taastamine jääb eraldi tööks; Auth/konto-oleku tehing tuleb lõpetada enne sisu/profiili lukkude võtmist.
- Tehinguliigi teadmata väärtus jääb teadmata kuni omaniku valikuni. Valuuta-, hinna-, rendiühiku-, kinnisvara seisukorra ja hobuste reeglid säilivad; ajaloolisi avaldamiskviitungeid ega sõnumikaarte ei kirjutata ümber.
- Pakkumiskaart lisatakse teadliku kontaktiavamise järel järgmisele sõnumile, kasutaja võib ootel kaardi eemaldada. Päis näitab viimati tegelikult jagatud pakkumist. Sama pakkumise uus teadlik avamine võib selle uuesti lisada; automaatset kaarti igale sõnumile ei lisata.
- Fotobaitide väline salvestus ja andmebaas pole üks tehing. Koristus nõuab täpset sihti, kehtivat õigust ja värsket puudumise tõendit. Avalike piltide senine 300 s CDN piir ning vaataja blokeeringut arvestav otsing säilivad; teatepildid on private/no-store. Alles oleva pildihooldusjärjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.
- Telefoni madal ühine päis, peitumine/taastumine kerimissuunaga, keelevalik menüüs, uudisteridade mittekahanevad kaardid ja kuni nelja rea teate eelvaade säilivad. Sisuliigid on nimetatud: kuulutused kollane, teenused türkiissinine, töö sinine, teated roosa.
- Põhidomeen on selqiro.com; DNS-i siin ei muudeta. E-posti saatmine, kinnitamine ja parooli taastamine peavad olema kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil. Varasemad vastuvõtud säilivad oma tõendifailide ulatuses.

## Keskkond

- Arenduskeskkonna ja Maci paigalduskontrollid on eraldi. Uus paigaldaja nõuab tegelikku puhast ~/selqiro main-tööpuud kinnitatud 46d5142 alusel ja täpset kandidaatharu; kasutaja senise raporti põhjal ei väideta Maci hetkeoleku uut lugemist.
- Olemasolev Supabase projekt ja senine CLI pin säilivad. Toorraporte, kasutaja kuvatõmmiseid, kontoteid, sisu-ID-sid ega autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
