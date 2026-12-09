# Selqiro — asukohaotsingu paranduse jätk

09.12.2026 kell 21:05 tehtud lugemiskontroll õnnestus. See kinnitas
paigalduseelse kataloogi, uute otsinguobjektide puudumise ja Supabase’i
WARN-seadistuse, mille varasem eelkontroll tagasi lükkas.

21:26 kohe peatunud jätkupaketi käivitusviga on parandatud:
varasem diagnostika kasutab `diagnostic.lock`, kaks paigalduspäevikut
`update.lock`. Vale nimega faili otsimine peatas enne uue päeviku loomist.
Uus pakett kontrollib õiget faili igas lukukontrollis. Kui eelmise kohe
peatunud paketi juurde on siiski loodud päevik, peatub ka see jätk ning
säilitab selle; uut kirjutamiskatset ei alustata selle teadmata seisu kõrval.

## Üks käsk

Paki `selqiro-asukohaotsingu-kaivitus-20261209.zip` Downloads-kausta.
Käivita Selqiro projekti Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-asukohaotsingu-kaivitus-20261209/jatka.py" --publish
```

Pakett võtab üle täpselt praeguse kohaliku lähtepuu ning kontrollib kõigi
kolme eelmise jooksu tõendeid ja muutumatuid päevikuid. Muutumatu rakenduse
150 kontrolli ja 73 build-faili tõend säilivad. Parandatud SQL-kontrollid
ja tööüleandmise kontroll tehakse värskelt.

Uus lugemine peab kinnitama algse kataloogi, sihtobjektide puudumise,
paigaldusrolli ja sobiva laiendiversiooni. WARN-režiimis peab kontrollfaili
vaikimisi cube-versioon olema täpselt 1.5. Uus pakett ei lülita teenusepakkuja
WARN-seadistust välja ega muuda selle rolle.

Sobiv lähteolukord lubab ühe uue eraldi SQL-rakenduse. Edukas sõltumatu
järelkontroll on kohustuslik enne commit/push’i. Ebaselge uue rakenduse
tulemuse korral ei tehta teist kirjutust; säilitatakse raport.

Commit’i pealkiri: `Add country-bounded location search`.
Lõpus näitab `SAADA SEE FAIL` selle jooksu JSON-raporti täpset teed ja
pakett proovib valida sama faili Finderis. Saada see JSON.
Õnnestumisel lisa sama commit’i **Ready / Production** kuvatõmmis.

Vanu `uuenda.py`, esimest `jatka.py` ja lõpetatud diagnostikat ei korrata.
Nende päevikud ja ühekordsed markerid jäävad muutmata.

## Pärast kinnitatud avaldamist

Kontrolli Türi/Eesti otsingukoha säilimist Kuulutuste, Teenuste ja Töö
vahel, Valga/Eesti riigipiiri, järgmiste tulemuste laadimist ning
pakkumiselt tagasi tulekut. Kinnitatud punktita vanad pakkumised on
riigivaates; kaugtöö vaade jääb füüsilise kauguseta. Värskelt ja selgelt
valitud asukohaga testpakkumine võimaldab kontrollida lähedusjärjestust.

Täpsustus: `docs/architecture/discovery-location-warn-recovery-20261209.md`.
