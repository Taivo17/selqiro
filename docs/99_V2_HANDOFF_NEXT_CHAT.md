<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 22.12.2026 Europe/Tallinn — reklaami aegunud ülevaatuse parandus

## Praegune checkpoint

Valmis on parandus reklaami muutmise või kustutamise järel aegunud ülevaatusele: kogu vana detail eemaldatakse, hilinenud vastus ei taasta pilti ja tahtlik andmebaasikonflikt kasutab PT409. Kohalikud katsed läbisid; uue kandidaadi pärispaigaldus ja koormuse järelkontroll on veel kinnitamata.

## Lähtekood ja tõendi piir

- **Lähtecommit:** fb7d78a9ca809661063f0ed7e4cf33693ad234c9 — sihtlingi kontrolli versioon, mille Ready / Production on kasutaja ekraanipildil.
- **Tööharu:** work/reklaami-ulevaatuse-aegumine-20261222
- **Kandidaadi sidumine:** Üks vahetu vanem: lähtecommit. Täpne uus commit ja puu seotakse paigalduspaki manifestis.
- **SQL-väljalase:** supabase/releases/advertising-review-hardening-v1 — 14 funktsiooni 22 tahtlikku konflikti: 40001 → PT409; muud kontrollid ja andmed säilivad.
- **Paigalduspaki lähtekood:** scripts/releases/advertising_review_hardening; selqiro-reklaami-ulevaatuse-parandus-20261222.zip.

## Tegelik kohalik katse

- Rakendustestid 310/310; eraldi PostgreSQL 17.6 katsed 20/20; paigaldaja katsed 15/15; Chromiumi käitumiskatsed 11/11. Lõplik ESLint ja värske tootmisbuild läbisid. Build’i 1187 sisendfaili ja brauseri lähtekood ei muutunud kontrolli ajal.
- Brauseris kasutati päris ülevaatuskomponente ning sünteetilisi API/auth/pildivastuseid. 1280 ja 390 pikslil kontrolliti aegunud ning värsket vaadet, kokku neli ekraanipilti. Ingliskeelne katsekontekst; ei olnud väliseid päringuid ega lehevigu. See ei ole päris telefoni ega teenuse katse.
- Tõendid: docs/continuity/proofs/advertising-review-hardening-20261222/verification.json. PostgreSQL koondtõend pärineb lõpetatud tööriistakatsete tulemustest, mitte säilitatud toorväljundist. Täpse kandidaadi seob paki manifest.

## Production / kasutajaliides

- Kasutaja logis kordub get_advertising_review_photo_v1 AD_REVIEW_CONFLICT / 40001. Supabase dokumenteerib selle veakoodi automaatse kordamise probleemi; kogu varasema CPU-juhtumi põhjust ega projekti PostgREST versiooni pole sõltumatult kinnitatud.
- Uus parandus pole selle seisukirje järgi päriskeskkonda paigaldatud. Varasem Verceli fb7d78a Ready / Production on nähtud; Google võtme lisamine ja uus juurutus ei tõenda veel päris Web Risk päringu toimimist.

## Üks järgmine töö

Paigalda uus täpse commit’i ja andmebaasilepinguga pakk ning kinnita sama commit’i Ready / Production. Värskenda avatud portaali lehed, kontrolli muudetud/kustutatud reklaami vana ülevaatust ja teadlikult uuesti saadetud versiooni. Võrdle seejärel värsket CPU/logi ajavahemikku. Päris Web Risk kontroll avaliku mittetundliku näidislingiga on endiselt eraldi kinnitatav samm.

**Peatumisel:** Säilita varasemad paketid ja päevikud. Ebaselget andmebaasikirjutust ega push’i ei korrata automaatselt; tulemus kinnitatakse eraldi lugemisega. Paigaldaja ei lõpeta ühendusi ega taaskäivita projekti; allesjäänud korduv päring vajab eraldi tuvastamist. Võtmeid ega toorpaigaldusraporteid ei lisata lähtekoodi.

## Loe ainult vajalikku

- docs/continuity/CURRENT_STATE.json — tööjärje ainus seisukirje.
- docs/architecture/advertising-review-hardening-20261222.md — aegumise käitumine ja diagnoosi tõendipiir.
- scripts/releases/advertising_review_hardening/README.txt — uue paki paigaldamine ja kasutuskatse.
- src/features/advertising-review/README.md — terviklik ülevaatus, pildid ja ebaselge otsuse lugemine.
- supabase/releases/advertising-review-hardening-v1/README.md — PT409 kataloog ja ühe kirjutuse piir.
- docs/architecture/advertising-link-safety-20261221.md — eraldi Web Risk seadistus ja piirid.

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
- Web Risk Lookup saadab Google’ile ainult avaliku salvestatud sihtlingi. Töö reserveeritakse enne päringut; aegumine, korduskatsed, kvoot ja õigused jõustatakse serveris. Teadaoleva ohu puudumine ei tõenda lehe ohutust. Ühtegi sihtlehte ei avata meie rakendusserveris ning reklaami avaldamist ei lubata selle tulemuse põhjal.

## Keskkond

- Rakenduse sõltuvused säilivad. Kohalik build kasutas ainult sünteetilist avalikku Supabase seadistust. Päris Google võtmeid ega teenuseid kohalikes katsetes ei kasutatud.
- Web Risk serveriseaded GOOGLE_WEB_RISK_API_KEY ja SELQIRO_AD_LINK_CHECK_ENABLED=1 jäävad eraldi; NEXT_PUBLIC võtit ei lisata. Paigaldaja neid ei loe ega kirjuta. Ligipääsuandmed ja toorpaigaldusraportid ei kuulu lähtekoodi.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
