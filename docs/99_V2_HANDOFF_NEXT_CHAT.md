<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 06.12.2026 Europe/Tallinn — caccfc8 vastu võetud; kuulutuse töökindluse parandus kontrollitud ja paigaldamiseks ette valmistatud

## Praegune checkpoint

caccfc8 paigaldus ja sama commit’i Ready / Production on vastu võetud. Telefonis avaldus ühe pildiga kuulutus; kümne pildiga katse sai prepare/capacity_bytes ning lehe uuesti laadimisel kadus täitmisel olnud vorm. 15:08 ainult lugemise raport kinnitas Garaaz kontol 216 MiB arvestatavat reserveeringut, 84 MiB vaba ja 12 koristuseks sobivat objekti. Kasutaja kinnitas lihtsa lahenduse teostamise esmalt tavakuulutustele. Uus parandus säilitab selles brauseris vormi ja algsed pildid ning jätkab Minu alas koristust piiratud mahus. 269/269 sihitud kontrolli ja värske Next 16.4.6 build läbisid; päris Maci paigaldus ja telefoni kasutustee ootavad tõendit.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** caccfc872a8cb30172523f4fee95c51c19ca3243; puu dad92a22a0f157060b5221dd83584c237f45ede1; 2925 faili. Vastuvõtt seob tegeliku raporti, paketi ning täieliku lähtepuu. Ettevalmistuse sünteetiline Git-HEAD ei ole Maci commit.
- **Vastu võetud paigaldus:** selqiro-avaldamise-taastamise-parandus-20261206-raport-20261206-114639Z-a95f443dcc43.json; SHA-256 0ee0544f24b994ce7dc9743b8078fe90fa0bf112452cbbbc6e1922baa68ac153. 189 testi, handoff, värske build ja commit/push kinnitatud. Andmebaasi ja Storage’i toiminguid 0. Täpne lühitõend: listing-publication-recovery-applied-20261206.json.
- **Mahu tõend:** 15:08 Tallinn read-only snapshot, raport SHA-256 d3a821e98af1d34b79f482e9459e0f141c2db3e16b1a534ab90f9ef81f9b95cb. Konto piir 300 MiB; 10 uue pildi reserveering 290 MiB; Garaaz arvestatav jääk 216 MiB ja vaba 84 MiB. Need on reserveeringud, mitte fotode mõõdetud failimaht. 12 objekti sobisid koristuseks; tegelikku koristust lugemine ei käivitanud.
- **Kohalik mustand:** Tavakuulutuse muudetavad väljad ja algsete fotode baidid salvestatakse selles brauseris automaatselt. Salvestus on kasutaja, aktiivse identiteedi ja sisuversiooni põhine. Vana vaheleht ei tohi uut mustandit üle kirjutada. Salvestustõrge jätab vormi kasutatavaks ning ütleb, et leht tuleb avatuna hoida.
- **Mustand ja avaldamine:** Muudetav mustand ning juba esitatud muutumatu avaldamiskäsk on eraldi. Puuduv serveriseis ei loo automaatselt uut kuulutust ega tühjenda vana päevikut. Lisa järgmine lõpetab ainult kinnitatud katsega seotud kohaliku sisuversiooni; uuem sisu säilib.
- **Koristus:** Minu ala käivitab olemasoleva autentitud ja identiteediga seotud koristustee piiratud jätkamise. Õnnestumine on vaikne, automaatsed ringid lõppevad ja tõrge saab piiratud tõrkeinfo. Claim, täpne kustutus, värske puudumise tõend ning sama töövõtmega kinnitus säilivad; teadmata tulemus ei vabasta kvooti.
- **Ulatus:** Ainult tavakuulutuse vorm ja Minu ala töökindlus. Serverimustandit, seadmeteülest jätkamist ega sõltumatut ajastatud koristajat siin ei lisata. Teenuste ja töö vormid on järgmine eraldi etapp pärast kuulutuse kasutustee vastuvõttu. SQL-i ega kvoodipoliitikat ei muudeta.
- **Seisukorra leping:** Maa condition=null; hoone alaliigid kasutavad kuut property_* seisukorda. Varasemad generic/null väärtused, tehinguliigid, asukoha eeltäide ja valuutamälu säilivad.
- **Säiliv õiguste töö:** listings/listing_images PUBLIC SELECT USING(true) pind vajab eraldi lõpetamist pärast poe-rubriigi omaniku lugemistee asendamist. Käesolev parandus seda õiguste tööd ei asenda.
- **Ajalugu:** docs/continuity/history/before-listing-reliability-20261206-caccfc8/ säilitab kolm eelmist seisufaili täpselt. Lõplikud rakenduse kontrollid on listing-reliability-prepared-20261206.json failis; paketi manifesti lõpppitser jääb väliseks tõendiks.

## Tegelik kohalik katse

- Lõplik muutumatu rakenduskoodiga jooks: 12 failis 269/269 sihitud testi, 0 ebaõnnestumist ja 0 vahelejäetut. Testid hõlmavad kümne algfaili täpseid baite, vormivälju, taastamist, identiteedi eraldust, hiliseid vastuseid, versioonikonflikte, avaldamise lähtestamist ning piiratud koristuse tõrkeid.
- Läbi vaadatud 28 muudetud või uut rakenduse/testi faili. Sõltumatu ülevaatus ei leidnud lõplikus koodis lahendamata kohustuslikku parandust. Handoff-kontroll läbis.
- Värske Next.js 16.4.6 build läbis 17,541 sekundiga, lähtekood build’i ajal ei muutunud; 14 nõutud route’i ja 19 build-artefakti räsid säilitatud. Esimene üksnes keskkonnast tingitud katse ebaõnnestus välise node_modules lingi tõttu; sama sõltuvuskoopia projekti sees lahendas selle. Ebaõnnestunud katse tõend säilitati.
- Pakendaja 18/18 eraldatud runtime-kontrolli ning eraldi jooksu üks react-server testikäskude prefiksikontroll läbisid. Neid ei esitata ühe 19-testilise jooksuna. Välisprotsesse, võrku, andmebaasi, Storage’it ega tegelikku commit/push’i nende kontrollide käigus ei tehtud.
- Deterministlikud hook’i ja IndexedDB tehingute katsed ning kohalik build ei tõenda Xiaomi/Chrome brauseri tegelikku andmete säilimist ega Garaaz live-koristuse tulemust. Need vajavad sama uue commit’i kasutusteekontrolli.

## Production / kasutajaliides

- caccfc8 on tegeliku paigaldusraporti ja kasutaja sama commit’i Ready / Production kuvatõmmisega vastu võetud. Uus kontrollitud töökindluse parandus ei ole veel Macis rakendatud ega tootmises kinnitatud.
- 15:08 mahuaruande järgi puudus Garaaz kontol aktiivne aegumata avaldamiskatse ja actor-kontekst oli korras. Seis on selle hetke lugemistõend, mitte hilisem kinnitus koristuse või mahupiirangu kadumise kohta.
- Kasutaja kinnitas EUR-i ning asukoha säilimist. Maa seisukorra puudumine on kavandatud. Ühe pildiga edukas avaldamine ei tõenda kümne pildiga või lehe uuesti laadimise kasutusteed.

## Üks järgmine töö

Paigalda HOSTED_PORTAL.md ühe uue käsuga selqiro-kuulutuste-tookindlus-20261206 pakett. Võta vastu sama jooksu SAADA SEE FAIL JSON ja selle uue commit’i Ready / Production. Kontrolli telefonis sama brauseri mustandi taastumist, Minu ala piiratud koristust ning kümne pildiga avaldamist. Teenuste ja töö vormide muutmine järgneb pärast tavakuulutuse kinnitatud tulemust.

**Peatumisel:** Erisuse korral säilita failid, sisu ja päevikud ning saada sama jooksu SAADA SEE FAIL JSON; kui raportit pole, STOP-rida. Varasemaid paigaldusi ega katkestatud etappe ei korrata pimesi. Paigaldaja ei tee andmebaasi- ega Storage’i toiminguid ega loe teenuse saladusi. Portaali ebaselge avaldamine ei õigusta automaatset cancel-päringut, uue koopia avaldamist ega kogu brauseri andmete kustutamist.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks uus käsk ja lihtne telefoni kasutusteekontroll.
- docs/architecture/listing-reliability-20261206.md — kohalik mustand, piiratud koristus ja tõendipiirid.
- docs/continuity/listing-publication-recovery-applied-20261206.json ning publication-capacity-accepted-20261206.json — vastu võetud caccfc8 ja mahu lugemistõend.
- docs/continuity/listing-reliability-prepared-20261206.json — uue töö täpsed läbitud kontrollid ja tegeliku paigalduse/telefoni allesjäävad tõendipiirid.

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

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Tegelik lähtealus caccfc8. Ettevalmistus kasutab eraldi sünteetilise Git-ajalooga täpset failikoopiat.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
