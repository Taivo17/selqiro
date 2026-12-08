<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 08.12.2026 Europe/Tallinn — c7d6496 vastu võetud; hobuse piltide kiirendus

## Praegune checkpoint

Hobuse ajamõõtmise c7d6496 tegelik Maci paigaldus, sama commit’i Ready / Production ning telefoni ja arvuti mõõtmised on vastu võetud. Kasutaja tellis serveri korduvate pöördumiste vähendamise ja fotode kohaliku ettevalmistuse enne Avalda vajutamist. Käesolev uus pakett vajab eraldi tegelikku Maci jooksu ja järelmõõtmist.

## Lähtekood ja tõendi piir

- **Ajalugu:** docs/continuity/history/before-horse-performance-20261208-c7d6496 säilitab kolm eelmist seisufaili. Varasemad lõpetatud uuendajad ei ole uued käivitamisjuhised.
- **Kinnitatud alus:** c7d649665922f346b37e68bc4f714cf8ebd75236; puu b5650581794605c6183a5004e09a1f1f54482bff; 3225 faili. Maci 186/186 testi, handoff, build ja commit/push ning sõltumatu vastuvõtt 28/28. Ajastuse pakett tegi 0 SQL-päringut.
- **Klient:** Hobuse loomise fotode kohalik ettevalmistus toimub valiku järel; Avalda seob muutumatu valiku, töötlusretsepti ja räsi. Loomise režiimide järjekorrad jagavad ühe aktiivse pilditöötluse piiri. Konto/režiimi/valiku vahetus ei taaskasuta aegunud tööd.
- **Lähtepakett:** selqiro-hobuse-kiirendus-20261208; scope horse_publication_performance. Kaks eraldi kontrollitud osa, üks terviklik rakenduspakett.
- **Mõõtmine:** Hobuse telefoniraport 67,0664 s; arvuti kuvatõmmised 70,2174 s; kümme fotot. Klõpsuhetkel polnud ühtegi ette valmistatud. Telefonis ettevalmistus 16,0948 s ja kinnitamine 31,5843 s, arvutis 2,5426 s ja 44,9244 s. Üksikkatsed ei määra lubatavat kiirusevõitu.
- **Server:** Ainult hosted hobuse pilditöötlus valib olemasoleva atomic-v1 WEB-finaliseerimise, atomic-v1 SOURCE-kinnituse/töötlusõiguse ja acknowledged-v1 failiosa kviitungi. Taastumise ja ebaselge saatmise ListParts-kontroll säilib.
- **Töökindlus:** SOURCE/WEB tegelike baitide kontroll, õigused, EE/poliitika, pildijärjekord, katkestusest taastamine, korduse piirid ja salvestatud hobuse tagasilugemine säilivad. Enne Avalda ei saadeta pilte serverisse.

## Tegelik kohalik katse

- Väljastamine nõuab täpse lähtepuu sihitud kliendi/serveri teste, eraldi PostgreSQL-i kontrolli, üleandmise kooskõla, värsket Next build’i ja uuendaja piiratud raamistikuteste. Tulemused ja räsid on paketi proof/validation all.
- Uus kandidaat põhineb kontrollitud c7d6496 puul ja tegelikul Git-objektil. Varasemaid Maci uuendajaid ja SQL-i ei korratud. Kohalikud sünteetilised katsed ei ole päris Production-kasutuskatse.
- Kohalik pärisbrauseri katse jäi käivitamata, sest testikeskkonnas puudub Chromiumi käivitusfail. Brauseri pildikoodeki läbimist ega telefoni/arvuti kasutuskatset ei väideta; need kinnitatakse uue paigalduse järel.

## Production / kasutajaliides

- c7d6496 on kasutaja kuvatõmmisel Ready 38s / Production. 38 s on deployment, mitte kuulutuse avaldamisaeg. Mõlema seadme hobuse avaldamise tulemus oli kinnitatud.
- Uue kiirenduse tegelik Maci jooks, kaks värsket täpset ainult lugemise andmebaasikontrolli, sama uue commit’i Ready / Production ja telefoni/arvuti järelmõõtmine on ootel. Uut SQL-i ei rakendata.

## Üks järgmine töö

Käivitada uus hobuse kiirenduse pakett HOSTED_PORTAL-i käsuga. Saata jooksu JSON ja sama uue commit’i Ready / Production; seejärel võrreldavad kümne fotoga hobuse ajaraportid telefonist ja arvutist.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset c7d6496 HEAD-i, kogu tööpuu/indexi/sõltuvuste vastavust, kinnitatud remote’i ning värsket täpset andmebaasi lugemiskontrolli. Puuduvat andmebaasivõimet ei parandata automaatselt. Ebaselget jooksu ei korrata pimesi.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi ainus Maci käsk.
- docs/architecture/horse-publication-performance-20261208.md — muudatuse ulatus ja kaitsete säilimine.
- docs/continuity/horse-performance-prepared-20261208.json — väljastamise leping.
- docs/continuity/horse-timing-accepted-20261208.json — c7d6496 ja mõõtmiste vastuvõtt.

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

- Viimane tegelik Maci seis raportist: 08.12.2026 kell 19.48 Europe/Tallinn, /Users/taivo/selqiro, puhas main, c7d6496; origin https://github.com/Taivo17/selqiro.git. Uuendaja kontrollib uut tegelikku seisu enne kirjutust.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2 säilivad. Kaks kontrolli on ainult lugemiseks; rakendamiste arv 0.
- Sõltuvusi, SQL-lähtefaile, teenusepakkuja seadistust, teiste sisutüüpide serverirežiime ega kontoandmeid ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
