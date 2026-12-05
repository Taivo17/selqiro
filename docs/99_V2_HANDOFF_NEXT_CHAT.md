<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 05.12.2026 Europe/Tallinn — värske ainult lugemise raport vastu võetud; kitsas avatari väljundiparandus ette valmistatud

## Praegune checkpoint

Galerii 0e1558c on kasutaja poolt vastu võetud. 05.12 kell 14:09 tehtud inventuur kinnitas Maci main/HEAD-i, puhta jälgitava tööpuu/indexi ja nelja pilvefunktsiooni lähteoleku. Kuulutuste loendi üle 8 MiB vastuses kordub ligi 3,1 MB data:-avatar; sama viga esineb uuel V2 kuulutusel. Valmis on kitsas nelja SQL-lugeja viie väljundi parandus. Selle paigaldamist, uut commit/push-i, deployment’i ja tegelikku ajavõitu tõendab alles uue paigaldaja raport ning kasutustee. 119 tavakuulutusest 109 vajavad ülevaatamist, 10 on hallatud V2; kustutamisvalikut ega failide ainukasutust pole kinnitatud. Avaliku pildi 300 s ja otsingu/detaili 60 s sihid on kinnitatud, seadistamata.

## Lähtekood ja tõendi piir

- **Värske Maci ja Giti tõend:** Inventuuriraport 20261205-120938Z-f73bb020d14b lõppes complete; repository_before = repository_after. /Users/taivo/selqiro, main, HEAD 0e1558ce003025d872554e450e2786b59164024d, puu 4e738105dcf7c8684281e7268bd83b779eb079ff, kinnitatud origin https://github.com/Taivo17/selqiro.git. Jälgitavad failid ja indeks olid muutmata; untracked-faile lugeja ei inventeerinud. Uuendaja kontrollib tegeliku seisu uuesti.
- **Täieliku lähtepuu alus:** Varasema kinnitatud 2775-faililise inventuuri ja muutmata galerii 28-faililise payloadi põhjal arvutatud 2790 Git-objekti puu vastab täpselt 0e1558c puule. See on failiräside alus, mitte väide kasutaja hilisema tööpuu kohta.
- **Tegelik pilvelugemine:** Üks edukas READ ONLY / REPEATABLE READ päring lõppes ROLLBACK-iga. Projekt/instants, neli täielikku funktsioonikeha ja õiguste metadata, 3 konto / 4 identiteedi piir ning 119 tavakuulutust on loetud. Aruanne SHA-256 87c0e45e3f61ebe301bc09ffb8c4cf06c2e1063dde88674bffaea597ada470e9. Sisu ega SQL-i ei muudetud.
- **Vastuse koormuse tõend:** Varem loetud avalik otsing ületas 8 MiB piiri ja sisaldas korduvat 3 090 951 B data:-avatari. Detail 205 oli 3 092 700 B, avatar 99,943%. Teenuste otsing oli 27 672 B ja tööotsing 3232 B. Need on piiratud päringuvaatlused, mitte brauseri p95 või 100 000 kasutaja koormustest.
- **Paranduse täpne ulatus:** Uus supabase/repairs/20261205_public_avatar_projection sisaldab nelja CREATE OR REPLACE definitsiooni; muutub ainult viis seller_avatar_url väljundi avaldist. Algav data:-avatar tagastatakse nullina; muu väärtus ja profiili originaal säilivad. Autentimine, filtreerimine, konto/sisu nähtavus, omaniku õigused ja galerii väljad ei muutu. Ajaloolisi release-/migration-faile ei kirjutata üle.
- **Vana testsisu ülevaatus:** 119 = 109 ilma V2 avaldamiskviitungita + 10 hallatud V2. Ülevaatamisridadel on 175 pildirida, 501 URL-välja viidet ning 7 sõnumi, 5 vestluse ja 1 raporti seos. Viited ei ole unikaalsete failide arv. Täpsed Storage’i võtmed, jagatud kasutus ja täielik sõltuvusgraaf on kontrollimata. 17 teenust, 6 hobusepakkumist ja 4 tööd jäid valikust välja.
- **Kinnitatud edasine suund:** Ligikaudu 300 s avaliku kuvapildi ja 60 s avaliku otsingu/detaili sihid on kasutaja kinnitatud; rakendamist ega eemaldumise SLA-d ei väideta. Üks tavakonto valib eraisiku VÕI ettevõtte, olemasolev kahe identiteediga testierand säilib. Kuulutuse sale/wanted/lease/free_transfer eesmärk järgneb eraldi; vanu ridu ei liigitata oletuse põhjal ümber.
- **Tõendite asukoht:** docs/continuity/LISTING_SPEED_ACCEPTANCE_20261205.json seob ettevalmistuse tõendid ja piirid. Täpne omaniku-/ID-loend on eraldi selqiro-tavakuulutuste-inventuuri-hinnang-20261205 failides; privaatset raportit või kontotunnuseid avalikku hoidlasse ei kopeerita.

## Tegelik kohalik katse

- Nelja lugeja kandidaadi 82 native PostgreSQL 17.6 kontrolli läbisid: teised väljad, filtreerimine, õigused, metadata ja profiili originaal säilisid. Värske raport seob sama kandidaadi tegeliku paigaldatud lähtega. Uue tehinguümbrise ja käivitaja täpsed kontrollid on vastuvõtudokumendis ning paketi kontroll.json failis.
- Ettevalmistus kasutab eraldatud sünteetilisi SQL-/Giti-/töövookatseid. Tegeliku Maci uus build, pilve-SQL-i sõltumatu järelkontroll, commit/push ja päris brauseri kasutustee on eraldi paigaldusetapid. Uuendaja teeb ühe värske build’i olemasolevate kontrollitud sõltuvustega.
- CURRENT_STATE ja üleandmine kasutavad sama hoidla generaatorit. Paketi räsikaitse ning dokumentide kooskõla ei tõenda tootmise rakendumist või ajavõitu.

## Production / kasutajaliides

- Viimane kasutaja poolt vastu võetud rakendus on 0e1558c Ready / Production: pisipildid avanevad ja Milline Vedu kümne fotoga teenus on avaldatud. Uue paranduse Verceli seisu ega kasutaja brauseri kiirust ei ole selle kirje koostamisel kinnitatud.
- Uus lugejaraport kinnitas senise pilve-SQL-i, mitte paranduse rakendumist. Paigaldaja salvestab SQL-i rakendamiskavatsuse enne üht tehingut ja kontrollib COMMIT-i eraldi lugemisega. Ebaselge mutatsioonivastuse järel ei korrata sama SQL-i pimesi.
- Avaliku vahemälu ja konto peitmise/sulgemise/kustutamise uus käitumine on endiselt kavand. Otsingu 10–15 s, teenuse 4–6 s ning töö kohese avanemise võrdlus on kasutaja vaatlus; kogu viivituse jaotus ja 100 000 samaaegse kasutaja suutlikkus on mõõtmata.

## Üks järgmine töö

Kui uut paketti pole veel käivitatud, kasuta docs/continuity/LISTING_SPEED_INSTALL_20261205.et.md üht käsku: python3 -I -B "$HOME/Downloads/selqiro-kuulutuste-kiiruse-parandus-20261205/uuenda.py" --publish. Kui sama paketi raport on juba olemas, loe esmalt selle täpne etapp; ära korda lõpetatud paigaldust. Saada sama käivituse SAADA SEE FAIL real näidatud JSON. Seejärel kontrolli raporti commit’i Ready / Production olekut ja Kuulutuste loendi tegelikku avanemist ning üht uut V2 detaili. Järgmine arendusotsus tehakse tulemuse järgi; vana testsisu kõrvaldamine ja CDN/TTL on eraldi sammud.

**Peatumisel:** Muutunud lähtepuu/index/remote/projekt või tundmatu SQL-olek peatab kirjutuse. Uuendaja ei paigalda sõltuvusi ega kustuta sisu. Peatumisel säilita päevik ja saada selle jooksu täpne raport; puuduva raporti korral STOP-rida. Pärast ebaselget SQL-vastust lubab sama käsk ainult sõltumatut oleku lugemist kuni tulemus on tõendatud; kordusmutatsiooni automaatselt ei tehta. Vana testsisu pöördumatu koristus vajab täpset üle vaadatud omaniku-/ID-/faililoendit ja kasutaja kinnitust.

## Loe ainult vajalikku

- docs/continuity/LISTING_SPEED_INSTALL_20261205.et.md — ühe uue paketi käsk, jätkamise ja peatumise juhis.
- docs/continuity/LISTING_SPEED_ACCEPTANCE_20261205.json — värske lugemise ja ettevalmistuse tõendid; tegelik paigaldusraport tuleb eraldi.
- docs/architecture/public-avatar-projection-20261205.md — kitsas SQL-parandus ja piirid; public-media-loading-20261204.md jääb pilditarne aluseks.
- docs/architecture/launch-profile-privacy-plan.md — lihtne konto/profiili avamissuund; AI_MEMORY sisaldab kinnitatud 05.12 edasisi otsuseid.
- docs/continuity/SERVICE_ACCESS.json — ajaloolised teenusesihid/CLI pin; vana NEXT ei ole tänane käivituskäsk.
- docs/continuity/history/listing-speed-base-0e1558c-20261205/ — muutmata 0e1558c seisukirje, üleandmine ja käivitusjuhis.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Asukoha ja pakkumisvormide senised paigaldused ning 7a716cf teenuse avaldamise edu säilivad. AVALIKUD-PILDID-20261204 on 0e1558c kasutaja pisipiltide kinnitusega lõpetatud senises ulatuses. Aktiivne töö on lehe avanemise kiirus, esmalt avaliku otsingu ülearune avatarikoormus; kuulutuste ost/müük/rent/tasuta järgneb eraldi. Konto sulgemine, Uudised, esiletõstmine, reklaamid ja järgmised asukohaetapid jäävad oma järjekorda.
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
- Ligikaudu 300 s avaliku kuvapildi ja 60 s avaliku otsingu/detaili sihid on kasutaja kinnitatud, teostus puudub. Need ei laiene automaatselt vanadele otseavalikele URL-idele, juba alla laaditud koopiatele ega välistele otsingumootoritele. Nähtavus- ja õiguskontroll säilivad. Vana testsisu kustutamine ei paranda eraldi tuvastatud avatarivastuse viga.

## Keskkond

- Kanooniline Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Värske inventuur näitas 05.12 kell 14:09 jälgitava tööpuu/indexi muutmatust, kuid kirjutav käivitaja kontrollib tegeliku seisu uuesti. Siinne osaline allikakoopia ei ole kasutaja töötav koopia.
- Next 16.4.6 / React 19.2.4 / Sharp 0.35.5 kuuluvad kinnitatud lähtealusesse. Sõltuvusi ei paigaldata. Maci build’i ja teenusepakettide mahulimiitide tegelik seis ei tulene sellest dokumendist.
- Käesolev kirje valmis enne uue paketi kasutaja Macis käivitamist. Värske raport kinnitab ainult lugemise. Iga hilisem lähte-/SQL-/Git-/Verceli tulemus tuleb siduda uue uuendajaraporti, commit’i ja kasutustee tõendiga; ettevalmistuse faile ei käsitleta automaatselt paigaldatud tööna.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
