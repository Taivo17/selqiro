<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 18.12.2026 Europe/Tallinn — kompaktne otsing paigaldatud; arvuti- ja telefonivaade piltidega kinnitatud

## Praegune checkpoint

Kuulutuste, Teenuste ja Töö kompaktne otsing c426919 on paigaldatud. Lõpetatud Maci raport, värskelt loetud GitHubi main ja kasutaja sama commit'i Ready / Production kuvatõmmis kattuvad. Arvuti- ja telefonipildid kinnitavad kompaktseid otsinguridu, varem nähtavaid tulemusi ning avatud filtripaneele. Staatilised pildid ei kinnita kõiki filtrite muutmise ja tühjendamise tegevusi. Järgmine tootearendus on kokkulepitud esiletõstetud pakkumiste rida.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** c426919748203893aabf7317069625748aba5f9f, puu 979801fe8655267fe05e92735413d1713b7f39b3, ainus vanem 46d5142395e1a57f60e72d4c713120ff0c5bd747. GitHubi main loeti eraldi üle; rakenduse PR #27 on ühendatud sama commit'iga.
- **Käimasolev tööharu:** work/otsingu-ruum-vastuvott-20261218 salvestab ainult minimeeritud vastuvõtu ja praeguse tööjärje. Rakenduse korduspaigaldust ei nõua. Tõend: docs/continuity/compact-discovery-accepted-20261218.json.
- **Paigalduspakk:** selqiro-otsingu-ruum-20261218.zip on kasutaja Macis lõpetatud. Manifesti SHA-256 7eddab0f2bca277af27d23a8c260b9e80c904ea9964b637cb1110a0cece3cd3b seob kandidaadi, puu ja 47 testi. Sõltuvuste uuesti paigaldamist ei tehtud; SQL-i ega tasulise kampaania aktiveerimist selles sammus pole.
- **Vastuvõtu päritolu:** 18.12 kasutaja paigaldusraport ja arvuti/telefoni kuvatõmmised ning eraldi GitHubi lugemine. Varasem Uudiste logode/töö vastuvõtt säilib failis news-jobs-logos-accepted-20261217.json.
- **GitHubi luba:** Kasutaja antud lähtekoodi, testide ja minimeeritud tööjärje eraldi tööharule salvestamise luba kehtib. Main/Production muutub kontrollitud Maci paigaldusega; käesolev vastuvõtt on eraldi dokumentatsiooniharu.

## Tegelik kohalik katse

- 47/47 sihitud rakendustesti läbisid; ebaõnnestunud ja vahele jäetud teste pole. Ulatus: asukoha/otsingufiltrite leping, asukoha ja tulemuste hook’id, tööotsingu liigid ning otse otsingusse sisenemine. Kõigi 11 muudetud TS/TSX faili ESLint läbis.
- Värske Next.js 16.4.6 build lõpetas koodiga 0; kompileerimine, tüübikontroll ja nõutud teed läbisid. Build ID: vAsY_iTUX3oChGlnmFDVy. See on arenduskeskkonna kontroll, mitte uus Maci paigaldus.
- Brauserikontroll läbis 20/20 juhtu laiustel 1280/390/320 px tegelike komponentide ja tootmis-CSS-iga. Avalikud andmetranspordid ning Nexti navigeerimise, autentimise ja keele piir olid kontrollitud sünteetilised asendused. Lehevigu ega kontrolli ajal allikate muutumist ei olnud. Esimeste kaartide ülaserv oli töölaual 368 px, telefoni kuulutuste/teenuste vaates 418 px ning töö vaates 470 px. See ei ole päris telefoni ega Productioni katse.
- Kandidaadi kontrollide koond on proofs/compact-discovery-20261218/verification.json. Uue Maci paigalduse 47 testi, üleandmiskontroll ja build on eraldi tõendatud failis docs/continuity/compact-discovery-accepted-20261218.json. Toorraportid ja kuvatõmmised jäävad privaatseks. Varasemad 104 testi kuuluvad 46d5142 jooksule, mitte sellele versioonile.

## Production / kasutajaliides

- Viimane vastu võetud paigaldus on c426919. Maci raport lõppes 18.12.2026 kell 15.31.55 Eesti aja järgi: stage complete, last_stop null, 47/47 testi, üleandmiskontroll ja Next.js 16.4.6 build läbisid; main-push kontrolliti eraldi tagasilugemisega.
- Värske GitHubi lugemine kinnitas main=c426919, täpset puud ja üht vanemat; PR #27 on ühendatud. Kasutaja Verceli pildil on sama c426919 Ready / Production. Raporti enda Verceli ja brauseri kontrollid on NOT_CHECKED, seega need eraldi pilditõendid ei tulene paigaldajast.
- Arvuti kuvatõmmised kinnitavad Kuulutuste, Teenuste ja Töö kompaktseid otsinguridu, riigi/piirkonna kokkuvõtteid ja kõigi kolme avatud filtripaneeli. Telefonipildid kinnitavad kolme otsingulehte, Kuulutuste ja Töö avatud paneele ning Töö paneeli keritud olekut koos nähtava päise ja alumiste nuppudega. Lisa otsetee säilib telefoni allservas.
- Paigalduse ja nähtava kujunduse vastuvõtt ei väida kõigi päris telefoni filtri-, asukoha- või tühjendamistoimingute uut läbimist. Kohalike automatiseeritud brauserikatsete 20/20 tulemus säilib oma tõendiulatuses. Esiletõstmise ostu ega reklaamikampaaniat pole selle tööga aktiveeritud.

## Üks järgmine töö

Jätka esiletõstetud pakkumiste reaga Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Rakenda sama riigi, päringu ja kategooria sobivus ning selge Esiletõstetud märgistus. Enne tasulist avamist on vaja toimivat ostu/makse kinnituse/aktiveerimise teed; arvulised hinnad ja kestused pole kinnitatud. Seejärel reklaamid ja avamiseelne lõpetamine. Lõpetatud c426919 paigaldust ega varasemaid Uudiste paigaldusi ei korrata.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — paigaldatud kompaktse otsingu seis ja järgmine tootearendus.
- docs/continuity/compact-discovery-accepted-20261218.json — minimeeritud Maci, GitHubi ja kuvatõmmiste tõendid ning nende piirid.
- proofs/compact-discovery-20261218/verification.json — kandidaadi varasemad 47 testi, ESLint, build ja 20 brauserijuhtu.
- docs/continuity/news-jobs-logos-accepted-20261217.json — varasem vastu võetud Uudiste versioon 46d5142.
- docs/continuity/PRODUCT_WORK_QUEUE.md — varasem pikem tööjärg ja ajalugu. Selle 15.12 etapi staatust asendab käesolev 18.12 seis: Uudised ja kompaktne otsing on paigaldatud; järgmine on esiletõstmine.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstmise kavand: töölaual kuni neli loetavat kaarti, telefonis üks kaart ja järgmise serv külgkerimisega. Rida ei vahetu vaatamise ajal automaatselt. Hinnad ja kestused pole numbriliselt kinnitatud; ostu, makse kinnituse ja kasutusõiguse teostus on eraldi vajalik enne tasulist avamist.
- Järjekord on Uudised (vastu võetud) → esiletõstmise alusena kompaktne otsing (paigaldus ja nähtav kujundus kinnitatud) → esiletõstmine → reklaamid → avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne režiim jäävad eraldi töödeks. See 18.12 seis täpsustab PRODUCT_WORK_QUEUE.md vanemat 15.12 staatust; ajaloolist faili ei kirjutata ümber.
- Tavaline osalemine ei sõltu Energy ostust. AI päringuteed jäävad suletuks. Kompaktne otsing ei muuda SQL-i, Storage’it, makseid ega avaldamis-/vestlusõigusi. Tavakonto eraisiku/ettevõtte valik, omaniku serverikontroll ja senised testierandid säilivad; uut liikme-, rolli- ega omandiüleandmise süsteemi ei lisata.
- V1 kasutajaliides on suletud; V2 vajalikud jagatud API-d ja Auth/konto/identiteedid säilivad. 09.12 otsuse järgi vana testisisu säilitamine pole nõue, kuid see otsingumuudatus sisu ei kustuta. Minu ala kustutamise valib ja kinnitab kasutaja. Konto sulgemine/taastamine jääb eraldi tööks; Auth/konto-oleku tehing tuleb lõpetada enne sisu/profiili lukkude võtmist.
- Tehinguliigi teadmata väärtus jääb teadmata kuni omaniku valikuni. Valuuta-, hinna-, rendiühiku-, kinnisvara seisukorra ja hobuste reeglid säilivad; ajaloolisi avaldamiskviitungeid ega sõnumikaarte ei kirjutata ümber.
- Pakkumiskaart lisatakse teadliku kontaktiavamise järel järgmisele sõnumile, kasutaja võib ootel kaardi eemaldada. Päis näitab viimati tegelikult jagatud pakkumist. Sama pakkumise uus teadlik avamine võib selle uuesti lisada; automaatset kaarti igale sõnumile ei lisata.
- Fotobaitide väline salvestus ja andmebaas pole üks tehing. Koristus nõuab täpset sihti, kehtivat õigust ja värsket puudumise tõendit. Avalike piltide senine 300 s CDN piir ning vaataja blokeeringut arvestav otsing säilivad; teatepildid on private/no-store. Alles oleva pildihooldusjärjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.
- Telefoni madal ühine päis, peitumine/taastumine kerimissuunaga, keelevalik menüüs, uudisteridade mittekahanevad kaardid ja kuni nelja rea teate eelvaade säilivad. Sisuliigid on nimetatud: kuulutused kollane, teenused türkiissinine, töö sinine, teated roosa.
- Põhidomeen on selqiro.com; DNS-i siin ei muudeta. E-posti saatmine, kinnitamine ja parooli taastamine peavad olema kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil. Varasemad vastuvõtud säilivad oma tõendifailide ulatuses.

## Keskkond

- Arenduskeskkonna, Maci paigalduse ja Productioni kasutajaliidese tõendid on eraldi. 18.12 lõpetatud raport kinnitab c426919 paigaldust ja tühja tööpuud raporti lõpus; see ei ole kasutaja Maci hilisema hetkeoleku uus lugemine. Sama versiooni uuesti paigaldada pole vaja.
- Olemasolev Supabase projekt ja senine CLI pin säilivad. Toorraporte, kasutaja kuvatõmmiseid, kontoteid, sisu-ID-sid ega autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
