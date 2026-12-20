<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 20.12.2026 Europe/Tallinn — reklaami privaatne mustand ja eelvaade; Verceli ning Zone’i rollid

## Praegune checkpoint

Minu alasse on valmis reklaami koostamise esimene tervik: reklaamija nimi, tekst, üks pilt/logo, HTTPS-sihtlink, riik ja rubriik ning arvuti/telefoni eelvaade. Mustand salvestub ainult sama brauseri samal veebiaadressil; piirang on kasutajale nähtav. Avalikku reklaami, makset ega Energy kulu see etapp ei ava. 93/93 sihitud testi, lint ja värske build läbisid; päris brauserikatse jäi puuduva Chromiumi tõttu tegemata. Valmis kood valmistatakse kontrollitud Maci paigalduseks; Productioni viimane vastuvõtt on endiselt a88ae1c. Kasutaja valis rakenduse majutuseks Verceli ja toe postkastiks support@selqiro.com Zone’is; domeenikonto ligipääs ja postkasti loomine on pooleli. Varasemad käibemaksuga Energy hinnad ja rahvusvahelise arvelduse otsused säilivad.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** a88ae1cee063ecf74620248824420716c14cb7fa, puu 441b653994dbbd98d5a62f77ef30e92522d80342. Remote main loeti 20.12 uuesti samaks. Vastuvõtt: docs/continuity/featured-visuals-accepted-20261218.json.
- **Käimasolev tööharu:** work/reklaami-mustand-20261220. Uue kandidaadi ainus vahetu vanem on paigaldatud a88ae1c; täpse commit’i ja puu seob väljastatava ZIP-i manifest. Täielik puu sisaldab hinnastuse/dokumentide lähteversiooni dac4347caed29a5dfcf0db791861dff201989a6f ning selle etapi muudatusi. Varasem work/esiletostmine-hinnastuse-alus-20261218 säilib.
- **Töö ulatus:** Uus /v2/my-area/advertising, väikesed reklaami mudeli/hooki/vaate moodulid, Minu ala sissepääs ning eraldi brauseri mustandiandmebaas. Omanik, revisjon, pilt ja lahkumishoiatus on kontrollitud piiratud testides. Serverimustandit, migratsiooni, reklaami aktiveerimist, makset, arvet ega tervitusgranti ei lisata.
- **Tõendi piir:** 93 Node-kontrolli, sihitud ESLint ja värske sünteetilise seadistusega Next build samade muutumatute rakendussisenditega. 9 paigalduspaki sidumise testi. Brauserifixture kompileerus, kuid native IndexedDB/paigutuse/klikkide katseid ei käivitatud. Mac, päris Auth ja uus Production vajavad eraldi kinnitust.
- **GitHubi luba:** Kasutaja kinnitatud töö ja lähtekoodi, testide ning minimeeritud tööjärje tööharule salvestamise varasem luba säilivad. Main/Production muutuvad kasutaja kontrollitud Maci paigaldusega; juhend on HOSTED_PORTAL.md-s.

## Tegelik kohalik katse

- 93/93 kontrolli: reklaamimustandi 30, suletud hinnastuse 20 ning olemasolevate kuulutuse/teenuse/töö mustandite 43 kontrolli. Kahe akna revisjonikonflikt, kustutamismärge, eraldi andmebaas, omanikuvahetus ja hilinenud pilditöötlus on sihitud juhtudena kaetud.
- Muudetud rakendusfailide ESLint ja värske Next.js 16.4.6 build koos tüübikontrolliga läbisid. Uus reklaamimustandi route on väljundis. Testid/build kasutasid sünteetilist Supabase’i seadistust, mitte päris kontot ega andmebaasi. Rakenduse sisendiräsid kontrollide jooksul ei muutunud.
- Õhukese paigaldusadapteri 9/9 kontrolli läbisid. Vana pakendaja ja kaitselogika säilivad; 13 runtime-moodulit muutmata, kahes ainult neli edenemisteksti. Brauserifixture bundle kompileerus; Chromium puudus, seega 0 käivitatud brauserijuhtu ja 0 kuvatõmmist. See ei ole telefoni/arvuti kasutuse vastuvõtt.

## Production / kasutajaliides

- Viimane vastu võetud Production on a88ae1c; hinnastuse etapi alguses värskelt ja sõltumatult loetud remote main vastab samale commit’ile. Maci jooks lõppes 18.12.2026 kell 22.06.17 Eesti aja järgi: stage complete, last_stop null, build passed, push verified.
- Sama a88ae1c Verceli Ready / Production seis on kinnitatud kasutaja eraldi pildilt. Maci raport üksi ei tõenda Vercelit ega brauserit. Varasemad vastuvõtud säilivad oma tõendifailides.
- Arvuti- ja telefonipildid kinnitavad kuulutuste, teenuste ja töö ridade tugevamaid toone, kaartide õrna pinda/piirjoont, kuldset nurgatärni ka tavaloendis ning töökaartide joondust. Paigalseisvad pildid ei tõenda klikke, žeste, fookust ega navigeerimise järjestusi.
- Olemasolev tasuta TEST-haldus säilib varasema 5f94056 vastuvõtu ulatuses. Tasuline esiletõstmine ja reklaam on suletud. Hinnastusaluse ning uue reklaamimustandi Maci paigaldust, sama commit’i Verceli Ready / Production seisundit ega tegelikku kasutust pole veel kinnitatud.

## Üks järgmine töö

Paigalda uus reklaamimustandi pakk kasutaja Macis, kontrolli täpset raportit ja sama commit’i Verceli Productioni ning proovi Minu ala → Reklaam salvestamist/taastamist, pilti ja eelvaadet arvutis ning telefonis. Seejärel ühenda privaatne serverimustand ja kontrollitud reklaamimeedia ühise ostu-/kasutustellimuse ning Energy arvestusega. Enne tasulist avamist kinnita reklaami hind/perioodid, maksukoht, arveaadress, toimiv arvelduskontakt, väljamaksekonto, Stripe’i sobivus ja raamatupidamise ühendus. Zone’i ligipääsu järel seadista domeen ja kontrolli toe/Auth-kirju. 300 tervitus-Energyt jääb ettepanekuks.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käimasoleva paki käsk ning Maci, Verceli ja kasutuse eraldi kinnitused.
- docs/architecture/advertising-draft-20261220.md ja src/features/advertising-draft/README.md — esimese reklaamietapi teekond, kohalik salvestus ja järgmine tellimuse ühendus.
- tests/advertising-draft/README.md — päris brauserikatse eeldused ja käesoleva kontrolli piir.
- docs/architecture/hosting-mail-20261220.md — Vercel, Zone’i domeenikonto ja veel loomata support@selqiro.com.
- docs/architecture/international-billing-20261219.md ja docs/featured-paid-opening.md — kinnitatud hinnad, 4orBuy OÜ, piiratud Energy ja rahvusvahelise arvelduse lahtised osad.
- src/server/featured-pricing/README.md — hinnakataloog ja mitteostetav PREVIEW; tasuline tootmispääs suletud.
- docs/architecture/account-model-lifecycle-20261122.md — üks konto ja üks valitud profiil; vanad testidentiteedid säilivad.
- docs/continuity/featured-visuals-accepted-20261218.json ning docs/featured-management.md — paigaldatud kujundus ja olemasolev tasuta TEST-voog.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: vastu võetud esiletõstmise rida/TEST/kujundus → suletud hinnastusalus → reklaami privaatne koostamine ja eelvaade → ühine tellimus, Energy ning makse/arve → avalik reklaamikoht ja avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne režiim jäävad eraldi töödeks.
- Tavaline osalemine ei sõltu Energy ostust. AI päringuteed jäävad suletuks. Privaatne esiletõstmise õigus ei usalda vanu owner-muudetavaid boost-välju; ainult aktiivse administraatori selge TEST-toiming. Praegune alus ei ava ostu, makset, Energy debiteerimist ega tasulist õigust.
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

## Keskkond

- Kohalik allikas on dac4347 kontrollitud valikfailide koopia; selle sünteetiline Git-ajalugu ei ole avaldamise alus. GitHubi kandidaadi täielik puu säilitab ülejäänud failid. Paigaldus seotakse tegeliku remote commit’i/puuga ja kasutab muutmata vastu võetud käituskaitseid.
- Maci paigaldus, Verceli Ready / Production ja päris UI on eraldi tõendid. DB-d, CLI pin’i, sõltuvusi, rolle ega raha ei muudeta. Toorraporte, kasutaja kuvatõmmiseid, privaatseid teid ja autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
