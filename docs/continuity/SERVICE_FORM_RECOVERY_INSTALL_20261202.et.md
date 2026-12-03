# TEENUS-TAAS-1 — teenuse vormi taastamine ja valuutavalik

## Millele parandus järgneb

02.12.2026 Maci raport kinnitab eelmise paranduse commit'i
`332becf785c27886ad3cca061a2b5eefd37a0e97`, 802 läbinud testi, värsket build'i,
andmebaasi ühe rakendamise kontrolli ja push-i. Sama versiooni Ready /
Production on kasutaja ekraanipildil.

Kasutaja kinnitas Mersu kõigi lisaväljade kuvamist ja muutmist, kuulutuse
valuuta säilimist ning tööpakkumise lisamist. Üle 30 pakkumisega kerimist
pole kasutaja veel tootmises kontrollinud. Teenuse lisamise vorm jäi
mõlema säilinud testprofiili all lukku.

## Mida uus pakett teeb

- Kinnitatud teenuse avaldamine lõpeb kohe avaldamiskviitungi vastuvõtmisel.
  Loomise lõpetamiseks ei laadita enam automaatselt muutmisandmeid.
- Avaldatud teenuse kokkuvõte pakub selle vaatamist, muutmist ja järgmise
  teenuse lisamist. Uue vormi alustamine ei kustuta eelmist teenust.
- Poolelioleva teenuse andmed on vormis nähtavad. Muutmiseks jätkamine või
  väljade tühjendamine sulgeb esmalt sama poolelioleva avaldamiskatse.
  Vastuseta päringu korral andmed säilivad.
- Teenuste ja tööpakkumiste viimane valitud valuuta täidab järgmise uue
  vormi samas brauseris ja sama profiili all. Olemasoleva pakkumise enda
  salvestatud valuuta on muutmisvaates ülimuslik.
- Kuulutuse avaldamise ootevaade ütleb selgelt, et leht tuleb hoida avatuna
  kuni teateni „Kuulutus on avaldatud”.

Uut andmebaasimuudatust selles paketis ei ole. Kontode ja profiilide
ühendamist ei tehta. Varem avaldatud sisu, asukohad, fotod, sõltuvused ja
varasemate paigalduste raportid säilivad.

## Üks paigalduskäsk

Laadi alla **selqiro-teenuse-vormi-taastamine-20261202.zip** ja paki see
Downloads-kausta. Tulemuseks peab olema kaust
`selqiro-teenuse-vormi-taastamine-20261202`, milles asub `uuenda.py`.

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-vormi-taastamine-20261202/uuenda.py" --publish
```

Uuendaja kontrollib tegelikku projekti, täpset varasemat lõpetatud raportit,
tööpuud ja sõltuvusi. See paigaldab ainult üle vaadatud muudatused, käivitab
värsked sihitud testid, üleandmiskontrolli ja build'i ning teeb kinnitatud
tulemuse järel commit/push-i. Vana paigaldajat selle sammu jaoks ei käivitata.

Saada selle käigu real **SAADA SEE FAIL:** näidatud uus JSON-raport.
Kui käik peatub, saada sama uus raport; kui raportit ei tekkinud, saada
**PEATATUD:**-rida. Säilita olemasolevad failid. Tundmatu commit'i või push'i
tulemust uuendaja automaatselt uuesti ei saada.

## Kontroll pärast sama commit'i Ready / Production olekut

1. **Senine lukus teenusevorm.** Ava „Lisa teenus” esmalt Milline Vedu ja
   seejärel Taivo Garaaz profiiliga. Juba avaldatud teenuse puhul peab olema
   nähtav avaldamise kinnitus ning „Lisa uus teenus”. Selle vajutamise järel
   peavad uue vormi väljad olema aktiivsed.
2. **Pooleliolev teenus.** Kui selline katse on olemas, peavad selle senised
   andmed olema nähtavad. „Jätka muutmist” avab need pärast eelmise katse
   lõpetamise kinnitust muutmiseks. „Tühjenda väljad” alustab puhta vormiga
   pärast kinnitust; juba avaldatud teenust see ei kustuta.
3. **Üks uus teenus.** Avalda teenus. Oota kinnitust, vaata avalikku tulemust
   ja vajuta „Lisa uus teenus”. Sama teenus ei tohi tekkida kaks korda ning
   vorm ei tohi jääda eelmise salvestamise tõttu lukku.
4. **Valuuta.** Vali uuel teenusel ja tööpakkumisel valuuta. Järgmine uus
   sama tüüpi vorm peab kasutama valitud valuutat. Uus valik asendab vana;
   olemasoleva pakkumise muutmine näitab selle enda valuutat.
5. **Kuulutuse avaldamine.** Ooteajal peab olema selge juhis hoida leht
   avatuna. Lõpptulemus peab teatama „Kuulutus on avaldatud” ja pakkuma
   kuulutuse avamist. Pooleli jäänud avaldamise korral kontrollitakse
   naasmisel sama katset.

Fotosid ei saa brauseri sulgemise järel algfailidena mälust taastada.
Poolelioleva avaldamise jätkamisel võib olla vaja valida samad algfotod
uuesti. Sellest peab vorm eraldi teada andma.

Kui avaliku teenuse vaatamine õnnestub, kuid selle muutmisvaade endiselt
ei avane, on see omaniku andmete laadimise eraldi probleem. Siis säilib
avaldamise kinnitus; uue teenuse loomine ei peaks enam selle taga peatuma.

## Tõendi piir

Ettevalmistuse täpsed testinimed, logid ja sisendiräsid asuvad paketi
`proof/app/`, `proof/build/`, `proof/browser/` ning `evidence/runner/`
kataloogides. Need on eraldatud ettevalmistuse tulemused. Maci uut käiku,
uut GitHubi commit'i, Verceli valmidust ega tegelikke kasutajakontosid ei
loeta selle põhjal kontrollituks. Jooksev seis ja lõplikud kontrolliarvud
on `CURRENT_STATE.json`-is ning sellest genereeritud üleandmises.

Uue konto eraisiku **või** ettevõtte valik jääb kehtima. Olemasolevad
testprofiilid säilivad eraldi. Riigipiiriga asukoha järgmised etapid ning
konto kustutamise tervik jäävad oma senisesse tööjärjekorda.
