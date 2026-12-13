<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 13.12.2026 Europe/Tallinn — loetavuse Maci build’i tulemus kinnitamata; eraldi jätk

## Praegune checkpoint

Loetavuse parandus a95f83b on Maci main-harus rakendatud ning 78 testi ja tööüleandmise kontroll läbisid. 10:58 UTC käivitus peatus LOCAL_ERROR-ga build’i protsessi käsitlemisel; build’i lõpptulemust ega cleanup’i ei salvestatud. Push ei alanud; GitHubi main ja viimane vastu võetud Production on 3b8b444. Eraldi jätk säilitab varasemad tõendid ning kontrollib ühe uue build’i enne sama a95f83b avaldamist.

## Lähtekood ja tõendi piir

- **Paigaldatud Production:** Vastu võetud 3b8b44432ec798912f04593b110615999787e270; puu da0885d4392232bcf37561a7ec690b79952e5980. GitHubi main on 13.12 eraldi lugemise järgi endiselt sama.
- **Maci peatunud loetavus:** 13.12 10:58 UTC raport 75f5bec991c528fd68676ec02d296b0d01cbd201267c28cc31a99912da15d175: main a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26, 78 testi ning handoff läbitud; build’i lõpptulemus teadmata, push not_run.
- **Rakenduse kandidaat:** a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26; puu e9e4869da5e82a6723400ffb87ecec2645ca2e77. PR #14 jääb selle commit’i ülevaateks. Jätk ei paigalda uut rakenduse koodi ega muuda selle puu dokumente.
- **Jätkamise lähtekood:** Eraldi work/teadete-loetavuse-jatk-20261213: muutumatu vana runtime, olemasoleva põhjalikuma protsessijälgimise kasutus, täpse vana raporti lugemine, praeguste seotud protsesside kontroll ja üks uus build. Jätku runtime-puu seotakse ZIP-i manifestis.
- **Järgmine tooteetapp:** Pärast sama a95f83b Ready / Production kinnitust ja lühikest kasutuskatset jätkub aktiivse profiili enda ning tema jälgitavate profiilide avalik Uudiste voog.

## Tegelik kohalik katse

- Macis läbisid 78/78 rakenduse testi ja genereeritud handoff’i kontroll. Tõend seob sama lähtepuu, Node’i binaari, sõltuvused ja keskkonnafailide metaandmed. Jätk taaskasutab neid ainult sisendite täpse võrdsuse korral.
- Algne build’i kirje jäi running / cleanup pending olekusse. Sellel puudub exit-kood, väljundi räsi ja build-väljundite tõend. Kaks eraldi veasüstimise katset kordasid sellist raportikuju; need ei tuvasta Maci algset erindit.
- Rakenduse varasem arenduskeskkonna Next.js 16.4.6 build, TypeScript ja sihitud lint läbisid a95f83b jaoks. Rakenduse lähtekoodi selle jätku tõttu ei muudeta ega rakenduse teste arenduskeskkonnas uuesti korrata.
- Jätku 44/44 sihitud kontrollrühma läbisid: 18 protsessi/runtime’i, 15 töövoo/Giti/päeviku ja 11 pakendi kontrolli. Päris Linuxi alamprotsessid/Git kasutavad testis Linuxi ps-adapterit; Next build ja Darwin cwd-vaatlused on fixture’id. Python 3.9 süntaks ja tegeliku saadetud raporti valideerimine läbisid. Täpne ulatus: docs/continuity/proofs/announcement-readability-continuation-20261213/verification.json. Uus päris Maci build ja avaldamine on veel kinnitamata.

## Production / kasutajaliides

- Production/main 3b8b444 on vastu võetud. Teate lisamine ning pisipildist fotogalerii avamine on kasutaja sõnaselgelt kinnitatud.
- a95f83b värvi, teksti avamise ja foto edenemisteate rakenduse lähtekood on Macis olemas, kuid build’i lõpetamine, main push ja uus Production ei ole kinnitatud. PR #14 Verceli eelvaate success ei tõenda Productioni avaldamist.
- Foto üleslaadimise unknown olek enne vastust takistab korduskirjutust; uus esitlus eristab selles olekus käimasolevat upload/check faasi tegelikust uncertain tulemusest. Serveri salvestus, õigused, pildid ja taastamine säilivad.
- Uut mustandi taasavamise, profiilivahetuse või telefoni avaldamise katset ei järeldata ainult olemasoleva galerii ja salvestumise kinnitusest.

## Üks järgmine töö

Paki uus selqiro-teadete-loetavuse-jatk-20261213.zip Downloads-kausta ja käivita tavapärases Selqiro terminalis python3 -I -B "$HOME/Downloads/selqiro-teadete-loetavuse-jatk-20261213/jatka.py" --publish. Saada selle käivituse SAADA SEE FAIL real nimetatud JSON. Vana uuenda.py käsku ei korrata. Seejärel sama a95f83b Ready / Production ja tooni, teksti avamise ning piltide edenemise kontroll.

**Peatumisel:** Säilita vanad ZIP-id, päevikud ja kasutaja muudatused. Ajaloolise build’i PID-i ei kasutata signaali sihtmärgina ega märgita tagantjärele lõpetatuks. Jätk nõuab praegust seotud runtime’i puudumise vaatlust, täpset a95f83b lähtepuud/indexit ja varasemaid sisendeid. Pooleli või ebaselge praegune protsess, muutunud sisend, uus kinnitamata build/push või kirjutusviga peatab. Teadmata build’i korduskäivitamine vajab uut eraldi otsust; vana runner’it ei korrata.

## Loe ainult vajalikku

- docs/continuity/announcement-readability-stopped-20261213.json — täpne peatunud raport ja tõendipiirid.
- scripts/releases/announcement_readability_continue/README.txt — üks uus jätkamiskäsk.
- docs/architecture/announcement-readability-continuation-20261213.md — ajaloolise teadmata tulemuse ja praeguste protsessivaatluste eristus.
- docs/continuity/proofs/announcement-readability-continuation-20261213/verification.json — jätkamise kontrollide ulatus.
- docs/architecture/announcement-readability-20261213.md — muutumatu rakenduse parandus.
- docs/architecture/profile-announcements-and-own-news-20261212.md — järgnev Uudiste etapp.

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
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine 22a9e04 ja teadete paigaldus 3c92d96 on vastu võetud oma tõendiulatuses; pisipildigalerii 3b8b444 on 13.12 vastu võetud; loetavuse täpsustus eelneb koondatud Uudistele.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0, tootenäidiste ploki eemaldamine 1dacd60 ning aktiivse profiili jälgimine 22a9e04 on vastu võetud. Piltidega teated 3c92d96 on paigaldatud. Edasi teadete loetavuse täpsustus → päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac: olemasolev ~/selqiro; peatunud raportis main a95f83b, puu e9e4869da5e82a6723400ffb87ecec2645ca2e77, 3943 lähtefaili. Uus jätk kontrollib värsket tegelikku seisu ja sisendeid.
- GitHubi main on eraldi lugemise järgi 3b8b444. Rakenduse PR #14 ja work/teadete-loetavus-20261213 jäävad a95f83b peale. Jätkamise lähtekood on eraldi work/teadete-loetavuse-jatk-20261213 harus.
- Algne loetavuse ZIP ja selle päevik jäävad muutmata. Uus iseseisev pakk kasutab uut päevikut; vanu allalaaditud pakikaustu pole vaja. SQL-i, Storage’i, sõltuvusi ega keskkonnaseadeid ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
