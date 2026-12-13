<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 13.12.2026 Europe/Tallinn — galerii vastu võetud; teadete loetavuse parandus

## Praegune checkpoint

Teadete pisipildid ja galerii 3b8b444 on Maci lõpetatud raporti, GitHubi main-puu, sama commit’i Ready / Production kuvatõmmise ning kasutaja kinnituse järgi vastu võetud. Uus eraldi parandus eristab teadete roosaka tausta töö sinisest, lisab pika teksti avamise ja näitab poolelioleva foto üleslaadimise juures edenemist. Uue muudatuse kohalikud testid ja build on läbitud; järgmine samm on uue paki käivitamine Macis. Production on veel 3b8b444.

## Lähtekood ja tõendi piir

- **Paigaldatud Production:** main 3b8b44432ec798912f04593b110615999787e270; puu da0885d4392232bcf37561a7ec690b79952e5980. Maci push ja GitHubi main kattuvad; kasutaja kuvatõmmisel Ready 33s / Production.
- **Maci lõpetatud jätk:** 13.12 09:29:41 UTC raport: complete, push verified, 43 varasemat testi ja handoff säilisid, üks värske build läbis koos kahe sama projekti sõltuvuslingiga. Algne päevik säilis; SQL/Storage/sõltuvuste kirjutusi ei tehtud.
- **Uus lähtekood:** work/teadete-loetavus-20261213 algab otse paigaldatud 3b8b444 commit’ist. Sisaldab kolme kasutaja palutud esitlusparandust, uut paigaldajat ning varasema eduka jätkamise lähtekoodi cc7780b baitide säilitamist. Uue kandidaadi täpne räsi seotakse väljastatava ZIP-i manifestis ja PR-is.
- **Kasutaja tähelepanek:** Teated ja pisipildist galerii avanevad, pildid salvestuvad. Töö/teadete toonid olid liiga lähedased, pikk tekst liiga kõrge ning pooleliolev pilt näitas enneaegset kinnitamata tulemuse hoiatust.
- **Järgmine tooteetapp:** Pärast selle paranduse paigaldust ja lühikest kasutuskatset jätkub aktiivse profiili enda ning tema jälgitavate profiilide avalik Uudiste voog.

## Tegelik kohalik katse

- Uue paranduse 78/78 sihitud rakenduse kontrolli läbisid: teksti avamine, avalik kaart, fotode pooleliolev päring ja tegelik tõrge, omaniku seos, avalik lugemine, transport ning galerii/pildilaadimine.
- Värske Next.js 16.4.6 build ja TypeScript läbisid; 980 rakenduse sisendi räsi säilisid. Kümne muudetud TS/TSX faili sihitud ESLint läbis. Koostamisel kasutati sünteetilisi build-only Supabase väärtusi, pilve kirjutusi ei tehtud.
- Uue paigaldaja 23/23 kontrollrühma läbisid päris ajutiste Git-hoidlate, lukkude, päevikute ja raportitega. Rakenduse käsud olid runner’i kontrollides simuleeritud; see pole Maci käivituse tõend.
- Brauserikatse ei käivitunud: kohalik Chromiumi binaar puudub ja selle allalaadimine tagastas HTTP 403. Uue versiooni arvuti/telefoni kasutus on järgmine eraldi tõend. Täpsed kontrollid ja piirid: docs/continuity/proofs/announcement-readability-20261213/verification.json.

## Production / kasutajaliides

- Production/main 3b8b444 on vastu võetud. Teate lisamine ning pisipildist fotogalerii avamine on kasutaja sõnaselgelt kinnitatud.
- Uue roosaka tooni, teksti avamise ja foto edenemisteate paigaldust ega kasutamist ei ole veel kinnitatud. Käesolev lähtekood ja kohalik kontroll ei tõenda uut Productioni avaldamist.
- Foto üleslaadimise unknown olek enne vastust takistab korduskirjutust; uus esitlus eristab selles olekus käimasolevat upload/check faasi tegelikust uncertain tulemusest. Serveri salvestus, õigused, pildid ja taastamine säilivad.
- Uut mustandi taasavamise, profiilivahetuse või telefoni avaldamise katset ei järeldata ainult olemasoleva galerii ja salvestumise kinnitusest.

## Üks järgmine töö

Paki uus selqiro-teadete-loetavus-20261213.zip Downloads-kausta ja käivita tavapärases Selqiro terminalis python3 -I -B "$HOME/Downloads/selqiro-teadete-loetavus-20261213/uuenda.py" --publish. Saada selle käivituse SAADA SEE FAIL real nimetatud JSON. Seejärel sama commit’i Ready / Production ja lühike kontroll: eristuv taust, kogu teksti avamine/sulgemine ning piltide lisamine edenemisteatega.

**Peatumisel:** Säilita varasemad pakid, päevikud ja kasutaja muudatused. Uus paigaldaja nõuab main-haru täpset paigaldatud lähteversiooni või sama kandidaati, puhast tööpuud/indexit ja kinnitatud remote’i. Build’i suhtelised sõltuvuslingid on lubatud ainult sama kontrollitud node_modules sisse. Ebaselget build’i või push’i ei korrata pimesi. Lahknevus peatab ilma reset’i, force-push’i, kustutuse või SQL-ita.

## Loe ainult vajalikku

- docs/continuity/announcement-presentation-accepted-20261213.json — lõpetatud jätkamise ning galerii vastuvõtt.
- docs/architecture/announcement-readability-20261213.md — värv, teksti avamine ja foto edenemisteade.
- scripts/releases/announcement_readability/README.txt — uus üks käivituskäsk.
- docs/continuity/proofs/announcement-readability-20261213/verification.json — kontrollide täpne ulatus.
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

- Kasutaja Mac: olemasolev ~/selqiro, lõpetatud raportis main 3b8b444; järgmine käsk kontrollib värsket tegelikku seisu enne kirjutusi.
- GitHubi main ja kasutaja Ready / Production kuvatõmmis kattuvad 3b8b444 commit’iga. Uus tööharu on work/teadete-loetavus-20261213.
- Uue paranduse paigaldaja kasutab eraldi päevikut. Varem väljastatud ZIP-e ja päevikuid ei muudeta. Andmebaasi, Storage’i, sõltuvuste ega keskkonnaseadete muudatusi pole.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
