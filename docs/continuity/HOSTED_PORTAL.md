# Selqiro — otse kuulutustesse avanemine

10.12.2026. **Kasutaja kokkulepe: eraldi avaleht jääb ära.** Portaali
üldaadress ja logo avavad kohe olemasoleva kuulutuste vaate.

Paigaldatud lähtekoht on `main 8d4e14354eca88bce8c29b2e6ccda7cd7ded5fa1`.
Selle Maci raport, push ning sama commit'i Ready / Production kuvatõmmis on
kontrollitud. Eelmise eraldi otsinguvormiga avalehe tootetõlgendus ei ole
vastu võetud; käesolev parandus viib sisenemise kasutaja varasema kokkuleppega
vastavusse. Uue paranduse Maci väljalase on veel ootel.

**Avaldamise luba on ootel.** Automaatne kinnituskontroll peatas paranduse
lähtekoodi, testide ja tehniliste tõendite üleslaadimise GitHubi hoidlasse
`Taivo17/selqiro`. Kohalik parandus on valmis ülevaatamiseks. Ära käivita
`--publish` enne selle paranduse avaldamise kinnitamist.

## Mis muutub

- Üldaadress ja `/v2` avavad kohe `/v2/products` tegelikud tulemused.
  Märksõna ja linna valimine pole sirvimise eeltingimus.
- Logo ja „Leia” avavad kuulutused. Teenused ja töö on ühe valiku kaugusel.
  Märksõna, riik ja kinnitatud keskpunkt säilivad rubriikide vahel.
- Arvuti päises on üks rubriikide menüü. Telefonis jäävad ülal rubriigid ning
  all Leia / Lisa / Sõnumid / Minu ala. Uudised lisandub päris uudistevooga.
- Vanad teenuse/töö otselingid ja nende päringu väärtused säilivad.
  Puuduliku või vigase asukohaga link ei muutu vaikimisi laiemaks otsinguks.

Asukoha, tulemuste, filtrite, piltide, detailvaate ja avaldamise olemasolevad
moodulid jäävad kasutusse. Uut SQL-i ega teenuse seadistust pole vaja.

## Üks paigalduskäsk

Pärast selle paranduse avaldamise kinnitamist paki
**selqiro-otse-kuulutustesse-20261210.zip** Downloads-kaustas lahti.
Käivita olemasolevas terminalis:

```sh
python3 -I -B "$HOME/Downloads/selqiro-otse-kuulutustesse-20261210/uuenda.py" --publish
```

Uus paigaldaja nõuab kasutaja Apple Silicon Maci, hoidlat
`/Users/taivo/selqiro`, täpset `main 8d4e143` alust, muutmata indexit ning
kinnitatud remote'i. Ta kontrollib juba paigaldatud sõltuvusi, säilitab
varukoopia ja paigaldab seotud failid. **44 sihitud kontrolli, genereeritud
üleandmise kontroll ja värske ehitus peavad läbima enne commit'i/push'i.**

Lõpus prinditakse `SAADA SEE FAIL:` koos sama jooksu unikaalse Downloads
JSON-raporti teega ning fail valitakse võimalusel Finderis. Saada see raport.
Kui raportit ei loodud, saada STOP-rida. Varasemaid päevikuid ja lõpetatud
paigaldajaid ei lähtestata. Ootamatu kohaliku või origin/main seisu korral
peatus säilitab sama jooksu tõendid.

## Kontrolli ja avaldamise piir

Koodi 44 Node-kontrolli, muudetud rakenduse lint ning värske Next.js 16.4.6
ehitus koos TypeScriptiga ja 68 teega on läbinud. Läbisid ka 9 tegelike
komponentide brauserikatset ning 7 päris Nexti brauserikatset, sealhulgas
9 HTTP-ümbersuunamist. 390 ja 320 px vaadetes horisontaalset ülevoolu polnud.
Täpsed piirid ja räsid on `tests/direct-discovery/proof/verification.json`
failis. Kohalikud sünteetilised vastused ei kinnita Productioni uut
väljalaset ega kasutaja päris telefoni.

Pärast paigaldust võrdle raporti commit'i Verceli uue **Ready / Production**
reaga. Ava portaali üldaadress: kuulutused koos otsingu ja filtritega peavad
avanema kohe. Kontrolli arvutis ja telefonis logo/Leia, rubriigi vahetust
ning detailist Tagasi liikumist. Seni vastu võetud fotode, mustandite,
avaldamisaja ja telefoni asukoha katseid pole vaja korrata.

Järgmine tooteetapp pärast sisenemise vastuvõttu on profiili tutvustus,
jälgimine, piltidega teated ja päris Uudised. Täielik järjekord on
`PRODUCT_WORK_QUEUE.md` failis.
