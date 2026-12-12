# Selqiro — V2 jälgimise väljalase valmis

12.12.2026 Europe/Tallinn. Paigaldatud ja vastu võetud alus on
`main 1dacd60d804ad59947a2abb4ccc723617a03bd96`,
puu `a05568e846962d3d1e970433738017285cd1f577` (3629 faili).
Tööharu on `work/v1-jalgimise-korrastus-20261212`;
[GitHubi mustand-PR #10](https://github.com/Taivo17/selqiro/pull/10) koondab
varasema lähtekorrastuse ja uue tervikliku jälgimislahenduse.

## Mis on valmis

Avalikul profiilil saab autentitud kasutaja valida **Jälgi / Lõpeta
jälgimine**. Valik kuulub tema aktiivsele profiilile. Server kontrollib
konto ja identiteedi omandit, profiilide saadavust ning mõlemapoolseid
blokeeringuid. Eraisiku ja ettevõtte jälgimisvalikud jäävad eraldi.

Kirjutus edastab selge soovitud oleku koos revisjoniga. Kadunud või
hilinenud vastus ei käivita automaatset vastupidist tegevust; tulemus
lahendatakse kontrolllugemisega. Konto/profiili/tokeni/nähtavuse vahetus
lõpetab vana kliendiseansi.

Üks kontrollitud SQL tehing loob uue privaatse paariseisu ja sulgeb neli
vana jälgimise RPC-d ning vana tabeli ja veergude API õigused. Vana tabel,
selle read ja halduslugejad säilivad. Vana õiguste mudeli kaudu tekkinud
seoseid ei võeta vaikimisi usaldatud V2 jälgimistena üle. Kasutuses olevaid
jagatud omandi-, asukoha- ja blokeerimisabilisi ei suleta.

Pakett sisaldab ka kümne kasutuseta V1 rakenduse lähtefaili ja ühe vana
testifaili eemaldamist. Piltidega teateid ega uudistevoogu see väljalase
veel ei ava. Tutvustus jääb tekstipõhiseks; tootenäidiste plokk jääb ära.

## Värsked kontrollid

| Kontroll | Tulemus ja piir |
| --- | --- |
| Rakenduse testid | 106/106 läbisid; sh kliendi/sessioni, transpordi ja 5 tegeliku hooki integratsioonikatset. |
| PostgreSQL17.6 | 43/43 läbisid päris kohalikus sünteetilises andmebaasis, non-superuser postgres all. Sisaldab mitut samaaegset ühendust ja kogu guarded apply/readback tehingut. |
| Paigaldaja | 20/20 katkestuse/jätkamise/raporti katset ja 6/6 paketi tervikluse katset läbisid. Maci ega live-teenust neis ei kasutatud. |
| Next.js build | Läbis 68 teega, build ID `KVftxRqqJhLipwyf-qjmD`; 948 sisendfaili räsi jäid muutumatuks. |
| Brauser | Tegelik käivitus ei jõudnud lehe loomiseni: Chromiumi binaar puudub. Lõpliku fixture-bundle'i koostamine läbis, kuid 0 brauserijuhtu jooksis. |

Kontrollide käsud, failiräsid ja piirid:
`proofs/profile-following-v2-20261212/verification.json`.
SQL leping: `docs/architecture/profile-following-v2-20261212.md` ning
`supabase/releases/profile-following-v1/README.md`.

## Konkreetne järgmine samm

Lahti pakitud Maci väljalase:

```bash
python3 -I -B "$HOME/Downloads/selqiro-v2-jalgimine-20261212/uuenda.py" --publish
```

Paigaldaja kontrollib kogu täpset aluspuud, indexit ja sõltuvusi; säilitab
muudetavate/eemaldatavate failide varukoopiad ning teeb värsked testid ja
buildi. SQL-eelkontroll võrdleb vastu võetud kataloogiseisu. Üks tehing
lisab uue lepingu ja sulgeb vana ligipääsu; eraldi lugemine kinnitab mõlemad
enne main commit/pushi. Ühe kirjutuskatse kavatsus salvestatakse enne selle
käivitamist. Ebaselge SQL-vastus lubab jätkamisel ainult kontrolllugemist.

Sama käsk jätkab selle paketi päevikust. Päeviku tekke järel väljastatakse
iga lõpetamise või katkestuse kohta unikaalne Downloads JSON-raport ja
`SAADA SEE FAIL:` rida. Päevikueelse STOP korral raportit ei teki ja kasutaja
saadab STOP-rea. Varasemad paketid, raportid ja päevikud säilivad.

**Siin ei ole käivitatud live SQL-i, tehtud main pushi ega kinnitatud uut
Production-paigaldust.** Need võetakse vastu uue Maci raporti, matching
Vercel Ready / Production ning alloleva lühikese kasutuskatse põhjal.
Varasemat diagnostikakataloogi ega vana paigaldajat ei korrata.

## Tegeliku portaali lühike vastuvõtt

1. Teise konto profiilil **Jälgi**, lehe uuesti laadimine, seejärel
   **Lõpeta jälgimine** ja uus laadimine: valik peab säilima.
2. Oma aktiivse profiili vahetus: jälgimisvalikud peavad olema eraldi;
   tagasi vahetades säilib algse profiili valik.
3. Sama põhivoog telefonis. Enda profiilil ja välja logitult ei ole
   töötavat jälgimistegevust.

Uute kuulutuste lisamist ega fotode, mustandite ja asukoha vanade
vastuvõtukatsete kordamist pole selleks vaja.

## Varem vastu võetud alus säilib

- Profiili lihtsustamine `1dacd60`: Maci lõpetatud raport, täpne GitHubi
  puu ning kasutaja **Ready 24s / Production** ja profiili kuvatõmmis
  kattuvad. Tutvustusele järgneb teenuste plokk; tootenäidiseid ei kuvata.
  Täpsed piirid: `profile-simplification-accepted-20261212.json`.
- Kohe kuulutustesse avanemine `00bdfb9`, asukoha tühjendamine `972c021`
  ja tutvustus `9d893f0` on vastu võetud. Varasemad fotode, mustandite,
  avaldamisaja järjestuse ja telefoni asukoha kinnitused jäävad kehtima.
- 12.12 kell **10:56 Tallinn** lõpetatud üks kirjutusvaba kataloogikäik
  on vastu võetud: 25 funktsiooni, 10 tabelit, 5 skeemi, 12 rolli,
  20 liikmesust, 1 trigger ja 172 sõltuvust; lähtepuu enne/pärast sama.
  Puudumisi ega ülepiire polnud. Vastuvõtt:
  `proofs/legacy-following-cleanup-20261212/catalog-acceptance.json`.
- Varasema lähtekorrastuse 83 testi, 68-teeline build, 6 kohaliku HTTP
  kontrolli ja diagnostikakatsete tõendid säilivad muutmata failis
  `proofs/legacy-following-cleanup-20261212/verification.json`.

Kasutaja luba tööharule ja mustand-PR-ile kehtib; seda ei küsita uuesti.
Järgmine tooteetapp pärast jälgimise vastuvõttu on **piltidega teated →
päris Uudised**. Täpne järjekord on `PRODUCT_WORK_QUEUE.md` failis.
