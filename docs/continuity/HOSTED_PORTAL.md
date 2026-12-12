# Selqiro — piltidega teated on ette valmistatud

12.12.2026 Europe/Tallinn. Paigaldatud ja vastu võetud versioon on
`main 22a9e04f7ce51d81cfaa0fe457c567945ac03148`,
puu `721043a84053fc0f846d70b8f876ae5e88da1b9c`,
parent `1dacd60d804ad59947a2abb4ccc723617a03bd96`.
Portaal: <https://selqiro.vercel.app>.

## Uus ettevalmistus: piltidega teated

Tööharu `work/profiili-teated-20261212` lisab Minu alasse päris teadete
koostamise, kuni 10 fotot, mustandid, avaldamise, muutmise ja kustutamise.
Avaliku profiili **Värske info** kasutab sama avalikku kaarti, mida saab
hiljem kasutada Uudistes. Esialgu kuvatakse kolm teadet ning vanemad
piiratud lehekülgedena. Uudiste koondvoogu see väljalase veel ei ava.

Uus paigalduspakk on `selqiro-profiili-teated-20261212.zip`. Alus on ülal
nimetatud vastu võetud main-puu. Kohalik teostus, testid ja build on
ettevalmistuse tõendid; uut live-SQL paigaldust, Ready / Production
väljalaset ja kasutaja teatekatset pole veel kinnitatud. Täpne uus tõend:
`proofs/profile-announcements-20261212/verification.json`.

12.12 täpsustatud Uudiste reegel: aktiivse profiili **enda avaldatud sisu
ja jälgitavate profiilide sisu**. Mustandid jäävad Minu alasse; enda
jälgimist ega duplikaatkaarte ei lisata. Otsus ja esimese teadete väljalaske
leping: `docs/architecture/profile-announcements-and-own-news-20261212.md`.

## Vastu võetud jälgimise paigaldus ja tegelik kasutus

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
selle varasema vastuvõtu dokumentatsiooni.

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

## 12.12 kell 13.02: teadete paigaldus peatus eelkontrollis

Uus Maci raport kinnitas 82 testi, tööüleandmise kontrolli ja build'i.
Üks ainult lugemise `database_preflight` väljus koodiga 1 pärast 7,571 sekundit.
Raportis olev `stopped_at=build` on viimase etapi silt: build ise läbis.
`database_apply_count=0`, commit puudub ja push ei käivitunud. CLI väljundist
ei säilinud tuvastatavat SQLSTATE'i ega eranditunnust; konkreetset põhjust ei
saa selle raporti järgi nimetada. GitHubi main on endiselt `22a9e04`.

Täpsed seosed on failis
`profile-announcements-preflight-stopped-20261212.json`. Järgmine käsk on
eraldi **ainult lugemise diagnostika**
`selqiro-profiili-teadete-eelkontroll-20261212/loe_seis.py`.
See säilitab algse paigaldaja, päeviku, lähtekoodi, sõltuvused ja build'i;
kontrollib nende seoseid ning teeb kõige rohkem ühe päringu. Käsu kordamisel
antakse tagasi sama raport. Eelkontrolli õigused ja kataloogiseis kuvatakse
eraldi; ainult diagnostika tulemus ei tõenda paigaldust.

Diagnoosi järel saab jätkata täpselt seotud paigaldust, kasutades säilinud
teste/buildi. Uut rakenduse testi- või buildiringi praegune tõrge ei põhjenda.
Seejärel võetakse vastu uue raportiga sama commit'i Ready / Production.
Arvutis ja telefonis kontrollitakse kahe fotoga avaldamist, mustandist
jätkamist, muutmist/kustutamist ning aktiivsete profiilide eraldatust.

Pärast teadete vastuvõttu tuleb **päris Uudised** aktiivse profiili enda
ja tema valitud jälgitavate profiilide avalikust sisust. Täpne järjekord
on `PRODUCT_WORK_QUEUE.md`.

Varasem jälgimise paigaldaja, SQL ja kataloogidiagnostika on lõpetatud.
Neid ei käivitata uuesti ega küsita sama katset või luba uuesti. Säilivad
väljastatud paketid, päevikud ja ajaloolised kontrollid. Varasemad profiili,
asukoha, fotode, mustandite ja avaldamisaja vastuvõtud jäävad kehtima oma
senises tõendiulatuses.
