<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 14.12.2026 Europe/Tallinn — Minu ala haldus 6f10bd2 Productionis vastu võetud; eraldi pildihoolduse 503 uurimine

## Praegune checkpoint

Minu ala lühivaated ja kuulutuste, teenuste, tööde ning teadete kustutamine on commit’il 6f10bd2 vastu võetud. Lõpetatud Maci raport, sõltumatu SQL-järelkontroll, GitHubi main ja kasutaja Ready / Production kuvatõmmis kattuvad. Kasutaja kinnitas Vaata kõiki / Vaata vähem ning kustutamise toimimist. Kuulutuste all juba enne kustutamist nähtav pildihoolduse HTTP 503 on eraldi uuritav tõrge.

## Lähtekood ja tõendi piir

- **Vastu võetud Production:** 6f10bd2e1a4e6058451f693d84cb0c373069a8fb; puu d2469e758f14ca37bb2cfdd7d27e1461291f172f; ainus vanem a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26. GitHubi main ja kasutaja Ready 56s / Production / main kuvatõmmis kattuvad; PR #16 on ühendatud.
- **Lõpetatud Maci paigaldus:** 14.12 kell 10:08:32 Tallinn lõpetatud raport, SHA-256 8d5a0336e362b8d5a47cdf4ffd39a54c3e3a8bd41a322471d8abf13f1f7ec021. stage=complete, last_stop=null, push=verified; lõpuhetkel puhas main. See ei ole Maci praeguse seisu uus lugemine.
- **Väljastuse seos:** Väljastatud selqiro-minu-ala-haldus-20261213 manifesti SHA-256 a5e3fe2c78113a50f56888a521554375da7ce2b29cd7b3522cb1fd6065e55f5b on raporti täielikust manifestist uuesti arvutatud. Väljastatud pakki ega päevikut ei muudeta.
- **Kasutustee vastuvõtt:** Kasutaja 14.12 kinnitus: „Vaata kõiki, vaata vähem töötab, kustutamine toimib”. Töölaua kuvatõmmised näitavad nelja sisuliigi nimelist kinnitust ja eemaldatud kirje järelvaadet. Täpne ulatus on my-area-management-accepted-20261214.json failis.
- **Eraldi avatud tõrge:** Pildihoolduse algseisulugemine kuvab service_unavailable / stage=unknown / HTTP 503. Banner on kuvatõmmisel enne kustutamise kinnitamist; see ei ole tõend kustutamise nurjumisest ega pildifailide lõppkoristuse õnnestumisest.
- **Valmis diagnostika:** selqiro-pildihoolduse-kontroll-20261214.zip; SHA-256 451b3ce703ac584d5745c400b6a7c3a390a83b276338a9763b90fcb3a72baf8c. Uus eraldi pakk, vana väljastust ei muudeta. Üks piiratud READ ONLY päring; tegelik raport ootel.

## Tegelik kohalik katse

- Maci lõpetatud jooksus läbisid 238/238 rakenduse testi, handoff ja värske Next.js 16.4.6 build. Testid/build/üleandmine on seotud sama lähte- ja sõltuvusräsiga; 3715 build-faili väljundiräsid on kontrollitud.
- Üks SQL-kirjutuskatse järgnes eelkontrollile; eraldi ainult lugemise järelpäring kinnitas paigaldatud kataloogi enne üht main push’i. Kolm päringut on eraldi nonce’idega seotud sama olemasoleva teenusega.
- Raporti 333 juhitud käsku lõpetasid kinnitatud protsesside ja väljundvoogude sulgemisega; signaale ei saadetud. 28 exit 1 vastust on tühjad git_config otsingud, mitte paigalduse vead. Offline-vastuvõtuauditi 44 kontrolli läbisid.
- Ettevalmistuse 26 paigaldaja/pakendi, 43 native PostgreSQL 17.6 kontrollrühma ning kuue kohaliku HTTP kontrolli tõend säilib proofs/my-area-management-20261213/verification.json all. Neid ega lõpetatud Maci teste/build’i/SQL-i vastuvõtu dokumenteerimisel ei korratud.
- Uus ainult lugemise diagnostika läbis 38 native PostgreSQL 17.6 kontrolli, 8 sihitud puuduva funktsiooni kontrolli ja 29 Python-lugeja kontrolli. Väljastatav ZIP on 40 750 baiti; Macis/hosted-teenuses pole seda veel käivitatud. Tõend: proofs/photo-maintenance-diagnostic-20261214/verification.json.

## Production / kasutajaliides

- 6f10bd2 on 14.12 kasutaja kuvatõmmisel Ready 56s / Production / main. GitHubi main ja ühendatud PR #16 kinnitati eraldi; ainult eelvaate tulemusest Productionit ei tuletata.
- Vaata kõiki / Vaata vähem ja nelja sisuliigi kustutamine on kasutaja poolt töölaual kinnitatud. Kuulutusel ja teenusel avaneb kustutamine haldusmenüüst, tööl ja teatel otse haldusreast.
- Telefon, profiilivahetuse eraldatus, Loobu, vana muutmisvormi tõke ning füüsiline Storage’i lõppkoristus ei ole selle uue kasutuskinnitusega eraldi kontrollitud. Paigaldusraporti enda browser/Vercel väljad jäävad ajalooliselt NOT_CHECKED/READY_NOT_CHECKED.
- Eraldi pildihoolduse seisukontrolli 503 põhjus vajab täpset diagnostikat. Tegelik sisu kustutamine ja pildifailide hilisem lõppkoristus jäävad eri tulemusteks.

## Üks järgmine töö

Käivita Macis valmis selqiro-pildihoolduse-kontroll-20261214.zip üks ainult lugemise kontroll HOSTED_PORTAL.md käsuga ja saada selle uus JSON-raport. Päring kontrollib kataloogi, õigusi ning piiratud sisemist koondarvutust; brauseri/Verceli teed see ei jäljenda. 503 põhjus on veel kinnitamata. Lõpetatud Minu ala paigaldajat, rakendusteste, build’i ega andmebaasikirjutust ei korrata. Pärast tõrke lahendamist jätkub kokkulepitud Uudiste vaade.

**Peatumisel:** Säilita kasutaja muudatused ja lõpetatud paigalduse päevikud. Kustutamise kasutuskinnitust ei tühistata eraldi algseisulugemise 503 tõttu. Teadmata põhjust ei asendata oletusega ega parandata pimesi SQL-i või Storage’i kirjutusega. Vana paigaldajat ei korrata; uus diagnostika jääb täpselt piiratud lugemiseks. Pärast iga sisulist tõendit uuenda seisukirjet ja sellest genereeritud üleandmist.

## Loe ainult vajalikku

- docs/continuity/my-area-management-accepted-20261214.json — paigalduse, Productioni ja kasutuskinnituse tõendid ning eraldi 503 piir.
- docs/continuity/HOSTED_PORTAL.md — käesolev jätk; vana paigaldus on lõpetatud.
- docs/continuity/proofs/photo-maintenance-diagnostic-20261214/verification.json — uue lugemispaki kontrollid ja räside seos.
- docs/architecture/my-area-management-20261213.md — kustutamise, piltide ja taastumise leping.
- docs/continuity/proofs/my-area-management-20261213/verification.json — säilivad ettevalmistuse kontrollid.
- docs/architecture/profile-announcements-and-own-news-20261212.md — järgnev Uudiste tooteetapp.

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
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine 22a9e04 ja teadete paigaldus 3c92d96 on vastu võetud oma tõendiulatuses; pisipildigalerii 3b8b444 on 13.12 vastu võetud; loetavus a95f83b on 13.12 paigaldatud; Minu ala haldus 6f10bd2 on 14.12 oma tõendiulatuses vastu võetud; enne Uudiseid uuritakse eraldi pildihoolduse 503 tõrget.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0, tootenäidiste ploki eemaldamine 1dacd60 ning aktiivse profiili jälgimine 22a9e04 on vastu võetud. Piltidega teated 3c92d96 on paigaldatud. Minu ala lühivaade ja kustutamine 6f10bd2 on vastu võetud. Edasi pildihoolduse 503 lahendamine → päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine.
- 13.12 kasutaja soov: Minu ala näitab alguses kuni viis kirjet ja lubab iga sisu kustutada haldusreast. Teenuse, töö ja hobuse kustutamine on eraldi pöördumatu seis, mitte Peatatud/Müüdud/Suletud ümbernimetus. Kustutamise valib ja kinnitab kasutaja; paigaldaja ise sisu ei kustuta.

## Keskkond

- Kasutaja Maci olemasoleva Selqiro projekti viimases lõpetatud raportis oli puhas main 6f10bd2 ning kontrollitud remote https://github.com/Taivo17/selqiro.git. Uue Maci kirjutuse eel tuleb tegelik seis uuesti lugeda; vastuvõtt seda ei asenda.
- Olemasolev Supabase projekt ja CLI 2.117.0 pin säilivad. Salajasi keskkonnafaile ei kopeerita raportisse; uusi teenuseid, kontosüsteemi ega pilvebaasi ei looda.
- Algne lõpetatud paigaldusraport ja kõik varasemad päevikud säilivad. Uus diagnostika peab väljastama oma täpse privaatse Downloads-raporti ja valima Finderis selle faili; vana raportit ei nimetata uueks jooksuks.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
