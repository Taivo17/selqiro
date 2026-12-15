<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 15.12.2026 Europe/Tallinn — pildihoolduse koondpäring vastu võetud; taastatud lähtekoodi GitHubi salvestamine ja Uudiste teostus

## Praegune checkpoint

Minu ala lühivaated ja kustutamine 6f10bd2 on vastu võetud. Pildihoolduse koondpäringu eraldi SQL-parandus lõpetati Maci raporti järgi 14.12 kell 23:51 Tallinn: üks paigaldus, sõltumatu järelkontroll ja kolme aktiivse profiili edukas sisemine koondarvutus. Rakenduse main/Production jäi 6f10bd2 peale. 15.12 kasutaja lubas lähtekoodi GitHubi salvestada; ajutise töökausta kadumise järel taastati väljastatud paranduspakk Library ZIP-ist. Jätkub aktiivse profiili enda ja jälgitavate avaliku sisu Uudiste teostus.

## Lähtekood ja tõendi piir

- **Vastu võetud Production:** 6f10bd2e1a4e6058451f693d84cb0c373069a8fb; puu d2469e758f14ca37bb2cfdd7d27e1461291f172f. Varasem Maci paigaldus, GitHubi main ja kasutaja Ready / Production ning Minu ala kasutuskinnitus kattuvad.
- **SQL-paranduse lõpetatud raport:** SHA-256 f30c1147a3e2d849bf7922a021ee0fb43d554b81fa40eae7aa1afb39249ad3ee; database_installed_and_observed; 1 apply ja eraldi readback. Enne/pärast puhas sama main 6f10bd2; rakendust, Git-i ega Storage-baiti see jooks ei muutnud.
- **Taastatud väljastus:** selqiro-pildihoolduse-parandus-20261214.zip; SHA-256 0a6b6e0a69de541369cfc23c14a83c7e1dda6465fc57a7a25ed5fc332ccdbc1c. Released-failid säilivad bait-baidilt scripts/repairs/photo_cleanup_summary/released/ all; vana ZIP-i ega päevikut ei muudeta.
- **Tõendi piir:** Varasema ajutise töökausta kohalikud commit’id e53fedc/9f071f3 ja eraldi testifailid ei säilinud. Uus taastamiskontroll ei esine nende algsete native/runner-testidena. Privaatseid toorraporteid avalikku hoidlasse ei lisata; minimeeritud vastuvõtt ja uue taastamise tõend on eraldi failides.
- **GitHubi luba:** Kasutaja 15.12: „jätkame tööd. Luban githubi salvestada”. See lubab varasema paranduse lähtekoodi ja minimeeritud vastuvõtudokumendid olemasolevale arendusharule / PR #17 ning jätkata Uudiste ettevalmistusega. Maini uut paigaldust ei tuletata tööharu push’ist.

## Tegelik kohalik katse

- Minu ala 6f10bd2 lõpetatud Maci raporti 238 testi, handoff, värske build ning eraldi SQL-järelkontroll jäävad ajalooliselt vastu võetuks; neid ei korratud.
- SQL-paranduse raporti 43 juhitud käsku lõpetasid; signaale ei saadetud. Üks eelkontroll, üks apply ja üks järelkontroll on eraldi kviitungitega; eduka sisemise koondarvutuse kestused olid 4347, 121 ja 1996 ms.
- 15.12 taastamine kontrollib väljastatud pakendi räsid ja lõpetatud raporti rangeid kviitungeid ainult kohalikult. Täpne uus kontroll ning ajalooliste testide piir: proofs/photo-cleanup-summary-20261214/recovery-20261215.json.
- News sõltuvused on olemasoleva package-lock.json järgi paigaldatud eraldatud Linuxi töökoopias. Uudiste funktsiooni teostus, sihitud katsed ja build on järgmine töö; News ei ole praegu paigaldatud.

## Production / kasutajaliides

- 6f10bd2 on viimane kasutaja ja GitHubi järgi kinnitatud main / Ready / Production. SQL-koondparandus ei vaja uut rakenduse deployment’i.
- Vaata kõiki / Vaata vähem ja nelja sisuliigi kustutamine on kasutaja töölaua katses kinnitatud. Selle vastuvõtu piire ei laiendata telefoni ega füüsilise Storage-koristuse kontrolliks.
- Pildihoolduse uuem kuvatõmmis näitab edukat HTTP 200 autentimist ning SOURCE/terminal claim’i no_work tulemust. Attention-banneri pending=3 ja blocked=1 on eraldi koristusjärjekorra seis; see ei tõenda kolme aegunud kuulutuse ega vana pildi põhjust.
- Kasutaja kustutab vana testisisu ise. Vana sisu migratsiooni ega automaatset masskustutust ei tehta. Järjekorra täpne klassifikatsioon jääb avamiseelseks piiratud tööks; Uudiste ehitamist see ei peata.

## Üks järgmine töö

Salvesta taastatud SQL-parandus ja vastuvõtt olemasolevale tööharule ning uuenda PR #17. Seejärel ehita esimene päris Uudiste vaade: aktiivne profiil + tema jälgitavad, tavakuulutused/hobusepakkumised ja teated avaldaja kaupa, neli kuulutuse eelvaadet ning eraldi teade. Sama perioodi laiendus ja tagasitee seotakse serveri fikseeritud avaldamispiiriga; uue paigalduse käsk väljastatakse alles valmis kontrollitud paketiga. Kasutajal pole praegu vana käsku vaja korrata.

**Peatumisel:** Säilita valmis ZIP-id, kasutaja muudatused ja lõpetatud päevikud. Ära korda vastu võetud SQL-parandust, rakenduse teste ega build’i ilma uue konkreetse põhjuseta. Ära nimeta kadunud kohalikke teste taastatuks ega tööharu push’i Productioniks. Uudiste uus lähtekood, native/HTTP/kasutuskatse, Maci paigaldus ja tegelik deployment on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/photo-cleanup-summary-accepted-20261214.json — lõpetatud SQL-paranduse minimeeritud vastuvõtt.
- docs/continuity/proofs/photo-cleanup-summary-20261214/recovery-20261215.json — uue taastamise kontroll ja tõendipiirid.
- docs/continuity/HOSTED_PORTAL.md — käesolev jätk; vana paranduskäsku ei korrata.
- docs/architecture/photo-maintenance-backlog-20261214.md — pending/blocked ja vana testisisu erinevus.
- docs/architecture/profile-announcements-and-own-news-20261212.md ning followed-news-grouping-20261124.md — Uudiste ulatus ja koondamine.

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
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine 22a9e04 ja teadete paigaldus 3c92d96 on vastu võetud oma tõendiulatuses; pisipildigalerii 3b8b444 on 13.12 vastu võetud; loetavus a95f83b on 13.12 paigaldatud; Minu ala haldus 6f10bd2 on 14.12 oma tõendiulatuses vastu võetud; pildihoolduse koondpäringu SQL-parandus on 14.12 raporti järgi vastu võetud; järgneb Uudiste teostus.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0, tootenäidiste ploki eemaldamine 1dacd60 ning aktiivse profiili jälgimine 22a9e04 on vastu võetud. Piltidega teated 3c92d96 on paigaldatud. Minu ala lühivaade ja kustutamine 6f10bd2 on vastu võetud. Edasi päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine, sealhulgas eraldi pildihoolduse järjekorra klassifikatsioon.
- 13.12 kasutaja soov: Minu ala näitab alguses kuni viis kirjet ja lubab iga sisu kustutada haldusreast. Teenuse, töö ja hobuse kustutamine on eraldi pöördumatu seis, mitte Peatatud/Müüdud/Suletud ümbernimetus. Kustutamise valib ja kinnitab kasutaja; paigaldaja ise sisu ei kustuta.

## Keskkond

- Kasutaja Maci olemasoleva Selqiro projekti viimases lõpetatud raportis oli puhas main 6f10bd2 ning kontrollitud remote https://github.com/Taivo17/selqiro.git. Uue Maci kirjutuse eel tuleb tegelik seis uuesti lugeda; vastuvõtt seda ei asenda.
- Olemasolev Supabase projekt ja CLI 2.117.0 pin säilivad. Salajasi keskkonnafaile ei kopeerita raportisse; uusi teenuseid, kontosüsteemi ega pilvebaasi ei looda.
- Privaatne lõpetatud SQL-paranduse raport ja ZIP taastati Library-st eraldatud töökoopiasse. Need ei ole Maci praeguse tööpuu uus kontroll; enne tulevast Maci kirjutust tuleb haru/HEAD/tööpuu/index/remote uuesti kontrollida.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
