# Teenuse piltide kinnitamise kiirendus

Kinnitatud alus on cd5de70. Viimases katses õnnestus kümne pildiga teenuse
avaldamine 56,1598 sekundiga; piltide kinnitamise osa oli 33,6519 sekundit.
Uus pakett ühendab algpildi kinnituse ja töötlemisõiguse küsimise üheks
andmebaasitehinguks. Kõik senised kontrollid jäävad alles.

## Paigaldamine

Laadi alla selqiro-teenuse-pildikinnitus-20261208.zip ja ava ZIP topeltklõpsuga.
Downloads-kaustas peab tekkima kaust selqiro-teenuse-pildikinnitus-20261208,
mille sees on uuenda.py. Seejärel käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-pildikinnitus-20261208/uuenda.py" --publish
```

Uuendaja kontrollib täpset lähteversiooni ja andmebaasi seisu, rakendab
piiratud muudatuse ning käivitab sihitud testid ja värske build'i. Uus
andmebaasifunktsioon paigaldatakse ühe tehinguga. Selle tulemus kinnitatakse
eraldi lugemisega enne commit/push'i. Commit'i pealkiri on
**Combine source verification and WEB processing claims**.

Lõpus avaneb Finderis selle jooksu JSON-raport ja Terminal näitab
SAADA SEE FAIL. Saada raport ja uue commit'i Ready / Production vaade.
Kui näed STOP teadet, saada sama jooksu raport; ära käivita vana parandust
ega proovi SQL-i käsitsi korrata.

## Järgmine ajamõõtmine

Pärast uue versiooni valmimist lisa üks teenus võimaluse korral samade
kümne fotoga. Laadi pärast õnnestumist alla teenuse JSON-ajaraport enne
lehe taaslaadimist. Võrdleme kogukestust ja piltide kinnitamise aega koos
failide mahu ning avaldamise alguseks valmis piltide arvuga.

Kümne pildi puhul jääb ära kümme serveri ja andmebaasi vahelist päringut.
Tegelik ajavõit selgub sellest uuest katsest. Tavakuulutuste lisamisaja
vaatame üle pärast teenuse sammu.
