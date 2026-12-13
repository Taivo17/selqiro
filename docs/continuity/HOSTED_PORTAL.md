# Selqiro — teadete loetavuse paigalduse jätk

13.12.2026 Europe/Tallinn. Productioni viimane vastu võetud versioon on
`3b8b44432ec798912f04593b110615999787e270`; GitHubi main on eraldi lugemise
järgi sama. Portaal: <https://selqiro.vercel.app>.

## Peatunud käivituse tulemus

Uus loetavuse kandidaat `a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26` on
Maci main-harus rakendatud. **78 testi ja genereeritud üleandmise kontroll
läbisid.** Build käivitati, kuid selle lõpptulemust ega protsessi lõpetamise
tõendit raportisse ei salvestatud. Käivitus peatus `LOCAL_ERROR` juures;
push ei alanud. Täpne tõend:
`announcement-readability-stopped-20261213.json`.

Raport ei tõenda build’i õnnestumist ega selle konkreetset viga. Vana
build’i PID jääb ajalooliseks märkeks; jätk ei saada sellele signaale ega
kirjuta vana kirjet lõpetatuks. Vana `uuenda.py` käsku ei korrata.

## Üks uus jätkamiskäsk

Paki **selqiro-teadete-loetavuse-jatk-20261213.zip** Downloads-kausta.
Tavapärases Selqiro projekti terminalis käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teadete-loetavuse-jatk-20261213/jatka.py" --publish
```

See iseseisev pakk sisaldab vajalikke kontrollitud käivitusfaile; vanu
allalaaditud pakikaustu pole vaja. Algne paigalduspäevik peab alles olema
oma tavapärases privaatses asukohas. Jätk loeb seda muutmata kujul ning
salvestab enda tulemused eraldi päevikusse.

Jätk kontrollib praeguseid projektiga seotud protsesse, täpset kohalikku
main-haru ja lähtepuud/indexit, kinnitatud remote’i ning varasemaid
Node’i, sõltuvuste ja keskkonnafailide metaandmeid. Läbitud 78 testi ja
handoff’i tõendid säilivad ainult samade sisendite korral. Seejärel teeb
ta **ühe uue build’i**, salvestab selle lõpetamise ning väljundite tõendi
ja saadab sama `a95f83b` commit’i GitHubi main-harusse.

Kui praegu töötab projektis arendusserver või muu seotud runtime, peatub
käsk enne build’i. See ei sulge kasutaja protsesse. Käimasoleva protsessi
puudumise värske vaatlus ei tõenda vana build’i ajaloolist lõpetamist.
Uut ebaselget build’i ega push’i ei korrata automaatselt.

Rakenduse lähtekoodi, andmebaasi, Storage’i, sõltuvusi ega keskkonnaseadeid
selles jätkus ei muudeta. Rakenduse PR #14 jääb `a95f83b` peale; jätku
lähtekoodi eraldi haru/PR ei ühendata selle paigalduse käivitamiseks.

Lõpus prinditakse **SAADA SEE FAIL: <täpne tee>** ja Finder valib sama
uue JSON-faili. Saada see raport. Kui raportit ei teki, saada STOP-rida.

## Pärast sama a95f83b Ready / Production kinnitust

1. Võrdle Värske info sooja roosakat ja Töö sinist tausta.
2. Ava pikk teade „Näita kogu teksti” nupust ning sulge „Näita vähem”
   nupust. Lühikesel teatel avamisnuppu pole. Proovi sama telefonis.
3. Lisa kaks fotot ja avalda teade. Üleslaadimise ajal peab olema
   „Laadin pilti üles…”, pärast valmimist „Pilt on valmis”. Tegelik
   kinnitamata tulemus peab endiselt nõudma kontrollimist.
4. Ava avaliku teate teisest pisipildist galerii ja kontrolli sulgemist.

Seejärel jätkub kokkulepitud Uudiste vaade: aktiivse profiili enda ja
tema jälgitavate profiilide avalik sisu, serveris piiratud lehekülgedena.
