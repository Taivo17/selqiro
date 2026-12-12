# Selqiro — V1 jälgimise kataloog vastu võetud

12.12.2026. Paigaldatud ja vastu võetud alus on
`main 1dacd60d804ad59947a2abb4ccc723617a03bd96`,
puu `a05568e846962d3d1e970433738017285cd1f577` (3629 faili).
Korrastuse tööharu on `work/v1-jalgimise-korrastus-20261212`;
[GitHubi mustand-PR #10](https://github.com/Taivo17/selqiro/pull/10) on avatud.
Korrastuse commit on `c853633d4a8c7cfa57279ccaf0d39dfd9d9b7eaa`,
puu `a9984b3a873da1e1986add3a3a278b9c983c8597`.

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

Kasutaja lubas 12.12 korrastuse eraldi tööharule saata ja avada mustand-PR-i.
See luba on täidetud; seda ei küsita uuesti. Paigaldatud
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
Kohalik SQL-fixture ja järgnev tegelik kataloogikäik on erinevad tõendid.
Varasemat `verification.json` faili vastuvõtuga ümber ei kirjutata.

## Maci kirjutusvaba kataloogikäik on vastu võetud

Kasutaja tagastas `selqiro-jalgimise-kontroll-20261212-raport-20261212-085657Z-0f818227337a.json`.
Käik toimus 12.12 kell **10:56:49–10:56:57 Europe/Tallinn** ja lõpetas
olekuga **READ_ONLY_CATALOG_CAPTURED**, `complete=true`, viga puudub.
Ükski inventeeritud objekt ei puudu; ülepiire ega ootamatuid ülekoormusi pole.

| Kinnitatud tõend | Tulemus |
| --- | --- |
| Paki/CLI/SQL seos | Manifest, 15 paki faili, 5 CLI pin’i ja nonce’iga SQL-i räsi/pikkus kattuvad. |
| Protsessid ja päringud | Üks READ ONLY kataloogipäring; 7 Git-lugemist enne ja 7 pärast; kõik 15 käsku lõppesid kinnitatult. |
| Kohalik lähtekoht | Sama `1dacd60` / `a05568e` enne ja pärast; jälgitav tööpuu puhas. |
| Parseri korduskontroll | Kataloog võeti uuesti vastu ja kokkuvõte kattub. |
| Nimetatud ulatus | 25 funktsiooni, 10 tabelit, 5 skeemi, 12 rolli, 20 liikmesust, 1 trigger ja 172 otsest sõltuvust. |

**Seda kataloogikäsku ei ole vaja uuesti käivitada ega uut raportit küsida.**
Pakk, varasemad päevikud ja kasutaja toorraport säilivad. Hoidlasse on lisatud
ainult kompaktne vastuvõtt ja räsid:
`proofs/legacy-following-cleanup-20261212/catalog-acceptance.json`.
Rakendusridu, jälgimisnimekirju, sõnumeid ega kontode sisu ei loetud.

## Mida kataloog kinnitas ja mida järgmisena teha

Neli vana jälgimise SECURITY DEFINER RPC-d on alles ning `anon` ja
`authenticated` rollidel on EXECUTE koos skeemi USAGE õigusega.
`store_follows` vana konto-ID-põhine RLS ja otseõigused ei moodusta uut
aktiivse profiiliga seotud V2 lepingut. Nullable identiteediseosed ei ole
kataloogi põhjal usaldusväärseks tunnistatud.

Täpsed leiud ja järgmise muudatuse piirid:
`docs/architecture/legacy-following-catalog-accepted-20261212.md`.
Vana lähteaudit jääb ajalooliseks:
`docs/architecture/legacy-following-retirement-audit-20261212.md`.
Kataloog kinnitab nimetatud struktuuri ja õigusi lugemise hetkel; see ei
ole kõigi HTTP kasutusteede, kogu andmebaasi ega V2 jälgimise vastuvõtt.

Järgmine funktsionaalne töö on **üks terviklik V2 jälgimise lahendus**:
autentitud konto, oodatud aktiivne identiteet, kanooniline omanik,
konto/sihtprofiili nähtavus ja mõlemapoolsed blokeeringud. **Jälgi / Lõpeta
jälgimine** annab serverile selge soovitud oleku; ebaselge vastus lepitatakse
lugemisega. Lukkude järjekord peab vältima vastastikuste jälgimiste ummikseisu.

Sama kaitstud migratsioon sulgeb neli vana jälgimise RPC-d ja aegunud
API-rollide otseõigused. Vana tabel ning seda kasutavad halduslugejad säilivad.
Teadmata või vastuolulisi vanu seoseid ei arvata, täideta ega aktiveerita
vaikimisi. Jagatud V2 abilisi ei eemaldata nime `v1` järgi.

**Live-kirjutust, V2 jälgimise teostust ega uut Production-paigaldust pole
käesoleva auditi ja dokumentide vastuvõtuga tehtud.** Main jääb `1dacd60`.

## Edasine tootejärjekord

Tekstipõhine tutvustus ja tootenäidiste avaliku ploki lõpetamine on
vastu võetud. Järgneb **jälgimine koos vana ligipääsu sulgemisega → piltidega
teated → päris Uudised**. Olemasolevaid näiteid ja pilte ei teisendata
uuteks teadeteks. Vanem sisu ja voog kasutavad serveris piiratud lehekülgi.

Sisude jaotus on failis `docs/architecture/profile-content-decision-20261211.md`
ja ülejäänud tööjärjekord failis `PRODUCT_WORK_QUEUE.md`. Varasemad fotode,
mustandist avaldamise, avaldamisaja järjestuse ja asukoha vastuvõtud säilivad.
