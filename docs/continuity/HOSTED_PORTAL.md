# ASUKOHT-2 — jätk pärast eelseisu võrdluse parandust

01.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`;
loetav üleandmine genereeritakse sellest faili `docs/99_V2_HANDOFF_NEXT_CHAT.md`.

## Tegelik seis

Ettevõtte aadressipunkt ja selgem valik/salvestamine on vastu võetud commitis
`9b338fa7bf1a8c72732a68cc91591872dd84a640` (Ready / Production ja kasutaja
vastuvõtt). Varasemaid profiili või kaardi paigaldajaid ei korrata.

ASUKOHT-2 114 faili on Macis paigaldatud. 01.12 läbisid 555 sihitud kontrolli,
üleandmise kontroll ja värske build. Järgnenud andmebaasi lugemiskontroll peatus
enne SQL rakendamist ning commit/push-i. 12.03 diagnostika kinnitas säilinud
allikad, indexi, sõltuvused, kontrollilogid ja build’i ning leidis ainult
kuulutuse/teenuse võrdluskataloogi testbaasist pärinenud erinevused.

## Üks järgmine tegevus

Kasuta ainult uut `selqiro-pakkumiste-asukoha-jatk-20261201.zip` paketti.
Pärast Downloads-kausta lahtipakkimist käivita üks kord:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pakkumiste-asukoha-jatk-20261201/jatka.py" --publish
```

Jätk kontrollib päris Maci/Giti seisu ja mõlema viimase käigu täpseid raporteid.
See parandab sama 114-failise muudatuse sees SQL-i võrdlusaluse ja dokumendid.
Rakendus, testid ja tegelik uus SQL-teostus säilivad bait-baidilt. Läbinud 555
rakenduskontrolli ja build’i ei korrata; muudetud üleandmist kontrollitakse.

Järgneb värske range andmebaasi eelseisukontroll, üks SQL-tehing koos kontrolliga
enne COMMIT-i, päris pärast-COMMIT kinnitus ja sõltumatu järelkontroll. Ainult
kinnitatud käik teeb commit/push-i. Kavandatud pealkiri on **Copy confirmed
profile location into new offer drafts**.

Saada real **SAADA SEE FAIL** näidatud uus JSON-raport. Finder valib täpselt selle
uue faili. Peatumisel säilivad tehtud sammud ja päevikud; ära korda ühtegi
paigaldajat ega SQL-i. Kui raportit ei tekkinud, saada `PEATATUD`-rida.

## Pärast kinnitatud raportit

Kontrolli sama uue commit’i Verceli Ready / Production olekut ja tee kolme vormi
vastuvõtt juhise `OFFER_LOCATION_INSTALL_20261130.et.md` järgi. Uue mustandi
algkoht pärineb aktiivsest profiilist; käsitsi muudetud koht ning taastatud
mustand säilivad. Pakkumise koht ei liigu profiili hilisema muutmise tõttu.

ASUKOHT-2 tootmise vastuvõtt on selle seisukirje koostamisel ootel. Vanu pakkumisi
ei täideta, hobuste töövoogu ei muudeta. ASUKOHT-3, ASUKOHT-4 ning konto
kustutamine järgnevad oma järjekorras.
