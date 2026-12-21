# Vabatahtlik telefonipilt

Kasutaja kinnitatud suund 21.12.2026: lihtne reklaami lisamine, põhipilt
ja soovi korral eraldi telefonipilt. Üks reklaam ja üks ülevaatus.

## Kasutaja jaoks

- Ühe pildiga mustand kasutab mõlemas vaates põhipilti.
- Eraldi telefonipilt on vabatahtlik. Eemaldamine taastab põhipildi.
- Arvuti 5:1 ja telefoni 2:1 raam ning nende paigutusvalikud säilivad.
- Põhipildi asendamine säilitab telefonipildi ja selle paigutuse.
- Kujunduse vahetamine säilitab pildid; telefonipilt toimib nii valmis
  bänneris kui ka pildi ja tekstiga kaardil.
- Põhipildi eemaldamisel tuleb mõlema pildi olemasolu korral kinnitada
  mõlema eemaldamine. Telefonipilt ei muutu vaikimisi põhipildiks.
- Valmis bänneri alla ei lisata uut nähtavat pealkirja ega kirjeldust.

Tekstiga bänner tuleb valmistada valitud raamile. Teine pildifail ei
paiguta selle sees olevaid tekste ümber. Ruudukujulist formaati ega
kujundusredaktorit selles etapis ei lisata.

## Salvestus ja õigus

Senise põhipildi kõrval on valikuline `mobilePhoto`/`mobilePhotoId`.
Vanad ühe pildiga kirjed jäävad loetavaks. Kliendi redigeeritavas mustandis
on esimene foto põhipilt ja teine telefonipilt; rolle ei järeldata
failinimest ega ekraani suurusest.

Mõlemad failid peavad kuuluma samale kontole, profiilile ja mustandile.
Kehtiv revisjon, valmis meedia ning baitide terviklus kontrollitakse iga
lugemise ja salvestuse juures. Kahe faili saatmine lõpeb ühe mustandi
salvestamisega; ebaselget kirjutust kinnitatakse lugemisega.
Meediakoristus kaitseb mõlemat praegu seotud pilti.

## Ülevaatus

Mõlemad pildid ja paigutused kuuluvad sama kontrollitava versiooni sisse.
Pildi lisamine, asendamine või eemaldamine nõuab uut kontrolli.
Halduri otsus ootab kõigi valitud piltide kontrollitud laadimist.
Puuduv telefonipilt tähendab põhipildi kasutamist, kuid valitud pildi
laadimisviga ei tohi nähtamatut sisu teise pildiga asendada.

AI saab kuni kaks algpilti. Valmis bänneri puhul lisanduvad arvuti- ja
telefonivaade, mis on tehtud õigest lähtepildist. „Pilt ja tekst” kaardi
analüüs kasutab algpilte. Ühise pildi korral ei dubleerita algpilti.
Kõik sisendid jäävad piiratud mahu ja sama ülevaatusversiooni külge.
AI hinnang on halduri abiline; see ei tee otsust ega ava reklaami.

## Väljalase

Muudatus lähtub `170733a13a095105e0bdb7d586971a7bfe875b70` versioonist.
Uus `advertising-mobile-image-v1` andmebaasiväljalase kasutab eelkontrolli,
üht rakendustehingut ning sõltumatut järelkontrolli. Ajaloolised SQL-i
väljalasked ja paigaldajad säilivad muutmata.

Avalik näitamine, sihtlehe turvakontroll, hinnad, maksed ja Energy arvestus
jäävad eraldi arendussammudeks. Käesolev muudatus ei muuda API võtmeid.
