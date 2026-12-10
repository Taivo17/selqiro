<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — 87615f7 paigaldus ja olemasoleva hobusemustandi kahe fotoga avaldamine arvutis ning telefonis vastu võetud

## Praegune checkpoint

87615f7 Ready / Production ning olemasoleva hobusemustandi fotode lisamine ja avaldamine kahe pildiga arvutis ja telefonis on kinnitatud. Mustandi fotovaliku viga on selles kasutusulatuses lõpetatud. Kasutaja küsimuse koodiaudit kinnitas eraldi järjestusvea: avalik „Uuemad enne” kasutab hobuse mustandi created_at aega; published_at ja 90-päevane kehtivus algavad avaldamisest. Järjestuse parandust pole veel rakendatud.

## Lähtekood ja tõendi piir

- **Vastu võetud paigaldus:** Maci jooks 10.12.2026 kell 15:19:50–15:20:55 Tallinn lõpetas 26 faili paigalduse. Main 87615f785f1766c541ef74e641913456343acf48; tree 8e74bd70b7dd504efea54f747ad2136f21665054. Raporti SHA-256 3e805481246deb107142a343ea1c4f12fe2a55b2245c91406c775ce349122461. Täpne audit ja tõendi piir: docs/continuity/draft-photos-accepted-20261210.json.
- **Mustandi fotovalik:** Sama omaniku ajutine fookusekontroll säilitab lubatud failivaliku; omaniku, seansi või pakkumise muutus tühistab selle. Neli rakendusfaili on 87615f7 koosseisus. Kohalikud tõendid ja arhitektuur säilivad tests/horse-draft-photos/ ning docs/architecture/horse-draft-photo-selection-20261210.md all.
- **Avaldamisaja küsimus:** Aktiivne asukohaotsing võtab horse_offers.created_at väärtuse discovery_private.offers.sort_at väljale. Serveri esimene avaldamine kirjutab eraldi published_at ja active_until. Avalik otsingukaart kellaaega ei näita; omaniku Loodud tähendab õigesti mustandi loomist. Koodiaudit: docs/architecture/horse-publication-order-audit-20261210.md. Kasutaja kahe kirje kellaaegu ei loetud uuesti andmebaasist.
- **Ajalugu:** c3185be algpildi Storage-parandus ja uute kuulutuste lisamine arvutis/telefonis jäävad vastu võetuks. Allikas: source-repair-accepted-20261210.json. Väljastatud ZIP-i, varasemaid tõendeid ja päevikuid ei muudeta. Eelmise etapi käivitusjuhis säilib Git-commit’is 87615f7; see ei ole järgmine käsk.

## Tegelik kohalik katse

- Värske Maci raport kinnitab üheksa sihitud Node-testi, genereeritud üleandmise kontrolli ja build’i õnnestumist. Paigaldatud 26 faili, täielik lõplik lähtepuu/index ja push vastavad täpselt väljastatud paketile; sama commit ja tree loeti Gitist eraldi üle.
- Varem kontrollitud tegelike komponentide Chromium 9/9 ja vana koodi baseline säilivad muutmata tõendina. Selles katses olid Auth/DB vastused sünteetilised. Kaheksa paigaldajakatset olid isoleeritud; päris Maci õnnestumise tõend on uus raport.
- Selle vastuvõtu käigus tehti raporti, paketi ja lähtekoodi lugemine ning dokumentatsiooni kooskõlakontroll. Rakendustesti, build’i, teenusepäringut ega vana SQL-paigaldust ei korratud. Uusi rakenduse või SQL-i muudatusi ei tehtud.

## Production / kasutajaliides

- Kasutaja 10.12.2026 15:25:14 Tallinn kuvatõmmis näitab main 87615f7, Ready 23s ja sinist Production märget. Raporti enda READY_NOT_CHECKED ja NOT_CHECKED väärtused säilivad; kuvatõmmis ja kasutajakatse on eraldi tõendid.
- Kasutaja kinnitas olemasoleva „hobutest mustandi lisamine 2 pildiga” mustandi fotode lisamist ja avaldamist arvutis ning „Hobutest telefonis mustandist 2 pildiga” avaldamist telefonis. Avalikel kaartidel on põhipildid nähtavad; kummagi kahe foto õnnestumine põhineb kasutaja selgesõnalisel kinnitusel.
- Fotovaliku vastuvõtt katab need kaks kasutusteed. See ei ole kõigi brauserite, kümne foto ega kõigi identiteetide uus täielik katse. Uute kuulutuste varem õnnestunud lisamist ei ole vaja korrata.
- Avaliku „Uuemad enne” mustandiajast lähtuv järjestus on lähtekoodis kinnitatud ja veel parandamata. Paigaldatud fotovaliku parandus ei muutnud andmebaasi, Storage’i ega avaldamisaegade lepingut.

## Üks järgmine töö

Valmista ette sihitud avaliku uusimate järjestuse parandus: hobusekuulutuse sort_at peab lähtuma esimesest published_at ajast ning olemasolevad tuletatud otsinguread tuleb uuendada salvestatud avaldamisaegade põhjal. Kontrolli sama töö juures tavakuulutuse avaldamisaja allikat. Säilita algne created_at, hilisema muutmise ja pikendamise eristus ning kehtivusaeg. Järjestuse muudatus vajab oma kontrolle ja eraldi paigaldust; fotovaliku paketti ega juba õnnestunud mustandikatseid ei korrata.

**Peatumisel:** Fotovaliku töö on vastu võetud. Säilita väljastatud pakett, raportid, mustandid ja edukad kuulutused. Avaldamisaja koodiaudit ei ole uus live-andmebaasi lugemine ega paigaldus. Uue järjestusparanduse puhul peatu, kui tegelik lähte- või andmebaasiseis ei vasta kinnitatud alusele; ära suuna vana paigaldajat kordama.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — lõpetatud fotoparanduse seis; uut kasutajakäsku ei ole.
- docs/continuity/draft-photos-accepted-20261210.json — Maci raporti, paketi, Giti, kuvatõmmise ja kasutajakatse eraldi tõendid.
- docs/architecture/horse-publication-order-audit-20261210.md — kinnitatud järjestuse põhjus ja järgmise paranduse piir.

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

- Viimane kinnitatud Maci /Users/taivo/selqiro seis: main 87615f7, puhas lõplik tööpuu/index ja kinnitatud push. Selle vestluse read-only Git fetch kinnitas sama origin/main commit’i ja tree; hilisemaid Maci muudatusi see ei tõenda.
- Production https://selqiro.vercel.app. Fotovaliku paigaldaja teenuse/API/andmebaasi/Storage’i/Keychaini päringuloendurid on nullis. Teenuseid, kontosid, ühendusi ja sõltuvusi ei lisatud.
- Käesolev vastuvõtu- ja ajaauditi dokumentatsioon on eraldi docs-harus work/mustandi-vastuvott-20261210, alusel 87615f7. See ei ole uus Maci paigaldus ega uus Productioni rakendusversioon.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
