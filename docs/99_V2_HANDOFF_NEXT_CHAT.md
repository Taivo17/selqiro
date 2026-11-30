<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 30.11.2026 Europe/Tallinn — ettevõtte aadressipunkti kasutustee vastu võetud; ASUKOHT-1C valiku selgitus ette valmistatud ja kontrollitud

## Praegune checkpoint

Ettevõtte aadressipunkt on commitis 36a83f4 paigaldatud ning Maci raporti, sama commiti Ready / Production pildi ja kasutaja 30.11 kinnituse järgi vastu võetud: punkt salvestub ning avalikul profiilil on täpne marker. Üks aktiivne väike töö on ASUKOHT-1C aadressivaliku selgitus, sest otsingutulemuse rida paistis kasutajale tavalise tekstina. Uus parandus on eraldatud keskkonnas ette valmistatud ja kontrollitud; Maci paigaldus, uus commit/push ning tootmises vastuvõtt on ootel. Järgneb ASUKOHT-2. Konto kustutamise tervik jääb pausile.

## Lähtekood ja tõendi piir

- **Vastu võetud alus:** 36a83f4f360c5dede2a436dbe3f88b7d8644d084; puu 9d95b80b7910b129e8c0182bb70cc551c4206f1b; 2572 lähtefaili. Git https://github.com/Taivo17/selqiro.git. 29.11 aadressipunkti Maci raport: 1504820 baiti, SHA256 f05cf7a631b50bf17047256f62c585a06abf8c7107a5244c47fa13581fcced92; tests/build/SQL/push on käsutõenditega kooskõlas.
- **Arenduskeskkond ja Mac:** Uus eraldatud arenduskloon on 36a83f4 lähtealusel, haru work/address-picker-clarity-20261130. Viimane Maci tõend on kasutaja 29.11 lõpetatud paigaldusraport. Kohaliku arendusklooni lugemine ei tõenda Maci praegust tööpuud; uus uuendaja kontrollib tegelikku lähtealust, indexit, tööpuud ja remote’i enne kirjutusi.
- **Kasutaja vastuvõtt:** 30.11 viis kuvatõmmist kell 10.36–10.38 näitavad valitud, veel salvestamata punkti, seejärel salvestatud profiili olekut ning täpset markerit avalikul profiilil. Kasutaja kinnitas salvestamise toimimist. Peidetud asukoha tootmiskäiku nendest piltidest ei tuletata.
- **Aktiivne kasutajaliidese parandus:** Ettevalmistatud paranduses on aadressiteksti kõrval eraldi Näita kaardil nupp. Eelvaates on esmane tegevus Kasuta seda punkti; valitud, veel salvestamata punkti juures juhis kasutada lehe Salvesta muudatused nuppu. Senine valik → eelvaade → kinnitamine → üks profiili salvestus jääb samaks.
- **Säiliv andmeleping:** Sessiooni, API ja andmebaasi lepingud ei muutu. Täpne punkt on eraldi asula/piirkonna põhiasukohast, ainult ettevõtte teadlikuks valikuks. V3 üks salvestus ja revision, vana V1/V2 ühilduvus, aadressi/asukoha sidumine, konto kontrollid ning peidetud/eraisiku piirid säilivad.
- **Paketi staatus:** Uus selqiro-aadressivaliku-selgitus-20261130 on kohalikult ette valmistatud ja kontrollitud; lõplik ZIP-i tervikluse tulemus seotakse väljastamisel eraldi paketikontrolli tõendiga. Uuendaja lisab lähtekoodimuudatuse, kontrollib üleandmise kooskõla, teeb Macis värske build’i ja commit/push-i. Rakendustestid ning brauserikontroll on tehtud ettevalmistuses; Macis neid ega SQL-i ei korrata. Juhend: docs/continuity/ADDRESS_PICKER_CLARITY_20261130.et.md.
- **Konto kustutamise seis:** Active-only alus ja varasemad lugemise/kirjutuse kaitsed on vastu võetud. Konto sulgemine, taastamine, lõppkustutus ning ülejäänud omaniku kirjutuste/meedia lõppkinnituste kontrollid on eraldi lõpetamata töö.

## Tegelik kohalik katse

- 29.11 Maci paigaldusraportis läbisid 145/145 rakenduskontrolli ning värske Next.js 16.4.6 build. Nende väljundiräsid vastavad käsukirjetele. SQL before/applied/after vastused ning push’i järel tehtud remote’i kontrollid vastavad 36a83f4 vastuvõtule; vastuvõtul teste ega paigaldajat ei korratud.
- Aadressipunkti varasemad 37 PostgreSQL 17.6 kontrollrühma, 6 SQL-kinnituse parseri rühma, range TypeScript, 9 sünteetilise transpordiga Chromiumi juhtu ja 22 uuendajakontrolli on eelmise väljalaske ettevalmistustõendid. Neid ei esitata uue kasutajaliidese paranduse kontrollidena.
- Uue valiku selgituse 11/11 olemasolevat sihitud kliendi/juhtnuppude kontrolli läbisid; 0 viga, vahelejätmist, katkestust ja todo’t. Värske npm run build koos TypeScriptiga läbis Next.js 16.4.6 peal eraldatud Linuxi kloonis sünteetilise .invalid Supabase seadistusega. Muudetud on kaks UI faili ning kahe olemasoleva testi selektorid/tekstivõrdlus; sessioon/server/SQL ei muutu.
- Uue paranduse 9/9 Chromium 158.0.8127.0 brauserijuhtu läbisid: 0 JS-viga, kontrolliviga ja allikate muutust. Töölaua ning 390px mobiili kuvatõmmised on visuaalselt üle vaadatud; mobiili scrollWidth on 390. Konto/RPC/HTTP on sünteetilised ja välised kaardipäringud katkestati. Päris Geoapify, kaardipaanid ning uus tootmisversioon ei ole selle katsega tõendatud.
- Uue uuendaja 11/11 sihitud kontrolli läbisid, sealhulgas paketi sulgemine ja laadimine ning muudetud payloadi tagasilükkamine. Katsetati sünteetilist töövoogu ja tegelikke kohalikke faile; päris Maci, push-i, rakenduse build’i, SQL-i ega võrku selles uuendajakatses ei käivitatud. Lõpliku väljastatava ZIP-i kontroll on eraldi paketitõend.

## Production / kasutajaliides

- Viimane vastu võetud tootmise commit on 36a83f4f360c5dede2a436dbe3f88b7d8644d084. 29.11 Maci raport lõpetas edukalt ühe SQL rakendamise, pärast-COMMIT kinnituse, eraldi verify ja commit/push-i. Sama commiti Vercel Ready / Production kasutajapilt on vastu võetud.
- 30.11 kasutaja kinnitus ja viis kuvatõmmist kinnitavad ettevõtte aadressi valimist, punkti salvestumist ning täpse markeri ilmumist avalikul profiilil. Peidetud asukoha eraldi tootmiskontrolli tõend puudub; selle käitumist kontrolliti eelmise väljalaske kohalikes katsetes.
- Uus aadressivaliku selgitus on ette valmistatud ja kohalikult kontrollitud. Uue paketi Maci paigaldust, commit/push-i, Verceli deployment’i ega selle muudetud juhtnuppude tootmises vastuvõttu pole veel tehtud.

## Üks järgmine töö

Laadi selqiro-aadressivaliku-selgitus-20261130.zip alla, paki see Downloads-kaustas lahti ja käivita python3 -I -B "$HOME/Downloads/selqiro-aadressivaliku-selgitus-20261130/uuenda.py" --publish. Saada selle käigu uus JSON-raport; kontrolli sama uue commiti Ready / Production ning Näita kaardil → Kasuta seda punkti → Salvesta muudatused kasutusteed. Järgneb ASUKOHT-2. Lõpetatud aadressipunkti- ega kaardipaketti ei korrata.

**Peatumisel:** Peatumisel säilib sama väike ASUKOHT-1C parandus ning lahendatakse uue käigu raportis näidatud konkreetne põhjus. Ära korda lõpetatud paigaldajaid ega SQL-i. Kui main või kasutaja tööpuu on edasi liikunud, säilita muudatused ja vaata lähtealus üle. Vanade NEXT/CURRENT pealkirjade ning väljastatud paigaldusjuhiste käsud on ajalugu.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md ja ADDRESS_PICKER_CLARITY_20261130.et.md — aktiivse paranduse staatus, üks uus käsk ning kasutuskontroll.
- docs/architecture/business-address-point-v1-20261129.md — vastu võetud aadressipunkti leping. BUSINESS_ADDRESS_POINT_INSTALL_20261129.et.md säilib varasema väljalaske juhisena; selle käsku ei korrata.
- docs/architecture/profile-location-v1-20261127.md ja public-profile-map-v1-20261128.md — säilivad asula/piirkonna ning avaliku kaardi lepingud.
- docs/architecture/location-country-20261127.md — uute mustandite eeltäite, riigipiiri ja vanade pakkumiste otsused; hilisemad ASUKOHT-2/3/4.
- docs/architecture/account-deletion-status-20261127.et.md ja sama JSON — konto säilivad kaitsed ja pooleliolev tervik; followed-news-grouping-20261124.md — hilisem Uudiste töö.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B ja ettevõtte aadressipunkti salvestus/avalik marker on vastu võetud. Üks aktiivne töö on ASUKOHT-1C valiku selgitus, seejärel ASUKOHT-2. Konto sulgemine, Uudised, esiletõstmine ja reklaamid on pausil säilinud tööjärjes. Reklaamija ei ole kolmas kontotüüp.
- Uudised koondab ainult kasutaja valitud jälgitavate poodide/profiilide sisu. Eraisiku ja ettevõtte tavapärane osalemine säilib. Uue kuulutuse avaldamist, olemasoleva muutmist/pikendamist ja eraldi teadet ei käsitleta automaatselt ühe ja sama uue sündmusena.
- Uudiste lahendus peab olema serveris piiratud ja indekseeritud lehekülgedega. Kogu jälgimisnimekirja või kogu voo brauserisse laadimine ei ole uue V2 lahenduse alus. Suurt samaaegsust ei loeta tõendatuks väikese kasutustee ega ühe kliendi sünteetilise katse põhjal.
- Uudiste 4 eelvaadet ja pakutud 7 päeva algvaade on teostusettepanekud. Vanemad perioodid jäävad kättesaadavaks. Nelja eelvaate nägemine ei märgi kõiki teisi kuulutusi loetuks; suur lisamiskogus ei tõrju poe eraldi teadet välja. Näidiskujunduses olevad poed, hinnad ja kogused on kujuteldavad.
- Fotobaitide välissalvestus ja andmebaasi tehing ei ole ühine tehing. Uus valmisoleku ja sõnumisse kinnitamise kontroll tõkestab hilinenud omaksvõtu; poolelioleva välise kirjutuse lõppu ega vana avaliku faili URL-i kohest kadumist sellega ei lubata. Koristamise ja lõppkustutamise töö jääb eraldi.
- Pakkumislink lisatakse ühe teadliku kontaktiavamise kohta järgmisele sõnumile, mitte ainult üks kord kogu vestluse ajal. Sama pakkumise hilisem uus avamine võib selle uuesti lisada. Kaardi automaatne lisamine igale sõnumile ja eraldi Lisa link uuesti tegevus ei kuulu kokkulepitud lahendusse. Kasutaja võib enne saatmist ootel kaardi eemaldada. Vestluse päises on viimati tegelikult jagatud pakkumise nimi ja klõpsatav link; saatmata või eemaldatud kaart päist ei muuda. Sama käitumine kehtib tavakuulutusele, hobusekuulutusele, teenusele ja tööle.
- Töökuulutuse konto kontroll ei aktiveeri sulgemist. Tulevane sulgemine teeb Auth/konto-oleku ülemineku ja COMMIT enne profiili/sisu lukkude võtmist eraldi tehingus; vastupidist lukujärjekorda ei lisata.
- Valitud riik on range otsingupiir; keskpunkt peab kuuluma samasse riiki. Kõik sobivuse/nähtavuse filtrid rakenduvad enne serveri kaugusjärjestust ja lehekülge. Tühi tulemus ei laienda otsingut naaberriiki. Ülemaailmne režiim on hilisem töö.
- Eraisiku avalik koht ja kaugus lähtuvad asula/piirkonna punktist. Täpne koht on ainult ettevõttele teadlikul valikul. Teenindusala, teenuse ajutine koht, tegelik töökoht ja kauba kättesaamise koht on eraldi tähendused; puuduvat punkti ei asendata salaja profiili või (0,0) punktiga.
- Vanade pakkumiste asukohti ei geokodeerita, täideta ega teisendata automaatselt. Need säilivad detailis ja senistes vaadetes; uude lähedusotsingusse ei anta neile väljamõeldud kaugust. Profiili uus põhiasukoht ei liiguta olemasolevaid pakkumisi.
- Otsingukoht ei muuda profiili põhiasukohta. Eeltäide on ainult aktiivse profiili puutumata uue mustandi ühekordne koopia; käsitsi valik, taastatud mustand ja pooleliolev avaldamiskäsk on ülimuslikud. Hobuste senine turupiirang säilib.
- Ajutine teenusekoht on hilisem eraldi etapp: üks käsitsi asukoht, algus/lõpp, aegumine ja tühistamine. See ei ole GPS-jälgimine, saadavuse garantii ega teenuse avaldamise pikendamine. Vana sisuhetktõmmise kviitungeid ei muudeta.

## Keskkond

- Kasutaja Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Uue uuendaja lähtealus on 36a83f4; tegelik Maci haru, HEAD, tööpuu/index ja remote kontrollitakse enne kirjutusi. Varasemad raportid ja päevikud säilivad.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ja olemasolevad sõltuvused säilivad. Uus kasutajaliidese parandus ei muuda package.json-i/lukufaili, Geoapify seadistust ega andmebaasi; varasem CLI pin jääb ajaloolise SQL-vastuvõtu tõendiks.
- Uue paranduse ettevalmistuses tehakse sihitud testid, build ja brauserikontroll. Macis: täpne lähtealuse ja raporti kontroll → piiratud lähtekoodimuudatus → üleandmise kooskõla kontroll → värske build → commit/push → sama versiooni Vercel ja juhtnuppude kasutuskontroll. Rakendusteste, brauserikatseid ega SQL-i Maci uuendaja ei käivita.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
