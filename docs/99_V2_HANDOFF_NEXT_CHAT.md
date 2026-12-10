<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — profiili püsiv tutvustus kohalikult kontrollitud

## Praegune checkpoint

Profiili valikuline püsiv tutvustus on esimese sidusa rakendussammuna valmis ja kohalikult kontrollitud. Senine bio kuvatakse ühe jaotisena; tühja teksti korral jaotist ei ole. Näidisteated ja toiminguta päisenupud on eemaldatud. Paigaldatud Production on endiselt vastu võetud main 972c021; uue paketi Maci jooks ja kasutajakinnitus on ootel.

## Lähtekood ja tõendi piir

- **Jätkamisluba:** Kasutaja teeme järgmise ja varasem avaldamisluba kehtivad. Jälgimine, piltidega teated ja päris Uudised ei ole selle paketi osa; nende audit ja järgmine leping on kirjas.
- **Muudatus:** Kolm profiili kuvafaili; olemasoleva bio salvestus, 2000 märgi piir, tühjendamine, identiteedi/revisjoni ning asukoha leping säilivad. Kahe olemasoleva testi fixture/label viidi praeguse kujuga kooskõlla; sõltuvusi ega skeemi ei muudeta.
- **Paigaldatud alus:** main 972c021c26c332b3d08ba605c35f44ec1d139197, tree a599ea20f4de39227800d5f6bac081947e5e3cc3, 3599 faili; riigivaate taastumine on kasutaja kinnitatud.
- **Tõendi piir:** 92 olemasolevat Node-testi, 11 tegelike komponentide piiratud sünteetilist UI-juhtumit ja värske ehitus; päris konto ega Productioni tutvustuse salvestamist pole selles keskkonnas tehtud.
- **Tööharu:** work/profiili-tutvustus-20261210; sisaldab ka eelmise asukohaparanduse vastuvõtudokumente. Paigalduspaki alus on tegelik main 972c021, mitte hilisem dokumentatsiooniharu.

## Tegelik kohalik katse

- 92/92 testi läbisid viies olemasolevas profiili, asukoha, ettevõtte aadressipunkti ja avaliku lugemise/map komplektis. Vana render-fixture puudus kordus ka alusel 972c021 ning parandati ainult fixture andmetes.
- 11/11 piiratud UI-juhtumit: üks tutvustus, tühi/null/whitespace, EN/ET, tekstina HTML, reavahed, 2000 märki ja 320/390/1280 px. Olemasoleva sünteetilise salvestuse järel säilisid tutvustus ja asukoht.
- Next.js 16.4.6 värske build läbis, 68 teed, build BsfvPOS_jScWbSi_OvNK0; kasutati sünteetilisi build-sätteid. Tõend: proofs/profile-introduction-20261210/verification.json.
- Lint ei lisanud leide: redaktori muutmata ridadel 22–23 on samad üheksa react-hooks/refs teadet nagu paigaldatud alusel. Täielikku puhast lint-tulemust ei väideta.

## Production / kasutajaliides

- Paigaldatud ja vastu võetud: 972c021 asukohavälja tühjendamine ning 00bdfb9 kohe kuulutustesse avanemine; varasemad fotode, mustandite, järjestuse ja telefoni asukoha vastuvõtud säilivad.
- Uue tutvustuse Maci --publish jooks, sellele vastav Ready / Production ning kasutaja päris profiilikatse on ootel. Kohalikku või Preview kontrolli ei nimetata Productioni kinnituseks.

## Üks järgmine töö

Paigalda selqiro-profiili-tutvustus-20261210.zip olemasoleva Maci --publish töövooga; võta vastu sama jooksu raport, täpse commit’i Ready / Production ja üks tutvustuse muutmise/avaliku kuva katse. Seejärel jätka jälgimise serverilepinguga: enne uusi kirjutusi loe auditidokumendi piiratud värske kataloog. Tööjärjekord: tutvustus → jälgimine → piltidega teated ja päris Uudised.

**Peatumisel:** Säilita eelmine paigaldus, väljastatud paketid ja päevikud. Uue paketi ootamatu alus, osaline jooks või ebakindel tulemus peatab selle sama raportiga; ära lähtesta päevikuid ega korda oletuslikku kirjutust. Jälgimist ei ehitata vana pimedalt ümberlülitava RPC ega kogu jälgimisnimekirja brauserisse laadimise peale.

## Loe ainult vajalikku

- docs/continuity/profile-introduction-prepared-20261210.json ja proofs/profile-introduction-20261210/verification.json — uus piiratud väljalase ja tõendid.
- docs/continuity/HOSTED_PORTAL.md — pakett, käsk ja päris kasutajakatse.
- docs/architecture/profile-introduction-following-audit-20261210.md — olemasolev tutvustuse leping, jälgimise kitsas kataloog ja järgmine teostus.
- docs/continuity/PRODUCT_WORK_QUEUE.md — kokkulepitud tootejärjekord.
- docs/continuity/clear-location-accepted-20261210.json ning proofs/clear-location-installation-audit-20261210.json — paigaldatud alus ja varasem vastuvõtt.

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
- Kasutaja toetab valikulist püsivat tutvustust ja piltidega teateid, uusim ees ning vanemad piiratud lehekülgedena. Töökindluse/asukoha vastuvõtu järel algas tutvustuse etapp. Jälgimine, piltidega teated, päris Uudised, esiletõstmine, reklaamid, konto sulgemine ja maksed on edasine töö.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine on 00bdfb9 ning asukohavälja tühjendamisel riigivaate taastumine on 972c021 alusel oma tõendiulatuses vastu võetud. Järgmine tooteetapp on tutvustus, jälgimine, piltidega teated ja päris Uudised; järgnevad esiletõstmine, reklaamid ning avamiseelne lõpetamine. Salvestatud otsing jääb hilisemaks tööks.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro, kinnitatud main 972c021c26c332b3d08ba605c35f44ec1d139197. Uus pakett kontrollib täielikku allikapuud ja olemasolevaid sõltuvusi.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post jäävad avamiseelsesse etappi.
- Uus samm muudab ainult kuvakoodi, olemasolevate testide sobivust ja tööjärge; andmebaasi, Storage’i, autentimist ega sõltuvusi ei paigalda.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
