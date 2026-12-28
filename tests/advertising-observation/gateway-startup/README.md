# Turvalüüsi rollide õigused käivitamisel

Kontrolli, kas vahendaja, ühenduse avaja, lüüs ja analüsaator saavad juba enne
enda filtrite paigaldamist lugeda näidisvõtit või katseandmeid või ühenduda
töötava PostgreSQL-iga. Katse töötab ühe välisvõrguta konteineri sees.
Selles pole portaali lähtekoodi, teenusevõtmeid, päris reklaame ega veebilehti.

## Mis töötab?

| Roll | UID ja GID | Kaitse pärast käivituskontrolli |
| --- | --- | --- |
| Vahendaja | 12001 | Vahendaja seccomp-filter |
| Ühenduse avaja | 12002 | Algne Landlocki ja seccomp-i käivitaja, Node'i failiload |
| Lüüs | 12003 | Lüüsiprotsessi seccomp-filter |
| Analüsaator | 12004 | Võrguta analüsaatori piirangud |
| Näidisvõtme omanik | 12010 | Ajutine võti õigustega 0600 privaatses kaustas |
| Katseandmebaasi omanik | 1000 | PostgreSQL 17, privaatne Unix-pesa, TCP kuulamine suletud |

Docker määrab iga rolli kasutaja ja rühma enne esimese programmi käivitust.
Puudub õiguste vahetus konteineris. Rollide kataloogid kuuluvad konteinertõmmise
juurkasutajale ja on loetavad üksnes vastavale rühmale. Koostamine toimub enne
katset. Käivitamisel on failisüsteem ainult lugemiseks ja ajutised andmed mälus.

1. Kahe eri omaniku kontroll tõendab, et võti töötab ja teenindav andmebaas
   vastab just privaatse pesa kaudu. Samuti kontrollitakse, et kumbki omanik
   ei saa lugeda teise privaatset faili.
2. Rolli esimene programm kontrollib tegelikku, kehtivat ja salvestatud
   kasutaja- ning rühmatunnust, lisarühmi, lisavolituste puudumist ning
   failideskriptoreid üle 2. Ta loeb enda kontrollfaili. Ülejäänud kolme rolli
   tööfailidele peab juurdepääs olema keelatud.
3. Enne rolli filtrit peavad võtme, andmekausta ja PG_VERSION-i avamine ning
   Unix-pesaga ühendumine kõik tagastama EACCES. Puuduv ressurss, keeld juba
   pesa loomisel, ühenduse tõrge või ajapiir ei sobi tõendiks.
4. Sama protsess jätkab execve abil puhta keskkonnaga. Node kasutab muutmata
   kaitseprogramme versioonist 9159529. Pärast lukustamist nõutakse Unix-pesa
   loomisel EPERM-i ning faili avamisel EPERM-i või avaja Node'i keeldu
   ERR_ACCESS_DENIED. Avaja kontrollib lisaks Landlocki keeldu kohaliku TCP
   pordi 5432 korral. Port ei ole kuulaja ja sellel katsel puudub liiklusloendur.
5. Omanikud kontrollivad ligipääsu pärast iga rolli uuesti. PostgreSQL-i
   ühenduslogi peab mõõtma täpselt kaheksat omaniku ühendust. Ebaõnnestumisel
   katkestab skript töö ja proovib eemaldada ainult oma ajutise konteineri.

## Käivitamine ja vastuvõtt

Vaja on puhta tööpuuga katseharu, Dockerit ja Linuxi x86-64 keskkonda,
mis toetab Landlocki võrguõigusi ning seccomp-i. Tõmmise ehitamine vajab
võrku. Katsekonteiner käivitub ilma välisvõrguta. Käsk hoidla juurkaustas

```bash
bash tests/advertising-observation/gateway-startup/container.sh
```

Kontrolli logis sama commit'i, tõmmise tunnust, nelja eri ROLE_PASS-rida,
kaheksat edukat kontrolli mõlema omaniku kohta, nulli lisandunud ühendust
ja STARTUP_PASS-rida koos konteineri eemaldamise kinnitusega. Veakood 31
näitab vale kasutajat, 41–43 ootamatut failipääsu või vealiiki, 49 ootamatut
ühenduse tulemust, 61 omaniku kontrolli tõrget ja 81 puuduva Landlocki toe
või selle tuvastamise tõrget. Kaitseid ei jäeta tõrke korral vahele.

## Tõendi piir

Rollid käivitatakse järjestikku. Mõõtmine algab esimese kontrollprogrammi
alguses. Tuuma ja dünaamilise laaduri tööd enne main-funktsiooni eraldi
ei mõõdeta. Kasutatakse rollide tegelikke kaitsefiltreid ja eraldi
katseprogrammi. Terviklikku eri kasutajatega vanem- ja alamprotsesside
töövoogu, loavahetust ning ühenduse üleandmist siin ei käivitata.
Varasema [13 katse](../gateway-split/README.md) tulemused kehtivad seal
kirjeldatud sama kasutajaga töövoo kohta. Käesolev katse ei kinnita
pilvevõrgu ega Productioni eraldatust.
