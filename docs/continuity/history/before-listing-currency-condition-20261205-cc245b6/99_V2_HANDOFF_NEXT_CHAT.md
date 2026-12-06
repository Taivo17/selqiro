<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 05.12.2026 Europe/Tallinn — tehinguliigi paigaldus ja neli avaldamist vastu võetud; vormi jätkamise parandus ette valmistatud

## Praegune checkpoint

Tegelik lähtealus on 8cdde3f: paigaldusraport, SQL-i eraldi readback, commit/push ning sama commit’i Ready / Production on vastu võetud. Kasutaja avaldas müügi, ostu, tasuta üleandmise ja rendi. Järgmise vormi asukoha eeltäite ning ebaselge avaldamisvastuse järelkontrolli parandus on eraldi lähtekoodipakina valmis; selle Maci rakendumine ja deployment vajavad uut raportit.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** 8cdde3fe9babf1944e2faeb2fcfcf2249a211b3b; puu 217fd0a4e7cf4bb030aaebb639adaef163c1fe9f; 2877 lähtefaili. Raporti lõpus main, kontrollitud push, puhas tracked/index ja tavaline untracked loend. Ignoreeritud failid pole inventeeritud; värsked kirjutuse eelkontrollid teeb uus uuendaja.
- **Vastu võetud paigaldus:** selqiro-kuulutuse-tehinguliik-20261205-raport-20261205-182503Z-838f481adffe.json; SHA-256 860cee44f794aae77593654ec1361cd5383af6c6d9a22d2f436b898da6dc7149. Üks SQL-rakendus, eraldi kinnitav lugemine, 228 sihitud juhtumi ning build’i raportitõendid. Toor-TAP ja Maci build’i logikeha pole eraldi lisatud; kontrolliti raporti tõendeid ja muutumatut paigaldajat. Sama paketti ei korrata.
- **Kasutaja tegelik katse:** 8cdde3f Ready / Production on eraldi kuvatõmmisel. Neli liiki, hinnatähendused ja pildid on avalikus vaates olemas. Ostule Tartu, tasuta üleandmisele Tori ning rendile Viisu valiti käsitsi. Müügi ebakindel tulemus kinnistus kasutaja sõnul pärast Kontrolli ja jätka; üks muu avaldamine lõpetas kohe. Pildid ei tõenda algse vastuse vea täpset etappi.
- **Paranduse ulatus:** Uue mustandi eeltäide ootab editing-olekut ning hiline vastus peab sobima sama sessiooni, põlvkonna, konto ja puutumata esitamata mustandiga. Ebaselge lõppvastuse järel üks kuni ligikaudu 8-sekundiline status-lugemine; sama konto/päringu/katse kviitung kinnitab tulemuse. Automaatset avaldamis- ega üleslaadimiskordust pole. Ebakindla oleku nupp loeb tulemust ilma uue reeglikinnituseta. Detailis üks ühine avaldaja/ostja sõnastus.
- **Säiliv õiguste töö:** Varem vaadeldud listings/listing_images PUBLIC SELECT USING(true) pind vajab eraldi lõpetamist. Praegune V2 poe-rubriigi muutmine loeb veel listings tabelit; selle omanikukontrolliga lugemise eraldamine peab eelnema kasutuseta otsetee sulgemisele. Seda ei segata käesoleva vormiparandusega.
- **Ajalugu:** docs/continuity/history/before-listing-create-followup-20261205-8cdde3f/ säilitab eelneva ettevalmistuse kolm seisufaili bait-baidilt. V1 lehe ühilduvust ei nõuta; V2 kasutuses jagatud _v1 abifunktsioonid säilivad.

## Tegelik kohalik katse

- 51 uut sihitud juhtumit läbisid ühise tegeliku lähtekoodi jooksu: järgmise vormi asukoht, hilised vastused, avaldamise tulemus, kviitungi seosed ja tulemuse kontrollimise nupp. Muutmata algkoodiga reprodutseeriti asukoha neli ning avaldamise üks sihitud puudus.
- Lisaks läbisid 28 asjakohast olemasolevat kontrolli: identiteedi mustand 12, valuuta 4 ja tehinguliigi loomine 12. Varem läbitud kogu 228 juhu komplekti ega SQL-i native teste ei korratud.
- Paigaldaja 21 piiritletud kontrolli läbisid. Uue testietapi npm-tõendi kaitse parandati: juba alustatud testi puuduvaid seadistusjälgi ei looda uuesti. Lõplik pakendi tervikluse kontroll on eraldi kontrollaruandes.
- Täielik Next.js 16.4.6 build läbis ettevalmistuses. Esimene build peatus välise node_modules sümbollingi tõttu; samad olemasolevad sõltuvused kopeeriti eraldatud juurkausta ja build korrati. Pakett ei muuda sõltuvusi ega paigalda neid.
- Asukohatest kasutab tegeliku hook’i keha ja deterministlikku effect/cleanup-juhitavust; see pole Reacti käituskeskkonna ega DOM-i katse. Avaldamise komponenti kontrollitakse päris Reacti serverrenderduse ja käitlejatega. Päris brauseri kasutustee tuleb kinnitada pärast uut Ready / Production versiooni.

## Production / kasutajaliides

- 8cdde3f paigaldus, andmebaasi readback, Git push, kasutaja Ready / Production pilt ning neli uut eri liigiga avalikku kuulutust on vastu võetud. Need on eraldi tõendid.
- Uus vormi jätkamise parandus on kohalik ettevalmistus. Uut Maci rakendust, commit’i/push’i ega deployment’i ei ole selles ettevalmistuses tehtud. Uuendaja ei tee SQL-i, Supabase’i päringuid, võtmepäringuid ega Storage’i toiminguid.
- Kiire kümne pildi galerii on varasemalt kasutaja poolt vastu võetud. Avalike piltide 300 s CDN-poliitika säilib. Suur samaaegsus, konto sulgemise lõppvoog ning laia SELECT-pinna sulgemine on eraldi tööd.

## Üks järgmine töö

Käivita HOSTED_PORTAL.md üks selqiro-kuulutuse-jatkamise-parandus-20261205 uuenduskäsk ning saada selle käivituse SAADA SEE FAIL raport. Uuendaja kontrollib värsket 8cdde3f lähteolekut ja remote’i, rakendab ainult pakitud lähtefailid, teeb sihitud kontrolli/handoff’i/build’i ning commit/push’i. Pärast just selle uue commit’i Ready / Production kinnita ühe järgmise kuulutuse profiili asukoha eeltäide ja avaldamise lõpptulemus.

**Peatumisel:** Erisuse korral säilita failid, sisu ja päevikud ning saada sama jooksu täpne SAADA SEE FAIL JSON. Kui raportit ei loodud, saada STOP-rida. Varasemaid paigaldusi ega katkestatud etappe ei korrata pimesi. Uuendaja ei kustuta vanu V1 kuulutusi, kontosid ega pilte.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks käsk ja lühike päris kasutustee.
- docs/architecture/listing-create-followup-20261205.md — põhjused, seosed, kontrollid ja piirid.
- docs/continuity/listing-terms-applied-20261205.json — eelmise paigalduse vastuvõtu lühitõend.
- Paketi kontrollaruanne ja selle jooksu uus raport; tehinguliigi vana paigaldusjuhis on ajalugu.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6 ning tehinguliigi 8cdde3f on oma tõendiulatuses vastu võetud. Uus vormiparandus vajab oma käivituse raportit ja päris kasutusteed. Vana V1 testsisu kõrvaldamine vajab eraldi täpset ID-de ja ainuomaste failide loendit ning lõplikku kinnitust.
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
- Kehtiv V2 tehinguliigi leping on 8cdde3f-ga paigaldatud. Käesolev parandus ei muuda SQL-i vastuselepingut ega muutumatuid avaldamiskäske/päevikuid. Kaheksa sekundit piirab üksnes uut automaatset järelkontrolli, mitte algset avaldamist ega käsitsi käivitatud olemasolevat status-teed.

## Keskkond

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Lähtealus 8cdde3f.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
