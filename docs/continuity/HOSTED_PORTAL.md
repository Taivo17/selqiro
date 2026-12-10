# Selqiro — hobusekuulutuse pildi saatmise kontroll

10.12.2026: uus hobuse avaldamine jäi telefonis ja arvutis pooleli.
Mustand on alles. Esimese foto saatmise täpne teenusepoolne põhjus vajab lugemist.
Kahe korraga avatud vormi viga on lähtekoodist tuvastatud, kuid parandust ei
ole veel rakendatud. Rakenduse alus on main `46a5e53`.

## Üks järgmine tegevus

Laadi vestlusest **selqiro-pildisaatmise-kontroll-20261210.zip**, paki see
Downloads-kaustas lahti ning käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pildisaatmise-kontroll-20261210/loe_seis.py"
```

Pakett kontrollib tegelikku Maci lähte- ja Git-seisu, loeb kell 09–11 Eesti aja
loodud mitteavaldatud hobusekatsete praegust pildiseisu ning küsib samade katsete
Storage-logide kitsast väljavõtet. See ei avalda, saada pilti uuesti ega muuda
rakenduse, andmebaasi, Storage'i või Verceli seadeid.

Lõpus kuvatakse **SAADA SEE FAIL: <täpne absoluutne tee>** ja Finder proovib
valida selle jooksu JSON-raporti. Saada see fail. Osalise tulemuse korral saada
sama jooksu raport; kui raportit ei loodud, saada STOP-rida. Varasemaid raporteid
uuemuse järgi ei valita, päevikuid ega koopiaid ei eemaldata.

## Praeguse brauserivaate tähendus

Ülemine „hobutest”, Tarbja ja kahe foto kirjeldused kuuluvad taastatud
hobusetoimingule. Selle all nähtav tühi tavakuulutuse vorm ning Türi eeltäide
kuuluvad uuele redigeeritavale mustandile. Need ei tohi korraga avatuna olla.
Alumist tühja vormi pole vaja täita. Praegune mustand ning taastamisandmed säilivad.

„Vaata toimingu andmeid” kuvab sisestatud sisu; täpset veakoodi seal ei ole.
Rohkem kuvatõmmiseid sellest paneelist pole praegu vaja. Fotode kirjelduste arv
ja varasem lokaalne ettevalmistus ei tõenda piltide jõudmist Storage'i.

## Tõendi piir

See on kontrollpakett, mitte avaldamisparandus. Selle 77 kohalikku sihitud
kontrolli ei kinnita Maci Keychaini, pilve vastust ega tegelikku avaldamist.
Tühi logitulemus ei tõenda saatmise puudumist. Praegune seansiolek ei asenda
nurjumise hetke logi. Varem loodud ja täna jätkatud katse võib olla ajalimiidist väljas.

Eilne asukohaotsingu paigaldus ja Ready / Production on varasema tõendi ulatuses
vastu võetud. Vanu paigaldajaid ja SQL-i ei korrata. Dokumentatsiooni tööjärg
on eraldi harus `work/asukohaotsing-vastuvott-20261209` ning draft PR-is #1;
seda ei eeldata Macis ega Productionis rakendatuks.

Täpsed lähtekoodi- ja paketitõendid on
`horse-source-upload-diagnostic-20261210.json` ning
`../architecture/horse-source-upload-diagnostic-20261210.md`.
