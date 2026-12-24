# Reklaami sihtlehe ühekordne kontrolliluba

24.12.2026 · Kohalik PostgreSQL-i katse pärast versiooni
`advertising-lookup-budget-v1`. Fail `candidate.sql` ei ole paigalduskäsk.
Pilvebaasi jaoks pole veel koostatud eelkontrolli, paigaldust ega tagasilugemist.

## Üks päring, üks töö

Privaatne `take` tarbib loa samas tehingus, kus see väljastatakse. Ühe
Web Riski algse töö kohta mahub tabelisse täpselt üks broneering. Kordustaotlus
ei saa eelmise vastuse koopiat. Kui kinnitus kaob pärast tehingu lõppu, jääb
koht kasutatuks. Väljastaja peab ootama COMMIT-i kinnitust enne andmete
töötlejale edastamist. Võrgupäringu ajal ei hoita andmebaasi tehingut lahti.

`read` kontrollib ainult aktiivset broneeringut. Iga lugemine kasutab uut
READ COMMITTED tehingut. Väljastaja peab iga kord uuesti kinnitama serveris
autenditud halduri, aktiivse profiili ja teenuse tegeliku seadistuse.
Olemasolev autoriseerimine nõuab nii teenuserolli kui ka vastavat JWT konteksti.
Kinnitamata seadistus, katkestus ja teadmata tulemus peatavad töö.

- Nõutud on praegu heakskiidetud reklaam, selle täpne versioon ja mustandi
  revisjon ning endiselt kehtivad halduri ja omaniku õigused.
- Kasutatakse olemasolevat lugemisfunktsiooni, töö tunnust ja täpse aadressi
  räsi. Enne heakskiitu tehtud kontroll sobib, kui senine sisukoopia ja
  aadress on täpselt samad ning algne kontroll veel kehtib. Samal millisekundil
  tekkinud kattuvad tööd, uuem vahemälukoopia või lõpetamata töö luba ei anna.
- Uus broneering vajab otse teenuselt saadud tulemust ilma teadaoleva ohuta.
  Sama aadressi pooleliolev päring või kehtiv ohuhoiatus peatab ka teise
  reklaami vaatluse. Ligipääs ja sihtaadress kontrollitakse üle iga lugemisega.
- Broneering kehtib kuni 60 sekundit ja lõpeb hiljemalt algse tulemuse
  aegumisel. Kontrollija enda tööaeg on kuni kaheksa sekundit. Aegumine ei
  vabasta broneeringut ega algata uut päringut.
- Salvestatakse töö ja broneeringu tunnus, õiguse ja sisuga seotud räsi ning
  kaks aega. Aadressi, HTML-i, kasutaja võtit ega reklaamiteksti ei kopeerita
  sellesse tabelisse. Algse töö kustutamine kustutab seotud broneeringu.
  Web Riski sõltumatu päevaloendur jääb muutmata.

## Katseversiooni vaatluspiirid

Üks arvestusühik on edukalt väljastatud otselingi vaatlusluba. Kõik kuus
piiri peavad väljastamise hetkel lubama uut tööd. Esialgsed väärtused on
mõeldud väikeseks kontrollitud katseks. Need ei mõjuta tavakuulutusi,
Energyt ega Google’i arveldust.

| Arvestus | Lühike ajavahemik | Viimased 24 tundi |
| --- | --- | --- |
| Reklaamija konto | 1 luba 60 sekundiga | 10 luba |
| Sama host kõigi reklaamijate peale | 1 luba 5 minutiga | 20 luba |
| Kogu Selqiro | 10 luba 60 sekundiga | 200 luba |

Ajavahemikud liiguvad koos andmebaasi kellaga. Täpselt piiri vanune kirje
langeb arvestusest välja. Kesköö, profiilivahetus ja halduri vahetus ei
nulli kasutust. Eraldi Web Riski loendur töötab senise UTC päeva järgi.

Konto tuleb lukustatud reklaami ülevaatusest (`reviews.user_id`). Host tuleb
salvestatud HTTPS-aadressist. Näiteks `https://Shop.example.com:443/a` ja
`https://shop.example.com/b?item=2` kasutavad sama piiri. Alamhostid on
eraldi. See ei tuvasta sama ettevõtte eri domeene ega nende taga jagatud IP-d.

SQL tunneb üheselt ära ASCII-kujul hostinimed, sealhulgas Punycode’i.
Otse Unicode’is host jääb vaatlusloata kuni usaldatud IDNA-teisenduse
lisamiseni. Täpitähed aadressi teekonnas sobivad. Salvestatud aadressi ega
Web Riski kontrollivõtit ei kirjutata ümber. Kontrollija valideerib lingi
täielikult uuesti enne võrgutööd.

### Tehing ja andmete säilimine

1. Olemasolev autoriseerimine ja sisukontroll eelnevad piiride hindamisele.
   Kõik väljastajad lukustavad viimasena sama `clock_state` rea. Alles lukku
   omades loetakse andmebaasi kell ja värske kasutusajalugu.
2. Eraldi `usage_events` hoiab kuni 200 kirjet. Igas kirjes on väljastamise aeg
   ning eraldi soolatud räsi töö, konto ja hosti kohta. Täisaadressi, IP-d ega
   konto tunnust ei salvestata kasutusajalukku. Need räsid on pseudonüümsed.
   Algse töö ja reklaami kustutamine ei kustuta arvestuskirjeid.
3. Puuduv juhtkirje, tulevikku jääv viimane aeg või vastuolu kirjete arvu või
   viimase aja ja ajaloo vahel peatab uue väljastamise. Kordustaotlus,
   limiidi täitumine ja olemasoleva loa lugemine ei kuluta uut kohta.
   Limiteeritud tööd ei panda automaatselt järjekorda.
4. Broneering, kasutuskirje ja juhtkirje muutuvad ühes tehingus. Puudulik
   kirjutus või enne lõppvastuse moodustamist aegunud luba pöörab tehingu
   tagasi. Pärast kinnitatud tehingut kadunud vastus, katkenud töö või
   kustutatud reklaam tarbitud kohta ei vabasta. `read` nõuab kehtiva loa
   algset arvestuskirjet ka täitunud piiri korral.
5. Uue eduka väljastamise ajal kustutatakse vähemalt 24 tundi vanad kirjed.
   Tegevuseta võivad vanad kirjed alles olla kauem. Enne päriskasutust vajab
   ka tegevuseta periood kinnitatud koristuskorda.

## Ligipääs ja piirid

Kõigil kolmel tabelil on RLS. Privaatse skeemi, funktsioonide ega tabeli kasutusõigust pole
antud rollidele anon, authenticated või service_role. Kandidaat ei lisa
ühtegi avalikku RPC-d. Ainult ajutise testi `fixture.mjs` loob PostgreSQL-i
katsebaasis kaks vahendusfunktsiooni. Neid ei viida portaali ega pilvebaasi.

`src/server/advertising-destination/directAuthority.ts` aktsepteerib ühe
täpselt seotud töö. Edasi suunava aadressi tõendeid see variant ei väljasta.
Tõendita suunamisel peatub vaatlus enne järgmist DNS-päringut. Lugemine
kinnitab õigust sel hetkel. Hilisem muudatus ei saa juba saadetud päringut
tagasi võtta. Vaatlustulemust pole lubatud kasutada avaldamisotsusena.

Enne ühendamist vajab kontrollija eraldatud käituskeskkonda, serveris
autenditud töövahendust ning eraldi võrgupiire päringute ja baitide arvule.
Lubade loendamine ei mõõda tegelikku võrguliiklust. Vajalikud on ka privaatsusteave,
ümbersuunamiste tõendid ning tulemuse salvestamise eelne õiguse kontroll.
Kontrollija ei tohi saada portaali või teenusepakkuja võtmeid.

## Kohalik kontroll

Selle sammu 35 testi läbisid isoleeritud PostgreSQL-is, kasutades olemasolevat
testikeskkonda `ADVERTISING_NATIVE_PG_RUNTIME`. Käsk hoidla juurkaustas on

```sh
node --test tests/advertising-observation/sql/*.test.mjs
```

- 13 algset õiguste ja ühekordse loa testi ning 7 kontrollijaga ühendatud
  testi. Täitunud hostipiir peatas kontrollija enne DNS-päringut.
- 6 ajavahemiku testi. Iga piiri täitumist ja ühe koha uuesti vabanemist
  kontrolliti ajutises baasis muudetud näidisajalooga.
- 3 paralleelset katset. 12 sõltumatust reklaamijast said loa 10, ühe hosti
  neljast aadressivariandist üks ja ühe konto kahest profiilist üks.
- 6 testi aadresside, privaatsuse, arvestusvigade ja tehingu tagasipöörde kohta.

Testides kasutati sünteetilisi lingikontrolli tulemusi ning matkitud DNS-i ja
HTTPS-i. Google’ile, reklaamijate veebilehtedele ega pilvebaasi päringuid ei tehtud.
