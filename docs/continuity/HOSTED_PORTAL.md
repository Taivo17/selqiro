# Praegune paigaldus — teenuse fotod ja töövorm

## Vastu võetud seis

`cf059d41c3c8dd013f00623074e744f7281f5832` on tegeliku jätkamisraporti,
GitHubi lähtekoodi ja kasutaja `Ready / Production` kuvatõmmisega kinnitatud.
Teenuse kümne pildiga avaldamine ning järgmine teenusevorm õnnestusid.
Töökuulutus avaldati ja järgmine vorm avanes; esimene avamine vajas
„Proovi uuesti”. Teenuse ligikaudu kaks minutit kulusid kasutaja täpsustusel
pärast „Avalda” vajutamist. Varasemate paigaldajate kordamine pole järgmine samm.

## Uus kitsas parandus

Teenuse pildid valmistatakse ühe kaupa ette juba vormi täitmise ajal. Esitamisel
kasutatakse sama faili valmis baite; originaalid ja taastamise võimalus säilivad.
Töövormi rubriikide ajutine lugemistõrge saab piiratud korduslugemise ning
võimaliku avamistõrke lubatud tehniline põhjus on suletud lisateabe all.
Kahe minuti täpset jaotust ega uut telefoni kiirust ettevalmistus ei tõenda.

## Üks käsk Macis

Laadi uus `selqiro-teenuse-fotod-ja-toovorm-20261207.zip` alla ja paki Downloads
kausta. Peata projektis töötav arendusserver. Käivita üks kord:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-fotod-ja-toovorm-20261207/uuenda.py" --publish
```

Käsk kontrollib tegelikku projekti, täpset `cf059d4` alust, kõiki lähtefaile,
indeksit, kinnitatud remote’i ja olemasolevaid sõltuvusi. Seejärel rakendab ta
ainult paketis nimetatud faile, käivitab uue sisu sihitud kontrollid ning värske
build’i ja teeb ühe piiratud commit’i ning non-force push’i. Andmebaasi,
Storage’i, sõltuvuste paigaldust ega teenusepakkuja seadistust ei käivitata.
macOS-i protsessikontroll sisaldab juba edukas jätkupakis kasutatud parandust.

## Pärast käsku

Saada Finderis valitud **selle jooksu JSON-raport**. Kui lõpus on `VALMIS`, saada
uue commit’i `Ready / Production` vaade. Varasemat `cf059d4` pilti pole vaja korrata.

Uue versiooni järel ava töökuulutuse uus vorm ja kontrolli väljade avanemist.
Kui tõrge kordub, ava „Tõrke lisateave” ning saada sealne etapp ja vealiik.
Järgmise tavapärase teenuse lisamise ajal vali pildid enne teksti lõpuni täitmist
ning jälgi, kui kaua kulub pärast „Avalda” vajutamist eduteateni. Ära esita
avaldamist mitu korda ooteaja lühendamiseks. Juba õnnestunud tavakuulutuse
kümne pildi katset selle muudatuse jaoks ei korrata.

Poolelioleva mustandi taastumist ei loeta avaldamise edust tõendatuks. Kui seda
kontrollid, oota salvestamise kinnitust ning ava sama brauseri ja profiili vorm
uuesti. See võimalus ei sünkrooni mustandit telefoni ja arvuti vahel.

## Peatumine

Säilita täpne `PEATATUD`-rida, selle jooksu raport ja päevikud. Paigaldaja
prindib `SAADA SEE FAIL:` ning avab Finderis just selle faili. Üldist reset’i,
varasema paketi kordust, mustandite tühjendamist ega sisu kustutamist ei tehta.
