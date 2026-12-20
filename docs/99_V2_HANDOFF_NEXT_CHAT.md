<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 20.12.2026 Europe/Tallinn — Minu teadete telefoniparandus paigaldatud ja nähtav telefonivaade vastu võetud

## Praegune checkpoint

4c5795e on paigaldatud ning eraldi main’i ja Verceli tõendiga Ready / Productionis. Auditeeritud Maci raport kinnitab 21 testi, handoff’i, üht värsket build’i ja kontrollitud push’i. Kasutaja päris telefoni pildil on teate tekst ja metaandmed loetavad ning nupud sisu all kaardi sees. Reklaamimustandi varasem telefonivastuvõtt säilib; järgneb reklaami sisuversiooniga seotud ülevaatus ja sihtlingi kontroll.

## Lähtekood ja tõendi piir

- **Paigaldatud versioon:** 4c5795e21837bef8625925d10e3c0a448a5dfe37, puu 42b155eadf764802ff740824a85cd62de8cbed37; ainus vanem 6f6c090b248cb5a0ddbee6ed61b1324a24f2a75b. Vastuvõtt: announcement-mobile-installed-20261220.json.
- **Vastuvõtuharu:** work/teated-telefon-vastuvott-20261220 lähtub 4c5795e-st ja muudab ainult minimeeritud tõendit ning tööjärge. Vastuvõtuks ei käivitata paigaldust, teste ega build’i uuesti.
- **Säilivad väljalasked:** work/teated-telefon-20261220, selqiro-teated-telefon-20261220.zip ja päevikud säilivad. Varasem a8dd9d5 dokumendiversioon ning reklaami serveripaigalduse ja päris telefoni tõendid jäävad muutmata.
- **Tõendi piir:** Maci raporti Verceli ja brauseri olek on kontrollimata; eraldi main’i lugemine, Verceli staatus ja kasutaja pildid täiendavad seda. Uus telefonipilt kinnitab nähtavat paigutust, mitte muutmise/kustutamise toimingut ega kõigi ekraanilaiuste käitumist. Uut parandusejärgset arvutipilti pole.
- **GitHubi luba:** Varasem lähtekoodi, testide ja minimeeritud tööjärje tööharule salvestamise luba säilib. Vastuvõtu dokumentatsioon ei muuda main’i ega Productioni rakendust.

## Tegelik kohalik katse

- Paigaldatud UI-väljalaske arenduskontrollid: 21/21 olemasolevat teadete halduse ja teksti avamise testi, sihitud ESLint ning värske Next.js 16.4.6 build läbisid. Build 23,04 s; neli oodatud route’i olemas, 1090 lähtekoodisisendit muutumata. Tõend: docs/continuity/proofs/announcement-mobile-20261220/verification.json.
- UI-paigaldusadapteri 9/9 kontrolli läbisid eraldi. Staatiline ristülevaatus kinnitas ainult kolme paigutusklasside muudatust; API, õigused ja toimingute loogika säilivad. Vastuvõtu dokumenteerimisel neid kontrolle ei korrata.
- Töötavat kohalikku brauserit pole ja automaatset geomeetriakatset ei tehtud. Kasutaja hilisem tegeliku telefoni pilt on eraldi piiratud visuaalne tõend. Varasemad reklaamiserveri 133/29/11 kontrollid säilivad oma tõendis.

## Production / kasutajaliides

- 4c5795e auditeeritud Maci jooks lõppes 20.12.2026 kell 20.16.09 Tallinn: complete, last_stop null, 21/21 testi, handoff, üks värske build ning täpne kontrollitud push. Sõltuvusi ei paigaldatud. Seotud UI-käitusallikates ja käsuajaloos pole DB-/Storage-paigaldussammu; raportis eraldi DB-/Storage-olekut ei esitata.
- Sõltumatu remote main vastab 4c5795e-le ja Verceli commit-staatus on success. Kasutaja Verceli pildil on sama commit main-harul Ready 25s / Production. Raporti Verceli/brauseri kontrollimata olekut ei kirjutata ümber.
- Uuel tegeliku telefoni pildil on Minu teadete tekst ja metaandmed loetavad; Muuda teadet ja Kustuta on sisu all kaartide sees. Nähtav paigutus on vastu võetud; klikke, muutmist/kustutamist ega uut arvutivaadet ei väideta. Tõend: announcement-mobile-installed-20261220.json.
- Varasem 6f6c090 serverimustandi paigaldus ning reklaami teksti, pildi, lingi ja kohaliku 25 km sihtala taastumine telefonis säilivad oma tõendites. Mõlemad lõpetatud paketid jäävad alles; neid ei käivitata vastuvõtuks uuesti. Avalik reklaam ning Energy/makse jäävad suletuks.

## Üks järgmine töö

Järgmine arendus on konkreetse reklaami sisuversiooniga seotud ülevaatus ja sihtlingi kontroll. Hinnang peab kuuluma kontrollitud sisule ning ebaselge või aegunud tulemus ei tohi avada avaldamist. Enne tasulist reklaami tuleb ühendada ka hind/saadavus/tellimus, Energy arvestus ning makse/arve. Lõpetatud telefoniparanduse pakki ei käivitata uuesti.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md ja announcement-mobile-installed-20261220.json — lõpetatud paigaldus, eraldi Productioni ja nähtava telefonipaigutuse vastuvõtt.
- src/features/profile-announcements/components/MyAreaAnnouncementsSection.tsx, mooduli README ja docs/continuity/proofs/announcement-mobile-20261220/verification.json — kitsas paigutusparandus ja kontrollid.
- docs/continuity/advertising-phone-accepted-20261220.json, advertising-server-installed-20261220.json ning docs/architecture/advertising-draft-20261220.md — varasem serverimustandi ja telefoni vastuvõtt ning leping.
- docs/architecture/advertising-local-targeting-20261220.md, advertising-rotation-20261220.md ja advertising-ai-review-20261220.md — avalik sobitamine, vahetus ja kontroll on edasiarendus.
- docs/architecture/advertising-launch-prices-20261220.md, advertising-global-scope-20261220.md ja advertising-safety-policy-20261220.md — hinnad, ulatus ja keelud.
- docs/architecture/international-billing-20261219.md, docs/featured-paid-opening.md ja src/server/featured-pricing/README.md — Energy, müüja, arveldus ning suletud hinnastus.
- docs/architecture/hosting-mail-20261220.md — Vercel ning lahendamisel Zone’i konto/postkast; DNS-i ei muudeta.
- docs/continuity/advertising-draft-installed-20261220.json ja featured-visuals-accepted-20261218.json — varasemad tõendid säilivad oma ulatuses.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: vastu võetud esiletõstmise rida/TEST/kujundus → suletud hinnastusalus → reklaami privaatne koostamine ja eelvaade → ühine tellimus, Energy ning makse/arve → avalik reklaamikoht ja avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne otsingurežiim jäävad eraldi töödeks.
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
- Reklaami sisu ei pea vastama näitamislehe teemale; spordiklubi võib valida Kuulutused/Teenused/Töö. Globaalne pakett kasutab fikseeritud avatud riigiloendit ja iga riigi mahtu. Tavaline otsing/featured säilivad. Keelatud on poliitiline/vägivaldne reklaam, pettus, ebaseaduslik pakkumine ning stardis relvad, hasartmängud, täiskasvanusisu ja kõrge riskiga investeerimispakkumised. HTTPS-süntaks pole petukaitse; lingikontroll, ülevaatus ja peatamine on rakendamata.
- Kohalik reklaam: kuni 50 km asulast; mustandivalikus 10/25/50 km, eeltäide 25 km, sama riigi serveris kinnitatud city/locality keskpunkt. GPS/IP-d ei tuletata; avalik sobitamine ja kaart on edasiarendus. top_ad vahetuse kavand: õiglane esimene valik, 15 s nähtavalolekut, Peata/Jätka ja suhtluspausid; featured jääb käsitsi keritavaks. AI vajab kvaliteeditõendit ja inimkontrolli; Web Risk ei järgi ise suunamisi ega alusta ajastatud jälgimist. Viga ei ava avaldamist.

## Keskkond

- Töökoopia Git-ajalugu on sünteetiline materialiseering ja seda ei avaldata. Vastuvõtu dokumentatsioon tuleb siduda päris 4c5795e vanema ja täieliku puuga. Valmis väljalaskeharud, ZIP-id ja päevikud säilivad.
- Vastuvõtt on ainult dokumentatsioon: uut rakenduse build’i ega DB-/Storage-/sõltuvuste paigaldust ei käivitata. Toorraporte, kasutaja pilte, privaatseid sisuandmeid ega autentimisteavet tööjärjekirjesse ei kopeerita.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
