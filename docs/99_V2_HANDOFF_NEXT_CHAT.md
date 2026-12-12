<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 12.12.2026 Europe/Tallinn — V1 jälgimise lähtekoodikorrastus kontrollitud; kirjutusvaba Maci kataloogiraport ootel

## Praegune checkpoint

Profiili lihtsustamine main 1dacd60 on paigaldusraporti, täpse GitHubi puu ning kasutaja kuvatõmmiste alusel vastu võetud. Piiratud V1 jälgimise, varasema voo/navigatsiooni ja vanade aadresside lähtekoodikorrastus on kontrollitud: kümme kasutuseta faili eemaldatud, 83 sihitud testi, värske build ja kuus kohaliku HTTP kontrolli läbinud. Valmis on üks kirjutusvaba Maci kataloogipakett. Selle live-raport on järgmine sisend enne V2 jälgimise kirjutuslepingut; lähtekoodikorrastus ei ole veel Productioni paigaldatud.

## Lähtekood ja tõendi piir

- **Kasutaja suunis:** V1 jälgimine oli olemas. V2 töökindluse jaoks tuleb vana teostuse jäänused ja serverilepingu piirid läbi vaadata; uus V2 jälgimine ei tohi tugineda pimedale ümberlülitusele ega kogu jälgimisnimekirja brauserisse laadimisele.
- **Paigaldatud alus:** main 1dacd60d804ad59947a2abb4ccc723617a03bd96, tree a05568e846962d3d1e970433738017285cd1f577, 3629 faili. Profiili lihtsustamise vastuvõtt: docs/continuity/profile-simplification-accepted-20261212.json.
- **Praegune muudatus:** Eemaldatud on kümme kasutuseta lähtefaili: vana päis ja üheksast failist koosnev legacy discovery moodul. Vanade aadresside ja juursuunamise testid vastavad vastu võetud otse kuulutustesse avanemisele. Ulatus on jälgimine, varasem voog/navigatsioon ning vanad teed; kogu andmebaasi korrastatust ei väideta.
- **Tõendi piir:** Rakenduse, kataloogipäringu, parseri ja Maci lugeja kohalikud kontrollid läbisid. Live-kataloogi pole veel loetud; vanad SQL-definitsioonid ei tõenda praeguseid Production-õigusi. Uut V2 jälgimist, teadete avaldamist ega Uudiste kasutajaliidest selle tööga ei lisata.
- **Tööharu:** work/v1-jalgimise-korrastus-20261212; lähtekood on kontrollitud, kuid see korrastus ei ole veel Maci ega Productioni paigaldatud. Paigaldatud main on endiselt 1dacd60.
- **Varasem seis:** Eelmise väljalaske ettevalmistuse dokumendid säilivad main 1dacd60 Git-ajaloos. Ajaloolisi vastuvõtte, tõendeid, väljastatud pakette ja päevikuid ei kirjutata ümber.
- **Maci kataloogipakett:** selqiro-jalgimise-kontroll-20261212.zip sisaldab ühe kirjutusvaba lugeja 25 nimetatud funktsiooni ja 10 tabeli metaandmete jaoks; olemasolev CLI 2.117.0 on fikseeritud viie faili pin’iga. Käsk ja raporti tagastamine: docs/continuity/HOSTED_PORTAL.md.

## Tegelik kohalik katse

- Rakenduse 83/83 sihitud testi läbisid. Värske Next.js build läbis 68 teega, build ID udgkegLF_fW4r6tSP3_cD.
- Kuus tegeliku kohaliku HTTP serveri ümbersuunamise/404 kontrolli läbisid. Brauserikatset ei tehtud puuduva Chromiumi binaari tõttu; uut GUI-, mobiili- ega hydration-tõendit ei ole. See piir ei takista allika auditi ega kirjutusvaba kataloogipaketi jätkamist.
- Kataloogipäringu 14/14 kontrolli läbisid eraldatud native PostgreSQL 17.6 fixture’is. Need ei ole live Supabase’i õiguste ega rakendusridade katse.
- Parseri 21/21, Maci lugeja 17/17 ja paketi töövoo 8/8 kohalikku testi läbisid. Sünteetilised lugejakatsed ei käivitanud päris Maci CLI-d ega teenust.
- Käsud, tulemused ja piirid: docs/continuity/proofs/legacy-following-cleanup-20261212/verification.json. Profiili lihtsustamise varasem Maci vastuvõtt säilib eraldi failis profile-simplification-accepted-20261212.json.

## Production / kasutajaliides

- Paigaldatud ja vastu võetud: 1dacd60 tootenäidiste avaliku ploki eemaldamine; 9d893f0 tutvustuse nähtavus; 972c021 asukohavälja tühjendamine; 00bdfb9 kohe kuulutustesse avanemine. Fotode, mustandite, järjestuse ja telefoni asukoha varasemad vastuvõtud säilivad.
- 1dacd60 Maci raport, GitHubi main-puu ja kasutaja Ready 24s / Production kuvatõmmis kattuvad. Töölaua profiili kuvatõmmis kinnitab tekstipõhise Tutvustuse järel teenuseid ja tootenäidiste puudumist. Uut mobiili, ettevõtteprofiili ega salvestamise katset ei väideta.
- V1 jälgimise lähtekoodikorrastus ja Maci kataloogipakett on kohalikult kontrollitud. Uut rakenduse Maci paigaldust, live-andmebaasi kirjutust ega Production-paigaldust pole tehtud; kirjutusvaba kataloogiraport on veel ootel.

## Üks järgmine töö

Laadi selqiro-jalgimise-kontroll-20261212.zip alla, paki Downloads-kaustas lahti ja käivita HOSTED_PORTAL.md-s olev üks python3 -I -B loe_seis.py käsk. Saada sama jooksu SAADA SEE FAIL real näidatud uus raport. Värske piiratud live-kataloog tuleb üle vaadata enne V2 jälgimise migratsiooni või kirjutuslepingut; seejärel jätkub Jälgi / Lõpeta jälgimine → piltidega teated → päris Uudised.

**Peatumisel:** Säilita eelmine paigaldus, paketid ja päevikud; profiili lihtsustamise paigaldajat uuesti ei käivitata. Kataloogilugeja STOP korral saada sama jooksu raport või raporti puudumisel STOP-rida; ära korda oletuslikku päringut. Osaline, tundmatu või piirist suurem kataloogitulemus vajab ülevaatust enne V2 kirjutust. Jagatud API-d ei eemaldata üksnes v1 nime tõttu ega kasutata vana pimedat toggle-RPC-d uue lepingu asemel.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — valmis kirjutusvaba Maci paketi ainus käsk ja sama jooksu raporti tagastamine.
- docs/architecture/legacy-following-retirement-audit-20261212.md — V1 korrastuse ulatus, allikajäänused ja nimetatud live-kataloogi piir.
- docs/continuity/proofs/legacy-following-cleanup-20261212/verification.json — praeguse lähtekoodi, HTTP, SQL-i ja diagnostikapaketi kontrollid ning piirid.
- docs/continuity/profile-simplification-accepted-20261212.json — lõpetatud paigalduse ja töölaua profiili vastuvõtt.
- docs/architecture/profile-introduction-following-audit-20261210.md — varasem serverilepingu analüüs; mitte värske live-vaatlus.
- docs/architecture/profile-content-decision-20261211.md ja docs/continuity/PRODUCT_WORK_QUEUE.md — kinnitatud sisude jaotus ning edasine tööjärjekord.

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
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Selle kuvamuudatusega olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine, teated ja päris Uudised on edasine töö.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine on 00bdfb9, asukohavälja tühjendamisel riigivaate taastumine on 972c021, tutvustuse nähtavus on 9d893f0 ja tootenäidiste avaliku ploki eemaldamine on 1dacd60 alusel oma tõendiulatuses vastu võetud. Piiratud V1 lähtekoodikorrastus on kontrollitud; enne V2 jälgimist vajatakse valmis Maci lugeja värsket kirjutusvaba kataloogiraportit. Järgnevad piltidega teated ja päris Uudised, esiletõstmine, reklaamid ning avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro, vastu võetud main 1dacd60d804ad59947a2abb4ccc723617a03bd96 ja tree a05568e846962d3d1e970433738017285cd1f577.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post jäävad avamiseelsesse etappi.
- Käesolev etapp korrastab kasutuseta lähtekoodi ja seotud teste ning lisab piiratud kirjutusvaba kataloogilugeja. Live-andmebaasi õigusi, salvestatud kirjeid, pilte ega teenuse konfiguratsiooni sellega ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
