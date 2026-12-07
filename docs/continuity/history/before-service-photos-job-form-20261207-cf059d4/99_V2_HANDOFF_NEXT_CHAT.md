<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 06.12.2026 Europe/Tallinn — 76e92fd raport, Production ja telefoni Garaaz katse vastu võetud; teenuste ja töö ühtlustamine ettevalmistuses

## Praegune checkpoint

76e92fd tegelik Maci paigaldus, üks kinnitatud SQL-tehing, 117 sihitud testi, build ning commit/push on kontrollitud raportist vastu võetud. Kasutaja kuvatõmmis näitab sama commit’i Ready / Production. Kasutaja lisas ainult telefonis Garaaz identiteediga kümne pildiga kuulutuse: avaldamine õnnestus veateateta ning Minu alast järgmise kuulutuse avamisel tuli uus vorm ilma vana veata. See kasutustee on vastu võetud. Käesolev järgmine muudatus ühtlustab teenuste ja töö mustandi, kinnitatud tulemuse ning järgmise vormi käitumist; uut SQL-i selles paketis ei ole.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** 76e92fdfa3eaa62325e17f7f42628ba05be85eed; puu 7b5bb595f200063899322443e74ff0740ac2571b; 3028 jälgitud faili. Aktsepteeritud inventuuri SHA-256 d5ff1ac2aca1a63532c72778e5ed5f14542f3556a5e81e0d34bb51a8ee20f321.
- **Vastu võetud paigaldus:** Tegelik Maci raport 5f1ccb3ffc77aa0d864610eebc01e10de4952eb905aa95e7edf6ea732293af20 ja pakett 68d0dd884b5ad173ad04146d94f88cdcca9b37be36fee22f5dc8413bb517719e on omavahel seotud. Üks SQL apply, 0 kordust/kontrollpäringut, kinnitatud paigalduse kviitung; lähtekoodi, indeksi, puu, testide/build’i, vanema ja push’i tõendid vastavad. Vana paketti ega andmebaasiparandust ei korrata.
- **Telefoni vastuvõtt:** Xiaomi Redmi Note14 Pro, Garaaz; uus 10-pildiga avaldamine ja järgmise vormi avamine õnnestusid kasutaja sõnul veateateta. Arvuti avaliku loendi kuvatõmmis ei tähenda arvutis ega Milline Vedu alt lisamise katset. Uut üleslaadimisaega pole mõõdetud ning katkestatud mustandi taastamine ei kuulu selle katse tõendisse.
- **Mustand:** Teenuse ja töö uue vormi redigeeritav mustand eristatakse avaldamiskatsest. Samas brauseris säilivad konto ja identiteediga seotud väljad/asukoht ning teenuse originaalpildid ja nende järjekord. Eraldi nimeruumid säilitavad tavakuulutuse olemasolevad võtmed ja ühise mahu/kirjete piiri. Hilised kirjutused ei või lõpetatud või uuema versiooni mustandit asendada.
- **Teenuse avaldamine:** Täpselt seotud kinnitatud tulemuse kohalik kirje aitab uuesti avamisel. Kadunud lõppvastuse järel tehakse üks ajaliselt piiratud seisu lugemine; automaatne lugemine ei laadi faile uuesti ega saada avaldamiskäsku. Olemasoleva teenuse muutmine vajab endiselt värsket omanikuvaadet ja revisjoni.
- **Töö avaldamine:** Töö jääb 13 väljaga tekst/asukoht/tasu lepinguks; pildigalerii lisamist ei tehta. Save ja publish jäävad kaheks eri requestKey-ga käsuks. Salvestamise kviitung ei tõenda avaldamist. Kinnitatud publish-kviitung eristatakse omanikuvaate hilisema lugemise tõrkest ning järgmine tööpakkumine avab uue vormi.
- **Lihtne kasutus:** Kasutaja näeb mustandi salvestamise seisu, avaldamise edenemist ja selget järgmist sammu. Taastamine on ühe brauseri kohalik võimalus; seadmete vahel sünkroonimist ei lubata. Salvestusmahu või brauseri piirangu korral ei näidata eksitavat salvestatud teadet.
- **Ulatus:** Ainult rakenduse, sihitud testide ja tööüleandmise muudatused. Sama Maci main lähtealus, lukufail ja sõltuvused säilivad; paigaldus teeb värsked kontrollid, sihitud testid, ühe build’i ja piiratud commit/push’i. Uut andmebaasi-, Storage-, konto-, mandaadi- ega teenusepakkuja seadistustoimingut ei ole.
- **Järgmine ulatus:** Pärast selle muudatuse tegelikku paigaldust kinnitada teenuse ja töö uus kasutustee. Tavakuulutuse vastu võetud telefoni katset ei korrata niisama. E-posti, domeeni, kontode sulgemise ja V1 koristuse tööd jäävad oma kokkulepitud piiridesse.
- **Ajalugu:** history/before-service-job-reliability-20261206-76e92fd/ säilitab kolm eelmist seisufaili täpselt; varasemad repair’id ja tõendid jäävad alles.

## Tegelik kohalik katse

- Teenuste ja töö koondatud lähtekoodi üks lõppjooks: 286/286 sihitud testi 16 failist, 0 failed/cancelled/skipped/todo, react-server kataloog, 26.602 s. Kõigi 3042 lähtefaili sisendkaart jäi jooksu ajal muutumatuks. Kaetud on töö ning teenuse mudelid, vormi- ja asukohahookid, seisu transport ning tavakuulutuse ühise mustandisalvestuse CAS-regressioonid.
- Teenuse ja töö külmutatud lähtekood läbis eraldi sõltumatu ülevaatuse. Sama brauseri mustand, konto/identiteedi eraldus, kinnitatud ajaloolise tulemuse näitamine ning uuema mustandi säilitamine on testitud sünteetiliste vastuste ja deterministliku ajastusega. Native telefoni/brauseri testi see ei asenda.
- Uue paketi üleandmise tingimus on üks värske Next.js 16.4.6 build, HANDOFF_CHECK=PASS, 22 nõutud route’i ja 27 build-artefakti täpne seos sama lähtekoodiga. Selle jooksu konkreetne tulemus ja failiräsid asuvad paketi proof/validation/build-result.json-is. Pärast build’i lähtekoodi ei muudeta.
- Paigaldusraamistiku 19 sünteetilist kontrolli ning lisatud offline pakendiseose 9 guard-testi läbisid. Järgnevat ühe edenemislause muutust kontrolliti eraldi räsidega; see ei muuda runtime’i käitumist. Need kontrollid ei käivita tegelikku Maci uuendust ega tootmispäringuid.
- Tegelik 76e92fd varasem 117 testi/build ning üks kinnitatud SQL-paigaldus on juba vastu võetud. Neid ei korratud ega esitata uue teenuse/töö lähtekoodi katsena.

## Production / kasutajaliides

- 76e92fd on tegeliku paigaldusraporti ja matching Ready / Production kuvatõmmisega vastu võetud.
- Kasutaja telefoni Garaaz kümne pildiga avaldamine ja järgneva uue vormi avamine on õnnestunud. Käesoleva teenuse/töö muudatuse tootmiskatset ei ole veel tehtud.
- Ükski selle etapi offline-kontroll ei tee uut SQL-paigaldust, Storage-toimingut ega tõesta koormustaluvust või telefonis mõõdetud kiirust.

## Üks järgmine töö

Paigalda HOSTED_PORTAL.md üks selqiro-teenuste-ja-too-tookindlus-20261206 pakett. Võta vastu sama jooksu sihitud testide/build’i ja commit/push’i raport ning seejärel sama uue commit’i Ready / Production. Teenuste ja töö kontroll puudutab enne avaldamist mustandi taastumist, kinnitatud avaldamist ja järgmise vormi avanemist. Tavakuulutuse 76e92fd paigaldust ega õnnestunud telefoni katset ei korrata.

**Peatumisel:** STOP korral säilita sama jooksu raport ja päevikud; neid ei kustutata ega muudeta uuesti proovimise nimel. Parandus ei käivita SQL-i ega Storage-toimingut. Brauseri andmeid, mustandeid, avaldamiskatseid, kuulutusi ega pilte tõrke uurimiseks ei tühjendata. Ebakindel avaldamiskäsk säilitab oma algse võtme ja sisendi.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva rakendusparanduse käsk ja teenuse/töö kontroll.
- docs/architecture/service-job-publication-reliability-20261206.md — kasutus, mustand, kinnituse taastamine ja piirid.
- docs/continuity/publication-status-applied-20261206.json — vastu võetud 76e92fd paigaldus ning eraldi kasutaja telefoni/Production tõend.
- docs/architecture/publication-status-read-20261206.md — varasema paigaldatud seisuparanduse arhitektuur ja tõendipiirid.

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

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Tegelik lähtealus 76e92fdfa3eaa62325e17f7f42628ba05be85eed ning 3028 aktsepteeritud lähtefaili. Ettevalmistus kasutab eraldi koopiat; selle kontrollindeks pole Maci commit ega ajalugu.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
