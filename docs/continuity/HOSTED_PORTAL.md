# Selqiro — teadete kujunduse peatunud paigalduse jätk

12.12.2026 Europe/Tallinn. Raport kinnitab Maci main `3b8b444`, 43 läbitud
testi ja edukalt lõpetanud build-käsku. Build’i väljundite järelkontroll
peatus `EXTERNAL_INPUT_SYMLINK_REFUSED` juures enne push’i. Production on `3c92d96`.

## Üks järgmine käsk

Paki uus `selqiro-teadete-kujunduse-jatk-20261212.zip` Downloads-kausta ja käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teadete-kujunduse-jatk-20261212/jatka.py" --publish
```

Algse ZIP-i Downloads-kausta pole vaja; vajalikud täpsed muutmata abifailid
on uues pakis kaasas. Senine paigalduspäevik peab alles olema. Jätk loeb ja
lukustab selle, kuid kasutab kirjutamiseks eraldi uut päevikut.

43 testi ja algse tööüleandmise kontroll säilivad samade sisendite korral.
Üks uus build on vajalik, sest esimese ehituse väljundite räside salvestamine
jäi pooleli. Lubatud on ainult Next.js-i suhtelised lingid `.next/node_modules`
alt sama projekti eraldi kontrollitud sõltuvustesse. Muutunud sisend peatab.

Jätk saadab täpselt rakenduse commit’i `3b8b444` main-harusse. Selle runner’i
arendusharu ei ole uus rakenduse kandidaat. SQL-i ega Storage’i toiminguid pole.
Algset `selqiro-teadete-kujundus-20261212/uuenda.py` käsku ei korrata.

## Käivituse tulemus

Saada lõpus `SAADA SEE FAIL: <path>` real nimetatud uus JSON-raport. Finder
märgib täpselt sama faili. Kui raportit ei teki, saada kuvatud STOP-rida.

Seejärel `3b8b444` Ready / Production ning olemasoleva teate teine pisipilt,
galerii sulgemine/edasi-tagasi ja salvestusnupu loetavus arvutis ning telefonis.
Selle vastuvõtu järel jätkub oma ja jälgitavate profiilide Uudiste etapp.
