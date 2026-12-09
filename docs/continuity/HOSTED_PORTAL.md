# Selqiro — peatunud meedia ja profiili paranduse jätkamine

## Tegelik seis

V1 sulgemise `88f551859c8fc9d10247c48c0d520478202e2ec5` ja sama commit’i
Ready / Production on vastu võetud. Kasutaja kinnitas sisselogimise,
profiili-/taustapildi vahetuse ning sõnumifoto saatmise ja vastuvõtmise.

Järgmine meedia ja avaliku profiili paranduse jooks peatus 09.12.2026
kell 14.17 Tallinn andmebaasi eelkontrollis. Macis paigaldati 46 faili,
161 testi, handoff ja build läbisid. HEAD jäi `88f5518`, index jäi muutmata
ning stage/commit/push’i ei toimunud. SQL-i rakendamisi oli 0. Täielik HTTP
400 vastus ei andnud usaldatud andmebaasikviitungit; vea teksti ega SQLSTATE’i
raportis ei ole. Täpne vastuvõtt:
`docs/continuity/media-profile-stopped-accepted-20261209.json`.

Vana paketi kaitse ootas ühe muutmata meedia abifunktsiooni aegunud
määratlust. Hilisem vastu võetud parandus oli seda funktsiooni juba
täiendanud. See lepinguviga on lähtekoodi ja eraldatud PostgreSQL-i
katsega kinnitatud; just selle vea esinemist live-eelkontrollis ei saa
raportist kinnitada. Jätkupakett kontrollib tegelikku kataloogi uuesti
ning aktsepteerib ainult täpset üle vaadatud hilisemat määratlust.

## Üks uus käsk

Säilita eelmine pakett, tema raport ja päevik. Paki uus
`selqiro-v2-piltide-ja-profiili-jatk-20261209.zip` Downloads-kausta.
Samanimelises uues kaustas peab olema `jatka.py`. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-v2-piltide-ja-profiili-jatk-20261209/jatka.py" --publish
```

Jätk kontrollib algse paketi, peatunud jooksu, main-haru, täpse `88f5518`
HEAD-i, poolelioleva tööpuu ja indexi, olemasolevate sõltuvuste ning
kinnitatud remote’i vastavust. Varasem rakenduse/build’i tõend jääb
seotuks oma algsete sisenditega; selle kasutamine vajab samade sisendite
ja ehitusartefaktide värsket kontrolli. Vana päevikut ei kirjutata ümber.
Jätkupakett lisab oma päeviku ning parandatud SQL-i kontrolli tõendi.

SQL-parandus asendab endiselt ainult
`get_public_profile_marketplace_v2(text,uuid,integer,integer)` keha.
Praegune hallatud avatar leitakse ühe korra ning lubatud kirjete lehekülg
valitakse enne kaartide koostamist. Meedia abifunktsiooni ennast, õigusi,
andmeridu ega Storage’it ei muudeta. Iga ootamatu määratlus või õigus peatab
jätkamise; vana või tundmatut abifunktsiooni ei lisata lubatud erandiks.

Enne ühte SQL-i saatmist salvestatakse kavatsus kestvasse jätkamispäevikusse.
Rakendamise järel nõutakse sõltumatut kontrollpäringut. Kadunud või
ebaselge vastus lubab tulemuse kontrolli, mitte sama kirjutuse pimedat
kordamist. Alles kontrollitud tulemuse järel tehakse commit/push
pealkirjaga `Bound media operations and repair public profile listings`.

STOP korral säilita mõlema jooksu failid ja saada uue jooksu raport.
Ära muuda päevikuid ega käivita käsitsi `apply.sql`-i või vana uuendajat.
Sõltuvusi, Auth/SMTP seadistust ja DNS-i selles jätkus ei muudeta.

Saada lõpus `SAADA SEE FAIL` real nimetatud täpne uus JSON ja sama uue
commit’i Ready / Production kuvatõmmis. Lokaalne ettevalmistus, vana
edukas build ja uus SQL-i eelkontroll ei ole eraldi võttes uue deployment’i
tõend.

## Kasutuskatse pärast uut versiooni

1. Ava Garaaz avalik profiil. Kuulutuste osa peab laadima päris kuulutused;
   veateadet ei tohi asendada eksliku nulltulemusega. Ava üks kaart.
2. Kontrolli sama osa ka Milline Vedu ja Taivo Garaaz profiilis ning
   „Vaata kõiki” vaadet. Profiili praegune avatar peab olema kaartidel sama.
3. Vaheta ühe oma profiili pilti ja taustapilti ning ava profiil uuesti.
4. Saada kahe oma testkonto vahel foto ning ava see saaja poolel.
5. Vaheta aktiivset profiili. Hiline eelmise profiili vastus ei tohi ilmuda
   uue profiili meediaks ega lubada selle nimel saatmist.

Kohalikud veasüstimise katsed kontrollivad eraldi tähtaja lõppemist,
kindlat keeldumist ja ebaselge kirjutuse taastamist. Tavakasutuse katse ei
tõenda kõigi seadmete, võrguolukordade ega kogu portaali veatust.

Valikuline tutvustus, piltidega teated ja Uudised jäävad järgmise etapi
ettepanekuks. Esmalt lõpetatakse käesoleva töökindluse paranduse vastuvõtt.

Täpne jätkamise ulatus:
`docs/architecture/media-profile-reliability-recovery-20261209.md`.
