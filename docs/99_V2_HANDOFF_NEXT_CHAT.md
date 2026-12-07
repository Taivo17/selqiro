<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 07.12.2026 Europe/Tallinn — cf059d4 raport, Production ning teenuse/töö avaldamine vastu võetud; fotode ettevalmistuse ja töövormi lugemise parandus ettevalmistatud

## Praegune checkpoint

cf059d4 tegelik jätkamisraport, üks värske build ning commit/push on kontrollitud. Kõik 3042 commit’i lähtefaili vastavad raporti alusele ja 43-failisele muudatusele. Sama commit on kasutaja kuvatõmmisel Ready / Production. Teenuse kümne pildiga avaldamine ja järgmine vorm ning töö avaldamine ja järgmine vorm õnnestusid. Töö esimene vormiavamine vajas Proovi uuesti; teenuse avaldamine võttis telefonis pärast Avalda vajutamist umbes kaks minutit. Uus kitsas parandus on ette valmistatud; selle Maci paigaldust ja uut Productioni tulemust ei eeldata.

## Lähtekood ja tõendi piir

- **Vastu võetud lähtealus:** cf059d41c3c8dd013f00623074e744f7281f5832; puu 802d960aaf51bcccdca973a3cdc76b9536de7bcd; 3042 jälgitud faili. Ainus vanem 76e92fdfa3eaa62325e17f7f42628ba05be85eed. Tegelik Maci seis on seotud 07.12 jätkamisraportiga, mitte selle vestluse uue Maci lugemisega.
- **Paigaldustõend:** Jätkamisraporti SHA-256 751caff9d88d729576699aa6b83624f58b97b5b2c1a8879655bf9fbd513b733b. 286 varasemat testi ja tööüleandmise kontroll võeti tõendina üle; üks uus build, commit ja push. Lõpu tööpuu/index olid puhtad ning remote vastas uuele commit’ile. Täpne vastuvõtt: service-job-applied-20261207.json.
- **Teenuse fotod:** Sama ühine piiratud järjekord valmistab valitud kohalikud fotod ette juba vormi täitmisel. Üks dekodeerimine korraga; esitamisel taaskasutatakse ainult sama faili täpselt seotud baite. Originaalid, järjekord, peapilt ja poolelioleva katse täpne taastamisleping säilivad. Ettevalmistus ei saada pilte serverisse.
- **Töövormi lugemine:** Rubriikide lugemine saab olemasoleva ajutise tõrke piiratud korduslugemise. Muudetud poliitika-, omaniku- ja rubriigilugemisel ning identiteedi esitluslugemisel on lõplik ooteaeg ning hiline vastus ei ava vale konto vormi. Suletud lisateave näitab ainult lubatud etappi ja vealiiki; algse kasutajajuhtumi täpne põhjus pole teada. Salvestamist ega avaldamist automaatselt ei korrata.
- **Tõendi piir:** Kahe minuti kogukestus on kasutaja hinnang pärast Avalda vajutamist. Ennetav ettevalmistus vähendab selle järel alles jäävat pilditöötlust, kuid üleslaadimise/serverikontrollide kiirust ega kogu ooteaja vähenemist pole telefonis mõõdetud. Poolelioleva mustandi taastumine vajab eraldi tegelikku kinnitust.
- **Ulatus:** Ainult olemasoleva rakenduse, sihitud testide ja dokumentide muudatus. Sama hoidlaga uus eraldi paigalduspakett; SQL, Storage’i õigused, sõltuvused, kontod ja teenusepakkuja seaded säilivad.
- **Ajalugu:** history/before-service-photos-job-form-20261207-cf059d4/ säilitab kolm eelmist seisufaili täpselt. Lõpetatud uuenda.py ja jatka.py käske ega varasemat SQL-i ei korrata.

## Tegelik kohalik katse

- Uue paketi üleandmise tingimus on muudetud radade sihitud testide täielik läbimine ilma vahelejäetud testideta. Täpne käsk, testikataloog ja sama lähtekoodi räsidega seotud tulemus on paketi proof/validation/tests-result.json ning tests.tap failides.
- Kontrollid hõlmavad kümne pildi varajast ettevalmistamist, samade baitide korduskasutust, ühe dekodeerimise piiri, muutunud faili ja identiteedi tühistamist, taastamise säilimist ning töö lugemise ajutist ja lõplikku tõrget. Sünteetiline vastus ei tõenda telefoni võrgu kiirust.
- Üleandmise tingimus on ka värske Next.js 16.4.6 build koos TypeScripti kontrolli, genereeritud üleandmise ja route’i artefaktidega. Konkreetne tulemus asub paketi proof/validation/build-result.json-is. Maci paigaldaja kontrollib uut lähtekoodi oma keskkonnas enne commit/push’i.
- Uus paigaldusraamistik säilitab edukas jätkupakis kontrollitud macOS-i protsessiseisu parsingu ning kasutab eraldi päevikut. Vana väljastatud pakki ega päevikuid ei muudeta. Varasemad 286 testi on ainult varasema checkpoint’i tõend.

## Production / kasutajaliides

- cf059d4 matching Ready / Production kuvatõmmis on vastu võetud; seda ega 76e92fd tavakuulutuse õnnestunud telefoni katset ei küsita uuesti.
- Teenuse 10 pilti + avaldamine + järgmine vorm ja töö avaldamine + järgmine vorm on kasutaja kinnitatud. Töö esimese avamise taastumine toimis käsitsi; esimene tõrge jääb paranduse lähteks.
- Uue fotode/töövormi paketi Maci paigaldus, uus commit/push, deployment ja tegelik telefonikatse on veel tegemata. Ettevalmistus ei tee tootmiskirjutusi.

## Üks järgmine töö

Käivita HOSTED_PORTAL.md uus selqiro-teenuse-fotod-ja-toovorm-20261207 pakett üks kord. Võta vastu sama jooksu JSON-raport ning sama uue commit’i Ready / Production. Seejärel kontrolli töövormi esimest avamist; järgmise tavapärase teenuse lisamise ajal jälgi pärast Avalda vajutamist kuluvat aega. Varasemaid õnnestunud kuulutusi ega lõpetatud paigaldajaid ei korrata.

**Peatumisel:** STOP korral säilita sama jooksu täpne raport ja päevikud ning saada PEATATUD-rida. Uus paigaldaja valib ja avab Finderis just selle jooksu raporti. Tundmatu tulemusega kirjutust ega lõpetatud tööd ei korrata automaatselt. Brauseriandmeid, mustandeid, kuulutusi, pilte ega päevikuid ei tühjendata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks uus paigalduskäsk ja kitsas kasutuskontroll.
- docs/architecture/service-photos-job-form-20261207.md — varajase pilditöötluse ja töövormi lugemise leping.
- docs/continuity/service-job-applied-20261207.json — vastu võetud cf059d4, kasutaja täpsustused ja tõendipiirid.
- docs/architecture/service-job-publication-reliability-20261206.md — säiliv mustandi, kinnitatud tulemuse ning järgmise vormi leping.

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

- Maci kinnitatud hoidla on Taivo17/selqiro, main ja origin https://github.com/Taivo17/selqiro.git; viimane raport kinnitab cf059d41c3c8dd013f00623074e744f7281f5832. Uus paigaldaja teeb tegeliku asukoha, HEAD-i, kogu lähtepuu, indeksi ja remote’i värske kontrolli enne kirjutusi. Vestluse ettevalmistus kasutab eraldi Git-koopiat.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
