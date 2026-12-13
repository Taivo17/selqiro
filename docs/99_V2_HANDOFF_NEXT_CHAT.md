<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 13.12.2026 Europe/Tallinn — a95f83b Production vastu võetud; Minu ala halduse täiendus

## Praegune checkpoint

Teadete loetavuse jätk a95f83b on raporti ja Ready / Productioni järgi vastu võetud. Minu ala lühivaated ning kuulutuste, teenuste, tööde ja teadete kustutamine on uue eraldi väljalaskena ette valmistatud ja kontrollitud. Arvesse on võetud ka vanema avaldamisviisiga arvulisi kuulutusi. Uue paketi tegelik Maci käivitus, andmebaasiosa ja Production on veel kinnitamata.

## Lähtekood ja tõendi piir

- **Vastu võetud Production:** a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26; puu e9e4869da5e82a6723400ffb87ecec2645ca2e77. 13.12 uus lõpetatud raport ning sama commit’i Ready 31s / Production kattuvad.
- **Lõpetatud jätk:** Raport 90a006a930c09a56c7adf997edbde3cba700ae225e1c512190bcd2ccc9a7b329: 78 varasemat testi ja handoff säilisid, üks uus build läbis, push verified. Vana LOCAL_ERROR jooksu ei korrata.
- **Praegune arendusharu:** work/minu-ala-haldus-20261213 lähtub täpsest a95f83b commit’ist. Kaasa tulevad varem avaldatud 660e6bb jätkamise runtime’i ja tõendite 24 lähtefaili; vana pakki ei muudeta.
- **Uus kasutajasoov:** Minu ala teenused, tööd ja teated alguses kuni viis kirjet; Vaata kõiki / Näita vähem. Kustuta samas haldusreas, üks nimeline kinnitus, aktiivne profiil ja serveri omanikukontroll.
- **Väljastuse seos:** Uue ZIP-i manifest seob täpse ühe vanemaga kandidaat-commit’i, lähtepuu, sihitud testide arvu, küpsed protsessijälgimise moodulid ning SQL-i räsid. Paigaldaja ei kustuta kasutaja sisu.

## Tegelik kohalik katse

- Uue muudatuse 238/238 sihitud rakenduse testi, 26/26 paigaldaja/pakendi kontrolli ja 43/43 native PostgreSQL 17.6 kontrollrühma läbisid. Täpne ulatus ning lähteräsid on docs/continuity/proofs/my-area-management-20261213/verification.json ja tests/my-area-management/sql/proof/native-proof.json failides.
- Värske Next.js 16.4.6 build koos TypeScriptiga läbis. Arenduskeskkonna build kasutas eraldi mittesalajast .invalid teenuseaadressi; päris teenusesse sisenemist sellega ei tõendata. Kuus tegeliku kohaliku HTTP serveri lehe-/marsruudikontrolli läbisid. Chromiumi binaari puudumisel sisselogitud brauserikatset ei tehtud.
- SQL-katsed kasutavad tegelikke säilitatud rakendusfunktsioone ja eraldatud PostgreSQL-i; Auth-kontod ning teenuse metaandmed on kohalikud fixture’id. Kontrollitud on õigused, CAS, kviitungi taastamine, üheaegsed päringud, vana pildikirjutus ja ID korduskasutus, FK-dega seotud vestluste säilimine ning täpne paigaldamise eel-/järelkontroll.
- Muutunud 37 TS/TSX faili lint ei leidnud uusi vigu; kuulutuste jaotise kaks varasemat kategooria-efekti viga ja kaks varasemat img-hoiatust on eraldi dokumenteeritud. Uus pakk kasutab varasemas Maci jätkus kinnitatud viit protsessijälgimise moodulit muutmata kujul.

## Production / kasutajaliides

- a95f83b on kasutaja kuvatõmmisel Ready / Production. Roosakas Värske info, Näita kogu teksti ja pisipildid on nähtavad. Pisipildist galerii avamine oli juba 3b8b444 juures kasutaja kinnitatud.
- Uue Minu ala lühivaate ja kustutamise kasutusteed ei ole veel Productionis kinnitatud. Verceli eelvaate build üksi ei kinnita andmebaasiosa valmisolekut.
- Paigaldaja teeb vajalikud testid ja build’i, ühe piiratud andmebaasimuudatuse ning eraldi ainult lugemise järelkontrolli; main push järgneb kinnitatud SQL-tulemusele.
- Pärast uut Ready / Productionit kontrollib kasutaja Vaata kõiki / Näita vähem, Loobu, ühe enda testkirje kustutamise iga sisuliigi juures ning profiilivahetuse eraldatuse.

## Üks järgmine töö

Kasuta uut selqiro-minu-ala-haldus-20261213.zip pakki ja üht HOSTED_PORTAL.md käsku: python3 -I -B "$HOME/Downloads/selqiro-minu-ala-haldus-20261213/uuenda.py" --publish. Saada selle käivituse SAADA SEE FAIL real nimetatud JSON ning sama commit’i Ready / Production kinnitus. Varasemaid teadete paigaldajaid ei korrata.

**Peatumisel:** Säilita kasutaja muudatused ja vanad päevikud. Uus paigaldus nõuab puhast kinnitatud main-haru, täpset a95f83b lähteversiooni või sama paketi juba kontrollitud kandidaati ja kinnitatud remote’i. Andmebaasi tundmatu lähteseis peatab enne kirjutust. Ebaselget SQL-kirjutust ega push’i ei korrata automaatselt; lubatud on ainult eraldi tulemuse lugemine. Värske tõendita build’i, faili või protsessi tulemust ei oletata.

## Loe ainult vajalikku

- docs/continuity/announcement-readability-accepted-20261213.json — lõpetatud Maci raporti ja Productioni vastuvõtt.
- docs/architecture/my-area-management-20261213.md — lühivaate, kustutamise, piltide ja taastumise leping.
- scripts/releases/my_area_management/README.txt — üks praegune paigalduskäsk.
- docs/continuity/proofs/my-area-management-20261213/verification.json — uue lähtekoodi kontrollide täpne ulatus.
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
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine 22a9e04 ja teadete paigaldus 3c92d96 on vastu võetud oma tõendiulatuses; pisipildigalerii 3b8b444 on 13.12 vastu võetud; loetavus a95f83b on 13.12 paigaldatud; Minu ala halduse täiendus eelneb koondatud Uudistele.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0, tootenäidiste ploki eemaldamine 1dacd60 ning aktiivse profiili jälgimine 22a9e04 on vastu võetud. Piltidega teated 3c92d96 on paigaldatud. Edasi Minu ala lühivaade ja kustutamine → päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine.
- 13.12 kasutaja soov: Minu ala näitab alguses kuni viis kirjet ja lubab iga sisu kustutada haldusreast. Teenuse, töö ja hobuse kustutamine on eraldi pöördumatu seis, mitte Peatatud/Müüdud/Suletud ümbernimetus. Kustutamise valib ja kinnitab kasutaja; paigaldaja ise sisu ei kustuta.

## Keskkond

- Kasutaja Mac: olemasolev ~/selqiro; lõpetatud raportis puhas main a95f83b. Uus paigaldaja kontrollib tegelikku haru, HEAD-i, tööpuud/indexit ja remote’i enne lähtekoodi kirjutamist.
- Olemasolev Supabase projekt ja CLI 2.117.0 pin säilivad. Salajasi keskkonnafaile ei kopeerita raportisse; uusi teenuseid, kontosüsteemi ega pilvebaasi ei looda.
- Uus paketipäevik ja raport on eraldi; vanu allalaaditud pakikaustu pole vaja. Lõpus luuakse unikaalne privaatne Downloads-koopia ja Finder valib just selle faili.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
