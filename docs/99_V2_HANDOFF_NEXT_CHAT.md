<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 05.12.2026 Europe/Tallinn — c6d79dc rakendamine ja kasutaja ajavõit vastu võetud; kerimise pildijärjekorra parandus ette valmistatud

## Praegune checkpoint

Kuulutuste avatari kiiruseparandus on rakendatud: 14:53 Maci raport kinnitab SQL-i sõltumatu järelkontrolli, build’i ning c6d79dc commit/push-i; sama commit on kasutaja kuvatõmmisel Ready / Production. Kasutaja hinnangul avanevad esimesed kuulutused 2–3 s, üldiselt 2–4 s, teenused sarnase ajaga ning tööd kohe. Anonüümne 14 tulemusega otsinguvastus on nüüd 10 386 B. Kiire kerimise järel jääb pildiooteaeg: valmistatud järgmine kitsas kliendiparandus eemaldab järjekorrast nähtavuse kaotanud ja veel alustamata pildinõuded. Selle uue sammu Maci build, commit/push, deployment ja ajavõit on kinnitamata. Vana testsisu ja 300/60 s vahemälu on eraldi.

## Lähtekood ja tõendi piir

- **Vastu võetud tegelik käivitus:** Raport 20261205-125352Z-d995a58f5d18 lõppes complete; SHA-256 51e1b19854d4945ecde4ddaa5856986f100d1ed338c86d1a06ac9a26b553d691. Üks SQL-mutatsioon sai eraldi lugemisega commit_verified kinnituse; build, handoff ja push läbisid. Raport ise jättis Verceli/brauseri kontrollimata; kasutaja kuvatõmmis ja proov on eraldi tõendid.
- **Kinnitatud lähtepuu:** /Users/taivo/selqiro, main, HEAD c6d79dc9648118d157c4a5c33d291929986c12fe, puu 025d62c971be616c4e0a8414ddc10b4d04297da4, 2808 tracked faili. Kõik failiräsid tuletati vastu võetud eelmisest paketist ja tegeliku raporti puutõendist; värske GitHubi branch-lugemine kinnitas sama HEAD-i, puu ja vanema 0e1558c. Uus uuendaja kontrollib Maci seisu uuesti.
- **Vastuse mahu järelvaatlus:** Sama anonüümse otsingukäsu vastus: 14 tulemust, 10 386 B, HTTP 200, ilma data:-avatarideta. Detail 205: 1751 B; varasem 3 092 700 B. Varasem loend ületas 8 MiB piiri. Kaks piiratud uut lugemist ei muutnud andmeid; tööriista ühendusaeg ei ole kasutaja brauseri kuvamisaeg.
- **Kerimise põhjus:** Praegune usePublicImage lõpetab läheduse jälgimise esimesel sisenemisel 250 px tsooni. Kolme aktiivse pildiga FIFO võib seetõttu hiljem alustada juba kaugele keritud kaartide ootel nõudeid enne uusi nähtavaid kaarte. Täpse lähtekoodi katse taasesitas selle. Avalikul lehel olid kõik 14 teksti olemas enne alumiste piltide valmimist.
- **Järgmise paranduse ulatus:** usePublicImage jälgib lähedust kuni tulemuse saabumiseni ning vabastab väljunud kaardi ainult veel alustamata nõude. Juba alanud päring, kolme aktiivse pildi piir, laaditud pildi säilitamine, galerii põhivaade ja serveri õiguskontrollid jäävad alles. Uusi sõltuvusi, SQL-i või Storage’i toiminguid ei lisata.
- **Tõendi ja järgmiste tööde piir:** SCROLL_LOADING_ACCEPTANCE_20261205.json seob vastuvõtu, uue ettevalmistuse ja piirid. Vanade V1 ridade täpne valik/failide ainukasutus on kinnitamata. Pildi vahemälu audit leidis, et konto nähtavuse ja pildi avaliku seose seosed vajavad eraldi kontrolli; 300/60 s eesmärke selle paketiga ei rakendata.

## Tegelik kohalik katse

- Eelmise kiirusepaketi tegelik raport, 65 ZIP-liiget, 23 muudetud raja tulemuspuu ja kolm seotud SQL-vastust on sõltumatult kontrollitud. Vanu paigaldajaid, SQL-i ega lõppenud kontrolle ei korratud.
- Uue kerimisparanduse 29 sihitud klienditesti läbisid, sh 7 uut järjekorra/taassisenemise/aktiivse pildi/allikavahetuse/efektikorduse juhtu. Kasutati algset deterministlikku hook-host’i ja paigaldatud TypeScripti. Brauseri proovileht koostati, kuid siinne brauser ei pääsenud kohalikule serverile; brauserijuhtumeid ei käivitatud. Maci build ja tegelik kasutustee on eraldi.
- Uuendaja käivitab Macis ainult seotud pilditesti, olemasoleva handoff-kontrolli ja ühe värske build’i. Kogu uue rakenduse tootmiskäitumist ega 100 000 kasutaja koormust ei järeldata sünteetilisest kliendikatsest.

## Production / kasutajaliides

- c6d79dc Ready / Production on kasutaja kuvatõmmisega kinnitatud; tema hinnang on kuulutuste esimesed kaardid 2–3 s, üldiselt 2–4 s, teenused sarnaselt ning tööd kohe. Need on kasutusvaatlused, mitte kontrollitud p95 ega koormustest.
- Anonüümses veebivaatluses ilmusid 14 kaardi tekstid, alumised pildid laadisid eraldi ja lõpuks avanesid kõik 14. Tööriistakutsete vahelist aega ei käsitleta pildi laadimise mõõduna. Kolme vana otse-Storage-pildi tegelik laius oli 1600/1600/4080 px; nende tarne ei muutu selle paketiga.
- Uus kerimise parandus on ettevalmistatud, kasutaja Macis ja Vercelis veel kinnitamata. Viimane parandatud teenuse kümne foto galerii ja pisipildid on varasema kasutustee tõendiga vastu võetud. Konto sulgemine ja avalike piltide eemaldumise lubadus jäävad eraldi.

## Üks järgmine töö

Kasuta docs/continuity/SCROLL_LOADING_INSTALL_20261205.et.md üht uut käsku: python3 -I -B "$HOME/Downloads/selqiro-kerimise-piltide-parandus-20261205/uuenda.py" --publish. Kui selle sama paketi raport on juba olemas, loe esmalt täpset etappi, ära korda lõpetatud jooksu. Saada sama käivituse SAADA SEE FAIL real näidatud JSON. Seejärel kontrolli raporti uue commit’i Ready / Production olekut ning Kuulutuste ja Teenuste varast kerimist alla/üles ja kümne pildiga galeriid. Eelmise avatari- või SQL-kiiruseparanduse paigaldajat ei korrata.

**Peatumisel:** Muutunud HEAD, tööpuu/index, kinnitatud remote, lähtefailid või sõltuvused peatavad kirjutuse. Uuendaja ei otsi Supabase’i haldusligipääsu ega sisalda SQL-i haldustöövoogu. Säilita päevik ja saada sama jooksu täpne raport; puuduva raporti korral STOP-rida. Uus commit/push, Vercel ja kasutustee kinnitatakse eraldi. Vana testsisu lõplik eemaldamine vajab täpset omaniku-/ID-/faililoendit ning selle valiku kinnitust.

## Loe ainult vajalikku

- docs/continuity/SCROLL_LOADING_INSTALL_20261205.et.md — ühe uue paketi käsk, raport ja päris kasutustee.
- docs/continuity/SCROLL_LOADING_ACCEPTANCE_20261205.json — c6d79dc vastuvõtt, uue kandidaadi kontrollid ja piirid.
- docs/architecture/public-media-scroll-20261205.md — pildijärjekorra täpne käitumine ja järgmised eraldi tööd.
- docs/architecture/launch-profile-privacy-plan.md ning docs/continuity/SERVICE_ACCESS.json — säiliv kontoarhitektuur ja ajaloolised teenusesihid; vana NEXT ei ole tänane käsk.
- docs/continuity/history/scroll-base-c6d79dc-20261205/ — muutmata c6d79dc seisukirje, üleandmine ja käivitusjuhis.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Asukoha ja pakkumisvormide senised paigaldused ning 7a716cf teenuse avaldamise edu säilivad. Galerii 0e1558c ja avatari kiiruseparandus c6d79dc on vastavas ulatuses vastu võetud. Aktiivne töö on kiire kerimise pildijärjekord; kuulutuste ost/müük/rent/tasuta järgneb eraldi. Konto sulgemine, Uudised, esiletõstmine, reklaamid ja järgmised asukohaetapid jäävad oma järjekorda.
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
- Ligikaudu 300 s avaliku kuvapildi ja 60 s avaliku otsingu/detaili sihid on kasutaja kinnitatud, seadistamata. Otsingu/detaili vastus võib sõltuda kasutaja blokeeringutest; seda ei jagata automaatselt kõigile. Praeguse hallatud pildi avalik seos ei tõenda kõigi konto sulgemispiirangute jõustumist. Vanu otseavalikke URL-e, allalaaditud koopiaid ja väliseid otsingumootoreid sama ajapiiriga ei lubata. Vana testsisu kustutamine ei ole kiiruseparanduse eeltingimus.

## Keskkond

- Kanooniline Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. 14:53 raport kinnitab c6d79dc lähteoleku. Siinne osaline allikakoopia ei ole Maci töökoopia; kirjutav uuendaja kontrollib tegeliku seisu uuesti.
- Next 16.4.6 / React 19.2.4 / Sharp 0.35.5 kuuluvad kinnitatud lähtealusesse. Sõltuvusi ei paigaldata. Uue sammu Maci build ja tootmisvalmidus vajavad selle jooksu tõendit.
- Uus pakett muudab ainult seotud lähtekoodi, teste ja dokumente. Andmebaasi, Storage’i, sisu, kontode või teenusepakettide muudatusi ei sisalda. Ettevalmistust ei käsitleta rakendatud tööna.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
