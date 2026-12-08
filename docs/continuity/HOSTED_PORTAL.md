# Teenuse pildipäiste lugemise parandus

Uus pakett vähendab väikeste järjestikuste faililugemiste arvu piltide
ettevalmistamisel. See kasutab ühe faili piires piiratud lugemisakent.
Kinnitatud lähteversioon on 4b95886: töökaartide profiilipildi Maci raport
ja täpne Git-puu on kontrollitud; kasutaja on kaartide välimuse heaks kiitnud.

Sihitud testid läbisid 66/66 ja pakiraamistiku kontrollid 47/47. Viie
kohaliku testipildi võrdlus kinnitas samad tulemuse baidid ning vähem
faililugemisi. Väljastamine nõuab ka lõpliku lähtepuu värske build’i tõendit.

## Paigaldamine

Laadi alla selqiro-teenuse-pildilugemine-20261208.zip ja ava ZIP topeltklõpsuga.
Downloads-kaustas peab tekkima kaust selqiro-teenuse-pildilugemine-20261208,
mille sees on uuenda.py. Seejärel käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-pildilugemine-20261208/uuenda.py" --publish
```

Uuendaja kontrollib main-haru, täpset alust, kogu tööpuud ja indexit,
sõltuvusi ning remote'i. Järgnevad täpsed failid, sihitud testikäik,
üleandmise kontroll, värske build ning commit/push. Pakett ei rakenda SQL-i
ega paigalda sõltuvusi. Commit'i pealkiri on
**Reduce repeated local photo header reads**.

Lõpus avaneb Finderis selle jooksu JSON-raport; Terminal näitab
SAADA SEE FAIL. Saada raport ja uue commit'i Ready / Production vaade.
STOP korral saada sama jooksu raport, et jätkata tuvastatud seisust.

## Teenuse järgmine ajamõõtmine

Kui uus versioon on avaldatud, tee telefonis üks teenuse lisamise katse
võimaluse korral samade kümne fotoga. Salvesta uus JSON-ajaraport enne
lehe taaslaadimist. Raport näitab, mitu pilti oli avaldamise alguses valmis.
Eraldi arvesta ka piltide valimise ja avaldamise vahelist aega; valmis
piltidega alustamine võib osa tööd lihtsalt nupule vajutamise ette nihutada.

Kõrvutame päise lugemist, ettevalmistuse lõpetamist ja kogukestust.
Piltide kinnitamise kulu jääb eraldi uurimiskohaks. Varasemaid paigaldusi
ega nende teste ei korrata. Töökaartide vastuvõtt on lõpetatud.

## Tõendid

Täpsed sihitud testid, lähtekaardid, üleandmine ja build on ZIP-i
proof/validation/ all. Päris failide lugemiste võrdlus on
proof/header-read-comparison.json. Võrdlus kinnitab lugemiste arvu ja
tulemuse säilimist; telefoni ajavõit selgub pärast uue versiooni katset.
