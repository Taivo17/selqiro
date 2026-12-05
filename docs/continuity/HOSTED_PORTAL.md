# Selqiro — avalike piltide konto kontroll, r2

Seis: 05.12.2026 Europe/Tallinn. Kinnitatud tootmisalus on `3631bab`.
Esimene pakett peatus kell 17:31:50 enne lähtefailide muutmist, build’i, SQL-i
rakendamist ja commit/push’i. Selle raport on vastu võetud; vana paketti ei korrata.
R2 parandab olemasoleva õiguse oodatud kirjeldust, mitte tootmise õigusi.
Täpne seis: `CURRENT_STATE.json`.

Paki Downloads-kaustas lahti `selqiro-avalike-piltide-konto-kontroll-20261205-r2.zip` ja käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avalike-piltide-konto-kontroll-20261205-r2/uuenda.py" --publish
```

Uuendaja kontrollib projekti `/Users/taivo/selqiro`, Giti lähteolekut ja pilve
täpset kataloogi. Täieliku vastavuse järel rakendab lähtefailid, kontrollib
üleandmist/build’i, asendab ühes tehingus kolm funktsiooni, kinnitab tulemust
eraldi lugemisega ning teeb commit/push’i. SQL, Git ja deployment on eri etapid.

Saada sama käivituse `SAADA SEE FAIL` järel näidatud uus JSON-raport ka STOP-i
korral. Uus diagnostika näitab konkreetseid erinevaid kontrolle, funktsioone,
õigusi, veerge või võtmeid. Tundmatut olekut ei võeta automaatselt aluseks.
Ebaselget SQL-katset ei korrata; olemasoleva raporti korral alusta selle lugemisest.
Vana pakett, varasemad raportid ja päevikud säilivad.

Pärast eduka raporti vastuvõttu kontrolli uue commit’i Ready / Production seisu
ja sama olemasoleva kümne pildiga teenuse avalikku vaadet. CDN 300 s säilib.
Konto sulgemist, sisu või fotode kustutamist see parandus ei tee.
