# Salvestatud kuulutused

01.01.2027 · tööharu work/salvestatud-kuulutused-20270101 · alus aa65758

## Ostja kasutustee

Ava avalik tavakuulutus. Süda ja „Salvesta kuulutus“ muudavad sama valikut.
Külaline saab sisselogimislingi koos tagasiteega. Sisselogitud kasutaja näeb
kinnituse järel täidetud südant ja linki salvestatud kuulutuste juurde.
Eemaldamiseks sobivad süda, „Eemalda salvestatutest“ või loendi „Eemalda“.

Vali „Minu ala → Salvestatud“. Arvutis on valik külgmenüüs ja telefonis
kiirvalikute juures. Otsetee on /v2/my-area#my-area-saved. Salvestatud
kuulutused on uuemad ees, kuni 12 korraga. Loend näitab kuulutuse praegust
pealkirja, hinda, esimest fotot ja salvestuse kehtivust. Pildita pakkumist
saab samuti salvestada. Sama kontoga teises seadmes vali sama profiil.

Kuulutuselt nimekirja naasmiseks kasutatakse tavalist veebilehe linki.
Pärast otsetee värskendamist võis rakendusesisene navigeerimine lisada
aadressile teist korda `#my-area-saved` ja jätta loendi suletuks.
Brauserikatse värskendab otseteed ning avab kaardi ja loendi kaks korda
nii arvuti- kui ka puutevaates. Aadressil peab säilima üks jaotise tunnus,
loendis üks kaart ja andmebaasi ei tohi teha uut salvestust.

Nimekiri on tasuta ja kuulub ainult sisselogitud kontole selle aktiivse
profiili raames. Ka sama ettevõtte teised liikmed ei päri loendit. Müüjale
ei lähe teadet. Teenuseid, tööpakkumisi, eraldi hobusepakkumisi, jälgimist
ega reklaame see muudatus ei puuduta.

## Tähtaeg ja privaatsus

Esialgne tähtaeg on 90 ööpäeva alates salvestamisest. Korduv vajutus
ei pikenda sama kirje tähtaega. Kui kuulutus aegub varem, kaob viide juba
siis. Enne aegumist pikendatud kuulutuse uus lõpp ei saa ületada salvestuse
algset tähtaega. Paus, müüdud olek või kustutamine eemaldab viite. Varasem
valik ei taastu uuesti avaldamisel. Ajutine peitmine ja blokeerimine piiravad
nähtavust. Salvestus ei anna eraldi lugemisõigust. Kuulutus ise ja selle
fotod säilivad, kui ostja eemaldab ainult oma salvestuse.

Andmebaas kontrollib õigusi ja nähtavust uuesti. Avatud loend eemaldab teadaoleva
tähtaja ületanud rea taimeriga. Mujal tehtud muutus jõuab loendisse järgmisel
lugemisel, sh vaatesse naastes, fookuse taastumisel või valiku „Salvestatud“
uuesti avamisel. Reaalajas tõuketeavitust pole. Aegunud kirjete füüsiline
koristus on kirjeldatud andmebaasilepingus. Püsivalt ei kopeerita kuulutuse
sisu ega hoita loendit brauseri kohalikus salvestusruumis.

## Esimese lugemise tõrge

Esimesel avamisel täheldati üksikut laadimistõrget, mille täpne põhjus jäi
selgusetuks. Loendi ja salvestuse oleku lugemine võib ühenduse katkemisel
või HTTP 408, 500, 502, 503 või 504 korral 400 ms pärast ühe korra korduda.
Algne ajapiir säilib. Konto ja profiili kontroll jääb mõlemale lugemisele.
Keeld, vigane vastus ja HTTP 429 ei käivita korduskatset. Püsitõrkel
saab kasutaja ise uuesti proovida. Salvestamist ega eemaldamist ei korrata.

Brauser võib CORS-i puhul näidata pakitud vastuse pikkust ja jätta kodeeringu
päise peitu. Ainult salvestuste lugemisel arvestab klient sellega. Mõlemad
mahupiirid, range UTF-8, JSON-i ja vastuse väljade kontroll säilivad.

## Kood ja kontrollid

- src/features/saved-listings eraldab andmevahetuse, vastuste kontrolli,
  salvestamise ja loendi kuvamise. Kontakt ja salvestamine kasutavad
  ühte kontrollitud kontokonteksti. Puuduv kirjutusvastus lubab
  kontrollida tulemust lugemisega. Uut kirjutust automaatselt ei tehta.
- supabase/releases/saved-listings-v1/README.md kirjeldab õigusi, aegumist
  ja koristust. scripts/releases/saved_listings on Maci paigaldaja lähtekood.
- Testid kasutavad sünteetilisi kontosid. Täisrakenduse brauserikatses
  läheb salvestuspäring kohalikule PostgreSQL-ile. Autentimine, teised
  teenused ja PostgRESTi transport on asendatud kohaliku katsekeskkonnaga.
  Eeltingimused on rakenduse tootmisehitus samade avalike testiseadetega,
  ajutine PostgreSQL 17, pg, playwright-core ning Chromium. Lisa pg ja
  playwright-core asukoht vajadusel NODE_PATH-i. CHROMIUM_PATH viitab
  kohalikule Chromiumile. Katsed ei vaja päris kasutajakonto andmeid.

```sh
node --test tests/saved-listings/*.test.mjs tests/saved-listings-area/*.test.mjs
node --test tests/saved-listings-db/native.mjs
node tests/saved-listings/browser.mjs
python3 -I -B scripts/releases/saved_listings/test_installer.py
python3 -I -B scripts/continuity/render_current_handoff.py --check
```

Enne põhiharu avaldamist vajab olemasolev andmebaas eraldi kontrollitud
paigaldust ja tagasilugemist. Kinnita pärast avaldamist sama versioon
Vercelis. Seejärel salvesta arvutis kuulutus, ava sama profiili „Salvestatud“
päris telefonis, eemalda sealt ning kontrolli värskendatud arvutivaadet.
Katseta profiilivahetust. Staatuse ja kustutamise katseks kasuta ainult
selleks mõeldud näidiskuulutust.
