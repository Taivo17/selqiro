<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 20.12.2026 Europe/Tallinn — bänner paigaldatud; lisatekstita kujunduse parandus kontrollitud

## Praegune checkpoint

8654bc3 bänneripaigaldus ja sama commit’i Production on vastu võetud. Kasutaja soovi järgi valmis reklaampildi all eraldi pealkirja/kirjeldust ei kuvata kummaski vaates; nähtav tekst kuulub Pilt ja tekst kujundusele. Uus UI-parandus läbis 14 olemasolevat testi, 9 pakikontrolli, lindi ja ühe värske build’i. Paranduse Maci paigaldus ning uus Production on veel kinnitamata.

## Lähtekood ja tõendi piir

- **Paigaldatud versioon:** 8654bc3100a35c5ddd8a76e5c2cbc8eb0db160ae, puu 134fb9094a16ba43e8591fb062d2d49f7588381d. Maci raport complete, üks kinnitatud SQL-muudatus ja push; eraldi main/Vercel ning Ready 43s / Production pilt. Vastuvõtt: advertising-banner-installed-20261220.json.
- **Uus kandidaat:** work/reklaampilt-ilma-lisatekstita-20261220 peab olema päris 8654bc3 otsene laps. Täpne uus commit ja puu seotakse paigalduspaki manifestis. Vahepealset vastuvõtu commit’i pole.
- **Uus pakett:** selqiro-reklaampilt-ilma-lisatekstita-20261220.zip on kasutajaliidese parandus. Andmebaasi, Storage’i ega sõltuvusi ei paigaldata; senised valmis paketid jäävad muutmata.
- **Tõendi piir:** Kasutaja uued ekraanipildid näitavad arvuti kaudu telefoni eelvaadet. Päris telefoni kasutust ega uue sobituse salvestamist/taastumist need ei tõenda. Uue paranduse tegelik vaade kinnitatakse paigalduse järel.
- **GitHubi luba:** Varasem lähtekoodi, testide ja minimeeritud tööjärje tööharule salvestamise luba säilib. Tööharu loomine ei muuda main’i ega Productioni.

## Tegelik kohalik katse

- Uus UI-kandidaat: 14/14 olemasolevat mustandi/kujunduse testi, 9/9 eraldi offline-pakikontrolli, sihitud ESLint ja üks värske Next.js 16.4.6 build läbisid. Build 22,21 s; kaks route’i olemas, 1332 sisendi täielik inventuur muutumata.
- Sõltumatu staatiline ülevaatus kinnitas lisateksti puudumise bänneris, muutmata kaardieeltöö, alles jääva teksti kujunduse vahetamisel, ühe ekraanilugeja kirjelduse ja pildi veateate. Tõend: proofs/banner-text-20261220/verification.json. Brauseri geomeetriat ega puutetesti ei väideta.
- Varasemate paigalduste ja bännerikandidaadi kontrollid säilivad oma tõendites; vastuvõtuks neid ei korratud.

## Production / kasutajaliides

- 8654bc3 Maci jooks lõppes 21.19.13 Tallinn: complete, 78/78 testi, handoff, üks värske build, ühe validaatori tehinguline muudatus ja eraldi readback, täpne kontrollitud push. Sõltumatu main/Vercel ning Ready 43s / Production pilt kinnitavad sama versiooni.
- Arvutis nähtavad mõlemad kujundused, 5:1 bänner ja telefoni 2:1 eelvaade. Telefoni eelvaate all nähtav lisatekst on kasutaja soovil uue kandidaadiga eemaldatud. Uue sobituse päris telefoni vastuvõtt ja kontolt taastumine on veel kontrollimata.
- 4c5795e Minu teadete telefoniparandus ja 6f6c090 serverimustandi päris telefonis taastumine säilivad varasemates vastuvõtukirjetes.
- Uue lisatekstita bänneri Maci paigaldus, sama commit’i Production ning vaadete tegelik kontroll on ootel. Avalik reklaam ja Energy/makse jäävad suletuks.

## Üks järgmine töö

Paigalda selqiro-reklaampilt-ilma-lisatekstita-20261220.zip uuenda.py --publish abil, kontrolli raportit ja sama commit’i Ready/Productionit. Valmis reklaampilt peab näitama mõlemas vaates pilti ning ainult reklaami/avaldaja/domeeni rida; Pilt ja tekst peab säilitama nähtava pealkirja ja kirjelduse. Salvesta ja ava telefonis. Seejärel jätkub konkreetse reklaamiversiooni ülevaatus ja sihtlingi kontroll. Lõpetatud vanu pakke ei käivitata uuesti.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md, advertising-banner-installed-20261220.json ja proofs/banner-text-20261220/verification.json — paigaldatud bänner, uus UI-parandus ja tõendi piir.
- docs/architecture/advertising-banner-20261220.md ning src/features/advertising-draft/README.md — kujunduste tekstieristus, paigutus ja V3; serverileping ei muutu.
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
- Valmis reklaampilt: arvuti 5:1 ja telefon 2:1, üks pilt kahe paigutusega. Kogu pilt on vaikevalik; Täida raam võib teksti kärpida. Mõlemas vaates puudub eraldi nähtav pealkiri/kirjeldus; lühike kirjeldus on ainult ekraanilugejale. Pilt ja tekst näitab mõlemat. Kujunduse vahetus säilitab teksti. V1/V2 taastub kaardina, V3 leping säilib. Eelvaade linki ei ava; avalik terviklink ja teine telefonipilt on edasiarendus.

## Keskkond

- Töökoopia Git-ajalugu on sünteetiline materialiseering ja seda ei avaldata. Uus kandidaat seotakse päris 8654bc3 vanema ning täieliku puuga. Valmis väljalaskeharud, ZIP-id ja päevikud säilivad.
- Uus kasutajaliidese pakk taaskasutab kontrollitud runtime’i: 13 moodulit muutmata, kahes ainult neli edenemisteksti. DB-/Storage-/sõltuvuste paigaldussammu pole. Toorraporte, kasutaja pilte ega autentimisteavet tööjärjekirjesse ei kopeerita.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
