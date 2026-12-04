<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 04.12.2026 Europe/Tallinn — 7a716cf ja kümne fotoga teenus vastu võetud; AVALIKUD-PILDID-20261204 paigalduskandidaat valmis

## Praegune checkpoint

Milline Vedu kümne fotoga teenuse avaldamine õnnestus versioonil 7a716cf. Sama commit’i Maci raport, GitHubi main ja Verceli Ready / Production on olemas. Avalikus brauseris kordus pisipiltide viga: teine suur foto avanes, kuid sama pisipilt jäi numbriks. Uus parandus taastab pisipiltide laadimise oleku, kasutab väiksemaid esitusi ning piirab taustalaadimisi. Paranduse säilitatud 42 sihitud katset ja build on läbitud; kõik 1087 build’i sisendräsi vastavad failidele. Parandatud versiooni brauserikatse jäi keskkonnatõkke tõttu käivitamata. Uus Maci paigaldus, commit/push, deployment ja tegelik kasutuse vastuvõtt on veel tegemata.

## Lähtekood ja tõendi piir

- **Täpne alus:** 7a716cfd3bb92404c3e5cd4c322a15fb9abed8e3; puu 2e64ac855318eedfa721fb1dc39573671665249c; 2775 faili. Viimase lõpetatud Maci raporti SHA256 a0f85a7b03f6d170196be4c63eb64ab5c1aa6041730f4002cdfa9dede189bde2. Uues vestluses loetud GitHubi puu kõik failiread vastavad varasema raporti inventuurile. See ei ole uus Maci tööpuu vaatlus; uuendaja teeb enne kirjutusi värsked kaitsekontrollid. Kõik 2775 alusfaili taastati kontrollitud räsiga; 28 failitee lõplik muudatus on eraldi seotud.
- **Tegelik avalik lugemine:** Olemasoleva teenuse kõigile kümnele pildiaadressile tehti üks avalik GET, kuni neli korraga, korduseta. Kõik vastasid HTTP 200; kokku 4 637 196 baiti, üks vastus 109 068–837 328 baiti. Server-Timing request oli 511–1837 ms. Kontrollkeskkonna väline 5,55–8,53 s ei ole kasutaja brauseri latentsus. Algse HTTP-tõrke põhjus jääb tõendamata.
- **Kinnitatud kuvamisviga:** Senine thumbnailErrors olek jättis ebaõnnestunud pisipildi numbriks ka sama suure foto hilisema edu korral. See kordus anonüümses brauseris teenusel 42f61136-fb98-43ac-bf10-18b151fe90cd. Teenuse ID ja fotode avaldamiskatse ID on erinevad. Algse HTTP-tõrke täpset põhjust ei tuletata pisipildi veast.
- **Paranduse piir:** Pisipildi pikim külg kuni 256 px, kaardil kuni 768 px. Kuni kolm taustapilti korraga; valitud suur pilt ja suurendus ei oota selles järjekorras. Pisipildil on nähtav korduskatse ja maksimaalselt üks automaatne taastumine sama suure foto edu järel. Iga vastuse värske nähtavuse/seose kontroll ning no-store säilivad. Protsessisisene baitide vahemälu ei ole jagatud HTTP-vahemälu; paralleelseid külmi päringuid kokku ei liideta.
- **Varasema töö vastuvõtt:** Milline Vedu alt lisatud „10 pildi test milline vedu” näitas 10/10 fotot ja oli avalikus loetelus. See kinnitab konkreetse avaldamise edu, kuid ei tõenda, milline ajalooline koristustoiming ruumi vabastas. Anonüümseid vanu kontoindekseid ei seostata profiilinimedega. Uus paigaldaja loeb ainult viimast lõpetatud rakenduse raportit, mitte vanu päringupäevikuid.

## Tegelik kohalik katse

- Taastatud paranduse 42 eri rakenduskatset on läbitud: galerii ja pildijärjekord 22, kaardid 7, serveri variandid/õigused 13. Säilitatud lõplikud logid ja lähteräsid kontrolliti üle, katseid uues vestluses uuesti ei käivitatud. Galerii/serveri logid on Node spec-vormingus; kaartide logi on TAP. Varasemate katsete ebaõnnestumised on tõendipakis alles.
- Sama rakenduskoodi täielik Next 16.4.6 build lõppes edukalt (exit 0, 21,098 s). Kõik 1087 sisendfaili räsi vastavad praegusele kandidaadile; build’i ei korratud dokumentide lõppviimistluse pärast. Native-väljundis kontrolliti Sharp 0.35.5 / libvips 8.18.7 teenuse-, tavakuulutuse- ja hobusemeedia teedel.
- Parandatud kandidaadi uus brauserikontroll ei käivitunud: kohalik Chromiumi käivitusfail oli ilma brauseribinaarita; eraldatud sünteetiline testleht küll kompileerus, kuid pilvebrauser ei pääsenud kohalikule serverile ligi. Brauseris läbitud paranduse juhtumeid on 0. See piir on selgelt säilitatud; tootmise edu ei väideta.
- Paigaldaja säilitatud ühe-kviitungi liidese 16 ja kahe katseetapi 4 kontrolli on läbitud. Lõplik pakett seob 29 kliendi- ning 13 serverikatset eraldi käikudena. Uus Maci käik kontrollib paigaldatud uut muudatust, genereeritud üleandmist ja värsket build’i enne commit/push-i.

## Production / kasutajaliides

- Praegune kinnitatud tootmisversioon on 7a716cf. Eelmine lõpetatud raport, kasutaja 04.12.2026 Ready / Production kuvatõmmis ja praegune GitHubi main on kooskõlas. Verceli API-päringut ega uut deployment’i siin ei tehtud.
- Kümne fotoga teenus on olemas avalikus vaates ja kasutaja kinnitas salvestamise edu. Pisipiltide puudumine kordus avalikus brauseris. Uue paranduse päris kasutus ja laadimisaja muutus vajavad selle uue versiooni vastuvõttu.
- Parandus ei nõua olemasoleva teenuse uuesti avaldamist. Andmebaasi, Storage’i faile, sõltuvusi, kontosid ega koristuspäevikuid selles etapis ei muudeta.

## Üks järgmine töö

Peata projekti töötav dev-server. Paki selqiro-avalikud-pildid-20261204.zip Downloads-kausta lahti ja käivita ainult python3 -I -B "$HOME/Downloads/selqiro-avalikud-pildid-20261204/uuenda.py" --publish. Saada selle käigu SAADA SEE FAIL real näidatud JSON-raport. Pärast sama uue commit’i Ready / Production olekut kontrolli olemasoleva Milline Vedu teenuse kaarti, kõiki kümmet pisipilti, nooli ja suurendust.

**Peatumisel:** Peatumisel säilita sama käigu raport ja varem lõpetatud tõendid. Vanade testide, build’i, päringute ja paigaldajate kordamine ei kuulu sellesse töösse. Ebakindlat uut protsessi või kontrolli ei käsitleta õnnestumisena ega käivitata automaatselt uuesti. Uue commit/push-i alus on täpselt seotud lähtekood ja kinnitatud uued etapid; serveri mahtu ega fotosid käsitsi ei muudeta.

## Loe ainult vajalikku

- docs/continuity/PUBLIC_MEDIA_LOADING_INSTALL_20261204.et.md — üks paigalduskäsk ning olemasoleva kümne fotoga teenuse vastuvõtt.
- docs/architecture/public-media-loading-20261204.md — pisipildi olek, fikseeritud pildisuurused, samaaegsus, õiguskontroll ja jõudluse piirid.
- docs/continuity/PUBLIC_MEDIA_LOADING_ACCEPTANCE_20261204.json — säilitatud 42 katset/build, praegune brauserivaatlus ning paranduse brauserikatse keskkonnapiir.
- docs/continuity/history/public-media-base-7a716cf-20261204/ — eelmise lähteversiooni kolm üleandmisfaili säilivad muutmata ajaloona.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C, ASUKOHT-2, PAKKUMISED-UX-1, TEENUS-TAAS-1 ja TEENUS-OLEK-1 on paigaldatud. TEENUS-FOTO-1 on paigaldatud d1ac589, TEENUS-MAHT-KORISTUS-20261204 88ad336, TEENUS-TAASKATSE-20261204 7d9d97a ja TEENUS-PUHASTUSE-KAIVITUS-20261204 7a716cf. Viimase järel õnnestus Milline Vedu teenuse avaldamine 10 fotoga; konkreetset vana koristustoimingut sellest ei järeldata. Aktiivne töö on AVALIKUD-PILDID-20261204. Konto sulgemine, Uudised, esiletõstmine ja reklaamid jäävad pausile oma tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

- Maci projekt /Users/taivo/selqiro; kinnitatud Git https://github.com/Taivo17/selqiro.git, main. Alus 7a716cf. Viimane täielik Maci lähteoleku vaatlus on 04.12.2026 21:11:41 Europe/Tallinn; see ei asenda uuendaja värskeid kontrolle. Paranduse pakett ei ole kogu hoidla varukoopia.
- Next 16.4.6, React 19.2.4 ja Sharp 0.35.5 koos seniste sõltuvuste ning native-baitidega säilivad. Kliendi ja react-server testikäigud on eraldi. Uuendaja ei paigalda sõltuvusi ega loe Supabase’i ligipääsu.
- Ettevalmistuse avalik lugemine kasutas olemasoleva avaldatud teenuse avalikke URL-e. Uus paigaldaja ei käivita SQL-i, Storage kirjutusi ega konto koristust. Käivitaja uus privaatne päevik on public-media-loading-app-20261204; eelmine lõpetatud raport jääb lugemiseks.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
