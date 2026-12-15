# Selqiro — Uudiste paigaldus ja tegelik kasutuskontroll

Seis: 15.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`.

## Kinnitatud alus

Minu ala lühivaated ja kustutamine `6f10bd2` on paigaldatud ning kasutaja
poolt töölaual kinnitatud. Verceli sama commit on Ready / Production.
Pildihoolduse koondpäringu eraldi SQL-parandus lõpetati 14.12 kell 23:51
Tallinna aja järgi. Selle raport, sõltumatu järelkontroll ja kolme aktiivse
profiili edukas sisemine koondarvutus on vastu võetud; rakendus jäi samaks.

Taastatud paranduse lähtekood ja minimeeritud vastuvõtt on salvestatud
`e02cd3c` / [PR #17](https://github.com/Taivo17/selqiro/pull/17).
Sama paranduskäsku ega varasemaid Minu ala ja teadete paigaldajaid ei korrata.
Taastamise täpne piir on `proofs/photo-cleanup-summary-20261214/recovery-20261215.json`.

## Uus Uudiste kandidaat

`work/uudised-20261215` ühendab aktiivse profiili enda ja tema jälgitavate
profiilide avalikud tavakuulutused, hobusepakkumised ja teated. Üks avaldaja
saab ühe ploki, kuni neli kuulutuse eelvaadet ja eraldi teate. Teised sama
konto profiilid ei lisandu vaikimisi. Teenuste ja töö sündmusleping lisandub
hiljem; nende olemasolevad vaated ja haldus säilivad.

Algvaade katab fikseeritud seitset päeva. Vanemad perioodid ja ühe avaldaja
kogu selle perioodi sisu avanevad piiratud lehekülgedena. Uus postitus
lisandub teadliku värskendamisega. Muudetud või ligipääsmatu sisu kontrollitakse
iga lugemise ajal uuesti; mustandid ei ilmu. Detailist naasmine loeb uuesti
sama vaate ja lehekülje, salvestamata sisu või autentimist brauserimällu.

Tõendid: `proofs/profile-news-20261215/verification.json`. Kohalik build ja
native PostgreSQL-katsed ei tõenda hosted SQL-paigaldust ega uut Productioni.

## Üks uus paigalduskäsk

Laadi vestluses antud `selqiro-uudised-20261215.zip` alla ja paki lahti
Downloads-kausta. Tavapärases Selqiro projekti Terminalis käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-uudised-20261215/uuenda.py" --publish
```

Pakett seob täpse GitHubi kandidaadi commit'i ja lähtepuu. Paigaldaja loeb
enne kirjutamist tegeliku main-haru, HEAD-i, tööpuu/indexi ja kinnitatud
remote'i; lähtealus peab olema puhas `6f10bd2`. Ta toob selle sama kandidaadi,
käivitab 50 sihitud rakenduse testi, handoff-kontrolli ja värske build'i.

Seejärel kontrollib ta olemasolevate sõltuvuste ning uue andmebaasiosa
täpset kataloogi, teeb kõige rohkem ühe paigalduspäringu ja kinnitab tulemuse
eraldi ainult lugemise päringuga. Alles siis saadetakse sama commit main'i.
Uus SQL lisab avaldamisviited, ajutised isiklikud vaated ning lugejad;
olemasolevaid kuulutusi, pilte ega nende avaldamispäevikuid ümber ei kirjutata.

Uudiste draft-PR on ülevaatamiseks. Selle ühendamine enne paigaldajat muudaks
paigaldaja nõutavat lähteversiooni. Varasemad ZIP-id ja päevikud jäävad alles.
Ebaselget SQL-kirjutust, build'i ega push'i automaatselt ei korrata.

## Saada täpne tulemus

Käsu lõpus näidatakse `SAADA SEE FAIL: <täpne JSON-fail>` ja valitakse sama
fail Finderis. Saada see raport vestlusse. Kui raportit ei teki, saada
kuvatud STOP-rida. Sama lõpetatud käsu kordamine tagastab varasema raporti,
käivitamata uut paigaldust ega teste.

Pärast sama commit'i Ready / Production kinnitust kontrolli:

1. Uudised näitab aktiivse profiili enda ning tema jälgitavate avalikku sisu.
2. Taivo Garaazi ja Milline Vedu vahel vahetades vahetub oma/jälgitavate sisu ulatus.
3. „Vaata kõiki selle perioodi kuulutusi”, vanem periood ja detailist tagasitee hoiavad õiget vaadet.
4. Teate pikem tekst ning pisipildist galerii avanevad ka Uudistes.
5. Uus postitus tuleb „Näita uusi” kaudu ning sama põhitee töötab telefonis.

Brauseri automaatkatse jäi arenduskeskkonna puuduva Chromiumi ja allalaadimise
HTTP 403 tõttu käivitamata. Siin kirjeldatud päris kasutus on järgmine tõend.

## Alles olev pildihoolduse järjekord

`pending=3 / blocked=1` koos eduka `HTTP 200 / no_work` tulemusega on eraldi
järjekorra seis. Need pole tõend kolme vana aegunud kuulutuse kohta.
Kasutaja kustutab vana testisisu ise; vana sisu migratsiooni ega masskustutust
ei tehta. Täpne klassifikatsioon jääb avamiseelseks piiratud tööks:
`../architecture/photo-maintenance-backlog-20261214.md`.
