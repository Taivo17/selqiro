<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 05.12.2026 Europe/Tallinn — tehinguliigi eelkontroll vastu võetud; V2 teostus ette valmistatud

## Praegune checkpoint

Viimane kinnitatud Maci/Giti ja tootmise lähtealus on e8235d6. Kümne pildi galerii kiirus on kasutaja poolt vastu võetud. Tehinguliigi read-only eelkontroll lõpetas edukalt 05.12 kell 19:14:56 Tallinn. Ühe praeguse V2 lepingu ost/müük/tasuta/rent teostus on ette valmistatud; uus SQL-rakendus, commit/push ja Verceli versioon vajavad selle paketi tegeliku jooksu raportit. V1 kasutajaliidese ja vanade brauserivastuste ühilduvust ei säilitata.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** e8235d6a027300d3c352f2ca4dc72398b30f9aff; puu 7d10a381ad18431f71f52c101308ba95004f9df7; 2836 faili. Vastuvõetud raportis main, puhas tracked tööpuu ja muutumatu index. Värske remote ja kõik kohalikud kirjutuse eelkontrollid teeb uuendaja.
- **Lõpetatud kataloogilugemine:** Raport selqiro-kuulutuse-tehinguliigi-eelkontroll-20261205-raport-20261205-171456Z-c9b38c467eb2.json; SHA-256 ee3c366f07b3dd3cd6f7e03c7e1414896342af98778840b193d2a85a2f50fad7. 65 funktsiooni, 19 relatsiooni, 58 RLS-reeglit. Üks READ ONLY / REPEATABLE READ päring, lõpus ROLLBACK; rakenduse/andmebaasi/Storage’i/Giti kirjutusi ei olnud. Sama eelkontrollipaketti ei korrata.
- **Kasutaja otsus:** Kasutaja on ainus testija; V1 lehe toimimine pole enam vajalik. Edasi üks V2 vastuseleping. Nimes olev _v1 ei tõenda kasutuseta koodi: praeguse V2 õiguste, avaldamise, raha ja fotode ühised funktsioonid säilivad.
- **Teostus:** Üldkuulutuse eraldi terms objekt ning revision. Uuel kuulutusel selge tehinguliigi valik; vanal kirjel null. Muutmises liigi ja hinna ühine CAS; otsingufilter enne koguarvu ja lehekülge. Uued sõnumikaardid saavad tähendusega hinna; vanu kaarte ei kirjutata ümber.
- **Tegelik õiguste piir:** Kataloogis on listings/listing_images PUBLIC SELECT USING(true). See on vaadeldud õiguste pind, mitte selles töös korratud HTTP-rünnak. Praegune V2 poe-rubriigi muutmine loeb veel listings tabelit; üldist SELECT-keeldu ei lisata pimesi. Järgmine eraldi õiguste töö peab eemaldama selle sõltuvuse ja sulgema kasutuseta otsetee.
- **Vana kirjutustee:** Praeguste kutsete kontrolli järel eemaldab kandidaat listings/listing_images tabelite INSERT/UPDATE/DELETE õigused PUBLIC/anon/authenticated rollidelt ning vanade asendatud RPC-de avalikud õigused. Praeguste serverikirjutajate ja service_role õigused ning vajalik SELECT säilivad. See ei kustuta ühtegi tabelirida.

## Tegelik kohalik katse

- 228 sihitud tegeliku TypeScripti/Reacti kontrolli läbisid: muutmine 142, loomine 12, serveriadapter 15, avalikud lugejad/otsing/kuvamine 37, Reacti renderdus 7 ja native SQL vastuste kliendiparserid 15. Need on sünteetilised kohalikud katsed, mitte 228 sõltumatut turvagarantiid.
- PostgreSQL 17.6 native käitumise 17 koondjuhtu läbisid; nende seas kõigi 164 kategoorialehe vastavus, päris mitme ühenduse võistlus, vana/uue avaldamise jätk, viis hobuse liiki, sõnumihetktõmmise säilimine ning otse DML-i sulgemine.
- Pakitud SQL-i üheksa native kaitsekontrolli ning 28 range vastuse-/lepingukontrolli läbisid. Tootmisparameetritega SQL keeldus sünteetilisest baasist; sünteetilise seosega sama SQL kinnitas enne/pärast oleku ja vea korral ROLLBACK-i. Ükski neist ei olnud päris pilvemutatsioon.
- Paigaldaja 29 piiritletud kontrolli läbisid; parandati läbitud testide koondoleku jätkamine ilma teste kordamata. Üks püsiv SQL-kavatsus, sõltumatu readback, ebaselge tulemuse kordamisest keeldumine, päevik ja täpne raport säilisid. Kontrollis ei käivitatud Maci ega pilvetoiminguid.
- Täielik Next.js 16.4.6 build läbis ettevalmistuskeskkonnas. Maci värske build ja need sihitud kliendikontrollid tehakse enne SQL-i ja commit/push’i. Sõltuvusi uuendaja ei paigalda.
- Brauseri käivitatav Chromium puudus ettevalmistuskeskkonnas. Reacti renderdus ei ole päris brauserikatse. Pärast Ready / Production tuleb teha juhise lühike päris kasutustee. 100 000 kasutaja koormust pole sellega tõendatud.

## Production / kasutajaliides

- Vastu võetud e8235d6: konto-pildi SQL readback, commit/push, Ready / Production ja kiire kümne pildi kasutustee. Varasemaid parandajaid ei korrata.
- Uue tehinguliigi pilverakendus on kinnitamata. Ette valmistatud kood, kohalik build, Maci rakendamine, SQL commit, Git push ja Verceli deployment on eri tõendid.
- Avalike piltide 300 s CDN ning brauseri revalidation-poliitika säilivad. Konto sulgemise tegelik lõppvoog, täpne aegumine ja 100 000 samaaegset kasutajat jäävad eraldi kontrollideks.

## Üks järgmine töö

Käivita HOSTED_PORTAL.md üks selqiro-kuulutuse-tehinguliik-20261205 uuenduskäsk ning saada sama käivituse SAADA SEE FAIL raport. Uuendaja kontrollib värsket lähte- ja kataloogiseisu, teeb sihitud testid/build’i, ühe SQL-tehingu, eraldi readback’i ja commit/push’i. Pärast selle commit’i Ready / Production laadi portaal uuesti ning kontrolli nelja liiki juhise järgi. Kui jooksu raport on juba olemas, võta see vastu enne korduskäsku.

**Peatumisel:** Säilita iga erisuse korral failid, sisu ja päevikud. Ebaselget SQL-katset ei korrata automaatselt; lubatud on vaid eraldi tulemuse lugemine. Saada selle jooksu täpne SAADA SEE FAIL JSON; kui raportit ei loodud, STOP-rida. Uuendaja ei kustuta vanu V1 kuulutusi, kontosid ega pilte.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käsk ja päris kasutustee.
- docs/architecture/listing-offer-terms-v2-20261205.md — praegune leping, V1 otsus ja piirid.
- supabase/releases/listing-offer-terms-v1/ — tehinguliigi SQL-moodulid ning paketi seotud verify/apply.
- Paketi kontrollaruanne ja sama jooksu uus raport; vana eelkontrolli juhis on ajalugu.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab ja konto-pildi e8235d6 on oma tõendiulatuses vastu võetud. Üldkuulutuse ost/müük/rent/tasuta on ette valmistatud, paigaldamine vajab uut raportit. Vana V1 testsisu kõrvaldamine vajab eraldi täpset ID-de ja ainuomaste failide loendit ning lõplikku kinnitust.
- Uudised koondab ainult kasutaja valitud jälgitavate poodide/profiilide sisu. Eraisiku ja ettevõtte tavapärane osalemine säilib. Uue kuulutuse avaldamist, olemasoleva muutmist/pikendamist ja eraldi teadet ei käsitleta automaatselt ühe ja sama uue sündmusena.
- Uudiste lahendus peab olema serveris piiratud ja indekseeritud lehekülgedega. Kogu jälgimisnimekirja või kogu voo brauserisse laadimine ei ole uue V2 lahenduse alus. Suurt samaaegsust ei loeta tõendatuks väikese kasutustee ega ühe kliendi sünteetilise katse põhjal.
- Uudiste 4 eelvaadet ja pakutud 7 päeva algvaade on teostusettepanekud. Vanemad perioodid jäävad kättesaadavaks. Nelja eelvaate nägemine ei märgi kõiki teisi kuulutusi loetuks; suur lisamiskogus ei tõrju poe eraldi teadet välja. Näidiskujunduses olevad poed, hinnad ja kogused on kujuteldavad.
- Fotobaitide välissalvestus ja andmebaasi tehing ei ole ühine tehing. Uus valmisoleku ja sõnumisse kinnitamise kontroll tõkestab hilinenud omaksvõtu; poolelioleva välise kirjutuse lõppu ega vana avaliku faili URL-i kohest kadumist sellega ei lubata. Praegune kitsas parandustee hõlmab vaid completed + verified kustutatud tavakuulutuse objekte; muu koristus ja konto lõppkustutus jäävad eraldi.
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
- Kõik praegused V2 lugejad uuendatakse koos. SQL-i rakendumise ja uue veebiversiooni valmimise vahel võib vana avatud leht vajada uuestilaadimist; sel ajal uusi testavaldamisi ei alustata. Muutumatute avaldamiskäskude ja päevikute jätkamine säilib.

## Keskkond

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Lähtealus e8235d6.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
