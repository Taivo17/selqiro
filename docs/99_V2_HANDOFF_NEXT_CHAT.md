<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 21.12.2026 Europe/Tallinn — vabatahtliku telefonipildi paigalduse jätk; tööjärje skeemi parandus

## Praegune checkpoint

Paigaldatud alus ja remote main on 170733a. Kasutaja paigaldaja viis kohaliku lähtekoodi kandidaadile 41705d3 ning 220/220 testi läbisid. Töö peatus handoff-kontrollis, sest seisukirje ei vastanud olemasoleva generaatori skeemile. Build, andmebaasimuudatus ja push ei alanud. Parandatud jätkukandidaat lähtub otse 41705d3-st; algne pakk ja päevik säilivad.

## Lähtekood ja tõendi piir

- **Paigaldatud alus ja remote main:** 170733a13a095105e0bdb7d586971a7bfe875b70 — senine AI-abi versioon.
- **Kasutaja kohalik lähtekood:** 41705d3b40130d4fdb1295cdad939b21acf232c6 — telefonipildi kandidaat on kohalikus repos, selle paigaldus pole lõpule jõudnud.
- **Jätkuharu:** work/reklaami-telefonipildi-jatk-20261221
- **Jätkukandidaadi sidumine:** Ainuke vahetu vanem on 41705d3b40130d4fdb1295cdad939b21acf232c6. Täpne uus commit ja puu seotakse uue paigalduspaki manifestis.
- **SQL-väljalase:** supabase/releases/advertising-mobile-image-v1 — algset SQL-väljalaset ei muudeta; kasutaja paigaldus ei jõudnud andmebaasikirjutuseni.
- **Jätkuadapter ja pakk:** scripts/releases/advertising_mobile_image_continue; selqiro-reklaami-telefonipildi-jatk-20261221.zip.
- **Säiliv algne pakk:** selqiro-reklaami-telefonipilt-20261221.zip ja selle jooksu päevik jäävad muutmata.

## Tegelik kohalik katse

- Algse telefonipildi kandidaadi arenduskeskkonna tõend: docs/continuity/proofs/advertising-mobile-image-20261221/verification.json. Seal on 220 Node-testi, 13 native PostgreSQL testi, 11 offline-paigaldaja testi, 11 Chromiumi kasutajaliidese katset, ESLint ja Next.js 16.4.6 build; need ei tõenda kasutaja paigalduse lõppu.
- Kasutaja Maci katses läbisid 220/220 testi. Järgmine samm render_current_handoff.py --check lõppes koodiga 1: Unexpected state format; do not guess missing fields.
- Peatumise põhjused: environment puudus, lisatud operational_access ei kuulunud skeemi, next_action oli loend, local_test/production olid objektid ning archive meta oli asendatud. Markdown oli kirjutatud generaatorist sõltumatult.
- Jätkukandidaadis on olemasolev seisukirje skeem ja algne arhiivimetadata taastatud ning Markdown genereeritud muutmata skriptiga. Arenduskeskkonnas läbisid 220/220 rakendustesti, 17/17 jätkupaigaldaja regressioonitesti ning Next.js 16.4.6 build. Kõik 999 runtime-sisendit ja genereeritud CSS säilisid muutmata. Täpne kontrollitõend: docs/continuity/proofs/advertising-mobile-image-continuation-20261221/verification.json. Kasutaja Maci paigalduse tulemus kinnitatakse eraldi.

## Production / kasutajaliides

- 170733a AI-abi paigaldus ja kasutaja eesti/soome kontrollid on varasemalt kinnitatud. Remote main on endiselt sellel versioonil.
- 41705d3 kasutaja kohalik paigaldus peatus enne buildi, DB rakendamist ja pushi; telefonipildi Productioni paigaldus ei ole kinnitatud.
- Jätkupaki Maci/DB tulemus, sama uue commit’i Verceli Ready / Production ning telefonis ja arvutis tehtud kasutuskatse vajavad eraldi tõendit.

## Üks järgmine töö

Laadi selqiro-reklaami-telefonipildi-jatk-20261221.zip alla ja paki Downloads-kausta lahti. Säilita algne selqiro-reklaami-telefonipilt-20261221 kaust ning selle päevik. Kasutaja jätkab käsuga `python3 -I -B "$HOME/Downloads/selqiro-reklaami-telefonipildi-jatk-20261221/jatka.py" --publish`. Loe selle jooksu SAADA SEE FAIL real nimetatud täpne raport; seejärel kinnita sama commit’i Ready / Production ja telefonipildi kasutus.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid. Algse ebaõnnestunud paki ega selle päeviku sisu ei kirjutata ümber; jätk kasutab eraldi pakki ja kontrollitud uut kandidaati.

## Loe ainult vajalikku

- docs/continuity/CURRENT_STATE.json — praeguse tööjärje ainus seisukirje.
- scripts/releases/advertising_mobile_image_continue/README.txt — uue jätkupaki käivitamine ja piirid.
- docs/architecture/advertising-mobile-image-20261221.md — telefonipildi ulatus ja kasutaja otsus.
- docs/continuity/proofs/advertising-mobile-image-20261221/verification.json — algse kandidaadi kohalikud kontrollid.
- docs/continuity/proofs/advertising-mobile-image-continuation-20261221/verification.json — jätkukandidaadi kontrollid ja nende piirid.
- src/features/advertising-draft/README.md ja src/features/advertising-review/README.md — salvestus, pildid ja ülevaatus.
- src/server/advertising-review-ai/README.md — piiratud, abistav AI töö.
- supabase/releases/advertising-mobile-image-v1/README.md — säiliv SQL-väljalase.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: vastu võetud esiletõstmine ja privaatne reklaamimustand → paigaldatud käsitsi ülevaatus ja AI-abi → vabatahtliku telefonipildi kandidaat → sihtlingi turvakontroll, ühine tellimus, Energy/makse ja avalik reklaamikoht. Muud otsingu ja teenusekoha tööd jäävad eraldi.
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
- Reklaami sisu ei pea vastama näitamislehe teemale; spordiklubi võib valida Kuulutused/Teenused/Töö. Globaalne pakett kasutab fikseeritud avatud riigiloendit ja iga riigi mahtu. Keelatud on poliitiline/vägivaldne reklaam, pettus, ebaseaduslik pakkumine ning stardis relvad, hasartmängud, täiskasvanusisu ja kõrge riskiga investeerimispakkumised. HTTPS-süntaks pole petukaitse; sihtlingi turvakontroll on ühendamata.
- Kohalik reklaam: kuni 50 km asulast; mustandivalikus 10/25/50 km, eeltäide 25 km, sama riigi serveris kinnitatud city/locality keskpunkt. GPS/IP-d ei tuletata; avalik sobitamine ja kaart on edasiarendus. top_ad vahetuse kavand: õiglane esimene valik, 15 s nähtavalolekut, Peata/Jätka ja suhtluspausid; featured jääb käsitsi keritavaks. AI vajab kvaliteeditõendit ja inimkontrolli; Web Risk ei järgi ise suunamisi ega alusta ajastatud jälgimist. Viga ei ava avaldamist.
- Valmis reklaampilt: arvuti 5:1 ja telefon 2:1, põhipilt ning kandidaadis vabatahtlik telefonipilt. Puuduva telefonipildi korral kasutatakse põhipilti. Kogu pilt on vaikevalik; Täida raam võib teksti kärpida. Mõlemas vaates puudub eraldi nähtav pealkiri/kirjeldus; lühike kirjeldus on ainult ekraanilugejale. Pilt ja tekst näitab teksti ning toetab samu kahte pilti. Kujunduse vahetus säilitab teksti ja pildid. V1/V2 taastub kaardina, V3 leping säilib. Eelvaade linki ei ava; avalik näitamine on eraldi töö.
- Käsitsi ülevaatus kehtib ainult täpsele kontole salvestatud terviklikule mustandile; uus salvestus aegub vana otsuse. Päris aktiivne admin_users õigus kontrollitakse serveris; näidisadmin ei ole andmeallikas. Kadunud kirjutusvastust kinnitatakse lugemisega, mitte automaatse kordusega. Vanast loomefailist/pildist eraldi koopiat ei säilitata. linkCheck=not_configured ja publishable=false jäävad ka sisulisel heakskiidul; uut administraatorit, avalikku reklaami ega Energy kulu ei lisata. 21.12 täpsustus: uus heakskiit saadab/salvestab põhjenduseks NULL; parandamiseks saatmine nõuab trimmitud 10–1000 märki. Varasem kehtiv heakskiidumärkus säilib.

## Keskkond

- Jätkupakk kasutab olemasolevaid sõltuvusi ja muutmata tööjärjegeneraatorit. Uusi API-võtmeid ega Verceli keskkonnamuutujaid ei lisata.
- Teenuste ligipääsuandmed ja paigaldusraportite toorandmed ei kuulu avalikku lähtekoodi. Tööjärjes säilib kontrollitav tehniline kokkuvõte.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
