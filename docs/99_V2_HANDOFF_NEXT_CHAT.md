<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 11.12.2026 Europe/Tallinn — profiili lihtsustamine kohalikult kontrollitud

## Praegune checkpoint

Tutvustuse väljalase 9d893f0 on paigaldatud ja nähtavus kasutaja kinnitatud. Kasutaja otsustas 11.12 jätta tutvustuse tekstipõhiseks, teha värske info piltidega teadetena ning loobuda eraldi tootenäidiste plokist. Avaliku profiili kuvamuudatus on kohalikult kontrollitud: tootenäidiste osa on eemaldatud ja tutvustusele järgnevad tegelikud pakkumised. Uue paketi Maci paigaldus ja Production-kinnitus on ootel.

## Lähtekood ja tõendi piir

- **Kasutaja otsus:** 11.12.2026: „jätame tutvustuse tekstipõhise, värske info teeme piltidega ja loobume tootenäidiste plokist”. See on praeguse kuvamuudatuse konkreetne lähteülesanne; järgmiste funktsioonide valmimist sellest ei järeldata.
- **Muudatus:** PublicProfilePage.tsx eemaldab tootenäidiste impordi, avamisoleku, handler’i ja kuvamise. Tutvustuse tekst, tegelikud teenused/kuulutused/tööpakkumised ning profiili asukohateave kasutavad seniseid komponente. Andmebaasi, Storage’i, salvestatud tootenäidiseid ega API-lepinguid ei muudeta.
- **Paigaldatud alus:** main 9d893f0807180a5d6a13c66103f1d808268601d1, tree c38c4de7ed2400df7e93ad14b672e0ee5991fb29, 3614 faili; tutvustuse nähtavus on vastu võetud oma tõendiulatuses.
- **Tõendi piir:** 10 olemasolevat Node-testi, 11 tegelike komponentide piiratud sünteetilist UI-juhtumit, ühe muudetud komponendi lint ja värske ehitus läbisid. UI kasutab kontrollitud lugemis-hook’e ning olemasolevat redaktori sünteetilist salvestuskatset; päris kontot, Next-serverit ega Productioni toiminguid ei kasutatud.
- **Tööharu:** work/profiili-lihtsustamine-20261211; uus pakett lähtub täpsest paigaldatud main 9d893f0-st.

## Tegelik kohalik katse

- 10/10 olemasolevat Node-testi läbisid: tests/account-public-profile-v1/profile-read.test.cjs ja tests/personal-job-integrations.test.cjs. Ebaõnnestumisi ega vahelejätmisi ei olnud.
- Muudetud PublicProfilePage.tsx sihitud ESLint-kontroll läbis. Next.js 16.4.6 värske build läbis, 68 teed, build EEJThvLsN3jI5n2LKlO3R; kasutati sünteetilisi build-sätteid.
- 11/11 piiratud UI-juhtumit Chromium 138.0.7204.0-s, laiustel 320/390/1280 px. Välispäringuid 0, JavaScripti vigu 0, sisendite muutusi kontrolli ajal 0. Tegelikud komponendid renderdati React SSR-i ja selle build’i CSS-iga, sünteetiliste andmete/lugemis-hook’idega.
- Töölaua ja 390 px kuvatõmmiste visuaalne ülevaatus kinnitas tutvustuse ning pakkumiste järjestuse, tootenäidiste puudumise ja horisontaalse ülevoolu puudumise. Olemasolev redaktori sünteetiline salvestuskatse läbis; päris kasutaja salvestust sellest ei järeldata.
- Täpsed käsud, failiräsid, brauserikatse piir ja sõltumatu ülevaatus: proofs/profile-simplification-20261211/verification.json, SHA-256 e0ed89f295678438e69b0c37096075ea88eef23ebb3a8d786b201f5ff8448472.

## Production / kasutajaliides

- Paigaldatud ja vastu võetud: 9d893f0 tutvustuse nähtavus; 972c021 asukohavälja tühjendamine; 00bdfb9 kohe kuulutustesse avanemine. Fotode, mustandite, järjestuse ja telefoni asukoha varasemad vastuvõtud säilivad.
- 9d893f0 paigaldusraport, täpne GitHubi main-puu ja kasutaja Ready 37s / Production kuvatõmmis kattuvad. Kasutaja kinnitas: „Tutvustus on nähtav”. See ei lisa tühjendamise, mobiili ega ettevõtte profiili uut kasutuskatset.
- Tootenäidiste ploki eemaldamise uus Maci jooks, sellele vastav Ready / Production ning kasutajakinnitus on ootel.

## Üks järgmine töö

Koosta kontrollitud profiili lihtsustamise väljalase selqiro-profiili-lihtsustamine-20261211.zip täpsele main 9d893f0 alusele ning paigalda tavapärase Maci --publish töövooga. Võta vastu sama jooksu raport ja vastava commit’i Ready / Production ning kasutaja kinnitus ploki kadumise kohta. Järgmised funktsioonid on jälgimine → piltidega teated → päris Uudised; jälgimise kirjutuslepingu eel vajatakse auditidokumendi kitsast värsket kataloogilugemist.

**Peatumisel:** Säilita eelmine paigaldus, väljastatud paketid ja päevikud. Uue paketi ootamatu alus, osaline jooks või ebakindel tulemus peatab selle sama raportiga; ära lähtesta päevikuid ega korda oletuslikku kirjutust. Jälgimist ei ehitata vana pimedalt ümberlülitava RPC ega kogu jälgimisnimekirja brauserisse laadimise peale.

## Loe ainult vajalikku

- docs/architecture/profile-content-decision-20261211.md — kinnitatud tekstipõhine tutvustus, piltidega teated ja tootenäidiste avaliku ploki lõpetamine.
- docs/continuity/proofs/profile-simplification-20261211/verification.json — käesoleva muudatuse täpsed kohalikud kontrollid ja nende piirid.
- docs/continuity/HOSTED_PORTAL.md — käimasoleva paketi alus, käsk ja piiratud kasutajakatse.
- docs/continuity/profile-introduction-accepted-20261210.json ja proofs/profile-introduction-installation-audit-20261210.json — eelmise tutvustuse paigalduse vastuvõtt.
- docs/architecture/profile-introduction-following-audit-20261210.md — järgmise jälgimislepingu kitsas kataloog ja olemasolevad piirid.
- docs/continuity/PRODUCT_WORK_QUEUE.md — kokkulepitud tootejärjekord.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- 09.12.2026 kasutaja otsus: V1 esimese versiooni säilitamine pole vajalik. Kõik senised sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole enam nõue. See asendab varasema testisisu säilitamise ja kustutusele lisakinnituse nõude. V2 tööks vajalikud kontod, Auth, identiteedid ning jagatud teenused säilivad; vastu võetud V1 sulgemine ei tühjendanud andmebaasi. Konto sulgemise/taastamise iseteenindus jääb eraldi tööks.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. Testisisu säilitamise osas kehtib 09.12.2026 uus kasutaja otsus.
- Uudised koondab ainult kasutaja valitud jälgitavate poodide/profiilide sisu. Eraisiku ja ettevõtte tavapärane osalemine säilib. Uue kuulutuse avaldamist, olemasoleva muutmist/pikendamist ja eraldi teadet ei käsitleta automaatselt ühe ja sama uue sündmusena.
- Uudiste lahendus peab olema serveris piiratud ja indekseeritud lehekülgedega. Kogu jälgimisnimekirja või kogu voo brauserisse laadimine ei ole uue V2 lahenduse alus. Suurt samaaegsust ei loeta tõendatuks väikese kasutustee ega ühe kliendi sünteetilise katse põhjal.
- Uudiste 4 eelvaadet ja pakutud 7 päeva algvaade on teostusettepanekud. Vanemad perioodid jäävad kättesaadavaks. Nelja eelvaate nägemine ei märgi kõiki teisi kuulutusi loetuks; suur lisamiskogus ei tõrju poe eraldi teadet välja. Näidiskujunduses olevad poed, hinnad ja kogused on kujuteldavad.
- Fotobaitide välissalvestus ja andmebaasi tehing ei ole ühine tehing. Olemasolev koristustee nõuab täpset sihti, kehtivat tööõigust ja värsket puudumise tõendit; ebaselget tulemust ei kinnitata lõplikuks. Uus jätkamistee kasutab sama kaitstud worker’it, ei laienda kustutusõigust ega luba vana avaliku URL-i kohest kadumist. Konto lõppkustutus jääb eraldi.
- Pakkumislink lisatakse ühe teadliku kontaktiavamise kohta järgmisele sõnumile, mitte ainult üks kord kogu vestluse ajal. Sama pakkumise hilisem uus avamine võib selle uuesti lisada. Kaardi automaatne lisamine igale sõnumile ja eraldi Lisa link uuesti tegevus ei kuulu kokkulepitud lahendusse. Kasutaja võib enne saatmist ootel kaardi eemaldada. Vestluse päises on viimati tegelikult jagatud pakkumise nimi ja klõpsatav link; saatmata või eemaldatud kaart päist ei muuda. Sama käitumine kehtib tavakuulutusele, hobusekuulutusele, teenusele ja tööle.
- Töökuulutuse konto kontroll ei aktiveeri sulgemist. Tulevane sulgemine teeb Auth/konto-oleku ülemineku ja COMMIT enne profiili/sisu lukkude võtmist eraldi tehingus; vastupidist lukujärjekorda ei lisata.
- Valitud riik on range otsingupiir; keskpunkt peab kuuluma samasse riiki. Kõik sobivuse/nähtavuse filtrid rakenduvad enne serveri kaugusjärjestust ja lehekülge. Tühi tulemus ei laienda otsingut naaberriiki. Ülemaailmne režiim on hilisem töö.
- Eraisiku avalik koht ja kaugus lähtuvad asula/piirkonna punktist. Täpne koht on ainult ettevõttele teadlikul valikul. Teenindusala, teenuse ajutine koht, tegelik töökoht ja kauba kättesaamise koht on eraldi tähendused; puuduvat punkti ei asendata salaja profiili või (0,0) punktiga.
- Vanade pakkumiste asukohti ei geokodeerita, täideta ega teisendata automaatselt. Need säilivad detailis ja senistes vaadetes; uude lähedusotsingusse ei anta neile väljamõeldud kaugust. Profiili uus põhiasukoht ei liiguta olemasolevaid pakkumisi.
- Otsingukoht ei muuda profiili põhiasukohta. Eeltäide on ainult aktiivse profiili puutumata uue mustandi ühekordne koopia; käsitsi valik, taastatud mustand ja pooleliolev avaldamiskäsk on ülimuslikud. Hobuste senine turupiirang säilib.
- Ajutine teenusekoht on hilisem eraldi etapp: üks käsitsi asukoht, algus/lõpp, aegumine ja tühistamine. See ei ole GPS-jälgimine, saadavuse garantii ega teenuse avaldamise pikendamine. Vana sisuhetktõmmise kviitungeid ei muudeta.
- 300 s avalike piltide CDN-poliitika säilib. e8235d6 konto kontroll on origin’i kolmes hallatud pildiseoses rakendatud ja SQL readback’iga kinnitatud. Varem lubatud CDN-vastus võib püsida oma järelejäänud värskusaja; sama kirje aegumine, tegelik piiratud konto HTTP-katse, vana V1 otse-URL ja allalaaditud koopiad jäävad eraldi piirideks. 60 s otsingupoliitika peab arvestama vaataja blokeeringutega.
- Tehinguliigi puudumine vanal V1/V2 kirjel jääb teadmata liigiks kuni omaniku selge valikuni. Olemasolevat avaldamise sisendit, päevikuid ega sõnumi ajaloolisi kaarte ei kirjutata ümber.
- Ostueelarve ei ole müügihind. Fikseeritud renditasu vajab tunni/päeva/nädala/kuu/aasta ühikut. Praegused täpsed valuutareeglid ja hobuste eraldi liigid säilivad.
- V1 kasutajaliidese teede sulgemine on 88f5518 alusel vastu võetud. V2 kasutuses olevaid jagatud API-sid ja andmebaasifunktsioone ei eemaldata nime v1 järgi. Vana UI sulgemine ja vana brauseri otsene andmebaasi/Storage ligipääs on eraldi kontrollid. Uut mitme liikme ettevõttekonto süsteemi ei lisata.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Selle kuvamuudatusega olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine, teated ja päris Uudised on edasine töö.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine on 00bdfb9, asukohavälja tühjendamisel riigivaate taastumine on 972c021 ning tutvustuse nähtavus on 9d893f0 alusel oma tõendiulatuses vastu võetud. Praegune väike muudatus eemaldab tootenäidiste ploki. Järgnevad jälgimine, piltidega teated ja päris Uudised, esiletõstmine, reklaamid ning avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro, kinnitatud main 9d893f0807180a5d6a13c66103f1d808268601d1. Uus pakett kontrollib täielikku allikapuud ja olemasolevaid sõltuvusi.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post jäävad avamiseelsesse etappi.
- Käesolev muudatus puudutab profiili koostavat kuvakoodi ja tööjärge. Teenuse konfiguratsiooni, SQL-i, salvestatud kirjeid ega pilte ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
