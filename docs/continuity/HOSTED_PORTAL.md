# Selqiro — avaliku järjestuse paranduse paigaldus

10.12.2026. Viimane kinnitatud Maci ja Productioni rakendus on **main 87615f7**.
Fotovaliku parandus ning olemasoleva hobusemustandi kahe fotoga avaldamine
arvutis ja telefonis on vastu võetud. Uus töö parandab avaliku „Uuemad enne”
järjestuse esimese tegeliku avaldamisaja järgi.

## Üks uus käsk

Paki `selqiro-avaldamisaja-jarjestus-20261210.zip` Downloads kaustas lahti.
Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avaldamisaja-jarjestus-20261210/uuenda.py" --publish
```

Pakett kontrollib täpset kinnitatud `main 87615f7` lähtepuud, paigaldab
ettevalmistatud failid, teeb 9 SQL-vastuse ja lähtefailide lepingu ning 3 otsingu
jätkamise testi, kontrollib genereeritud üleandmist ning teeb värske build'i.
Seejärel loeb olemasoleva andmebaasi täpse seisu, teeb ühe piiratud
parandustehingu ja kontrollib tulemust eraldi lugemisega. Commit ja push
järgnevad ainult kinnitatud tulemusele.

Lõpus näitab **`SAADA SEE FAIL:`** selle jooksu unikaalse JSON-raporti täpset
asukohta Downloadsis ning pakett proovib faili Finderis valida. Saada see
raport. Õnnestumise korral saada ka sama uue commit'i **Ready / Production**
kuvatõmmis. Vana raportit või eelmise commit'i kuvatõmmist ei loeta uue
paigalduse kinnituseks.

## Oodatud käitumine

Varem loodud, kuid hiljem avaldatud hobusemustand paikneb „Uuemad enne” vaates
oma esimese avaldamisaja järgi. Juba avaldatud mustandite otsinguread
uuendatakse salvestatud avaldamisaegade põhjal. Uut kuulutust pole selle
kontrollimiseks vaja lisada.

Omaniku „Loodud” säilitab mustandi loomise aja. Esimene avaldamisaeg,
kehtivuse lõpp ja avaldamisajalugu jäävad alles. Hilisem teksti või fotode
muutmine ning pikendamine ei tee kuulutust uuesti esmakordselt avaldatuks.
Kaugusotsingus jääb põhireegliks kaugus; avaldamisaeg eristab võrdse kaugusega
tulemusi. Tavakuulutuste, teenuste ja töö olemasolev ajaallikas säilib.

Kui enne parandust avatud tulemuste järgmise lehekülje lugemine annab vea,
vali **„Näita algusest”**. Vana turuotsingu jätkamisviide aegub teadlikult,
et uue järjestuse puhul ei tekiks vahelejäänud või korduvaid lehekülgi.

## Peatumine ja tõendi piir

Ootamatu kohaliku või remote seisu, tundmatu SQL-lepingu või ebaselge vastuse
korral pakett peatub ja annab raporti. Ära kustuta päevikuid ega lähtesta
paigalduse märget. Ebakindla SQL-toimingu jätkamine saab ainult kinnitatud
seisu lugeda; sama toimingut ei saadeta automaatselt uuesti.

Vana asukohaotsingu paigaldajat, SOURCE/Storage parandust ega fotovaliku
paketti pole vaja uuesti käivitada. Teenuseühendust ja võtmeid selles sammus
uuesti ei seadistata. `SERVICE_ACCESS.json` ajalooline seadistus on sihi
taustinfo; praegune käsk on siin ja üks järgmine tegevus `CURRENT_STATE.json`-is.

Ettevalmistuse SQL-, kliendi- ja build'i tõendid on
`publication-order-prepared-20261210.json` ning
`../../tests/discovery-publication-order/proofs/` all. Need ei kinnita veel
uut Maci paigaldust, elavat andmebaasi ega uut Productioni versiooni.
