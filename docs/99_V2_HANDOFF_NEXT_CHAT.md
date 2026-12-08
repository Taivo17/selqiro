<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 08.12.2026 Europe/Tallinn — 9ac2226 vastu võetud; töökaartide avaldajapildi lähtekoodipakett

## Praegune checkpoint

Teenuse piltide valmiduse pakett 9ac2226 on Maci raporti, täieliku Git-puu ja sama Ready / Production vaate ulatuses vastu võetud. Töökaartidel on teostatud 40-piksline avaldaja profiilipilt/logo. Sihitud test läbis 11/11 juhtu ning pakiraamistik 47/47 kontrolli. Väljastamine nõuab veel täpse lähtekaardiga seotud üleandmise ja värske build’i tõendeid; uut Maci jooksu ega Productionit siin ei kinnitata.

## Lähtekood ja tõendi piir

- **Ajalugu:** Enne töökaartide sammu seis säilib history/before-job-publisher-avatar-20261208-9ac2226/ all; varasem päevik säilib bait-baidilt. Eelnevad atomic WEB ja teenuse avaldamise parandused jäävad kehtima.
- **Avaldaja pilt:** JobCard kasutab olemasolevat employer.logo_url väärtust ja jagatud ProfileAvatar-it. 40 × 40 ring, logo tervikuna, neutraalne esitäht puuduva või laadimata pildi korral; pilt ja nimi on ühe töölingi sees.
- **Kasutaja tööjärjekord:** Teostada töökaartide profiilipilt, seejärel kaaluda väikest profiilipilti tavakuulutustel ja teenustel. Teenuse kiiruse uurimine ja selle järel tavakuulutuste lisamisaja ülevaatus jäävad eraldi jätkutööks.
- **Kinnitatud alus:** 9ac2226b46ec0355dce3be713fb68ca2b7845c72; puu 717ba799bc48d02531055338b8863a64bbd6e55a; 3133 lähtefaili. Uus tegelik Maci raport kinnitab 86/86 testi, build’i, commit/push’i ja SQL-rakendusi 0.
- **Laadimine:** Töökaart annab lazy/async vihjed. Uued valikulised ProfileAvatar props-id jätavad teiste kutsujate vaikeväärtused samaks. Uut kaardipõhist RPC-d, pildifaili ega pisipildi kodeerimist ei lisata.
- **Lähtepakett:** selqiro-too-avaldajapilt-20261208; scope job_publisher_avatar; üks SQL-ita --publish voog. Kontrollitakse täpset alust, kogu indexit/lähtepuud, sõltuvusi, kinnitatud remote’i ja seotud protsesse.
- **Selle sammu piir:** Töökaart ja jagatud avatari valikulised laadimisvihjed. Töö avalik API, SQL, avaldamine, teenuse ja tavakuulutuse kaardid ning sõltuvusleping säilivad.
- **Teenuse uus ajaraport:** 90,1694 s, published, 10 pilti; alguses valmis 3, töös 1, järjekorras 6. Pärast algust päise etapis 27,9009 s. Alametapid kattuvad; seadet ega kontrollitud kiirusevõitu raport ei tõenda.

## Tegelik kohalik katse

- 11/11 juhtu olemasolevast personal-jobs-client failist läbis, fail/cancelled/skipped/todo kõik 0 ning täielik lähtekaart oli testi alguses ja lõpus sama. Raamistik läbis 47/47 offline-kontrolli. Koostaja nõuab enne väljastamist eraldi edukat handoff’i ning värsket build’i; tõendid on ZIP-i proof/validation/ all.
- Olemasoleva personal-jobs-client testi kaardistsenaarium kontrollib avalikku parserit, eraisiku/ettevõtte pilti, keelatud URL-i asendust ja ühe töölingi säilimist. Sünteetiline renderdus ei kinnita pärisbrauseri pikslipaigutust.
- Eelmine paigaldus võeti vastu olemasoleva raporti abil, ilma selle uuendajat, rakendusteste, build’i või SQL-i uuesti käivitamata. Uue ajaraporti tegelik v2 parser võttis sisendi muutumatult vastu.
- Esimene sihitud katse leidis vanas editori SSR-stubis puuduva needsLocationReselection meetodi. Ainult puhta vormi testiseadistust täiendati; rakenduse koodi ega assertions-e selle vea tõttu ei muudetud. Algne tõend säilib eraldi.

## Production / kasutajaliides

- Viimane kinnitatud Production on 9ac2226, kasutaja 08.12.2026 ekraanipildil Ready 34s / Production / main. Uue töökaartide muudatuse commit ja avaldamine ootavad kasutaja Maci jooksu.
- Kasutaja varasemad edukad telefonis/arvutis avaldamised jäävad kehtima. Uus ajaraport on edukas published katse; galerii järjekord ei ole selles privaatses raportis tõendatud.

## Üks järgmine töö

Käivitada suletud töökaartide paketi üks Maci käsk HOSTED_PORTAL-i järgi ning saata selle jooksu raport ja sama commit’i Ready / Production. Vaadata olemasolevaid töökaarte telefonis/arvutis. Seejärel kaaluda 28–32-pikslist avaldajapilti tavakuulutuste ja teenuste nime kõrval. Teenuse varasemat testi ei korrata selle kujundussammu tõttu.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset 9ac2226 HEAD-i, kogu tööpuud/indexit, sõltuvusi ja kinnitatud remote’i. Tundmatu seis ei luba kirjutust ega automaatset uut jooksu. Eelmiste pakettide SQL-i ei korrata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi ainus Maci käsk.
- docs/architecture/job-publisher-avatar-20261208.md — kujundus, olemasolev pildiallikas ja järgmise sammu piir.
- docs/continuity/job-publisher-avatar-prepared-20261208.json — sammu alus ja kontrollide tõendid.
- docs/continuity/service-photo-readiness-accepted-20261208.json — 9ac2226 paigalduse vastuvõtt ja uus v2 ajaraport.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. V1 testsisu kõrvaldamine vajab täpset ID-de/ainuomaste failide loendit ning lõplikku kinnitust.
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
- V1 kasutajaliidese tugi lõpeb kasutaja otsusel. See ei anna sisu kustutamise luba ega luba lõhkuda V2 kasutuses olevaid jagatud funktsioone. Praegune muutus ei lisa uut mitme liikme ettevõttekonto süsteemi.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.

## Keskkond

- Maci viimane kinnitatud seis: /Users/taivo/selqiro, main, HEAD 9ac2226b46ec0355dce3be713fb68ca2b7845c72, origin https://github.com/Taivo17/selqiro.git. Uus lähtekoodipakett kontrollib tegelikku seisu enne kirjutust. Kohalik candidate ei ole Mac ega Production.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Praegune samm valmistab ette lähtekoodipakki. Maci paketis ei tehta SQL-i, Storage’i toiminguid, sõltuvuste paigaldamist ega uut pilveühendust. Kohalik eraldatud kontroll kasutab olemasoleva lock-faili sõltuvusi. Maci commit/push toimub kasutaja käivitatud kaitstud paketiga.
- Viimane kinnitatud SQL-rakendus on e6e1c38 paketi üks apply koos eraldi readback’iga olemasoleva projekti fikseeritud Management API rajal. SERVICE_ACCESS.json vanad CLI-kuupäevad on ajalugu, mitte uus login/repair/apply juhis.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
