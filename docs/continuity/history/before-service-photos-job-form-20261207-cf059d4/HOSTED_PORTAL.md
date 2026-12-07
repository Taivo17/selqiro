# Selqiro — teenuste ja töö mustandi ning avaldamise ühtlustamine

## Vastu võetud lähtealus

`76e92fd` tegelik Maci paigaldusraport, matching `Ready / Production` ja kasutaja telefoni Garaaz kümne pildiga kuulutus koos järgmise uue vormi veatu avanemisega on vastu võetud. Loomist katsetati ainult telefonis Garaaz alt. Arvuti avaliku loendi kuvatõmmis ei tähenda arvutis või Milline Vedu alt lisamise katset. Sama paigaldust ja õnnestunud tavakuulutuse katset ei korrata.

Tõend: `publication-status-applied-20261206.json`. Järgmine kokkulepitud töö on teenuste ja töö mustandite ning avaldamistulemuse taastamise ühtlustamine.

## Uus rakenduseparandus

Pakett: `selqiro-teenuste-ja-too-tookindlus-20261206.zip`.

Paki see Maci Downloads-kausta lahti. Seejärel käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuste-ja-too-tookindlus-20261206/uuenda.py" --publish
```

Käsk kontrollib `/Users/taivo/selqiro` projekti, täpset `76e92fd` lähtealust, indeksit ja `main` kaugallikat. See rakendab ainult paketi faile, käivitab sihitud testid, tööüleandmise kontrolli ning ühe värske build’i ja teeb seejärel piiratud commit/push’i. Downloads-kausta tekib sama jooksu JSON-raport.

Uuendus ei käivita SQL-i, Storage-toiminguid, sõltuvuste paigaldust ega teenusepakkuja seadistamist. Juba vastu võetud andmebaasiparandust ei korrata.

## Pärast tegelikku paigaldust

Võta vastu selle uue jooksu raport ja Vercelis sama commit’i `Ready / Production`. Seejärel kontrolli kasutaja jaoks uusi käitumisi:

- Teenuse sisestatud väljad ja valitud pildid säilivad samas brauseris enne avaldamist tehtud lehe uuesti avamisel.
- Teenuse avaldamise järel avaneb „Lisa järgmine teenus” kaudu uus vorm ilma vana veata.
- Töökuulutuse sisestatud väljad/asukoht säilivad enne avaldamist. Avaldatud töö järel avaneb „Lisa järgmine tööpakkumine” kaudu uus vorm.

Töökuulutusel ei ole pildigalerii üleslaadimist. Mustandi kohalik taastamine ei ole seadmete vaheline sünkroonimine. Varasemat edukat tavakuulutuse kümne pildi testi pole selle muudatuse vastuvõtuks vaja uuesti teha.

## Kui käsk peatub

Säilita selle jooksu JSON-raport ja täpne `STOP`-rida. Päevikuid, brauseriandmeid, mustandeid, pooleliolevaid katseid, kuulutusi ega pilte ei kustutata tõrke kõrvaldamise nimel. Parandaja ei hakka kinnitamata testi, build’i ega tundmatu tulemusega kirjutust automaatselt kordama. Järgmine samm lähtub raportist.

Varasemad kolm seisufaili on säilitatud kataloogis `history/before-service-job-reliability-20261206-76e92fd/`.
