# Selqiro — V1 jälgimise korrastus enne V2 serverilepingut

12.12.2026. Paigaldatud ja vastu võetud alus on
`main 1dacd60d804ad59947a2abb4ccc723617a03bd96`,
puu `a05568e846962d3d1e970433738017285cd1f577` (3629 faili).
Praegune tööharu on `work/v1-jalgimise-korrastus-20261212`.

## Profiili lihtsustamise vastuvõtt on lõpetatud

Maci sama jooksu raport kinnitab väljalaske lõpetamist ja põhiharusse
avaldamist. GitHubi lugemistulemus kinnitab täpset commit’i, puud ja
vanemat `9d893f0`. Kasutaja Verceli kuvatõmmisel on sama `1dacd60`,
**Ready 24s / Production**. Töölaua profiili kuvatõmmisel järgneb
tekstipõhisele **Tutvustusele** **Pakutavad teenused**; tootenäidiste
plokki ei ole ning profiili päis, asukohateave ja kaart on nähtaval.

Vastuvõtu täpne ulatus ja tõendite räsid on failis
`profile-simplification-accepted-20261212.json`. Uut mobiili,
ettevõtteprofiili, tutvustuse salvestamise ega pakkumise avamise ja
profiilile naasmise kasutuskatset töölaua kuvatõmmisest ei järeldata.

Maci jooks läbis 10/10 ettenähtud Node-testi, genereeritud üleandmise
kontrolli ning Next.js 16.4.6 build’i 68 teega. Varasem kohaliku lähteetapi
10 testi, 11 kontrollitud komponendi-brauserijuhtu, lint ja build on
muutmata tõendifailis `proofs/profile-simplification-20261211/verification.json`.
Need on lõpetatud profiili lihtsustamise tõendid.

**Selle paketi paigaldajat ei ole vaja uuesti käivitada.** Varasema main
`1dacd60` dokumentides leiduv ootel-staatus kirjeldab väljalaske ettevalmistust.
See säilib Git-ajaloos ning on 12.12 vastuvõtuga asendatud. Olemasolevad
paigaldusraportid, paketid ja päevikud säilivad.

## Piiratud lähtekoodikorrastus on kontrollitud

Kasutaja tõi esile, et V1 jälgimine oli juba olemas ja V2 töökindlus nõuab
varasema pooleli teostuse korrastamist. Eemaldatud on kümme kasutuseta faili:
vana päis ning üheksast failist koosnev legacy discovery moodul. Vanade
teede ja juursuunamise testid vastavad vastu võetud otse kuulutustesse
avanemisele.

Selle töö ulatus on jälgimine, varasem voog/navigatsioon ja vanade aadresside
kontroll. See ei ole kogu andmebaasi korrastamise vastuvõtt. Täpne failide,
kasutusseoste ja serveri kontrolliküsimuste kaart on failis
`docs/architecture/legacy-following-retirement-audit-20261212.md`.

Lähtekood on harul `work/v1-jalgimise-korrastus-20261212`. Paigaldatud
Production-alus on endiselt `1dacd60`; käesolevat korrastust pole Maci ega
Productioni paigaldatud. Live-andmebaasi õiguste muudatust pole tehtud.
V2 kasutuses olevaid jagatud API-sid ja serverifunktsioone hinnatakse nende
tegeliku kasutuse, mitte nimes oleva `v1` järgi.

## Kohalike kontrollide tulemus

| Kontroll | Tulemus ja tõendi piir |
| --- | --- |
| Rakenduse sihitud testid | 83/83 läbisid. |
| Värske Next.js build | Läbis 68 teega; build ID `udgkegLF_fW4r6tSP3_cD`. |
| Tegelik kohalik HTTP server | 6/6 ümbersuunamise ja 404 kontrolli läbisid. |
| Kataloogipäring | 14/14 kontrolli läbisid eraldatud native PostgreSQL 17.6 fixture’is. |
| Kataloogi parser | 21/21 kohalikku testi läbisid. |
| Maci lugeja töövoog | 17/17 sünteetilist testi läbisid; päris Maci CLI-d ega teenust neis ei kasutatud. |
| Paketi töövoog | 8/8 kohalikku testi läbisid. |

Brauserikatse jäi tegemata, sest testikeskkonnas puudus Chromiumi binaar.
Uut GUI-, mobiili- ega hydration-tõendit ei ole. Kuus HTTP-kontrolli tõendavad
serveri vastuseid oma piiratud ulatuses. Puuduv brauserikatse ei takista
lähtekoodiauditi ega kirjutusvaba kataloogipaketi jätkamist.

Täpsed käsud, tulemused ja piirid:
`proofs/legacy-following-cleanup-20261212/verification.json`.
Kohalik SQL-fixture ei tõenda praeguse live Supabase’i õigusi; selleks on
järgmine kirjutusvaba kataloogilugemine.

## Käivita üks kirjutusvaba Maci kataloogikontroll

Valmis pakett on **selqiro-jalgimise-kontroll-20261212.zip**. Laadi see alla
ja paki Downloads-kaustas lahti. Käivita Maci terminalis täpselt:

```bash
python3 -I -B "$HOME/Downloads/selqiro-jalgimise-kontroll-20261212/loe_seis.py"
```

Lugeja kontrollib olemasolevat `/Users/taivo/selqiro` projekti, täpset
paigaldatud `1dacd60` alust ja seotud Supabase’i sihti. Ta kasutab olemasolevat
viie faili järgi fikseeritud CLI-d **2.117.0** ning selle senist ühendust.
Rakenduse lähtekoodi selle käsuga ei paigaldata ega avaldata.

Tehakse **üks READ ONLY kataloogipäring** 25 nimetatud funktsiooni ja
10 tabeli metaandmete kohta. Nimetatud ulatus hõlmab jälgimistabeli struktuuri,
RLS-i, poliitikaid, õigusi, piiranguid, indekseid, triggereid, RPC-sid ja
nende otseseid autoriteedi sõltuvusi. Tabeliridu, jälgimisnimekirju ega
profiilide sisu ei loeta. Päring lõpeb `ROLLBACK`-iga; sellel on tähtaja ja
väljundi suuruse piir ning automaatset kordust ei tehta.

Lõpus näitab rida **SAADA SEE FAIL:** selle sama jooksu uut raportit
Downloads-kaustas; lugeja valib täpselt selle faili Finderis. Raporti nimi
algab `selqiro-jalgimise-kontroll-20261212-raport-`. **Saada see raport siia
vestlusse**, et jätkata sama auditit värske live-kataloogi alusel.

Kui käik peatub, saada sama jooksu raport. Kui raportit ei loodud, saada
STOP-rida. Varasemad raportid ja päevikud säilivad. Osaline või piirist
suurem kataloogitulemus märgitakse raportis eraldi; see vajab ülevaatust
ning ei tähenda andmebaasi parandamist.

## Jätkamine pärast raportit

Värske kataloogiraport tuleb üle vaadata **enne V2 jälgimise migratsiooni
või kirjutuslepingu tegemist**. Vana SQL-allika põhjal ei väideta, millised
õigused live-andmebaasis tegelikult kehtivad. Kitsas lugemisulatus ja selle
piirid on kirjas 12.12 auditidokumendis; varasem analüüs on failis
`docs/architecture/profile-introduction-following-audit-20261210.md`.

V2 jälgimise leping seob autentitud konto, oodatud aktiivse identiteedi ja
sihtprofiili. **Jälgi / Lõpeta jälgimine** annab serverile selge soovitud
oleku ning kasutab kontrollitud vastust. Vana pimedalt ümberlülitav RPC ja
kogu jälgimisnimekirja brauserisse lugemine ei ole selle lepingu alus.

## Edasine tootejärjekord

Tekstipõhine tutvustus ja tootenäidiste avaliku ploki lõpetamine on
vastu võetud. Järgneb **jälgimine → piltidega teated → päris Uudised**.
Olemasolevaid näiteid ja pilte ei teisendata automaatselt uuteks teadeteks.
Teadete vanem sisu ja Uudiste voog kasutavad serveris piiratud lehekülgi.

Sisude jaotus on failis `docs/architecture/profile-content-decision-20261211.md`
ja ülejäänud tööjärjekord failis `PRODUCT_WORK_QUEUE.md`. Varasemad fotode,
mustandist avaldamise, avaldamisaja järjestuse ja asukoha vastuvõtud
säilivad oma tõendiulatuses.
