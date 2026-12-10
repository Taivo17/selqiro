<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — asukohavälja tühjendamine Productionis vastu võetud

## Praegune checkpoint

main 972c021 paigaldusraport, täpne Git-puu ja Ready / Production kuvatõmmis kattuvad. Kasutaja kinnitas: „jah, asukoha kustutamisel tulevad viimati lisatud”. Kuulutuste otsingus taastab kohanime kustutamine riigivaate ja uuemad tulemused. Otsene kuulutuste algvaade ning see jätkuparandus on oma tõendiulatuses vastu võetud; uut paigalduskatset pole vaja.

## Lähtekood ja tõendi piir

- **Paigaldatud lähtekoht:** main 972c021c26c332b3d08ba605c35f44ec1d139197, tree a599ea20f4de39227800d5f6bac081947e5e3cc3, parent 00bdfb91054b5dc0931053281c34b14fe433ebed. Paigaldaja 3599-failine lõpp-puu vastab ettevalmistatud parandusele.
- **Muudatus:** Ühine DiscoveryLocationPicker kasutab kasutaja lõpliku tühja sisendi korral olemasolevat riigivaadet. Riik, märksõna ja rubriigi filtrid säilivad; keskpunkt ning vana sort/lehekülg eemaldatakse.
- **Vastuvõtu piir:** Kasutaja kinnitas kuulutuste otsingus kohanime kustutamise järel uuemad tulemused. Ta ei täpsustanud selles kinnituses seadet, teist riiki ega teenuste/töö eraldi Production-katset; nende ulatuses jäävad tõendiks varasemad kohalikud sihitud kontrollid.
- **Tööharu:** Vastuvõtu dokumentatsioon: work/asukoha-tuhjendamine-vastu-20261210, algus paigaldatud main 972c021 pealt. See samm muudab ainult tööjärge ja tõendikirjeid.
- **Varasem avaldamisluba:** Kasutaja varasem jah luban ning lõpetatud Maci --publish jooks kinnitavad paranduse avaldamise. Ajaloolised loa või selle paranduse paigalduse oote tekstid ei ole praegused juhised.

## Tegelik kohalik katse

- Ettevalmistuses läbisid 54/54 Node-testi, sh 10 tühjendamise regressiooni; 8/8 tegelike komponentide brauserikatset, muudetud komponendi lint ja värske 68 teega ehitus. Tõend: tests/clear-location/proof/verification.json.
- Kasutaja Maci samas jooksus läbisid täpsed 54/54 testi, genereeritud üleandmise kontroll ja värske Next.js 16.4.6 build enne commit/push’i. Uus raport seob kontrollid väljastatud paketi manifestiga.
- Paigaldatud commit’i puu kattub eelnevalt kontrollitud paranduse puuga. Vastuvõtukirje seob raporti, paketi, täieliku allikapuu, kuvatõmmise ning kasutaja kinnituse.
- Dokumentatsiooni vastuvõtul rakenduse teste ega ehitust uuesti ei käivitata; kontrollitakse genereeritud üleandmist ja ainult dokumentatsiooni muutumise piiri.

## Production / kasutajaliides

- 972c021 asukohavälja tühjendamise parandus on paigaldatud ja kasutaja kinnitatud. Kuvatõmmisel sama commit: Ready 22s / Production. Vastuvõtt: clear-location-accepted-20261210.json.
- 00bdfb9 otsene kuulutuste algvaade on varasemalt vastu võetud. Kahe fotoga mustandist avaldamine arvutis ja telefonis, avaldamisaja järjestus ning telefonis asukohaotsing ja profiili koha säilimine jäävad samuti vastu võetuks.
- Uut telefoni, teenuste/töö tühjendamise või kogu portaali Production-katset ei järeldata lühikesest kasutajakinnitusest. Verceli staatus on kasutaja kuvatõmmise tõend; paigaldaja ei kontrollinud seda ise.

## Üks järgmine töö

Järgmine kokkulepitud tooteetapp on profiili tutvustus, jälgimine, piltidega teated ja päris Uudised. Alusta olemasoleva profiili tutvustuse ning jälgimise/teadete andme- ja kuvateede kaardistamisest, et teha üks sidus väike rakendussamm. Säilita PRODUCT_WORK_QUEUE.md järjekord ja serveris piiratud uudistevoo nõue. Lõpetatud asukohaparanduse paketti ei käivitata uuesti.

**Peatumisel:** Säilita main 972c021 vastuvõtt, muutmata väljastatud ZIP ja sama jooksu raport. Lõpetatud paigaldajat ega päevikuid ei lähtestata ega korrata. Järgmine rakenduse muudatus lähtub värskelt loetud tegelikust main-ist ning hoiab eraldi rakenduse tõendid ja hilisema dokumentatsiooni vastuvõtu.

## Loe ainult vajalikku

- docs/continuity/clear-location-accepted-20261210.json — praeguse paigalduse ja kasutajakinnituse täpne vastuvõtt.
- docs/continuity/proofs/clear-location-installation-audit-20261210.json — rapordi ja paketi kontroll, ilma privaatse toorrapordita.
- docs/continuity/PRODUCT_WORK_QUEUE.md — järgmine etapp: tutvustus, jälgimine, piltidega teated ja Uudised.
- docs/continuity/HOSTED_PORTAL.md — paigaldatud versioon ja lõpetatud kontroll; uut käsku ei ole.
- docs/architecture/discovery-clear-location-20261210.md ja tests/clear-location/proof/verification.json — paranduse leping ja kohalikud tõendid.
- docs/continuity/direct-discovery-accepted-20261210.json, discovery-phone-accepted-20261210.json ja publication-order-accepted-20261210.json — varasemad vastuvõtud säilivad.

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
- Kasutaja toetab valikulist püsivat tutvustust ja piltidega teateid, uusim ees ning vanemad piiratud lehekülgedena. Tootenäidiste ümberkorraldus, Uudised, reklaamid, tasuline esiletõstmine, konto sulgemine ja maksed on edasine töö; enne lõpetatakse töökindlus ja asukohaotsing.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine on 00bdfb9 ning asukohavälja tühjendamisel riigivaate taastumine on 972c021 alusel oma tõendiulatuses vastu võetud. Järgmine tooteetapp on tutvustus, jälgimine, piltidega teated ja päris Uudised; järgnevad esiletõstmine, reklaamid ning avamiseelne lõpetamine. Salvestatud otsing jääb hilisemaks tööks.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro; kinnitatud main 972c021c26c332b3d08ba605c35f44ec1d139197. Teenuse autentimine ja sätted jäävad olemasolevaks.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post on hilisem avamiseelne töö.
- Käesolev vastuvõtusamm on ainult dokumentatsioon; rakendust, teenuseid ega sõltuvusi ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
