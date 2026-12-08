<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 08.12.2026 Europe/Tallinn — 4b95886 vastu võetud; teenuse pildipäiste lugemise parandus

## Praegune checkpoint

Töökaartide avaldajapildi paigaldus 4b95886 on Maci raporti ja täieliku Git-puu alusel vastu võetud; kasutaja kiitis nähtava tulemuse heaks. Teenuse pildipäiste lugemise parandus läbis 66/66 sihitud testi ja raamistik 47/47 kontrolli. Vana/uue lugeja viie testipildi tulemused olid bait-baidilt samad ning lugemisi jäi vähemaks. Väljastamine nõuab täpse lõpliku lähtepuu üleandmis- ja värske build’i tõendeid; telefoni ajavõit selgub pärast uue versiooni katset.

## Lähtekood ja tõendi piir

- **Ajalugu:** docs/continuity/history/before-service-photo-header-reads-20261208-4b95886/ säilitab eelmised kolm seisufaili; kogu varasem päevik säilib bait-baidilt.
- **Kinnitatud alus:** 4b958860a0f8f8c2a7043121f25cdbbc96c241fd; puu 1d2d03f683a462e4cf239bdf6e24d7dc6db6c797; 3140 lähtefaili. Maci raport: 11/11 testi, build, üleandmine ja commit/push läbisid; SQL-rakendusi 0.
- **Lähtepakett:** selqiro-teenuse-pildilugemine-20261208; scope service_photo_header_reads; üks SQL-ita --publish voog. Kontrollitakse täpset alust, kogu indexit/lähtepuud, olemasolevaid sõltuvusi ja kinnitatud remote’i.
- **Mõju ja piir:** Sama lugejat kasutavad teenused, tavakuulutused, sõnumi- ja profiilipildid. Pildi kvaliteet ja retsept, avaldamise protokoll, serveri kontroll ning SQL säilivad. Tavakuulutuse eraldi ajamõõtmine on hilisem töö.
- **Parandus:** Jagatud kohaliku JPEG/PNG/WebP päise lugeja piiratud ettelugemine. Senine loogiline 1 MiB ja 8192 segmendi piir, lisaks kokku kuni 64 KiB etteloetavaid baite faili kohta. Puhvri tulemus on täpne nullnihkega koopia.
- **Teenuse lähtekatse:** published 90,1694 s, 10 pilti; alguses valmis 3 / töös 1 / ootel 6. Ettevalmistuse lõpetamine 35,9119 s; päise etapp pärast algust 27,9009 s; piltide kinnitamine 30,3415 s; lõplik päring 0,7994 s. Ajad kattuvad.
- **Töökaartide vastuvõtt:** Kasutaja pildil on avaldaja ümarad profiilipildid ning tagasiside on „nii on väga hea“. See on tegeliku vaate kinnitus; eraldi uue commit’i Verceli olekut sellest ei tuletata.

## Tegelik kohalik katse

- Sihitud kontroll läbis 66/66 testi, katkestusi ja vahelejätmisi 0; raamistik 47/47. Viie tegeliku kohaliku Blob-pildi vana/uue lugeja võrdlus läbis: samad tulemuse baidid, JPEG 25→1, EXIF-PNG 9→1 ja EXIF-WebP 7→1 lugemist. See ei ole mõõdetud telefoni ajavõit. Väljastamine nõuab lõpliku lähtepuuga seotud üleandmise ja värske build’i tõendeid proof/validation/ all.
- Testivalik katab jagatud päise lugeja, listing/service piltide ettevalmistuse, ajamõõtmise ja profiilipildi sobituse. Tulemused ei asenda telefoni tegelikku ajaraportit.
- 4b95886 vastuvõtuks loeti olemasolevat raportit ja Git-objekte; selle uuendajat, rakendusteste, build’i ega SQL-i uuesti ei käivitatud.

## Production / kasutajaliides

- Kasutaja kinnitas töökaartide profiilipildid tegeliku vaate ja heakskiiduga. Maci raport ning remote Git kinnitavad 4b95886 commit/push’i. Uue commit’i eraldi Ready / Production ekraanipilti ei ole antud ega välja mõeldud.
- Käesolev pildilugemise parandus ootab uut kasutaja Maci jooksu ja järgnevat tegelikku teenuse ajaraportit. Varasem published-katse jääb võrdlusaluseks.

## Üks järgmine töö

Käivitada suletud pildilugemise pakett HOSTED_PORTAL-i käsuga. Pärast uut avaldamist saata Maci raport, sama commit’i Ready / Production ning üks uus teenuse ajaraport võimaluse korral samade kümne fotoga. Vaadata päise, ettevalmistuse ja kogukestuse muutust koos valmis piltide arvuga. Seejärel hinnata teenuse allesjäänud kinnitamise kulu ning hiljem tavakuulutuste lisamisaega.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset 4b95886 HEAD-i, kogu tööpuud/indexit, olemasolevaid sõltuvusi ja kinnitatud remote’i. Tundmatu seis ei luba kirjutust ega automaatset uut jooksu. Eelmiste pakettide SQL-i ei korrata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi ainus Maci käsk.
- docs/architecture/service-photo-header-reads-20261208.md — mõõtmine, piiratud lugemisaken ja kontrollid.
- docs/continuity/service-photo-header-reads-prepared-20261208.json — lähtepaketi leping ja tõendid.
- docs/continuity/job-publisher-avatar-accepted-20261208.json — 4b95886 vastuvõtt ja tõendite ulatus.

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

- Maci viimane kinnitatud seis: /Users/taivo/selqiro, main, HEAD 4b958860a0f8f8c2a7043121f25cdbbc96c241fd, origin https://github.com/Taivo17/selqiro.git. Uus pakett kontrollib tegelikku seisu enne kirjutust. Kohalik candidate ei ole Mac ega Production.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Praegune samm valmistab ette lähtekoodipakki. Maci paketis ei tehta SQL-i, Storage’i toiminguid, sõltuvuste paigaldamist ega uut pilveühendust. Kohalik eraldatud kontroll kasutab olemasoleva lock-faili sõltuvusi. Maci commit/push toimub kasutaja käivitatud kaitstud paketiga.
- Viimane kinnitatud SQL-rakendus on e6e1c38 paketi üks apply koos eraldi readback’iga olemasoleva projekti fikseeritud Management API rajal. SERVICE_ACCESS.json vanad CLI-kuupäevad on ajalugu, mitte uus login/repair/apply juhis.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
