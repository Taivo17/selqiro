<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 08.12.2026 Europe/Tallinn — cd5de70 vastu võetud; teenuse piltide kinnitamise järgmine samm

## Praegune checkpoint

cd5de70 Maci paigaldus, täielik Git-puu ja sama commit’i Ready / Production on vastu võetud. Uus teenuse ajaraport kinnitab published 56,1598 s ning kasutaja märkas kiirenemist. Järgmine pakett ühendab kaks järjestikust andmebaasikõnet, säilitades nende kontrollid. Kohalikud 27 rakenduse, 37 PostgreSQLi ja 12 SQL-kviitungi kontrolli läbisid. Paketi väljastamine nõuab lisaks täpse lõpliku lähtepuuga build’i, raamistikukontrolle ja suletud tõendipaketti; uus Productioni paigaldus ja ajavõit ootavad kasutaja jooksu.

## Lähtekood ja tõendi piir

- **Ajalugu:** docs/continuity/history/before-service-source-claim-20261208-cd5de70/ säilitab eelmised kolm seisufaili; kogu varasem päevik säilib bait-baidilt.
- **Kinnitatud alus:** cd5de70a2f3add79028d8180c59f7fd64378b392; puu b5fda255a8619624d822cfbcdd813bc44de32c34; 3148 lähtefaili. Maci raport: 66/66 testi, build, üleandmine ja commit/push läbisid; SQL-rakendusi 0. Sõltumatu vastuvõtt 23/23.
- **Lähtepakett:** selqiro-teenuse-pildikinnitus-20261208; scope service_source_claim; maksimaalselt üks SQL-rakendus, eraldi readback ja alles seejärel commit/push.
- **Mõju ja piir:** Üks andmebaasi HTTP-päring pildi kohta vähem. Päris ajavõit on mõõtmata. Kvaliteet, räsi/baitide kontroll, taastamine, järjekord ning töötlemise piirmäär säilivad.
- **Parandus:** Üks additive service_role-only SECURITY INVOKER funktsioon seob tegelike SOURCE baitide kinnitamise ja olemasoleva WEB töötlemisõiguse. Service valib uue tee; tundmatu vastus ei käivita vana kirjutustee fallback’i.
- **Tegelik tulemus:** Kasutaja ütles „seekord oli laadimine kiirem“. Täpne uus v2 ajaraport: published 56,1598 s; 10 pilti, kõik 10 enne nupule vajutamist valmis. Piltide kinnitamine 33,6519 s; lõplik päring 0,7611 s.
- **Võrdluse piir:** 90,1694→56,1598 s on tegelike katsete võrdlus. Fotode maht ja valmidus erinesid; kogu 38% paranemist ei omistata eraldiseisvalt koodile. Päise täielik etapp 38,4892→0,927 s; kattuvaid ridu ei liideta.

## Tegelik kohalik katse

- Lõpliku muutumatu rakenduse lähtepuuga 27/27 sihitud katset läbisid. Eraldatud PostgreSQL 17.6 sünteetilises andmebaasis läbis 37/37 tehingu- ja õigustekatset; range SQL-kviitungi parser läbis 12/12. Väljastatav pakett seob need täpsete failiräsidega ning nõuab ka raamistiku, üleandmise ja värske lõpliku build’i tõendeid proof/ all. Päris avaldamisaega siin ei mõõdetud.
- cd5de70 vastuvõtuks loeti tegelikku raportit ja Git-objekte; selle uuendajat, rakendusteste, build’i ega SQL-i vastuvõtu pärast uuesti ei käivitatud.

## Production / kasutajaliides

- cd5de70 main on kasutaja kuvatõmmisel Ready 23s / Production; 23 s on deployment, mitte teenuse avaldamisaeg. Töökaartide profiilipildid on varasemalt kasutaja poolt heaks kiidetud.
- Uus SOURCE/claim koostamine on ettevalmistus. Tegelik uus SQL/readback, Maci commit/push, matching Vercel ja järgmine ajaraport järgnevad kasutaja käivitatud paketile.

## Üks järgmine töö

Käivitada suletud teenuse pildikinnituse pakett HOSTED_PORTAL-i käsuga. Saata selle jooksu raport, sama commit’i Ready / Production ja üks uus teenuse JSON-ajaraport võimaluse korral samade kümne fotoga. Võrrelda kogukestust ning piltide kinnitamist koos mahtude ja valmidusega. Seejärel vaadata tavakuulutuste lisamisaega.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset cd5de70 HEAD-i, kogu tööpuud/indexit, olemasolevaid sõltuvusi, kinnitatud remote’i ja täpset SQL-lepingut. Teadmata apply-tulemuse järel ainult eraldi lugemine; kordusrakendust ei lubata. Eelmiste pakettide SQL-i ei korrata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi ainus Maci käsk.
- docs/architecture/service-source-claim-20261208.md — mõõtmine, tehing ja taastamise piirid.
- docs/continuity/service-source-claim-prepared-20261208.json — lähtepaketi leping ja tõendid.
- docs/continuity/service-photo-header-reads-accepted-20261208.json — cd5de70 vastuvõtt ja ajavõrdluse ulatus.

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

- Maci viimane kinnitatud seis: /Users/taivo/selqiro, main, HEAD cd5de70a2f3add79028d8180c59f7fd64378b392, origin https://github.com/Taivo17/selqiro.git. Uus pakett kontrollib tegelikku seisu enne kirjutust. Kohalik kandidaat ei ole Mac ega Production.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Käesolev samm valmistab ette lähtekoodi ja ühe additive SQL-funktsiooni paketti. Kasutaja Macis kasutatakse olemasolevat kontrollitud ühendust; selles ettevalmistuses Productioni SQL-i ei tehta. Kohalik eraldatud PostgreSQL katse kasutab sünteetilisi andmeid. Projekti sõltuvusi ei muudeta.
- Viimane kinnitatud SQL-rakendus on e6e1c38 paketi üks apply koos eraldi readback’iga olemasoleva projekti fikseeritud Management API rajal. SERVICE_ACCESS.json vanad CLI-kuupäevad on ajalugu, mitte uus login/repair/apply juhis.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
