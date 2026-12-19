<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 19.12.2026 Europe/Tallinn — 4orBuy OÜ müüjaandmed ja käibemaksuga Energy hinnad

## Praegune checkpoint

Esiletõstmise kujundus a88ae1c on paigaldatud ja eraldi vastu võetud. Hinnastuse lähtekood 27818a9 sisaldab suletud kataloogi ja mitteostetavat PREVIEW-d; 20/20 testi ning värske build on kinnitatud. Stardihinnad: 1/7/30 päeva = 100/300/700 Energyt, baasost 100 Energy / 1 € ja EUR miinimum 1 €. Müüja on 4orBuy OÜ, registrikood 11926396, KMKR EE102375840 alates 27.05.2021; kasutaja andmed ühtivad e-Äriregistri ettevõttekaardiga. Kinnitatud eurohinnad sisaldavad käibemaksu; 1 € on 100 Energy lõpphind. EUR Stripe Checkout ja üks konto → üks eraisiku VÕI ettevõtte avalik profiil on kinnitatud. Kasutaja valis ostetava Energy kasutuseks ainult Selqiro enda esiletõstmise ja reklaami. Eelistatud maksukäsitlus on ostmisel, kui väljastamisel on teada maksukoht ja käibemaks; lõplik liigitus vajab kontrolli. Teenusetulu arvestus jääb kasutuse/perioodiga seotuks. Tasuline teenus on suletud.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** a88ae1cee063ecf74620248824420716c14cb7fa, puu 441b653994dbbd98d5a62f77ef30e92522d80342. Minimeeritud vastuvõtt: docs/continuity/featured-visuals-accepted-20261218.json.
- **Käimasolev tööharu:** work/esiletostmine-hinnastuse-alus-20261218. Kontrollitud lähtekood: 27818a99b45f50936874b047eb1673d5d9a61002, puu e1cb9321b55d61b9098264aad923c365dfeeaeb3; vanem on paigaldatud a88ae1c. Hilisemad hinna-, profiili- ja arveldusotsuste uuendused puudutavad ainult dokumentatsiooni.
- **Töö ulatus:** SOURCE-ONLY hinnastusalus src/server/featured-pricing; praegune dokumentide muudatus lisab müüja 4orBuy OÜ põhiandmed ja e-Äriregistri allika ning eemaldab aegunud märke, et ärinimi või KMKR-number on saamata. Käibemaksuga lõpphinnad ja piiratud Energy ostmisel maksustamise eeldused säilivad. Maksevoogu, kontoavamist, kasutajaliidest, DB-d, tervitusgranti ega tasulist õigust ei paigaldata. Uut Maci paigalduskäsku pole.
- **Tõendi piir:** 20/20 sihitud testi, lint ja värske build on kinnitatud lähtekoodile 27818a9 sama muutumatu sisendiga. Dokumentatsiooni uuendus ei ole uus build ega Productioni paigaldus; kujunduse vastuvõtt ei tõenda maksevoogu. Uue dokumendikontrolli ulatus on JSON, genereeritud üleandmine ja viidete/otsuste kooskõla.
- **GitHubi luba:** Kasutaja kinnitatud töö ja varasem lähtekoodi, testide ning minimeeritud tööjärje tööharule salvestamise luba säilivad. PR-i see töö ei loo. Main/Production muutuvad kasutaja kontrollitud Maci paigaldusega.

## Tegelik kohalik katse

- Paigaldatud a88ae1c Maci raport kinnitab 30/30 testi, üleandmiskontrolli, sama sisendiga värsket build’i ja kontrollitud push’i. See on kujundusversiooni tõend.
- Hinnastusaluse 27818a9 kõik 20 sihitud testi läbisid; kontrollitud on determinism, kataloogiversioon, lubatud turg, serveri valitud hinnareeglid, täisarvude ja kehtivusaja piirid, PREVIEW mitteostetavus ning suletud tootmispääs. Testifiktuurid ei määra äritingimusi.
- Lähtekood 27818a9 läbis üleandmiskontrolli, keelele vastava lint-kontrolli ja värske build’i. Täpsed tulemused ja samad sisendiräsid on välises kontrollkoondis. 19.12 hinna-, profiili- ja arveldustäpsustused on ainult dokumentatsioon; nende jaoks uut rakenduse build’i ei väideta.

## Production / kasutajaliides

- Viimane vastu võetud Production on a88ae1c; hinnastuse etapi alguses värskelt ja sõltumatult loetud remote main vastab samale commit’ile. Maci jooks lõppes 18.12.2026 kell 22.06.17 Eesti aja järgi: stage complete, last_stop null, build passed, push verified.
- Sama a88ae1c Verceli Ready / Production seis on kinnitatud kasutaja eraldi pildilt. Maci raport üksi ei tõenda Vercelit ega brauserit. Varasemad vastuvõtud säilivad oma tõendifailides.
- Arvuti- ja telefonipildid kinnitavad kuulutuste, teenuste ja töö ridade tugevamaid toone, kaartide õrna pinda/piirjoont, kuldset nurgatärni ka tavaloendis ning töökaartide joondust. Paigalseisvad pildid ei tõenda klikke, žeste, fookust ega navigeerimise järjestusi.
- Olemasolev tasuta TEST-haldus säilib varasema 5f94056 vastuvõtu ulatuses; selle lõpetamistehingut ega telefoni haldusvoogu visuaalne vastuvõtt ei tõenda. Tasuline esiletõstmine on suletud. Hinnastusaluse uut Maci/Productioni paigaldust ei ole kinnitatud.

## Üks järgmine töö

Jätka piiratud Energy ostutellimuse ja esiletõstmise kasutustellimuse ühenduse ettevalmistust. Maksukäsitlus määratakse eelistatult ostmisel; kinnita selleks tegelik teenusesisu, maksukoht ja käibemaks ostu ajal. Sama väärtuse kulutamine ei tohi tekitada teist käibemaksu; ostukogum, kasutus ja teenitud müügitulu peavad jääma seostatavaks. Enne päris makseid täpsusta müüja 4orBuy OÜ arvel kasutatav aadress, arvelduskontakt ja väljamaksekonto; lahenda kohaldatava maksu eristamine kinnitatud käibemaksuga lõpphinnast, Stripe'i sobivus ja konto seadistus, lubatud müügiriigid ning raamatupidamise/deklaratsioonide ühendus. 300 tervitus-Energyt on ettepanek, mitte grant. PREVIEW ei ole ostetav tellimus.

**Peatumisel:** Säilita kasutaja failid, valmis paketid ja päevikud. Ebaselget kirjutust, build’i ega push’i ei korrata automaatselt; seisu kinnitamiseks kasutatakse eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Kandidaadi kontrollid, Maci paigaldus ja tegelik Productioni kasutus on eraldi tõendid.

## Loe ainult vajalikku

- docs/continuity/featured-visuals-accepted-20261218.json — a88ae1c Maci/main/Verceli ning arvuti- ja telefonivaate minimeeritud vastuvõtt.
- docs/continuity/HOSTED_PORTAL.md — paigaldatud kujundus ning ainult lähtekoodis tehtava hinnastusaluse eraldi seis.
- docs/architecture/account-model-lifecycle-20261122.md — üks konto ja üks valitud profiil, vanade testidentiteetide säilimine ning kontoavamise rakendamise piir.
- docs/architecture/international-billing-20261219.md — piiratud Energy-pakett, ostmisel maksustamise tingimused, kasutuse/tulu arvestus ning rahvusvaheline automaatika.
- docs/featured-paid-opening.md — 19.12 kinnitatud stardihinnad, veel lahtised äritingimused ning järgnev tellimuse/makse ühendus.
- src/server/featured-pricing/README.md — hinnakataloogi ja mitteostetava PREVIEW leping; tootmishinnad suletud.
- tests/featured-pricing/ — sihitud kontrollid; näitarvud on ainult testifiktuurid.
- docs/featured-management.md — olemasolev tasuta TEST-voog; 1/3/7 päeva ei ole kommertstingimuste heakskiit.
- docs/featured-visuals.md ja docs/featured-discovery.md — säiliv kujundus, kerimine, sobivus, järjestus ja tagasitulek.

## Säilivad piirid

- Üldaadress ja logo avavad kohe Kuulutuste tulemused ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht ei naase.
- Kompaktne otsing säilitab märksõna, nähtava riigi/piirkonna kokkuvõtte ja aktiivsed valikud. Täpsemad filtrid on paneelis. Otsingulehe päisest on lisamistegevused eemaldatud; Minu ala ja telefoni alumine Lisa otsetee säilivad.
- Valitud riik on range piir ja kinnitatud keskpunkt peab kuuluma samasse riiki. Sobivus/nähtavus rakenduvad enne kaugusjärjestust ja lehekülge. Tühi tulemus ega vigane koht ei laienda otsingut vaikimisi. Otsingukoht ei muuda profiili.
- Eraisiku avalik koht/kaugus lähtub asula või piirkonna punktist; ettevõtte täpne koht vajab teadlikku valikut. Vanade kirjete kohti ei geokodeerita ega täideta automaatselt. Kinnitatud punktita pakkumised jäävad riigivaates leitavaks ilma väljamõeldud kauguseta.
- Profiilikoha eeltäide on ainult puutumata uue mustandi ühekordne koopia. Käsitsi valik, taastatud mustand ja pooleliolev avaldamine on ülimuslikud. Ligikaudne sirgjooneline kaugus ei ole teekaugus ega teenindusala lubadus; hobuste senine turupiirang säilib.
- Uudised koondab aktiivse profiili enda ja tema jälgitavate profiilide avaliku sisu. Mustandid, teised sama konto profiilid ja kordused ei lisandu vaikimisi. Algne avaldamine, muutmine/pikendamine ja teade pole sama sündmus. Serveri piiratud indekseeritud leheküljed ning 168 tunni perioodid säilivad.
- Kasutaja kinnitatud esiletõstmise paik on Kuulutuste, Teenuste ja Töö kompaktse otsingu järel enne tavalisi tulemusi. Eraldi rida järgib sama riigi, päringu ja kategooria filtreid. Sama pakkumine jääb tavaloendis ühe korra loomulikku järjekorda ning kannab eristuvat märgist.
- Esiletõstetud reas kuni 15 kaarti; telefonis üks ja järgmise serv, arvutis kolm või neli ja järgmise serv. Loomulik külgkerimine, vabatahtlikud nooled ja klaviatuur. Vaata kõiki säilitab filtrid ja külastuse järjestuse. Automaatset liikumist ega püstkerimise ülevõtmist pole.
- Järjekord: esiletõstetud rida, Minu ala tasuta TEST-juhtimine ja kaartide kujundus on vastu võetud → lähtekoodi hinnastusalus → kinnitatud tingimustega tasulise tellimuse tervik → reklaamid → avamiseelne lõpetamine. Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne režiim jäävad eraldi töödeks.
- Tavaline osalemine ei sõltu Energy ostust. AI päringuteed jäävad suletuks. Privaatne esiletõstmise õigus ei usalda vanu owner-muudetavaid boost-välju; ainult aktiivse administraatori selge TEST-toiming. Praegune alus ei ava ostu, makset, Energy debiteerimist ega tasulist õigust.
- 19.12 stardihinnad: 1/7/30 päeva = 100/300/700 Energyt. Baasost 100 Energy / 1 € ja EUR miinimum 1 € on käibemaksuga lõpphinnad; ühikute arv maksuosa eristamisel ei vähene. Sama stardihind era- ja ärikliendile. Müüja 4orBuy OÜ põhiandmed on arveldusplaanis kinnitatud; arvel kasutatav aadress, arvelduskontakt, väljamaksekonto, tehingupõhine maksukäsitlus, turud ning TTL on lahtised. Kataloog/PREVIEW ei ava ostu.
- Nähtavusvaatlused on diagnostilised: nähtavas vahelehes vähemalt 50% kaardi geomeetrilisest vaatealast ühe katkematu sekundi vältel, filtripaneeli ajal peatatud. Fikseeritud päise/alumise riba kattuvad pikslid pole eraldi lahutatud. See ei tõenda inimese tähelepanu ega ole maksete alus.
- V1 kasutajaliides on suletud; V2 vajalikud jagatud API-d ja Auth/konto/identiteedid säilivad. 09.12 otsuse järgi vana testisisu säilitamine pole nõue, kuid see otsingumuudatus sisu ei kustuta. Minu ala kustutamise valib ja kinnitab kasutaja. Konto sulgemine/taastamine jääb eraldi tööks; Auth/konto-oleku tehing tuleb lõpetada enne sisu/profiili lukkude võtmist.
- Tehinguliigi teadmata väärtus jääb teadmata kuni omaniku valikuni. Valuuta-, hinna-, rendiühiku-, kinnisvara seisukorra ja hobuste reeglid säilivad; ajaloolisi avaldamiskviitungeid ega sõnumikaarte ei kirjutata ümber.
- Pakkumiskaart lisatakse teadliku kontaktiavamise järel järgmisele sõnumile, kasutaja võib ootel kaardi eemaldada. Päis näitab viimati tegelikult jagatud pakkumist. Sama pakkumise uus teadlik avamine võib selle uuesti lisada; automaatset kaarti igale sõnumile ei lisata.
- Fotobaitide väline salvestus ja andmebaas pole üks tehing. Koristus nõuab täpset sihti, kehtivat õigust ja värsket puudumise tõendit. Avalike piltide senine 300 s CDN piir ning vaataja blokeeringut arvestav otsing säilivad; teatepildid on private/no-store. Alles oleva pildihooldusjärjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.
- Telefoni madal ühine päis, peitumine/taastumine kerimissuunaga, keelevalik menüüs, uudisteridade mittekahanevad kaardid ja kuni nelja rea teate eelvaade säilivad. Sisuliigid on nimetatud: kuulutused kollane, teenused türkiissinine, töö sinine, teated roosa.
- Põhidomeen on selqiro.com; DNS-i siin ei muudeta. E-posti saatmine, kinnitamine ja parooli taastamine peavad olema kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil. Varasemad vastuvõtud säilivad oma tõendifailide ulatuses.
- Esimene omaniku Esiletõsta-voog on olemasoleva aktiivse administraatori tasuta TEST oma aktiivse profiili pakkumisele. 1/3/7 päeva valitakse teadlikult; need pole tasulise teenuse hinnad ega lubatud müügiperioodid. Paigaldaja ei aktiveeri pakkumisi ega lisa administraatoreid.
- Esiletõstetud rea tugevam toon ja kaardi õrn toon on liigipõhised; kuldne tärn on kõigil sama. Kaardimärk on passiivne ja lokaliseeritud ligipääsetava nimega, mitte uus lemmiku- või hinnangutoiming. Minu ala tegevuste tekstid ja kehtivusajad säilivad.
- Üks sisselogimiskonto → üks valitud eraisiku VÕI ettevõtte avalik profiil; lisaprofiili loomine ei kuulu avamisse. Vanad mitme identiteediga testkontod säilivad. Eraarveldusandmed ei ole avalik profiil. identity_id jääb sisemiseks omandivõtmeks; dokumentide otsus ei tõenda kontoavamise valiku paigaldust.
- Rahvusvaheline arveldus: üks struktureeritud dokumendialus, kohaldatavad maksureeglid/vormingud ja automaatne raamatupidamise ülekanne. Maksevaluuta ega pakkumise sihtriik ei määra ostja maksustamise riiki. Stripe'i makse, maksuarvutus, deklareerimine ja maksude tasumine on eraldi. 300 tervitus-Energyt on ainult ettepanek; kavandatav ühekordsus käib konto, mitte profiili kohta.
- Ostetav Energy on ainult Selqiro enda esiletõstmiseks ja reklaamiks. Ostmisel maksustamine on eelistatud üheotstarbelise paketi mudel, mille puhul maksukoht ja käibemaks peavad olema väljastamisel teada. Sama väärtuse kasutus ei loo uut käibemaksu; teenusetulu arvestus jääb eraldi. Paketi tulevaste kasutuste laiendamine ega tasuta grantide väljastamine ei ole selle otsusega kinnitatud.

## Keskkond

- Arenduskeskkonna, Maci paigalduse ja Productioni UI tõendid on eraldi. a88ae1c vastuvõtt kinnitab paigaldatud kujunduse ulatuse; see ei kinnita hilisema hinnastusaluse build’i ega paigaldust.
- Praegune SOURCE-ONLY etapp ei muuda Supabase lepingut, CLI pin’i, rolle, õigusi, raha ega olemasolevaid esiletõstmisi. Toorraporte, kasutaja kuvatõmmiseid, privaatseid failinimesid/teid, kontonimesid, sisu-ID-sid ega autentimisteavet ei kopeerita avalikesse tööjärjedokumentidesse.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
