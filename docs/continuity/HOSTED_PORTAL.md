# Selqiro — pildi saatmise logide jätk

10.12.2026: kasutaja esimese diagnostika andmebaasiosa on vastu võetud.
Kaks hommikust hobusekatset ja esimese foto avatud seansid on leitud, kuid
provider'i osi polnud kontrollimisel salvestunud. OSALINE tuli logipäringu veast.
Pildi saatmise algne HTTP põhjus on veel teadmata.

## Üks järgmine tegevus

Laadi vestlusest **selqiro-pildilogide-jatk-20261210.zip**, paki see
Downloads-kaustas lahti ja käivita Terminalis üks kord:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pildilogide-jatk-20261210/loe_logi.py"
```

Uus pakett kontrollib olemasolevat Maci lähte- ja Git-seisu, kasutab täpselt
12:22 Eesti aja kontrolli säilinud privaatset raportit ning küsib ühe GET-iga
ainult nende kahe katse Storage-logisid. Edukat andmebaasipäringut ei korrata.
Uut fotot, kuulutust, SQL-i ega Git-muudatust ei saadeta/rakendata.

Lõpus kuvatakse **SAADA SEE FAIL: <täpne absoluutne tee>** ja Finder proovib
valida selle jooksu JSON-raporti. Saada see fail ka OSALISE tulemuse korral.
Kui raportit ei loodud, saada STOP-rida. Varasemad päevikud ja koopiad säilivad;
raportit ei otsita vanade Downloads-failide uuemuse järgi.

## Taastamisvaade

Taastatud hobusekuulutuse kõrval avanenud tühi tavakuulutuse vorm on eraldi UI-viga.
Parandus on commit'is `2ceaede`, harus `work/hobuse-taastamisvaade-20261210`,
draft PR-is #2. Kohalik build, 6 brauserijuhtu ja 104 varasemat asjakohast testi
läbisid. See pole veel Macis/main'is rakendatud ega Productionis kinnitatud.
Pooleli hobusetoiming ning eraldi tavakuulutuse mustand säilivad.

Praegu pole vaja alumist tühja vormi täita ega „Vaata toimingu andmeid” paneelist
rohkem pilte saata. See paneel kuvab sisestatud sisu, mitte veakoodi.

## Tõendi piir

See on uus logide lugemise pakett, mitte avaldamisparandus. Vana diagnostikapaketti
pole muudetud. Täpne uus SELECT läbib kohaliku sqlparser 0.64.0 parseri, mille
juures eelmine scalar-WITH päring ebaõnnestub. Päris teenuse vana veateksti
raportis ei säilitatud. Hosted logivastus vajab kasutaja käivitust.

Raportis kinnitatud DB-seis jääb oma 12:22 vaatlusajaga tõendiks. Tühi logitulemus,
hiljem aegunud allkirjaaken ega HTTP 403 üksi ei määra saatmise veapõhjust.
Õigusi ei laiendata oletuse alusel. Vanu paigaldajaid ega õnnestunud DB-kontrolli
uuesti ei käivitata.

Aktiivne tööjärg salvestub draft PR-is #1 ja UI kandidaat eraldi draft PR-is #2.
Täpsed räsid ning kontrollipiirid: `horse-source-log-continuation-20261210.json`.
