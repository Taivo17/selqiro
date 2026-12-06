<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 06.12.2026 Europe/Tallinn — 86be11f koos SQL-kinnitusega vastu võetud; avaldamise järelteate ja ooteaja lähtekoodiparandus ette valmistatud

## Praegune checkpoint

86be11f tegelik SQL-paigaldus, lähtekoodi commit/push ja sama commit’i Ready / Production on vastu võetud. Kasutaja kinnitas Garaaz kontol kaks järjest edukat kümne fotoga kuulutust; avalik galerii näitab mõlemal 1/10. Minu ala koristustõrget enam ei näidatud. Alles on varem kinnitatud avaldamise uuesti kontrollimise segadus ning kasutaja hinnangul umbes kaheminutiline avaldamine. Uus source-only parandus säilitab kinnitatud tulemuse, muudab vana keeldumise sõnumit ja vähendab tõendatult välditavat ootamist. Uue paranduse telefoni mõju pole veel mõõdetud.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** 86be11f9ba61c2b3d2c7f5c9fdd09c7f16f1d91c; puu 356f7759ac6627a98dcb0ad6ab8981fb45c9c530; 2972 faili. Aktsepteeritud inventuuri SHA-256 f7c4cdfcb10407b01eab5427b9d0aa26438c3145f3fc62900d860340e433ac9d.
- **Vastu võetud paigaldus:** 18:50 Maci raport c6e40af65a1c6e282de9f6e4bbcfb63bae6d6d8b9d791a941e82df3a5e813b1d; täpselt üks SQL-katse, pärast COMMIT-i installed=true ja changed=true, sama käivituse commit/push. 486 käsu täielikud lähte-, indeksi-, puu- ja remote-tõendid ning kõik 78 paketifaili klapivad. cleanup-claim-applied-20261206.json ja cleanup-claim-installed-20261206.json.
- **Kasutaja tõend:** Xiaomi Redmi Note 14 Pro / Chrome, Garaaz. Test 10 pilti ning 10 pildi test 2 ilmusid avalikult kõigi kümne fotoga. 19:31 tõrkeinfo on stage=status/code=unknown. See tõendab tulemuse lugemise tõrget; võrgu, autentimise või päringu täpset viivitust kuvatõmmis ei erista.
- **Kinnitatud tulemus:** Varem serverist kinnitatud avaldamise/katkestamise tulemus säilib täpselt kasutaja, identiteedi ja requestKey küljes. Kohalik vaatlus on ajalooline kasutajaliidese teave, mitte serveri kirjutusõigus. Võõras või vigane marker ei anna luba uut avaldamist alustada ega vana sisu kustutada.
- **Vana keeldumine:** Salvestatud prepareRejected jääb korduskäsu ohutuse jaoks alles. Taastamisel kuvatakse mustandi jätkamise teadet; vana capacity_bytes ei väida enam, et maht on praegu täis. Uue päringu tegelik keeldumine jääb nähtavaks.
- **Automaatne kontroll:** Veel teadmata tulemusega vana päevik saab kuni kaks eraldi 8 s lugemist 250 ms vahega. Fookuse või ühenduse taastumisel ühendatakse samaaegsed sündmused üheks lugemiseks. Automaatselt ei korrata avaldamist, üleslaadimist ega katkestamist.
- **Pildid ja ooteaeg:** Värske kuulutuse pildid valmistatakse ühe kohaliku tööna korraga ette juba valimise järel. Muutumatuid baite ja senist retsepti kasutatakse Publish-klõpsu hetke SHA-tõendiga; enne klõpsu pilte serverisse ei saadeta. Jätkamise täpne vana retsept ja räsikontroll säilivad. Kinnitatud hosted-avalduse vastus ei oota teist koristusringi; püsiv taustakoristus jätkub.
- **Kohalik mustand:** Senised kasutaja/identiteedi/sisuversiooni põhised väljad ja algsete fotode baidid säilivad IndexedDB-s. Lisa järgmine lõpetab ainult kinnitatud katsega seotud sisuversiooni; uuem mustand jääb alles. Telefoni täieliku lehelaadimise järel taastamine vajab endiselt kasutaja kinnitust.
- **Ulatus:** Source-only rakenduse, testide ja tööüleandmise uuendus. Juba rakendatud SQL-faile, kvoote, õigusi ega ajapiire ei muudeta. Uue pakendi käivitaja ei loe andmebaasiühenduse andmeid ega käivita SQL-i. Teenused ja töö järgnevad tavakuulutuse vastuvõtule.
- **Säiliv õiguste töö:** listings/listing_images PUBLIC SELECT USING(true) pind vajab eraldi lõpetamist pärast poe-rubriigi omaniku lugemistee asendamist. Käesolev parandus seda õiguste tööd ei asenda.
- **Ajalugu:** history/before-publication-feedback-20261206-86be11f/ säilitab kolm eelmist seisufaili täpselt. Varasemad parandused ja nende tõendid säilivad.

## Tegelik kohalik katse

- Lõplik 14 testifaili kataloog: 201/201 läbitud; 0 viga, katkestust, vahelejäetud või ootel katset. Kõik lähtefailid säilisid testide ajal muutumatuna. Kontrollitud on kinnitatud tulemuse taastamine, salvestustõrked, konto/käsu seosed, mustand, fotojärjekord, ajamõõtmine ja serveri lõpptulemus.
- Tarnepaketi proof/application-tests.json ja .tap seovad kõik 201 nime täpsete sisendiräsidega. Värske Next.js 16.4.6 build’i väljund, 14 nõutud marsruudi ja 19 build-faili kontroll on proof/build-result.json ning proof/build.log failides. Native-telefoni või päris pilveteenuse jõudluskatset see ei asenda.
- Esimene ühendatud kataloog paljastas kolme kliendirenderduse testikeskkonna React-condition konflikti. Tõend on säilitatud application-attempt-01 all; parandati ainult kolme testi laadijat ja ühist testiabifaili, tootmiskood ei muutunud. Samad 35 renderduskatset läbisid nii serveri- kui tavarežiimi. Seejärel läbis parandatud tervikkataloog 201/201.
- Varasema 86be11f SQL-i ja 6ffa0a0 rakenduse tootmistoiminguid ei korrata käesoleva vastuvõtu jaoks. Kohalik katse ei ole telefoni kiiruse mõõtmine.

## Production / kasutajaliides

- 86be11f on tegeliku SQL-kinnituse, commit/push’i ja sama commit’i Ready / Production kuvatõmmisega vastu võetud. Uus käesolev rakendusparandus on veel ette valmistatud.
- Kaks kümne fotoga kuulutust on kasutaja ja avalike kuvatõmmistega kinnitatud; Minu ala varasemat tõrget enam ei näidatud. Selle põhjal ei väideta, et kogu koristusjärjekord on tühi või mingi täpne maht vabastatud.
- Kaheminutiline avaldamine on kasutaja ligikaudne mõõt. Piltide saatmise teade hõlmab ka kontrollimist. Täpne faaside jaotus ja uue paranduse tegelik kiirus vajavad telefoni järelkontrolli.

## Üks järgmine töö

Paigalda HOSTED_PORTAL.md source-only pakett selqiro-kuulutuse-avaldamise-parandus-20261206. Võta vastu sama jooksu raport ning õige uue commit’i Ready / Production. Seejärel kontrolli Garaaz kontol ühe kümne fotoga mustandi taastamist, avaldamist ja vormi juurde naasmist. Edukas tulemus peab avanema automaatselt ja Lisa järgmine peab näitama uut vormi. Teenuste ning töö samasugune kasutusvoog jätkub pärast seda vastuvõttu.

**Peatumisel:** STOP korral saada sama jooksu SAADA SEE FAIL JSON või raporti puudumisel STOP-rida; ära korda käsku ega kustuta päevikuid. Vana SQL-paranduse käsku enam ei käivitata. Tegelik avaldamis- või taastamistõrge säilitab sisu ning selle põhjuse; brauseri sisu ega kuulutusi mahu vabastamiseks ei kustutata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva source-only uuenduse käsk ja telefoni kontroll.
- docs/architecture/listing-publication-feedback-20261206.md — põhjused, lahendus, tõend ja piirid.
- docs/continuity/cleanup-claim-applied-20261206.json ja cleanup-claim-installed-20261206.json — vastu võetud 86be11f paigaldus.
- docs/architecture/listing-reliability-20261206.md — säiliv kohaliku mustandi ja avaldamise eristus.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. V1 testsisu kõrvaldamine vajab täpset ID-de/ainuomaste failide loendit ning lõplikku kinnitust.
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
- V1 kasutajaliidese tugi lõpeb kasutaja otsusel. See ei anna sisu kustutamise luba ega luba lõhkuda V2 kasutuses olevaid jagatud funktsioone. Praegune muutus ei lisa uut mitme liikme ettevõttekonto süsteemi.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.

## Keskkond

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Tegelik lähtealus 86be11f9ba61c2b3d2c7f5c9fdd09c7f16f1d91c ja aktsepteeritud 2972 lähtefaili. Ettevalmistus kasutab täpset eraldi koopiat; sünteetiline Git-indeks pole Maci commit ega ajalugu.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
