<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 04.12.2026 Europe/Tallinn — d1ac589 paigaldus ja edukas mahupäring vastu võetud; TEENUS-MAHT-KORISTUS-20261204 ette valmistatud

## Praegune checkpoint

Viimane täpne mahupäring õnnestus. Raporti kontol 1 on 150 MiB avaldatud kuulutuste SOURCE-reserveeringuid ning 116 MiB kustutatud tavakuulutuste lõpetatud üleslaadimisi. Senine avaldatud SOURCE koristus ei vali seda viimast rühma. Ettevalmistatud kitsas parandus lisab selle automaatsesse konto taastamisteesse. Uut Maci paigaldust, tegelikku mahu vabanemist ega kümne foto avaldamise tootmiskatset ei ole veel kinnitatud. Avalike piltide esialgse HTTP-tõrke põhjus jääb eraldi lahtiseks.

## Lähtekood ja tõendi piir

- **Vastu võetud alus:** d1ac589ea697df36f607d4d21e03a81e8dded271; puu a652a2a849a63c74493e957967919770fd80ea5a; 2730 faili. Git Taivo17/selqiro, main. Lõpetatud jätku raport 04.12 kell 14.52.32 Tallinn: 1026327 baiti, SHA256 136ba431022ad637b33a1f3282023c49117d360670240a8a97a73b9916afa0d1; commit/push verified. Sama versiooni Ready / Production on kasutaja pildil. Vanu paigaldajaid ei korrata.
- **Uus kinnitatud lugemine:** SERVICE_CAPACITY_ACCEPTANCE_20261204.json: 04.12 kell 16.57.12 Tallinn, üks päring, HTTP 201 ja täielik vastus. Raport 28469 baiti, SHA256 ea31a1a1e80dc6774a9b81b87d83dd36be1da8ebc4e196fe65dfb0cff4c64530. Kokku hõlmatud 17 objekti / 341 MiB; see ei ole kogu konto mahusaldo. Lugemine ei muutnud andmeid ega faile.
- **Põhjendatud parandus:** Kontol 1 jääks pärast senise 150 MiB SOURCE-rühma koristamist alles 116 MiB terminalseid reserveeringuid. Kümne uue foto reserveering on 290 MiB ja lõpetamata mahu piir 300 MiB: 116 + 290 = 406 MiB. Kõik kaheksa terminalse rühma objekti kuuluvad tavakuulutustele, nende katsed on deleted ja üleslaadimissessioonid completed + verified. Värske sobivus otsustatakse siiski iga töö võtmisel ja lõpetamisel serveris.
- **Uus SQL-leping:** Kaks service-role RPC-d valivad ja lõpetavad ainult kustutatud tavakuulutuse täpselt seotud SOURCE/WEB objekti. Uus privaatne muutumatu kviitung tõendab terminalse WEB lõpetamist. Auth/konto aktiivsuse lukk eelneb identiteedi ja sisu lukkudele. Vanad teenuse, hobuse, avaldatud SOURCE ja eemaldatud WEB tõendiharud säilivad. Üldist lõpetamata hosted-üleslaadimise tühistamist ei aktiveerita.
- **Rakenduse käitumine:** Senine avaldatud SOURCE koristus ja uus kitsas terminalne koristus jagavad 25 sekundi / 20 objekti piiri. Üks kordusettevalmistus kasutab täpselt sama päringut vaid teadaoleva mahutõrke ja vähemalt ühe kinnitatud vabastuse järel. Kustutatud tavakuulutuse kinnitatud eemaldamine käivitab samuti taustakoristuse. Aktiivsed kuulutused ja avalikud pildid ei kuulu uue terminalse valiku hulka.
- **Paigaldus:** Uus selqiro-teenuse-mahu-parandus-20261204 pakett kontrollib täpset allikat, sõltuvusi ja kaht lõpetatud raportit; rakendab failid; teeb uued sihitud testid, handoff-kontrolli ja värske build’i; saadab ühe eelseisu ja järelseisu kontrolliga SQL-tehingu; kinnitatud tulemuse järel teeb commit/push-i. Paigaldaja ei saada fotode DELETE-päringuid ega nulli mahuarvestust.

## Tegelik kohalik katse

- 107/107 rakendustesti läbisid: 31 senise SOURCE-koristuse testi, 17 konto koondkoristuse testi ja 59 avaldamishaldurite testi. Kaetud on kümne foto sama päringu kordus, katkestus, vigane vastus, teadmata kustutustulemus ja eemaldamise järel käivituv töö. Need on sünteetilised serveripiiri katsed, mitte päris teenuse avaldamine.
- PostgreSQL 17.6 käitas päris PL/pgSQL-i, rolle ja tehinguid eraldatud sünteetilises andmebaasis. Katsete täpne arv ja räsid on paranduse tests/native.py väljundis ning paketi proof/sql tõendites. Kontrollitakse terminalset SOURCE/WEB lõpetamist, kviitungeid, ajaloolise identiteedi volitust, konto ligipääsu kadumist, aegunud töövõtit, metadata puudumist/konflikti ning seniseid tõendiharusid. Single-user-katse ei tõenda samaaegseid ühendusi.
- Uuendaja 24/24 võrguühenduseta katset läbisid: üks kavatsus ja päring, protsessi/raporti seosed, täielik kinnitus, tundmatu tulemuse mitte kordamine ning kinnitatud SQL-i järel commit’ini jätkamine ilma testide või SQL-i korduseta. Lõplikud paketi räsid kontrollitakse enne väljastamist.
- Värske Next.js 16.4.6 build läbis, kõik üheksa nõutud marsruuti on olemas ja kontrollitud rakendusallikate räsid säilisid. Esmalt peatus Turbopack eraldatud koopia välise node_modules sümbollingi tõttu; sõltuvuste kohalik koopia lahendas selle. Sõltuvusi ei paigaldatud ja konfiguratsiooni ei muudetud. Brauseri tootmiskatse ja tegelik Storage kustutus on ootel.

## Production / kasutajaliides

- Viimane kinnitatud tootmisversioon on d1ac589. Uut paigaldust ega mahtu vabastavat toimingut pole selle seisukirje koostamisel tehtud.
- Mahupäringu õnnestumine kinnitab kirjeldatud reserveeringud. See ei kinnita kogu konto vaba mahtu, algse kümne foto katse täpset veavastust ega Storage objektide kustutamist.
- Uue paranduse vastuvõtuks on vaja uut Maci JSON-raportit, sama commit’i Verceli Ready / Production olekut ning üht tegelikku kümne foto teenuse avaldamist. Avalike piltide algset tõrget/kiirust tuleb hinnata eraldi päris HTTP-tulemusega; see parandus ei anna sellele lahendatuse märget.

## Üks järgmine töö

Paki selqiro-teenuse-mahu-parandus-20261204.zip Downloads-kausta. Üks käsk: python3 -I -B "$HOME/Downloads/selqiro-teenuse-mahu-parandus-20261204/uuenda.py" --publish . Saada täpselt real SAADA SEE FAIL näidatud uus JSON-raport. Sama uue commit’i Ready / Production järel järgi TERMINAL_UPLOAD_CLEANUP_INSTALL_20261204.et.md vastuvõttu. Vana mahupäringut ega paigaldajaid ei korrata.

**Peatumisel:** Tundmatut SQL-i tulemust ei korrata automaatselt. Säilita lähtekood, index, kontrollilogid ja sama käigu uus raport. Kui raportit ei teki, saada PEATATUD-rida. Uus parandus puudutab ainult lõpetatud ja kontrollitud kustutatud tavakuulutuse objekte; kontode sulgemist, pooleli olevaid kirjutusi ja avalikke aktiivseid pilte sellega ei korrastata. Peatumisel jätkatakse tõendatud seisust.

## Loe ainult vajalikku

- docs/continuity/TERMINAL_UPLOAD_CLEANUP_INSTALL_20261204.et.md — praegune käsk, paigaldus ja kasutuskontroll; HOSTED_PORTAL.md viimane sissekanne.
- docs/architecture/terminal-upload-cleanup-20261204.md — täpne objektide valik, Auth/identiteedi lukujärjekord, provider’i puudumise tõend ja reserveeringu vabastamine.
- docs/continuity/SERVICE_CAPACITY_ACCEPTANCE_20261204.json — uus edukas lugemine. docs/continuity/history/service-capacity-base-d1ac589-20261204/ — enne seda parandust kehtinud dokumendid bait-baidilt.
- docs/architecture/service-photos-loading-20261204.md — säiliv fototaastuse/parandatud laadimise alus. account-deletion-status-20261127.et.md ja sama JSON — konto pooleliolev tervik. ASUKOHT-3/4, Uudised ja konto kustutamine jäävad järjekorda.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C, ASUKOHT-2, PAKKUMISED-UX-1, TEENUS-TAAS-1 ja TEENUS-OLEK-1 on paigaldatud. TEENUS-FOTO-1 on paigaldatud d1ac589. Aktiivne töö on TEENUS-MAHT-KORISTUS-20261204; avalike piltide algse tõrke põhjus on veel lahtine. Konto sulgemine, Uudised, esiletõstmine ja reklaamid jäävad pausile oma tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

- Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Lähtealus d1ac589. Uuendaja kontrollib kogu täpset tööpuud, indexit ja remote’i enne kirjutusi ning enne avaldamist.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ja olemasolevad sõltuvused säilivad. Supabase’i sama projekt ja olemasolev CLI Keychain-kirje. Uus ühekordne SQL-i päring paigaldab kitsad funktsioonid/tabeli/õigused ühe tehinguna; eelseisu erinevus peatab enne muudatuste kinnitamist.
- Ettevalmistus ja sünteetilised katsed toimusid eraldatud Linuxi keskkonnas. Uut Maci käiku, tootmise SQL-i ega Storage toimingut siin ei tehtud.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
