<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — main 5bfe267 avaldamisaja parandus ning kasutaja nähtud järjestus vastu võetud

## Praegune checkpoint

Avaldamisaja järjestuse parandus on vastu võetud: Maci main 5bfe267 raport, üks SQL-parandus koos eraldi järelkontrolliga, sama versiooni Ready / Production ja kasutaja nähtud õige järjestus on kinnitatud. Mustandist avaldatud kuulutused paiknevad esimese tegeliku avaldamisaja järgi. Fotode lisamine ja kahe fotoga avaldamine arvutis ning telefonis olid juba vastu võetud. Paigaldust ei korrata.

## Lähtekood ja tõendi piir

- **Vastu võetud rakendus:** main 5bfe267543e269bf6ba9eb05d8eff7bb69c16cc3, tree 652c3142b2c0d9205f11ec48d8b94c654245f522. Raporti SHA-256 89db3f0ca3aaadbabdb8bc7534c43c129ce38d75400c68964dcdb27fb2aaf2c0. Täielik Git-puu vastab suletud paigaldaja allikatele; algne raport ja pakett säilivad muutmata.
- **Rakendatud järjestus:** Kaks funktsiooni parandati ja 12 olemasoleva hobuse otsingurea erinevat sort_at väärtust uuendati. Aluseks on coalesce(published_at, created_at). Algne created_at, esimene published_at, kehtivus ja ajalooline discovery-location-v1 paigalduskviitung säilivad.
- **Tavakuulutus ja jätkamine:** Tavakuulutuse lõplik kirjutaja loob avaliku rea alles avaldamisel ning created_at võrdub muutumatu kviitungi published_at ajaga; haru säilib. Teenused/töö säilivad. Vana turuotsingu kursor aegub; kuvatud tulemuste lugemisvea juures saab valida Näita algusest.
- **Tõendi piir:** Maci raporti kolm päringut on seotud suletud SQL-i ja eraldi järelkontrolliga; see vastuvõtt ei teinud uusi andmebaasipäringuid. Git loeti eraldi. Ready / Production ja avalik järjestus põhinevad kasutaja kuvatõmmistel ning kinnitusel; neid ei esitata assistendi uue live-brauseri või Verceli API kontrollina.

## Tegelik kohalik katse

- Täpne SQL-muutus läbis 11 sisulist juhtumit (12 Node-testi): vana viga kordus, esimese avaldamise järjestus paranes, hilisemad muudatused ei tõsta kuulutust ette, riigi/nähtavuse/lehekülgede piirid säilivad. 5001 sünteetilisest reast luges esimene lehekülg indeksist 31; see pole samaaegsuse mõõtmine.
- Täielikud genereeritud SQL-mallid läbisid 19 juhtumit (20 Node-testi, 31 oodatud keeldumist). Eraldi sünteetiline poole tehingu viga tõestas tagasipööramist. Kohalik PGlite 0.3.14 / PostgreSQL 17.5, ilma päris teenuseta.
- Kolm tegeliku komponendi/hook’i/lehekülgede juhtimise testi kinnitasid vana kursori vea järel teadliku algusest alustamise. See pole päris brauseri katse. Üheksa Python-kontrolli kinnitasid SQL-vastuse ja lähtefailide lepingut.
- Värske Next.js 16.4.6 build koos TypeScriptiga läbis, 68 teed, build ID LgMmiKZ16hgp48g0zwDKF; sünteetiline .invalid Supabase seadistus. Tõendid ja allikaräsid: tests/discovery-publication-order/proofs/. Vana fotoparanduse edukaid kasutajakatseid ei korratud.
- Tegelik Maci jooks 10.12.2026 16:53–16:54 Europe/Tallinn: 9 SQL-lepingukontrolli, 3 otsingu jätkamise testi, genereeritud üleandmise kontroll ja värske Next.js 16.4.6 build läbisid. Raport sisaldab 73 build’i artefakti, sealhulgas 68 marsruuti. Need on eraldi tõendid varasematest sünteetilistest ettevalmistuskatsetest.

## Production / kasutajaliides

- 87615f7 fotoparanduse ja kahe fotoga olemasolevate hobusemustandite avaldamise arvutis ning telefonis varasem vastuvõtt säilib: docs/continuity/draft-photos-accepted-20261210.json.
- Maci uus raport lõppes 10.12.2026 16:54:48 Europe/Tallinn: complete, database commit_verified, üks apply, eraldi readback ja main 5bfe267 commit/push verified. Raporti kontrollitud kokkuvõte: docs/continuity/publication-order-accepted-20261210.json.
- Kasutaja Verceli kuvatõmmis kinnitab 5bfe267 Ready / Production. Avaliku tulemuse kuvatõmmisel on telefonis mustandist avaldatud kuulutus esimene ning arvutis mustandist avaldatud kuulutus teine. Kasutaja kinnitas: nüüd on mustandist tehtud kuulutused kõige ees. See on kasutaja tegeliku brauserikatse vastuvõtt, mitte uus automatiseeritud brauserikatse.

## Üks järgmine töö

Avaldamisaja paranduse töö on lõpetatud. Jätka kasutaja järgmise valitud arendusülesandega vastu võetud 5bfe267 rakenduse alusel. Uut paigalduskäsku ega fotode/avaldamise korduskatset selle töö lõpetamiseks vaja ei ole. Järgmise muudatuse eel kontrolli värsket kohalikku ja origin/main seisu ning kaasa need vastuvõtudokumendid.

**Peatumisel:** Lõpetatud avaldamisaja, asukoha, Storage’i ja fotovaliku paigaldajaid ei käivitata uuesti. Ajalooliste failide ootel/NEXT tekst ei ole praegune tegevus. Järgmise töö ootamatu lähtepuu või teenuseseisu korral säilita sama jooksu tõend; ebaselget kirjutustoimingut ei korrata pimesi ega lähtestata selle päevikut.

## Loe ainult vajalikku

- docs/continuity/publication-order-accepted-20261210.json — praeguse Maci, SQL-i, Git-puu, Productioni ja kasutajakatse vastuvõtt.
- docs/continuity/HOSTED_PORTAL.md — lõpetatud paigaldus ja praegune lähtekoht; uut käsku ei ole.
- docs/architecture/horse-publication-order-audit-20261210.md — ajaväljade tähendus, rakendatud järjestus ja vastuvõtu piir.
- supabase/repairs/20261210_discovery_publication_order/README.md — muutuse ja kaitsetehingu leping. publication-order-prepared-20261210.json jääb ajalooliseks ettevalmistuse tõendiks.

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
- Kasutaja nõustus otsingukeskse avalehega ning valikutega Kuulutused/Teenused/Töö. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb ka üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi, ühe korra koos eristuva tausta/märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Avalehe ümberkujundus, Uudised, piltidega teated, tutvustus, esiletõstmine, reklaamid, maksed, konto sulgemine ja salvestatud otsing jäävad järgmisteks eraldi töödeks.

## Keskkond

- Kinnitatud Maci /Users/taivo/selqiro main: 5bfe267543e269bf6ba9eb05d8eff7bb69c16cc3; tree 652c3142b2c0d9205f11ec48d8b94c654245f522. Sama origin/main commit ja täielik Git-puu loeti sõltumatult pärast raporti saabumist.
- Production https://selqiro.vercel.app. Kasutaja kuvatõmmis näitab 5bfe267 Ready / Production; kasutaja kinnitab parandatud järjestuse. Selles vastuvõtus teenuseühendust, võtmeid ega Storage’i ei muudeta.
- Vastuvõtudokumendid: work/avaldamisaja-vastuvott-20261210, alus 5bfe267. See haru ei ole uus rakenduse väljalase. Ettevalmistusharu ja suletud paigaldaja säilivad ajalooliste tõenditena.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
