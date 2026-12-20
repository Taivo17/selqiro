<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 20.12.2026 Europe/Tallinn — reklaami käsitsi sisuülevaatuse kandidaat, kohalik lõppvärav läbitud

## Praegune checkpoint

Käsitsi reklaamiülevaatus on valmis paigalduskandidaadina: omanik saadab kontrolli täpse salvestatud versiooni, päris administraator otsustab ja põhjendus jõuab omanikuni. Muutunud mustand vajab uut kontrolli. Kohalik lõppvärav on läbitud; work/reklaami-kontroll-20261220 lähtub otse paigaldatud deb7820-st. Uue etapi Maci, hosted DB ja Productioni paigaldus vajab eraldi vastuvõttu. Web Risk, AI, tasuline ja avalik avaldamine puuduvad.

## Lähtekood ja tõendi piir

- **Paigaldatud versioon:** deb7820e71bfc4ad396c8c454fd2848cb1753246, puu 673f0b8fd4e558e88c196990f23e8512d9ab8717; vanem 8654bc3100a35c5ddd8a76e5c2cbc8eb0db160ae. Maci complete ja sama commit’i Production on varem eraldi kinnitatud.
- **Uus kandidaat:** work/reklaami-kontroll-20261220 lähtub otse paigaldatud deb7820 täielikust puust. Lähtekood ja uus advertising-review-v1 SQL-väljalase on kontrollitud; täpne kandidaat seotakse selqiro-reklaami-kontroll-20261220.zip manifestis. Maci ja hosted DB paigaldus on tegemata.
- **Säiliv vastuvõtt:** docs/continuity/advertising-banner-text-installed-20261220.json ja work/reklaampilt-vastuvott-20261220 säilivad. Lõpetatud selqiro-reklaampilt-ilma-lisatekstita-20261220.zip, selle manifest, väljalaskeharu ja päevikud jäävad muutmata; vana paigaldajat ei korrata.
- **Tõendi piir:** Uue kandidaadi kohalik tõend: docs/continuity/proofs/advertising-review-20261220/verification.json. See ei kinnita päris konto kasutust, hosted DB-d, Maci paigaldust, Productionit ega brauseri/telefoni vaadet.
- **GitHubi luba:** Varasem lähtekoodi, testide ja minimeeritud tööjärje tööharule salvestamise luba säilib. Tööharu avaldamine ei ole main’i ega Productioni paigalduse kinnitus.

## Tegelik kohalik katse

- Uue kandidaadi lõppvärav PASS: 116 valitud Node’i testi, 17 native PostgreSQL testi, 11 offline-paigaldaja testi, fokuseeritud ESLint ja üks värske npm run build (20,18 s). Kõik 8 nõutud route’i olid olemas; kontrolli käigus püsis 1422 sisendfaili inventuur muutumatu.
- Täpne ulatus ja tõendi piir: docs/continuity/proofs/advertising-review-20261220/verification.json. Jätkudokumentide kooskõla kontrollitakse render_current_handoff.py --write ning --check abil. Paigaldatud deb7820 varasem kandidaadi tõend säilib proofs/banner-text-20261220/verification.json all.
- Kohalikud testid ei ole hosted DB ega Maci paigaldus. Uue etapi päris konto, halduri õiguse, telefonivaate ja Productioni vastuvõtt on veel tegemata.

## Production / kasutajaliides

- Paigaldatud main on endiselt deb7820. Varasem Maci jooks lõppes 20.12.2026 kell 22.19.02 Tallinn; eraldi GitHub/Verceli lugemine ja kasutaja Ready 39s / Production pilt kinnitasid sama commit’i. Täpne ajalugu on banner-text vastuvõtu JSON-is.
- Valmis reklaampildi 5:1 arvuti- ja 2:1 telefonieelvaates puudub nähtav lisapealkiri/kirjeldus; reklaami/avaldaja/domeeni rida säilib. Pilt ja tekst näitab pealkirja/kirjeldust. See varasem kuvamisparandus on vastu võetud.
- Varasemad pildid on arvutist, telefoni lüliti on eelvaade; salvestusaeg 22:01 eelnes paigaldusele. Päris telefoni ja uue sobituse seadmetevahelist taastumist ei väideta. Uue sisuülevaatuse paigaldust või avalikku käitust ei ole kinnitatud.

## Üks järgmine töö

Kinnita selqiro-reklaami-kontroll-20261220.zip Maci ning hosted DB paigalduse raport ja sama commit’i Production. Seejärel päris konto tee: salvestamine → kontrolli saatmine → /v2/admin/advertising käsitsi otsus → omaniku olek/põhjendus. Uus salvestus peab vana otsuse aegunuks muutma. Kontrolli ka telefonivaadet ja sobituse taastumist. Sisu heakskiit ei ava avaldamist; sihtlingi tegelik turvakontroll, AI ning makse/avalik näitamine on järgmised etapid. Enne võimalikku väljastamise jätku loe tööharu ja manifesti tegelikku seisu; valmis paketti ei ehitata pimesi uuesti.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/architecture/advertising-review-20261220.md, src/features/advertising-review/README.md ja docs/continuity/proofs/advertising-review-20261220/verification.json — uus sisuülevaatus, täpne versioon ning kohalik tõend.
- docs/continuity/HOSTED_PORTAL.md ja docs/continuity/advertising-banner-text-installed-20261220.json — paigaldatud deb7820 vastuvõtt. Varasema kandidaadi tõend: docs/continuity/proofs/banner-text-20261220/verification.json.
- docs/architecture/advertising-banner-20261220.md ning src/features/advertising-draft/README.md — kujunduste tekstieristus, paigutus ja privaatne mustand. Varasemad vastuvõtud säilivad docs/continuity all.
- docs/architecture/advertising-local-targeting-20261220.md, advertising-rotation-20261220.md ja advertising-ai-review-20261220.md — kohalik ulatus, tulevane avalik sobitamine/vahetus ning AI kavand.
- docs/architecture/advertising-launch-prices-20261220.md, advertising-global-scope-20261220.md ja advertising-safety-policy-20261220.md — hinnad, ulatus ja keelud.
- docs/architecture/international-billing-20261219.md, docs/featured-paid-opening.md ja docs/architecture/hosting-mail-20261220.md — Energy, arveldus ning Vercel/Zone’i plaan.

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
- Käsitsi ülevaatus kehtib ainult täpsele kontole salvestatud terviklikule mustandile; uus salvestus aegub vana otsuse. Päris aktiivne admin_users õigus kontrollitakse serveris; näidisadmin ei ole andmeallikas. Kadunud kirjutusvastust kinnitatakse lugemisega, mitte automaatse kordusega. Vanast loomefailist/pildist eraldi koopiat ei säilitata. linkCheck=not_configured ja publishable=false jäävad ka sisulisel heakskiidul; uut administraatorit, avalikku reklaami ega Energy kulu ei lisata.

## Keskkond

- Töökoopia Git-ajalugu on sünteetiline materialiseering ja seda ei avaldata. Uus päris tööharu lähtub deb7820 täielikust puust ning säilitab bänneriparanduse vastuvõtudokumendid. Täpne väljastatud commit tuleb tööharu ja paketi manifesti sõltumatust kinnitusest.
- Uus etapp lisab privaatse ülevaatuse UI/API ja eraldi SQL-väljalaske. Seniseid mustandi-, profiili- ega Storage’i reegleid ei kirjutata ümber. Hosted DB-d siin ei muudeta. Toorraporte, kasutaja pilte ega autentimisteavet tööjärjekirjesse ei kopeerita.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
