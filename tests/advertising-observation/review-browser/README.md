# Reklaami koostamisest otsuse lugemiseni

GitHub Actions käivitab töövoo `.github/workflows/selqiro-review-hold-browser.yml`
ainult haru `work/reklaami-kasutustee-20261226` uuendamisel. Chrome töötab Ubuntu
masinas ja Playwrighti WebKit macOS-is. Mõlemad kasutavad näidisandmeid.

## Reklaamija ja haldur

Reklaamija ja haldur tegutsevad eri brauserikontekstides sama reklaami kallal.
Katses töötavad portaali koostamisvorm, eelvaated, pilditöötlus, ülevaatus ja
olekuvärskendus. Kohalik HTTP-server hoiab ainult ühe katse andmeid mälus.
Kasutatakse vormingut „Pilt ja tekst“ ning näidispilti. Töövoog käib Chrome’i arvuti- ja
telefonivaates ning WebKiti iPhone SE ja iPhone 13 profiilidega.

1. Koosta reklaam „Pilt ja tekst“. Kontrolli mõlemat eelvaadet ja veendu, et
   salvestamata mustandit ei saa kontrolli saata.
2. Salvesta pildiga mustand ja saada see kontrolli. Haldur avab sama versiooni
   järjekorrast ning kontrollib pildi ja teksti arvuti- ning telefonivaadet.
3. Kiida sisu heaks. Katkesta telefoni vaates vastus pärast otsuse salvestamist.
   320 px katses katkevad andmed vastuse keskel. Klient peab otsuse tagasi lugema.
   390 px katses katkeb ühendus enne vastuse päiseid. Kui brauser edastab sama
   käsu uuesti, peab see vastama täielikult esimesele käsule ja tagastama sama otsuse.
   Mõlemal juhul peab rakendus algatama täpselt ühe otsusepäringu ja server
   salvestama täpselt ühe otsuse.
4. Värskenda reklaamija vaadet ja laadi leht uuesti. Heakskiit, tekst ja pilt peavad
   säilima. Ülevaatus ei avalda reklaami ega alusta tasulist perioodi.

## Parandusring

Iga ekraanilaiusega tehakse lisaks eraldi katse uue näidisreklaamiga.
Reklaamija ja haldur kasutavad kumbki oma seanssi kogu katse vältel.

1. Haldur ei saa saata reklaami tagasi puuduva ega liiga lühikese selgitusega.
   Ta palub täpsustada hoolduse kestust. Otsustatud versioon kaob järjekorrast.
2. Reklaamija näeb sama põhjendust oleku värskendamisel ja pärast lehe uuesti
   laadimist. Ta muudab lühikirjelduseks „Hooldus kestab 60 minutit.“
   Muudatuse saab kontrolli saata pärast salvestamist. Pilti uuesti ei laadita.
3. Haldur värskendab järjekorda ja leiab ühe uue versiooni. Ta kontrollib
   parandatud kirjeldust arvuti ja telefoni eelvaates. Varasem põhjendus ei
   kandu uue versiooni otsusevormi.
4. Haldur kiidab parandatud versiooni heaks. Reklaamija värskendab olekut
   ja avab lehe uuesti. Säilivad heakskiit, muudetud tekst ja algne pilt.

Salvestatud muudatuse juhist kontrollitakse eesti ja inglise keeles.
Sama reklaamija teine vaade jääb enne muudatust avatuks. Vana versiooni
puhul tuleb laadida salvestatud mustand. Uue versiooni saatmise juhis ilmub
alles siis, kui „Saada kontrolli“ on kasutatav. Uue salvestamata muudatuse
tegemisel kaob juhis ja saatmine on keelatud. Katsevaate `#en` valib ainult
kasutajaliidese keele. See ei muuda ülevaatuse suhtluskeelt.

320 ja 390 piksli laiuses vaates katkestatakse lõpliku heakskiidu vastus
samamoodi kui esimese katse puhul. Kontrollitakse kummagi otsuse seost
õige versiooniga ning ühte rakenduse päringut otsuse kohta. Tulemused on
faili `results.json` väljal `corrections` ja piltidel `*-correction-*.png`.

## Ühendus ja kellaajad

Eraldi blokeeringukatses kasutatakse haldurivaate katselist lugemisfunktsiooni.
Chrome’i vaated on 1440, 390 ja 320 pikslit laiad. WebKit kasutab iPhone SE,
iPhone 13 ning iPhone 14 Pro Maxi profiile. Need on emuleeritud vaated.

Ühendus katkeb lugemise ajal ja pärast tulemuse kuvamist. Varasem juhis ja aeg
peavad kaduma enne kaheksasekundilist tähtaega. Taasühendumisel ootab vaade
halduri vajutust. Katse kontrollib ka hilinenud vastust, aegumist ja pooleli
jäänud HTTP-vastust. Nupp peab jääma tabatavaks ja vähemalt 44 pikslit kõrgeks.
Brauser mõõdab ajavööndi tähise tekstiridu ja asukohta. Kuupäev ja kellaaeg
võivad murduda. Ajavööndi tähis peab mahtuma tervikuna ühele reale.

## Eraldi andmebaasikatse

`journeyPersistence.test.mjs` kasutab hoidla olemasolevat ajutist PostgreSQL-i
keskkonda ning mustandi, otsuste ja sihtlingi oleku tegelikke andmebaasifunktsioone.
See kontrollib kahe pildi sobituse säilimist, kadunud salvestusvastust, paranduse
küsimist, uue versiooni esitamist, heakskiitu ja korduvate käskude mõju.
HTTP, autentimine ja failitalletus on matkitud. See katse käivitatakse brauseritest
eraldi Linuxis, kus `ADVERTISING_NATIVE_PG_RUNTIME` osutab vastavale testikeskkonnale.

## Kordamine

Kasuta Node 24, hoidla lukustatud sõltuvusi ja eraldi paigaldatud playwright-core
1.56.1. Töövoos on täpsed paigaldussammud. Käivita hoidla juurkaustas, kui
NODE_PATH viitab testidraiveri sõltuvustele.

```sh
node tests/advertising-observation/review-browser/check.cjs --bundle
REVIEW_BROWSER="$(command -v google-chrome)" node tests/advertising-observation/review-browser/check.cjs
node tests/advertising-observation/review-browser/check.cjs --webkit
node --test tests/advertising-observation/review-browser/journeyPersistence.test.mjs
```

Kuvatõmmised ja mõõtmised säilivad seitse päeva GitHub Actionsi väljundites
`advertising-journey-chrome` ja `advertising-journey-webkit`. Katsed ei kasuta
päris kontosid, pilveandmebaasi, Web Riski ega makseteenust. Portaali päist ja
sisselogimist katses ei avata. Kahte katseserveri aadressi ei lisata portaali.
