<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 21.12.2026 Europe/Tallinn — sisuülevaatus paigaldatud; nähtavate nuppude ja otsusest sõltuva põhjenduse parandus kontrollitud

## Praegune checkpoint

850fd29 Maci/DB paigaldus ja Production on kinnitatud; omaniku saatmine ning halduri loend/pilt töötasid. Kasutaja täpsustas: heakskiit ei vaja selgitust; parandamiseks saatmine vajab põhjendust. Kontrollitud kandidaat parandab nupud ja otsusereegli UI-s, protokollis ning andmebaasis. Uus heakskiit salvestab NULL-põhjenduse; varasemad kehtivad märkused säilivad. Avalik reklaam ja tasuline aktiveerimine jäävad suletuks.

## Lähtekood ja tõendi piir

- **Paigaldatud versioon:** 850fd29314faf02558bc3fcfb02a286f958e32b5; puu 37e1d304eb9be2347d6a24c027b634278925701a; ainus vanem deb7820e71bfc4ad396c8c454fd2848cb1753246. Maci raport, värske GitHubi lugemine ja kasutaja Productioni pilt kattuvad.
- **Uus kandidaat:** work/reklaami-kontrolli-nupud-20261221 lähtub otse 850fd29-st. Nupud, otsusest sõltuv põhjendus ning guarded advertising-review-decision-v1 SQL-väljalase; täpne kandidaat seotakse uue paki manifestis. Uus pakett sisaldab üht kontrollitud DB apply’d ja sõltumatut järelkontrolli; Storage’i ei muudeta.
- **Vastuvõtt:** advertising-review-installed-20261221.json säilitab 850fd29 Maci/DB, GitHub/Verceli ja piltide tõendid. See ajalooline vastuvõtt jääb muutmata. Valmis paketid, manifestid, tööharud ja päevikud säilivad.
- **Tõendi piir:** Uue kandidaadi kohalik lõppvärav läbis: proofs/advertising-review-buttons-20261221/verification.json. Täpne commit/puu/SQL seotakse paigalduspaki manifestis; Maci/DB ja Productioni vastuvõtt järgneb paigaldusele.
- **GitHubi luba:** Varasem lähtekoodi, testide ja minimeeritud tööjärje tööharule salvestamise luba säilib. Tööharu ei ole main’i ega Productioni paigalduse kinnitus.

## Tegelik kohalik katse

- Lõppvärav läbis: 60/60 Node’i, 19/19 native PostgreSQL 17.6, 11/11 offline-paigaldaja ja 26/26 brauserikontrolli; kaheksa TS/TSX faili lint ning värske Next.js 16.4.6 build. Koond: proofs/advertising-review-buttons-20261221/verification.json.
- Brauseris päris React-komponendid ja tootmis-CSS laiustel 320/390/1280 px; testandmed ja transport sünteetilised. Heakskiit tühja põhjendusega, negatiivne põhjendusnõue ning nähtavad nupud kontrollitud. Päris telefon/konto kinnitatakse eraldi.
- Värske build, native PostgreSQL 17.6 ja ettevalmistatud brauserikontrollide lõpptulemused on ootel. Koond: proofs/advertising-review-buttons-20261221/verification.json; enne väljastamist täita.
- 850fd29 varasem kohalik värav (116 Node’i, 17 PostgreSQL, 11 paigaldaja testi) ja Maci 116 testi/build on ajaloolised; need ei asenda uue otsusereegli kontrolli.

## Production / kasutajaliides

- 850fd29 Maci jooks lõppes 21.12 kell 12.57.38 Tallinn: complete, last_stop null. DB apply’le järgnes sõltumatu järelkontroll; main-push kontrolliti tagasilugemisega. Raporti Vercel/brauser on kontrollimata.
- Eraldi GitHubi main/puu/vanema lugemine ja Verceli success ning kasutaja Ready 59s / Production pilt kinnitavad 850fd29. Telefonipilt näitab kontrolli saadetud olekut; administraatori pildid näitavad järjekorda ja privaatset reklaamipilti.
- 850fd29 piltidel on esmased nupud nähtamatud ja põhjendus tühi; selle versiooni nõue lukustas mõlemad otsused. Lõpetatud otsust ega omaniku tulemust pole päriskasutuses kinnitatud. Uue kasutajaotsuse järgi vajab põhjendust ainult parandamiseks saatmine; parandatud kandidaat pole veel Productionis vastu võetud.

## Üks järgmine töö

Paigalda selqiro-reklaami-kontrolli-nupud-20261221.zip ja kinnita uus Maci/DB ning Productioni tulemus. Kontrolli heakskiitu põhjenduseta, parandamiseks saatmist selgitusega ja omaniku olekut. Juba Kontrollimisel reklaami ei saadeta uuesti. Sihtlingi turvakontroll ja tasuline/avalik käitus on järgmised etapid.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/advertising-review-installed-20261221.json ja HOSTED_PORTAL.md — 850fd29 vastuvõtt.
- docs/continuity/proofs/advertising-review-buttons-20261221/verification.json ja browser.json — läbitud kohalik lõppvärav; supabase/releases/advertising-review-decision-v1 — piiratud SQL-muudatus.
- src/features/advertising-review/README.md ja docs/architecture/advertising-review-20261220.md — praegune otsusereegel ning täpse versiooni ülevaatuse alus.
- docs/architecture/advertising-banner-20261220.md ja src/features/advertising-draft/README.md — kujunduste tekstieristus, paigutus ja privaatne mustand.
- docs/architecture/advertising-local-targeting-20261220.md, advertising-rotation-20261220.md, advertising-ai-review-20261220.md ja advertising-safety-policy-20261220.md — sihtimine, vahetus, AI/ohutus.
- docs/architecture/advertising-launch-prices-20261220.md, advertising-global-scope-20261220.md, international-billing-20261219.md, hosting-mail-20261220.md ja docs/featured-paid-opening.md — hinnad, arveldus ning avamise järjekord.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: vastu võetud esiletõstmise rida/TEST/kujundus → suletud hinnastusalus → privaatne reklaamimustand/eelvaade → käsitsi sisuülevaatuse kandidaat → sihtlingi turvakontroll, ühine tellimus, Energy/makse ja avalik reklaamikoht. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne otsingurežiim jäävad eraldi töödeks.
- Tavaline osalemine ei sõltu Energy ostust. Kliendi AI-abi jääb suletuks; sisemine reklaami AI-kontroll on eraldi ettepanek. Privaatne esiletõstmisõigus ei usalda owner-muudetavaid boost-välju; ainult aktiivse administraatori selge TEST. Praegune alus ei ava ostu, makset, Energy kulu ega tasulist õigust.
- 19.12 stardihinnad: 1/7/30 päeva = 100/300/700 Energyt. Baasost 100 Energy / 1 € ja EUR miinimum 1 € on käibemaksuga lõpphinnad; ühikute arv maksuosa eristamisel ei vähene. Sama stardihind era- ja ärikliendile. Müüja 4orBuy OÜ põhiandmed on arveldusplaanis kinnitatud; arvel kasutatav aadress, arvelduskontakt, väljamaksekonto, tehingupõhine maksukäsitlus, turud ning TTL on lahtised. Kataloog/PREVIEW ei ava ostu.
- Nähtavusvaatlused on diagnostilised: nähtavas vahelehes vähemalt 50% kaardi geomeetrilisest vaatealast ühe katkematu sekundi vältel, filtripaneeli ajal peatatud. Fikseeritud päise/alumise riba kattuvad pikslid pole eraldi lahutatud. See ei tõenda inimese tähelepanu ega ole maksete alus.
- V1 kasutajaliides on suletud; V2 vajalikud jagatud API-d ja Auth/konto/identiteedid säilivad. 09.12 otsuse järgi vana testisisu säilitamine pole nõue, kuid see otsingumuudatus sisu ei kustuta. Minu ala kustutamise valib ja kinnitab kasutaja. Konto sulgemine/taastamine jääb eraldi tööks; Auth/konto-oleku tehing tuleb lõpetada enne sisu/profiili lukkude võtmist.
- Tehinguliigi teadmata väärtus jääb teadmata kuni omaniku valikuni. Valuuta-, hinna-, rendiühiku-, kinnisvara seisukorra ja hobuste reeglid säilivad; ajaloolisi avaldamiskviitungeid ega sõnumikaarte ei kirjutata ümber.
- Pakkumiskaart lisatakse teadliku kontaktiavamise järel järgmisele sõnumile, kasutaja võib ootel kaardi eemaldada. Päis näitab viimati tegelikult jagatud pakkumist. Sama pakkumise uus teadlik avamine võib selle uuesti lisada; automaatset kaarti igale sõnumile ei lisata.
- Fotobaitide väline salvestus ja andmebaas pole üks tehing. Koristus nõuab täpset sihti, kehtivat õigust ja värsket puudumise tõendit. Avalike piltide senine 300 s CDN piir ning vaataja blokeeringut arvestav otsing säilivad; teatepildid on private/no-store. Alles oleva pildihooldusjärjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.
- Telefoni madal ühine päis, peitumine/taastumine kerimissuunaga, keelevalik menüüs, uudisteridade mittekahanevad kaardid ja kuni nelja rea teate eelvaade säilivad. Sisuliigid on nimetatud: kuulutused kollane, teenused türkiissinine, töö sinine, teated roosa.
- Rakendus jääb Vercelisse, põhidomeen on Zone’is registreeritud selqiro.com ja kavandatav toe postkast support@selqiro.com. DNS-i ega meilikonfiguratsiooni ei muudeta. Konto ligipääs on lahendamisel. Enne väliseid testijaid tuleb kinnitada Auth-kirjad, parooli taastamine ja toe kirjavahetus; kohalik mustand ei kandu domeenivahetusel automaatselt kaasa.
- Esimene omaniku Esiletõsta-voog on olemasoleva aktiivse administraatori tasuta TEST oma aktiivse profiili pakkumisele. 1/3/7 päeva valitakse teadlikult; need pole tasulise teenuse hinnad ega lubatud müügiperioodid. Paigaldaja ei aktiveeri pakkumisi ega lisa administraatoreid.
- Esiletõstetud rea tugevam toon ja kaardi õrn toon on liigipõhised; kuldne tärn on kõigil sama. Kaardimärk on passiivne ja lokaliseeritud ligipääsetava nimega, mitte uus lemmiku- või hinnangutoiming. Minu ala tegevuste tekstid ja kehtivusajad säilivad.
- Üks sisselogimiskonto → üks valitud eraisiku VÕI ettevõtte avalik profiil; lisaprofiili loomine ei kuulu avamisse. Vanad mitme identiteediga testkontod säilivad. Eraarveldusandmed ei ole avalik profiil. identity_id jääb sisemiseks omandivõtmeks; dokumentide otsus ei tõenda kontoavamise valiku paigaldust.
- Rahvusvaheline arveldus: üks struktureeritud dokumendialus, kohaldatavad maksureeglid/vormingud ja automaatne raamatupidamise ülekanne. Maksevaluuta ega pakkumise sihtriik ei määra ostja maksustamise riiki. Stripe'i makse, maksuarvutus, deklareerimine ja maksude tasumine on eraldi. 300 tervitus-Energyt on ainult ettepanek; kavandatav ühekordsus käib konto, mitte profiili kohta.
- Ostetav Energy on ainult Selqiro enda esiletõstmiseks ja reklaamiks. Ostmisel maksustamine on eelistatud üheotstarbelise paketi mudel, mille puhul maksukoht ja käibemaks peavad olema väljastamisel teada. Sama väärtuse kasutus ei loo uut käibemaksu; teenusetulu arvestus jääb eraldi. Paketi tulevaste kasutuste laiendamine ega tasuta grantide väljastamine ei ole selle otsusega kinnitatud.
- Riigihinnad on esiletõstmise ja reklaami nõue; sihtriik, arveldusriik ning valuuta on eraldi. Uus hind ei muuda vana tellimust ega saldot. Üleriigiline reklaam: 1/7/30 päeva 200/800/2000 Energyt; ülempiir 30 päeva. Kohalik/globaalne hind lahtine. Ühe reklaamikoha kohaliku ja riikliku/globaalse rühma nähtavusjaotus ning kattuvate alade mahud on avamiseelne kavand; vana kuni 3 kampaania riigipiir ei ole kohaliku mudeli alus.
- Reklaami sisu ei pea vastama näitamislehe teemale; spordiklubi võib valida Kuulutused/Teenused/Töö. Globaalne pakett kasutab fikseeritud avatud riigiloendit ja iga riigi mahtu. Keelatud on poliitiline/vägivaldne reklaam, pettus, ebaseaduslik pakkumine ning stardis relvad, hasartmängud, täiskasvanusisu ja kõrge riskiga investeerimispakkumised. HTTPS-süntaks pole petukaitse; sihtlingi turvakontroll on ühendamata.
- Kohalik reklaam: kuni 50 km asulast; mustandivalikus 10/25/50 km, eeltäide 25 km, sama riigi serveris kinnitatud city/locality keskpunkt. GPS/IP-d ei tuletata; avalik sobitamine ja kaart on edasiarendus. top_ad vahetuse kavand: õiglane esimene valik, 15 s nähtavalolekut, Peata/Jätka ja suhtluspausid; featured jääb käsitsi keritavaks. AI vajab kvaliteeditõendit ja inimkontrolli; Web Risk ei järgi ise suunamisi ega alusta ajastatud jälgimist. Viga ei ava avaldamist.
- Valmis reklaampilt: arvuti 5:1 ja telefon 2:1, üks pilt kahe paigutusega. Kogu pilt on vaikevalik; Täida raam võib teksti kärpida. Mõlemas vaates puudub eraldi nähtav pealkiri/kirjeldus; lühike kirjeldus on ainult ekraanilugejale. Pilt ja tekst näitab mõlemat. Kujunduse vahetus säilitab teksti. V1/V2 taastub kaardina, V3 leping säilib. Eelvaade linki ei ava; avalik terviklink ja teine telefonipilt on edasiarendus.
- Käsitsi ülevaatus kehtib ainult täpsele kontole salvestatud terviklikule mustandile; uus salvestus aegub vana otsuse. Päris aktiivne admin_users õigus kontrollitakse serveris; näidisadmin ei ole andmeallikas. Kadunud kirjutusvastust kinnitatakse lugemisega, mitte automaatse kordusega. Vanast loomefailist/pildist eraldi koopiat ei säilitata. linkCheck=not_configured ja publishable=false jäävad ka sisulisel heakskiidul; uut administraatorit, avalikku reklaami ega Energy kulu ei lisata. 21.12 täpsustus: uus heakskiit saadab/salvestab põhjenduseks NULL; parandamiseks saatmine nõuab trimmitud 10–1000 märki. Varasem kehtiv heakskiidumärkus säilib.

## Keskkond

- Alus on värskelt kinnitatud 850fd29 täielik puu. Uus guarded SQL-väljalase muudab ainult reviews_check1 piirangu ja olemasoleva otsuse RPC. Üks apply ning eraldi järelkontroll; vana paigaldust ei korrata.
- Storage, õigused, versiooniseos, pildi nõue ja avaldamise piirid säilivad. Heakskiit ei vaja selgitust; parandamise põhjendus on pärast trimmi 10–1000 märki. Toorraporte, kasutaja pilte ega privaatseid ligipääsuandmeid ei avaldata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
