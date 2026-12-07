<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 06.12.2026 Europe/Tallinn — 752e7dd ja ajalooline logiraport vastu võetud; avaldamise seisu paranduse pakett ette valmistatud

## Praegune checkpoint

752e7dd tegelik Maci commit/push ja kasutaja sama commit’i Ready / Production on vastu võetud. Uue kuulutuse avamine jääb telefonis status/service_unavailable/503 või status/unknown ette. Edukas piiratud logilugemine näitab kuut statusRPC HTTP500 ja kolme HTTP200 vastust, nelja 55P03 luku-ootamise ning kaht 57014 päringuajapiirangu sündmust. Täpne seos ühe telefoni, päringu või SQL-funktsiooniga ei ole logide korrelatsiooniväljade puudumise tõttu tõendatud. Käesolev parandus ühtlustab vastuse ootamise piire ja kitsendab serveri seisu lugemist; tootmismõju pole veel kinnitatud.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** 752e7dd7622df7712ab04b9644cde4b3d02bea1d; puu cadb16f2883abf49674027f2ba0cae0e0fc98bb1; 2985 faili. Aktsepteeritud inventuuri SHA-256 67fdd798e25ce604deab2b03d233e77ad5aea5ecddc426430460a1d4761e723c.
- **Vastu võetud paigaldus:** Maci paigaldusraport 75b958176b9ef87798ef0fd7e84ab0078a240fc48ce42af8f1f47ccdd60a242f kinnitab 752e7dd lähte-, indeksi-, build’i ja commit/push’i tulemused. Kasutaja lisas sama commit’i Ready / Production kuvatõmmise. Varasemaid rakendajaid ja SQL-kirjutusi ei korrata.
- **Uus vaatlus:** 21:36 Tallinn vastu võetud v2 logiraport 0b3444b488efd21f0b62b91b89a1d0ec942409ea14a59784dc809672c55e862a: üks ajalooline GET, HTTP200, 132 piiratud sündmust, 0 SQL-käitust ja 0 kirjutust. Tõend: publication-status-observations-20261206.json.
- **Kliendi ajapiirid:** Vana outer8s oli lühem serveri auth10s + readiness10s + statusRPC10s ahelast. Uus statusHTTP35s ning session15s + whole55s piir lubavad vastuse ära oodata. Edukas vastus tagastatakse kohe. Ühekordne statuslugemine asendab 250ms automaatse korduse; sama katse automaatset taastamist piirab10s paus. Aegunud getSession ei või alustada hilist päringut.
- **Serveri seisu lugemine:** Uus kitsas SQL-repair puudutab lõppkinnituse lugemist ja staatuse actor-abifunktsiooni. Receipt võtab enne kallist tõendiarvutust ainult täpse attempt-family objektid; täieliku kustutuse tõendit ei muudeta. Status-read profilelukk on FOR SHARE, olemasolevad kirjutuste väravad ja profiili/identiteedi/liikmesuse kontrollid säilivad. Kahe sessiooni native-lukukatse on keskkonna socket-piirangu tõttu käivitamata; see piir jääb dokumentatsiooni.
- **Tõrke põhjus:** StatusRPC suletud diagnostika säilitab ainult lubatud HTTP- ja SQLSTATE57014/55P03 väljad. Kasutajale kuvatakse lihtne selgitus. Andmebaasi vaba tekst, tokenid, request-võtmed ega teise konto sisu ei jõua tõrkeinfosse.
- **Kinnitatud tulemus ja mustand:** 752e7dd terminalmarker, actor/request seosed, päevik, IndexedDB mustand ja originaalfotod säilivad. Uue mustandi ja vana teadmata avaldamise paralleelne eraldamine ei kuulu sellesse parandusse. Varem kinnitatud tulemuse korral uus kontroll ei käivitu.
- **Ulatus:** Ühes paketis rakendus, sihitud katsed, uus SQL-repair ja tööüleandmine. Mac kontrollib täpset allikat, teeb sihitud testid ja ühe värske build’i enne üht guardedSQLtehingut; commit/push ainult kinnitatud installed-kviitungiga. Andmeridu, Storage-faile, kvoote ega olemasolevaid kirjutus- ja kustutusõigusi ei muudeta.
- **Järgmine ulatus:** Teenuste ja töö voogude ühtlustamine järgneb tavakuulutuse vastuvõtule. E-posti, domeeni, kontode sulgemise ja V1 koristuse tööd jäävad oma kokkulepitud piiridesse.
- **Ajalugu:** history/before-publication-status-read-20261206-752e7dd/ säilitab kolm eelmist seisufaili täpselt. Kõik varasemad repair’id ja tõendid jäävad alles.

## Tegelik kohalik katse

- Rakendus: lõplikud117 sihitud testi läbitud,0 vahele jäetud; täpne kataloog ja TAP on paketis proof/app/. Varasem täielik TypeScripti kontroll läbis; diagnostikakoodide lõpliku täpsustuse järel läbis muudetud mudeli range tüübikontroll.
- PostgreSQL17.6 single-user käitumine:84 täidetud kontrolli sünteetilises andmestikus. Autoriseerimise metadata viidi eraldi vastavusse accepted release-grantidega; installer võrdleb seda korrigeeritud kataloogi.
- SQL-paigaldaja17 native baseline/installed/drift/rollback kontrolli ning ühendatud runtime24 sihitud testi läbisid. Tõendid on paketis proof/ all; lõplik SQL-leping f24620036c4f16a2dcd694b2ec0532e58bb9a18d64fbb469cb7391d674185043 kasutab korrigeeritud authority-kataloogi.
- Päris kahe sessiooni lukukatse on keskkonna socket-piirangu tõttu BLOCKED, mitte läbitud. Täpne keha-diff ja PostgreSQL17 ametlikud lukureeglid on üle vaadatud. Native Maci build, tootmise SQL-tulemus ja telefoni kasutustee kinnitatakse alles tegeliku paigaldusraporti ning järelkontrolliga.

## Production / kasutajaliides

- 752e7dd on tegeliku paigaldusraporti ja matching Ready / Production kuvatõmmisega vastu võetud. Käesolev uus parandus pole veel tootmises rakendatud.
- Kasutaja kaks varasemat 10-pildiga avaldamist õnnestusid; praegune uus-kuulutus vaade takerdub vana tulemuse lugemisse. Edukate avaldamiste sisu ja pildid säilivad.
- Logivaatlus kinnitab seisu endpoint’i HTTP500 ja ajapiirangusündmused, kuid ei tõenda täpset blokeerivat rida, sessionit ega uut tootmisjõudlust.

## Üks järgmine töö

Paigalda HOSTED_PORTAL.md üks selqiro-avaldamise-seisu-parandus-20261206 pakett. Võta vastu sama jooksu SQL-installed, sihitud testide/build’i ning commit/push’i raport ja seejärel sama uue commit’i Ready / Production. Telefoni esmane järelkontroll on olemasoleva Garaaz avaldamistulemuse avanemine ja Lisa järgmine kaudu vormini jõudmine; uut kuulutust ega uusi fotosid ei ole selle ummiku kontrollimiseks vaja. Teenused ja töö järgnevad pärast tavakuulutuse vastuvõttu.

**Peatumisel:** STOP korral säilita sama jooksu raport ja päevikud. Ebakindlat SQL-kirjutust ei korrata; paketi --verify-only loeb ainult fikseeritud kataloogi ning ei kirjuta lähtekoodi, ei testi/buildi ega commit/push’i. Selle kasutamine toimub raporti põhjuse põhjal. Brauseri andmeid, mustandeid, kuulutusi ega pilte tõrke uurimiseks ei kustutata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva ühendatud paranduse käsk ja olemasoleva telefonivaate kontroll.
- docs/architecture/publication-status-read-20261206.md — põhjused, muudatused, tõendid ja piirid.
- docs/continuity/publication-status-observations-20261206.json — vastu võetud piiratud logivaatlus.
- supabase/repairs/20261206_publication_status_read/ — täpne SQL-kandidaat, leping ja guarded-paigaldus.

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

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Tegelik lähtealus 752e7dd7622df7712ab04b9644cde4b3d02bea1d ja aktsepteeritud 2985 lähtefaili. Ettevalmistus kasutab täpset eraldi koopiat; sünteetiline Git-indeks pole Maci commit ega ajalugu.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
