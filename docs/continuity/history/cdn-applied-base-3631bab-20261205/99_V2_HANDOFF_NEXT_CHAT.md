<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 05.12.2026 Europe/Tallinn — 56f8c78 paigaldus vastu võetud; avalike piltide 300 s CDN-vastus ette valmistatud

## Praegune checkpoint

Kerimise pildijärjekorra parandus 56f8c78 on rakendatud: 15:37 Maci raport kinnitab 29 testi, handoff’i, build’i ning commit/push’i; sama commit on kasutaja kuvatõmmisel Ready / Production. Uut üldist ajavõitu kasutaja kindlalt ei kinnitanud: kümne pildiga teenuse esimene pilt vahel umbes 7 s, pisipildid hiljem, teine ring peaaegu kohe. Kuus piiratud pildilugemist olid kõik CDN MISS/no-store, kuigi serveri baitide/variantide mälu tabas korduspäringuid. Järgmine kitsas pakett lisab ainult edukale avalikule pildile 300 s Verceli CDN-poliitika. Uue sammu Maci build, commit/push, tegelik CDN HIT ja aegumine on kinnitamata. Konto sulgemise/ban’i pildipiir ei ole selle sammu lubadus.

## Lähtekood ja tõendi piir

- **Vastu võetud tegelik käivitus:** Raport 20261205-133757Z-cc477cfb9d53 lõppes complete; SHA-256 5bc2d314ae6e8f773af1a77f24c8a61198a7a8d98e7d66c91a8829ef8244b745. Seotud manifest, 13 rada, 2815-faililine puu ja commit/push kontrolliti; 518 käsu stdout rekonstrueeriti, kolme teksti puhul on raporti digest/parseri tõend. SQL-i ega Storage’i toimingut ei olnud. Verceli kuvatõmmis ja kasutaja proov on eraldi.
- **Kinnitatud lähtepuu:** /Users/taivo/selqiro, main, HEAD 56f8c786aab5e472207b821ae7c3b86cc585c138, puu 95312102b413f89b2e47417bb67cd5562b626019, 2815 tracked faili. Värske GitHubi branch-lugemine kinnitas sama HEAD-i, puu ja vanema c6d79dc. Uus uuendaja kontrollib Maci tööpuu/indexi/remote’i uuesti.
- **Pilditarne mõõtmine:** Sama kümne pildiga teenuse kuus anonüümset GET-i: kõik HTTP 200 / CDN MISS / private,no-store. Põhipilt 800 752 B, kaks pisipilti 10 842 ja 4724 B. Server-Timing request oli esimestes lugemistes 1424/660/627 ms ja kordustes 341/329/377 ms. Tööriista esimese ühenduse 4,44 s ei ole kasutaja võrgu ega portaali töötlemisaja mõõt; kogu tema 7 s põhjust ei omistata sellele proovile.
- **Ettevalmistatud poliitika:** Ainult avaliku adapteri kontrollitud 200 WebP vastus ilma Set-Cookie-ta saab Cache-Control public,max-age=0,must-revalidate ja Vercel-CDN-Cache-Control public,max-age=300,must-revalidate. Omaniku vastused ja vead säilitavad no-store. Algallika valmisoleku, seose, räsi ja järelkontrollid jäävad alles päringutele, mis jõuavad serverisse; CDN HIT neid uuesti ei tee.
- **Nähtavuse täpne piir:** Lähtekoodis tõrjub senine avalik pildiseos mitteavaliku/aegunud sisu, mitteaktiivse identiteedi, eemaldatud galerii seose ja koristatava/vigase objekti. 300 s on ligikaudne allesolev värskusaeg pärast selle seose sobimatuks muutumist, lisaks poolelioleva päringu taluvus. Praegune account_is_available kontroll puudub selles pildiseoses; konto sulgemine on pausil. Auth-haldaja ban/deleted_at korral ei lubata selle sammuga pildi kadumist.
- **Järgnevate tööde piir:** Konto oleku ja pildi nähtavuse ühtlustamine vajab kolme avaliku seose kitsa SQL-kontrolli ning tegeliku kataloogi tõendit. Otsingu/detaili vastused sõltuvad ka vaataja blokeeringutest; 60 s üldist jagatud cache’i neile ei lisata. Vana testsisu, otse-Storage-pildid ja kuulutuse ost/müük/rent/tasuta jäävad eraldi.

## Tegelik kohalik katse

- Eelmise 56f8c78 paketi 77 ZIP-liiget, 13 raja tulemuspuu, 29 testi/build’i raportiseosed ning täpne commit/push on vastu võetud. Lõpetatud paigaldajat, build’i ega vanu laiu teste uuesti ei käivitatud.
- Uue poliitika 18 sihitud testi läbisid (5 uut ja 13 seotud olemasolevat). Koostatud Next 16.4.6 eraldatud katserakenduse 18 HTTP-kontrolli kinnitasid avaliku edu päiseid, samu pildibaite ning omaniku/veavastuste no-store piiri. Uuendaja 12 uut lepingukontrolli läbisid; varem vastu võetud 31 juhu tõendit taaskasutati ilma korduseta. Lähtekood ja uuendaja läbisid sõltumatu ülevaatuse. Piirid on PUBLIC_MEDIA_CDN_ACCEPTANCE_20261205.json ning paketi kontroll.json failis.
- Uuendaja nõuab Macis täpset sihitud testi, handoff-kontrolli ja üht värsket build’i enne kitsast commit/push-i. Tegelik CDN MISS→HIT, sama pildi räsivõrdsus ja aegumiskäitumine vajavad deployment’i järel eraldi kontrolli; kohalik Next või sünteetiline aeg ei tõenda Verceli CDN-i.

## Production / kasutajaliides

- 56f8c78 Ready / Production on kasutaja kuvatõmmisega kinnitatud. Kerimise mõju jäi tema hinnangul ebaselgeks; galerii esimene ring varieerub ja korduv ring on kiire. Varasema c6d79dc avatari-paranduse andmemahu vähenemine jääb vastu võetuks, kuid uut p95 või koormustulemust pole.
- Kuue pildipäringu kordus näitas serveri kohaliku byte/variant-cache’i tabamusi, kuid kõigil vastustel oli CDN MISS. See tõendab lisatöö olemasolu, mitte kasutaja interneti viga ega kogu 7 s ajajaotust.
- Uus 300 s poliitika on ettevalmistatud; selle Maci rakendumine, uus commit/push, Verceli vastusepäised, HIT ja kiirusemuutus on veel kinnitamata. 60 s otsingupoliitika, konto sulgemine ja vana testsisu kõrvaldamine ei kuulu sellesse paketti.

## Üks järgmine töö

Kasuta docs/continuity/PUBLIC_MEDIA_CDN_INSTALL_20261205.et.md üht uut käsku: python3 -I -B "$HOME/Downloads/selqiro-avalike-piltide-vahemalu-20261205/uuenda.py" --publish. Kui sama paketi raport on juba olemas, loe esmalt selle täpset etappi. Saada sama jooksu SAADA SEE FAIL real näidatud JSON. Seejärel kontrolli raporti uue commit’i Ready / Production olekut; mõõda sama avaliku pildi MISS→HIT, päiseid, räsivõrdsust ja hilisemat aegumist ning proovi teenuse esimest avamist ja galeriid. Vanu avatari-/kerimispaigaldajaid ei korrata.

**Peatumisel:** Muutunud HEAD, tööpuu/index, kinnitatud remote, lähtefailid või sõltuvused peatavad kirjutuse. Uuendajal pole Supabase’i haldusligipääsu otsimist ega SQL/Storage’i haldustöövoogu. Säilita päevik ja saada sama jooksu raport; puuduva raporti korral STOP-rida. Uus CDN-poliitika ja tegelik ajavõit kinnitatakse deployment’i järel. Ühegi konto, vana pakkumise ega faili kustutamist see samm ei sisalda.

## Loe ainult vajalikku

- docs/continuity/PUBLIC_MEDIA_CDN_INSTALL_20261205.et.md — ühe uue paketi käsk, raport ja päris kasutustee.
- docs/continuity/PUBLIC_MEDIA_CDN_ACCEPTANCE_20261205.json — 56f8c78 vastuvõtt, mõõtmine, kandidaadi tõendid ja piirid.
- docs/architecture/public-media-cdn-20261205.md — avaliku 300 s vastuse, nähtavuse ja tegeliku aegumise kontrolli täpne leping.
- docs/architecture/account-lifecycle-server-contract-v1.md ning docs/continuity/SERVICE_ACCESS.json — säiliv kontoarhitektuur ja ajaloolised teenusesihid; vana NEXT ei ole tänane käsk.
- docs/continuity/history/public-media-cdn-base-56f8c78-20261205/ — muutmata 56f8c78 seisukirje, üleandmine ja käivitusjuhis.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Asukoha ja pakkumisvormide paigaldused ning teenuse avaldamise edu säilivad. Galerii 0e1558c, avatari parandus c6d79dc ja kerimise 56f8c78 on vastavas tõendiulatuses vastu võetud; kerimise üldine ajavõit on ebaselge. Aktiivne töö on edukate avalike piltide 300 s CDN-vastus. Kuulutuste ost/müük/rent/tasuta, konto sulgemine, Uudised, reklaamid ja järgmised asukohaetapid jäävad oma järjekorda.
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
- Kasutaja kinnitatud ligikaudne 300 s avaliku kuvapildi siht on selles paketis ettevalmistatud, tootmises kinnitamata. 60 s otsingu/detaili siht jääb eraldi ja peab arvestama vaataja blokeeringutega. Konto sulgemise/Auth-ban’i pildi eemaldumist ei lubata enne origin’i account_is_available ühtlustamist. Pildi avaliku seose sobimatuks muutumisel võib varem lubatud CDN-vastus püsida allesoleva 300 s aja, lisaks pooleliolev päring. Vanu otseavalikke URL-e, allalaaditud koopiaid ja otsingumootoreid see piir ei kata.

## Keskkond

- Kanooniline Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. 15:37 raport kinnitab 56f8c78 lõppseisu; uus kirjutav käivitaja kontrollib tegeliku seisu uuesti. Siinne osaline allikakoopia ei ole kasutaja töökoopia.
- Next 16.4.6 / React 19.2.4 / Sharp 0.35.5 kuuluvad kinnitatud lähtealusesse. Sõltuvusi ei paigaldata. Kohalik sünteetiline Next-fixture ei asenda kogu rakenduse Maci build’i ega Verceli CDN-i kontrolli.
- Uus pakett muudab ainult seotud lähtekoodi, teste ja dokumente. Olemasolev build kasutab tavapärast rakenduskeskkonda, Git olemasolevat autentimisabilist; see pole võrgu- ega keskkonnaliivakast. Andmebaasi, Storage’i, sisu ja kontode haldusmuudatusi ei sisalda.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
