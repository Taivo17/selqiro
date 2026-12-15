<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 15.12.2026 Europe/Tallinn — Uudiste kontrollitud kandidaat, Maci paigaldus ja tegelik kasutus ootel

## Praegune checkpoint

Uudiste esimene päris vaade on ette valmistatud: aktiivse profiili enda ja tema jälgitavate avalikud tavakuulutused, hobusepakkumised ning teated avaldaja kaupa. Lähtekood ja uus paigaldaja on kontrollitud; Maci SQL-paigaldus, main-push ning Ready / Production ja päris kasutus on järgmised tõendid. Pildihoolduse juba paigaldatud paranduse taastatud allikas/vastuvõtt on GitHubis e02cd3c / PR #17. Praegune rakenduse Production on endiselt 6f10bd2.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** 6f10bd2e1a4e6058451f693d84cb0c373069a8fb; puu d2469e758f14ca37bb2cfdd7d27e1461291f172f. Maci raport, GitHubi main ja kasutaja Ready / Production ning Minu ala kinnitus kattuvad.
- **Taastatud parandus:** e02cd3cc95cc022d9d52bcf90db3eaccbe5a2ca6, puu a7d3020d7e2e87c0538449e0c0ff61ae76b5b50d; work/minu-ala-vastuvott-20261214 ja draft-PR #17. Released-failid säilitavad Library ZIP-i baidid; kadunud varasemaid kohalikke teste ei väideta taastatuks.
- **Uudiste kandidaat:** work/uudised-20261215; üks otsene parent on paigaldatud 6f10bd2. Pakendi manifest seob täpse commit’i, puu, 50 testi ja kontrollitud SQL-i. Varasem paranduse/vastuvõtu allikas on kandidaadi puus kaasas; sama vana SQL-i ei käivitata.
- **Uudiste tõend:** docs/continuity/proofs/profile-news-20261215/verification.json; rakenduse, native SQL-i, väljalaske ja runneri piirid on eraldi. Uued SQL-kataloogi räsid on supabase/releases/profile-news-v1/expected-contract.json-is.
- **GitHubi luba:** Kasutaja 15.12: „jätkame tööd. Luban githubi salvestada”. Lähtekoodi, testide ja minimeeritud tööjärje salvestamise luba ei küsita uuesti. Tööharu avaldamine ei tõenda Productioni.

## Tegelik kohalik katse

- Uudiste 50/50 rakenduse sihitud kontrolli läbisid täpsetel seitsmel paigaldaja testiteel; tüübikontroll ja värske Next.js 16.4.6 build läbisid. Build sisaldab 76 rakendusteed, sealhulgas /v2/news ja /api/v2/news.
- Native PostgreSQL 17.6: 14 käitumisrühma, sealhulgas tegelik hiline COMMIT, algne backfill, märgiga bigint-ID lehekülg ning päris SQL-vastuste TypeScript-parsimine. 1200 jälgitava profiili sünteetilise katse täpne aeg on tõendifailis; see pole Productioni võimekuse tõend.
- Viis native väljalaskerühma kontrollivad ühe kirjutuse tehingut, eraldi järelpäringut ja täpset kataloogi. Uue paigaldaja 29 offline-kontrolli läbisid; Maci ega päris pilvepaigaldust need ei asenda.
- Brauseri kontrollrakendus kompileerus, kuid Chromiumi binaar puudub ja tavaline allalaadimine peatus puhverserveri HTTP 403-ga. Päris brauseri/telefoni News-katset ei väideta; selle kontroll on pärast paigaldust.
- Varasema Minu ala ja lõpetatud SQL-koondparanduse vastuvõtud säilivad. Vana paigaldajat, vana rakenduse teste ega vanu SQL-kirjutusi ei korratud.

## Production / kasutajaliides

- 15.12 eraldi GitHubi lugemisel on main 6f10bd2. Uudiste tööharu, lokaalsed kontrollid ja eelvaate build ei tähenda uut Productioni ega hosted SQL-paigaldust.
- Minu ala Vaata kõiki / Vaata vähem ja nelja sisuliigi kustutamine on kasutaja töölaual kinnitatud. Telefoni ja füüsilise Storage-koristuse tulemust sellest ei tuletata.
- Pildihoolduse SQL-koondparandus on 14.12 lõpetatud raporti ja sõltumatu järelpäringu järgi vastu võetud; rakendus jäi samaks. pending=3 / blocked=1 / no_work on eraldi koristusjärjekorra seis.
- Kasutaja kustutab vana testisisu ise. Selle migratsiooni ega masskustutust ei tehta. Järjekorra klassifikatsioon jääb avamiseelseks piiratud tööks.

## Üks järgmine töö

Käivita väljastatud uus selqiro-uudised-20261215 pakk Downloads-kaustast: python3 -I -B "$HOME/Downloads/selqiro-uudised-20261215/uuenda.py" --publish. Saada SAADA SEE FAIL real nimetatud JSON. See kontrollib tegelikku Maci lähteversiooni/tööpuud, teeb uue kandidaadi testid/build’i, ühe kontrollitud SQL-paigalduse ja eraldi readback’i enne sama commit’i main-push’i. Seejärel kinnita sama Ready / Production ning oma/jälgitavate sisu, profiilivahetus, periood/laiendus/tagasitee ja telefon.

**Peatumisel:** Säilita valmis ZIP-id, kasutaja muudatused ja päevikud. Ebaselget SQL-kirjutust ega push’i ei korrata; uus käsk kasutab kinnitamiseks eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Uus kandidaat, Maci paigaldus ning tegelik deployment/kasutus on eraldi tõendid. Vanade testide või paigaldajate kordamine vajab uut konkreetset põhjust.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — Uudiste uue pakendi üks käsk ja kasutuskontroll.
- docs/continuity/proofs/profile-news-20261215/verification.json — täpsed kontrollid ja tõendipiirid.
- docs/architecture/profile-news-20261215.md — Uudiste sisu, õigused, järjestus, fikseeritud periood ja jõudluse piir.
- docs/continuity/photo-cleanup-summary-accepted-20261214.json ja proofs/photo-cleanup-summary-20261214/recovery-20261215.json — varasema paigalduse vastuvõtt ja taastamine.
- docs/architecture/photo-maintenance-backlog-20261214.md — eraldi pending/blocked järjekorra töö.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- 09.12.2026 kasutaja otsus: V1 esimese versiooni säilitamine pole vajalik. Kõik senised sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole enam nõue. See asendab varasema testisisu säilitamise ja kustutusele lisakinnituse nõude. V2 tööks vajalikud kontod, Auth, identiteedid ning jagatud teenused säilivad; vastu võetud V1 sulgemine ei tühjendanud andmebaasi. Konto sulgemise/taastamise iseteenindus jääb eraldi tööks.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Varasemad galerii, konto-pildi, asukoha, valuuta/seisukorra ning avaldamise tööd jäävad oma vastuvõtufailide tõendiulatuses kinnitatuks. Vana testisisu säilitamise osas kehtib 09.12.2026 kasutaja otsus.
- 12.12.2026 kasutaja täpsustus: Uudised koondab aktiivse profiili enda avaldatud avaliku sisu ja tema jälgitavate profiilide sisu. Teisi sama konto profiile vaikimisi ei liideta, enda jälgimist ei looda ning sama kaart esineb ühe korra. Mustandid jäävad Minu alasse. Uus kuulutus, muutmine/pikendamine ja eraldi teade ei ole automaatselt sama uus sündmus.
- Uudiste lahendus peab olema serveris piiratud ja indekseeritud lehekülgedega. Kogu jälgimisnimekirja või kogu voo brauserisse laadimine ei ole uue V2 lahenduse alus. Suurt samaaegsust ei loeta tõendatuks väikese kasutustee ega ühe kliendi sünteetilise katse põhjal.
- 15.12 Uudiste teostusvalik: neli kuulutuse eelvaadet ja eraldi teade avaldaja kohta; alguses fikseeritud 168 tundi, vanemad perioodid sama alguspiiri järgi. See ei lisa loetuks märkimist ega lase suurel kuulutuste hulgal teadet välja tõrjuda.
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
- Kinnitatud tootejärjekord: päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine, sealhulgas eraldi pildihoolduse järjekorra klassifikatsioon. Täpne järjekord on PRODUCT_WORK_QUEUE.md-s.
- 13.12 kasutaja soov: Minu ala näitab alguses kuni viis kirjet ja lubab iga sisu kustutada haldusreast. Teenuse, töö ja hobuse kustutamine on eraldi pöördumatu seis, mitte Peatatud/Müüdud/Suletud ümbernimetus. Kustutamise valib ja kinnitab kasutaja; paigaldaja ise sisu ei kustuta.

## Keskkond

- Kasutaja Maci olemasoleva Selqiro projekti viimases lõpetatud raportis oli puhas main 6f10bd2 ning kontrollitud remote https://github.com/Taivo17/selqiro.git. Uue Maci kirjutuse eel tuleb tegelik seis uuesti lugeda; vastuvõtt seda ei asenda.
- Olemasolev Supabase projekt ja CLI 2.117.0 pin säilivad. Salajasi keskkonnafaile ei kopeerita raportisse; uusi teenuseid, kontosüsteemi ega pilvebaasi ei looda.
- Privaatne lõpetatud SQL-paranduse raport ja ZIP taastati Library-st eraldatud töökoopiasse. Need ei ole Maci praeguse tööpuu uus kontroll; enne tulevast Maci kirjutust tuleb haru/HEAD/tööpuu/index/remote uuesti kontrollida.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
