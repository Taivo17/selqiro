# Turvalüüsi otselingi ja ümbersuunamise katse välisvõrguta konteineris

Selle katse eesmärk on mõõta, kas ühe otselingi luba annab täpselt ühe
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

## Ohtlik ümbersuunamine

Katse kasutab sama privaatset PostgreSQL-i pesa, sama konteineriseadistust ja
eraldi kaitstud protsesse iga etapi jaoks. Kõik aadressid, ohuhinnangud ja
reklaamid on näidisandmed. Katsejuht jääb väljastajaks. Ühenduse avajale
ei edastata reklaami ega sihtlinki.

Esimese ühenduse loomisel seob näidisserver vaatleja TCP-kliendi pordiga
enne TLS-i algust. Server kinnitab pärast vastuse saatmist, et sellel
ühendusel anti vastus 302 suunaga `/offer` → `/final`. Ainult õigeaegne
kinnitus koos sama loaga saab algatada ühe jäljendatud ohukontrolli.
Suunamisele järgnev päring vajab oma luba ja uut kaitstud protsessi.

| Katse | Päringuid algsele lehele | Päringuid lõpplehele | Seis pärast taaskäivitust |
| --- | ---: | ---: | --- |
| Eraldi ohutu võrdlus | 1 | 1 | Taaskäivitust pole |
| Oht kohe | 1 | 0 | Blokeeritud |
| Oht viimasel loalugemisel enne ühendamist | 1 | 0 | Blokeeritud |
| Ohukirje salvestus ebaõnnestub kummalgi hetkel | 1 kummaski | 0 kummaski | Mõlemad blokeeritud |

Igal katsel on oma näidisserver ja värske baas. Eraldi ohutu võrdlus
tõendab, et lõppleht on teenindatav ja loendur registreerib päringu.
Ohu korral peab ka kõigi TCP-ühenduste arv jääma üheks. Hilise hoiatuse
korral peab juba antud jätkuluba olema kasutamatu. Vea katses tõendab
tehingu tagasipööramisest sõltumatu loendur üht kirjutuskatset.
Kinnitatud ohu põhjus on `threat`, pooleli jäänud salvestusel `unverified`.

Väljastaja eelarvetoimingute jaoks avatud iga kliendi puhul peab PostgreSQL-i
vastuvõtuloendur suurenema täpselt ühe võrra. Neid ühendusi arvestatakse
eraldi. Ükski muu ühendus ei tohi katsebaasi ega kontrollteenusteni jõuda.

Enne taaskäivitust on lüüsiprotsessid lõppenud, ajutine broneering eemaldatud
ja lähtereklaami heakskiit kehtiv. Katse kontrollib nii suunamise keelu
kehtivust kui ka halduri vaadet. PostgreSQL peatatakse ning käivitatakse
sama andmekaustaga. Klastri tunnus peab säilima ja käivitusaeg muutuma.
Mõlemal lugemisel alustab uus halduriprotsess ainult katsebaasi pesa ja
näidisseansi andmetega. Sama juhtum peab olema leitav ning teise profiili
eest varjatud. Kontrollitakse ka kirje püsimist, ligipääsukeeldu ja
päringute arvu. Automaatselt järelkontrolli ega vabastamist ei algatata.

## Halduri eraldi kinnitus ja ühenduse katkemine

Neli eraldi katset alustavad sama ohtliku 302 suunamisega. Pärast esimest
andmebaasi taaskäivitust simuleeritakse ainult korduskatse ooteaja ja
hoiatuse aegumist. Pelgalt ooteaja möödumisel peab kehtiv hoiatus
järelkontrolli endiselt takistama. Üks sõltumatu näidiskontroll ei leia
ohtu. Blokeering, sama juhtumi seos ja sihtaadressi kasutamise keeld
peavad säilima. Reklaami sisu heakskiit peab samuti säilima.

Katse kasutab haldurivaate tegelikku olekuhaldurit ja katsebaasi.
Vahelehe salvestusruumi asendab mälus hoitav andmekogu. Katse kontrollib
loobumist, vana kinnituse kordamist, õigusteta kasutaja katset ja halduri
õiguse peatamist. Seejärel kinnitab aktiivne haldur eraldi. Topeltklõps
peab jõudma serverisse ühe käsuna.

| Katse | Vaate esimene tulemus | Pärast uut käivitust |
| --- | --- | --- |
| Tavaline kinnitus | Kinnitatud | Blokeering puudub, üks kinnituskirje |
| Katsebaasi ühendus suletakse enne COMMIT-i | Tulemus teadmata | Kinnituskirje puudub, blokeering püsib |
| Ühendus suletakse pärast COMMIT-i ja vastus jäetakse edastamata | Tulemus teadmata | Algse toimingu kirje tõendab eemaldamist |
| Haldurivaatele jäetakse edukas serverivastus edastamata | Tulemus teadmata | Algse toimingu kirje tõendab eemaldamist |

Mõlemal andmebaasi katkestusel on kustutamine ja kinnituskirje lisamine
tehingus juba tehtud. Igal katsel taaskäivitatakse sama PostgreSQL uuesti.
Katkestuse järel taastab uus vaate olekuhaldur poolelioleva toimingu.
Tulemuse vaatamine kasutab ainult lugemist. Puuduv kinnitus jätab tulemuse
lahtiseks. Eraldi kontrollitakse, kas blokeering on tegelikult alles.
Uut järelkontrolli ega eemaldamiskatset ei tehta. Ohtliku lõpplehe päringute
arv peab lõpuni jääma nulliks. Blokeeringu eemaldamine ei avalda reklaami.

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

Kontrolli kaht `Split results`, viit `Redirect results` ja nelja `Confirmation results` rida,
13 läbitud katset ja märget
`DISPOSABLE_STATE_REMOVED`. Katkestuskood 81 tähendab, et vajalikku
Landlocki tuge ei õnnestunud tuvastada. Koode 70 ja 86 oodatakse üksnes
puuduva kaitse katsetes. Kontrolli tõrke korral ei piisa koondloenduri nullist.

## Tõendi piir

Katse hõlmab otselinki ja ühte sama päritoluga HTTP 302 suunamist.
Teisi suunamisahelaid ega avalikke sihtkohti ei avata. Süsteemne pordipiirang ei määra sihtkoha
IP-aadressi ega päringute arvu. Ühenduste arvu mõõdab näidisserver.
Keelatud ühenduste loendurid puudutavad katsebaasi ja kaht kontrollteenust.
Protsessid kasutavad sama süsteemikasutajat. Ainuüksi 0700 ei eralda neid.
Katse ei anna hinnangut pilvevõrgule ega Productioni kaitsele ja ei kasuta
päris teenuste võtmeid, reklaame ega Google’i päringuid.
