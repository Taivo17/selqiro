# Selqiro — piiratud andmebaasiõiguste parandus

## Kinnitatud alus

Praegu vastu võetud versioon on `daca1d1c7282481e0cb4ea0e508758500395f776`.
Meedia/profiili paranduse jätk, SQL-järelkontroll ja commit/push õnnestusid;
kasutaja kinnitas sama versiooni Ready / Production ning Garaaz kuulutuste
nähtavuse. Varem peatunud meediajooks on lõpetatud. Asukoha täpsustav raport
on vastu võetud; algset mahupiiri raportit ei muudeta ega kogurit korrata.

## Üks uus käsk

Paki `selqiro-oiguste-parandus-20261209.zip` Downloads-kausta. Seal peab
olema `selqiro-oiguste-parandus-20261209/uuenda.py`. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-oiguste-parandus-20261209/uuenda.py" --publish
```

Pakett kontrollib Maci täpset puhast main-alust, kogu 3320 failiga lähtepuud,
indexit, olemasolevaid sõltuvusi, kinnitatud remote’i ja projekti seost.
Paigaldatakse ainult selle paketi üle vaadatud SQL-, testi- ja dokumendifailid.
Sihitud testid, üleandmiskontroll ja värske build peavad õnnestuma.

SQL muudab üksnes anon/authenticated nelja haldusõigust tabelitel listings,
listing_images ja user_blocks ning postgres-loodud public-tabelite
vaikeõigustes. Säilivad DML, veeruõigused, writer/service_role, RLS,
funktsioonid ja andmed. Supabase’i sisemise administraatori vaikeõigused
jäävad samaks; selle rolli õigusi ega liikmesust pakett ei taotle.

Värske eelkontroll peab vastama üle vaadatud lepingule. Üks rakendamise
kavatsus salvestatakse kestvasse päevikusse enne SQL-i saatmist.
Õiguste muutus on ühes tehingus ja vajab sõltumatut järelkontrolli enne
commit/push’i. Kui vastus kaob, kontrollib jätkamine tulemust lugemisega;
teist rakendamiskatset automaatselt ei tehta. Tundmatu seis peatab.

Õnnestunud commit’i pealkiri: `Limit public table administration privileges`.
Lõpus prinditakse `SAADA SEE FAIL` koos täpse raportiteega ning valitakse
see JSON Finderis. Kui Finderi avamine ei õnnestu, jääb prinditud tee alles.
Saada see uus JSON ja sama commit’i Ready / Production kuvatõmmis.

STOP korral säilita pakett, raport ja päevik. Ära käivita käsitsi SQL-i,
muuda päevikut või korda vanu lõpetatud uuendajaid. Uut SQL-rakendust,
deployment’i ega portaali tegelikku toimimist ei loeta ettevalmistusega
kinnitatuks.

## Pärast uue versiooni valmimist

Kontrolli oma testkontodega olemasolevat kuulutuse avaldamist, avaliku
profiili kuulutusi ning blokeerimise ja blokeeringu eemaldamise toimimist.
Need on säilitatavate õiguste kasutusteed; uut kujundust selles paketis ei ole.
Automaatne SQL-järelkontroll kontrollib eemaldatud õiguste puudumist ning
säilitatavate õiguste täpset vastavust.

Järgmine arendusetapp on kokkulepitud riigisisene lähedusotsing. Valitud
riik jääb rangeks piiriks; näiteks Valga keskpunkt ei laienda tulemust
Lätti. PostGIS-i, asukohaandmeid ega otsingu kasutajaliidest see pakett ei muuda.

Täpne ulatus: `docs/architecture/table-privilege-hardening-20261209.md`.
