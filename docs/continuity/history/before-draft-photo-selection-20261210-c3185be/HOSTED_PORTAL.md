# Selqiro — pildisaatmise parandus

10.12.2026: kahe hommikuse SOURCE PUT-i vastus oli 403 AccessDenied.
V1 sulgemise järel alles jäänud kaks sõnumipiltide reeglit nõuavad õigusi juba
suletud tabelile ja blokeerivad ka kuulutusepildi kontrolli. Viga on täpsete
policy-määratlustega lokaalselt korratud. Uus pakett eemaldab need kaks reeglit
ning parandab hobusekuulutuse taastamisvaate.

## Üks paigalduskäsk

Laadi vestlusest **selqiro-pildisaatmise-parandus-20261210.zip**, paki see
Downloads-kaustas lahti ja käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pildisaatmise-parandus-20261210/uuenda.py" --publish
```

Pakett kontrollib main 46a5e53, kinnitatud remote’i, kogu lähtepuud/indexit ja
olemasolevaid sõltuvusi. See paigaldab ettevalmistatud lähtekoodi, teeb sihitud
kontrollid ja värske build’i. Seejärel kontrollib ta muutmise täpset DB-alust,
eemaldab ühe tehinguga ainult kaks kasutuseta Storage-policy’t ning kinnitab
seisu eraldi lugemisega. Alles seejärel teeb ta commit’i ja push’i.

Kontosid, kuulutusi, mustandeid, fotobaitide objekte ega vana diagnostika andmeid
ei kustutata. V1 ligipääsu sulgemine ja SOURCE-i oma õiguskontroll säilivad.
Kadunud SQL-vastuse järel sama kirjutust uuesti ei saadeta.

Lõpus kuvatakse **SAADA SEE FAIL: <täpne absoluutne tee>** ning Finder proovib
valida selle jooksu JSON-raporti. Saada fail ka STOP-i korral. Kui raportit
pole loodud, saada STOP-rida. Vanu paigaldajaid ega diagnostikaid ei korrata.

## Olemasolev piltideta mustand

Tee see pärast terminali VALMIS-tulemust ja uue commit’i **Ready / Production**
kinnitust. Vana **Jätka** kontrollib juba saadetud päringut, mille salvestamine
keelduti; see ei alusta uut pildisaatmist ka algfotode uuesti valimisel.

1. Ava samas brauseris ja sama identiteediga vana pooleli toiming.
2. Vajuta **Katkesta toiming** ja oota kinnitust **Toiming on katkestatud**.
3. Ava **Minu ala** ning olemasoleva **Mustand**-kuulutuse juures **Muuda**.
4. Vali **Lisa fotosid**, lisa fotod ja vajuta **Avalda kuulutus**.

Maci katses on see Taivo Garaazi olemasolev „hobutest” mustand.
Serveris olev kuulutuse rida ning tekst säilivad; uut tühja kuulutust ei täideta.
Tagasi tühja lisamisvormi pöördumine ega brauseri andmete kustutamine pole vajalik.
Kui katkestamist ei saa kinnitada, jäta seis alles ja saada kuvatav teade.

## Tõendi piir

Kohalik SQL-regressioon, täpsete SQL-failide kontroll, UI brauserikatsed ja build
on ettevalmistuse tõendid. Maci paigaldus, DB-muudatus, commit/push, Production
ning tegelik piltidega avaldamine kinnitatakse eraldi. Varasemad õnnestunud
kontrollid jäävad nende algse sisu ja ulatusega alles.

Põhjus, esmased allikad ja kontrollid on
`docs/architecture/source-storage-policy-repair-20261210.md`-s.
