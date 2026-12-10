# Selqiro — asukohaotsingu vastuvõtt ja järgmine kasutuskontroll

09.12.2026 asukohaotsingu paigaldus on lõpetatud. Kasutaja raport kinnitab
ühe SQL-rakenduse, eraldi järelkontrolli ning commit/push'i:
`46a5e53a4d56ce2026c765319263c3a54200f593`.
Kasutaja 21:46:28 kuvatõmmis kinnitab sama commit'i **Ready / Production**.
GitHubi `main` vastas sellele commit'ile ka selles vestluses.

Vanu `uuenda.py`, `jatka.py` ja diagnostika käske ei korrata.
Selle vastuvõtu jaoks uut Terminali käsku ei ole.

## Avalikus portaalis juba kontrollitud

- Türi soovituse kinnitamine ning kauguse järgi järjestatud kuulutused.
- Türi/Eesti säilimine Kuulutuste, Teenuste ja Töö vahel.
- Kuulutuse 221 avamine ja lehe enda tagasinupuga sama otsingu taastamine.
- Soome valik eemaldab Eesti keskpunkti; tühi tulemus säilitab Soome.
- Valga/Eesti kohavalik, riigikontekst ning muutunud kaugusjärjestus.
- Kogu Eesti vaade näitab ka vanemaid pakkumisi. `Näita rohkem`
  lisas esimesele 30 tulemusele kolm: 33 unikaalset pakkumislinki ning
  esimese 30 järjekord säilis.
- Kaugtöö vaade kasutab uudsust ja selgitab kauguse puudumist.
  Selles katses oli kaugtöö tulemus tühi.

Need on välja logitud töölauabrauseri vaatlused. Need ei kinnita telefoni,
uut avaldamist, konto/mustandi mõju, autentitud blokeeringuid ega suure koormuse
taluvust. Valga puhul polnud sobivat Läti võrdluspakkumist; katse kinnitas
kohavaliku ja konteksti, mitte uut piiriüleste andmete kontrollpaari.

## Üks järgmine kontroll — telefonis uus hobusekuulutus

1. Ava oma tavalises telefonibrauseris Selqiro ja alusta üht uut
   testhobusekuulutust. Vali asukohaks näiteks **Paide** ning vajuta
   sobivale asulasoovitusele. Üks foto on selle asukohakontrolli jaoks piisav.
2. Avalda ja veendu, et salvestatud kuulutus avaneb ning valitud asukoht on õige.
3. Ava **Kuulutused**, vali **Eesti** ja kinnita otsingukohaks **Türi**.
   Uus Paide pakkumine peab olema lähedusotsingus leitav, ligikaudu 12 km kaugusel.
   Märksõna kasutamisel vali kuulutusele antud nimi.
4. Muuda otsinguriik korraks **Soomeks**, seejärel vaata Minu alal,
   et profiili põhiasukoht jäi samaks. Otsingukoht ei muuda profiili.

Saada lühike tulemus ning vea korral kuvatõmmis koos tegevusega, mille järel
viga tekkis. Sobivaid vanu pakkumisi ei muudeta pelgalt lähedusotsingusse
ilmumiseks; ilma kinnitatud punktita vana sisu jääb riigivaatesse.

## Järgmise arendussammu alus

Autoriteetne seis on `CURRENT_STATE.json` ja sellest genereeritud
`../99_V2_HANDOFF_NEXT_CHAT.md`. Vastuvõtu täpne tõend ja piirid:
`discovery-location-accepted-20261209.json`.

See dokumentatsiooni vastuvõtt on eraldi harus
`work/asukohaotsing-vastuvott-20261209`; seda ei eeldata kasutaja Macis
ega Productionis rakendatuks. Järgmine lähtekoodi muudatus alustab Maci
tegeliku HEAD-i, tööpuu/indexi ja kinnitatud remote'i kontrollist.
