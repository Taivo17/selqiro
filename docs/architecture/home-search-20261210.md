# Otsingukeskne avaleht

> Ajalooline `8d4e143` teostus. Kasutaja täpsustas 10.12.2026 varasema
> kokkuleppe: eraldi avaleht jääb ära ning üldaadress avab kohe kuulutused.
> Praegune leping on `direct-discovery-entry-20261210.md`. Allolev kirjeldus
> ja varasemad tõendid säilivad selle paigaldatud, kuid tootetõlgenduselt
> parandatava vaheversiooni ajaloona.

## Eesmärk ja alus

10.12.2026 kinnitas kasutaja telefonis asukohaotsingu ja profiili asukoha
säilimise ning lubas jätkata järgmise tööga. 09.12 taastatud järjekorras on see
kasutatav otsingukeskne avaleht. Rakenduse alus on vastu võetud `main 5bfe267`;
`cb31e6c` lisab selle vastuvõtudokumendid. Varasemaid asukoha, fotode või
avaldamisaja paigaldusi ei korrata.

## Kasutustee

Avalehel saab valida **Kuulutused**, **Teenused** või **Töö**, sisestada
märksõna ning valida riigi ja soovi korral linna/piirkonna. Märksõna võib jääda
tühjaks. Otsingunupp avab vastava olemasoleva tulemuste vaate; seal on alles
valdkonna filtrid, päris tulemused, serveris piiratud leheküljed ja detailvaated.
See ei laadi avalehele kõigi kolme valdkonna sisu korraga.

Kinnitatud kohaga otsing alustab lähimatest pakkumistest. Kohata otsing kasutab
valitud riiki ja senist „Uuemad enne” järjestust. Koha käsitsi kirjutamise ajal,
kinnitamise ootel või asukoha lugemise vea korral otsingunupp ei käivita
varasema ega laiema asukoha otsingut. Kasutaja saab valida soovitatud koha,
teadlikult kogu riigi või vajadusel uuesti proovida. Otsingukoht ei kirjuta
profiili asukohta.

Avalehe all on toimivad lingid kuulutuse, teenuse ja tööpakkumise lisamiseks
ning oma alale salvestatud mustandite jätkamiseks. Senised sisselogimise,
identiteedi ja avaldamise kontrollid on sihtlehtede ülesanne. Avalehe kujuteldavad
kuulutused, kaugused, hinnad ja tegevuseta nupud eemaldatakse. Päise varasem
„Uudised” link viis tagasi avalehele; see ilmub uuesti päris uudiste etapis.

## Üks otsinguolek

- `useDiscoveryUrl("home")` hoiab olekut `/v2` aadressil. `q`, `country` ja
  serveri antud `center` on samad, mida kasutavad tulemusevaated. `tab` määrab
  avalehel valitud liigi.
- `useDiscoveryCenter` ja `DiscoveryLocationPicker` on olemasolevad ühised
  komponendid. Kinnitustõendit, koordinaate ega profiili privaatandmeid URL-i ei
  lisata. Avaleht ei loo eraldi otsingukoha salvestust.
- Muudatused asendavad avalehe praeguse URL-i. Otsingu käivitamine avab uue
  ajalookirje; brauseri Tagasi taastab avalehe valikud.
- Päise ja mobiilimenüü avalehe-/otsingulingid kannavad kaasa ühise konteksti.
  Teenuste või töö vaate kaudu avalehele tulles valitakse sama liik.
- Valdkonnapõhiseid filtreid ja leheküljeviiteid teise valdkonda ei kanta.
  Vigased või korduvad ühised asukohaparameetrid säilivad vigasena, kuni
  kasutaja teeb selge uue valiku. Märksõna peab olema ühes väljas, kuni 160 märki.
- Eesti- ja ingliskeelsed tekstid kasutavad olemasolevat keelepakkujat.
- Kinnitatud koha väljal lubab ainult avaleht Enteriga vormi saata. Koha
  kirjutamine, kinnitamise ootel olek ja teksti koostamine hoiavad saatmise
  blokeeritud. Otsinguliigi ning märksõna muutmine ei kinnita vigast kohta.
- Asukohavalija fookuse piir hõlmab ka taastamise nuppe. Tabiga või hiirega
  „Proovi uuesti” juurde liikudes jääb veateade ja nupp alles; valijast lahkumine
  sulgeb soovitused. See parandab brauserikatses leitud nupu kadumise vea.

## Kontrolli ja väljalaske piir

Navigeerimise lepingukatsed kasutavad tegelikke TypeScripti mooduleid ja
deterministlikku hook'i käivitajat. Brauserikatse kasutab tegelikke Reacti
komponente, päist, mobiilimenüüd ja kandidaadi ehitatud CSS-i; Nexti navigeerimise,
keele-/kontopiiri ning asukohateenuse vastused on sünteetilised. See ei ole
kasutaja päris telefoni, live Geoapify ega Productioni kontroll.

Eraldi kohalik päris Nexti tootmisserveri katse kontrollib router.push'i,
päise/logo/mobiilimenüü linke ja brauseri Tagasi käitumist. Välised päringud on
seal blokeeritud: katse kinnitab teede ja otsinguoleku sidumist, mitte päris
otsingutulemuste andmeid. Brauseris ei tekkinud JavaScripti vigu; 320 ja 390 px
komponendikatsed ning 390 px päris Nexti vaade ei ületanud ekraani laiust.

Eraldi värske Next.js build kontrollib lehtede koostamist ja TypeScripti.
Ainult lähtekoodi paigaldaja peab kontrollima täpset kinnitatud alust,
failide räsisid, üleandmist, sihitud katseid ning tegema Macis uue build'i enne
commit'i ja push'i. Andmebaasi ega teenusekonfiguratsiooni selles töös ei muudeta.
Täpne valmisolek ja tõendid on jooksvas üleandmises.
