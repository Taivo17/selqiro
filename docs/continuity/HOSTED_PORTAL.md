# Selqiro — koristuspäringu paranduse paigaldamine

Rakenduse **6ffa0a0** paigaldus ja sama commit’i Ready / Production on vastu võetud.
18:00 lugemisraport kinnitas oodatud 14 funktsiooni ning praeguse kaheksasekundilise
authenticator-ajapiiri. Selle raporti käsku enam ei korrata.

## Üks uus käsk

Laadi alla ja paki Downloads-kausta lahti **selqiro-koristuse-paringu-parandus-20261206.zip**.
Käivita Maci terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-koristuse-paringu-parandus-20261206/uuenda.py" --publish
```

See eraldi pakett rakendab kaitstud SQL-tehingus kahe olemasoleva koristusfunktsiooni
päringuparanduse, kontrollib tulemust pärast COMMIT-i ning talletab paranduse
lähtefailid ja tööüleandmise Git-is. Rakenduse vormikood ega kvoodipoliitika ei muutu.
Paigaldus ise ei käivita piltide kustutamist. Varasemad rakenduse testid ja build on
juba vastu võetud; uue SQL-i ja paigaldaja sihitud katsed on paketiga seotud.

Saada terminali **SAADA SEE FAIL** real näidatud sama jooksu JSON-raport. SQL-i
edu tõendiks on andmebaasi järelkontroll selles raportis. Verceli Ready üksi ei
kinnita SQL-i paigaldust ega piltide koristust.

## Kui käsk peatub

Saada sama jooksu raport; kui seda ei tekkinud, terminali STOP-rida. Päevikut ega
failimarkereid ei kustutata. Käsk ei korda teadmata tulemusega SQL-kirjutust.
Eraldi taastamise vaatlus kasutab vajaduse korral `--verify-only` režiimi:
see loeb ainult kataloogi, ei kirjuta lähtekoodi ega tee commit/push’i. Alles täpselt
kinnitatud SQL-tulemus lubab sama paigaldaja pooleli jäänud lähteetappi jätkata.

## Järgnev telefoni kasutusteekontroll

Pärast SQL-raporti vastuvõttu ava samas telefonibrauseris **Garaaz → Minu ala**.
Senine automaatne, piiratud koristustee peaks saama tööd edasi teha. Tõrke korral
saada uus tõrkeinfo; varem teatatud 12 ootel tööd pole veel tõendatult koristatud.

Seejärel katseta kümne fotoga kuulutuse mustandi säilimist lehe uuesti laadimisel
ning avaldamist ühe korraga. Väljad ja fotod peavad taastuma õige konto all ning
õnnestunud kuulutus peab ilmuma üks kord. Teenuste ja töö vormid võtame sama
põhimõttega ette pärast tavakuulutuse kasutustee kinnitamist.
