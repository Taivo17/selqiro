# Selqiro — otsingukeskse avalehe väljalase

10.12.2026. **Uus avaleht on kohalikult kontrollitud ja paigaldamiseks valmis.**
Kinnitatud Productioni lähtekoht on endiselt main
`5bfe267543e269bf6ba9eb05d8eff7bb69c16cc3`. Uue avalehe Maci paigaldus ja
Verceli Ready / Production ei ole veel selle dokumendi alusel kinnitatud.

## Mis muutub

Avaleht avab päris otsingu valikutega **Kuulutused / Teenused / Töö**.
Märksõna võib jääda tühjaks. Kasutaja valib riigi ning soovi korral kinnitatud
linna/piirkonna. Otsing viib olemasolevasse tulemuste vaatesse, kus jäävad alles
valdkonna filtrid ja leheküljed. Päise/logo/mobiilimenüü lingid ja brauseri
Tagasi säilitavad ühise otsingu konteksti.

Näidiskuulutused, kujuteldavad hinnad/kaugused ja tegevuseta nupud eemaldatakse.
Lisamise ja Minu ala lingid viivad olemasolevatesse vaadetesse. Uudiste varasem
näidislink naaseb päris uudiste etapis. Asukohavalija „Proovi uuesti” jääb nüüd
kasutatavaks nii Tabiga liikudes kui ka hiirega vajutades.

## Üks paigalduskäsk

Paki **selqiro-avalehe-otsing-20261210.zip** Downloads-kaustas lahti. Käivita:

```sh
python3 -I -B "$HOME/Downloads/selqiro-avalehe-otsing-20261210/uuenda.py" --publish
```

Paigaldaja nõuab kasutaja olemasolevat Apple Silicon Maci, hoidlat
`/Users/taivo/selqiro`, täpset main 5bfe267 alust, muutmata indexit ja kinnitatud
remote'i. Ta kontrollib juba paigaldatud sõltuvusi, säilitab varukoopia,
paigaldab täpselt seotud failid ning käivitab 13 avalehe testi, genereeritud
üleandmise kontrolli ja värske build'i. Commit ja push järgnevad alles edukale
kontrollile. Sõltuvusi uuesti ei paigaldata; SQL-i, Storage'i, võtmeid ega
profiiliandmeid selles töös ei muudeta.

Lõpus prinditakse `SAADA SEE FAIL:` koos sama jooksu unikaalse Downloads
JSON-raporti teega ning fail valitakse võimalusel Finderis. Saada see raport.
Kui raportit ei loodud, saada STOP-rida. Varasemaid päevikuid ega raporteid
ei lähtestata. Ootamatu kohaliku või origin/main seisu korral peatutakse.

## Kontrollitud enne väljastamist

- 40/40 Node-kontrolli: 7 avalehe navigeerimist, 6 saatmise tõket ning
  27 senise otsingu frontend/hook'i kontrolli.
- Muudetud rakenduse lint ning värske Next.js 16.4.6 build koos TypeScriptiga
  ja 68 teega läbisid.
- 13/13 tegelike komponentide brauserijuhtu: asukoha valik, taastamine,
  hilised vastused, klaviatuur, eesti/inglise keel, 320/390 px vaated.
- 6/6 eraldi päris Nexti tootmisserveri juhtumit: tegelik navigeerimine,
  brauseri Tagasi ning päise ja mobiilimenüü konteksti säilimine.

Brauserikatsete teenusevastused on kontrollitud ja sünteetilised. Päris Nexti
katses on välised lugemised blokeeritud. Need katsed ei kinnita päris
telefoniseadet, teenuse andmekatvust, koormust ega Productioni väljalaset.
Tõendid: `tests/home-search/proof/verification.json` ning
`home-search-prepared-20261210.json`.

## Pärast Ready / Production

Võrdle paigaldusraporti commit'i Verceli uue **Ready / Production** reaga.
Seejärel ava avaleht ja proovi märksõna koos valitud asukohaga; vaheta
Kuulutused/Teenused/Töö, ava tulemused ja liigu Tagasi. Järgmine tooteetapp
pärast avalehe vastuvõttu on profiili tutvustus, jälgimine, piltidega teated
ja Uudised. Täielik taastatud järjekord on `PRODUCT_WORK_QUEUE.md` failis.

## Varasemad vastuvõtud säilivad

Kahe fotoga mustandist avaldamine arvutis ja telefonis, esimese avaldamisaja
järjestus ning telefonis asukohaotsing ja profiili asukoha säilimine on
kasutaja kinnitatud. Nende vanu paigaldajaid ega juba läbitud käsikatseid ei
korrata. Täpsed tõendipiirid säilivad vastuvõtufailides.
