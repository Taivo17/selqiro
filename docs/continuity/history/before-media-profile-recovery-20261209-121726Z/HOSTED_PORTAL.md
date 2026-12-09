# Selqiro — V2 piltide ja avaliku profiili töökindlus

## Vastu võetud alus

`88f551859c8fc9d10247c48c0d520478202e2ec5`, puu
`3f95317dd8874e8eba2686fb3f54efe7eeae1d28`, 3286 lähtefaili.
09.12.2026 kell 12.46.20 Tallinn lõppenud Maci V1 sulgemise raport,
sama commit’i Ready / Production ning kasutaja viis tavakasutuse kinnitust
on vastu võetud. Vastuvõtukirje:
`docs/continuity/v1-retirement-accepted-20261209.json`.

V1 sulgemise uuendaja on lõpetatud. Seda ei korrata. Uus pakett parandab
V2 meedia kinni jäävaid ootamisi ning Garaaz avaliku profiili kuulutuste
päringut. Uus tutvustus, piltidega teated ja Uudised jäävad järgmise etapi
ettepanekuks.

## Üks uus käsk

Paki `selqiro-v2-piltide-ja-profiili-tookindlus-20261209.zip`
Downloads-kausta. Veendu, et samanimelises kaustas on `uuenda.py`.
Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-v2-piltide-ja-profiili-tookindlus-20261209/uuenda.py" --publish
```

Uuendaja kontrollib paketi räsi, tegelikku main-haru, täpset 88f5518 HEAD-i,
kogu tööpuud, indexit, olemasolevaid sõltuvusi ning kinnitatud remote’i.
Järgneb sama kandidaadi sihitud kontroll, handoff ja värske build.

Profiili SQL-parandus asendab ainult olemasoleva
`get_public_profile_marketplace_v2(text,uuid,integer,integer)` funktsiooni
keha. Värske eelkontroll peab sobitama lähtekeha, funktsiooni atribuudid ja
õigused ning vajalikud muutmata meedia abifunktsioonid. Üks kaitstud tehing
valib edaspidi lubatud kirjete lehekülje enne kaartide koostamist ja kasutab
praegust hallatud avatari. Uusi õigusi, andmeridade teisendust, pildifailide
kustutust ega Storage API muutmist ei lisata.

SQL-i saatmise kavatsus salvestatakse enne saatmist kestvasse päevikusse.
Kadunud vastus ei anna luba SQL-i uuesti pimesi käivitada. Rakendamise järel
nõutakse eraldi kontrollpäringut. Alles kontrollitud tulemuse järel tehakse
commit/push pealkirjaga `Bound media operations and repair public profile listings`.

STOP korral säilita sama jooksu raport ja päevik ning saada raport. Ära
käivita käsitsi apply.sql-i, ära muuda päevikut ega korda V1 sulgemise paketti.
Uus pakett kasutab olemasolevaid teenuseühendusi; sõltuvusi, Auth/SMTP
seadistust ja DNS-i ei muudeta. Raportisse ei lisata teenusetokeneid.

Saada lõpus `SAADA SEE FAIL` real nimetatud täpne JSON ja sama uue commit’i
Ready / Production kuvatõmmis. Ettevalmistatud lähtekood või kohalik test
üksi ei kinnita uut Maci/andmebaasi rakendumist ega deployment’i.

## Kasutuskatse pärast uut versiooni

1. Ava Garaaz avalik profiil. Kuulutuste osa peab laadima päris kuulutused;
   veateadet ei tohi asendada eksliku nulltulemusega. Ava üks kaart.
2. Kontrolli sama osa ka Milline Vedu ja Taivo Garaaz profiilis ning
   „Vaata kõiki” vaadet. Profiili praegune avatar peab olema kaartidel sama.
3. Vaheta ühe oma profiili pilti ja taustapilti. Kontrolli tulemust ka
   profiili uuesti avamisel. Tõrge peab jätma võimaluse tegevust jätkata.
4. Saada kahe oma testkonto vahel foto ning ava see saaja poolel.
   Ebaselge üleslaadimistulemus peab säilitama sama foto taastamise võimaluse;
   kindla keeldumise järel peab saama foto eemaldada ja uue valida.
5. Vaheta aktiivset profiili. Hiline eelmise profiili vastus ei tohi ilmuda
   uue profiili meediaks ega lubada selle nimel saatmist.

Need kasutuskatsed täiendavad kohalikke veasüstimise katseid. Need ei tõenda
kõigi seadmete, võrguolukordade ega kogu portaali veatust.

Täpne ulatus ja tõendipiir:
`docs/architecture/media-profile-reliability-20261209.md`.
