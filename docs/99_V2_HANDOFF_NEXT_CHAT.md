<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 18.12.2026 Europe/Tallinn — Minu ala esiletõstmine 5f94056 vastu võetud; esiletõstetud kaartide kujundus

## Praegune checkpoint

Lihtne Minu ala tasuta TEST-esiletõstmine on versioonil 5f94056 paigaldatud ja kasutaja arvutipiltidel kasutatud. Lõpetatud Maci raport, sama commit’i Verceli Ready / Production pilt ning värske remote main’i lugemine on kinnitatud. Kasutaja kiitis heaks järgmise visuaalse täpsustuse: esiletõstetud reale tugevam rubriigitoon, kaartidele õrn toon ja selgem piirjoon ning pika kaardimärgi asemele ühtne kuldne nurgatärn. Uus töö ei muuda esiletõstmise õigust ega otsingu käitumist.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** 5f940563d2bb66b98994ce0d608fcb1152060c31, puu 4633ead21441a8682aa9299c8ffbf60af72f8de6. Minimeeritud vastuvõtt: docs/continuity/featured-management-accepted-20261218.json.
- **Käimasolev tööharu:** work/esiletostetud-kujundus-20261218. Visuaalne lisandus on ühe vanemaga laps otse paigaldatud 5f94056 peale; lõplik commit ja puu seotakse paigalduspaki manifestis.
- **Paigalduspakk:** selqiro-esiletostetud-kujundus-20261218.zip; koostaja scripts/releases/featured_visual/package.py. Eraldi päevikuga koodiuuendus kasutab senist kontrollitud paigaldajat. Andmebaasikirjutust ega pakkumiste aktiveerimist pole.
- **Tõendi piir:** Sihitud olemasolevad kontrollid, värske build ja brauser tegelike kaartide/tootmis-CSSiga; brauseri sisu ja ühenduse vastused on sünteetilised. Täpsed tulemused ja lähtekoodiräsid jäävad välisesse koondisse, et tõendifaili kirjutamine ei muudaks build’i sisendit.
- **GitHubi luba:** Kasutaja kinnitatud töö ja varasem lähtekoodi, testide ning minimeeritud tööjärje tööharule salvestamise luba säilivad. PR-i see töö ei loo. Main/Production muutuvad kasutaja kontrollitud Maci paigaldusega.

## Tegelik kohalik katse

- Paigaldatud 5f94056 Maci raport kinnitab 129/129 testi, üleandmiskontrolli, sama sisendiga värsket Next.js 16.4.6 build’i, üht andmebaasikirjutust, sõltumatut tagasilugemist ja kontrollitud push’i.
- Uue visuaalse muudatuse ulatus kontrollitakse olemasolevate esiletõstmise lugemis-/tagasitulekutestide ning tests/featured-discovery/browser.mjs tegelike komponentide brauserikatsena. Uusi äriloogikateste ega SQL-katseid see kujundusmuudatus ei vaja.
- Arvuti ja telefoni kontroll hõlmab kõiki kolme liiki, keritavat rida, tavalisi ja esiletõstetud kaarte, nurgatärni loetavust, töökaardi joondust ning horisontaalse leheülevoolu puudumist. Ühtne tärn säilitab lokaliseeritud ligipääsetava nimetuse.
- Kõik lõppkontrollid tehakse pärast lähtekoodi ja tööjärje lõpetamist. Uue build’i/brauseri tulemus ning paki täpsed räsid ei kinnita veel uut Maci paigaldust ega Productionit.

## Production / kasutajaliides

- Viimane vastu võetud Production ning värskelt loetud remote main on 5f94056. Maci jooks lõppes 18.12.2026 kell 20.52.24 Eesti aja järgi: stage complete, last_stop null, database_apply_count=1, database verified, push verified.
- Kasutaja Verceli pildil on 5f94056 Ready / Production. Raporti Verceli/brauseri väljad ise on NOT_CHECKED; pilditõend on eraldi. Varasemad vastuvõtud säilivad oma tõendifailides.
- Kasutaja arvutipildid kinnitavad kuulutuse ja teenuse tasuta TEST-esiletõstmise edukat vastust ning kuulutuste, teenuste ja töö esiletõstetud ridu. Minu alas on nähtav lõpuaeg ja lõpetamise nupp. Lõpetamistehingut ega telefoni haldusvoogu need pildid ei tõenda.
- Uut kaartide kujundust pole veel kasutaja Macis ega Productionis kinnitatud; see läheb uue täpse manifestiga paigaldusse.

## Üks järgmine töö

Paigalda selqiro-esiletostetud-kujundus-20261218.zip kasutaja Macis README käsuga uuenda.py --publish. Kontrolli sama uue commit’i Verceli Ready / Production seisu. Vaata arvutis ja telefonis, et esiletõstetud rida eristub, selle ja tavaloendi esiletõstetud kaartidel on õrn rubriigitoon ning väike kuldne tärn, tavalised kaardid jäävad valgeks ja töökaardi tekst ei nihku märgi tõttu.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/featured-management-accepted-20261218.json — 5f94056 tegelik Maci/main/Verceli ja kasutaja arvutipiltide vastuvõtt.
- docs/continuity/HOSTED_PORTAL.md — paigaldatud alus ja uue visuaalse lisanduse eraldi seis.
- docs/featured-visuals.md — kinnitatud toonid, nurgatärn, ligipääsetavus ja kontrollimise ulatus.
- scripts/releases/featured_visual/README.txt — uue koodiuuenduse kasutus; vana SQL-paigaldust ei korrata.
- docs/featured-management.md — olemasolev lihtne tasuta TEST-voog ja tasulise avamise piir.
- docs/featured-discovery.md — säiliv kerimine, sobivus, järjestus ja tagasitulek.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: esiletõstetud rea alus ja Minu ala tasuta TEST-juhtimine on vastu võetud → kaartide visuaalne täpsustus → tasulise avamise eraldi tervik → reklaamid → avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne režiim jäävad eraldi töödeks.
- Tavaline osalemine ei sõltu Energy ostust. AI päringuteed jäävad suletuks. Uus privaatne esiletõstmise õigus ei usalda vanu owner-muudetavaid boost-välju; ainult aktiivse administraatori selge TEST-toiming. Hindasid, tasulisi perioode, kassat ega Energy debiteerimist selles töös ei lisata.
- Nähtavusvaatlused on diagnostilised: nähtavas vahelehes vähemalt 50% kaardi geomeetrilisest vaatealast ühe katkematu sekundi vältel, filtripaneeli ajal peatatud. Fikseeritud päise/alumise riba kattuvad pikslid pole eraldi lahutatud. See ei tõenda inimese tähelepanu ega ole maksete alus.
- V1 kasutajaliides on suletud; V2 vajalikud jagatud API-d ja Auth/konto/identiteedid säilivad. 09.12 otsuse järgi vana testisisu säilitamine pole nõue, kuid see otsingumuudatus sisu ei kustuta. Minu ala kustutamise valib ja kinnitab kasutaja. Konto sulgemine/taastamine jääb eraldi tööks; Auth/konto-oleku tehing tuleb lõpetada enne sisu/profiili lukkude võtmist.
- Tehinguliigi teadmata väärtus jääb teadmata kuni omaniku valikuni. Valuuta-, hinna-, rendiühiku-, kinnisvara seisukorra ja hobuste reeglid säilivad; ajaloolisi avaldamiskviitungeid ega sõnumikaarte ei kirjutata ümber.
- Pakkumiskaart lisatakse teadliku kontaktiavamise järel järgmisele sõnumile, kasutaja võib ootel kaardi eemaldada. Päis näitab viimati tegelikult jagatud pakkumist. Sama pakkumise uus teadlik avamine võib selle uuesti lisada; automaatset kaarti igale sõnumile ei lisata.
- Fotobaitide väline salvestus ja andmebaas pole üks tehing. Koristus nõuab täpset sihti, kehtivat õigust ja värsket puudumise tõendit. Avalike piltide senine 300 s CDN piir ning vaataja blokeeringut arvestav otsing säilivad; teatepildid on private/no-store. Alles oleva pildihooldusjärjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.
- Telefoni madal ühine päis, peitumine/taastumine kerimissuunaga, keelevalik menüüs, uudisteridade mittekahanevad kaardid ja kuni nelja rea teate eelvaade säilivad. Sisuliigid on nimetatud: kuulutused kollane, teenused türkiissinine, töö sinine, teated roosa.
- Põhidomeen on selqiro.com; DNS-i siin ei muudeta. E-posti saatmine, kinnitamine ja parooli taastamine peavad olema kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil. Varasemad vastuvõtud säilivad oma tõendifailide ulatuses.
- Esimene omaniku Esiletõsta-voog on olemasoleva aktiivse administraatori tasuta TEST oma aktiivse profiili pakkumisele. 1/3/7 päeva valitakse teadlikult; need pole tasulise teenuse hinnad ega lubatud müügiperioodid. Paigaldaja ei aktiveeri pakkumisi ega lisa administraatoreid.
- Esiletõstetud rea tugevam toon ja kaardi õrn toon on liigipõhised; kuldne tärn on kõigil sama. Kaardimärk on passiivne ja lokaliseeritud ligipääsetava nimega, mitte uus lemmiku- või hinnangutoiming. Minu ala tegevuste tekstid ja kehtivusajad säilivad.

## Keskkond

- Arenduskeskkonna, Maci paigalduse ja Productioni UI tõendid on eraldi. 18.12 lõpetatud raport, Verceli pilt ja tegevuspildid kinnitavad 5f94056 ulatuse; uus kujundus ei kuulu vana paigaldustõendi alla.
- Käesolev pakett muudab ainult lähtekoodi kujundust ja tööjärge. Supabase leping, CLI pin, rollid, õigused, maksed ja olemasolevad esiletõstmised jäävad paigaldaja puutumata. Toorraporte, kasutaja kuvatõmmiseid, kontoteid, sisu-ID-sid ega autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
