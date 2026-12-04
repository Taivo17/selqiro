<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 04.12.2026 Europe/Tallinn — 7d9d97a alus ning 20.27 puhastustingimuste lugemine vastu võetud; TEENUS-PUHASTUSE-KAIVITUS-20261204 ette valmistatud

## Praegune checkpoint

7d9d97a rakenduse paigaldus ja sama versiooni Ready / Production on kinnitatud; kasutaja Milline Vedu teenus ei avaldu endiselt kümne fotoga. Uus 20.27 lugemine leidis kahe anonüümse konto vanima avaldatud tavakuulutuse SOURCE-faili puhastustingimused täidetuks, kuid ei käivitanud koristust. Kohalikus koodis on kinnitatud liiga range lease-aja kontrolli viga. Uus rakenduse parandus piirab konto koristuse kestust ja lisab sama päringu tulemuse allalaadimise. Uued sihitud katsed ja build on läbitud; selle paranduse Maci paigaldus ning tegelik mahu vabanemine ja teenuse avaldamine vajavad veel kinnitamist.

## Lähtekood ja tõendi piir

- **Täpne alus:** 7d9d97a3ad718f232ad017745f399264fa1074cb; puu 97c77eec4728a5e14de6d7cc786cd7e5945ac644; 2763 faili. Lõpetatud rakenduse raporti SHA256 on 6bd726fc309452b1e090f4830f44de4d8bf629d1eb9d781922c6a3730c193775. Uuendaja kontrollib kogu aluspuud, seniseid sõltuvusi ning mõlemat täpset varasemat päevikut enne kirjutusi.
- **Uus tegelik lugemine:** Puhastuse põhjuse raport 1d743a226068c7f9fba8f96a92249eba52fddecc42924f2cc2d53f413c11b34c läbis 54 võrguühenduseta vastuvõtukontrolli. Kahel valitud SOURCE-failil on kõik 17 metaandmetingimust tõese väärtusega, cleanup_state=pending ja eligibility=true. Kontrollitud õigused on olemas; claim_execution_proven=false. Valim ei hõlma kogu järjekorda ega näita tootmise koristuskutse tegelikku tulemust.
- **Kinnitatud koodiviga:** Konto koristuse vastus nõudis endiselt üle 55 sekundi kehtivat lease-aega. Viiesekundine RPC ja sama SQL-kutse teine sobivuskontroll võivad sellest ajast ära kulutada. Nii võis korrektne claim-vastus kliendis tagasi lükatud saada enne failitoimingut. See on lähtekoodis ja uues sünteetilises kontrollis kinnitatud; konkreetse tootmispäringu täpne etapp oli varem varjatud.
- **Paranduse piir:** Üks konto koristuskäik saab 25 sekundi kogupiiri: 20 sekundit tööks ja viis lõpetamise kviitungiks. Claim-päring on kuni kümme sekundit, ülejäänud tööaja piires; selle konto tee nõuab üle 30 sekundi säilinud lease-aega. Üldise puhastustee 55 sekundi nõue, täpne muutumatu failiseos, kustutuse ja puudumise kontroll ning püsiv SQL-kviitung säilivad. SQL-i ega mahu käsitsi nullimist ei lisata.
- **Raport ja mahupiir:** Teenuse salvestustõrke juurde lisandub range sama päringu piiratud raport, mis ei sisalda konto-, faili- ega muid identifikaatoreid. Varasem 266/0/25 MiB saldo on 19.47 ajalooline lugemine. Kontode anonüümseid järjekorranumbreid ei seostata Milline Vedu või teiste profiilinimedega. Kasutaja kinnitas, et ebaõnnestunud teenus loodi ainult Milline Vedu alt.

## Tegelik kohalik katse

- Uue rakenduse paranduse sihitud katsetes läbis 26 juhtu. Täpsed käsud, juhtumid, lähtefailide räsi ja tulemused on SERVICE_CLEANUP_RUNTIME_ACCEPTANCE_20261204.json failis. Varasemaid kontrolliringe ei korratud.
- Esimene uue muudatuse kohalik build peatus leheandmete kogumisel, sest ettevalmistuse keskkonnast puudus sünteetiline avalik Supabase’i seadistus. Kompileerimine ja tüübikontroll olid läbitud; peatuse tõendid säilivad. Sama rakenduse lähtekoodiga ja lisatud sünteetilise avaliku seadistusega järgmine Next.js 16.4.6 build läbis lõpuni. Sõltuvusi ei paigaldatud. Maci uuendaja kontrollib uue muudatuse sihitud teste, tööüleandmist ja värsket build’i enne commit/push-i.
- Sünteetilised serveri ja kasutajaliidese katsed ei tõenda tootmises failikustutust, vaba mahtu ega teenuse nähtavust.

## Production / kasutajaliides

- Viimane kinnitatud tootmisversioon on 7d9d97a. Uus käivituse parandus on ettevalmistatud, mitte selles üleandmises tootmisena kinnitatud.
- 20.27 lugemine oli ainult READ ONLY / ROLLBACK. Kaks positiivset valimit ja õiguste kontroll ei tõenda, et Vercelis tehti claim, DELETE või püsiv lõpetamise kviitung.
- Avalike piltide katkendlik laadimistõrge ja kasutaja kirjeldatud aeglus on endiselt eraldi lahtine kasutusprobleem.

## Üks järgmine töö

Paigalda üks uus selqiro-teenuse-puhastuse-kaivitus-20261204 pakett INSTALL-juhise käsuga. Saada selle lõpetatud JSON-raport ja sama commit’i Ready / Production kinnitus. Seejärel tee üks kontrollitud katse sama poolelioleva Milline Vedu teenusega; tõrke korral laadi alla vormis pakutud sama päringu raport. Edu nõuab teenuse nähtavust nii Minu alas kui ka avalikus vaates koos valitud fotodega.

**Peatumisel:** Peatumisel säilita raport, pooleliolev vorm ja päevikud. Uuendaja ei korda varasemaid SQL-i päringuid, teste ega build’i. Uue katkenud kontrolli ebakindlat tulemust ei käsitleta õnnestumisena. Uus commit/push saab jätkuda ainult oma seotud tõendite põhjal; serveri mahtu ega faile käsitsi ei muudeta.

## Loe ainult vajalikku

- docs/continuity/SERVICE_CLEANUP_RUNTIME_INSTALL_20261204.et.md — üks paigalduskäsk ning järgmise kasutuskatse vastuvõtt.
- docs/architecture/service-cleanup-runtime-20261204.md — ajapiirid, lease-kontroll, nõutavad kustutuse tõendid ja piiratud raport.
- docs/continuity/SERVICE_CLEANUP_RUNTIME_ACCEPTANCE_20261204.json — täpsed eelraportid ning uue ettevalmistuse katsed ja build.
- docs/continuity/history/service-cleanup-runtime-base-7d9d97a-20261204/ — kolm eelmise üleandmise faili säilivad bait-baidilt. Konto sulgemine, asukoha järgmist etappi puudutavad tööd ja Uudised jäävad senisesse tööjärjekorda.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C, ASUKOHT-2, PAKKUMISED-UX-1, TEENUS-TAAS-1 ja TEENUS-OLEK-1 on paigaldatud. TEENUS-FOTO-1 on paigaldatud d1ac589. TEENUS-MAHT-KORISTUS-20261204 on paigaldatud 88ad336, kuid kasutuse vastuvõtt on pooleli. TEENUS-TAASKATSE-20261204 on paigaldatud 7d9d97a. Aktiivne töö on TEENUS-PUHASTUSE-KAIVITUS-20261204; avalike piltide algse tõrke põhjus on veel lahtine. Konto sulgemine, Uudised, esiletõstmine ja reklaamid jäävad pausile oma tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

## Keskkond

- Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Uue töö täpne alus 7d9d97a. Muutuvad ainult seotud paketi loetletud failid.
- Next 16.4.6, React 19.2.4 ja Sharp 0.35.5 koos seniste sõltuvuste ning native-baitidega säilivad. Uuendaja ei paigalda sõltuvusi ega loe Supabase’i ligipääsu.
- Ettevalmistus toimus eraldatud keskkonnas. Uuendaja ise ei käivita SQL-i, Storage toiminguid ega konto koristust; uue rakenduse tegelik päring vajab eraldi vastuvõttu.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
