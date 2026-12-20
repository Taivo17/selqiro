<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 20.12.2026 Europe/Tallinn — reklaamimustand kontole ning kohaliku sihtala valik; kohalikud kontrollid läbitud

## Praegune checkpoint

Uus kandidaat lisab privaatse serverimustandi, ühe kontrollitud pildi, vana brauserimustandi teadliku impordi ning riigi/asula ja 10/25/50 km valiku. Näitamisleht on sisuteemast sõltumatu. Paigaldatud alus on endiselt ca488b7; uus Maci paigaldus, Production ja päris kasutus ootavad kinnitust. Avalik reklaam, Web Risk/AI, ajastatud vahetus ja tasuline müük jäävad järgmisteks etappideks.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** ca488b7b37bb7d4e1ad4b68bd37ddebd3853b0d8, puu 206aa698a8f4f85f54ea7a24268f2fcdf179006b. Vastuvõtt: advertising-draft-installed-20261220.json.
- **Uus tööharu:** work/reklaam-serverisse-20261220; kandidaat on ca488b7 ainus vahetu laps. Dokumendiharu da3ac229 otsused võetakse kaasa. Varasemad harud ja ZIP-id säilivad.
- **Rakenduse ulatus:** Privaatne serverimustand ja meedia, omaniku/revisjoni kontroll, v1 brauserimustandi import ning kohalik asulavalik. Uus privaatne SQL-nimeruum ja teenusefunktsioonid; avalikku kampaaniat ega makset pole.
- **Tõendi piir:** Automaatne kohalik kontroll, kasutaja Maci paigaldus, Verceli Production ja tegelik UI kinnitatakse eraldi. Varasema ca488b7 93 testi ja Productioni vastuvõtt ei tõenda uut etappi.
- **GitHubi luba:** Kasutaja varasem lähtekoodi, testide ja minimeeritud tööjärje tööharule salvestamise luba säilib. Main/Production muutuvad kasutaja Maci paigaldusega.

## Tegelik kohalik katse

- 133/133 rakenduse testi: reklaamiklient 47, reklaamiserver 23, suletud hinnastus 20 ja olemasolevad mustandid 43. Sihitud ESLint ning värske Next.js 16.4.6 build koos tüübikontrolliga läbisid; uue API pilditöötlusfailid ja Sharp on buildi jäljes.
- 29/29 native PostgreSQL 17.6 katset kinnitavad omandi, revisjonid, kohalikud keskpunktid, privaatse meedia, koristuse ning kontrollitud SQL-i paigalduse/tagasipööramise. Neli varasemat Authi/asukoha funktsiooni on täpse vastuvõetud kontrollsummaga. Ainult kohalik sünteetiline andmestik.
- 11/11 offline paigaldusadapteri kontrolli läbisid. Pakis on 13 valitud rakendustestifaili, senise DB-protokolli 18 käitusallikat: 15 muutmata ja kolmes üksnes 7 nähtavat edenemisteksti. Täpne uus Git commit/puu ning pakibaidid seotakse eraldi manifestiga.
- Lõpliku SQL-kommentaari järel kontrolliti SQL-i ja adapterit uuesti; rakenduse/buildi sisend jäi samaks. Lõpptõendis puudub sisendinihe. Minimeeritud tõend: docs/continuity/proofs/advertising-server-20261220/verification.json.
- Chromium puudub: uusi tegelikke brauserijuhtumeid ega kuvatõmmiseid ei ole. Kohalik fixture ei kinnita päris Authi/Storage’i, Maci paigaldust ega telefoni/arvuti Productioni vaadet.

## Production / kasutajaliides

- Viimane vastu võetud paigaldus on ca488b7. Maci jooks lõppes 20.12.2026 kell 14.39.31 Eesti aja järgi: complete, 93/93 testi, handoff ja värske build passed, push verified, last_stop null. Üks fetch, fast-forward, build ja push; sõltuvusi ei paigaldatud.
- Sama ca488b7 on kasutaja eraldi pildil Ready / Production; sõltumatu remote main lugemine kinnitab sama commit’i. Raport ise märgib Verceli ja brauseri kontrollimata. Minimeeritud vastuvõtt hoiab need tõendid eraldi.
- Varasem a88ae1c arvuti- ja telefonivaadete kujunduse vastuvõtt ning 5f94056 tasuta TEST-haldus säilivad oma ulatuses. Uue reklaamivormi tegelikku kasutust pole kasutaja veel kinnitanud.
- Reklaami koostamise route ja suletud esiletõstmise hinnastusalus on paigaldatud. Avalikku reklaami, tasulist esiletõstmist, reklaamihinnakirja, ostutellimust ega Energy juurdeostu/kulu ei ole avatud.

## Üks järgmine töö

Paigalda uus selqiro-reklaam-serverisse-20261220.zip HOSTED_PORTAL.md käsuga ja kontrolli Maci raportit, sama commit’i Ready / Production ning teksti/pildi jätkamist teises seadmes. Järgmine arendus on versioonitud ülevaatus ja lingikontroll; hind/saadavus/tellimus, Energy ning makse/arve järgnevad enne avalikku reklaami.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — uue paigalduspaketi käsk ja päris kasutuskatsed; ca488b7 varasem vastuvõtt säilib.
- docs/architecture/advertising-draft-20261220.md, src/server/advertising-drafts/README.md ja src/features/advertising-draft/README.md — serverimustand, pilt, import ning sihtala.
- supabase/releases/advertising-drafts-v1/ ja scripts/releases/advertising_server/ — uus privaatne SQL ning senisel DB-protokollil põhinev paigaldus.
- docs/architecture/advertising-local-targeting-20261220.md, advertising-rotation-20261220.md ja advertising-ai-review-20261220.md — mustandivalik on rakendatud kandidaadis; avalik sobitamine/vahetus/kontroll on edasiarendus.
- docs/architecture/advertising-launch-prices-20261220.md, advertising-global-scope-20261220.md ja advertising-safety-policy-20261220.md — hinnad, ulatus ja keelud.
- docs/architecture/international-billing-20261219.md, docs/featured-paid-opening.md ja src/server/featured-pricing/README.md — Energy, 4orBuy OÜ, arveldus ning suletud hinnastus.
- docs/architecture/hosting-mail-20261220.md — Vercel ja Zone’i lahendamisel konto/postkast; DNS-i ei muudeta.
- docs/continuity/advertising-draft-installed-20261220.json ja featured-visuals-accepted-20261218.json — varasemad paigaldus- ja kujundustõendid.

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

- Töökoopia Git-ajalugu on sünteetiline materialiseering ja seda ei avaldata. Uus commit luuakse päris remote ca488b7 vanema ning da3ac229 täieliku puu põhjal. Main, vanad tööharud, ZIP-id ja päevikud säilivad.
- Uus privaatne DB-osa paigaldatakse kasutaja seotud Supabase’i projekti senise kontrollitud ühe kirjutuse/eraldi lugemise protokolliga. CLI pin ja sõltuvused säilivad. Toorraporte, kasutaja pilte, privaatseid teid ega autentimisteavet avalikesse dokumentidesse ei kopeerita.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
