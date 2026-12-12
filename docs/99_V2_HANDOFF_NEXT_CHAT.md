<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 12.12.2026 Europe/Tallinn — kujunduse Maci build läbis; järelkontrolli jätkamine

## Praegune checkpoint

Teadete kujundus 3b8b444 on Maci main-harus; 43 testi ja tööüleandmise kontroll läbisid. Värske build lõpetas exit 0, kuid järelkontroll peatus EXTERNAL_INPUT_SYMLINK_REFUSED juures enne väljundite räsitõendi salvestamist ja push’i. Production/main jääb 3c92d96. Eraldi jätk säilitab algsed tõendid, kontrollib Next.js-i sõltuvuslinke ja teeb ühe uue build’i enne sama rakenduse commit’i avaldamist.

## Lähtekood ja tõendi piir

- **Paigaldatud Production:** main 3c92d96da20f8f2a8963a6368a3402dcf8049e1a; varasem teadete SQL, Ready / Production ja teate lisamine on oma tõendiulatuses vastu võetud.
- **Maci lähtekood:** Uus raport kinnitab kohalikku main 3b8b44432ec798912f04593b110615999787e270, puud da0885d4392232bcf37561a7ec690b79952e5980, puhtaid faile ja 43 läbitud testi. push_attempted=false.
- **Peatunud käivitus:** announcement-presentation-build-stop-20261212.json seob täpse raporti a472a3d9449c70eeaca7e5b79a484f9eb1bdc3798bf7530639f6deef4a2c850a; algseid pakke ja päevikuid ei muudeta.
- **Jätkamise lähtekood:** work/teadete-kujunduse-jatk-20261212 sisaldab uut eraldi runner’it ja tööjärge. Algne work/teadete-vaade-20261212 jääb täpselt commit’ile 3b8b444. Jätk avaldab sama rakenduse commit’i, mitte runner’i tööharu.
- **Järgmine tooteetapp:** Pärast kujunduse Ready / Production ja tegelikku pisipiltide/nuppude katset jätkub aktiivse profiili enda ning tema jälgitavate profiilide avalik Uudiste voog.

## Tegelik kohalik katse

- Kasutaja uue Maci raporti 43/43 sihitud testi ja genereeritud tööüleandmise kontroll on läbitud; build-käsk lõpetas exit 0 ning kõik 150 käsuprotsessi on lõpetatuks kinnitatud. Build’i väljundite räsitõend ja build-check kirje puuduvad.
- Sama kontrolli viga korrati olemasoleva kohaliku Next.js build’i väljunditel: .next/node_modules sisaldab sharp’i ja @aws-sdk/client-s3 suhtelisi linke sama projekti node_modules-kausta. Maci raport ei nimeta konkreetset tõrjutud linki; jätk kontrollib seetõttu esmalt kõiki algseid sisendeid muutmata range kontrolliga.
- Uue väljundikontrolli 25/25 failisüsteemikatset läbisid. Olemasoleva kohaliku build’i lugemine kinnitas 1695 faili, 1978 kirjet ja kaks lubatud sõltuvuslinki; rakenduse teste ega build’i siin ei korratud.
- Jätkamise 9/9 kontrollrühma läbisid päris ajutiste Git-hoidlate, lukkude, päevikute ja raportifailidega. Uus build on nendes katsetes käsupiiril simuleeritud; kordusel säilivad tõendid ja ebaselge push kinnitatakse lugemisega. Täpne tõend: tests/announcement-presentation-continue-proof.json. Kõik uued Python-failid läbivad Python 3.9 süntaksikontrolli.
- Päris Maci jätkamine, uus main push, Verceli Ready / Production ja uus kujunduse kasutuskatse on eraldi järgmised tõendid.

## Production / kasutajaliides

- Production/main on 3c92d96; piltidega teadete algne paigaldus ja lisamine on kinnitatud.
- Kujunduse 3b8b444 on Macis olemas, kuid 15:01 UTC raport kinnitab push_attempted=false. Selle versiooni Preview build läbis varem; Preview ei tõenda Productioni avaldamist.
- Uus jätk ei tee andmebaasi, Storage’i, lähtekoodi, sõltuvuste ega keskkonnaseadete muudatusi. Kontrollitud sama commit saadetakse main-harusse alles pärast tõendatud build’i.
- Varasemad jälgimise ja teadete vastuvõtud säilivad oma tõendiulatuses; mustandi taasavamist, profiilivahetust ja telefoni kasutust ei järeldata üksnes teate lisamise kinnitusest.

## Üks järgmine töö

Käivita Macis uus selqiro-teadete-kujunduse-jatk-20261212/jatka.py --publish. Jätk loeb täpselt peatunud algset päevikut, säilitab 43 testi ja tööüleandmise kontrolli ning teeb ühe uue build’i koos parandatud sõltuvuslinkide kontrolliga. Seejärel sama rakenduse 3b8b444 täpne push, uus raport, Ready / Production ja pisipiltide/nuppude tegelik katse. Algset uuenda.py käsku selle peatuse järel ei korrata.

**Peatumisel:** Säilita algne ZIP, selle päevik ja kasutaja failid. Jätk seob täpse peatunud raporti ning nõuab samu lähtefaile, Giti indexit, Node’i, sõltuvusi ja keskkonnafailide metaandmeid. Ainult .next/node_modules all olevad suhtelised lingid sama kontrollitud projekti sõltuvustesse on lubatud. Ebaselget uut build’i või push’i ei korrata pimesi. Lahknevus peatab ilma reset’i, force-push’i, kustutuse või SQL-ita.

## Loe ainult vajalikku

- docs/continuity/announcement-presentation-build-stop-20261212.json — peatunud käivituse täpne tõend ja piir.
- docs/architecture/announcement-presentation-continuation-20261212.md — sõltuvuslinkide kontroll ja jätkamise leping.
- scripts/releases/announcement_presentation_continue/README.txt — uus üks käivituskäsk.
- tests/announcement-presentation-continue-proof.json — sihitud runner’i kontrollid; mitte Maci käivituse tõend.
- docs/architecture/profile-announcements-and-own-news-20261212.md — järgmine Uudiste etapp.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- 09.12.2026 kasutaja otsus: V1 esimese versiooni säilitamine pole vajalik. Kõik senised sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole enam nõue. See asendab varasema testisisu säilitamise ja kustutusele lisakinnituse nõude. V2 tööks vajalikud kontod, Auth, identiteedid ning jagatud teenused säilivad; vastu võetud V1 sulgemine ei tühjendanud andmebaasi. Konto sulgemise/taastamise iseteenindus jääb eraldi tööks.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. Testisisu säilitamise osas kehtib 09.12.2026 uus kasutaja otsus.
- 12.12.2026 kasutaja täpsustus: Uudised koondab aktiivse profiili enda avaldatud avaliku sisu ja tema jälgitavate profiilide sisu. Teisi sama konto profiile vaikimisi ei liideta, enda jälgimist ei looda ning sama kaart esineb ühe korra. Mustandid jäävad Minu alasse. Uus kuulutus, muutmine/pikendamine ja eraldi teade ei ole automaatselt sama uus sündmus.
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
- 300 s avalike piltide CDN-poliitika säilib. e8235d6 konto kontroll on origin’i kolmes hallatud pildiseoses rakendatud ja SQL readback’iga kinnitatud. Varem lubatud CDN-vastus võib püsida oma järelejäänud värskusaja; sama kirje aegumine, tegelik piiratud konto HTTP-katse, vana V1 otse-URL ja allalaaditud koopiad jäävad eraldi piirideks. 60 s otsingupoliitika peab arvestama vaataja blokeeringutega. Uue profiiliteate pilditee kasutab eraldi private, no-store vastust ja kontrollib avalikku seost ka serveri baidivahemälu korral.
- Tehinguliigi puudumine vanal V1/V2 kirjel jääb teadmata liigiks kuni omaniku selge valikuni. Olemasolevat avaldamise sisendit, päevikuid ega sõnumi ajaloolisi kaarte ei kirjutata ümber.
- Ostueelarve ei ole müügihind. Fikseeritud renditasu vajab tunni/päeva/nädala/kuu/aasta ühikut. Praegused täpsed valuutareeglid ja hobuste eraldi liigid säilivad.
- V1 kasutajaliidese teede sulgemine on 88f5518 alusel vastu võetud. V2 kasutuses olevaid jagatud API-sid ja andmebaasifunktsioone ei eemaldata nime v1 järgi. Vana UI sulgemine ja vana brauseri otsene andmebaasi/Storage ligipääs on eraldi kontrollid. Uut mitme liikme ettevõttekonto süsteemi ei lisata.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine 22a9e04 ja teadete paigaldus 3c92d96 on vastu võetud oma tõendiulatuses; teadete kujundusviimistlus eelneb koondatud Uudistele.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0, tootenäidiste ploki eemaldamine 1dacd60 ning aktiivse profiili jälgimine 22a9e04 on vastu võetud. Piltidega teated 3c92d96 on paigaldatud. Edasi teadete kujundus → päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac: olemasolev ~/selqiro; peatunud käivituse järgi main 3b8b444, puu da0885d4392232bcf37561a7ec690b79952e5980.
- GitHubi main ja Production: 3c92d96. Uut rakenduse commit’i ei looda ning algse rakenduse tööharu sihti ei nihutata.
- Jätk kasutab sama kontrollitud originaalabikoodi uut muutmata koopiat ja eraldi päevikukausta. Algse päeviku lukk võetakse ainult samaaegse käivitamise vältimiseks; vanu faile ei kirjutata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
