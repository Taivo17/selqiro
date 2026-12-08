<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 07.12.2026 Europe/Tallinn — teenuse pildi ühine lõppkinnitus kohalikult ette valmistatud; Maci/SQL-i/Productioni rakendamine ootel

## Praegune checkpoint

Vastu võetud alus on cf2f72b. Järgmine muudatus ühendab ainult teenuse serveriteel töödeldud pildi baitide kinnituse ja valmisoleku üheks RPC-päringuks ning andmebaasitehinguks. 38 rakendustesti neljast failist, 30 kohaliku PostgreSQL-i kontrolli ja 12 SQL-kviitungi kontrolli läbisid. Pakett väljastatakse ainult värske build’i, genereeritud üleandmise ja paigaldaja tõendite kinnitamisel. Kasutaja Macis ja pilves pole uut sammu veel tehtud; ajavõit on mõõtmata.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** cf2f72ba279fab35997d5cc89e71485adc6e6efd; puu 7280474a4a1a54fea17575b6d25ba0b15e036118; 3090 vastu võetud lähtefaili. Maci raport, täpne Git-puu ja sama Ready / Production on varem kontrollitud.
- **Ette valmistatud rakendus:** Kolm serverifaili ja kaks uut rakendustesti faili. Teenus valib atomic-v1 protsessori loomisel; vaikimisi tavakuulutuse ja hobuse tee jääb separate-v1. Töökuulutuse tee ei muutu.
- **Andmebaas:** Üks uus record_listing_multipart_web_ready_v1 kutsub samas tehingus kahte säilivat kaitstud funktsiooni. SECURITY INVOKER; serveri teenuserolli käivitus. Vana töövormi SQL-i ei korrata. Uus hosted rakendus ja järel-lugemine on veel tegemata.
- **Taastamine:** Täielik GET, baitide arv, räsi, sama katse/pildikoha/võtme/töö/versiooni side ja täpne kviitung säilivad. Kadunud vastus ei vali automaatselt vana teed ega uut PUT-i. Vana verified, kuid veel mitte ready seis on kaetud.
- **Paigaldusleping:** Täielik cf2f72b lähte-, tööpuu-, indexi-, sõltuvuste- ja remote-kontroll. Algne andmebaasi metaandmete räsi on seotud muutmise tehingu eeltingimusega. Üks apply, seejärel eraldi lugemine; teadmata tulemus ei luba uut apply’d ega commit/push’i.
- **Ajastuse piir:** Ühe eduka pildi kohta üks serveri/andmebaasi RPC-ring vähem; sekundites ajavõitu ei ole tõendatud. web_read ja web_finalize sisemine piir muutub. Võrreldakse kogukestust ja piltide kinnitamise terviketappi, kattuvaid aegu ei liideta.
- **Varem vastu võetud mõõtmine:** Telefonis Garaaz 81,6541 s, arvutis Taivo Garaaz 62,2494 s; mõlemal kümne pildiga teenuse avaldamine õnnestus. Need on kahe üksiku katse kuvatõmmiste andmed, mitte uus mõõtmine ega sama sisendi/võrgu tõend.
- **Tõend ja ajalugu:** docs/continuity/atomic-web-finalization-prepared-20261207.json seob uue sammu kontrollid. service-timing-accepted-20261207.json ning enne vastuvõttu säilitatud history-failid jäävad alles. Täpsed build’i ja pakendi kontrolltõendid on väljastatava paketi proof-kaustas.

## Tegelik kohalik katse

- 38/38 rakendustesti neljast failist; fail/cancelled/skipped/todo kõik 0. Uus tehingu haru, täisbaitide kontroll, täpne vastus, vana osaline seis, kadunud vastus ja tegelik serverikoost on kaetud.
- Kohalik PostgreSQL 17.6: 30/30 kontrolli. Sünteetiline Auth/Storage ja andmed; 26 sõltuva funktsiooni tegelikud säilitatud definitsioonid ning õigused. See pole hosted täislepingu ega päris fotode pilvekatse.
- Kaks päris PostgreSQL-i ühendust kontrollisid vana ja uue kinnitustee lukkude koostoimet mõlemas suunas. Piiratud lukutõrge pöörab uue kirjutuse tagasi. Teise sammu keeldumise järel ei püsi esimese uus kinnitus.
- SQL-kviitungi parser: 12/12 kontrolli; puuduvad, lisatud, korduvad või valed väljad, etapp/nonce, tundmatu seis ja lepingu erinevus ei anna usaldatud tulemust.
- Paketi sulgemine nõuab sama lähtepuu värsket Next.js build’i ja HANDOFF_CHECK=PASS tulemust; tegelikud logid, lähteräsid ja 22 marsruudi artefaktid seotakse proof/validation all. Eraldi brauseri kasutuskatset ettevalmistuses tehtuks ei loeta.

## Production / kasutajaliides

- Viimane vastu võetud versioon on cf2f72b / main / Ready / Production; kasutaja kinnitas avaldamise edu telefonis ja arvutis.
- Uue ühise lõppkinnituse lähtekood ja kohalikud katsed ei tõenda selle rakendamist Macis ega pilves. Uut SQL-i, commit/push’i või Verceli paigaldust pole selles ettevalmistuses tehtud.
- Pärast uut Maci raportit ja sama commit’i Ready / Production kinnitust tehakse üks kümne pildiga teenuse katse, galerii järjekorra ning järgmise vormi kontroll ja salvestatakse ajaraport.

## Üks järgmine töö

Laadi alla selqiro-pildi-lopukinnitus-20261207.zip, paki Downloads-kaustas lahti ja käivita üks kord: python3 -I -B "$HOME/Downloads/selqiro-pildi-lopukinnitus-20261207/uuenda.py" --publish. Saada selle jooksu Finderis valitud JSON-raport ning VALMIS korral sama uue commit’i Verceli Ready / Production vaade. STOP korral saada raport; käsku ei korrata pimesi.

**Peatumisel:** Juba lõpetatud paigaldajaid, vana SQL-i ega vastu võetud katsete seeriat ei korrata. Kasutaja failid, sisu, mustandid ja päevikud säilivad. Tundmatu andmebaasileping peatab enne uut kirjutust; teadmata apply järel on lubatud ainult sama katse eraldi lugemine. Maci tegelik haru/HEAD/tööpuu/index/lähtepuu/remote kontrollitakse iga uue kirjutuse eel.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva uue paketi ainus Maci käsk ja tagastatav tõend.
- docs/continuity/atomic-web-finalization-prepared-20261207.json — tegelikud kohalikud kontrollid ja veel tegemata Maci/pilve piir.
- docs/architecture/service-web-finalization-20261207.md — uus tehing, säilivad kaitsed, taastamine ja ajastuse tähendus.
- supabase/repairs/20261207_atomic_web_finalization/README.md — uus lisav funktsioon ning kohaliku ja hosted lepingu tõendi piir.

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

- Maci viimane vastu võetud raport: /Users/taivo/selqiro, main, HEAD cf2f72ba279fab35997d5cc89e71485adc6e6efd, puhas lõppseis ning origin https://github.com/Taivo17/selqiro.git. Uus muudatus on eraldi arenduse töökaustas ja allalaaditavas paketis; Maci tegelik seis kontrollitakse käivitamisel värskelt.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.
- Viimane tegelikult õnnestunud SQL-rakendus kasutas r2 paketi fikseeritud Supabase Management API rada olemasoleva projektiga. SERVICE_ACCESS.json vanad CLI-kuupäevad on ajalooline tõend, mitte uue login/repair/apply käsk.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
