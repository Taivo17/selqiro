# Selqiro — peatunud asukohaotsingu piiratud jätk

Algse asukohaotsingu jooksu 155 kontrolli ja build õnnestusid. Andmebaasi
lõppkontroll peatas enne commit/push’i. Vana uuendajat ega selle ühekordset
andmebaasikavatsust ei korrata. Senine raport ja päevik säilivad.

## Üks käsk

Paki `selqiro-asukohaotsingu-jatk-20261209.zip` Downloads-kausta. Käivita
Selqiro projekti Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-asukohaotsingu-jatk-20261209/jatka.py" --publish
```

Jätk kontrollib algse paketi, raporti, päeviku, püsiva rakendusmarkeri,
täpse lähtepuu, Git indexi, remote’i, sõltuvused, vanad testilogid ja build’i.
See säilitab muutumatu rakenduse 150 kontrolli ja build’i ning käivitab
parandatud SQL-lepingu kontrollid ja üleandmiskontrolli värskelt.

Enne uut andmebaasikirjutust peab ainult lugemise päring kinnitama täpse
algse kataloogi, otsingu paigaldusobjektide puudumise ja laiendi loomisel
kasutatava kontrollitud rolli. Tundmatu või erinev seis peatab.

Ainult kinnitatud algseis lubab ühe eraldi parandatud SQL-rakenduse.
Selle õnnestumist kontrollitakse eraldi lugemisega enne commit/push’i.
Ebaselge uue tulemuse järel on lubatud ainult järelkontroll.

Commit’i pealkiri: `Add country-bounded location search`.
Lõpus prinditakse `SAADA SEE FAIL` koos uue JSON-raporti täpse teega ja
proovitakse sama fail Finderis valida. Saada see JSON; õnnestumisel lisa
sama commit’i Ready / Production kuvatõmmis. STOP korral saada uus raport.

## Pärast õnnestunud avaldamist

Kontrolli Eesti/Türi otsingukoha säilimist Kuulutuste, Teenuste ja Töö vahel,
Valga/Eesti riigipiiri, järgmiste tulemuste laadimist ja pakkumiselt tagasi
tulekut. Kinnitatud punktita vanad pakkumised jäävad riigivaatesse. Ühe
test-hobusekuulutuse selge asukohavalik võimaldab kontrollida selle
leitavust lähedusotsingus. Kaugtöö vaade jääb füüsilise kauguseta.

Täpne peatumise ja tõendi piir on
`docs/architecture/discovery-location-recovery-20261209.md`.
