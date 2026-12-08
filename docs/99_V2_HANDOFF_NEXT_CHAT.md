<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 08.12.2026 Europe/Tallinn — 72cc75c vastu võetud; hobuse järgmine kuulutus ja asukoha eeltäide

## Praegune checkpoint

Hobuse kiirenduse 72cc75c tegelik Maci paigaldus ja avaldamine on raporti põhjal vastu võetud. Telefonis avaldati 10 fotoga 55,2253 s ja arvuti kuvatõmmisel 55,9003 s. Kasutaja leidis avaldamise järel peidetud järgmise kuulutuse tegevuse ja puuduva asula eeltäite. Käesolev pakett parandab neid loomise vormi kasutuskohti.

## Lähtekood ja tõendi piir

- **Ajalugu:** docs/continuity/history/before-horse-form-20261208-72cc75c säilitab kolm eelmist seisufaili. Eelmist kiirenduse uuendajat ei korrata.
- **Asukoht:** Aktiivse profiili salvestatud Eesti asula/piirkond on värske hobusevormi muudetav ühekordne eeltäide. Välisriik ja puuduv asukoht ei anna vaikeväärtust. Konkreetse hobuse ja otsingu asukohad on eraldi; käsitsi tekst/tühjendus, taastatud käsk, omanikumuutmine ja uus konto/režiim/põlvkond on ülimuslikud. Täpset aadressi, koordinaate ega otsingukohta ei võeta vaikimisi üle.
- **Kinnitatud alus:** 72cc75c6b4db34f30fe587eddd57878f07d48e13; puu 1348c3ebd6971aa0cbd2b197257a7b9c7ca83ba9; 3241 faili. Tegelik Maci raport: 293 testi, handoff, build, commit/push; puhas main. Täielik lähtepuu, 41 eelmist payload-faili ja GitHubi main/commit on eraldi lugemisega kokku viidud.
- **Lähtepakett:** selqiro-hobuse-vormi-parandus-20261208; horse_form_usability. Ainult rakenduse/testide/dokumentide muudatus. Read-only horse-default tegevus kasutab olemasolevat omaniku asukoha lugemise RPC-d; generic location proof ega hobuse salvestusleping ei muutu.
- **Mõõtmine:** Telefon 67,0664 → 55,2253 s (−11,8411 s); arvuti 70,2174 → 55,9003 s (−14,3171 s). Üksikkatsed. Mõlemal 10 pilti valmis Avalda hetkel; telefonis tegelik kohalik ettevalmistus 11,2047 s enne klõpsu ja 0 pärast. Räsimine 2,3023 s jääb kontrollitavaks tööks klõpsu järel. Telefoni kinnitamine on ligikaudu sama 31,6 s; eraldi serveri kiirusevõitu sellest katsest ei järeldata.
- **Töökindlus:** Avaldamise, pildi sisu/räsi, EE/poliitika, katkestusest taastamise, kontoõiguse ja salvestatud hobuse tagasilugemise kaitsed ning 72cc75c pildiettevalmistus säilivad. Ebaselge või pooleliolev toiming ei paku järgmise kuulutuse reset-tegevust.
- **Vorm:** Hobuse tulemuse, edenemise ja taastamise paneel on vormi ees. Lukustatud hobuseväljad peidetakse. Lisa järgmine kuulutus on kinnitatud tulemuse peamine tegevus; täpse eduka reset-järel viiakse fookus vormi pealkirjale. Päevikut ei kustutata lehe avamise ega suvalise navigeerimise tõttu.

## Tegelik kohalik katse

- Lõpliku rakenduse ja testikoodi 174 sihitud testi 13 failis läbisid: fail/cancelled/skipped/todo kõik 0, enne/pärast lähtepuu sama. Paketi väljastamine nõuab lisaks handoff-kooskõla, värsket Next.js build’i ja uuendaja kontrollide läbimist. Täpsed käsud, loendurid ja lähtepuu räsid on paketi proof/validation all; koostaja keeldub muutunud rakenduse allikast.
- Kliendi- ja komponendikatsed kasutavad juhitavaid transpordi/DOM-piire. Pärisbrauseri uut katset siin ei väideta: olemasolev Chromiumi käivitusümbris viitab puuduvale binaarile. Tegelik vormi kasutus telefonis ja arvutis kinnitatakse uue paigalduse järel.
- SQL-i ei muudeta ega rakendata. Selle vormipaketi uuendaja ei tee andmebaasi-/Storage-päringuid ega paigalda sõltuvusi. Varasema kiirenduse kaks edukat lugemiskontrolli on ajalooline tõend, mitte uue jooksu toiming.
- Täiendavas vanas offer-location-v1/listing-client testifailis kordusid samad seitse tavakuulutuse fixture-viga muutmata 72cc75c alusel ja kandidaadil. Seda faili ega tavakuulutuse avaldamissessiooni ei muudetud; üldise testikogu täielikku läbimist ei väideta. Mõlemad algsed logid ja täpne võrdlus on paketi location ülevaate tõendites.

## Production / kasutajaliides

- 72cc75c on tegeliku Maci raporti ja GitHubi main-lugemise järgi avaldatud lähtekood. Uued telefoni/arvuti kasutuskatsed lõppesid kinnitatud avaldamisega, kuid paljastasid vormi järgmise tegevuse leitavuse vea. Uut matching Verceli Ready / Production kuvatõmmist ei olnud selles lisade komplektis; seda ei esitata kontrollituna.
- Uue vormiparanduse tegelik Maci jooks, uus commit/push, sama commit’i Ready / Production ja parandatud vormi kasutuskatse on järgmised eraldi tõendid.

## Üks järgmine töö

Käivitada uus hobuse vormiparanduse pakett HOSTED_PORTAL-i käsuga. Saata selle jooksu JSON ja sama uue commit’i Ready / Production. Kontrollida telefonis/arvutis kohe leitavat Lisa järgmine kuulutus tegevust ning muudetavat Eesti asula eeltäidet.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset 72cc75c HEAD-i, kogu tööpuu/indexi/sõltuvuste vastavust ja kinnitatud remote’i. Eelmist kiirenduse paketti ei korrata; ebaselget uut jooksu ei korrata pimesi.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi ainus Maci käsk.
- docs/architecture/horse-create-usability-20261208.md — kasutusloogika, eeltäite allikas ja kaitsed.
- docs/continuity/horse-performance-accepted-20261208.json — 72cc75c tegeliku paigalduse ja mõõtmiste vastuvõtt.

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

- Viimane tegelik Maci seis raportist: 08.12.2026 kell 21.16.55 Europe/Tallinn, /Users/taivo/selqiro, puhas main, 72cc75c; origin https://github.com/Taivo17/selqiro.git. Järgnev GitHubi lugemine kinnitas sama main/commit/puu; Maci tööpuu uut seisu see ei tõenda. Uus uuendaja kontrollib tegelikku seisu enne kirjutust.
- Olemasolev Supabase projekt ja instance säilivad. Vormi uuendaja ei tee andmebaasipäringuid. Rakenduse uus valikuline vaikekoha lugemine kasutab sama omaniku RPC-d ja kasutaja mandaati nagu olemasolev tavakuulutuse/teenuse eeltäide.
- Sõltuvusi, SQL-lähtefaile, teenusepakkuja seadistust, teiste sisutüüpide serverirežiime ega kontoandmeid ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
