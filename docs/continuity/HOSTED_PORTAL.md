# Selqiro — V2 jälgimine on vastu võetud

12.12.2026 Europe/Tallinn. Paigaldatud ja vastu võetud versioon on
`main 22a9e04f7ce51d81cfaa0fe457c567945ac03148`,
puu `721043a84053fc0f846d70b8f876ae5e88da1b9c`,
parent `1dacd60d804ad59947a2abb4ccc723617a03bd96`.
Portaal: <https://selqiro.vercel.app>.

## Paigaldus ja tegelik kasutus

Maci raport lõppes **12.12 kell 11:41:49 Tallinna aja järgi** olekuga
`complete`. Raporti manifest, SQL-failid ja lähtepuu vastavad väljastatud
paketile. Värske GitHubi lugemine kinnitab sama main-commit'i ja puud.
Verceli commit-status on `success`; kasutaja kuvatõmmisel on sama
`22a9e04` **Ready 41s / Production**.

Kasutaja kinnitas ja lisas töölaua kuvatõmmised:

- Taivo Garaaz saab Jaani Poe jälgimist alustada ja lõpetada.
- Milline Vedu jälgimisvalik jääb eraldi: see profiil Jaani Poodi ei jälgi.
- Taivo Garaazi profiilile tagasi vahetades on tema jälgimine alles.
- Telefonis saab jälgimist alustada ja lõpetada. See on kasutaja sõnaselge
  katsekinnitus; eraldi telefoni kuvatõmmist ei antud.

Täpsed failiräsid, paigalduse seosed ja tõendipiirid:
[`profile-following-accepted-20261212.json`](profile-following-accepted-20261212.json).
Tööharu `work/v1-jalgimise-korrastus-20261212` ja
[PR #10](https://github.com/Taivo17/selqiro/pull/10) koondavad teostuse ning
selle vastuvõtu dokumentatsiooni. Käesolev jätk muudab dokumente.

## Mis on paigaldatud

Avaliku profiili **Jälgi / Lõpeta jälgimine** kuulub kasutaja aktiivsele
profiilile. Server kontrollib konto ja identiteedi omandit, profiilide
saadavust ning mõlemapoolseid blokeeringuid. Kirjutus saadab selge soovitud
oleku ja revisjoni; ebaselge vastus lahendatakse eraldi kontrolllugemisega.
Konto, profiili või tokeni vahetus lõpetab vana kliendiseansi.

Paigaldus tegi ühe SQL-kirjutuskatse. Täpne eelkontroll, muudatuse kinnitus
ning **eraldi ainult lugemise järelpäring** kinnitasid uue lepingu ja vana
jälgimisligipääsu sulgemise enne commit/pushi. Suleti neli vana jälgimise
RPC-d ja `store_follows` tabeli/veergude API õigused. Pärandtabel, selle read
ja vajalikud halduslugejad säilivad; vanu seoseid ei võetud vaikimisi V2
jälgimisteks üle.

Kümme kasutuseta V1 rakenduse lähtefaili ja üks vana testifail eemaldati.
See lõpetab kontrollitud jälgimistee ülemineku. Kogu andmebaasi või kõigi
V1-jäänuste puudumist sellest ei järeldata. Tehniline leping:
`docs/architecture/profile-following-v2-20261212.md`.

## Kontrollide seos

| Tõend | Tulemus ja piir |
| --- | --- |
| Värske Maci jooks | 106/106 rakenduse testi, üleandmise kontroll ja Next.js16.4.6 build läbisid; 68 oodatud teed ja 73 buildi kontrollfaili. Commit ja push kinnitatud. |
| SQL-paigaldus | Kolm päringut: preflight → üks apply → eraldi read-only verify. Järelkontroll kinnitab uut lepingut ja vana ligipääsu sulgemist. |
| GitHub / Vercel | Main-puu kattub kontrollitud paketiga; Verceli commit-status success. Ready / Production kinnitub kasutaja sama commit'i kuvatõmmisel. |
| Tegelik portaali põhivoog | Arvutis alustamine/lõpetamine ja profiilide eraldatus; telefonis mõlemad tegevused kasutaja kinnituse järgi. |
| Varasemad kohalikud testid | 106 rakenduse, 43 päris kohaliku PostgreSQL17.6 ning 26 paigaldaja/paketi katset läbisid. Need on eraldi ettevalmistuse tõendid. |
| Varasem brauseriautomaatika | Chromium puudus ja 0 juhtu jooksis. Ajaloolist tulemust ei muudeta hilisema käsitsi katse põhjal. |

Algne muutmata kontrolltõend on
`proofs/profile-following-v2-20261212/verification.json`.
Maci raport ise märkis Verceli ja brauseri kontrollimata; need võeti vastu
ülalkirjeldatud eraldi tõenditega. Uut lehe värskendamise, välja-/sisselogimise,
blokeeringu, võrgukatkestuse ega suure koormuse pärisportaali katset sellest
vastuvõtust ei järeldata. Nende kohalike testide tõendiulatus säilib eraldi.

## Järgmine töö: piltidega teated

Tutvustus jääb tekstipõhiseks. Värske info ja piltidega töönäited kuuluvad
teadetesse. Järgmine teostus hõlmab aktiivse profiili omaniku teadete
koostamist ja avaldamist ning avalikul profiilil uusim-ees piiratud
lehekülgi. Olemasoleva teate- ja pilditee sobivus kontrollitakse enne uue
kirjutuslepingu lisamist; vanu tootenäiteid automaatselt teadeteks ei muudeta.

Pärast teadete valmimist tuleb **päris Uudised** ainult kasutaja valitud
jälgitavate profiilide sisust. Täpne järjekord on `PRODUCT_WORK_QUEUE.md`;
sisude otsus `docs/architecture/profile-content-decision-20261211.md`.

Jälgimise paigaldaja, SQL ja varasem kataloogidiagnostika on lõpetatud.
Neid ei käivitata uuesti ega küsita sama katset või luba uuesti. Säilivad
väljastatud paketid, päevikud ja ajaloolised kontrollid. Varasemad profiili,
asukoha, fotode, mustandite ja avaldamisaja vastuvõtud jäävad kehtima oma
senises tõendiulatuses.
