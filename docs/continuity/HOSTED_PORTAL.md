# Selqiro — tühja asukohaväljaga riigi tulemused

10.12.2026. Portaal avaneb kohe kuulutustes. Kasutaja raport, sama commit'i
Ready / Production kuvatõmmis ja teade kinnitavad `main 00bdfb9` paigaldust
ning otsest kuulutuste algvaadet. Varasem selle paranduse avaldamise loa
küsimine on kasutaja kinnitusega lõpetatud.

Praegune jätkuparandus: linna/piirkonna välja täielik tühjendamine taastab
automaatselt valitud riigi tulemused. Märksõna ja rubriigi filtrid säilivad,
vana keskpunkt eemaldatakse ning järjestus on „Uuemad enne”. See kehtib
kuulutuste, teenuste ja töö ühises asukohaväljas.

## Paigaldamine

Paki **selqiro-asukoha-tuhjendamine-20261210.zip** Downloads-kaustas lahti.
Käivita olemasolevas terminalis:

```sh
python3 -I -B "$HOME/Downloads/selqiro-asukoha-tuhjendamine-20261210/uuenda.py" --publish
```

Uus paigaldaja nõuab hoidlat `/Users/taivo/selqiro`, täpset
`main 00bdfb91054b5dc0931053281c34b14fe433ebed` lähtekohta, muutmata indexit ja
kinnitatud remote'i. Ta säilitab varukoopia, kontrollib olemasolevaid
sõltuvusi ning paigaldab seotud lähtefailid. Sihitud testid, genereeritud
üleandmise kontroll ja värske ehitus peavad läbima enne commit'i/push'i.
Uut SQL-i ega teenuse seadistust ei rakendata.

Lõpus prinditakse `SAADA SEE FAIL:` koos sama jooksu unikaalse Downloads
JSON-raporti teega ning fail valitakse võimalusel Finderis. Saada see raport.
Kui raportit ei loodud, saada STOP-rida. Varasemaid päevikuid ega pakette ei
lähtestata; ootamatu kohaliku või origin/main seisu korral säilib peatumise
raport.

## Lühike päris kasutuse kontroll

Pärast uue commit'i Ready / Production staatust vali kuulutuste otsingus
Eesti ja üks linn või piirkond. Kustuta kohanimi täielikult. Riigiks peab
jääma Eesti ning tulemused peavad laadima automaatselt, „Uuemad enne”
järjestuses. Sisestatud märksõna ja muud filtrid peavad säilima.

Kui sama koht on teenuste või töö vaates valitud, toimib tühjendamine seal
samamoodi. Varasemaid fotode, mustandite ja avaldamise katseid pole selle
muudatuse tõttu vaja korrata. Kohalike kontrollide täpne ulatus on
`tests/clear-location/proof/verification.json`; uue paranduse Maci paigaldus
ja päris kasutaja vastuvõtt jäävad selle hetktõmmise ajal ootele.

Järgmine tooteetapp on profiili tutvustus, jälgimine, piltidega teated ja
päris Uudised. Täielik järjekord on `PRODUCT_WORK_QUEUE.md` failis.
