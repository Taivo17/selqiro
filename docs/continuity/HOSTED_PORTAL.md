# Praegune paigaldus — töövormi lugemine ja avaldamise tagasiside

## Vastu võetud seis

`bfbdeadde71b2e0a4bcdf3ffd769b950c5097b32` on tegeliku paigaldusraporti,
Git-puu ja sama commit’i `Ready / Production` kuvatõmmisega kinnitatud.
Varasemat `selqiro-teenuse-fotod-ja-toovorm-20261207` käsku ei korrata.

Telefonis Garaaz töövormi avamise tõrge on `policies / lock_not_available / 500`.
Täidetud mustand säilis taaslaadimisel. Hilisemad kuvatõmmised kinnitavad, et
salvestamist takistab aegunud kohavaliku kinnitus. Paide jääb vormis valituks,
kuid vajalik teade asub avaldamisnupust kaugel. Avaldamise edu pole kinnitatud. Teenuse kümne pildiga avaldamine õnnestus umbes 1 minuti
30 sekundiga pärast „Avalda” vajutamist.

## Uus parandus

Pakett muudab töövormi reeglite lugemise nii, et see ei võta kirjutamise
profiiliridade lukke. Kirjutamise õigused, lukud ja nõusolekukontroll säilivad.
Avaldamise teade ning taastamistegevused asuvad avaldamisnupu juures.
Aegunud valiku korral avab „Vali asukoht uuesti” sama koha otsingu; muu sisestus
säilib. R2 juhend arvestab viimaseid kuvatõmmiseid, kontrollitud kood on sama.

Uus SQL-parandus on ainult `get_my_job_policies_v1` lugemisfunktsioonile.
Varasemaid SQL-pakette ei korrata. Poolelioleva töö taotluse võtmed ja mustand
säilivad; ebaselge tulemuse tõttu ei looda automaatselt uut kuulutust.

## Üks käsk Macis

Laadi `selqiro-too-avaldamise-parandus-20261207-r2.zip` alla ja paki Downloads-kausta.
Käivita üks kord:

```bash
python3 -I -B "$HOME/Downloads/selqiro-too-avaldamise-parandus-20261207-r2/uuenda.py" --publish
```

Käsk kontrollib tegelikku projekti, täpset `bfbdead` lähtealust, indeksit,
main-haru, kinnitatud remote’i ning olemasolevaid sõltuvusi. Uue SQL-paranduse
eelkontroll loeb ainult vajalikku metadata’t. Sihitud rakenduskontrollide ja
värske build’i järel rakendatakse üks kitsas SQL-parandus ning kontrollitakse
järelseisu. Seejärel tehakse üks kavandatud commit ja non-force push.

## Pärast käsku

Saada Finderis valitud **selle jooksu JSON-raport**. Kui lõpus on `VALMIS`, saada
uue commit’i `Ready / Production` vaade.

Pärast uue versiooni Ready / Productioni laadi telefonis sama Garaaz töövorm
üks kord uuesti. Aegunud kohavaliku korral vajuta „Vali asukoht uuesti” ning
vali Paide pakutud loendist uuesti. Seejärel avalda sama täidetud töökuulutus.
Kui vorm pakub esmalt sama katse kontrollimist või jätkamist, kasuta seda
tegevust. Kinnitatud avaldamise järel peab „Lisa järgmine” avama uue tühja
vormi. Uue tõrke korral saada nupu juures olev teade; brauseriandmeid ega
mustandit ei ole vaja tühjendada.

Eraldi uut tavakuulutuse või teenuse kümne pildi korduskatset selle paketi jaoks
pole vaja. Teenuse kiiruse täpne etappide jaotus jääb eraldi uurimise piiriks.

## Peatumine

Säilita täpne `STOP:`-rida, selle jooksu raport ja päevikud. Paigaldaja
prindib `SAADA SEE FAIL:` ning avab Finderis just selle faili. Tundmatu SQL-i
tulemuse järel ei käivitata apply-käsku uuesti; lubatud järel-lugemine peab
kinnitama täpse uue seisu. Muidu jääb commit/push peatuma ja raport selgitab
põhjust.
