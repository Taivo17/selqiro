<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 12.12.2026 Europe/Tallinn — V1 jälgimise piiratud live-kataloog vastu võetud; korrastus GitHubi tööharul

## Praegune checkpoint

Profiili lihtsustamine main 1dacd60 on vastu võetud. V1 jälgimise/voo kasutuseta lähtekoodi korrastus on kontrollitud ning kasutaja sõnaselge loaga GitHubi tööharul c853633 (puu a9984b3). Maci üks kirjutusvaba kataloogikäik 12.12 kell 10:56 Tallinn on vastu võetud: 25 funktsiooni ja 10 tabeli ulatus on täielik, puudumisi ega ülepiire pole. V2 jälgimise ja nelja vana RPC sulgemise terviklik muudatus on järgmine töö; live-kirjutust ega uut Production-paigaldust pole tehtud.

## Lähtekood ja tõendi piir

- **Kasutaja suunis:** V1 jälgimine oli olemas. V2 töökindluse jaoks tuleb vana teostuse jäänused ja serverilepingu piirid läbi vaadata; uus V2 jälgimine ei tohi tugineda pimedale ümberlülitusele ega kogu jälgimisnimekirja brauserisse laadimisele.
- **Paigaldatud alus:** main 1dacd60d804ad59947a2abb4ccc723617a03bd96, tree a05568e846962d3d1e970433738017285cd1f577, 3629 faili. Profiili lihtsustamise vastuvõtt: docs/continuity/profile-simplification-accepted-20261212.json.
- **Praegune muudatus:** Eemaldatud on kümme kasutuseta lähtefaili: vana päis ja üheksast failist koosnev legacy discovery moodul. Vanade aadresside ja juursuunamise testid vastavad vastu võetud otse kuulutustesse avanemisele. Ulatus on jälgimine, varasem voog/navigatsioon ning vanad teed; kogu andmebaasi korrastatust ei väideta.
- **Tõendi piir:** Värske kirjutusvaba raport on parseriga uuesti kontrollitud: üks kataloogipäring, 15 käsku, protsesside lõpetamine kinnitatud ja lähtepuu enne/pärast sama. See kinnitab nimetatud kataloogi, mitte kogu andmebaasi korrastatust, HTTP kasutusteid ega V2 jälgimise toimimist. Täpne vastuvõtt: proofs/legacy-following-cleanup-20261212/catalog-acceptance.json.
- **Tööharu:** work/v1-jalgimise-korrastus-20261212: GitHubi korrastus c853633d4a8c7cfa57279ccaf0d39dfd9d9b7eaa, puu a9984b3a873da1e1986add3a3a278b9c983c8597. 12.12 kasutaja loal on avatud mustand-PR #10 https://github.com/Taivo17/selqiro/pull/10; main on endiselt 1dacd60. Need ei ole avaliku portaali paigalduse tõendid.
- **Varasem seis:** Eelmise väljalaske ettevalmistuse dokumendid säilivad main 1dacd60 Git-ajaloos. Ajaloolisi vastuvõtte, tõendeid, väljastatud pakette ja päevikuid ei kirjutata ümber.
- **Live-kataloog:** READ_ONLY_CATALOG_CAPTURED, complete=true; 25 funktsiooni, 10 tabelit, 5 skeemi, 12 rolli, 20 liikmesust, 1 trigger ja 172 otsest sõltuvust. Neli vana SECURITY DEFINER jälgimise RPC-d ja konto-ID-põhised tabeliõigused vajavad V2 üleminekul sulgemist. Uut diagnostikakäiku selle ulatuse jaoks ei vajata.

## Tegelik kohalik katse

- Rakenduse 83/83 sihitud testi läbisid. Värske Next.js build läbis 68 teega, build ID udgkegLF_fW4r6tSP3_cD.
- Kuus tegeliku kohaliku HTTP serveri ümbersuunamise/404 kontrolli läbisid. Brauserikatset ei tehtud puuduva Chromiumi binaari tõttu; uut GUI-, mobiili- ega hydration-tõendit ei ole. See piir ei takista allika auditi ega kirjutusvaba kataloogipaketi jätkamist.
- Kataloogipäringu 14/14 kontrolli läbisid eraldatud native PostgreSQL 17.6 fixture’is. Need ei ole live Supabase’i õiguste ega rakendusridade katse.
- Parseri 21/21, Maci lugeja 17/17 ja paketi töövoo 8/8 kohalikku testi läbisid. Sünteetilised lugejakatsed ei käivitanud päris Maci CLI-d ega teenust.
- Käsud, tulemused ja piirid: docs/continuity/proofs/legacy-following-cleanup-20261212/verification.json. Profiili lihtsustamise varasem Maci vastuvõtt säilib eraldi failis profile-simplification-accepted-20261212.json.

## Production / kasutajaliides

- Paigaldatud ja vastu võetud: 1dacd60 tootenäidiste avaliku ploki eemaldamine; 9d893f0 tutvustuse nähtavus; 972c021 asukohavälja tühjendamine; 00bdfb9 kohe kuulutustesse avanemine. Fotode, mustandite, järjestuse ja telefoni asukoha varasemad vastuvõtud säilivad.
- 1dacd60 Maci raport, GitHubi main-puu ja kasutaja Ready 24s / Production kuvatõmmis kattuvad. Töölaua profiili kuvatõmmis kinnitab tekstipõhise Tutvustuse järel teenuseid ja tootenäidiste puudumist. Uut mobiili, ettevõtteprofiili ega salvestamise katset ei väideta.
- Kirjutusvaba live-kataloog on 12.12 vastu võetud. Korrastus on GitHubi eraldi tööharul; uut rakenduse Maci paigaldust, live-andmebaasi kirjutust ega Production-paigaldust pole tehtud. V2 jälgimine, piltidega teated ja päris Uudised pole selle auditiga lisatud.

## Üks järgmine töö

Valmista terviklik autentitud Jälgi / Lõpeta jälgimine: oodatud aktiivne identiteet, kanooniline omanik, konto/sihtprofiili nähtavus, mõlemapoolsed blokeeringud, selge soovitud olek ning ebaselge vastuse lugemisega lepitamine. Sama kaitstud migratsioon sulgeb neli vana jälgimise RPC-d ja aegunud otseõigused. Säilita vana tabel/halduslugejad; teadmata vanu seoseid ei arvata ega täideta. Seejärel piltidega teated → päris Uudised. Aktsepteeritud kataloogilugejat uuesti ei käivitata.

**Peatumisel:** Säilita eelmine paigaldus, paketid ja päevikud. Kataloogiraport on oma ulatuses vastu võetud; ära küsi sama käigu kordamist ega uut GitHubi tööharu luba. Rakenduse/andmebaasi paigaldus on eraldi konkreetne väljalase. Jagatud API-sid ei eemaldata v1 nime tõttu. Tundmatu või vastuoluline vana jälgimisseos jääb usaldamata; vana pime toggle ei asenda uut lepingut.

## Loe ainult vajalikku

- docs/architecture/legacy-following-catalog-accepted-20261212.md — kinnitatud RPC/ACL/RLS leiud ja järgmise tervikliku muudatuse piirid.
- docs/continuity/proofs/legacy-following-cleanup-20261212/catalog-acceptance.json — uue raporti räsid, täpne allikas ja vastuvõtu ulatus.
- docs/continuity/HOSTED_PORTAL.md — praegune vastuvõtt; vana kataloogikäsku ei korrata.
- docs/architecture/legacy-following-retirement-audit-20261212.md ja proofs/legacy-following-cleanup-20261212/verification.json — varasem lähtekoodikorrastus ning muutmata kontrollitõendid.
- docs/continuity/profile-simplification-accepted-20261212.json — lõpetatud profiili lihtsustamise vastuvõtt.
- docs/architecture/profile-content-decision-20261211.md ja docs/continuity/PRODUCT_WORK_QUEUE.md — sisude jaotus ning tööjärjekord.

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
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0 ning tootenäidiste avaliku ploki eemaldamine 1dacd60 on vastu võetud. V1 lähtekoodikorrastus on GitHubi tööharul; 12.12 piiratud live-kataloog on vastu võetud. Järgneb V2 jälgimine koos vanade RPC-de/otseõiguste sulgemisega, siis piltidega teated ja päris Uudised, esiletõstmine, reklaamid ning avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro, vastu võetud main 1dacd60d804ad59947a2abb4ccc723617a03bd96 ja tree a05568e846962d3d1e970433738017285cd1f577.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post jäävad avamiseelsesse etappi.
- Käesolev etapp korrastab kasutuseta lähtekoodi ja seotud teste ning lisab piiratud kirjutusvaba kataloogilugeja. Live-andmebaasi õigusi, salvestatud kirjeid, pilte ega teenuse konfiguratsiooni sellega ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
