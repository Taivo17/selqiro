# TEENUS-OLEK-1 — puhas teenusevorm ja nähtav avaldamise edenemine

03.12.2026 Europe/Tallinn.

## Vastu võetud alus

Eelmine uuendus on paigaldatud commitis
`66754795db9bd780272c301c07c62e9a50db583b`. Täpne uus Maci raport kinnitab
319 läbinud testi, värsket build'i ja kontrollitud push-i. Kasutaja ekraanipilt
kinnitab sama versiooni Ready / Production olekut. Teenuse lisamine ja valuuta
säilimine toimivad mõlema senise profiiliga.

Uus parandus eemaldab tühja vormi eksliku salvestamata muudatuse teate.
Profiili asukoht ja meelde jäetud valuuta on uue vormi algväärtused. Päriselt
muudetud või taastatud pooleliolev vorm säilitab oma hoiatuse ja tühjendamise
tegevuse. Avaldamise edenemine on nähtav ka vormi lõpus avaldamisnupu kohal.

## Üks käsk

Paki `selqiro-teenuse-vormi-olek-20261203.zip` Downloads-kausta lahti. Käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-vormi-olek-20261203/uuenda.py" --publish
```

Uuendaja kontrollib täpset 6675479 lähtealust, senist lõpetatud raportit,
tööpuud, indexit ja olemasolevaid sõltuvusi. See paigaldab piiratud
koodiparanduse, kontrollib värskeid teste ja build'i ning teeb kinnitatud
tulemuse järel commit/push-i. Paketis pole SQL-i rakendamist ega sõltuvuste
paigaldamist.

Saada real **SAADA SEE FAIL:** näidatud uus JSON-raport. Finder valib just
selle käigu raporti. Kui raportit ei teki, saada **PEATATUD**-rida. Säilita
olemasolevad failid ja päevikud; vana paigaldajat ei korrata.

## Kontroll pärast sama uue commit'i Ready / Production olekut

1. Ava mõlema senise profiiliga uus teenusevorm. Pealkiri ja kirjeldus on
   tühjad; senine valuuta ja profiili asukoht võivad olla eeltäidetud.
   Salvestamata muudatuse hoiatust ega tühjendamise pakkumist ei kuvata.
2. Sisesta pealkiri või muuda käsitsi asukohta. Muudatuse teade peab nüüd
   ilmuma. Tühjenda vorm üks kord: uus vorm peab jääma puhtaks ka pärast
   profiili asukoha saabumist.
3. Avalda sobiv teenus. Vormilõpus peab kogu salvestamise ajal olema nähtav
   edenemise teade. Oota kinnitust **„Sinu teenus on avaldatud.”**
4. Vajuta **„Lisa uus teenus”**. Eelmise teenuse pealkiri, kirjeldus ja fotod
   on eemaldatud; valuuta säilib ja profiili asukoht on algväärtus.
   Nähtamatute andmete tühjendamist ei nõuta.
5. Kui avaneb päriselt pooleli jäänud varasem teenus, peavad selle andmed
   olema vormis näha. Jätkamine ja tühjendamine peavad endiselt kontrollima
   sama varasema avaldamiskatse tulemust.

Enne lõplikku avaldamiskinnitust hoia leht avatuna. See koodiparandus ei
lisa brauserist sõltumatut üleslaadimist. Lõplik serveri kinnitatud
avaldamistulemus on edukuse piir; ühenduse katkemisel kontrollitakse sama
katse tulemust järgmisel avamisel.

Ettevalmistuse kontrollid ja nende piirid on failis `CURRENT_STATE.json`
ning paketi `proof/` ja `evidence/runner/` all. Ettevalmistus ei tõenda uut
Maci käiku ega tootmise vastuvõttu.
