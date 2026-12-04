# Teenuse fotopuhastuse käivituse parandus

See pakett rakendab uue kontrollitud muudatuse täpsele 7d9d97a alusele.
Varasem rakenduse paigaldus ja uus lõpetatud puhastustingimuste lugemine
säilivad. Uuendaja kontrollib uue muudatuse sihitud teste, tööüleandmist ja
värsket build’i ning teeb ainult selle paketi commit/push-i.

## Paigaldamine

Paki allalaaditud ZIP Downloads-kaustas lahti. Käivita Terminalis üks käsk:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-puhastuse-kaivitus-20261204/uuenda.py" --publish
```

Lõpus vali real `SAADA SEE FAIL` näidatud uus JSON-raport ja saada see.
Peatumisel saada sama raport koos `PEATATUD` reaga; ära muuda paketi faile
ega käivita varasemaid paigaldus- või SQL-käske.

## Kasutuse kontroll

Pärast sama uue commit’i `Ready / Production` kinnitust tee üks katse sama
poolelioleva Milline Vedu teenusega. Tõrke korral laadi vormist alla selle
salvestuspäringu raport ja saada see. Õnnestumine tähendab, et teenus ning
valitud fotod on nähtavad nii Minu alas kui avalikus vaates.

Uuendaja ei käivita konto koristust, SQL-i ega Storage toiminguid. Tegeliku
päringu ja mahu vabanemise tulemus selgub uuendatud rakenduse kasutusel.
Anonüümsete lugemisraportite kontonumbreid ei seostata profiilinimedega.
