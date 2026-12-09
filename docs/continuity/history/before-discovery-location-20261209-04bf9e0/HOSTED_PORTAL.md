# Selqiro — peatunud õigusteparanduse jätk

## Kinnitatud seis

09.12.2026 kell 18.41 Tallinn peatunud õigusteparandus paigaldas oma 31 faili
ning läbis testid, üleandmiskontrolli ja build’i. Esimene andmebaasi eelkontroll
andis HTTP 400 / P0001: `table_privilege_repair_context_unrecognized`.
SQL-i rakendamisi oli **0**; uut commit’i ega push’i ei tehtud.

Raport tõendab failide/indexi kontrolli enne päringut. Ebaõnnestunud vastuse
järel uut kontrolli ei tehtud, seetõttu kontrollib jätk praeguse seisu uuesti.
Varem vastu võetud tootmisversioon on `daca1d1`.

## Üks uus käsk

Paki `selqiro-oiguste-jatk-20261209.zip` Downloads-kausta. Seal peab olema
`selqiro-oiguste-jatk-20261209/jatka.py`. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-oiguste-jatk-20261209/jatka.py" --publish
```

Kasuta seda uut jätkupaketti. Algset `uuenda.py` käsku ei korrata; vana
pakett, päevik, raport, testilogid ja build peavad säilima.

Jätk kontrollib algset peatunud päevikut, täpset main-alust, kogu lähtepuud,
Git-indexit, remote’i, protsesside lõppu, sõltuvusi, testilogisid ja kõiki
64 build’i artefakti. Õnnestunud testid/build võetakse arvesse alles pärast
värsket vastavuskontrolli. Uuendatud tööüleandmist kontrollitakse eraldi.

Parandus taastab varasema eduka Management API päringu keha, mis sisaldab
ainult `query`. SQL-i `BEGIN READ ONLY`, postgres/andmebaasi/versiooni ning
kõik õiguste kaitsed jäävad muutmata. Raport ei näita, milline ühenduse
konteksti üksik tingimus nurjus; uut konteksti ei eeldata õigeks.

Alles värske õige eelseis lubab sama algse piiratud õigustemuutuse:
anon/authenticated neli haldusõigust kolmel tabelil ja postgres/public
vaikeõigustes. Muutmiskavatsus salvestatakse enne ühte saatmist; sõltumatu
SQL-järelkontroll on nõutav enne commit/push’i. Ebaselget kirjutust ei korrata.
Rakenduse DML/veeru-/writer-õigused, andmed ja senised SQL-kaitsed säilivad.

Commit’i pealkiri: `Limit public table administration privileges`.
Lõpus prindib skript `SAADA SEE FAIL` koos selle jooksu täpse JSON-raportiteega
ja proovib valida sama faili Finderis. Kui Finder ei avane, kasuta prinditud
teed. Saada uus JSON ja sama commit’i Ready / Production kuvatõmmis.

STOP korral säilita mõlemad paketid, raportid ja päevikud ning saada uus
raport. Käsitsi SQL-i, päeviku muutmist ega vana uuendaja kordamist ei vajata.

## Pärast rakendumist

Kontrolli oma testkontodega kuulutuse avaldamist, avaliku profiili kuulutusi
ning blokeerimist ja blokeeringu eemaldamist. Need kasutusteed peavad säilima.
Järgmine arendus on riigi piiresse jääv lähedusotsing; seda jätkupakett veel
ei rakenda.

Täpne jätkamise leping: `docs/architecture/table-privilege-recovery-20261209.md`.
