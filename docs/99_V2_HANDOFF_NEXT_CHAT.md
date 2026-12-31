<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 31.12.2026 Europe/Tallinn — mõõtmisharu ehituse eelkontroll

## Praegune checkpoint

Ehitaja eelkontroll on mõõtmisharus. Sobimatu masin peatus enne Selqiro ehitamist. Praegune käsk kontrollib ainult ehitust.

## Lähtekood ja tõendi piir

- **Mõõtmisharu:** work/reklaami-turvaluusi-mootmine-20261228 · c2822e017f25d953fe416583cb6c3b2fdc19a1fa.
- **Alus:** de3c48995361762a6ad56132797ac4ba1824c8a5 ja katseharu võrdlus 7247f7ca86f9476ec991e0d38b7c7449f2fc875c.
- **Tööjärg:** work/reklaami-turvaluusi-ehitaja-mootmine-toend-20261231.
- **Katse:** [Tööloata eelkontroll](https://github.com/Taivo17/selqiro/actions/runs/53002895264/job/164114481511) ja docs/continuity/proofs/gateway-measure-builder-20261231.json.

## Tegelik kohalik katse

- GitHubis sobis 3 masinat. Kõigi 6 vahemäluta ehituse 20 kihti ja 39 086 kirjet vastasid kinnitatud loendile. Peatatud masinaid oli 1.
- Läbisid 191 Pythoni testi, kolm Node’i kontrolli ja 20 kohalikku koondkontrolli juhtu. Lüüsi käivitusi ja töölube oli null. Varasemad 44 põhikatset selles etapis ei käivitunud.

## Production / kasutajaliides

- GitHubi main ja Verceli Production jäid versioonile 13b9032e5f707b5fab7655f3a4d0894835c065c3. Production oli Ready. Katseharu eelvaade jäi ehitamata. Mac ja Selqiro andmebaas jäid muutmata. Pilveressursse ei loodud.

## Üks järgmine töö

Seo mõõtmisharus kontrollitud tõmmise tunnus käivitusega. Kontrolli enne 44 välisvõrguta põhikatset, et vahetatud tõmmise või puuduva tõendi korral lüüs ei käivitu. Pilvekatset ei alustata.

**Peatumisel:** Ära loo pilveressursse ega ava välislinke. Ära korda varasemaid paigaldusi, Lookup-päringuid ega muutmata katseid. Mõõtevea järel ei anta uut luba ega väljastata tulemust.

## Loe ainult vajalikku

- docs/continuity/proofs/gateway-measure-builder-20261231.json — eelkontroll. docs/continuity/proofs/gateway-builder-20261231.json — ehitaja. docs/continuity/proofs/gateway-layer-origin-20261231.json — kihid. docs/continuity/proofs/gateway-inheritance-20261231.json — päritud õigused. docs/continuity/proofs/gateway-a3-20261231.json — võrk. docs/continuity/proofs/gateway-a2-20261231.json — tõmmis ja õigused. docs/continuity/proofs/gateway-management-20261231.json ja docs/continuity/proofs/gateway-b2-20261231.json — haldusliiklus ja liideste arvestus. docs/continuity/proofs/gateway-b1-20261231.json — algusajad ja juhtgrupp.
- docs/continuity/proofs/gateway-review-diagnostics-20261231.json — vea tuvastamine ja logide privaatsus.
- docs/continuity/proofs/gateway-previews-20261231.json — Verceli piirang ja turvakatse.
- docs/continuity/proofs/gateway-c5-20261231.json — õigused ja kadunud kinnituse tagasilugemine.
- docs/continuity/proofs/gateway-c4-20261230.json — lõpplehe loendur ja teise reklaami kinnitus.
- docs/continuity/proofs/gateway-c3-20261230.json — sama loa kasutamine, tühistamine ja katkestused.
- docs/continuity/proofs/gateway-c2-20261230.json — lüüsi käivituse ja TLS-i tõrked.
- docs/continuity/gateway-readiness-20261230.md — üheksa tingimuse hinnang enne C2–C5 katseid.
- docs/continuity/proofs/gateway-cleanup-20261230.json — koristuse ja sundpeatuse kontroll.
- docs/continuity/proofs/gateway-log-privacy-20261229.json — andmebaasi, protsessijälgede ja katsearuande kontrollid.
- docs/continuity/proofs/gateway-shared-url-20261229.json — kahe sama aadressiga reklaami kontrollid ja tõendi piirid.
- docs/continuity/proofs/gateway-recheck-20261229.json — nelja järelkontrolli tulemused ja kinnituse tagasilugemine.
- docs/continuity/proofs/gateway-interruption-20261229.json — kaks katkestuskohta ja avariitaaste tõend.
- docs/continuity/proofs/gateway-approvals-20261229.json — sisukinnituse ja vaatlusloa katsed ning mõõtetulemused.
- docs/continuity/proofs/gateway-redirects-20261229.json — ümbersuunamiste otsused, loendurid ja logi.
- docs/continuity/proofs/gateway-ledger-20261229.json — B6 katseversioon, logi ja lõppnäidud.
- docs/continuity/proofs/gateway-processes-20261229.json — nelja rolli ja nende järglaste jälgimine.
- tests/advertising-observation/gateway-measure/README.md — vaatlus ja tõendi piirid.
- docs/continuity/proofs/gateway-b3-20261228.json — mõõtja alg- ja lõppkontroll.
- docs/continuity/proofs/advertising-lookup-budget-accepted-20261224.json — eraldi vastuvõtutõendid.
- supabase/releases/advertising-observation-v1/README.md — vaatluslubade arvestus, piirid ja kohalikud katsed.
- docs/architecture/advertising-observation-20261224.md — sihtlehe kontrollija ja järgmise etapi piirid.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: esiletõstmine ja privaatne reklaamimustand → käsitsi ülevaatus, AI-abi ja vabatahtlik telefonipilt → sihtlingi teadaolevate ohtude kontroll → ülejäänud lingipoliitika, ühine tellimus, Energy/makse ja avalik reklaamikoht. Muud otsingu ja teenusekoha tööd jäävad eraldi.
- Tavaline osalemine ei sõltu Energy ostust. Kliendile mõeldud tasuline AI-abi jääb suletuks. Reklaami sisemine AI-abi on halduri abiline: inimene teeb lõpliku otsuse. Esiletõstmisõigus ei usalda omaniku muudetavaid boost-välju; ainult aktiivse administraatori selge TEST. Avalik ost, makse, Energy kulu ega tasuline õigus pole avatud.
- 19.12 stardihinnad: 1/7/30 päeva = 100/300/700 Energyt. Baasost 100 Energy / 1 € ja EUR miinimum 1 € on käibemaksuga lõpphinnad; ühikute arv maksuosa eristamisel ei vähene. Sama stardihind era- ja ärikliendile. Arveldusandmed ja avamise eeltingimused on eraldi arveldusplaanis; kataloog/PREVIEW ei ava ostu.
- Nähtavusvaatlused on diagnostilised: nähtavas vahelehes vähemalt 50% kaardi geomeetrilisest vaatealast ühe katkematu sekundi vältel, filtripaneeli ajal peatatud. Fikseeritud päise/alumise riba kattuvad pikslid pole eraldi lahutatud. See ei tõenda inimese tähelepanu ega ole maksete alus.
- V1 kasutajaliides on suletud; V2 vajalikud jagatud API-d ja Auth/konto/identiteedid säilivad. 09.12 otsuse järgi vana testisisu säilitamine pole nõue, kuid see otsingumuudatus sisu ei kustuta. Minu ala kustutamise valib ja kinnitab kasutaja. Konto sulgemine/taastamine jääb eraldi tööks; Auth/konto-oleku tehing tuleb lõpetada enne sisu/profiili lukkude võtmist.
- Tehinguliigi teadmata väärtus jääb teadmata kuni omaniku valikuni. Valuuta-, hinna-, rendiühiku-, kinnisvara seisukorra ja hobuste reeglid säilivad; ajaloolisi avaldamiskviitungeid ega sõnumikaarte ei kirjutata ümber.
- Pakkumiskaart lisatakse teadliku kontaktiavamise järel järgmisele sõnumile, kasutaja võib ootel kaardi eemaldada. Päis näitab viimati tegelikult jagatud pakkumist. Sama pakkumise uus teadlik avamine võib selle uuesti lisada; automaatset kaarti igale sõnumile ei lisata.
- Fotobaitide väline salvestus ja andmebaas pole üks tehing. Koristus nõuab täpset sihti, kehtivat õigust ja värsket puudumise tõendit. Avalike piltide senine 300 s CDN piir ning vaataja blokeeringut arvestav otsing säilivad; teatepildid on private/no-store. Alles oleva pildihooldusjärjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.
- Telefoni madal ühine päis, peitumine/taastumine kerimissuunaga, keelevalik menüüs, uudisteridade mittekahanevad kaardid ja kuni nelja rea teate eelvaade säilivad. Sisuliigid on nimetatud: kuulutused kollane, teenused türkiissinine, töö sinine, teated roosa.
- Rakendus jääb Vercelisse. Domeeni, DNS-i ja meilikonfiguratsiooni see muudatus ei muuda. Enne väliseid testijaid tuleb kinnitada Auth-kirjad, parooli taastamine ja toe kirjavahetus; kohalik mustand ei kandu domeenivahetusel automaatselt kaasa.
- Esimene omaniku Esiletõsta-voog on olemasoleva aktiivse administraatori tasuta TEST oma aktiivse profiili pakkumisele. 1/3/7 päeva valitakse teadlikult; need pole tasulise teenuse hinnad ega lubatud müügiperioodid. Paigaldaja ei aktiveeri pakkumisi ega lisa administraatoreid.
- Esiletõstetud rea tugevam toon ja kaardi õrn toon on liigipõhised; kuldne tärn on kõigil sama. Kaardimärk on passiivne ja lokaliseeritud ligipääsetava nimega, mitte uus lemmiku- või hinnangutoiming. Minu ala tegevuste tekstid ja kehtivusajad säilivad.
- Üks sisselogimiskonto → üks valitud eraisiku VÕI ettevõtte avalik profiil; lisaprofiili loomine ei kuulu avamisse. Vanad mitme identiteediga testkontod säilivad. Eraarveldusandmed ei ole avalik profiil. identity_id jääb sisemiseks omandivõtmeks; dokumentide otsus ei tõenda kontoavamise valiku paigaldust.
- Rahvusvaheline arveldus: üks struktureeritud dokumendialus, kohaldatavad maksureeglid/vormingud ja automaatne raamatupidamise ülekanne. Maksevaluuta ega pakkumise sihtriik ei määra ostja maksustamise riiki. Stripe'i makse, maksuarvutus, deklareerimine ja maksude tasumine on eraldi. 300 tervitus-Energyt on ainult ettepanek; kavandatav ühekordsus käib konto, mitte profiili kohta.
- Ostetav Energy on ainult Selqiro enda esiletõstmiseks ja reklaamiks. Ostmisel maksustamine on eelistatud üheotstarbelise paketi mudel, mille puhul maksukoht ja käibemaks peavad olema väljastamisel teada. Sama väärtuse kasutus ei loo uut käibemaksu; teenusetulu arvestus jääb eraldi. Paketi tulevaste kasutuste laiendamine ega tasuta grantide väljastamine ei ole selle otsusega kinnitatud.
- Riigihinnad on esiletõstmise ja reklaami nõue; sihtriik, arveldusriik ning valuuta on eraldi. Uus hind ei muuda vana tellimust ega saldot. Üleriigiline reklaam: 1/7/30 päeva 200/800/2000 Energyt; ülempiir 30 päeva. Kohalik/globaalne hind lahtine. Ühe reklaamikoha kohaliku ja riikliku/globaalse rühma nähtavusjaotus ning kattuvate alade mahud on avamiseelne kavand; vana kuni 3 kampaania riigipiir ei ole kohaliku mudeli alus.
- Reklaami sisu ei pea vastama näitamislehe teemale; spordiklubi võib valida Kuulutused/Teenused/Töö. Globaalne pakett kasutab fikseeritud avatud riigiloendit ja iga riigi mahtu. Keelatud on poliitiline/vägivaldne reklaam, pettus, ebaseaduslik pakkumine ning stardis relvad, hasartmängud, täiskasvanusisu ja kõrge riskiga investeerimispakkumised. HTTPS-süntaks pole petukaitse; Lookup kontroll on eraldi versiooniga seotud tõend ning ei hinda sihtlehe tegelikku sisu või suunamisahelat.
- Kohalik reklaam: kuni 50 km asulast; mustandivalikus 10/25/50 km, eeltäide 25 km, sama riigi serveris kinnitatud city/locality keskpunkt. GPS/IP-d ei tuletata; avalik sobitamine ja kaart on edasiarendus. top_ad vahetuse kavand: õiglane esimene valik, 15 s nähtavalolekut, Peata/Jätka ja suhtluspausid; featured jääb käsitsi keritavaks. AI vajab kvaliteeditõendit ja inimkontrolli; Web Risk ei järgi ise suunamisi ega alusta ajastatud jälgimist. Viga ei ava avaldamist.
- Valmis reklaampilt: arvuti 5:1 ja telefon 2:1, põhipilt ning vabatahtlik telefonipilt. Puuduva telefonipildi korral kasutatakse põhipilti. Kogu pilt on vaikevalik; Täida raam võib teksti kärpida. Mõlemas vaates puudub eraldi nähtav pealkiri/kirjeldus; lühike kirjeldus on ainult ekraanilugejale. Pilt ja tekst näitab teksti ning toetab samu kahte pilti. Kujunduse vahetus säilitab teksti ja pildid. V1/V2 taastub kaardina, V3 leping säilib. Eelvaade linki ei ava; avalik näitamine on eraldi töö.
- Käsitsi ülevaatus kehtib ainult täpsele kontole salvestatud terviklikule mustandile; uus salvestus aegub vana otsuse. Päris aktiivne admin_users õigus kontrollitakse serveris; näidisadmin ei ole andmeallikas. Kadunud kirjutusvastust kinnitatakse lugemisega, mitte automaatse kordusega. Vanast loomefailist/pildist eraldi koopiat ei säilitata. Ajalooline linkCheck=not_configured säilib protokolli ühilduvuseks; eraldi privaatne lingikontroll näitab värsket tulemust. publishable=false jääb ka sisulisel heakskiidul; uut administraatorit, avalikku reklaami ega Energy kulu ei lisata. 21.12 täpsustus: uus heakskiit saadab/salvestab põhjenduseks NULL; parandamiseks saatmine nõuab trimmitud 10–1000 märki. Varasem kehtiv heakskiidumärkus säilib. 22.12: teadaolev aegumine või õiguse kadu eemaldab kogu vana detaili. Uuesti saatmine on teadlik; tahtlik konflikt PT409 ei käivita tehingu kordamist.
- Web Risk Lookup kontrollib ainult salvestatud avalikku sihtlinki. Uus saatmine võib algatada ühe esmase kontrolli. Värskendamine ja aegumine välispäringut ei käivita. Sama ülevaatuse muutumatu versiooni ohuleiuta tulemus kehtib tund aega. Ohu puudumine nimekirjades ei tõenda lehe ohutust ega anna avaldamisluba.
- Pildi ja tekstiga reklaami sobitus: arvuti ruut 1 : 1, telefon 2 : 1, sõltumatud contain/cover/focus/zoom; tööriist ja ühine eelvaade kasutavad samu suhteid igal laiusel. Rakenda muudab kohalikku mustandit, Salvesta muudab sisurevisjoni ja nõuab uut kontrolli. Varem salvestatud fit-väärtused rakenduvad kaardile; kaardi AI hindab algpilte, mitte renderdatud lõikeid.
- Reklaami sihtlingi kontroll nõuab otsest avalikku HTTPS-aadressi. Kahtlast aadressi ei saadeta välisele teenusele. Katsetes on kuni kolm sama päritoluga HTTP-suunamist ja kuni kümme minutit kehtiv vaatlus. Ahel ega sihtleht ei saa automaatset avamis- või avaldamisluba.

## Keskkond

- Prooviehitus toimus võrguta. Aluse ja sõltuvuste hankimiseks oli vaja võrku. Pilve õigusi ja võrku ei kontrollitud.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
