## 09.12.2026 — parandatud käivitus pärast LOCAL_ERROR teadet

Kell 21:26 saadetud kuvatõmmisel peatus WARN-jätk kohe `LOCAL_ERROR`
teatega ega loonud raportit. Külmutatud käivituskoodi kordus tuvastas
enne uue päeviku loomist vale lukufaili nime: diagnostika kasutab
`diagnostic.lock`, kaks varasemat paigalduspäevikut `update.lock`.
See kooditee peatub enne lähtekoodi muutmist ja andmebaasipäringuid.

Kehtiv jätk on **selqiro-asukohaotsingu-kaivitus-20261209/jatka.py --publish**.
Kasutusjuhis: `docs/continuity/HOSTED_PORTAL.md`. Rakenduse, SQL-i ja testide
sisendid säilivad; muudetud on käivitus ning praeguse seisu juhised.
Vana kohe peatunud paketi päeviku ootamatu olemasolu peatab uue jätku.
Paketid ja varasemad päevikud jäävad muutmata. Edukas Supabase'i paigaldus,
commit/push ja uus Verceli deployment vajavad endiselt käivitusraportit.

Allpool olevad varasemad paketinimed ja käivitamisjuhised on ajalugu.

---

# Asukohaotsingu WARN-parandus — 09.12.2026

## Uus kinnitatud vaatlus

21:05 Tallinna aja järgi käivitatud eraldi diagnostika tegi ühe ainult
lugemise päringu. Täielik HTTP201 vastus läbis oma fikseeritud kviitungi
kontrolli. Sõltumatu võrdlus kinnitas raporti, paketi, päringu nonce’i,
malli, worker’i väljundi, mõlema lähtekontrolli ja säilitatud tõendite
kooskõla (162 võrdlust). Lähtepuu sisaldab täpselt praeguse jätku 120 faili
ja kokku 3425 lähtefaili; index ja remote vastavad kinnitatud alusele.

Kontrollitud kataloogi sõrmejälg on algne
`1d7f986e84b2748fe7ddfb168643ddd720eb89a2820530c50f88dc52ebd8e5a5`.
Cube-laiend ja skeemid `discovery_private`, `discovery_geo_private` puuduvad.
Uus vaatlus tõendab seda hetke. Algse ebaselge kirjutuskatse ja esimese
peatunud jätku ajaloolisi päevikuid, tulemusi ega markereid ei muudeta.

Täpne keeldumine oli `restricted_versions`: registreeritud
`supautils.restrict_extension_versions` on `warn`, kuid vana valvur
aktsepteeris ainult `off`. PostgreSQL on 17.6. Cube 1.5 on saadaval;
kontrollfaili vaikimisi versiooni diagnostika ei väljastanud.

## Miks paranduses on lisaks versioonikontroll

Supautils dokumenteerib kolm režiimi. `off` lubab VERSION-valiku,
`warn` eemaldab selle mitte-superkasutaja käsust ning kasutab laiendi
kontrollfaili vaikimisi versiooni; `error` lükkab valiku tagasi.
Kinnitatud lähtekood eemaldab valiku enne kõrgendatud haldusrollile
üleminekut. Seetõttu ei tõenda käsus olev `VERSION '1.5'` WARN-režiimis
üksi, milline versioon tegelikult paigaldatakse.

Uus valvur lubab ainult `off` või `warn`. WARN-i korral nõuab värske
`pg_available_extensions` lugemine cube `default_version='1.5'` väärtust.
Vaadeldud väärtus seotakse paigalduskonteksti sõrmejäljega. Puuduv või
erinev nõutav vaikimisi versioon peatab enne uut kirjutust.
Module00 selgesõnaline VERSION-valik jääb samaks; muud otsingumoodulid
ja rakenduse lähtekood jäävad samaks.

Laiendi ning liikmete omanikud, täpne versioon ja objektide nimekiri,
privaatsed skeemid, funktsioonikehad, ACL-id, varasem kataloog ning kõik
järelkontrollid säilivad. Supabase’i GUC-e, teenusepakkuja rolle ja
vaikimisi õigusi ei muudeta. Tundmatu või `error`-režiim ei ole lubatud.

Primaarallikad:

- [Supautils dokumentatsioon](https://github.com/supabase/supautils#restrict-extension-versions).
- [Kontrollitud Supautils lähtekoodi revisjon](https://github.com/supabase/supautils/blob/f5f96758c728d88a61d8eb6f860f966745ee49b9/src/extensions.c).
- [PostgreSQL 17 pg_available_extensions](https://www.postgresql.org/docs/17/view-pg-available-extensions.html).

## Eraldi jätk ja tõendite ulatus

Uus pakett on `selqiro-asukohaotsingu-parandus-20261209`. See kasutab
uut päevikut ja uut ühekordset rakenduskavatsust. Algne tarbitud
kirjutuskavatsus, esimese jätku lugemismarker ning lõpetatud diagnostika
marker on muutumatud eeltingimused. Nende päevikute lukud võetakse
ainult lugemiseks; neid ei päästeta ümber teise staatusega.

Enne uut rakendust kontrollitakse taas täpset algkataloogi ja sihtobjektide
puudumist koos sobiva paigalduskontekstiga. Seejärel on lubatud üks
parandatud SQL-rakendus ja eraldi lugemisega järelkontroll. Commit/push
eeldab kinnitatud lõppseisu. Ebaselge vastus ei luba automaatset uut
kirjutamist, vana kavatsuse taasesitamist ega oletuslikku parandust.

Algse Maci jooksu 150 muutumatu rakenduse kontrolli ja 73 build-faili
tõend kasutatakse uuesti pärast logide, sõltuvuste ja lähtefailide
värsket räside võrdlust. Algse viie ja esimese jätku kuue SQL-kontrolli
ajaloolised tulemused säilivad, kuid ei asenda uue lepingu katseid.
Muudetud SQL-lepingu ja üleandmise kontrollid tehakse värskelt.

Kohalikud katsed kasutavad päris PostgreSQL-i koos piiratud Supautils
käitumismudeliga. Need ei käivita teenusepakkuja praegust Supautils
binaari; selle versioon ei ole diagnostikas vaadeldud. Uue paketi tegelik
Supabase’i tulemus, uus commit/push ja Verceli deployment on enne
kasutaja käivitust veel kinnitamata. Kehtiv üks käsk on HOSTED_PORTAL.md-s.

Riigi range piir, kolme otsingulehe ühine keskpunkt, järjestus lähemalt
kaugemale, serveri leheküljed, vanade punktita pakkumiste riigivaade ja
selgelt valitud avaliku asukohapunkti kasutamine säilivad. Vana asukohateksti
automaatselt ei geokodeerita. Avalehe ümberkujundus, Uudised, piltidega
teated, tutvustus, esiletõstmine, reklaamid, maksed ja konto sulgemine on
järgnevad eraldi tööd.
