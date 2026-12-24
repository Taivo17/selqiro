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

## Ligipääs ja piirid

Tabelil on RLS. Privaatse skeemi, funktsioonide ega tabeli kasutusõigust pole
antud rollidele anon, authenticated või service_role. Kandidaat ei lisa
ühtegi avalikku RPC-d. Ainult ajutise testi `fixture.mjs` loob PostgreSQL-i
katsebaasis kaks vahendusfunktsiooni. Neid ei viida portaali ega pilvebaasi.

`src/server/advertising-destination/directAuthority.ts` aktsepteerib ühe
täpselt seotud töö. Edasi suunava aadressi tõendeid see variant ei väljasta.
Tõendita suunamisel peatub vaatlus enne järgmist DNS-päringut. Lugemine
kinnitab õigust sel hetkel. Hilisem muudatus ei saa juba saadetud päringut
tagasi võtta. Vaatlustulemust pole lubatud kasutada avaldamisotsusena.

Enne ühendamist vajab kontrollija eraldatud käituskeskkonda, serveris
autenditud töövahendust, kontrollitud võrguliiklust ning eraldi mahu- ja
sageduspiire konto, sihtkoha ja portaali kohta. Vajalikud on ka privaatsusteave,
ümbersuunamiste tõendid ning tulemuse salvestamise eelne õiguse kontroll.
Kontrollija ei tohi saada portaali või teenusepakkuja võtmeid.

## Kohalik kontroll

Kasutati isoleeritud PostgreSQL-i ja olemasolevat testi käituskeskkonda
`ADVERTISING_NATIVE_PG_RUNTIME`. Testide käsk hoidla juurkaustas on

```sh
node --test tests/advertising-destination/*.test.cjs tests/advertising-observation/sql/*.test.mjs
```

Kõik 72 testi läbisid. Neist 13 kontrollisid andmebaasi ja 6 sidusid
andmebaasi TypeScripti kontrollijaga. Nendes kuues olid DNS ja HTTPS
matkitud. Eraldi transpordikatsed kasutasid ainult kohalikku TLS-serverit.
Google’i päringuid, reklaamijate veebilehti ega pilvebaasi ei kasutatud.
