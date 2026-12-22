# Pildi sobitamine pildi ja tekstiga reklaamis

22.12.2026 · lähteversioon `11fb9cf2f111ce78686b24db0be237225168b98c`.

## Kasutaja soov ja käitumine

Kasutaja kinnitas, et aegunud reklaami ülevaatuse parandus töötab, ning soovis
kujundusele „Pilt ja tekst” eraldi pildi sobitamist arvuti- ja telefonivaates.
Paigaldusraporti ning ekraanipiltide kinnituse kokkuvõte asub failis
`docs/continuity/proofs/advertising-card-fit-20261222/accepted-review-hardening.json`.

Mõlemale vaatele saab valida „Kogu pilt” või „Täida raam”. Esimene näitab
tervet pilti ja võib jätta raami vaba ruumi. Teine lubab pildi nähtavat osa
nihutada ning suurendada; raam võib osa pildi servast varjata. Algfaili ei
lõigata ega saadeta sobitamise tõttu uuesti üles.

Arvutivaate pildiala on 1 : 1 ning telefonivaate pildiala 2 : 1. Need suhted
on samad sobitamise tööriistas, reklaamija eelvaates ja ülevaataja eelvaates.
Kitsas arvutieelvaates jääb ruudukujuline pilt kompaktseks ja keskele;
laias vaates asub see endiselt teksti kõrval. Telefoni pilt paikneb teksti kohal.
Varasem kitsas arvutieelvaade kasutas 16 : 7 raami; selle asendamine ruuduga
väldib sama sobituse erinevat lõiget eri laiusega eelvaadetes.

Arvuti ja telefoni valikud on sõltumatud. Eraldi telefonipildi olemasolul
sobitatakse telefonivaates seda; muidu kasutatakse põhipilti telefoni
paigutusega. Valitud, kuid veel laadimata telefonipilti ei asendata varjatult
põhipildiga. Valmis bänneri suhted jäävad 5 : 1 ja 2 : 1.

„Rakenda” muudab kohalikku mustandit. „Loobu” jätab varasema valiku alles.
Kontole kirjutab „Salvesta mustand”. Sobitamise ajal on salvestamine ja
kontrolli saatmine blokeeritud kuni kasutaja rakendab valiku või loobub.
Omaniku, sessiooni, kujunduse või valitud pildi vahetamine muudab poolelioleva
sobitamise kehtetuks.

## Olemasolev salvestus ja ülevaatus

V3 esitlusleping sisaldab juba `desktop` ja `mobile` väärtusi `mode`,
`focus_x`, `focus_y` ning `zoom`, sealhulgas kujundusel `card`. Uut SQL-i,
andmebaasivälja, API- või Storage'i muudatust pole vaja. Nii koostaja kui ka
ülevaataja kasutavad komponenti `AdvertisingPreview`.

Sobituse rakendamine kasutab olemasolevat `session.change("presentation", …)`
teed. Salvestamisel muutub sisurevisjon; kogu esitlus kuulub salvestatud
versiooni ja ülevaatuse hetktõmmisesse. Vana heakskiit ei kandu sobitust
muutvale uuele salvestatud versioonile. Muudetud mustand tuleb uuesti kontrolli
saata. Pildi identifikaatorid ja baidid säilivad ainult sobitust muutes.

Kujunduse vahetamine säilitab olemasolevad paigutusväärtused. Seetõttu võivad
ka varasemad kaardid sisaldada bännerilt pärit mittevaikimisi sobitust, mida
vana kaardivaade eiras. Uus kaardivaade rakendab salvestatud väärtused. Selle
väljalaske järel tuleb varem sobitatud kaardi mõlemad eelvaated üle vaadata;
vajadusel saab valida „Kogu pilt” ja mustandi uuesti salvestada. Avalik
reklaaminäitamine pole selles etapis avatud.

## AI abi piir

Kaardikujunduse AI analüüs saab algse põhipildi ja võimaliku telefonipildi,
kuid ei saa kaardi renderdatud lõikeid. See väljalase ei laienda AI teenuse
sisendit ega nimeta algpildi analüüsi lõigatud vaate kontrolliks. Mõlemad
tegelikud eelvaated vaatab üle inimene. Valmis bänneri varasemad renderdatud
AI sisendid säilivad. Sihtlingi Web Risk tulemus on eraldi kontroll.

## Väljalase ja kontrollid

Tööharu: `work/reklaami-pildi-sobitamine-20261222`.
Paki lähtekood: `scripts/releases/advertising_card_fit/`.
Pakk kasutab olemasoleva kasutajaliidese väljalaske kontrollitud käivitajat;
SQL-i ega sõltuvuste paigaldussammu ei lisata. Täpne commit, puu ja testide
arv seotakse manifestis, mille paigaldaja kontrollib enne lähtekoodi muutmist.

Funktsionaalsed kontrollid asuvad `tests/advertising-card-fit/` ja paki katsed
kaustas `tests/advertising-card-fit-release/`. Brauserikatse kasutab päris
komponente, sünteetilist kontot ning eraldatud mustandipoodi; see ei kirjuta
tootmiskeskkonda. Värske tootmisbuild ja testide koondtõend salvestatakse
kausta `docs/continuity/proofs/advertising-card-fit-20261222/`.
