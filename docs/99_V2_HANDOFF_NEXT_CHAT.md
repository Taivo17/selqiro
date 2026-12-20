<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 20.12.2026 Europe/Tallinn — serverimustandi paigaldus, Production ja piiratud töölauakasutus vastu võetud

## Praegune checkpoint

6f6c090 on paigaldatud ja Ready / Productionis. Maci raport kinnitab 133 testi, värsket build’i, üht DB-paigaldust koos eraldi lugemisega ning täpse commit’i push’i. Kasutaja piltidel on kontole salvestamise kinnitus, kohalik sihtala ja arvuti/telefoni eelvaade. Mustandi taasavamine ning jätkamine päris telefonis on veel kinnitamata. Järgneb sisuversiooniga seotud ülevaatus ja lingikontroll.

## Lähtekood ja tõendi piir

- **Paigaldatud versioon:** 6f6c090b248cb5a0ddbee6ed61b1324a24f2a75b, puu 6dee831b98f83718cf40a4aa29665461b7614930; ainus vanem ca488b7. Vastuvõtt: advertising-server-installed-20261220.json.
- **Vastuvõtuharu:** work/reklaam-serverisse-vastuvott-20261220 lisab ainult minimeeritud tõendi ja tööjärje. Väljalaske work/reklaam-serverisse-20261220 ning selle valmis ZIP jäävad muutmata.
- **Rakenduse ulatus:** Privaatne serverimustand ja meedia, omaniku/revisjoni kontroll, v1 brauserimustandi import ning kohalik asulavalik on paigaldatud. Avalikku kampaaniat ega makset pole.
- **Tõendi piir:** Maci raport, sõltumatu remote main/Verceli staatus ja kasutaja pildid on eraldi tõendid. Arvuti vormi Telefon-eelvaade ei tõenda päris telefoni ega teise seadme jätkamist.
- **GitHubi luba:** Kasutaja varasem lähtekoodi, testide ja minimeeritud tööjärje tööharule salvestamise luba säilib. Vastuvõtu dokumentatsioon ei muuda main’i ega Productioni koodi.

## Tegelik kohalik katse

- 133/133 rakenduse testi: reklaamiklient 47, reklaamiserver 23, suletud hinnastus 20 ja olemasolevad mustandid 43. Sihitud ESLint ning värske Next.js 16.4.6 build koos tüübikontrolliga läbisid; uue API pilditöötlusfailid ja Sharp on buildi jäljes.
- 29/29 native PostgreSQL 17.6 katset kinnitavad omandi, revisjonid, kohalikud keskpunktid, privaatse meedia, koristuse ning kontrollitud SQL-i paigalduse/tagasipööramise. Neli varasemat Authi/asukoha funktsiooni on täpse vastuvõetud kontrollsummaga. Ainult kohalik sünteetiline andmestik.
- 11/11 offline paigaldusadapteri kontrolli läbisid. Pakis on 13 valitud rakendustestifaili, senise DB-protokolli 18 käitusallikat: 15 muutmata ja kolmes üksnes 7 nähtavat edenemisteksti. Täpne uus Git commit/puu ning pakibaidid seotakse eraldi manifestiga.
- Lõpliku SQL-kommentaari järel kontrolliti SQL-i ja adapterit uuesti; rakenduse/buildi sisend jäi samaks. Lõpptõendis puudub sisendinihe. Minimeeritud tõend: docs/continuity/proofs/advertising-server-20261220/verification.json.
- Kohalikus keskkonnas puudus Chromium: uut automaatset päris brauserikatset ei tehtud. Kasutaja hilisemad Productioni pildid kinnitavad ainult nähtavaid vormi- ja eelvaateolekuid; uuesti avamist ega teise seadme jätkamist neist ei järeldata.

## Production / kasutajaliides

- 6f6c090 Maci jooks lõppes 20.12.2026 kell 18.13.23 Eesti aja järgi: complete, 133/133 testi, handoff ja värske build passed, push verified, last_stop null. Testid/build ja manifest on sama sisendiga seotud.
- Andmebaas: üks read-only eelkontroll, üks apply ja eraldi read-only järelkontroll kinnitasid täpse uue kataloogi. database_apply_count=1; sõltuvusi ei paigaldatud. Paigaldaja ei kirjutanud ega kustutanud Storage’i objekte; SQL paigaldas kaitsepoliitika.
- Sõltumatu GitHubi main lugemine kinnitab 6f6c090 ja Verceli commit-staatus on success. Kasutaja eraldi pildil on 6f6c090 Ready 54s / Production. Raportis endas on Vercel READY_NOT_CHECKED ja browser NOT_CHECKED.
- Kuus kasutaja pilti kinnitavad töölauavormi, kohaliku sihtala ja 25 km valiku, pildiga eelvaate ning kontole salvestamise kinnituse kell 18.36. Hilisemates piltides uueneb sihtdomeen ning Telefon-eelvaade avaneb. Hilisema lingimuudatuse salvestamist, mustandi taasavamist ega päris telefoni kasutust need ei tõenda.
- Vastuvõtt: advertising-server-installed-20261220.json. Varasem ca488b7 paigaldus ning a88ae1c kujundus säilivad oma tõenditega. Avalik reklaam, Web Risk/AI, ajastatud vahetus, ostutellimus ja Energy juurdeost/kulu jäävad suletuks.

## Üks järgmine töö

Järgmine arendus on reklaami konkreetse sisuversiooniga seotud ülevaatus ja sihtlingi kontroll. Kasutuskontrollina ava salvestatud mustand uuesti ning sama konto ja profiiliga päris telefonis; need tulemused jäävad eraldi kinnitatavaks. Lõpetatud serverimustandi pakki ei käivitata uuesti. Hind/saadavus/tellimus, Energy ning makse/arve tuleb ühendada enne avalikku tasulist reklaami.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md ja advertising-server-installed-20261220.json — lõpetatud paigaldus, piltidega kinnitatud ulatus ning allesjäänud kasutuskontroll.
- docs/architecture/advertising-draft-20261220.md, src/server/advertising-drafts/README.md ja src/features/advertising-draft/README.md — serverimustand, pilt, import ning sihtala.
- supabase/releases/advertising-drafts-v1/ ja scripts/releases/advertising_server/ — uus privaatne SQL ning senisel DB-protokollil põhinev paigaldus.
- docs/architecture/advertising-local-targeting-20261220.md, advertising-rotation-20261220.md ja advertising-ai-review-20261220.md — mustandivalik on paigaldatud; avalik sobitamine/vahetus/kontroll on edasiarendus.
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

- Töökoopia Git-ajalugu on sünteetiline materialiseering ja seda ei avaldata. Dokumentide vastuvõtt luuakse päris remote 6f6c090 vanema ning selle täieliku puu põhjal. Main, valmis väljalaskeharud, ZIP-id ja päevikud säilivad.
- Uus privaatne DB-osa on kasutaja seotud projekti paigaldatud ja eraldi lugemisega kinnitatud. Vastuvõtul SQL-i, teste ega build’i ei korrata. Toorraporte, kasutaja pilte, privaatseid teid ega autentimisteavet avalikesse dokumentidesse ei kopeerita.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
