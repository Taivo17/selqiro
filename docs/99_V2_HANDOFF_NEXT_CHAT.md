<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 20.12.2026 Europe/Tallinn — reklaami hinnad ja 30 päeva piir kinnitatud; rahvusvaheline reklaam ning turvalisuse kavand

## Praegune checkpoint

Reklaami privaatne mustand ca488b7 on paigaldatud ja Ready / Production kinnitatud; päris vormikatse ootab kasutajat. Kasutaja kinnitas ühe riigi reklaami 1/7/30 päeva hinnad 200/800/2000 Energyt ning kuni ühekuulise ostu (täpne pakett 30 päeva). Esiletõstmise 100/300/700 Energyt säilib. Riigihinnad on mõlema toote nõue. Kõigi avatud riikide reklaam oma hinnaga on uus kavand, hinnanumber lahtine. Reklaamida võib seaduslikku toodet, teenust, tööd või üritust; poliitiline ja vägivaldne reklaam on välistatud. Lingikontroll, ülevaatus ja peatamine on rakendamata avamiseelsed nõuded. Tasuline müük on suletud; Zone’i konto/postkast on pooleli.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** ca488b7b37bb7d4e1ad4b68bd37ddebd3853b0d8, puu 206aa698a8f4f85f54ea7a24268f2fcdf179006b. Ainus vanem a88ae1c. Remote main loeti sõltumatult samaks. Vastuvõtt: docs/continuity/advertising-draft-installed-20261220.json.
- **Käimasolev tööharu:** work/reklaam-stardihinnad-20261220; jätk eelmisele dokumentatsioonikinnitusele 2ef4d08. Paigaldatud ZIP-i work/reklaami-mustand-20261220 ja varasem hinnastuse haru säilivad. Main’i selle äriotsuse ja kavanditega ei muudeta.
- **Töö ulatus:** Ainult dokumentatsioon: kinnitatud reklaamihinnad ja kestus; rahvusvahelise reklaami ning sisureeglite/sihtlingi kontrollide kavandid. Rakenduse koodi, kataloogi, tellimusi, makseid ega saldot ei muudeta. Paigaldatud reklaamimustand on sama brauseri/sama veebiaadressi kohalik mustand.
- **Tõendi piir:** Maci raporti pakimanifest, sisendid, 93 testi, üleandmine, värske build ja täpne push on kontrollitud. Verceli Ready / Production on eraldi kasutajapildil. Brauseris salvestamise/taastamise ja päris Auth-voo kasutust see ei tõenda; varasem Chromiumi katse jäi tegemata.
- **GitHubi luba:** Kasutaja kinnitatud töö ja lähtekoodi, testide ning minimeeritud tööjärje tööharule salvestamise varasem luba säilivad. Main/Production muutuvad kasutaja kontrollitud Maci paigaldusega; juhend on HOSTED_PORTAL.md-s.

## Tegelik kohalik katse

- 93/93 kontrolli: reklaamimustandi 30, suletud hinnastuse 20 ning olemasolevate kuulutuse/teenuse/töö mustandite 43 kontrolli. Kahe akna revisjonikonflikt, kustutamismärge, eraldi andmebaas, omanikuvahetus ja hilinenud pilditöötlus on sihitud juhtudena kaetud.
- Muudetud rakendusfailide ESLint ja värske Next.js 16.4.6 build koos tüübikontrolliga läbisid. Uus reklaamimustandi route on väljundis. Testid/build kasutasid sünteetilist Supabase’i seadistust, mitte päris kontot ega andmebaasi. Rakenduse sisendiräsid kontrollide jooksul ei muutunud.
- Õhukese paigaldusadapteri 9/9 kontrolli läbisid. Vana pakendaja ja kaitselogika säilivad; 13 runtime-moodulit muutmata, kahes ainult neli edenemisteksti. Brauserifixture bundle kompileerus; Chromium puudus, seega 0 käivitatud brauserijuhtu ja 0 kuvatõmmist. See ei ole telefoni/arvuti kasutuse vastuvõtt.

## Production / kasutajaliides

- Viimane vastu võetud paigaldus on ca488b7. Maci jooks lõppes 20.12.2026 kell 14.39.31 Eesti aja järgi: complete, 93/93 testi, handoff ja värske build passed, push verified, last_stop null. Üks fetch, fast-forward, build ja push; sõltuvusi ei paigaldatud.
- Sama ca488b7 on kasutaja eraldi pildil Ready / Production; sõltumatu remote main lugemine kinnitab sama commit’i. Raport ise märgib Verceli ja brauseri kontrollimata. Minimeeritud vastuvõtt hoiab need tõendid eraldi.
- Varasem a88ae1c arvuti- ja telefonivaadete kujunduse vastuvõtt ning 5f94056 tasuta TEST-haldus säilivad oma ulatuses. Uue reklaamivormi tegelikku kasutust pole kasutaja veel kinnitanud.
- Reklaami koostamise route ja suletud esiletõstmise hinnastusalus on paigaldatud. Avalikku reklaami, tasulist esiletõstmist, reklaamihinnakirja, ostutellimust ega Energy juurdeostu/kulu ei ole avatud.

## Üks järgmine töö

Päris kasutuses proovi Minu ala → Reklaam salvestamist, taasavamist ja eelvaadet. Järgmine arendus on privaatne serverimustand ja kontrollitud reklaamimeedia koos kindla sisu/linkide versiooni ning ülevaatuse olekutega. Seejärel ühenda riigipõhine hinnapakkumine, tellimus, õige rahakott ja makse/arve. Kinnitatud kohalik hind ei vaja uut otsust. Rahvusvahelise paketi hind/riigiloend ja jagatud paigutuse/pikendamise täpsed reeglid on veel kavand. Enne avalikku reklaami on vaja lingi- ja sisukontrolli, teatamist/peatamist ning valmis arveldust. Paigalduspakki pole vaja uuesti käivitada.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md ja docs/continuity/advertising-draft-installed-20261220.json — paigaldus vastu võetud; päris vormikatse veel eraldi.
- docs/architecture/advertising-launch-prices-20261220.md — kinnitatud 200/800/2000 Energyt, maksimaalselt 30 päeva ja riigihinnad.
- docs/architecture/advertising-global-scope-20261220.md ja advertising-safety-policy-20261220.md — rahvusvahelise reklaami, sisureeglite ja turvakontrollide kavandid.
- docs/architecture/advertising-draft-20261220.md ja src/features/advertising-draft/README.md — esimese reklaamietapi teekond, kohalik salvestus ja järgmine tellimuse ühendus.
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
- Järjekord: vastu võetud esiletõstmise rida/TEST/kujundus → suletud hinnastusalus → reklaami privaatne koostamine ja eelvaade → ühine tellimus, Energy ning makse/arve → avalik reklaamikoht ja avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne otsingurežiim jäävad eraldi töödeks.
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
- Riigipõhine hinnastamine on nii esiletõstmise kui reklaami nõue. Hinna määrab näitamise sihtriik, arveldusriik ja valuuta on eraldi. Riigihind mõjutab uusi tellimusi, mitte varasemaid tingimusi või saldot. Reklaami 1/7/30 päeva 200/800/2000 Energyt ja 30 päeva ülempiir on kinnitatud; kuni kolm jagatud kampaaniat ja ettebroneerimise/pikenemise kord on soovitused.
- Kõigi avatud riikide reklaam on eraldi kavand ühe rubriigi, fikseeritud riigiloendi/oma hinna ning iga riigi saadavuse kontrolliga; hind lahtine. See ei laienda tavalist otsingut ega esiletõstmist. Poliitiline/vägivaldne reklaam on välistatud; muu seaduslik toode, teenus, töö või üritus peab järgima sisureegleid. Praegune HTTPS-süntaksikontroll ei ole petukaitse. Automaatne ohukontroll, ülevaatus ja peatamine tuleb rakendada enne avalikku reklaami; täielikku turvalisust ei lubata.

## Keskkond

- Kohalik allikas on ca488b7 puuga võrreldud materialiseering; selle sünteetiline Git-ajalugu pole avaldamise alus. Dokumentide uus tööharu kasutab tegelikku remote ca488b7 commit’i ja täielikku puud. Väljastatud ZIP ning selle seotud haru säilivad muutmata.
- Maci paigaldus, Verceli Ready / Production ja päris UI on eraldi tõendid. DB-d, CLI pin’i, sõltuvusi, rolle ega raha ei muudeta. Toorraporte, kasutaja kuvatõmmiseid, privaatseid teid ja autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
