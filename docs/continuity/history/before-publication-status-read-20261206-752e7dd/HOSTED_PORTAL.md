# Selqiro — avaldamise järelteate ja ooteaja parandus

**86be11f** paigaldus on vastu võetud: tegelik SQL-järelkontroll, commit/push ja sama commit’i Ready / Production. Garaaz kontol õnnestus kaks järjestikust kümne fotoga avaldamist. Varasema SQL-paranduse käsku enam ei korrata.

## Üks uus käsk

Laadi alla ja paki Downloads-kausta lahti **selqiro-kuulutuse-avaldamise-parandus-20261206.zip**. Käivita Maci terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuse-avaldamise-parandus-20261206/uuenda.py" --publish
```

Pakett säilitab varem kinnitatud avaldamistulemuse, kuvab varasema keeldumise mustandi taastamise teatena, parandab automaatset lugemiskordust ja valmistab pilte kohapeal ette juba valimisel. Kinnitatud avaldamise vastus ei oota enam teist koristusringi. Fotod saadetakse serverisse alles Avalda vajutamisel.

Käivitaja kontrollib täpset 86be11f lähtealust, indeksit, main-haru ja origin/main seisu. Ta paigaldab ainult üle vaadatud failid, käivitab seotud sihitud katsed, kontrollib tööüleandmist ning teeb värske tootmisbuild’i. Pärast uusi täielikke lähte- ja indeksikontrolle loob ta ühe commit’i ja teeb tavalise fast-forward push’i. See pakett ei käivita SQL-i ega andmebaasiühenduse lugejat.

Saada terminali **SAADA SEE FAIL** real näidatud JSON-raport. Seejärel kontrollime sama uue commit’i Ready / Production seisu. Raport ja Verceli seis ei asenda telefoni kasutustee kontrolli.

## Kui käsk peatub

Saada sama jooksu raport või raporti puudumisel STOP-rida. Ära korda käsku ega kustuta selle päevikuid. Vanad kuulutused, fotod ja brauseri mustand jäävad alles.

## Telefoni kontroll pärast juurutust

1. Ava samas Chrome’is Garaaz konto kuulutuse lisamine. Vana juba kinnitatud tulemus peab avanema automaatselt. Esimesel korral võib vana päeviku lugemine veel vajalik olla; kinnitatud tulemuse juures piisab Lisa järgmine vajutamisest.
2. Täida üks uus kümne fotoga mustand. Oota mustandi salvestamise teadet, laadi leht uuesti ning kontrolli, et väljad ja fotod taastuvad.
3. Vajuta Avalda üks kord. Pane tähele klõpsust esimese saatmisteateni ja lõpliku kinnituseni kuluvat aega. Kontrolli avalikus vaates kõiki kümmet fotot.
4. Mine avalikule lehele ja seejärel Minu ala kaudu tagasi lisama. Varem kinnitatud tulemus ei tohi muutuda Kontrolli tulemust veaks; Lisa järgmine avab puhta vormi eeltäidetud asukoha ja senise valuutamäluga.

Kui tekib tõrge, piisab selle vaatest või kopeeritud tõrkeinfost. Ära eemalda selleks kuulutust ega puhasta brauseri andmeid. Uue paranduse tegelikku kiirusevõitu ei ole enne seda katset mõõdetud. Teenuste ja töö voogude ühtlustamine jätkub pärast tavakuulutuse kinnitamist.
