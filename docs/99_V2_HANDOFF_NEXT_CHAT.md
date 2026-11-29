<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 29.11.2026 Europe/Tallinn — avaliku profiili kaart vastu võetud; ettevõtte aadressipunkt ASUKOHT-1C ette valmistatud

## Praegune checkpoint

Üks aktiivne töö on ASUKOHT-1C: ettevõtte täpse aadressipunkti valimine ja avalikul profiilikaardil näitamine. Varasem ASUKOHT-1B kaart on ae2f51c paigaldusraporti, sama commiti Ready / Production pildi ning kasutaja kinnituse järgi vastu võetud. Uus aadressipunkt on eraldi arenduskeskkonnas ette valmistatud; Maci paigaldus, SQL rakendamine, commit/push ja uue tootmisversiooni vastuvõtt on ootel. Konto kustutamise tervik jääb pooleli ja pausile.

## Lähtekood ja tõendi piir

- **Vastu võetud alus:** ae2f51c8528ffcd5642c19b90cbc43d3d246bce4; puu 423de219e15148d88f42ba88b2a08bd95c1d3828; 2529 lähtefaili. Git https://github.com/Taivo17/selqiro.git. 28.11 kaardiraport 1420116 baiti, SHA256 45cd2f685c15f2b09a160810f104d77fbdd304e6a6e14e9df59a33faa7f2dd80; üks SQL rakendamine ja eraldi verify, commit/push kontrollitud.
- **GitHubi ühendus:** 29.11 ühendatud GitHubi tööriist ning värske git-kloon kinnitasid sama main-HEAD-i. Uus töö on eraldi kohalikul harul work/business-address-point-20261129. Kasutaja Maci hetke tööpuud sellest ei tuletata; uuendaja kontrollib seda enne kirjutusi.
- **Valmistatud teostus:** Ettevõtte aadressi teadlik Find → eelvaade → punkti kinnitamine → üks senine profiili salvestus. Uus V3 salvestus delegatsiooniga V2/V1 ühes tehingus ja ühe revisioniga; eraldi täpse punkti tüüp, privaatne hoidla, allkirjastatud riigi/piirkonna/aadressi/revisioni tõend. Asula/piirkonna põhiasukoht säilib.
- **Avalik nähtavus:** Uus avalik v2 projektsioon väljastab täpse punkti ainult business + exact ja kooskõlalise aadressi/piirkonna korral. Peidetud asukoht ei väljasta koordinaate. Eraisik jääb asula/piirkonna täpsusele. Kinnitamata aadress säilitab senise piirkonnakaardi ja aadressiotsingu lingi.
- **Vana kliendi kaitse:** Senised V1/V2 RPC-d ja vastusekujud säilivad. Aadressi muutmise ning kogu kinnitatud piirkonnaväärtuse muutmise triggerid eemaldavad vana täpse punkti ka vana kliendi kirjutuse korral. Sama linnanimi teise source_id või koordinaadiga ei säilita vana hoonepunkti.
- **Seadistus ja ulatus:** Olemasolev GEOAPIFY_API_KEY ja ühine päringueelarve; uus serveri aadressiotsing kõva riigi- ja kohafiltriga. Uut rakenduse sõltuvust, teenusekontot, API võtit ega Verceli seadistust ei lisata. Ühtegi vana pakkumist ei geokodeerita ega muudeta.
- **Paketi staatus:** Uus pakett selqiro-ettevotte-aadressipunkt-20261129; kavandatud commit Show confirmed business address point on public profile map. Käivitamine ja vastuvõtt: docs/continuity/BUSINESS_ADDRESS_POINT_INSTALL_20261129.et.md. Väljastatud varasemaid pakette ei muudeta.
- **Tõendipiir:** 145 sihitud rakenduskontrolli, 37 PostgreSQL native kontrollrühma, 6 SQL-kinnituse parseri rühma ja 22 uue uuendaja kontrolli läbisid. Range TypeScript, värske Next 16.4.6 production-build ning 9 Chromiumi brauserijuhtu läbisid. Brauser kasutas sünteetilist kontot/transporti, välised kaardipäringud katkestati. Live geokodeerimist, tootmise SQL-i ega Maci kirjutusi ettevalmistuses ei tehtud.
- **Konto kustutamise seis:** Vastu on võetud active-only alus ja varasemad lugemise/kirjutuse kaitsed. Uued profiili/kaardi rajad säilitavad konto- ning blokeeringukontrollid. Konto sulgemine, taastamine, lõppkustutus ja ülejäänud omaniku kirjutuste/meedia lõppkinnituste kontrollid on eraldi lõpetamata töö.

## Tegelik kohalik katse

- 145/145 fookustesti, 0 ebaõnnestumist ja 0 vahelejätmist: senise asukohavaliku server/klient, avaliku profiili konto/kaardi regressioonid ning uue aadressipunkti server/klient/kaart. Kasutatakse päris TypeScripti mooduleid ja sünteetilist transporti; API võtmeid ja päris kontosid pole vaja.
- 37/37 PostgreSQL 17.6 kontrollrühma ning 6/6 range SQL-kinnituse parseri rühma läbisid. Eraldi ühendustega kontrolliti CAS-konkurentsi, sõltumatut kontot ja kontooleku lukke; samuti atomaarset rollbacki, vanu kirjutusi ja avalikku privaatsust. Eraldatud server peatati; live andmebaasi ei kasutatud.
- Range tsc --noEmit --incremental false läbis. Värske production-build läbis sünteetilise .invalid Supabase URL-i ja sünteetilise avaliku võtmega; allikate räside enne/pärast võrdlus oli muutusteta. Esimene puhta keskkonna build peatus puuduva Supabase seadistuse tõttu; seda ei loeta läbituks.
- 9/9 tegelikku Chromium 158.0.8127.0 brauserijuhtu läbisid: valik ja üks salvestus, taaslugemine, aadressi/piirkonna muutus, eraisik ja peitmine, hilinenud vastused, kadunud salvestusvastuse järelkontroll ning tühi/aegunud tulemus. 0 JS-viga ja 0 allikamuutust; töölaua ning 390px mobiili kuvatõmmised üle vaadatud, ülevoolu ei ole. Sünteetiline RPC/HTTP; 8 välist päringut katkestati. Päris Geoapify vaste ja kaardipaanid jäävad tootmise vastuvõttu.
- 22/22 uut uuendaja sihitud sünteetilist kontrolli läbisid, subprocess ja võrk olid keelatud. Tegelik ae2f51c kasutajaraport läbis uue vastuvõtukontrolli; neli lukku säilitavad kaheksa varasemat raportikoopiat. Eelmise paketi ajaloolist 49 kontrolli ei korratud ega esitata selle paketi uue tõendina. Uue paketi räside ja lahtipakkimise kontroll seotakse lõpliku väljastusega.

## Production / kasutajaliides

- Viimane vastu võetud tootmise commit on ae2f51c8528ffcd5642c19b90cbc43d3d246bce4. 28.11 paigaldusraport, 29.11 lisatud sama commiti Ready / Production pilt ja kasutaja „kaart on olemas” kinnitus on olemas. Profiili asukohavalik ning varasem tööotsingu jaotus jäävad vastu võetuks.
- ASUKOHT-1C aadressipunkti Maci raportit, live SQL rakendamist, GitHubi pushi ega uue commiti Ready / Production tõendit veel ei ole. Uue pakkumise eeltäide, kaugusotsing ja ajutine teenusekoht ei kuulu sellesse paketti.

## Üks järgmine töö

Laadi selqiro-ettevotte-aadressipunkt-20261129.zip alla, paki Downloads-kaustas lahti ja käivita üks kord python3 -I -B "$HOME/Downloads/selqiro-ettevotte-aadressipunkt-20261129/uuenda.py" --publish. Saada lõpus näidatud uus JSON-raport. Kontrolli sama uue commiti Ready / Production ning ettevõtte aadressi otsimist, punkti teadlikku kinnitamist, salvestuse taasavamist, avalikku markerit ja peidetud asukohta. Seejärel jätkub ASUKOHT-2. Vana kaardipaketti ega metadata kontrolli ei korrata.

**Peatumisel:** Peatumisel säilib ASUKOHT-1C ning lahendatakse sama käigu raportis näidatud konkreetne põhjus. Ära korda lõpetatud pakette ega kinnitamata SQL-kirjutust. Eraldi verify ei asenda puuduvat pärast-COMMIT kinnitust. Kui main või kasutaja tööpuu on edasi liikunud, säilita muudatused ja vaata uus lähtealus üle. Vanad NEXT/CURRENT pealkirjad on ajalugu.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md ja BUSINESS_ADDRESS_POINT_INSTALL_20261129.et.md — üks järgmine käsk, raport ja vastuvõtt.
- docs/architecture/business-address-point-v1-20261129.md ja supabase/releases/business-address-point-v1/README.md — uus kitsas leping, õigused, ühilduvus ja tõendipiir.
- docs/architecture/profile-location-v1-20261127.md ja public-profile-map-v1-20261128.md — vastu võetud senised lepingud; nende vanu paigalduskäske ei korrata.
- docs/architecture/location-country-20261127.md — säilivad riigipiiri, uute mustandite ja vanade pakkumiste otsused; ASUKOHT-2/3/4.
- docs/architecture/account-deletion-status-20261127.et.md ja sama JSON — konto säilivad kaitsed ja pooleliolev tervik; followed-news-grouping-20261124.md — hilisem Uudiste töö.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B on vastu võetud; üks aktiivne töö on ASUKOHT-1C ettevõtte täpne aadressipunkt, seejärel ASUKOHT-2. Konto sulgemine, Uudised, esiletõstmine ja reklaamid on pausil säilinud tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

- Kasutaja Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Uuendaja eeldab ae2f51c lähtealust, olemasolevaid sõltuvusi ja nelja varasema käigu raporteid/privaatseid päevikuid; kaheksa faili säilivad.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ja Supabase CLI 2.117.0 jäävad samaks. Testimise Linuxi PostgreSQL/Chromium runtime asub eraldi rakendusest. Rakenduse package.json ja package-lock.json ei muutu. Senine Geoapify võti jääb ainult serverisse.
- Järjekord: lähtealuse kontroll → piiratud lähtekoodimuudatus → fookustestid → värske build → SQL metadata eelkontroll → kuni üks kirjutus → pärast-COMMIT kinnitus → eraldi verify → commit/push → sama versiooni Vercel ja kasutuskontroll.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
