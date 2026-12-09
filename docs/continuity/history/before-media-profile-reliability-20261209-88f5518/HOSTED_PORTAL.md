# Selqiro — V1 sulgemine ja V2 säilitamine

## Kinnitatud alus

`d80f92e7c698dc13eca9a5d7afe7e1577e2fbfa0`, puu
`d6d4b82db515e26e4ff999f05fc02ce06ee02823`, 3258 lähtefaili.
08.12.2026 kell 23.48.58 Tallinn: puhas main, 162 testi, build, handoff,
commit/push kinnitatud. Sama versiooni Ready / Production kuvatõmmis ja
kasutaja eduka tööpakkumise lisamise kinnitus on vastu võetud.

09.12.2026 kasutaja otsus lõpetab V1 toe ning vana testisisu säilitamise
nõude. Uus pakett sulgeb vana ligipääsu. V2 jaoks vajalik konto-, Auth-,
identiteedi- ja salvestusvundament jääb kasutusse.

## Üks uus käsk

Paki `selqiro-v1-sulgemine-20261209.zip` Downloads-kausta. Veendu,
et samanimelises kaustas on `uuenda.py`. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-v1-sulgemine-20261209/uuenda.py" --publish
```

Uuendaja kontrollib paketi räsi, tegelikku main-haru, HEAD-i, kogu tööpuud,
indexit, sõltuvusi ning kinnitatud remote'i. Olemasoleva Supabase projekti
värske kataloogikontroll peab tõendama sobiva eelseisu ja V2 õiguste
säilimise. Seejärel rakendatakse täpsed lähtefailid ning tehakse sihitud
testid, handoff-kontroll ja värske build.

Andmebaasi sulgemine on üks kaitstud tehing: vanad brauseri otseõigused
piiratakse, vana sõnumipiltide kausta avalikkus lõpetatakse ning senised
V2 serverirollid ja funktsioonid kontrollitakse üle. Kontode, kuulutuste,
sõnumite või pildifailide masskustutamist ei tehta. Pärast tehingut nõuab
uuendaja sõltumatut järelkontrolli; alles seejärel teeb ta commit/push'i.

SQL-i saatmise kavatsus salvestatakse enne saatmist kestvasse päevikusse.
Kadunud vastus ei anna luba SQL-i uuesti pimesi käivitada. STOP korral
säilita sama jooksu raport ja päevik ning saada raport. Uuendaja võimaldab
kontrollitud jätkamist sama päeviku alusel; ära käivita käsitsi apply.sql-i.

Uusi sõltuvusi, teenuseprojekte, konto sulgemist, e-posti seadistust ega
DNS-i muudatusi see pakett ei tee. Olemasolevaid teenusetokeneid ei lisata
raportisse.

Saada lõpus `SAADA SEE FAIL` real nimetatud JSON ja sama uue commit'i
Ready / Production kuvatõmmis. Vana töökuulutuse uuendaja on lõpetatud;
seda ei korrata.

## Kasutuskatse pärast uut versiooni

1. Ava vana `/sell` ja `/messages` aadress. Mõlemad peavad viima V2-sse.
   Vana `/admin` peab andma 404, mitte vana haldusvaate.
2. Logi sisse ning kontrolli, et tagasitee avaneb V2-s.
3. Vaheta ühe oma profiili pilti ja taustapilti. Kontrolli tulemust ka
   profiilile uuesti sisenedes.
4. Saada kahe oma testkonto vahel uus pildiga sõnum. Kontrolli pilti ka
   saaja poolel. Kasuta selleks uut pilti, mitte vana V1 avalikku URL-i.
5. Ava uue kuulutuse vorm ja kontrolli asukohavalikut. Jagatud asukoha-API
   jääb V2 kasutusse.

Vana avaliku pildi varem vahemällu salvestatud või allalaaditud koopia
kohest kadumist see tehing ei tõenda. Uute V2 sõnumipiltide salvestus on
jätkuvalt privaatne ning lugemine toimub senise kontrollitud tee kaudu.

Täpne ulatus ja tõendipiir:
`docs/architecture/legacy-v1-retirement-20261209.md`.
