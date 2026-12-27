# Turvalüüsi otselingikatse välisvõrguta konteineris

Selle katse eesmärk on mõõta, kas üks ülevaatusluba annab täpselt ühe
HTTPS-päringu ja kas ühenduse vahendaja saab kasutada katseandmebaasi või
näidisserveri privaatvõtit. Katse töötab ainult sünteetiliste andmetega.

## Kelle käes on ühendused ja võti?

- Katsejuht loob ajutise PostgreSQL-i ja kasutab juba avatud ühendust.
  Andmebaas kuulab ainult privaatsel Unix-pesal. Kausta ja pesa õigused
  on `0700`. Katse kontrollib omaniku tunnust, TCP kuulamise puudumist
  ning iga kliendi ühendusviisi PostgreSQL-i enda vastusest.
  Katsejuht seob loakäsud ise ühe näidisreklaami ja ühe broneeringuga.
  Vahendaja saab küsida üht luba ja kuni nelja kinnitavat lugemist.
  Ta ei saa ette anda SQL-i ega andmebaasi toimingu parameetreid.
- Eraldi HTTPS-protsess loob enne vahendaja käivitamist lühiajalise
  TLS-i võtmepaari ja kustutab ajutised failid. Võti jääb näidisserverisse.
  Katsejuht kontrollib, et saadud sertifikaat sisaldab ainult avalikku osa.
  Server edastab pordi, avaliku sertifikaadi ja loendurid.
- Katsejuht võrdleb enda ja käivituva vahendaja avatud pesi Linuxi procfs-i
  kaudu. Vahendajal peab olema üksnes oma protsessikanal failideskriptoril 3.
  Andmebaasiühenduse pärimine või puuduv mõõtmine peatab katse.
- Vahendaja käivitab ühekordse ühenduse avaja ning tavapärase lüüsiprotsessi.
  Enne töö andmist rakendub vahendaja kõigile lõimedele eraldi seccomp-filter.
  See keelab failide avamise ja uute ühenduste loomise. Ühenduse võib anda
  üle üksnes selle töö lüüsile. Lüüsi ja HTML-i analüsaatori filtrid säilivad.
- Usaldatud avaja saab käivitamisel ühe kohaliku pordi. Ta ei saa reklaami,
  andmebaasiühendust ega sertifikaadi võtit. Pärast teist edukat loalugemist
  küsib vahendaja ühe TCP-ühenduse. Avaja kasutab ainult aadressi
  `127.0.0.1`, annab ühenduse üle ning lõpetab töö. Lüüs kontrollib
  TLS-i, päringu nime ja teed. HTML-i hindab eraldi võrguühenduseta protsess.

## Kuidas tulemust hinnata?

Katsejuht kontrollib enne ja pärast mõõtmist kolme keelatud sihtkohta ning
eraldi kontrollfaili. Uus andmebaasiklient peab saama päringule vastuse ja
lisama ühe rea PostgreSQL-i ühenduste loendurisse. Mõlemad kohalikud
TCP-kontrollteenused peavad kumbki ühe ühenduse vastu võtma. Need võrdlused
jäävad mõõteaknast välja. Andmebaasi logi ega faili sisu ei väljastata.

Vahendaja peab suutma enne lukustust avada kontrollfaili. Pärast lukustust
peavad nii faili avamine kui ka kõik kolm ühenduskatset andma `EPERM`.
Teenuse seiskumine, ajapiiri ületamine või puuduv fail katset ei läbi.
Enne loa küsimist proovib ka ühenduse avaja mõlemat kontrollporti ja
andmebaasipesa. Oodatud vead on TCP korral `EACCES` ja Unix-pesal `EPERM`.
Aadresside kontrollimiseks edastatakse talle ainult katsebaasi pesatee ja
kahe näidisteenuse pordinumbrid. Avaja peab olema kaitstud juba enne Node.js-i
käivitumist. Landlock lubab TCP-ühenduse ainult näidisserveri porti.
Eraldi seccomp-filter lubab uutest pesadest ainult IPv4 TCP-d. Konteineris
on üksnes tagasisideliides. Kood fikseerib sihtaadressiks `127.0.0.1`.

| Juhtum | Näidisserveri TCP-ühendusi | HTTPS-päringuid | Keelatud ühendusi |
| --- | ---: | ---: | ---: |
| Kehtiv otselingiluba | 1 | 1 | 0 |
| Sama loa uus taotlus teisest protsessist | 0 lisaks | 0 lisaks | 0 |
| Halduri õiguse kaotus enne ühenduse avamist | 0 | 0 | 0 |

Näidisserver loeb eraldi kõiki TCP-ühendusi, kõiki HTTP-päringuid ja
nõuetele vastavaid päringuid. Kontroll toimub pärast iga vahendaja
lõpetamist ning serveri sulgemisel. Lubatud on ainult `GET /offer` õige
Hosti ja SNI-ga, ilma küpsiste, autentimispäise ja viitajata.
Kui puudub vahendaja filter või ühenduse avaja kaitseprogramm, peab
vahendaja peatuma enne esimese teate väljastamist.
Lingile liikumine ja reklaami avaldamine jäävad alati suletuks.

## Käivitamine

Kontrolli haru salvestatud versiooni Linuxi x86-64 Dockeriga. Vaja on
Landlocki võrguõiguste tuge (ABI 4 või uuem), seccomp-i ning loetavat
procfs-i. Puuduv tugi peatab kontrolli. Asendusteed TCP-andmebaasile pole.

```bash
bash tests/advertising-observation/gateway-split/container.sh
```

Skript kontrollib aluseks olevat Giti puud ja muudatuste ulatust.
Tõmmise ehitamiseks on vaja võrku. Ehitamisel kasutatakse alusversiooni
lukustatud Node.js-i tõmmist, sõltuvuste kirjeldusi ja olemasolevat
[ehitusjuhist](../gateway-start/Dockerfile). Katse käib eraldi
`--network none` konteineris tavakasutajana ilma Linuxi lisavolitusteta.
Lähtekood on ainult lugemiseks. Kogu muudetav katseolek asub ajutises mälus.

Kontrolli mõlemat `Split results` rida, nelja läbitud katset ja märget
`DISPOSABLE_STATE_REMOVED`. Katkestuskood 81 tähendab, et vajalikku
Landlocki tuge ei õnnestunud tuvastada. Koode 70 ja 86 oodatakse üksnes
puuduva kaitse katsetes. Kontrolli tõrke korral ei piisa koondloenduri nullist.

## Tõendi piir

Eraldus kehtib otselingikatse kohta. Varasematel suunamise ja taastamise
katsetel on oma näidiskeskkond. Süsteemne pordipiirang ei määra sihtkoha
IP-aadressi ega päringute arvu. Ühenduste arvu mõõdab näidisserver.
Keelatud ühenduste loendurid puudutavad katsebaasi ja kaht kontrollteenust.
Protsessid kasutavad sama süsteemikasutajat. Ainuüksi 0700 ei eralda neid.
Katse ei anna hinnangut pilvevõrgule ega Productioni kaitsele ja ei kasuta
päris teenuste võtmeid, reklaame ega Google’i päringuid.
