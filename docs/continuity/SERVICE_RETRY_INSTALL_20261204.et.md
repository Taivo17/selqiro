# Teenuse vormi ja failivastuse parandus — 04.12.2026

88ad336 varasem paigaldus on kinnitatud. Selle käske ja SQL-i pole vaja korrata.
Uus rakenduse parandus eemaldab pärast tühjendamist alles jääva taastamisteate
ning parandab ühe täpse failihoidla puudumisvastuse töötlemise. Kümne foto
katse praegune kogu mahuseis vajab eraldi värsket lugemist.

## 1. Praeguse seisu lugemine enne uut koodi

Paki selqiro-teenuse-mahu-seis-20261204.zip Downloads-kausta ja käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-mahu-seis-20261204/kontrolli.py"
```

Kontroll teeb ühe piiratud ainult lugemise päringu. Kui macOS küsib võtmehoidla
luba, puudutab see olemasolevat Supabase CLI kirjet. Saada lõpus real
SAADA SEE FAIL näidatud JSON. Kontroll vajab täpset 88ad336 eelseisu, seepärast
tee see enne allolevat rakenduse uuendust. Korduskäivitus ei saada uut päringut.

## 2. Kahe rakendusvea parandus

Paki selqiro-teenuse-vormi-ja-failivastuse-parandus-20261204.zip Downloads-kausta:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-vormi-ja-failivastuse-parandus-20261204/uuenda.py" --publish
```

Uuendaja kontrollib täpset lähteversiooni ja lõpetatud paigaldusraportit,
rakendab loetletud failid, teeb uued sihitud testid, üleandmiskontrolli ja
värske build’i ning kinnitatud tulemuse järel commit/push-i. See uuendaja ei
käivita SQL-i, ei loe Supabase’i võtmehoidlakirjet ega kustuta Storage faile. Rakenduse
hilisem tavapärane koristus jääb seniste serveri sobivuskontrollide piiresse.

Saada ka selle käigu real SAADA SEE FAIL näidatud uus JSON-raport.
Kui töö peatub, säilita sama käigu failid ja raport; varasemat paigaldajat
uuesti ei käivitata. Osaliselt avaldatud teenuse asemele uut koopiat ei looda.

## Tegelik vastuvõtt

Sama uue commit’i Verceli Ready / Production järel ava teenusevorm.
Taastatud mustandi teadlikul tühjendamisel peavad väljad ja taastamisteade
kaduma kohe, ilma lehe värskendamiseta. Poolelioleva avaldamise tühistamine
vajab endiselt serveri kinnitust; juba avaldatud teenus säilib.

Kümne foto avaldamise edukus tähendab serveri lõplikku kinnitust ning sama
teenuse nähtavust nii Minu alas kui ka avalikus vaates koos valitud fotodega.
Värske mahuaruande tulemus määrab, kas selleks on vaja veel muud koristuse
parandust. Need kaks koodimuudatust ei anna sellele automaatselt edu märget.
Avaliku vaate kiirus ja katkendlik pilditõrge vajavad eraldi tegelikku mõõtmist.
