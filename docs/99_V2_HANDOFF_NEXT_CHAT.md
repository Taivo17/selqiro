<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 20.12.2026 Europe/Tallinn — valmis reklaampildi ja paigutamise kandidaat kontrollitud

## Praegune checkpoint

Valmis reklaampildi bänneri kandidaat on kontrollitud: uus mustand kasutab laia bännerit, vanad mustandid senist kaarti. Arvuti/telefoni paigutus salvestub eraldi V3 sisuna. 78 rakenduse, 9 native-SQL ja 11 pakikontrolli ning lint ja värske build läbisid. Production on endiselt vastu võetud 4c5795e; uut bänneripakki tuleb veel Macis paigaldada ja portaalis kontrollida.

## Lähtekood ja tõendi piir

- **Paigaldatud versioon:** 4c5795e21837bef8625925d10e3c0a448a5dfe37, puu 42b155eadf764802ff740824a85cd62de8cbed37. Minu teadete telefoniparandus on vastu võetud; announcement-mobile-installed-20261220.json säilib.
- **Uus kandidaat:** work/reklaam-banner-20261220 peab olema päris 4c5795e otsene laps. Täielik puu säilitab 264ccf96c5c3555e2293a4d7e23090618bc1fef0 viie faili vastuvõtudokumendid. Täpne uus commit ja puu seotakse paigalduspaki manifestis.
- **Uus pakett:** selqiro-reklaam-banner-20261220.zip lisab valmis reklaampildi, eraldi vaadete paigutuse ja ühe olemasoleva SQL-validaatori V2/V3 toe. Vanad paketid, harud ja päevikud jäävad muutmata.
- **Tõendi piir:** Kontrollitud kandidaat ei tõenda Maci paigaldust ega avaliku portaali tulemust. Uue bänneri visuaalset või puutetesti pole tehtud; päris seadmete vastuvõtt järgneb paigaldusele.
- **GitHubi luba:** Varasem lähtekoodi, testide ja minimeeritud tööjärje tööharule salvestamise luba säilib. Tööharu loomine ei muuda main’i ega Productioni.

## Tegelik kohalik katse

- Kandidaat: 78/78 valitud rakenduse testi, 9/9 kohaliku PostgreSQL 17.6 tehingu- ja vormingutesti ning 11/11 offline-pakikontrolli läbisid. Sihitud ESLint ja üks värske Next.js 16.4.6 build läbisid; build 19,63 s. Kuus nõutud route’i olemas, 1363 sisendit muutumata.
- Sõltumatu staatiline ristülevaatus kinnitas allika/sessioni värskuskaitsed, sobituse Rakenda/Loobu/Salvesta eristuse ning privaatse blob-eelvaate. Tõend: docs/continuity/proofs/advertising-banner-20261220/verification.json. Brauseri geomeetria- ja puutekontrolli ei väideta.
- Varasemate paigaldatud väljalasete 21/9 ja 133/29/11 kontrollid säilivad oma tõendites; neid ei käivitata vastuvõtuks uuesti.

## Production / kasutajaliides

- 4c5795e Maci jooks lõppes complete: 21/21 testi, handoff, üks värske build ja täpne kontrollitud push. Eraldi main’i ja Verceli tõend ning kasutaja Ready/Production pilt kinnitavad sama versiooni. Minu teadete nähtav telefonipaigutus on vastu võetud; nupuklikke ega uut arvutivaadet ei väideta.
- 6f6c090 serverimustandi paigaldus ja reklaami teksti, pildi, lingi ning kohaliku 25 km ala taastumine päris telefonis säilivad advertising-server-installed-20261220.json ja advertising-phone-accepted-20261220.json kirjetes.
- Uue bänneri Maci paigaldusraport, hosted-SQL järelkontroll, Verceli sama commit’i Production ja seadmetevaheline paigutuse taastumine puuduvad. Avalik reklaam ning Energy/makse jäävad suletuks.

## Üks järgmine töö

Paigalda selqiro-reklaam-banner-20261220.zip uuenda.py --publish abil, kontrolli raportit ja sama commit’i Ready/Productionit. Ava vana mustand, vali Valmis reklaampilt, proovi mõlema vaate paigutust, salvesta ning ava telefonis. Seejärel jätkub konkreetse sisu, pildi, paigutuse ja sihtlingiga seotud reklaami ülevaatus. Lõpetatud vanu pakke ei käivitata uuesti.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md, docs/architecture/advertising-banner-20261220.md ja proofs/advertising-banner-20261220/verification.json — uus pakett, paigutus ja tõendi piir.
- src/features/advertising-draft/README.md, src/server/advertising-drafts/README.md ning supabase/releases/advertising-banner-v1/ — V3, vanade mustandite tugi ja ühe validaatori kaitstud muudatus.
- announcement-mobile-installed-20261220.json, advertising-phone-accepted-20261220.json ja advertising-server-installed-20261220.json kataloogis docs/continuity — varasem vastuvõtt säilib.
- docs/architecture/advertising-local-targeting-20261220.md, advertising-rotation-20261220.md ja advertising-ai-review-20261220.md — sobitamine, vahetus ja ülevaatus on edasiarendus.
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
- Valmis reklaampilt: arvuti 5:1 ja telefon 2:1, üks pilt kahe eraldi paigutusega. Kogu pilt on vaikevalik; Täida raam võib teksti kärpida. Uus pilt lähtestab sobitused, sama üleslaadimise korduskatse säilitab need. V1/V2 taastub kaardina; V3 lisab range presentation-objekti. Privaatne eelvaade linki ei ava; kogu bänneri avalik link ja eraldi telefonipilt on edasiarendus.

## Keskkond

- Töökoopia Git-ajalugu on sünteetiline materialiseering ja seda ei avaldata. Uus kandidaat seotakse päris 4c5795e vanema ning täieliku puuga. Valmis väljalaskeharud, ZIP-id ja päevikud säilivad.
- Uue paki käivitus lähtub auditeeritud serveripaigaldusest; 15 moodulit muutmata, kolmes ainult edenemistekst. Üks tehinguline validaatorimuudatus ja eraldi lugemine; tabelid, andmed, RPC ja Storage ei muutu. Toorraporte, kasutaja pilte ega autentimisteavet tööjärjekirjesse ei kopeerita.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
