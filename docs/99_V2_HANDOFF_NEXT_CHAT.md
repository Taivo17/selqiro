<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — otsene kuulutuste algvaade vastu võetud; asukohavälja tühjendamise parandus valmis

## Praegune checkpoint

main 00bdfb9 raport, Git-puu ja Ready / Production kuvatõmmis kattuvad; kasutaja kinnitas kohe kuulutustesse avanemist. Uus tähelepanek: kohanime tühjendamine jättis tulemused peitu. Ühise välja parandus taastab valitud riigi tulemused, säilitades märksõna ja filtrid. 54 sihitud kontrolli, lint, värske ehitus ja 8 brauserikatset läbisid; uue paranduse Maci väljalase on ootel.

## Lähtekood ja tõendi piir

- **Paigaldatud lähtekoht:** main 00bdfb91054b5dc0931053281c34b14fe433ebed, tree b89255044e82616eeffe900bf1deae491f10d69a. Raport, täielik 3584 faili inventar ja origin/main lugemine kinnitatud.
- **Muudatus:** Ainult DiscoveryLocationPicker: kasutaja lõplik tühi sisend kutsub olemasolevat riigivaadet. Ootel valikud katkestatakse; riik, märksõna ja rubriigi filtrid säilivad, sort/lehekülg lähtestuvad.
- **Piir:** Osaline kohanimi jääb kinnitamist ootama; vigast või lahendamata URL-i ei laiendata tühja renderdatud välja tõttu. SQL-i, Storage’i, profiili, teenuseseadete ega sõltuvuste muudatusi ei lisata.
- **Tööharu:** work/asukoha-tuhjendamine-20261210, algus paigaldatud main 00bdfb9 pealt.
- **Varasem avaldamisluba:** Eelmise paranduse GitHubi avaldamise peatus on kasutaja jah luban vastuse ja tehtud Maci paigaldusega lõpetatud. Ajaloolised loa oote tekstid ei ole praegune juhis.

## Tegelik kohalik katse

- 54/54 Node-kontrolli: 10 uut tühjendamise regressiooni ja 44 senist sisenemise/asukoha kontrolli. Samad uued testid annavad eelmise koodiga 7 tõrget ja parandatud koodiga null.
- Muudetud ühise komponendi lint ja värske Next.js 16.4.6 ehitus koos TypeScriptiga ja 68 teega läbisid; build ID 7bLLaA5ZUvoRC3OSpHf57.
- 8/8 tegelike komponentide brauserikatset läbisid: kolm rubriiki, riigi/filtrite säilimine, hilinenud vastus, vana lehekülje eemaldamine, vigane URL ning 390/320 px vaated. Vigu ega lähtefailide muutumist jooksu ajal polnud.
- Tõend: tests/clear-location/proof/verification.json. Transport ja Next-navigeerimine on selles brauserifiksatuuris kontrollitud; Productioni andmeid, päris Safarit/telefoni või uut paigaldust ei kinnitata.

## Production / kasutajaliides

- 00bdfb9 paigaldus ja otsene kuulutuste algvaade on oma ulatuses vastu võetud; eraldi fail direct-discovery-accepted-20261210.json seob raporti, kuvatõmmised ja kasutaja kinnituse.
- Kahe fotoga mustandist avaldamine arvutis ja telefonis, avaldamisaja järjestus ning telefonis asukohaotsing ja profiili koha säilimine on varasemalt kasutaja kinnitatud. Neid ei korrata.
- Uue asukohavälja tühjendamise paranduse Maci paigaldus, Ready / Production ja päris kasutaja vastuvõtt on veel ootel.

## Üks järgmine töö

Paigalda selqiro-asukoha-tuhjendamine-20261210.zip täpselt main 00bdfb9 pealt. 54 testi, üleandmise kontroll ja värske ehitus peavad läbima enne commit/push’i. Seejärel kontrolli raportit ja sama commit’i Ready / Production; kasutaja tühjendab valitud linna ning näeb valitud riigi tulemusi koos säilinud märksõna/filtritega. Järgmine tooteetapp on tutvustus, jälgimine, piltidega teated ja Uudised.

**Peatumisel:** Säilita main 00bdfb9 paigalduse ja varasemate vastuvõttude tõendid. Uus paigaldaja muudab ainult seotud lähtefaile. Ootamatu kohaliku või origin/main seisu korral säilita sama jooksu raport ja peatu; lõpetatud paigaldajaid ega päevikuid ei lähtestata.

## Loe ainult vajalikku

- docs/continuity/PRODUCT_WORK_QUEUE.md — järjekord; otsene kuulutuste algvaade on vastu võetud.
- docs/architecture/discovery-clear-location-20261210.md — tühjendamise käitumine ja säilivad piirid.
- docs/continuity/clear-location-prepared-20261210.json ja tests/clear-location/proof/verification.json — uus kohalik tõend; Maci/Productioni vastuvõtt ootel.
- docs/continuity/direct-discovery-accepted-20261210.json — eelmise paigalduse täpne vastuvõtt.
- docs/continuity/HOSTED_PORTAL.md — käesoleva paranduse üks paigalduskäsk.
- docs/continuity/discovery-phone-accepted-20261210.json ja publication-order-accepted-20261210.json — varasemad vastuvõtud säilivad.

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
- Kohe kuulutustesse avanemine on 00bdfb9 alusel vastu võetud. Praegune jätkuparandus taastab linna/piirkonna tühjendamisel valitud riigi tulemused. Uudised, piltidega teated, tutvustus, esiletõstmine, reklaamid, maksed, konto sulgemine ja salvestatud otsing jäävad järgmisteks eraldi töödeks.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro; kinnitatud main 00bdfb91054b5dc0931053281c34b14fe433ebed. Teenuse autentimine ja sätted jäävad olemasolevaks.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post on hilisem avamiseelne töö.
- Parandus on isoleeritud tööharus work/asukoha-tuhjendamine-20261210. Kohalik ehitus kasutab sünteetilisi teenuseseadeid.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
