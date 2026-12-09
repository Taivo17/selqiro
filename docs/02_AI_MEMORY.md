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

## 09.12.2026 — praegune asukohaotsingu jätk pärast kinnitatud diagnostikat

21:05 lugemisraport kinnitab täpset algkataloogi ja uute otsinguobjektide
puudumist. Keeldumise põhjus on registreeritud supautils WARN, mida vana
eelkontroll ei toetanud. Uus piiratud parandus kontrollib WARN-režiimis
cube kontrollfaili vaikimisi versiooni 1.5 ja säilitab omanike, õiguste,
kataloogi ning lõppobjektide täpse kontrolli. Vana kolme jooksu päevikud
jäävad muutmata; uuel paketil on eraldi ühekordne kavatsus.

Kehtiv juhis: `docs/continuity/HOSTED_PORTAL.md`.
Põhjendus ja tõendi piir: `docs/architecture/discovery-location-warn-recovery-20261209.md`.
Uus SQL-paigaldus, commit/push ja deployment ei ole veel kinnitatud.

---

<!-- SELQIRO_DISCOVERY_RECOVERY_20261209 -->
## 09.12.2026 — asukohaotsingu STOP vastu võetud; piiratud jätk

Maci asukohaotsingu jooks paigaldas 111 faili ja läbis 155 kontrolli,
üleandmise ning build’i. Ühe SQL-rakenduse lõppkontroll peatas; andmebaasi
lõppseis jäi raportis teadmata ning commit/push jäi tegemata. Vana
rakenduskavatsus on kasutatud ja seda ei korrata.

Uus kitsas jätk kontrollib laiendi looja sõltuvust Supabase’i seadistusest.
Enne ühte eraldi parandatud SQL-rakendust peab värske lugemine tõendama
täpse algse kataloogi ja sihtobjektide puudumise. Vana päevik jääb muutmata.
Muutumatu rakenduse testid ja build säilivad täpsete sisendi-/artefaktiräside
alusel; muudetud SQL-lepingu kontrollid ning üleandmine on värsked.

Praegune seis ja ainus käsk: `docs/continuity/CURRENT_STATE.json` ning
`docs/continuity/HOSTED_PORTAL.md`. Tõendi piirid ja paranduse põhjendus:
`docs/architecture/discovery-location-recovery-20261209.md`.
Allpool olevad algse väljalaske juhised on säilitatud ajalugu.

<!-- SELQIRO_DISCOVERY_LOCATION_20261209 -->
## 09.12.2026 — õigusteparandus vastu võetud; riigisisene asukohaotsing ette valmistatud

`04bf9e0f686424bd7b20eeec42f9c969e831dc95` on täieliku käitusraporti,
ühe SQL-rakenduse sõltumatu järelkontrolli, commit/push’i ning sama commit’i
Ready / Production kuvatõmmisega vastu võetud. Eelmise peatunud õigusteparanduse
ja selle jätku juhised allpool on ajalugu, neid uuesti ei käivitata.

Järgmine eraldi väljalase ühendab Kuulutused, Teenused ja Töö sama valitud
riigi ja otsingukohaga. Riigipiir on range; kinnitatud asukohapunktidega
pakkumised järjestatakse lähemalt kaugemale piiratud serverilehekülgedena.
Riigivaade säilitab ka punktita pakkumised. Hobusekuulutuse uus asukohavalik
salvestab avaliku asula/piirkonna kinnitatud punkti koos tavapärase avaldamisega.
Vanade asukohatekstide automaatset geokodeerimist ei tehta.

Praegune seis ja ainus järgmine käsk: `docs/continuity/CURRENT_STATE.json`
ning `docs/continuity/HOSTED_PORTAL.md`. Täpne käitumine ja kontrollide piirid:
`docs/architecture/discovery-location-20261209.md`.
Uue muudatuse tegelik SQL, commit/push ja Vercel vajavad selle uut raportit;
vana õigusteparanduse tõend neid ei kinnita.

<!-- SELQIRO_TABLE_PRIVILEGE_RECOVERY_20261209 -->
## 09.12.2026 — peatunud õigusteparandus ja säilitav jätk

Kell 18.41 Tallinn tagastatud raport kinnitab 31 paigaldatud faili ning
26 testi Node-ümbrises, handoff’i ja build’i õnnestumist. Esimene SQL-i
eelkontroll peatus HTTP 400 / P0001 veaga
`table_privilege_repair_context_unrecognized`. Rakendamisi 0, commit/push
puuduvad. Allikas ja index olid kontrollitud enne päringut; pärast selle
ebaõnnestumist värsket kontrolli ei tehtud.

Uus `selqiro-oiguste-jatk-20261209/jatka.py --publish` taastab varasema
eduka API päringu keha `{query}`. SQL-i `BEGIN READ ONLY` ning täpne
postgres/andmebaasi/PG17 kontroll jäävad alles. Nurjunud päringu konkreetne
roll ei ole raportis; kaitset ei asendata oletusega ega leevendata.

Algne pakett, päevik, testid ja build säilivad. Jätk kasutab eraldi päevikut
ning nõuab enne tõendi taaskasutamist kõigi sisendite/artefaktide värsket
vastavuskontrolli. Rakendus, SQL ja testifailid jäävad bait-baidilt samaks;
uuendatud handoff saab eraldi kontrolli. Kui rakendamine on vajalik,
salvestatakse kavatsus enne ühte saatmist; sõltumatu järelkontroll on enne
commit/push’i kohustuslik.

Praegune seis ja ainus käsk: `docs/continuity/CURRENT_STATE.json` ning
`docs/continuity/HOSTED_PORTAL.md`. Täpne tõend ja piirid:
`docs/architecture/table-privilege-recovery-20261209.md`.
Vana `uuenda.py` juhis allpool on ajalugu. Riigisisene lähedusotsing on
järgmine töö pärast õigusteparanduse tegelikku vastuvõttu.

<!-- SELQIRO_TABLE_PRIVILEGE_PREPARED_20261209 -->
## 09.12.2026 — daca1d1 vastu võetud; piiratud tabeliõiguste parandus valmis kontrollimiseks

Meedia/profiili jätku `daca1d1c7282481e0cb4ea0e508758500395f776` raport,
eraldi SQL-järelkontroll, commit/push, sama versiooni Ready / Production ja
kasutaja kinnitatud Garaaz avalikud kuulutused on vastu võetud. Varasema
peatunud jooksu kirjeldused allpool on ajalugu, mitte järgmine käivituskäsk.
Täielik 3320 failiga lähtepuu on seotud selle commit’i GitHubi puuga.

Asukoha algne mahupiiri raport säilib muutmata. Täpsustav raport kinnitas
puudunud 33. ACL-kirje ja sama alusoleku; uus kaugusotsing pole veel rakendatud.
Enne selle arendust piirab uus pakett ainult anon/authenticated nelja liigset
tabeli haldusõigust kolmel tabelil ja postgres-loodud public-tabelite
vaikeõigustes. Supabase’i sisemise administraatori vaikeõigused säilivad.
Avaldamise, sõnumite ja blokeerimise DML/veeru-/writer-õigused säilivad.

Uue paranduse tegelik Maci/SQL-i rakendumine ja deployment vajavad uut raportit.
Praegune seis ja ainus järgmine käsk: `docs/continuity/CURRENT_STATE.json`
ning `docs/continuity/HOSTED_PORTAL.md`. Täpne ulatus ja kontrolli piirid:
`docs/architecture/table-privilege-hardening-20261209.md`.

<!-- SELQIRO_HORSE_TIMING_PREPARED_20261208 -->
## 08.12.2026 — tavakuulutuse tulemus vastu võetud; hobusekuulutuse ajad

b1194b8 tegelik Maci paigaldus, 216 sihitud testi, värske build, üleandmine,
commit/push ja sama commit'i Ready / Production on vastu võetud. Kontrolliti
kogu 3206 failiga lähtepuud. Paigaldus tegi kaks ainult lugemisega
ühilduvuskontrolli ja null SQL-rakendust. Varasemat uuendajat ei korratud.

Kasutaja täpsustas: selqiro-kuulutuse-ajakulu.json on telefonist ning uued
kuvatõmmised arvuti tavakuulutusest. Telefonis kinnitati kümne fotoga
tavakuulutus 55,1799 sekundiga, arvutis 50,0839 sekundiga. Kõik kümme fotot
olid mõlemal Avalda hetkel valmis. Vahe on 5,096 sekundit; üks katse seadme
kohta ei tõenda kindlat ajavõitu ega jõudluse alampiiri. Ajad kattuvad.

Kasutaja järgmine soov on mõõta ka hobusekuulutuse lisamist. Uus pakett
lisab hobuse loomisele mälus hoitava, käsitsi allalaaditava ajaraporti.
Mõõtmine hõlmab tegelikku avaldamisnupu vajutust, olemasolevat kohalikku
piltide ettevalmistust, taastamispäevikut, saatmist, kinnitamist, avaldamist
ning nõutavat salvestatud kuulutuse ja pildijärjestuse tagasilugemist.
Hobuse senine tingimustega nõustumine toimub enne avaldamisnupu lubamist;
seda aega ei esitata klõpsujärgse avaldamise osana.

Hobuse ettevalmistus käivitub senisel teel pärast vajutust. Varajast
ettevalmistust, uut paralleelsust ega teenuse serveri optimeerimisvalikuid
selle mõõtmise käigus juurde ei lisata. SQL, sõltuvused, kinnitused,
katkestusest taastamine ja fotode kontrollid säilivad. Kasutaja tingimus
on endiselt töökindluse säilitamine. Hobuse tegelik ajaraport on ootel.

Praegune juhis: docs/continuity/HOSTED_PORTAL.md. Täpne ulatus:
docs/architecture/horse-publication-timing-20261208.md. Töökaartide
avaldajapildid on heaks kiidetud; teenuse ja tavakuulutuse väike avaldajapilt
jääb hilisemaks kaalumiseks. Kõik varasemad otsused säilivad allpool.

---

<!-- SELQIRO_LISTING_TIMING_PREPARED_20261208 -->
## 08.12.2026 — teenuse tulemus vastu võetud; tavakuulutuse ajad ja pilditee

e2f5c4a tegelik Maci paigaldus, 70 sihitud testi, värske build, üleandmine,
commit/push ja sama commit'i Ready / Production on vastu võetud. Kontrolliti
kogu 3188 failiga lähtepuud. Paigaldus tegi kaks ainult lugemisega
ühilduvuskontrolli ja null SQL-rakendust. Varasemat uuendajat ei korratud.

Kasutaja täpsustas: uus JSON on telefonist, pildid arvutist. Telefonis
kinnitati kümne fotoga teenus 67,4192 sekundiga, arvutis 53,1105 sekundiga.
Telefonis olid Avalda hetkel valmis 7 fotot, arvutis 10. Need on eraldi
kasutuskatsed; neist ei järeldu eraldi muudatuse ajavõit ega kiiruse alampiir.

Järgmine kasutaja soov on tavakuulutuste lisamisaja ülevaatus ja teenuses
kasutatud töökindlate paranduste ülevõtmine. Varane kohalik ettevalmistus
ja korduvate päiselugemiste vähendamine olid juba ühised. Uus pakett lisab
tavakuulutusele mälus hoitava allalaaditava ajaraporti ning ühendab hosted
tavakuulutuse pilditee olemasolevate kontrollitud serverivalikutega.
Mõõtmine algab Avalda/Jätka vajutamisel, hõlmates mustandi ja tingimuste
ooted; serveri ajad loetakse olemasolevatest Server-Timing päistest.

Piltide täiskontrollid, kinnitatud avaldamistulemus, omanik ja katse seos,
katkestusest taastamine ning järjestikune töötlemine jäävad nõutuks.
Kasutaja tingimus: kiirus ei tohi tulla töökindluse arvelt. SQL-i ega
sõltuvusi selles paketis ei muudeta. Pakett kontrollib olemasolevate
funktsioonide ja salvestuse metaandmete täpset lepingut ainult lugemisega.
Uue versiooni tegelik avaldamisaeg vajab kasutaja järgmist ajaraportit.

Praegune juhis: docs/continuity/HOSTED_PORTAL.md. Täpne ulatus:
docs/architecture/listing-publication-timing-20261208.md. Töökaartide
avaldajapildid on heaks kiidetud; teenuse ja tavakuulutuse väike avaldajapilt
jääb hilisemaks kaalumiseks. Kõik varasemad otsused säilivad allpool.

---

<!-- SELQIRO_SERVICE_WEB_RECEIPT_PREPARED_20261208 -->
## 08.12.2026 — teenuse järgmine kiirendus säilitab töökindluse

Kasutaja kinnitas 1b51bb6 järel avaldamise telefonis ja arvutis ning lubas
teha järgmise paranduse tingimusel, et töökindlus säilib. 1b51bb6 Maci
paigaldus, eraldi SQL-järelkontroll, täielik lähtepuu, commit/push ja sama
commit'i Ready / Production on vastu võetud. Töökaartide profiilipildid
on kasutaja poolt heaks kiidetud.

Uus teenuse serveritee kasutab just lõppenud WEB-pildi üleslaadimise
kontrollitud vastust ühe korduva osade loendi päringu vältimiseks.
Vastus on seotud täpse sessiooni, objekti, versiooni, osa ning baitide
pikkuse ja räsiga. Andmebaasi lõpetamisõigus, päris salvestuse lõpetamine,
täielik baitide järelkontroll ja katkestuste taastamine jäävad nõutuks.
Taastatud katsel kasutatakse senist loendipäringut. Ebamäärane vastus
ei ole õnnestumine ega luba uut automaatset saatmist.

Praegune pakett on selqiro-teenuse-pildikviitung-20261208. See kontrollib
enne paigaldamist ja avaldamist olemasolevat andmebaasilepingut ainult
lugemisega. Väljastamine nõuab täpse lähtepuuga sihitud katseid, üleandmist,
värsket build'i ja paketi kontrolli. Uue versiooni Maci jooks, Verceli
tulemus ja tegelik ajavõit on järgmise kasutuskatse ülesanne.

Üks praegune juhis: docs/continuity/HOSTED_PORTAL.md. Täpne leping:
docs/architecture/service-web-upload-receipt-20261208.md. Teenuse järel
vaadatakse tavakuulutuste lisamisaega; väike avaldajapilt teenuse ja
tavakuulutuse kaardil jääb hilisemaks kaalumiseks. Kõik allolevad varasemad
otsused säilivad ajaloona.

---


<!-- SELQIRO_JOB_SEARCH_PURPOSE_PREPARED_20261126 -->
## 26.11.2026 — töökuulutuse muutmine vastu võetud; otsingusuunad ette valmistatud

`2b3407f` on vastu võetud: raporti täpne puu/SQL/commit-push teekond,
kasutaja Ready / Production pilt ja muudatuse salvestamise kinnitus.
Kasutaja kiitis heaks tööotsingu valikud „Otsin töökohta” ja „Otsin tööotsi”
ning palus uurida V1 valitud keskpunktist üle maailma laienevat asukohaotsingut.

Uus pakett lisab otsingusuunad, toob senised asukohafiltrid nähtavale,
näitab töökaardil alamtüüpi ja lisab ainult otsingusse kõikide mitte-tööotsade
serverifiltri. 43 kliendikontrolli, TypeScript, värske Next build,
58 PostgreSQL ja 35 käivitaja kontrolli läbisid.
Uue paketi Maci ja tootmise tulemus on ootel.

Asukoha audit kinnitab V1 lähimad-enne SQL-i, kuid leiab riigipõhise vaikimisi
otsingu, sama linna eelistamise, vaikse vale keskpunkti ja V2 andmepuudused.
Globaalne lähedusotsing on järgmine eraldi andme- ja serveritöö; selles pakis
on selle kontrollitud kavand, mitte toimiva geo-otsingu väide. Teenuse puhul
tuleb arvestada teenindusala, töö puhul tegelikku töökohta, kaubal kättesaamiskohta.

Praegune juhis: `docs/continuity/HOSTED_PORTAL.md`. Uus kasutaja prioriteet
on tööotsing ning ühine asukohaotsing. Varasem konto/Uudiste/esiletõstmise/
reklaamide tööjärg säilib backlog'is; vanad NEXT pealkirjad ei käivita seda ise.

---


<!-- SELQIRO_ACCOUNT_JOB_WRITE_PREPARED_20261125 -->
## 25.11.2026 — sõnumite tulemus vastu võetud; töökuulutuste konto kontroll valmis

`c66a39b` pakkumiskaartide muudatus on kasutaja raporti, Ready / Production
ekraanitõendi ning sõnumite ja piltide kasutuskontrolli põhjal vastu võetud.
Sama pakkumise uus teadlik avamine lisab uue eemaldatava kaardi; järgnevad
vastused seda ei korda ning päis näitab viimati tegelikult jagatud pakkumist.

Järgmine kitsas muudatus kontrollib konto kättesaadavust töökuulutuse
salvestamisel, avaldamisel, staatuse muutmisel ja tähtaja pikendamisel.
Eraisiku ja ettevõtte tegelik omanik kontrollitakse serveris. Täpsed kordused
ning olemasolevad õigus-, sisu- ja tingimusreeglid säilivad.
39 PostgreSQL ja 27 käivitaja sihitud kontrolli läbisid;
uus Maci rakendus, commit/push ning tootmise tulemus on veel ootel.
Uut Next build'i pole vaja, sest rakenduse sisendid ei muutu.

Üks praegune juhis on `docs/continuity/HOSTED_PORTAL.md`; tööseis on
`CURRENT_STATE.json` ja sellest genereeritud 99-leht. Vanu käivitusjuhiseid
ei korrata. Konto tervik → jälgitavate Uudised → esiletõstmine → reklaamid.
Detailid: `docs/architecture/account-job-write-fence-v1.md` ja
`docs/architecture/offer-message-intent-accepted-20261125.md`.

---

<!-- SELQIRO_PROVIDER_CONTROLS_PREPARED_20261113 -->
## 13.11.2026 — 24 tunni peitmise ja eraldi blokeerimise lähtekood valmis

Uus moodul on ette valmistatud vastuvõetud `955c935` alusele. Pakkuja menüüd,
Minu ala eraldi haldusloendid, serveri enne-lehekülge filter ja varasema
`user_blocks` registriga ühendus on lähtekoodis. Konto/vaate vahetus ja
hilinenud vastused on piiratud; tundmatut kirjutust ei korrata automaatselt.

Build ning 37 kliendikatset on läbitud. SQL-i 24 runtime-, 49 paigaldus- ja
11 päringuplaani kontrolli on läbitud sünteetilises PostgreSQL/WASM-is.
Päris brauserikatse peatus keskkonnapiiril ja ootab uue veebiversiooni
kasutuskäiku. Maci kirjutust, pilve SQL-i, commit/push'i ega uut deployment'i
siin tehtud ei ole. Paki tarne- ja täpsed sisenditõendid on `kontrollid/` all.

Üks praegune seis on `docs/continuity/CURRENT_STATE.json`, üks jätkamiskäsk
`docs/continuity/HOSTED_PORTAL.md`. Mooduli arhitektuur:
`docs/architecture/provider-controls-v1.md`. Allolevad dateeritud otsused ja
ettevalmistus-/NEXT-kirjed säilivad muutmata ajaloona.

---

<!-- SELQIRO_PROVIDER_CONTROLS_CONFIRMED_20261113 -->
## 13.11.2026 — peitmine 24 tunniks ja eraldi püsiv blokeerimine

Kasutaja kinnitas ajutise peitmise kestuseks 24 tundi. See asendab varasema
7 päeva soovituse. Peitmine on vaataja konto otsingueelistus ühe pakkuja
identiteedi suhtes: automaatne lõpp, kohene tagasivõtmine ja Minu ala haldus.
Sõnumid ja teadlikult avatud profiil/detail säilivad tavapäraste õigustega.

Püsiv blokeerimine jääb eraldi user_blocks-i toiminguks varasema lepingu
alusel: nähtavuse piirang, mõlemapoolne saatmiskeeld, vestlusajaloo säilimine
ja ainult blokeerija eemaldatav blokeering. Peitmise aegumine blokeeringut
ei tühista. Praeguse runtime'i ja haldusvaate täielik ühendus vajab kontrolli.

Leping: docs/continuity/VIEWER_PROVIDER_CONTROLS_20261113.md.
Üks praegune seis: docs/continuity/CURRENT_STATE.json ja genereeritud üleandmine.
Teenuste kehtivuse 955c935 paigaldus/vastuvõtt säilib. Käesolev samm uuendab
dokumente; uut runtime'i, SQL-i, build'i, Maci kirjutust, commit/push'i ega
deployment'i ei tehtud. Delta läheb järgmise sisulise lähtepakiga kaasa.
Allolevad dateeritud 7 päeva soovitused ja NEXT-kirjed on ajalugu.

---

<!-- SELQIRO_SERVICE_ACTIVITY_ACCEPTED_20261111 -->
## 11.11.2026 — teenuse kehtivus ja pikendamine on paigaldatud ning vastu võetud

Maci lõppraport kinnitab SQL-i järelkontrolli, build'i ja push'i commit'iga
955c935fa4e901a8b81885e2dcd18d966d651810; lõpp 20:35:24 Europe/Tallinn.
Sama 955c935 Verceli Ready / Production on kasutaja pildil.
Kasutaja kinnitas pikendamist ning teenuse ja rubriigiseoste säilimist
avalikul profiilil. Puhastusteenuse lõpp muutus 11.11.2027 20:34 → 20:46.

Autoriteetne seis: docs/continuity/CURRENT_STATE.json.
Täpne vastuvõtt: docs/continuity/SERVICE_ACTIVITY_ACCEPTED_20261111.md.
Lõpetatud paigaldajat, SQL-i, build'i ega kasutuskatset ei korrata.
See dokumentide delta ootab järgmist sisulist lähtepakki; uut Maci kirjutust
ega commit'i siin ei tehtud. Järgmine soovitus on ajutine pakkuja peitmine
otsingust; 7 päeva on ettepanek ja selle mooduli kood on koostamata.
Allolevad ettevalmistuse ja varasemate NEXT-ide kirjed säilivad ajaloona.

---

<!-- SELQIRO_SERVICE_ACTIVITY_PREPARED_20261111 -->
## 11.11.2026 — teenuse üheaastane kehtivus on uues lähtepaketis valmis

Teenuse 365-päevane tähtaeg ja omaniku teadlik tasuta pikendamine on valmistatud
paigaldatud `1b0c5ba` allika peale. Minu ala ja muutmisvaade näitavad tähtaega;
aegunud teenus jääb omanikule alles. Serveri ühine avaliku nähtavuse kontroll
arvestab kehtivust enne loendeid, koguarve, rubriike ja lehekülgi.

Üleminek annab avaldatud teenusele ja avaldamisajaga peatatud teenusele
ühe aasta muudatuse rakendamisest. Algseid kuupäevi ei muudeta ega märgita
üleminekut omaniku tehtud kinnituseks. Mustandi periood algab päris avaldamisel.
Sisu, fotode, rubriikide või staatuse salvestamine ei pikenda tähtaega.
Pikendamine säilitab staatuse, sisu, fotod, rubriigid ja otsingujärjestuse aluse.

Kohalikult PASS: SQL runtime 22/22 ja paigaldus 38/38, muudetud transport 25/25,
kliendi/editori sihitud katsed 25/25, TypeScript, Next build ning build'i järel
Chromium 5/5 (English/Eesti, 1365/390 px). Sünteetilised teenusepiirid on
tõendites kirjas. Uue sammu Maci rakendus, SQL-i aktiveerimine, commit/push,
Verceli Ready ja kasutajavastuvõtt on veel kinnitamata.

Üks järgmine käsk on `docs/continuity/HOSTED_PORTAL.md`-s. Autoriteetne seis on
`docs/continuity/CURRENT_STATE.json`, sellest genereeritud üleandmine ning
`docs/continuity/SERVICE_ACTIVITY_20261111.md`. Uus leping on
`docs/architecture/service-activity-v1.md`.

See pakk kannab kaasa ka eelmise teenuste rubriigivastuvõtu dokumentide delta.
Allolevad dateeritud NEXT/ootel-kirjed on ajalugu. Väljastatud pakid, kasutajasisu
ja päevikud säilivad; lõpetatud paigaldusi ega kasutuskatseid ei korrata.

---

<!-- SELQIRO_SERVICE_STORE_CATEGORIES_ACCEPTED_20261111 -->
## 11.11.2026 — teenuse poe rubriigid on paigaldatud ja vastu võetud

Maci lõppraport kinnitab andmebaasi järelkontrolli, build'i, commit'i
`1b0c5ba867e5f466e75f63aee78521d37cf8164f` ja push'i; lõpp 16:31:59 Europe/Tallinn.
Kasutaja salvestas teenusele ANTIIK ning leidis/avas selle profiili filtriga.
Kinnitatud on aktiivse sisuga rubriikide näitamine avalikus profiilis.
See kinnitus ei lisa uut Back-, kustutamis- või aegumiskatset.
Täpne Verceli Ready/deployment-ID on eraldi kinnitamata (`READY_NOT_CHECKED`).

Üks praegune seis on `docs/continuity/CURRENT_STATE.json`; täpne vastuvõtt on
`docs/continuity/SERVICE_STORE_CATEGORIES_ACCEPTED_20261111.md`-s.
Järgmine soovitatud töö on teenuse üheaastane kehtivus ja teadlik pikendamine.
Selle vastuvõtu dokumentide delta ootab järgmist sisulist lähtepakki;
uut Maci kirjutust, commit'i ega paigaldajat siin ei tehtud.
Väljastatud teenuste pakki ning allolevat dateeritud ajalugu ei muudeta.

---

<!-- SELQIRO_SERVICE_CATEGORY_POLICY_20261111 -->
## 11.11.2026 — avalikud rubriigid, teenuste tähtaeg ja profiilist algavad tööpakkumised

Kasutaja kinnitas: avaliku profiili kuulutuste ja teenuste rubriigifilter näitab
ainult selle jaotise nähtava sisuga rubriike ning vajalikke ülemrubriike. Minu
ala halduses ja omaniku valikus säilivad kõik enda rubriigid. Praegune teostus
ühendab teenuse eraldi rubriigisalvestusega ning kasutab päris lehekülgi;
vana päringu 80 ei ole kasutajale kehtestatud teenuste arvupiir.

Teenuse soovitud kehtivus on üks aasta (varasem dokumenteeritud 365 päeva),
tööpakkumisel üks kuu. Uue teenuste avaldamise runtime'is tähtaeg veel ei
rakendu; selle ühendamine on eraldi töö. Rubriigitoiming tähtaega ei pikenda.

Töökuulutuste uus kinnitatud suund asendab kogu mooduli suletud piloodi
soovituse: ettevõte avaldab pakkumise esialgu avalikul profiilil ja jagataval
detaililingil; Selqiro üldine tööotsing ja avastus jäävad algul suletuks.
Üldine taksonoomia ning hilisema otsingu vajalikud väljad kogutakse kohe.
Kasutaja näeb enne avaldamist ja halduses nähtavuse selgitust. Sama kanooniline
kirje saab hiljem üldotsingus osaleda, kui see on endiselt avaldamiskõlblik.

Ajutine pakkuja otsingust peitmine on soovitatud eraldi vaataja eelistus:
esimene ettepanek on 7 päeva, kohene tagasivõtmine ja Minu ala haldus.
See ei muuda sõnumeid ega pakkuja avalikku staatust. Kestus ja teostus ei ole
veel kasutajakatsega kinnitatud. V1 säilinud user_blocks mõjutab ka sõnumeid;
eraldi aeguvat otsingupeitmist vaadatud allikatest ei leitud.

Püsiv leping: `docs/architecture/public-discovery-controls-v1.md`.
Praegune allika-/paigalduspiir on ainult CURRENT_STATE-is ja selle genereeritud
üleandmises. Allpool olevad kuupäevaga järgmised sammud on ajalugu.

---

<!-- SELQIRO_HORSE_STORE_CATEGORIES_ACCEPTED_20261110 -->
## 10.11.2026 — hobuse poe rubriigid on paigaldatud ja vastu võetud

Maci lõppraport kinnitab SQL-i järelkontrolli, build'i, commit'i
`d5e77e963f80cb4dab33e6e6667c44d4062c4bbc` ja push'i; lõpetamine 21:38:37
Europe/Tallinn. Kasutaja kinnitas hobuse rubriikide salvestamist, profiilil
leitavust ning lisatud rubriigi kaudu avamist. Neid lõpetatud samme ei korrata.
Verceli Ready/deployment-ID pole eraldi esitatud (`READY_NOT_CHECKED`).

Praegune seis on `docs/continuity/CURRENT_STATE.json`; täpne vastuvõtt on
`docs/continuity/HORSE_STORE_CATEGORIES_ACCEPTED_20261110.md`-s.
Järgmine soovitatud töö on teenuste ühendamine sama poe rubriikidega;
selle koodi ega SQL-i pole veel koostatud. Muud käivitamise piirid säilivad.
See dokumentide jätk ootab järgmisse lähtepakki kandmist; eraldi Maci kirjutust
või uut commit'i selle vastuvõtu vestluses ei tehtud.

Allpool säilivad varasemad kuupäevaga ettevalmistused ja piirid ajaloolise
tõendina. Nende ootel/NEXT käsud ei tühista eespool kirjeldatud vastuvõttu.

<!-- SELQIRO_HORSE_STORE_CATEGORIES_PREPARED_20261110 -->
## 10.11.2026 — hobusekuulutuse poe rubriigid on lähtepaketis ette valmistatud

Kasutaja kinnitatud järgmine hobuste samm on teostatud uues kohalikus kandidaadis:
olemasolevas hobuse muutmisvaates oma rubriikide eraldi valik/salvestus ning sama
hobuse leidmine avaliku profiili rubriigifiltris. `horse_offers` UUID jääb
andmeallikaks; seos ei muuda sisu, fotosid, staatust ega tähtaega.

Lisanduvad õiguskontrolliga owner RPC-d ja profiili v2 lugemisleping. Vana v1 SQL
ja parser säilivad, et varem avatud klient jätkaks töötamist. Ülemrubriigi filter
arvestab alampuud; sama hobune ilmub ühe korra. Rubriigi eemaldamine koristab
seoseid, hobune ja fotod säilivad. Teenuste rubriigid on eraldi hilisem samm.

Sihitud SQL 25/25 + install/drift 34/34, kliendi runtime 11/11, lõplik Next build
ja build'i järel Chromium 6/6 on lokaalselt läbitud. Need kasutavad sünteetilisi
andmeid/teenusepiire; **Maci rakendus, uus commit/push, SQL-i paigaldus, Vercel
ja kasutajavastuvõtt on veel kinnitamata**. Varasem adfa3ae paigaldus ja selle
tavakuulutuse salvestus/profiilifiltri vastuvõtt säilivad lõpetatuna.

Üks järgmine käsk on `docs/continuity/HOSTED_PORTAL.md`-s. Täpne praegune seis
on `docs/continuity/CURRENT_STATE.json`, sellest genereeritud üleandmine ja
`docs/continuity/HORSE_STORE_CATEGORIES_20261110.md`. Uus arhitektuur:
`docs/architecture/horse-store-category-assignment-v1.md`.

Uus pakk kannab kaasa ka eelmise vastuvõtu dokumentide delta. Allpool säilib
varasem ajalugu muutmata; vanad NEXT/CURRENT või ootel-käsud ei ole uued
paigaldusjuhised. Väljastatud pakid ja päevikud jäävad muutmata.

---

<!-- SELQIRO_STORE_CATEGORY_AUTHORITY_ACCEPTED_20261110 -->
## 10.11.2026 — poe rubriikide õigusteparanduse kasutustulemus on vastu võetud

Kasutaja kinnitas pärast lõpetatud õigusteparandust: „poerubriigi lisamine õnnestus ja avalikul profiilil on kuulutus selle rubriigi filtris leitav“.
Ootel olnud salvestuse ja profiilifiltri kasutuskontroll on selle tulemuse ulatuses läbitud.
Varasem ülem- ja alamrubriigi loomise, nimevahetuse, seostamise ning eemaldamisel
kuulutuse säilimise vastuvõtt säilib. Paigaldajat, SQL-i ja läbitud katseid ei korrata.

Viimane raportiga kinnitatud paigaldus on `adfa3ae767712b5f71e9fac2d963a765f61fb444`,
10.11 kell 20:07:17 Europe/Tallinn, `database: verified`. Verceli sama commit’i
Ready / Production kuvatõmmis on vastu võetud. Uus kasutajakinnitus ei ole uus
Giti või SQL-kataloogi vaatlus ega kõigi vanade vormide või kontode katse.

Järgmine soovitus on ühendada hobusekuulutused enda poe rubriikidega, säilitades
`horse_offers` kanoonilise UUID. Teenused jäävad eraldi järgmiseks sammuks.
Selle töö koodi pole käesolevas vastuvõtus lisatud. Üks praegune seis ja järgmine
tegevus on `docs/continuity/CURRENT_STATE.json`-is; ulatus on
`docs/continuity/HORSE_STORE_CATEGORY_NEXT_20261110.md`-s.

See on eraldi dokumentide jätkupunkt. Selle dokumentide muudatusi pole Maci hoidlas rakendatud, commit’itud ega push’itud; järgmine kontrollitud lähteuuendus võtab need kaasa. Väljastatud lähte- ja paigalduspakid ning algsed raportid ja päevikud säilivad muutmata.

Allpool säilivad varasemad kirjed ja nende tõendipiirid muutmata. Nendes leiduv
ootel kasutuskatse, NEXT-pealkiri või paigalduskäsk ei ole praegune tööjuhis.

---

<!-- SELQIRO_STORE_CATEGORY_AUTHORITY_INSTALLED_20261110 -->
## 10.11.2026 kell 20.07 — poe rubriigiseoste õigusteparandus on paigaldatud

Kasutaja jätkuraport kinnitab commit'i
`adfa3ae767712b5f71e9fac2d963a765f61fb444`, `stage: complete`,
`database: verified`, `build: passed` ja `push: verified`.
Jooks lõppes 20:07:17 Europe/Tallinn. Üks SQL-i rakenduskatse sai kinnituse;
eraldi järelkontroll kinnitati 20:07:15. Kõik üheksa kontrollirühma läbisid,
sõltuvuste ja kolme invariandi räsid säilisid. Storage'i toiminguid ei tehtud.

Avalik 139-baidine kliendimärk vastas täpselt oodatule 20:07:05 ja 20:07:10.
Varasem 17.35 Verceli kuvatõmmis näitab sama commit'i Ready / Production.
Need on eraldi tõendid; raporti `READY_NOT_CHECKED` jääb ajalooliseks väljaks.
Vana ooteolek on lõpetatud. Build'i/commit'i/push'i, paigaldajat ega SQL-i
ei korrata. Varasem rubriikide halduse kasutajavastuvõtt säilib.

Järgneb üks sihitud kasutuskontroll pärast uut andmebaasi õiguste muutmist:
värskenda portaal, ava testkuulutuse 202 eraldi rubriigivaade, salvesta üks
olemasolev enda rubriik ja kontrolli sama kuulutust profiili rubriigifiltris.
Seda uut käiku pole veel kasutaja poolt kinnitatud. Praegune seis ja üks
järgmine tegevus on `docs/continuity/CURRENT_STATE.json`-is; täpne tõendipiir
on `docs/continuity/STORE_CATEGORY_AUTHORITY_20261110.md`-s.

See on eraldi dokumentide jätkupunkt, mitte Maci/Giti dokumendimuudatus.
Järgmine kontrollitud lähteuuendus võtab selle kaasa. Allpool olevad
ettevalmistuse kirjed, CURRENT/NEXT-pealkirjad ja käivitamiskäsud on ajalugu.

---

<!-- SELQIRO_STORE_CATEGORY_AUTHORITY_PREPARED_20261110 -->
## 10.11.2026 — ette valmistatud vana rubriigiseoste otsekirjutuse sulgemine

Rubriikide halduse `0b2594a` paigaldus ja kasutajavastuvõtt jäävad lõpetatuks.
Uus eraldi tarne viib kaks vana vormi olemasoleva atomaarse, sama lubatud
identiteeti kontrolliva rubriigiseoste toimingu peale ning sulgeb brauseri
otsesed muudatused `listing_store_categories` tabelile. Tabeli lugemine,
olemasolev RPC, kuulutused, rubriigid ja fotod säilivad.

Uus kliendiversioon peab enne veebis olemas olema; õigusteparandus järgneb
kontrollitud avalikule kliendimärgile. Ooteolekust jätkub sama käsk lõpetatud
build'i/commit'i/push'i kordamata. Teadmata SQL-i tulemus nõuab lugemist.
Vana vormi osaline tulemus suunab olemasoleva kuulutuse eraldi rubriigivaatesse,
mis loeb salvestatud valiku ega eelda avaldamise kviitungit või loo duplikaati.

See on ettevalmistatud lähtekood, mitte uus Maci/SQL-i/commit'i/veebi tõend.
Üks praegune samm on `docs/continuity/CURRENT_STATE.json`-is, käsk
`docs/continuity/HOSTED_PORTAL.md`-s ja tõendid
`docs/continuity/STORE_CATEGORY_AUTHORITY_20261110.md`-s. Leping:
`docs/architecture/store-category-link-authority-v1.md`.
Varasemad allolevad CURRENT/NEXT ja käsud säilivad ajaloona.

---

<!-- SELQIRO_STORE_CATEGORY_MANAGEMENT_ACCEPTED_20261110 -->
## 10.11.2026 — poe rubriikide haldus rakendatud ja vastu võetud

Tegelik uuendaja raport kinnitab commit'i
`0b2594ad27e8320ab7e71206c8c5cb20edcb5d8a`, andmebaasi järelkontrolli,
build'i ja push'i. Jooks lõppes 15:17:33 Europe/Tallinn. Kasutaja kinnitas
ülem- ja alamrubriigi loomist, mõlema nime muutmist, testkuulutuse sidumist
ja profiilist leidmist ning rubriikide eemaldamisel kuulutuse säilimist.
See etapp on vastu võetud; paigaldajat ega läbitud kasutuskatset ei korrata.

Verceli täpne Ready/Production rida ja deployment-ID ei ole lisatud;
veebikasutuse vastuvõtt on eraldi kinnitatud. Vana otsetabeli
`listing_store_categories` õiguste piir ja fotokoristuse tööd säilivad.
Praegune tööjärg: `docs/continuity/CURRENT_STATE.json`; raporti täpne piir:
`docs/continuity/STORE_CATEGORY_MANAGEMENT_20261110.md`.

See vastuvõtu dokumentide delta pole eraldi Maci/GitHubi rakendatud. Järgmine
sisuline tarne võtab selle kaasa pärast tegeliku seisu kontrolli. Allolevad
ettevalmistuse kirjed ja vanad NEXT/käivitamisjuhised on ajalugu.

---

<!-- SELQIRO_STORE_CATEGORY_MANAGEMENT_PREPARED_20261110 -->
## 10.11.2026 — PREPARED: poe rubriikide haldus praeguses Minu alas

Uus halduskiht kasutab olemasolevaid identiteedipõhiseid `store_categories`
rubriike. Need jäävad eraldi Selqiro üldisest kategooriapuust. Kasutajaliides
loob ülemrubriigi või selle otsese alamrubriigi, muudab nime ja eemaldab kasutaja
kinnitusel ühe lasteta rubriigi. Eemaldamisel kaovad ainult selle rubriigi seosed;
kuulutused, fotod ja sisu säilivad. Olemasolevad sügavamad read jäävad nähtavaks.
English on põhikeel/varukeel ning Eesti teine keel; Energy piirangut ei lisata.

Kliendi püütud ja kinnitatud kasutaja/aktiivse identiteedi ulatust kontrollib
server uuesti. Loomisel säilib sama UUID, muutmisel ja eemaldamisel kontrollitakse
algset nime ning parent'i. Teadmata salvestustulemus säilitab sisestuse ja nõuab
käsitsi lugemiskontrolli enne järgmist kirjutust. Vana otse kirjutatav
`listing_store_categories` RLS-i piir jääb eraldi avaliku avamise tööks.

See on ette valmistatud lähtekoodi seis, mitte Maci, päris SQL-i, commit/push'i,
Verceli ega uue halduse kasutajavastuvõtu tõend. Varasem kuulutuse rubriigivaliku
salvestamine ja avalik filter on kasutaja poolt eraldi vastu võetud.
Leping: `docs/architecture/store-category-management-v1.md`; tõendipiir:
`docs/continuity/STORE_CATEGORY_MANAGEMENT_20261110.md`. Praegune tööjärg on
`docs/continuity/CURRENT_STATE.json`; allpool olevad käsud ja NEXT-kirjed on ajalugu.

---

<!-- SELQIRO_SERVICE_PREFLIGHT_R2_20261108 -->
## 08.11.2026 — Teenuste r2: tegeliku eelkontrolli peatuse põhjus

Esimese teenuste paketi tegelik raport kinnitab `DATABASE_PRECONDITIONS_NOT_MATCHED`
peatust enne SQL-i rakendamist, lähtefailide muutmist, build'i, commit'i ja push'i.
Raporti SHA256 on `6430306e81abdae9cf961a1c3722ab6e47f1a86f24f2cfa39d99f824efa61af2`.
Kõik 1255 lähtefaili ja 87 sihtfaili algolekut vastavad vastu võetud alusele;
tegelik Maci commit on `78209e8ed0c7330b117d7db070b733eda5aa1723`.

Põhjus oli kohalikus SQL-katsekeskkonnas: teenuserubriigi tabeli varasemad
TABLES-vaikeõigused jäid taastamata ja kahe vana teenusefunktsiooni juurde jäi
hilisemate FUNCTIONS-vaikeõiguste tõttu anon EXECUTE. Algallikate järgi taastatud
õigused annavad mõlemad päris raporti räsi täpselt. r2 uuendab sellest tuletatud
eel- ja järelkontrollid; teenuste rakendus ning kaheksa SQL-moodulit ei muutu.
Täpseid kontrolle ei nõrgendata. Esimene pakett ja peatunud päevik säilivad.

Praegune käsk ja tõendipiir on `docs/continuity/HOSTED_PORTAL.md` ning
`docs/continuity/CURRENT_STATE.json`. Kasuta `selqiro-teenused-20261108-r2.zip`.
Teenuste uus paigaldus ja kasutuskatse on veel ootel. Hobuse vahetu muutmine,
korduv salvestamine ja galerii jäävad kasutaja poolt vastu võetuks.
Allpool olevad esimese teenuste paketi tööjärg ja teadmata-commit kirjeldus on ajalugu.

---

<!-- SELQIRO_SERVICE_PUBLICATION_20261108 -->
## 08.11.2026 — vastu võetud hobusevoog ja teenuste ühine alus

Viimane kasutaja katse kinnitas vahetu muutmise, järjestikused salvestused samas
vormis ja uue sisu avalikus vaates. Aluseks on hobuse muutmise väljalaske manifest
bb70e6bbbbaafeacaedf9fb4dc22fe2e408f978eb3ca96c808bf9ec3e5444c41 ja täpselt
säilitatud 1255 lähtefaili. Tegeliku Maci HEAD-i SHA ei ole viimases sõnumis;
uus uuendaja tuvastab selle privaatse eduraporti ja sõltumatu Giti kontrolliga.

Jätkub varem lubatud teenuste töö: üks Avalda, hiljem Minu ala Muuda / Salvesta,
kohe muudetav vorm ja korduv salvestus, fotod, aktiivne/peatatud olek ning päris
avalik vaade ja kontakt. Hoia kanooniline services UUID. Pole kohustuslikku
nähtavat mustandisammu, hobuse faktilisi kinnitusi, uut teenuse aegumispoliitikat
ega uut püsivat konto kuulutuste arvu piiri. Olemasolevad teenused/fotod säilivad.

Loe esmalt CURRENT_STATE.json ja HOSTED_PORTAL.md, seejärel
architecture/service-publication-v1.md. Vanad paketid, SQL-id ja päevikud on
muutumatud tõendid. Teenuste paigaldus/vastuvõtt on eraldi hobuse vastuvõtust;
töökuulutused ning Quick Update/live-asukoht jäävad hilisemaks. Allpool olevad
vanad ootel-kirjed ja käsud on ajalugu.

---

<!-- SELQIRO_HORSE_EDIT_DIRECT_20261108 -->
## 08.11.2026 — muutmise avamine peab võimaldama kohe muuta

Kasutaja kinnitas galerii noolte 3-sekundilise peitumise ja tagasituleku nii
pildil kui suurendatud vaates. Samuti ei nõutud sama hobuse muutmisel enam
faktiliste väidete uut kinnitamist. Viimistluspaketi need vastuvõtud on tehtud.

Uus kasutusnõue: Minu alas „Muuda” avamisel peavad väljad pärast andmete
laadimist olema kohe muudetavad. All paiknev „Muuda uuesti” ei ole lubatud
muutmise eeltingimus. Salvestamine käib nupuga „Salvesta muudatused” ning
pärast salvestamist saab samas vormis edasi muuta.

Põhjus on taastatud lõpetatud avaldamisseanss. Selle automaatne lõpetamine
peab toimuma alles kinnitatud omanikuvaate ja sama vormirevisjoni kasutuselevõtu
järel. Teadmata salvestustulemus jääb taastatavaks; teise vahekaardi uuemat
päevikut ega kasutaja salvestamata teksti ei tohi automaatselt asendada.

Järgmine pakett on ainult lähtekoodi parandus. Alus on eelmise viimistluse
1252 faili ning privaatse raporti ja tegelike Giti objektidega kontrollitav
commit. Uut SQL-i ei rakendata. Täpne tõendipiir ja üks järgmine samm on
`docs/continuity/CURRENT_STATE.json`-s; praktiline käsk
`docs/continuity/HOSTED_PORTAL.md`-s ja leping
`docs/architecture/horse-direct-edit-v1.md`-s. Teenused järgnevad sama lihtsa
Avalda → Minu ala → Muuda → Salvesta vooga, töökuulutused hiljem.
Allpool olevad vanad „ootel” märked on ajalugu.

---

<!-- SELQIRO_HORSE_EDIT_POLISH_20261108 -->
## 08.11.2026 — hobuse haldus vastu võetud; kaks viimistlust

Kasutaja kinnitas galerii vahetamise/suurendamise, hobuse pisipildi, hobuse ja
tavakuulutuse pildilingid, peatamise avaliku nähtavuse ning peatatud kuulutuse
muutmise. Aktiveerimine ei pikenda tähtaega; eraldi kinnitatud uuendamine annab
uue 90-päevase tähtaja. Need katsed on läbitud ning neid ei küsita uuesti.

Uus piiratud parandus taastab galerii noolte 3-sekundilise peitumise ja kasutab
sama hobuse muutmisel päriselt salvestatud algset faktilist kinnitust. Uut
linnukest ei tehta kasutaja eest; varasema sündmuse viide kontrollitakse serveris.
Kehtivate tingimuste versiooniga nõustumine jääb eraldi. Paigaldaja kontrollib
eduka hobuse halduse väljalaske 1226-failist puud ja selle varasemat receipt’i ahelat.
Uue paranduse Maci paigaldus ja Verceli Ready on ootel, mitte juba tehtud.

Praegune käsk ja ainult kaks uut kontrolli: `docs/continuity/HOSTED_PORTAL.md`.
Täpne seis: `docs/continuity/CURRENT_STATE.json`; leping:
`docs/architecture/horse-confirmation-reuse-v1.md`. Teenused on järgmine töö sama
Avalda → Minu ala → Muuda → Salvesta loogikaga; töökuulutused hiljem.
Allpool olevad vanad „ootel” märked ja käsud on ajalugu.

---

<!-- SELQIRO_UPLOAD_CAPACITY_PREFLIGHT_R2_20261108 -->
## 08.11.2026 — jätkaja mälu: ruumiparanduse eelkontrolli r2

Loe `docs/continuity/CURRENT_STATE.json` ja
`docs/continuity/UPLOAD_CAPACITY_20261108.md`. Uus kasutaja `result.json`
(SHA-256 `bd8a76d4e3c3d73763ef8acd669dec2ee9d13af89726962c371baba93e3588da`)
kinnitab capacity-v1 peatuse `baseline_verified` etapis. SQL-i rakendamine,
lähtefailide uuendamine, build, commit ja push ei alanud. Edukas hobuse r2
`6bb4385` / 1165 faili jääb aluseks; seda paigaldust ei korrata.

Kohalikust fixture'ist puudusid 17 säilitatud väljalaske privaatset funktsiooni,
mille uus täielik privaatse skeemi sõltuvuskontroll kaasas. Täpsete funktsioonide
ning algsete omanike/õiguste taastamine retained SQL-ist reprodutseerib tegeliku
`existing_functions=93b95bd4…` ja `dependencies=bd0d02ea…`; vana capability
`d043db1c…` ei muutu. Räsivõrdlust ei kitsendata ega tundmatut seisu aktsepteerita.

Parandatud pakett on `selqiro-uleslaadimise-ruum-20261108-r2.zip`.
Viis rakenduse runtime-faili ja kolm SQL-moodulit säilivad eelmisest kandidaadist;
varasemad 67/198 runtime-, tsc-, lindi- ja build'i tulemused on säilitatud tõend.
R2 kontrollaluse ja tarne värske tõend kuulub eraldi tarnearuandesse. Uut
Maci paigaldust ega Ready tulemust ei väideta. Praegune käsk on ainult
`docs/continuity/HOSTED_PORTAL.md`-s; vana capacity-v1 ja kõik päevikud säilivad.

Pärast r2 commit'i Ready tulemust jätka sama hobusetoimingut samade kahe fotoga
ning kontrolli avalikku vaadet. Seejärel services UUID, Avalda ja Minu ala
Muuda/Salvesta, töökuulutused hiljem. Mitusada kuulutust on toote eesmärk;
täpset püsivat arvupiiri ei ole otsustatud. Allpool on muutmata ajalugu.

---

<!-- SELQIRO_UPLOAD_CAPACITY_20261108 -->
## 08.11.2026 — jätkaja mälu: ajutine üleslaadimisruum

Loe esmalt `docs/continuity/CURRENT_STATE.json`, seejärel
`docs/continuity/UPLOAD_CAPACITY_20261108.md`. Hobuse r2 on päris raporti järgi
edukalt paigaldatud: puhas `main` `6bb4385`, 1165 faili, kontrollitud SQL/build/push.
R1 peatus ja vana r2-ootel märge on ajalugu; neid pakette uuesti ei käivitata.

Kasutaja valis kaks fotot ja soovib hiljem mitusada kuulutust kontole.
Täpset püsivat arvupiiri pole kokku lepitud. Vana reserv oli 259 MiB
(175 SOURCE + 84 avaldatud WEB), kaks uut lisavad 58 MiB. Uus ühine ajutise
ruumi kontroll jätab kinnitatud galerii WEB-i välja: 233 MiB mahub 300 MiB
ajutisse kaitsesse. SOURCE-reserv vabaneb ainult kinnitatud puudumise järel.
Piiratud konto koristus seob praeguse kasutaja/identiteedi ja sama algse
kasutaja teise lubatud identiteedi; ei vaheta aktiivset identiteeti ega kustuta WEB-i.

67 uut ja 198 varasemat runtime-katset, tsc ja ESLint läbisid; sünteetilise
konfiguratsiooniga build läbis 28,29 s. Uus live-paigaldus/Ready/vastuvõtt pole
kinnitatud. Pärast uut Ready: senine vorm → Kontrolli salvestatud tulemust →
vajadusel samad kaks Vali algfotod kaudu → Jätka. Päevikut ei kustutata.
Kolm avatud ja 20 uut toimingut/24 h on eraldi allesjäävad kasutuselevõtukaitsed;
terminalne koristus on eraldi töö. Järgmisena services UUID, Avalda ning
Minu ala Muuda/Salvesta; EN/ET ja vastuvõetud üks 9 s fotolisamine säilivad.
Allpool olevad dateeritud kirjed on muutmata ajalugu.

---

<!-- SELQIRO_LISTING_PRIMARY_IMAGE_REPAIR_20261101 -->
## 01.11.2026 — Jätkaja mälu: peatunud paketi kontrollaluse parandus

Loe esmalt `docs/continuity/CURRENT_STATE.json` ja
`docs/continuity/LISTING_PRIMARY_IMAGE_REPAIR_20261101.md`. Töös on uus lähtekoopia
`work/selqiro-listing-primary-repair-20261101/source`; eelmine jääb muutumatuks.

- Tegelik raport: manifest `55d3e168491cf62bf584fdac8f57a9704d308b901d8569e9d4656a0917864814`, baas `b0a04fccbf354f0480a4b6eb8dd176b3c55383a8`, 01.11 12:13:23 UTC. Lugemiskontroll toimus, kuid `functions` ja `final_writer_policies` ei sobinud. Peatumine oli `baseline_verified` / `DATABASE_PRECONDITIONS_NOT_MATCHED`; DB kirjutus/build/commit/push jäid alustamata.
- Viga oli meie fixture'i koostamises: identiteedipõhised lõppkirjutamise poliitikad asendati liiga üldiste näidistega ja `final_receipt` saadi 20-core versioonist, kuigi kehtib hilisem 30-multipart versioon. Õige sõltuvusräsi kattub tegeliku raportiga. Kontrollidest mööda ei minda ja tootmise õigusi ei muudeta paranduse sobitamiseks.
- 843 võrreldud lähtefaili väljaspool continuity/dokumentatsiooni ja paigaldamata uut SQL-parandust on varasema kandidaadiga bait-baidilt samad. Ka `changes.sql`, capability ja paigaldaja runtime säilivad. Varasemad 85/78/50 katsed, brauser, build ja lint on säilitatud tõend, mitte korduskäivitus.
- Kaks uut paigaldaja regressioonikatset läbisid 0,592 sekundiga: tegeliku kahe-kaitse peatuse kuju ja uue manifesti käik vana peatunud päeviku kõrval. Kasutati päris ajutist Giti/kohalikku bare-remote'i ning sünteetilisi SQL/build-vastuseid. Vana päevik jäi bait-baidilt alles.
- Parandatud kontrollalusega läbisid 26 runtime- ja 19 paigalduskaitse katset PGlite 18-s. Vana paketi kontroll taastoodab täpselt tegeliku raporti kaks mittesobivat kaitset; parandatud kontroll võtab õige aluse vastu ning tõrjub varasemat receipt'i, piiranguteta poliitikaid ja laiendatud rolle. Vana 23 + 15 tulemus jääb ajalooks; native PG17, paralleelseansside võistlust ega live-rakendamist ei väideta.
- Uus pakett: `selqiro-kuulutused-pohipilt-parandus-20261101.zip`; eraldi uuendatud üleandmine: `selqiro-uleandmine-20261101.zip`. Vana paketti ega peatunud päevikut ei kirjutata ümber. Paranduse Maci rakendamine, uus commit/push ja Verceli Ready pole veel vaadeldud.
- Vastuvõetud sõnumifotod ning klaviatuuri käitumine säilivad. Esmalt kuulutused koos hobustega, kujundus iga etapi sees; logod, Uudised ja teised moodulid järgnevad, Energy/maksed enne avalikku käivitamist. Testandmete eemaldamise tingimuslik luba säilib; siin ei kustutatud andmeid ega ajalugu.

Allpool olevad eelmise kandidaadi tulemused ja NEXT-kirjed on ajalugu.

---

<!-- SELQIRO_LISTING_PRIMARY_IMAGE_20261101 -->
## 01.11.2026 — Jätkaja mälu: kontrollitud kohalik põhipildi kandidaat

Praegune töö on `work/selqiro-listing-lifecycle-20261101/source` lähtekoopia
väike kuulutuste täiendus. Loe esmalt `docs/continuity/CURRENT_STATE.json` ja
`docs/continuity/LISTING_PRIMARY_IMAGE_20261101.md`. Allolevad vanad NEXT- ja
ootel-kirjed on ajalugu; neid ei kasutata uue paigaldusjuhisena.

- Valmistatud ja kohalikult kontrollitud on olemasoleva hallatud pildi põhipildiks valimine, merevaigutoon avalikus otsingus ja Minu ala kuulutustes ning täpsemad koristamise olekutekstid.
- Piltide lisamine/eemaldamine avaldatud kuulutuses, hosted lõppkoristus ja reservi vabastamine ei ole selle sammuga valmis. Hobuste ühine avaldamis- ja leidmisvoog jääb kuulutuste esimese terviku sisse.
- Mudeli/kliendi 85 ja tegeliku HTTP-piiri 78 katset läbisid. Lõpliku lähte brauserikontroll 1440/390/320 px juures läbis kontrollitud Authi/HTTP-ga, kaasa arvatud kustutamiskinnituse lähtestamine A → B → A identiteedivahetusel. Välispäringuid ega lehevigu ei olnud.
- PGlite 18 mittesuperkasutajate 23 runtime- ja 15 paigalduskaitse katset läbisid. See ei ole native PG17, samaaegsete eraldi andmebaasiseansside ega päris pilve tõend. Paigaldaja 50 kohalikku katset läbisid 13,634 sekundiga: päris Git, kohalik bare-remote ja päris timeout/Ctrl-C alamprotsessigrupid; SQL/build olid sünteetilised.
- Lõplik rakenduse build läbis 19,73 sekundiga sünteetiliste Supabase/OpenAI build-väärtustega ja kuue runtime-faili ESLint hoiatusteta. Päris võtmeid ei kasutatud.
- Maci rakendamist, uut commit/push'i ega Verceli Ready tulemust ei ole nähtud. Viimane kasutaja näidatud foto paranduse commit on `b0a04fccbf354f0480a4b6eb8dd176b3c55383a8`; ära lisa sünteetilist uut commit'i ega nimeta seda praeguseks Maci HEAD-iks.
- Sõnumifotod arvutis/telefonis, Viofo foto, automaatne vähendamine ja klaviatuuri kohal kirjutusväli on kasutaja poolt vastu võetud. Vanu parandajaid ei korrata ilma uue tõendatud veata.
- Järjekord: kontrollitud põhipildi/värvitooni samm üle anda ja tegelik rakendamine kinnitada; kuulutuspiltide kogu elutsükkel; hobused sama kuulutuste teekonna sees; profiili/vestluse päris logod, Uudised ja ülejäänud moodulid. Energy/maksed jäävad käivitamiseelsesse plaani.
- Etapi paketinimed: `selqiro-kuulutused-pohipilt-20261101.zip` ja eraldi `selqiro-uleandmine-20261101.zip`. Üleandmine antakse suurema kontrollitud etapi järel, konteksti/vestluse vahetamisel ja kasutaja soovil. Lühileht genereeritakse ainult CURRENT_STATE-ist.
- Vanade testkuulutuste/testsõnumite tingimuslik eemaldamise luba säilib. See töö neid ei kustuta; kontod, identiteedid, logod ja päevikud jäävad kaitstuks. Varasemat ajalugu ega raporteid ei kustutata.

---

<!-- SELQIRO_LISTINGS_DIRECTION_20261101 -->
## 01.11.2026 — Kuulutused koos hobustega; kujundus töö käigus

Kasutaja 01.11 otsus: esimene lõpetatav tervik on kuulutused koos
hobusekuulutustega. Sama lisamiskoht, ühine otsing/detail/profiil/Minu ala ning
vestlus ja kuulutusekaart; hobuse kategooria avab eriväljad ja põhjalikumad
avaldamiskinnitused. Eraldi hobuste portaali ei tehta. See asendab varasema
järjekorra, kus hobused jäid teenuste järel tehtavaks.

Kujundus valmib iga funktsionaalse etapi sees: kuulutuste merevaik, teenuste
türkiis ja tootenäidiste indigo ühtselt otsingus, Minu alas ja profiilil.
Töö täpset varasemat tooni kontrollitud allikast ei kinnitatud. Uudised on
aktiivse identiteedi jälgitavate avalike postituste voog, oma V2 vaates.
V1 voog pärib praegu kuulutusi; üldine avalike postituste voog vajab ühendamist.
Päris logod tuleb lugeda ühisest profiiliallikast: V1/profiil kasutab
identity_profiles.avatar_url, V2 sõnumid/valik praegu identities.avatar_url.

31.10 kasutaja võttis vastu fotode lisamise arvutis ja telefonis, ka Viofo
foto, ning klaviatuuri kohal nähtava kirjutusvälja. Terminali viimane foto
paranduse commit on b0a04fccbf354f0480a4b6eb8dd176b3c55383a8. Sama parandust
uuesti ei paigaldata ega vana ootel staatust tänase tööna ei käsitleta.

Uus tingimuslik luba: vanad testkuulutused ja testsõnumid võib eemaldada, kui
need põhjustavad probleemi; enne teostust määrata konkreetsed kirjed ja seotud
kasutuseta failid. Kontod, identiteedid, logod, teenused, tootenäidised ja
päevikud sellesse loasse ei kuulu. Praegu midagi ei kustutatud. Sama ulatuse
luba uuesti ei küsita. See täpsustus asendab nende testobjektide varasema
üldise kustutamiskeelu, mitte muude objektide kaitset.

Käesolev checkpoint on allikavaatlus ja tööplaan assistendi taastatud
lähtekoopias; uut runtime-parandust, pilvetoimingut ega Maci/GitHubi muudatust
pole tehtud. Täpne audit, järgmine järjekord ja tõendi piir on
`docs/continuity/LISTINGS_DESIGN_NEWS_20261101.md`; jooksev seis on
`docs/continuity/CURRENT_STATE.json`. Allpool on ajaloolised kirjed.

---

<!-- SELQIRO_PHONE_PHOTO_20261031 -->
## 31.10.2026 — Telefoni foto avamise ühilduvus

Kasutaja kinnitab, et telefonis jääb kirjutusväli nüüd klaviatuuri kohal nähtavaks
ning varem liiga suur foto õnnestus arvutis lisada. Need parandused on vastu
võetud. Praegune töö on telefonis valitud Viofo foto avamise tõrge enne üleslaadimist.

Siia saabunud 185 804-baidine JPEG-koopia avaneb; selle põhjal ei oletata telefoni
algfaili vormingut ega EXIF-i. Katses kordus eraldi viga: vana päiselugeja keeldus
loetavatest fotodest vigase või topelt EXIF-i tõttu. Uus kitsas lähtekoodiparandus
talub valikulise lisainfo vigu ning lisab kohaliku pildielemendi varuvariandi,
kui bitmap-dekodeerimine ei toimi. Foto vähendamine ja saatja kontroll säilivad.

Praegune juhis ja tõendi piir on `docs/continuity/MESSAGING_PHONE_PHOTO_20261031.md`;
masinloetav tööjärg on `docs/continuity/CURRENT_STATE.json`. Uus käsk on
`selqiro-foto-telefon-20261031/uuenda.py --publish`. Uue paranduse päris telefoni
tulemus ja Verceli Ready jäävad paigaldusjärgseks. Allpool säilib varasem ajalugu.

---

<!-- SELQIRO_MESSAGES_FOLLOWUP_20261031 -->
## 31.10.2026 — Suurte fotode ja telefoni kirjutusvälja jätkuparandus

Praegune tööjärg on `docs/continuity/CURRENT_STATE.json`; täpne uus juhis on
`docs/continuity/MESSAGING_MOBILE_FOLLOWUP_20261031.md`. Kasutaja kinnitab nüüd fotode saatmist arvutis ja telefonis ning
kuulutusekaardi kaasa minekut. Alles olid üle 5 MB foto keeldumine ja klaviatuuri
taha jääv mitmerealine tekst. Uus lähtekoodikandidaat vähendab suure foto
automaatselt ning korrigeerib vestluse klaviatuuripaigutust.

Lõpliku lähtekoodi build, sihitud kontrollid ja paigaldaja katsed läbisid;
füüsilise telefoni ning uue Verceli deployment'i kinnitus on pärast paigaldamist.
Kasutatakse uut `selqiro-sonumid-parandus-20261031/uuenda.py --publish` käsku.
Varasemaid DB/Storage paigaldajaid ei korrata. Allpool säilib senine ajalugu;
selle vanu staatuseid ei tõlgendata tänase tööjärjena.

---

<!-- SELQIRO_EXISTING_PORTAL_SELECTED_20261026 -->
## 26.10.2026 — Jätkame olemasolevas päris portaalis

Taivo valis olemasoleva Selqiro portaali ja Supabase’i baasi. Eraldi testbaasi ei
tehta. Jooksev juhis on `docs/continuity/HOSTED_PORTAL.md`; konkreetne siht ja
paigalduse UUID on `scripts/hosted/portal-target.json`. Koodis on Production’i
selge opt-in ning avalikud pildid säilivad ka avaldamise pausi ajal. 8 sihitud
juhtu ja Turbopack/TypeScript production-build läbisid. Muutmata SQL-i ning
varasemaid kohalikke/native kontrolle ei korratud.

Kaks valmis Maci käsku teevad eraldi lähtekoodi tööpuu ja olemasoleva DB/Storage’i
ettevalmistuse. Maci käivitamine, commit/push ja uus Verceli deployment on veel
tegemata. Järgmine tulemus on üks päris pildiga kuulutus portaali veebis.
`CURRENT_STATE.json` säilitab täpse vahe ettevalmistuse ja tegeliku rakendamise
vahel. Allpool on varasem ajalugu; lahtine sihivalik on selle otsusega lõpetatud.

---

<!-- SELQIRO_HOSTED_RELEASE_CONNECTED_PREPARED_20261026 -->
## 26.10.2026 — Veebieelvaate terviklik ühendus on lähtekoodis valmis

Praegune tööjärg on `docs/continuity/CURRENT_STATE.json`; praktiline käivitamisjuhis
on `docs/continuity/HOSTED_PREVIEW.md`. Valmis on lisav hosted SQL-release,
managed Storage adapter ning päris Authi ja DB-valmisoleku järgi avanev UI/API.
14 sihitud Node-juhtu, Turbopack-build ja eraldatud PG17.6 avaldamise/hinnamuutmise
SQL-käik läbisid. SQL-käik kasutas nulli pilti; managed Storage HTTP ning päris
Verceli kasutuskäik on veel tegemata. Täpsed tõendi piirid on arhitektuuridokis.

Maci/GitHubi/Vercelisse pole seda muudatust veel üle kantud. Järgmine samm on
konkreetne Supabase eelvaatesiht ja siis üks terviklik veebis avaldamine. Sama
production-baasi kasutav Verceli Preview jagab avalikke kuulutusi; sihivalik ei
ole vaikimisi tehtud. Hosted lõppkoristus jääb ootele ja reserve ei vabastata.
Senised kontod, kohalik töötav keskkond ning kandidaadimuudatused säilivad.
Allpool on ajalugu; lõpetatud metadata kogumist ega vanu NEXT-käske ei korrata.

---

<!-- SELQIRO_HOSTED_METADATA_ACCEPTED_CONFIG_PREPARED_20261026 -->
## 2026-10-26 — Hosted metadata accepted; explicit preview configuration checked

26.10 kell 20:54:25–20:54:31 Europe/Tallinn lõpetas kasutaja Macis olemasoleva
ühendusega metadata lugemine edukalt. Tulemuse
`existing-web-context-20261026T185425Z-d8603a594704.zip` SHA-256 on
`354afb4e75c0af5239b2af2748cadc6b956c7197b05506bf0e70115ecef50af6`.
CLI 2.117.0 viie faili pin, kogumisskript, päring ja token vastavad ettevalmistusele;
tehing oli READ ONLY. See lugemine on lõpetatud ega vaja kordamist.

Maci peapuu on puhas `main` / `e95fa9ce1d41b9b4c6e4884b6076f414173a946d`.
V2 kandidaat on samal HEAD-il harul `work/v2-integratsioon-20261018`: 85 kirjet,
47 unstaged, 38 untracked, 0 staged ja 0 konflikti. Kandidaadi muudatused säilivad.
Supabase `vyjletlmwoiwxsnsunlm` / Selqiro on `eu-central-1`, `ACTIVE_HEALTHY`,
PostgreSQL 17.6; kõik 23 production-migratsiooni versiooni vastavad lähtele.
`listing_publication_private`, uus price-core ja nende avaldamis-/lugemis-RPC-d
on veel hosted-keskkonda ühendamata. Metadata ei lugenud konto-, tingimuse- ega
kuulutuseridu ega kinnita nende jooksvaid väärtusi.

Valmis on assistendi lähtekoopia eraldi hosted-preview konfiguratsioon,
serveri/SOURCE S3 credential factory ning kliendi valikuline sama projekti
Storage-origin. App-origin tuletatakse Verceli enda deployment-hostist;
valikuline eraldi väärtus peab täpselt vastama. Kohalikud piirangud, API-route'id,
globaalne UI-lüliti, auth-klient, native-pilditöötleja ja skeem jäid samaks.
Kood ei ole veel Macis, GitHubis ega Vercelis.

8 nimetatud sihitud kontrolli läbisid (5 hosted config/S3 ja 3 kliendi Storage-origin), 0 fail/skip; käivitati name-patterniga ainult need uued juhtumid. Vaikimisi Next 16.2.1 Turbopack-build läbis exit 0, 15,308 s; kasutati sünteetilisi build-väärtusi ilma integratsioonilipu/backendita. Kahe esmase käigu failitaseme koondreport ei olnud 8 juhtumi tõend ning säilib diagnostikana; aktsepteeritud lõppreport sisaldab kõiki 8 nimetatud PASS-i. See ei tõenda Maci või tegeliku hosted-keskkonna käitust.
Tõendid on selle jätkupaketi BUILD.json ja TARGETED_TESTS.json; kontrolli ei korrata.

Järgmine töö on lisav hosted release/skeem ja managed S3 adapter koos tegeliku
operation-authority lepinguga, seejärel sama tavakuulutuse veebieelvaade.
Piiratud suletud piloot võib hoida koristuse ootel ning reservi kinni pärast
korrektset Complete/readback'i; see ei tähenda täieliku lõppkoristuse valmisolekut.
Kohalik kasutaja kinnitatud piltidega avaldamine jääb aluseks. Jätkame samas
vestluses olemasoleva Mac → GitHub → Vercel tööviisiga. Uut ühenduste seadistusringi,
metadata-kogumise kordust ega eraldi installeri/testimise etappi see juhis ei lisa.

Täpne arhitektuur: `docs/architecture/hosted-publication-preview-v1.md`.
Jooksev seis: `docs/continuity/CURRENT_STATE.json` ja `SERVICE_ACCESS.json`.
Allpool olevad varasemad NEXT-juhised säilivad ajaloona.

---

<!-- SELQIRO_LOCAL_PUBLICATION_ACCEPTED_SERVICE_CONTINUITY_20261026 -->
## 2026-10-26 — Local publication accepted; existing service workflow restored

Current state is docs/continuity/CURRENT_STATE.json; docs/99 is generated from it.
Taivo's 19:12–19:13 screenshots and “töötab” accept one local ordinary listing:
bmw, 5257 EUR, active, three images, owner-visible detail and working gallery.
HMR/loading recovery is complete. This is not new anonymous, owner-edit-save,
restart-persistence or hosted-publication evidence; do not replay earlier steps.

The only new product configuration is native publication-image file tracing in
next.config.ts. Default Next 16.2.1 Turbopack build and the unchanged sanitizer →
child worker → Sharp chain using only the route-traced payload passed. The proof
belongs to that configuration before these documentation updates. Mac application,
Git commit/push and a new Vercel deployment have not occurred.

The 20:27 supplied Vercel screenshot shows selqiro / Taivo's projects / Hobby,
e95fa9c on main, Ready 41s, blue Production, Oct 17. Accept this visual deployment
status without treating it as an API result, current Mac Git read, or proof of
the later local integration being deployed.

The user explicitly requests continuation in this conversation. Restore the
established Mac-terminal → Git push → Vercel workflow and existing hash-pinned
Supabase CLI access; ChatGPT plugins are optional access paths, not prerequisites.
SERVICE_ACCESS.json contains the historical project ref and the exact recovered
five-file CLI pin. The old rollout ZIP was read offline; no old runner was rerun.
The external package's next-action/selqiro-read-existing-web-context.py and
read-only-inventory.sql are prepared; the Mac metadata read has not been executed.
No new installer, source finish, SQL application or test cycle is implied.
Keep accounts, listings, images, messages and completed journals intact.

---

## 24.10.2026 UTC — Avaliku profiili teenused, vitriinid ja galeriid

Praegune seis on `docs/continuity/CURRENT_STATE.json`; 99 genereeritakse sellest.
Minu ala ning 24.10 valitud lõppkoristuse tulemus on vastu võetud. Mõlemad vanad
Maci konteinerid on peatatud ja käivitusload kasutatud; allolev NEXT-tekst on ajalugu.

Uus sama rakenduse parandus annab teenuste ja vitriinide avalikule lugemisele ühe
RPC sisu tüübi kohta, koos kuni kümne sama parent’i/identiteedi pildiga. Vaadeldav
ainus aktiivne slug määrab profiili, omaniku aktiivne identiteet ulatust ei muuda.
Kuni 80 avalikku kaarti, serverikellaga aegumine, range vastuseleping, nähtav viga
ning profiili vahetuse järel vanade/hilinenud ridade tõkestamine. Omaniku helperi
EXECUTE-luba ei avata, API grantid antakse ainult uues isoleeritud fixture’is.

Uued kontrollid: kliendi 25/25, PostgreSQLi 22/22 rühma ning päris Auth/PostgREST/
Next/Chromiumi anon/müüja/teise kasutaja profiilivaated PASS. Galeriide järgmised
pildid, teenuse varupilt ja tavakuulutuse pilt toimivad; mobiililaius 390px.
Algse brauserikatse vale a-valija parandus puudutas ainult uut testiharness’i.
See ei ole Storage’i, Kirjuta/Jälgi/näidisuudiste ega kogu voolu uus vastuvõtt.

790 allikat; e95fa9c suhtes 104 rada (43 muudetud, 61 uut), 785 suhtes 14 rada.
23 migratsiooni ning package.json/package-lock.json säilivad. Täisbuild’i tegelik
PASS peab tulema sama kaardi checks/BUILD.json-ist. Maci värske Git/index/allika/
kaug-main’i kaitse eelneb igale allikakirjutusele. Uus allika- ja profiilikatse
kuulub ühte jätkupakki; varasemaid lugejaid/teste/paigaldajaid ei korrata.
Production’i üleslaadimine ja avaldamine jäävad suletuks.

---

## 23.10.2026 — Minu ala sama V2 integratsiooni jätk

Praegune seis on `docs/continuity/CURRENT_STATE.json`; 99 on sellest genereeritud.
Vana Maci seanss on lõpetatud, valitud lõppkustutuse tõend vastu võetud ning luba
kasutatud. Allolevad 17.10 ja varasemad edasised käsud on ajalugu.

Uus kandidaat seob Minu ala identiteedi olemasoleva konto/identiteedi lepinguga,
eemaldab näidisandmed ja fixture’is toetamata halduse, lisab toimiva profiililingi
ning kasutab tegelikke Lisa/Sõnumid sihte. Varem üle vaadatud Authi tagasitee ja
staatuse veateksti parandused tulevad kaasa muutmata. Kategooriate kuue veeru
autentitud lugemisluba lisandub ainult värskesse kohalikku fixture’i.

11 sihitud brauserijuhtumit ning 6 PostgreSQLi õigustejuhtumit / 23 väidet on PASS.
Täisbuild’i ja hilisema Maci käigu tõend seotakse sama kandidaadi failiräsidega
välises aruandes; käesolev külmutatud tekst ei kinnita nende tulevast tulemust.
785 allikat / 95 baasist erinevat rada (39 muudetud, 56 uut), kustutusi pole.
23 migratsiooni ja paketilukk säilivad. Enne Maci kirjutust nõua värsket mõlema
tööpuu, index’i, allikate ja lubatud live remote’i kontrolli. Vana seanssi ega
lõpetatud lugejaid/teste/paigaldajaid/lõpetajaid ei korrata. Production on suletud.

---

## 17.10.2026 — Täisrepo V2 integratsiooni praegune checkpoint

<!-- SELQIRO_V2_FULL_REPOSITORY_INTEGRATION_20261017 -->

**Jätka sama integreeritud kasutajateed.** Vastu võetud baas on
`e95fa9ce1d41b9b4c6e4884b6076f414173a946d`; SOURCE RELEASE commit/push ja
Ready/Production ekraanitõend on lõpetatud. Vanem 5725171-lõpetaja tekst allpool
on ajalugu, mitte uus käsk.

Eraldatud päris täisrepo harus `work/v2-integrated-flow` on 784 faili (729 baasist,
55 uut). Testitud 84 raja teostus on ühendatud tegelike Authi ja V2 navigeerimise
moodulitega. Neljale lisandunud integratsioonirajale lisaks täpsustati kahte juba
teostusse kuulunud sõnumimarsruuti: `/v2/messages` ja vestluse detail saavad V2Shelli.
Tulemus on 88 koodirada ning viis sama muudatuse dokumenti: 93 rada, 38 muudetud ja
55 uut, kustutusi pole. Kõik 23 migratsiooni on baasiga identsed. Commit/push ja
kasutaja Maci värske Git-vaatlus ei kuulu selle checkpoint'i tõendatud tulemusse.

**Tõendid hoia versioonide kaupa:** viimane päris build
`evidence/full-repository/build-20261017T144110Z.json` on PASS, Node 24.19.0,
npm 11.13.0 ja Next 16.2.1 vaikimisi Turbopack. Allikaseose tõend on
`evidence/full-repository/current-source-binding.json`. Native koond
`evidence/full-repository/native-surfaces/current-build-verdict.json` on
`PASS_WITH_SCOPE_LIMITATIONS`: seitse küsitud etappi PASS. Authi tagasitee ja
lauaarvuti postkast tõendati 14:31 build'il; kaks hiljem muudetud ümbrist,
mobiilimenüüd, profiili päris RPC/kolm tühja jaotist ja välise next-i turvaline
`/my-page` tagasitee tõendati 14:41 allikal. Viimase brauseri raw `FAIL` säilib:
legacy `/my-page` kolm read403 ja nende järel kolm keelatud kohalikku diagnostika
POST-i. Ära nimeta seda piiranguteta brauseri PASS-iks ega profiili
Kirjuta/Jälgi/Uudised funktsionaalsuse vastuvõtuks.

Production'i varasem viis-väidet/kaheksa-API/49-JS PASS kuulub 14:31 build'ile.
API/config allikate samasus hilisema build'iga on eraldi tõend; päringuid ja
JS-kontrolli ei korratud. Varasema paketi 42 etapi / 20 brauseriväite ning sõltumatu
protsessijärgse lõppkontrolli PASS ei tähenda täisrepo tervikjooksu kordamist.
Varasemad ebaõnnestunud raportid ja tõendamata koristusega failid jäävad alles.

Profiili fixture'i kaheksa täpset baasideklaratsiooni lubasid tegelikud lugemised;
14 jälgitava olemasoleva rakendustabeli andmefingerprint säilis. Uute
kategooriaandmetega profiili ei täidetud. Authi sisselogimise metaandmed ei kuulu
selle andmesäilivuse väite sisse. Uued teenused ei tööta ja Nexti port on suletud;
vanad teenused ning mahud on puutumata.

**Edasi:** vaata üle sama 93 raja muudatus ja tee selle kontrollitud lähteülekanne.
Enne Maci kirjutusi kontrolli seal tegelik Git/index/tööpuu/allikad/migratsioonid
ning lubatud `https://github.com/Taivo17/selqiro.git`. Ära taasesita vanu teste,
lugejaid, paigaldajaid või lõpetajaid; ära ava production'i üleslaadimist/avaldamist
ning ära kustuta olemasolevaid andmeid ega päevikuid. Kavandatud üleandmine:
`selqiro-v2-fullrepo-integratsioon-e95fa9c-20261017.zip`; lõplik SHA tekib pakkimisel.
`CURRENT_STATE.json` on praeguse tõe allikas ning 99 genereeritakse olemasoleva rendereriga.

---

## 16.10.2026 — SOURCE-loa väljastusjälje sama lähteetapi lõpetamine

**SOURCE RELEASE SOURCE paigaldus, üks uus projektibuild ja tulemuse ülevaatus on
tehtud. Järgneb SAMA 20-rajalise muudatuse piiratud lõpetaja. See ette kirjutatud
tekst EI kinnita tulevase commit'i, push'i või juurutuse õnnestumist: loe UUE käigu
result.json-i. Allolev vanem „veel tegemata” tekst säilib ajaloolise tõendina.**

- Alus `57251714485e0c100379a3eb923cbca356554055` / main, parent `8f5c3a8`.
  Viimane täielik Maci kaitse 16.10.2026 18:55:29.585941 Tallinn: 20 staged rada,
  staging'uväliseid muudatusi pole; 605 valitud allikat ja 23 migratsiooni.
  Tööpuu pole puhas. Kaug-main 18:55:28.130117 oli sama baas. Need on salvestatud
  vaatlused; lõpetaja nõuab enne uusi kirjutusi värsket tegelikku kontrolli.
- Algne tõend `source-release-source-install-20261016-185509-8mgd_cvj.zip`:
  7 591 391 baiti, SHA256 `88335319b071ce380362d43c24e935051ce0a1527d1287d0711189f0ae53885a`.
  Kõik kümme testitud faili on paigaldatud täpselt. Sama20rada = 11uut/9muudetud,
  millest olemasoleva issuer'i asendus ja üheksa uut faili moodustavad testitud osa.
- Päris build 18:55:20.644282–18:55:25.148589 Tallinn: exit0. Node24.16.0,
  npm11.13.0, Next16.2.1, TypeScript5.9.3 ja Sharp0.34.5 on paigalduse varasemad
  vaatlused, mitte lõpetaja uus runtime-test. Build'i stdout1560b jäi privaatseks;
  toorlogi sisu ega hoiatuste puudumist siin ei väideta. Uut native-katset polnud.
- Muutmata 16:34 Maci tõend: 52 Node/HTTP + 87 SQL, range ES2017, PG17.6
  66rollback+15kontrolli viies ajastuses+6isolatsioonikeeldumist. Neli lukuootamist;
  viiendas sama konto teine katse. 33SQLexit0/kaksfixture-NOTICE'it; oma abi eemaldati.
  Kohalik HTTP kasutas sünteetilist Auth/RPC/Storage/tehingumudelit. SQL service_role
  getter+confirm on ühe tehingu õigustest, mitte kahe PostgRESTi HTTP-commit'i tõend.
  Uue issuer'i tõend on52sihtjuhtu, mitte vana üleslaadimissarja uus täisvastuvõtt.

**Piiratud lõpetaja:** uus COMMIT PUSH kinnitus, värsked tegelikud main/HEAD/parent/
kogupuu/koguindex/tööpuu/605allika/23migratsiooni/lubatudorigin-main kaitsed.
Täpsustatakse ainult üheksat juba samasse20-rajalisse staging'usse kuuluvat dokumenti.
Kümme testitud faili, nõuded, üheksa tõendiinventuuri ja töötavad moodulid ei muutu.
Jooksva üleandmise kontroll, kontrollitud eraldi commit-index, üks commit ja kuni üks
mitte-force main-push. Build'i,52/87/vanemaid teste,SQL-i,Storage'it ega installi ei tehta.
Uus ühekordne päevik; vanu päevikuid ei avata. Osalist muutust ei taastata automaatselt.

**Pärast käiku:** loe UUE source-release-source-finish tulemus, commit-proof,
remote-observations ja lõplik Git-seis. Ainult kinnitatud commit/push/clean järel
jätka otse sama V2 võimalikuna/juba väljastatud SOURCE-loa lõplikkuse, ebapiisava
WEB-tõendi, püsiva koristuse/lõppkustutuse ja terve kasutajatee integratsiooni.
Eraldi docs-only ringi ei lisata. STOP-il säilita failid/index/päevik; ära korda
lõpetajat ega tee käsitsi reset/restore/commit/push'i.

**Avamise piir:** üleslaadimine ja avaldamine jäävad suletuks; SQL labs-only/API-closed.
Uus issuer+getter/eraldi kinnitaja on suletud paar; osaline aktiveerimine peab keelduma.
Kaetud recorded-grant ilma intent'ita võib sobida koristusse tõendi, mitte aegumise tõttu.
Võimalikuna/juba väljastatud või ajalooline algse jälgimiseta SOURCE jääb blokeerituks
ka aegumisel/purgimisel. Ebapiisav WEB-tõend ja täielik failikustutus on lahendamata.
Ainus service record/get/eraldi püsivuskinnitus, lekketa saladused, teiste privilegeeritud
kirjutajate puudumine, päris PostgREST/Storage/versioonikustutus/HTTP/CORS/mahud/mobiil/
native-pilv ning konto-identiteedi-sõnumite/vormide/marsruutide kooskõla vajavad vastuvõttu.
Eraldi müüja/ostja/anonüümne lisamine→leidmine→detail/profiil→suhtlus→haldamine→kustutamine
on enne avamist vajalik, mitte mugavus. Energy/maksed/AI/otsingulisad ootavad.
Olemasolevate kontode, kuulutuste, piltide ega päevikute kustutamisluba puudub.
5725171 Ready39s/Production on vastu võetud baasitõend; sama pilti ei küsita.
Push võib käivitada olemasoleva Verceli automaatika; lõpetaja uut juurutusolekut ei kinnita.

---

## 16.10.2026 — SOURCE-loa väljastusjälje 52/87 tõend ja piiratud lähtepaigaldus

Praegune commit'itud baas on `57251714485e0c100379a3eb923cbca356554055`.
Eelmine 19-rajaline SOURCE-no-release etapp on commit'itud/push'itud ja üle vaadatud;
5725171 Ready39s/Production-ekraanipilt on vastu võetud. Seda etappi ega pilti ei korrata.
Allolevad vanemad järgmised tööd on ajalugu, mitte tänased käivitamisjuhised.

Maci 16.10 kell16:34 SOURCE RELEASE tõend: 52/52 uut Node/HTTP-testi ja ES2017/strict
(Node24.16.0/TS5.9.3), 87/87 PG17.6 SQL-kontrolli (66 rollback + 15 viies ajastuses +
kuus isolatsioonikeeldumist). Neli lukuootamist; viiendas edeneb sama konto teine katse.
33 SQL-käsku exit0, kaks fixture-NOTICE'it; oma abi eemaldati. Auth/RPC/Storage ja
HTTP tehingutulemused on sünteetilised. SQL service-role getter+confirm katse on ühes
tehingus, mitte kahe päris HTTP-commit'i vastuvõtt. Muudetud issuer'i tõend on need
52 sihitud juhtu, mitte vana üleslaadimissarja uus täisvastuvõtt.
Inventuur: `docs/verification/v2-source-release-tests-20261016.json`.

Uus lähtepaigaldaja säilitab kõik kümme testitud faili. Üks neist asendab olemasoleva
issuePrivateUpload.ts-i; üheksa on uued. Kümme dokumendirada annavad kokku20rada:
11uut + üheksa olemasoleva faili muudatus (issuer ja kaheksa dokumenti). Oodatud
valik on605lähtefaili. **Uus paigaldus/build/staging on VEEL VAATLEMATA** selles ette
kirjutatud tekstis; tegeliku käigu allikas on uus source-release-source-install result.json.
Üks uus päris projektibuild ning ainult PASS-i ja värskete kaitsete järel täpne staging.
52/87 ega vanemaid teste ei korrata. SQL/Docker/Storage/install/commit/push puuduvad.

Uue reserved-loa algne muutumatu jälgimine, teenuse kaudu getter ja eraldi püsiva
väljastusjälje kinnitus moodustavad ühe lepingu. Alles kinnituse järel tagastatakse
token brauserile. Kinnitaja ei loo puuduvat intent'i. Intent tähendab „võis olla
väljastatud”, mitte brauseri kättesaamist. Uue lepingu üksiku poole aktiveerimine
peab keelduma, mitte kasutama vana lubavat rada. SQL jääb labs-only/API-closed.
Kaetud recorded-loa suletud katse ja intent'i puudumine võivad anda koristusloa;
ajalooline kaetuseta grant või ükskõik milline intent jääb blokeerituks. Kaetud
intent'ita aegunud/purgitud grant sobib tõendi, mitte aegumise enda tõttu.
See EI tühista väljastatud tokenit. Mahureservatsioon jääb koristuse kinnituseni.

Üleslaadimine ja avaldamine jäävad suletuks. Võimalikult väljastatud SOURCE-load,
ebapiisav WEB-tõend ja täielik failikustutus on endiselt lahtised. Ainuke teenuse
record→get→eraldi püsivuskinnitus, saladustelekketa käitumine ja teiste privilegeeritud
kirjutajate puudumine, päris Storage/HTTP/CORS/versioonikustutus/mahud/mobiil/native-pilv
ning konto-identiteedi-sõnumite/vormide/marsruutide/terve müüja–ostja–anonüümse tee
vastuvõtt on enne avamist vajalikud. Energy/maksed/AI/otsingu lisad ootavad.
Kontode/kuulutuste/piltide/operatsioonipäevikute kustutamisluba puudub.

Pärast uue tulemuse ülevaatust lõpeta SAMA20-rajaline lähteetapp eraldi kaitstud
lõpetajaga, siis jätka sisulist V2 integratsiooni; eraldi docs-only ringi ei tehta.
Enne iga Maci kirjutust tegelik HEAD/koguindex/tööpuu/allikate/migratsioonide/lubatud
remote'i kontroll. STOP säilitab failid/index/päeviku; ära korda ega taasta käsitsi.

--- Varasem muutmata ajalugu ---

## 16.10.2026 — väljastamata SOURCE-loa sama lähteetapi lõpetamine

**Paigaldus ja uus build on Macis tehtud ning üle vaadatud. Järgneb SAMA 19-rajalise
muudatuse piiratud lõpetaja. See ette kirjutatud dokument EI kinnita lõpetaja
commit'i, push'i ega uue juurutuse õnnestumist; loe UUE käigu tegelikku result.json-i.**

- Alus 8f5c3a82a803f9d5f977a9fbce62cbdb656f0164 / main, parent ea212d3.
  Viimane täielik kohalik kaitse 16.10.2026 14:11:07.187940 Tallinn: 19 staged,
  staging'uväliseid muudatusi pole; 594 valitud allikat ja 23 migratsiooni. Tööpuu pole puhas.
  Kaug-main 14:11:05.810431 oli sama baas. Need on salvestatud, mitte uued live-vaatlused.
- Algne paigaldustõend: source-no-release-source-install-20261016-141048-qifwk2zj(1).zip,
  7 399 268 baiti; SHA256 f50255d4c219f4b2895beba617821b702163657f63fa1b528626c317015b6f77.
  Kõik üheksa testitud faili on muutmata paigaldatud; 19 rada = 11 uut + kaheksa dokumenti.
- Päris build 16.10 14:10:58.162576–14:11:02.685298 Tallinn: exit 0.
  Node24.16.0/npm11.13.0/Next16.2.1/TypeScript5.9.3/Sharp0.34.5 on selle paigalduse
  varasemad vaatlused, mitte lõpetaja uus runtime-test. Build'i stdout1560b jäi privaatseks;
  selle sisu ega hoiatuste puudumist siin ei väideta. Native-töötlejat ei käivitatud.
- Muutmata Maci 33 Node/HTTP + 67 SQL tõend: ES2017/strict, PG17.6 50 rollback,
  15 kontrolli viies ajastuses ja kaks isolatsioonikeeldumist. Kaks lukuootamist,
  kolm teise tehingu varasemat lõppu; viimane sama konto teine katse. 29 SQL-exit0,
  kaks fixture-NOTICE'it; oma abi eemaldatud. HTTP oli kohalik, Auth/RPC/Storage
  sünteetilised. See pole pilve vastuvõtt; neid ega vanu sarju ei korrata.

**Piiratud lõpetaja:** uus COMMIT PUSH kinnitus; värsked tegelikud main/HEAD/parent/
koguindex/tööpuu/594 allika/23 migratsiooni ja lubatud origin/main'i kaitsed enne kirjutusi.
Täpsustatakse ainult üheksat juba samasse 19-rajalisse muudatusse kuuluvat dokumenti.
Kõik üheksa testitud faili, nõuded, inventuurid ja töötavad moodulid säilivad bait-baidilt.
Jooksva üleandmise kontroll, kontrollitud eraldi commit-index, üks commit ja kuni üks
mitte-force main-push. Uus ühekordne päevik; vanu päevikuid ei avata. Osalisi muutusi ei taastata.

**Pärast käiku:** loe UUE source-no-release-source-finish tulemus, commit-proof,
remote-observations ja lõplik Git-seis. Ainult kinnitatud commit/push/clean järel jätka
otse sama V2 recorded/väljastatud SOURCE-loa lõplikkuse, ebapiisava WEB-tõendi,
püsiva koristuse/lõppkustutuse ja terve kasutajatee ühendust. Eraldi dokumentide
lõpetamise ringi ei lisata. STOP-il säilita failid/index/päevik; ära korda ega tee
käsitsi reset/restore/commit/push'i.

**Avamise piir:** üleslaadimine ja avaldamine jäävad suletuks; SQL labs-only/API-closed.
Uus kitsas proof puudutab suletud katse endiselt signing-olekus, salvestamata tokeniga
juhtumit. Hiline tokenisalvestus keeldub ka pärast koristust. See EI tühista recorded-
või brauserile väljastatud tokenit; ka aegunud/purgitud load ja ebapiisava tõendiga WEB
jäävad blokeerituks. Täielik failikustutus EI OLE valmis. Record-before-get peab olema
ainus väljastustee; lekketa saladused, teise privilegeeritud kirjutaja puudumine ning
tegelik Storage/versioonikustutus/HTTP/CORS/mahud/mobiil/native-pilv vajavad vastuvõttu.
Konto-identiteedi-sõnumite kooskõla, vormid/marsruudid ja müüja–ostja–anonüümse
lisamine→leidmine→detail/profiil→suhtlus→haldamine→kustutamine jäävad kontrollida.
Need on enne avamist vajalikud, mitte mugavused. Energy/maksed/AI/otsingu lisad ootavad.
Olemasolevate kontode, kuulutuste, piltide ega päevikute kustutamisluba puudub.
8f5c3a8 Ready42s/Production on vastu võetud baasitõend; seda uuesti ei küsita.
Push võib käivitada olemasoleva Verceli automaatika; lõpetaja uut juurutusolekut ei kinnita.

---

## 16.10.2026 — väljastamata SOURCE-loa testitõend ja piiratud lähtepaigaldus

Praegune commit’itud baas on `8f5c3a82a803f9d5f977a9fbce62cbdb656f0164`.
Eelmine 20-rajaline kirjutusekontroll on commit’itud/push’itud ja üle vaadatud;
8f5c3a8 Ready42s/Production-ekraanipilt on vastu võetud. Sama pilti ei küsita uuesti.
Allolevad vanemad järgmised tööd on ajalugu, mitte käivitamisjuhis.

Väljastamata SOURCE-loa Maci 16.10 12:54 testitõend: 33/33 Node/HTTP-testi ja
ES2017/strict (Node24.16.0/TS5.9.3), 67/67 PG17.6 SQL-kontrolli (50 rollback +
15 viies ajastuses + kaks isolatsioonikeeldumist). Kaks ajastust nõudsid lukuootamist,
kolmes sai teine tehing enne esimese commit’i lõpetada; viimane on sama konto teine katse.
29 SQL-käsku exit0, kaks fixture-NOTICE’it, oma abikonteiner eemaldati. HTTP oli kohalik,
Auth/RPC/Storage sünteetilised. Native- või päris Storage’i vastuvõttu ei toimunud.
Muutmata tõendi inventuur: `docs/verification/v2-source-no-release-tests-20261016.json`.

Uus lähtepaigaldaja säilitab kõik üheksa testitud faili ning lisab kümme dokumenti:
19 rada (11 uut, kaheksa dokumendimuudatust), oodatud lähtevalik 594. **Uue paigalduse,
build’i ja staging’u tulemus on VEEL VAATLEMATA; loe UUE käigu result.json-i.**
Enne kirjutusi värsked tegeliku Git/HEAD/koguindexi/tööpuu/583 allika/23 migratsiooni/
lubatud remote’i kaitsed; seejärel üks uus build ja ainult PASS-i järel täpne staging.
33/67 ega vanemaid teste, SQL-i, Storage’it, Dockerit või paigaldust ei korrata.
Paketipaigaldust, commit’i ega push’i see uus käiviti ei tee. STOP säilitab failid ja indexi.

Kitsas leping: suletud katse endiselt signing-olekus, salvestamata tokeniga SOURCE võib
saada muutmatu väljastamata jätmise tõendi ja koristusloa. Sama katse lukul trigger
keelab hilise tokenisalvestuse (`publication_source_release_sealed`), ka pärast koristust.
Mahureservatsioon säilib kuni koristuse lõpetamise kinnituseni. Record-before-get peab
olema ainus loa väljastustee; logilekked ja teised privilegeeritud kirjutajad pole kaetud.
See EI tühista recorded/väljastatud tokenit. Ka aegunud/purgitud recorded-load, puuduv grant
ja piisava tõendita WEB jäävad blokeerituks. Täielik failikustutus EI OLE valmis.

Üleslaadimine/avaldamine on suletud, SQL labs-only/API-closed. Uut vormi/marsruuti,
bucket’it, API-õigust, ajastatud worker’it või üldmootorit ei avata. Leping:
`docs/architecture/v2-private-source-no-release-v1.md`. Päris Storage/HTTP/CORS/mahud/
mobiil/native-pilv, konto-identiteedi-sõnumite kooskõla ja kogu müüja–ostja–anonüümse tee
vajavad enne avamist vastuvõttu. Energy/maksed/AI/otsingu lisad ootavad.
Pärast uue lähtepaigalduse vastuvõttu lõpeta SAMA lähteetapp eraldi kaitstud commit/push’iga,
siis jätka V2 sisulist ühendust, mitte uut docs-only ringi. Olemasolevaid kontosid,
kuulutusi, pilte ega päevikuid ei kustutata; lõpetatud skripte ei korrata.

---

## 16.10.2026 — sama kirjutusekontrolli lähteetapi lõpetamine

**Paigaldus ja uus build on Macis tehtud ning üle vaadatud. Järgneb sama 20-rajalise
muudatuse piiratud lõpetaja. See ette kirjutatud dokument EI kinnita lõpetaja
commit'i, push'i ega uue juurutuse õnnestumist; loe UUE käigu tegelikku result.json-i.**

- Alus ea212d300f915a6f48e427336f4a695a1ea2bfea / main, parent b05c98d.
  Viimane täielik kohalik kaitse 15.10.2026 13:10:23.597051 Tallinn: täpselt 20 staged,
  staging'uväliseid muudatusi pole; 583 valitud allikat ja 23 migratsiooni. Tööpuu pole puhas.
  Kaug-main 13:10:22.151516 oli sama baas. Need on salvestatud, mitte uued live-vaatlused.
- Algne paigaldustõend: write-reconcile-source-install-20261015-131004-ytuhtxnt.zip,
  7 292 455 baiti; SHA256 3516184fff15f2072e41a27a2160fab866ab536d7f648ab28f8bb93cda54517a.
  Kõik kümme testitud faili on muutmata paigaldatud; 20 rada = 12 uut + kaheksa dokumenti.
- Päris build 15.10 13:10:14.925310–13:10:19.415527 Tallinn: exit 0. Varasemad
  Node24.16.0/npm11.13.0/Next16.2.1/TypeScript5.9.3/Sharp0.34.5 vaatlused säilivad.
  Build'i stdout 1560 baiti jäi privaatseks; selle sisu ega hoiatuste puudumist siin ei väideta.
- Muutmata Maci 48 Node/HTTP + 83 SQL tõend: ES2017/strict, PG17.6 64 rollback,
  15 kontrolli viies ajastuses ja neli isolatsioonikeeldumist. Neli lukuootamist;
  viies on sama konto teine fail. 31 SQL-exit0, kaks fixture-NOTICE'it; enda abi eemaldati.
  HTTP/baidid olid kohalikud, RPC/Storage sünteetilised; native puudus. Kaks loogilist
  piirnäidet kuuluvad 48 sisse, mitte päris Storage'i katsed. Neid ega vanu sarju ei korrata.

**Piiratud lõpetaja:** uus COMMIT PUSH kinnitus; värsked tegelikud main/HEAD/parent/
koguindex/tööpuu/583 allika/23 migratsiooni ning lubatud origin/main'i kaitsed enne kirjutusi.
Täpsustatakse ainult üheksat juba samasse 20-rajalisse muudatusse kuuluvat dokumenti.
Kõik kümme testitud faili, nõuded, inventuurid ning töötavad moodulid säilivad bait-baidilt.
Jooksva üleandmise kontroll, kontrollitud eraldi commit-index, üks commit ja kuni üks
mitte-force main-push. Uus ühekordne päevik; vanu päevikuid ei avata. Osalisi muutusi ei taastata.

**Pärast käiku:** loe UUE write-reconcile-source-finish tulemus, commit-proof,
remote-observations ja lõplik Git-seis. Ainult kinnitatud commit/push/clean järel jätka
otse sama V2 väljastatud SOURCE-loa lõplikkuse, püsiva koristuse ja terve kasutajatee
ühendamist. Eraldi dokumentide lõpetamise ringi ei lisata. STOP-il säilita failid/index/
päevik; ära korda ega tee käsitsi reset/restore/commit/push'i.

**Avamise piir:** üleslaadimine ja avaldamine jäävad suletuks; SQL labs-only/API-closed.
Ainult suletud katse allkirjastuseni mittejõudnud SOURCE-reservatsioon või ühe WEB-kirjutuse
täpse põhikataloogiversiooni ja kogu faili baitide tingimuslik tõend võib saada koristusloa.
Väljastatud/allkirjastamisel SOURCE ja piisava tõendita WEB jäävad blokeerituks.
Täielik failikustutus EI OLE valmis. Tegelik Storage'i järjekord/skeem/versioon,
ainukirjutaja, peidetud POST-korduste puudumine ja failiversioonide kustutamise leping
vajavad vastuvõttu; labori sünteetiline tabel ei loo neid garantiisid teenusesse.
Storage/HTTP/CORS/mahud/mobiil/native-pilv, konto-identiteedi-sõnumite kooskõla,
vormid/marsruudid ja müüja–ostja–anonüümse lisamine→leidmine→detail/profiil→suhtlus→
haldamine→kustutamine vajavad endiselt kontrolli. Energy/maksed/AI/otsingu lisad ootavad.
Olemasolevate kontode, kuulutuste, piltide ega päevikute kustutamisluba puudub.
ea212d3 Ready46s/Production on vastu võetud baasitõend; seda uuesti ei küsita.
Push võib käivitada olemasoleva Verceli automaatika, kuid lõpetaja uut juurutusolekut ei kinnita.

---

## 2026-10-15 — piiratud kirjutusekontrolli testitõend ja uus lähtepaigaldus

Praegune commit’itud baas on `ea212d300f915a6f48e427336f4a695a1ea2bfea`.
Selle WEB-kirjutuse 20-rajaline lähteetapp on lõpetatud; Ready46s/Production-ekraanipilt
on vastu võetud. Allolevad vanemad „järgmised tööd” on ajalugu.

Piiratud kirjutusekontrolli Maci tulemus: 48/48 uut Node/HTTP-testi ja ES2017/strict,
83/83 PG17.6 SQL-kontrolli (64 rollback + 15 viies ajastuses + neli isolatsioonikeeldumist).
Neli ajastust nõudsid lukuootamist; viies oli sama konto teine fail. Kaks oodatud
fixture-NOTICE’it, abi eemaldatud. RPC/Storage olid sünteetilised; kaks loogilist
piirnäidet pole teenuses tehtud katsed. Muutmata tõendi inventuur:
`docs/verification/v2-write-reconcile-tests-20261014.json`.

Uus SOURCE-paigaldaja säilitab kõik kümme testitud faili ja lisab kümme dokumenti:
20 rada (12 uut, kaheksa dokumendimuudatust), oodatud lähtevalik 583. **Uue paigalduse,
build’i ja staging’u tulemus on VEEL VAATLEMATA; selle tõend tuleb uuest result.json-ist.**
Paigaldaja teeb värsked Git/index/tööpuu/allika/migratsiooni/remote’i kaitsed, ühe build’i
ning ainult PASS-i järel täpse staging’u. Teste ega SQL-i ei korrata; commit/push’i pole.

Kümne faili leping: `docs/architecture/v2-private-write-reconcile-v1.md`.
Allkirjastuseni mittejõudnud suletud SOURCE-reservatsioon või suletud WEB-objekti täpne
põhikataloogiversioon + kontrollitud kogu faili baidid võivad laborikoostises saada eraldi
koristustõendi. See ei võltsi POST-ACK-i, pildi valmidust ega avaldamist. Väljastatud või
allkirjastamisel SOURCE ja tõendita WEB jäävad blokeerituks; täielik failikustutus pole valmis.
Päris teenuse järjekord/skeem/versioon/ainukirjutaja/peidetud korduste puudumine/versioonikustutus,
Storage/CORS/mahud/mobiil/native, konto/identiteet/sõnumid ja kogu kasutajatee jäävad avamise piiriks.

Üleslaadimine/avaldamine on suletud; SQL labs-only/API-closed. Vajalik uus nelja Storage’i
veeru lugemisõigus on ainult laborikoostises, mitte siinse lähtepaigaldusega productionis.
Pärast uue paigaldustulemuse vastuvõttu lõpeta SAMA lähteetapp kaitstud commit/push-käiguga,
siis jätka sisulist V2 ühendust. Ei lisata eraldi docs-only ringi. Kontod, kuulutused,
pildid ja vanad operatsioonipäevikud säilivad; lõpetatud skripte ei korrata.

---

## 14.10.2026 — WEB-kirjutuse sama lähteetapi lõpetamine

**Paigaldus ja build on Macis tehtud ning üle vaadatud; järgneb sama20-rajalise
muudatuse piiratud lõpetaja. See ette kirjutatud dokument EI kinnita veel lõpetaja
commit'i, push'i ega uut juurutust. Tegelik tulemus tuleb uue käigu result.json-ist.**

- Alus b05c98dca11e008e99114e85679e024403fa49e2 / main, parent9f3961d.
  Viimane täielik kohalik vaatlus 14.10.2026 19:25:47.667030 Tallinn:20staged,
  staging'uväliste muudatusteta,571valitud allikat/23migratsiooni. Tööpuu pole puhas.
  Viimane kaug-main'i vaatlus 19:25:46.179744 oli sama baasil. Need pole uued live-vaatlused.
- Algne paigaldustõend: web-write-completion-source-install-20261014-192528-aje23uvf.zip,
  7164099baiti, SHA-256 13eadffadbeb40065ae36aea1127b38acdaf7b4a493c10acc57f6dc6a58acc70.
  Kõik11testitud faili paigaldati muutmata;20rada=11uut+9muudetud.
- Päris build19:25:38.809509–19:25:43.339623 Tallinn exit0. Node24.16.0/npm11.13.0/
  Next16.2.1/TypeScript5.9.3/Sharp0.34.5 on selle varasema paigalduskäigu tõend.
  Build'i stdout1560b jäi privaatseks; selle sisu ega hoiatuste puudumist siin ei väideta.
- Varasem34Node/HTTP+58SQL tõend säilib.34=31uut+3mudeliühilduvust, mitte vana85sarja
  uusvastuvõtt. Päris kohalikHTTP, sünteetilisedAuth/REST/Storage/sanitizer;native puudus.
  PG17.6:44rollback+12neljasajastuses+2isolatsioon,24SQLexit0 ja2NOTICE ettevalmistuses.
  Neid ega muid vanu sarju või build'i lõpetajas ei korrata.

**Piiratud lõpetaja:** uus COMMIT PUSH kinnitus, värsked tegelikud main/HEAD/parent/
koguindex/tööpuu/571allika/23migratsiooni ja kinnitatudoriginmain kaitsed enne kirjutusi.
Täpsustatakse ainult8samasse20radalisse muudatusse kuuluvat dokumenti; kõik11testitud
faili, nõuded ja tõendiinventuurid jäävad muutmata. Jooksva üleandmise kontroll,
kontrollitud eraldi indexi koopia, üks täpne commit ja kuni üks mitte-force main-push.
Uus eraldi ühekordne päevik; vanu päevikuid ei avata. Osalisi muutusi ei taastata.

**Järgmine tegevus pärast käiku:** loe UUE web-write-completion-source-finish tulemus,
commit-proof, remote-observations ja lõplik Git-seis. Ainult kinnitatud commit/push/clean
järel jätka otse sama V2 SOURCE/teadmataWEB välise kirjutuse lõplikkust, püsivat koristust
ja tervet kasutajateed. Uut eraldi dokumentide lõpetamise ringi ei tehta.
STOP-il säilita failid/index/päevik; ära korda ega tee käsitsi reset/restore/commit/push'i.

**Avamise piir:** üleslaadimine ja avaldamine jäävad suletuks; SQL labs-only/API-closed.
Kinnitatud üheWEBkirjutuse koristuskviitung ei ole täielik failikustutus. Kõik väljastatud
SOURCE ja teadmataWEB jäävad blokeerituks. Ainukirjutaja/no-proxy-retry/tegelikuStorage
vastuseleping, Storage/CORS/mahud/mobiil/native-pilv, konto-identiteedi-sõnumite kooskõla,
vorm/marsruudid ja müüja–ostja–anonüümse lisamine→leidmine→detail/profiil→suhtlus→haldamine→
kustutamine vajavad tegelikku vastuvõttu. Energy/maksed/AI/otsingulisad ootavad.
Olemasolevate kontode, kuulutuste, piltide ega päevikute kustutamisluba puudub.
Varasem b05c98d Ready/Production on baasi tõend; seda uuesti ei küsita.
Push võib käivitada olemasoleva Verceli automaatika, kuid lõpetaja uut juurutusolekut ei kinnita.

---

## 14.10.2026 — ühe WEB-kirjutuse kviitung: testid vastu võetud, piiratud lähtepaigaldus

Praegune commit'itud alus on `b05c98dca11e008e99114e85679e024403fa49e2` (560 valitud allikat, mitte täisrepo).
Eelnev lõppavaldamise lähteetapp on lõpetatud: commit/push/clean ning b05c98d
Ready41s/Production-ekraanitõend on vastu võetud. Neid lõpetamisi ei korrata.
Viimane täielik kohalik vaatlus: 14.10.2026 18:24:58.039505 Tallinn, puhas main,
560 allikat ja 23 migratsiooni; testikäigus GitHubi ei küsitud. See on salvestatud,
mitte käesoleva ettevalmistuse värske vaatlus.

Uus 34/58 testitõend on üle vaadatud: 34 Node/HTTP ja range ES2017 tüübikontroll
Node24.16.0/TS5.9.3 peal; PostgreSQL17.6 44 rollback +12 neljas ajastuses +2
isolatsioonikeeldumist. Native-pilditöötlejat ei kutsutud; Auth/REST/Storage/sanitizer
olid kohaliku HTTP-testmudeli vastused. 34 sisaldab kolme vana WEB-testimudeli
ühilduvuskontrolli, mitte vana 85-testilise sarja kordamist.
Tõend: web-write-completion-tests-20261014-182452-x20z__kg.zip,
SHA-256 256f35709fb725433f5d6a8ebcab02c121bba6502f0ec971eac6bdfd2f865257.
Vt `docs/verification/v2-web-write-completion-tests-20261014.json` ja `docs/architecture/v2-private-web-write-completion-v1.md`.

Sama 11-failine kandidaat säilib bait-baidilt. Muutuvad olemasolev
verifyPrivateWebImage.ts ja listing-publication-web.test.cjs; lisandub üheksa
uut faili. Ainult täielik 200/Id/Key vastus serveri ühelt lubatud WEB POST-ilt
saab anda seotud püsiva kirjutuskviitungi. See ei asenda pildi valmidust ega
kuulutuse lõppkontrolli. Tühistatud kviitungiga WEB saab testides koristusse;
SOURCE ja teadmata WEB jäävad blocked_write_settlement. Täielik failikustutus
EI OLE valmis; 404/timeout/aegumine/ready ei vabasta neid blokeeringuid.

Uus source-only paigaldaja seob need 11 testitud faili 9 dokumendirajaga:
20 rada (11 uut /9 olemasolevat muudetud), 571 valitud tulemusallikat.
Kaks uut dokumendirada on käesoleva ühenduse leping ja tõendiinventuur.
Enne kirjutusi värsked kogu Git/index/tööpuu/560allika/23migratsiooni ja lubatud
kaug-main'i kaitsed. Üks uus päris build, ainult selle edu järel täpne staging.
Paigaldus ja build on selles ette kirjutatud dokumendis VEEL VAATLEMATA;
tegelik tulemus tuleb uuest web-write-completion-source-install result.json-ist.
Testitud koodi ei muudeta, 34/58 ega vanu41/143/81/85/140/... sarju ei korrata.
SQL-i, Storage'i, Dockerit, paketipaigaldust, commit'i ega push'i selles käigus pole.

Üleslaadimine ja avaldamine jäävad suletuks; SQL labs-only/API-closed.
Uusi marsruute, vorme, bucket'eid, õiguste avamist ega koristaja ajastust ei lisata.
Tegelik Storage'i versioon/vastuseleping, ainukirjutaja piir ning vaheserveri
automaatsete POST-korduste puudumine pole tõendatud. Kõik väljastatud SOURCE
ja teadmata WEB failid, päris Storage/CORS/mahud/mobiil/native-pilv,
konto/identiteedi/sõnumite kooskõla ning müüja–ostja–anonüümse täisteekond ootavad.
Energy/maksed/AI/otsingu lisad ootavad; üldmootorit ega V1 täiskihti ei ehitata.
Olemasolevate kontode, kuulutuste, piltide ja päevikute kustutamisluba pole.

Järgmine tegevus pärast esimest paigalduskäiku: vaata uus tulemus-ZIP üle;
ainult eduka build'i ja täpse staging'u järel lõpeta SAMA lähteetapp kontrollitult.
Ära korda seda paigaldajat või vanu käiviteid, ära lisa kõrvalist rakendusmuudatust.
STOP säilitab kõik osalised failid, indexi, privaatse build-logi ja uue päeviku.
Ei reset/restore'i, käsitsi commit/push'i ega automaatset kordust.
Pärast sama lähteetapi lõpetamist jätkub sisuline V2 ühendamine, mitte eraldi docs-onlyring.

---

## 14.10.2026 — lõppavaldamise lähteetapp pärast ES2017 parandust; kontrollitud lõpetamine

Sama lähteetapi BigInt-parandus on Macis tehtud ja selle tulemus üle vaadatud.
14.10 kell 14:46 läbisid 41 uut regressioonitesti, final-moodulite ES2017 tüübikontroll
ja uus projektibuild (exit 0). ID ülempiir kasutab täpset BigInt("9223372036854775807")
stringi; target ES2017, strict/lib, sõltuvused ja 23 migratsiooni säilisid.
Algne 12:00 build'i STOP ja 12:38 diagnostika on muutmata ajalugu, mitte uus käivitus.
Parandustõend: private-final-source-bigint-repair-20261014-144601-wrmuy_4a.zip,
SHA-256 31ad04b22fbd179b0ac842cbaab8fa4c5c971d624eb2e3b7c755b4c302dcc5ef.

Viimane täielik salvestatud Git-vaatlus oli 14.10.2026 14:46:16.381892 Tallinn:
main/9f3961d, täpselt 36 rada staging'us (26 uut, 10 varasema dokumendi muudatus),
staging'uväliste muudatusteta, 560 valitud allikat. Tööpuu EI OLNUD puhas ning
commit/push EI OLNUD tehtud. Kaug-main'i viimane sama baasi vaatlus oli 14:46:15.027351.
See on varasema käigu tõend, mitte uue lõpetaja värske Git- või võrguvaatlus.

Järgnev kontrollitud source-finisher nõuab enne kirjutusi tegelikku main/HEAD-i,
kogu indexit/tööpuud, 560 allikat, 23 migratsiooni ja kinnitatud kaugsihti.
Täpsustatakse ainult ühtteist juba sama etapi dokumenti. Kõik 22 lõppavaldamise faili
(sealhulgas parandatud TS), uus ES2017 regressioonitest, nõuded ja tõendiinventuurid
säilivad bait-baidilt. Commit'i ulatus jääb samaks 36 rajaks; üks commit ja üks
mitte-force main-push. Uut rakendusfunktsiooni pooleliolevale staging'ule ei lisata.

Tegelikku commit/push/clean/remote tulemust loe uuest private-final-publication-source-finish
result.json-ist, commit-proof.json-ist ja remote-observations.json-ist. See ette
kirjutatud tekst EI kinnita tulevast lõpetamist edukaks. 41 testi/tüübikontrolli/build'i
ning 143/81/85/140/117/108/195/109/119 sarju, vanu paigaldajaid/parandajaid/diagnostikat,
SQL-i või Storage'i käike ei korrata. Kontrollitakse ainult muudetud jooksva üleandmise
kooskõla. Node24.16.0/npm11.13.0/Next16.2.1/TS5.9.3/Sharp0.34.5 on varasema paranduse
vaatlused; lõpetaja neid uuesti ei käivita. Privaatset build-stdout'i ülevaataja ei lugenud.

143 SQL-kontrolli tõend säilib muutmata SQL-i kohta. Vana 81 Node/HTTP-testi PASS
kuulub algsetele failibaitidele, mitte parandatud faili uuele täissarjale. Parandatud
rea tõend on 41 sihitud testi, ES2017 tüübikontroll ja uus build. Varasemad V1/V2 STOP-id
ning testitud README ettevalmistusaegsed NOT_RUN väljad säilivad ajalooliselt.

Pärast selle SAMA lähteetapi lõpetamist ja tulemusülevaatust jätka päris V2 ühendamisega:
hiliste väliste kirjutuste lõplikkus, lubatud privilegeeritud kirjutajad, püsiv piiratud
koristus/lõppkustutus, konto-identiteedi-sõnumite kooskõla, vorm/marsruudid ning kogu
lisamine → leidmine → detail/profiil → suhtlus → haldamine → kustutamine.
Uut eraldi dokumendilõpetamise ringi ei tehta. Tavaliselt väljastatud SOURCE-loaga ja
ettevalmistatud WEB-kirjutusega failid jäävad blocked_write_settlement; nende täielik
failikustutus EI OLE valmis. 404/timeout/aegumine/ready ei tõenda välise kirjutuse lõppu.

Upload/avaldamine jääb suletuks. SQL labs-only/API-closed; uut marsruuti, vormi, bucket'it,
õiguste avamist ega koristaja ajastust see lõpetaja ei lisa. Vana9f3961d Ready/Production
pilt on baasi tõend, mitte tulevase commit'i juurutuse või päris Storage/native vastuvõtt.
Energy/maksed/AI/otsingulisad ootavad; üldmootorit või V1 täiskihti ei ehitata.
Olemasolevaid kontosid/kuulutusi/pilte/päevikuid ei kustutata. STOP säilitab osalised
failid/indexi/uue päeviku; ei käsitsi taastamist, korduskäivitust, commit'i ega push'i.

---

## Praegune lisa — 14.10.2026 testitud lõppavaldamise lähtepakett

Kehtiv lähtebaas on `9f3961defbc797518995947bb21196d3208b94b9`. WEB-pildi lähteetapp
on lõpetatud: 13.10 kell 22:36 commit/push/puhas main on üle vaadatud ning 22:38 kasutaja
Ready53s/Production-ekraanipilt kattub sama commit'iga. Seda lõpetajat ega tõendit ei korrata.
Viimane täielik kohalik Git-kontroll on 14.10 kell 09:26:56.730031 Tallinn: puhas main,
534 valitud allikat ja 23 migratsiooni. See on salvestatud, mitte selle dokumendi uus vaatlus.

Lõppavaldamise 22-failine kandidaat läbis V3-s tegeliku PG17.6 testietapi: 103 rollback +
30 kontrolli kümnes kaheühenduslikus ajastuses + 10 oodatud isolatsioonikeeldumist = 143 PASS.
63 SQL-käsku exit0; stderr'is kokku16 üle vaadatud NOTICE-rida, mitte vead. Testi enda
service_role skeemipiir parandati õigusi laiendamata. Kaks varasemat tervik-STOP-i säilivad.
81 Node/HTTP testi ja TypeScripti PASS on V1 muutmata Maci tõend; V3 neid ei korranud.
Node24.16.0/TS5.9.3 on varasemad väärtused; HTTP oli kohalik sünteetilise Auth/REST/Storage
mudeliga. SQL-abi eemaldati. See ei ole productioni ACL-i, Storage'i ega pilve vastuvõtt.

Piiratud lähtepaigaldus säilitab kõik 22 testitud faili ja lisab/uuendab 12 dokumendirada:
kokku34 rada (24 uut,10 varasemat),558 valitud allikat. Tegelik paigaldus, üks uus build ja
staging loetakse ainult uue `private-final-publication-source-install-…/result.json` tõendist;
neid EI väideta siin ette tehtuks. Enne kirjutusi nõutakse värsket Git/index/tööpuu,
534 allika,23 migratsiooni ja kinnitatud kaug-main'i kontrolli. 143/81 ega vanu sarju ei korrata.
Olemasolevad hinna/identiteedi/reegli/images/attempt/upload/WEB moodulid ja kõik migratsioonid säilivad.

Loe `docs/architecture/v2-private-publication-final-v1.md` ning
`docs/verification/v2-private-final-publication-tests-20261014.json`. Testitud README varasem
NOT_RUN jääb ajalooliste baitidena alles. Seitse uut teostus-SQL-i jäävad laborifailideks:
need ei ole selles etapis rakendatud migratsioonid. API-rollid ja upload/avaldamine jäävad suletuks.
Puudub uus vorm, marsruut, Storage'i konfiguratsioon, töötleja ajastus või andmekustutus.

Sisu lõppkustutus ja failide koristuse lõpp on eri olekud. Väljastatud SOURCE-loaga ning
ettevalmistatud WEB-kirjutusega failid jäävad blocked_write_settlement: kandidaat EI võimalda
veel nende täielikku failikustutust. Timeout/404/expiry/ready ei tõenda välise kirjutuse lõppu.
Konto/identiteedi RESTRICT-keeldumise test pole valmis konto kustutusvoog. Hiliste kirjutuste
lõplikkus, lubatud privilegeeritud kirjutajad, päris Storage/CORS/mahud/mobiil/native-pilv,
sõnumite kooskõla ja terve müüja–ostja–anonüümse teekond on enne avamist vajalikud jätkutööd.
Pärast sama lähtecheckpoint'i lõpetamist jätkub tegelik V2 ühendus, mitte uus docs-only ring.
Energy/maksed/AI/otsingulisad ootavad; üldmootorit ega V1 täiskihti ei lisata.
Olemasolevaid kontosid, kuulutusi, pilte ega operatsioonipäevikuid ei kustutata.

---

## 13.10.2026 — WEB-pildi lähtepaigaldus üle vaadatud; sama etapi kontrollitud lõpetamine

Kõik 14 testitud veebipildi ühenduse faili on projektis muutmata kujul. Uus Maci build
läbis 13.10 kell 21:57:49–21:57:54 Tallinn, väljumiskood 0; Node24.16.0/npm11.13.0/
Next16.2.1/TypeScript5.9.3 ja Sharp0.34.5 metadata kontrolliti. Privaatset build-stdout'i
pole välises ülevaatuses loetud; native-koodi selle paigalduse jaoks uuesti ei käivitatud.
Algne paigaldustõend: private-web-image-source-install-20261013-215737-y14_o86h.zip,
SHA-256 a55fffd386bb3636a530dd781b1d8ae877cb97987ff1719a5c8b1867ab362a99.

85 ühendustesti (neli päris worker'i ühenduskatset nende SEES) ning 140 SQL-kontrolli
on varasem vastuvõetud 21:10 Maci tõend, mitte selle lõpetaja uus testikäik. Kohalik
HTTP kasutas sünteetilist Auth/REST/Storage mudelit; eemaldatud PG17.6 abi ei ole
production. Valmis labori README ettevalmistusaegne sõnastus säilib ajalooliste baitidena.

Viimane paigalduse täielik kohalik vaatlus 13.10 kell 21:57:58.255424 Tallinn:
main/33b485b, täpselt 25 staged rada, staging'uväliste muudatusteta. Tööpuu EI OLNUD
puhas, commit/push EI OLNUD tehtud. Järgmine eraldi kontrollitud lähtefinisher peab
värskelt kontrollima tegelikku HEAD/tervet indexit/tööpuud/534 allikat/23 migratsiooni
ja kinnitatud kaugsihti enne kirjutusi. Ainult kümme juba samasse ulatusse kuuluvat
dokumenti täpsustatakse; 14 testitud faili, nõuded ja kõik tõendiinventuurid säilivad.
Kogu commit jääb samaks 25 rajaks; üks commit ja üks mitte-force main-push.

Tegelikku commit/push/clean/remote tulemust loe uuest private-web-image-source-finish
result.json-ist, commit-proof.json-ist ning remote-observations.json-ist. See ette
kirjutatud tekst EI kinnita tulevast käiku edukaks. Build'i ega 85/140/117/108/195/109/
119 testisarju, paigaldajat, SQL-i, Dockerit või Supabase CLI-d ei korrata. Kontrollitakse
ainult muudetud jooksva üleandmise kooskõla. 33b485b varasem Ready/Production pilt on
vastu võetud; see ei ole uue commit'i juurutuse ega native/Storage vastuvõtu tõend.

Pärast sama lähteetapi tulemusülevaatust jätka otse lõppavaldamise, püsiva piiratud
koristuse, lõppkustutuse ning konto/identiteedi/sõnumite kooskõla ühendusega. Uut eraldi
dokumendilõpetamise ringi ei tehta. Valmiduskviitung ei ole avaldatud kuulutus; üks POST
ja räsi-tagasilugemine ei tõenda kõigi privilegeeritud WEB-kirjutajate piirangut.
WEB intent/ready jääb blocked_write_settlement; 404/timeout/expiry/ready ei tõenda
kirjutuse lõppu, faili puudumist ega lõpetatud koristust ning ei vabasta mahukvooti.
Päris Storage/maht/CORS/hiline kirjutus, native-pilv ja terve müüja–ostja–anonüümse
lisamine → leidmine → detail/profiil → suhtlus → haldamine → kustutamine ootavad vastuvõttu.
Upload/avaldamine on suletud, SQL labs-only/API-closed. Energy/maksed/AI/otsingu lisad
ootavad; üldmootorit ega täielikku V1 kihti ei ehitata. STOP-il säilita failid/index/
raport/päevikud; ära korda, taasta ega tee käsitsi SQL-i/commit'i/push'i. Olemasolevate
kontode, kuulutuste, piltide või operatsioonipäevikute kustutamisluba puudub.

---

## Praegune lisa — 13.10.2026 kontrollitud WEB-pildi lähtepakett

Kehtiv lähtebaas on `33b485b717591e01d0a67751c8aff42662f3e44a`. Privaatse uploadi
lähteetapp on lõpetatud: 17:56 commit/push/puhas main on üle vaadatud ning 18:20 kasutaja
Ready/Production-ekraanipilt kattub sama commit'iga. Seda tõendit ega lõpetajat ei korrata.
Viimane täielik kohalik Git-kontroll: 21:10:25.610189 Tallinn, puhas main, 518 allikat ja
23 migratsiooni. Need on salvestatud tõendid, mitte käesoleva dokumendi värske vaatlus.

Uus WEB-ühenduse kandidaat säilitab kõik 14 testitud faili täpselt. Tegelik Maci käik läbis
85 ühendus/HTTP testi (neli päris native-worker'i katset nende SEES), range TypeScripti
kontrolli ning PG17.6 eemaldatud abis 108 rollback + 24 kontrolli / 8 ajastust + 8 isolatsiooni-
keeldumist = 140 SQL-PASS. Node24.16.0 / TS5.9.3 / Sharp0.34.5 / libvips8.17.3. HTTP oli
päris kohalik, Auth/REST/Storage mudel sünteetiline, mitte päris Supabase ega Verceli native.

Lähtepaigaldus sisaldab 14 testitud faili ja 11 dokumendirada (üheksa olemasolevat, kaks uut),
kokku 25 rada / 534 valitud allikat. Tegelik kirjutus, üks uus build ja staging selguvad
ainult uue `private-web-image-source-install-…/result.json` tõendist; neid EI väideta siin
ette tehtuks. Enne kirjutusi peab värskelt vastama kogu Git/index/tööpuu, 518 lähtefaili,
23 migratsiooni ja kinnitatud origin/main. 85/140 ega vanu117/108/195/109/119 sarju ei korrata.
Kogu varasem pilditöötleja, katse/uploadi lähtekood, nõuded ja sõltuvused säilivad.

Loe `docs/architecture/v2-private-publication-web-v1.md` ning
`docs/verification/v2-private-web-image-tests-20261013.json`. Testitud README ajaloolised
NOT_RUN-kohad säilivad algsete baitidena, mitte praeguse käivitamisjuhisena. SQL jääb laborisse
ja API-rollidele suletuks; vormi/marsruuti, bucket'it, õigusi või avaldamist ei aktiveerita.
Veebipildi valmiduskviitung ei ole avaldatud kuulutus ega kõigi teenusevõtme valdajate piir.
Kirjutuskavatsusega WEB-i koristus jääb blocked_write_settlement ka pärast ready't; aegumine,
404 ega ajapiir ei kustuta faili ega vabasta kvooti. Lõppavaldamine, päris Storage/native-pilv,
piiratud püsiv koristus/lõppkustutus ja konto/identiteedi/sõnumite kooskõla on sama töö jätk.
Terve müüja–ostja–anonüümse teekond vajab vastuvõttu. Energy/maksed/AI/otsingu lisad ootavad.
Olemasolevaid kontosid, kuulutusi, pilte ja päevikuid ei kustutata; üldmootorit ega V1 täiskihti ei lisata.

---

## 13.10.2026 — privaatse üleslaadimise paigaldus üle vaadatud; sama lähteetapi lõpetamine

14 testitud üleslaadimisfaili on paigaldatud muutmata kujul. 15:22 Maci build läbis
väljumiskoodiga 0 (Node24.16.0/npm11.13.0/Next16.2.1/TypeScript5.9.3); privaatset
build-stdout'i pole välises ülevaatuses loetud. 117 SQL- ja 108 transporditesti on
varasem vastuvõetud tõend, mitte selle lõpetaja uus käivitus. V1 STOP säilib ajaloona.
Algne paigaldustõend: private-upload-source-install-20261013-152156-9jwoxw_a.zip,
SHA-256 ba5b2428d894a113fbc67d46fc7d40e4aaeb055ebb989f82490e472a28b06024.

Üle vaadatud paigalduse lõppvaatlus 13.10 kell 15:22:17.544753 Tallinn: main/b3264d1,
24 staged rada, kõrvalmuudatusteta; see tööpuu ei olnud puhas ega uus commit valmis.
Ainult sama lähteetapi eraldi kontrollitud lõpetaja võib pärast värsket HEAD/index/
tööpuu/518 allika/23 migratsiooni/approved remote-kontrolli muuta üheksat ulatuses
olevat dokumenti ja teha ühe 24-rajalise commit'i ning ühe mitte-force main-push'i.
Kõik 14 testitud faili, nõuded ja testiinventuurid säilivad. Build'i ega 117/108/195/
109/119 teste, paigaldajat, Dockerit, Supabase CLI-d või SQL-i ei korrata.

Tegelik commit/push/clean/remote loe uuest private-upload-source-finish tulemuse
result.json-ist ja commit-proof.json-ist. See ette kirjutatud dokument EI kinnita
neid toiminguid eduks. Pärast sama tulemuse ülevaatust jätka otse muutmatu kontrollitud
WEB-pildi, lõppkontrolli/avaldamise, püsiva koristuse ja lõppkustutuse ühendusega;
uut dokumentide lõpetamise ringi ei tehta. Loakviitung/edukas PUT ei ole kontrollitud
pilt; tokeni aegumine/puhastus ei tõenda faili puudumist ega vabasta kvooti. Päris
Storage HTTP/maht/CORS/hiline kirjutus, native-pilve käivitus ning eraldi müüja/ostja/
anonüümse terve kasutajatee vastuvõtt jäävad avamise eeltingimusteks. Konto/identiteedi
ja sõnumite kooskõla peab säilima. Upload/avaldamine on suletud, SQL labs-only/API-closed.
STOP-il säilita failid/index/päevikud; ära korda, taasta, rakenda SQL-i ega tee käsitsi
commit/push-i. Olemasolevate kontode/kuulutuste/piltide/päevikute kustutamisluba puudub.

---

## Praegune lisa — 13.10.2026 privaatse üleslaadimise testitud lähtepakett

Kehtiv baas on `b3264d136871bb5126b418cc78662cfd29f9f3d5`, mitte varasem cb6b68b staging.
11:34 lõpetaja commit/push/puhas tööpuu on üle vaadatud; b3264d1 Ready/Production on
kasutaja eraldi 11:35 ekraanitõend. Viimane täielik kohalik allikakontroll on 14:22:11.797339
Tallinnas: puhas main, 502 valitud allikat ja 23 migratsiooni. See ei ole värske Maci vaatlus.

Uus 14-failine upload-leping säilib täpselt üle vaadatud testibaitidena. Tegelik v2 PG17.6
abi läbis 89 rollback + 24 kontrolli / 8 ajastust + 4 isolatsioonikeeldumist = 117 PASS.
108 Node/HTTP testi ja TypeScripti PASS on varasem v1 tõend (kohalik päris HTTP sünteetilise
Auth/REST/Storage mudeliga), mida v2 ei korranud. V1 algne STOP ja README ettevalmistushetke
NOT_RUN-kohad säilivad ajaloona. V2 enda abikonteiner eemaldati; pilve ei kasutatud.

Uus source-only paigaldaja lisab 14 testitud faili ja kümme dokumendirada (kaheksa olemasolevat,
kaks uut), kokku 24 rada / 518 valitud allikat. Tegelik paigaldus, üks uus build ja staging
selguvad ainult `private-upload-source-install-…/result.json`-ist; neid ei väideta siin ette
tehtuks. Enne Maci kirjutusi nõutakse värskeid Git/index/tööpuu/502 allika/23 migratsiooni ja
lubatud origin/main kaitseid. 117/108/195/109/119 teste ei korrata. Commit/push puudub.

Loe `docs/architecture/v2-private-publication-upload-v1.md` ja
`docs/verification/v2-private-upload-tests-20261013.json`. SQL jääb labs-kausta/API-suletuks;
ühtegi vormi, marsruuti, bucket'it, üleslaadimisõigust või avaldamist selle sammuga ei avata.
Loakviitung ei ole kontrollitud pilt: tokeni aegumine/kustutamine ei tõenda faili puudumist,
ei vabasta mahukvooti ega lõpeta koristust. Sama töö jätk on muutmatu kontrollitud veebipilt,
kinnitatud lõppavaldamine, püsiv koristaja ja lõppkustutus; päris Storage, pilve-native ning
müüja–ostja–anonüümse teekond vajavad vastuvõttu. Konto/identiteedi/sõnumite kooskõla ja vajalik
kitsas V1 kirjutuskaitse jäävad avamise piiriks. Energy/maksed/AI/otsingu lisad ootavad.
Olemasolevaid kontosid, kuulutusi, pilte ega päevikuid ei kustutata. Lõpetatud skripte ei korrata.

---

<!-- SELQIRO_PRIVATE_ATTEMPT_INSTALL_REVIEWED_FINISH_20261013 -->
## 2026-10-13 — actual private-attempt installation reviewed; same source checkpoint completion

The source installer has already run. Its unchanged result is
`publication-attempt-source-install-20261013-100540-z_s6nsyk.zip`, SHA-256
`6cdb59d5531992ad92e33d530183c6d16fb40ddce2d457e12c945019caf38b0e`.
Independent offline review accepted all 502 selected sources and the exact 28-path overlay.
All eighteen tested files are installed/staged byte-identically. All 23 migrations,
existing application modules, dependencies and the dormant image verifier are unchanged.
A new actual Mac build exited zero on 13 October 10:05:56 Tallinn; its private stdout
was not independently read. Node24.16.0/npm11.13.0/Next16.2.1/TypeScript5.9.3 were recorded.
The 195 SQL and 109 command tests are prior proof; neither they nor 119 native tests were replayed.
Last full local observation was 10:05:59.825383 Tallinn: main/cb6b68b, exactly 28 staged
paths and no unstaged extras, NOT clean. Last remote observation at 10:05:58.644430 matched
cb6b68b. Those are saved observations, not a present live view or proof of a new commit.

The separate source finisher keeps all eighteen tested files and the 28-path commit scope.
It amends eight documentation paths only; the approved requirements and test inventory stay
exact. Fresh actual Git/index/worktree/source/migration/approved-remote guards precede writes.
Its result.json, commit-proof.json and remote-observations.json determine the actual new
commit/push/clean outcome; this prewritten text is NOT proof that the finisher succeeded.
Read that result once. On STOP preserve partial state and journal; never retry/reset/restore.
After an accepted clean source finish, proceed directly with the SAME V2 private Storage,
immutable verified image, final publication, durable cleanup, terminal deletion and full
seller/buyer/anonymous journey. Do not start another documentation-only finish cycle.
SQL stays labs-only; upload/publication remains disabled. Push may trigger deployment,
but does not verify Ready/Production, cloud-native invocation or Storage HTTP behavior.
No authorization to delete existing accounts, listings, images or journals is granted.
Historical installation/test/next-action wording below is superseded, not a rerun instruction.

---
<!-- SELQIRO_PRIVATE_ATTEMPT_RETAINED_SOURCE_20261013 -->
## 2026-10-13 — retain reviewed private-attempt source; upload stays disabled

Current base is cb6b68bf2afedd138f18d0f1eccb0562d05e36cb: the image-verifier source
finisher completed commit/push/clean, and the matching Ready/Production screenshot was reviewed.
The later 12 October 23:38 v3 helper run passed 195 intended SQL assertions (157+36+2),
with 109 Node/TypeScript passes reused from v2. Own helper removal was verified.
Last full local source observation: 2026-10-12 20:38:26.647430 UTC, clean main/cb6b68b,
481 selected sources and 23 migrations; no fresh GitHub read during that test run.

This source package retains the same eighteen tested files, adds the approved requirements,
contract and proof inventory, and updates current docs. Its 28 paths/502 selected sources are
not proof of installation, build, staging or commit: read the new source-installer result.
Fresh actual Git/index/worktree/source/approved-remote checks precede writes; a new existing
build and the changed handoff check precede staging. No old test/SQL replay or production apply.
See `docs/architecture/v2-private-publication-attempt-v1.md` and
`docs/verification/v2-private-attempt-tests-20261012.json` for evidence and limitations.

The candidate remains a dormant lab and pure command module, not a live RPC or migration.
Private Storage, immutable verified images, final publication, durable cleanup, terminal
listing/account/identity deletion consistency and the whole seller/buyer/anonymous journey
remain activation gates. Cleanup references are not completed file deletion. Existing price,
identity, policy, horse, search and owner modules are preserved. No Energy/payments/AI/search
extras, general workflow engine or full V1 layer. Do not replay completed runners or delete
existing accounts/listings/images/journals. Historical NEXT wording below is superseded.

---
<!-- SELQIRO_V2_IMAGE_VERIFIER_SOURCE_REVIEWED_20261012 -->
## 2026-10-12 — Mac image verifier verified; source-only completion checkpoint

This entry supersedes the earlier pending-Mac image-verifier preparation wording.
The ordinary fields at base c8da6f1d3e850ad35da9bf30ea76c8212b964696 were already
committed/pushed, Ready/Production and user-accepted. The subsequent Storage reader
is complete. Historical NEXT entries below are not current execution instructions.

Reviewed actual Mac evidence: image-verification-source-20261012-191732-ga_qx0vo.zip,
SHA-256 811e98e82e2528b0a99e3da6b9f93aa9b8960ba0d3ae17a3ed0df217e17fcd18.
All 490 entries / 489 manifest hashes, 481 source triples and the exact 24-path
staged overlay were reconciled. Mac Node 24.16.0 / Sharp 0.34.5 / libvips 8.17.3 /
TypeScript 5.9.3 ran 119 passing TAP cases, with no failures, skips, cancellations
or TODOs. Native/synthetic fixture distinctions remain in the image contract.
The exact known installer records a successful real npm run build exit. Its private
raw build log was intentionally not exported; warnings were not independently read.

Recorded final state at 2026-10-12 16:17:55 UTC / 19:17:55 Europe/Tallinn was main
at c8da6f1, exactly 24 staged paths, no unstaged changes: NOT a clean worktree.
Commit/push were NOT_RUN then. That recorded observation is not fresh Git evidence.
The separate source-only finisher amends seven documents, preserves every tested
code/test/fixture byte, checks fresh Git/index/source/remote, then commits/pushes
only the same 24 paths after COMMIT PUSH consent. Read its actual result for the
new commit, push and clean/remote status; this prewritten entry does not prove them.
It does not rerun image/application/SQL tests, native dependencies or the build.
Only the current handoff renderer is checked for the amended documentation.

The image verifier remains dormant: no route/client/Storage integration or upload,
publication, cleanup or deletion is enabled. All 23 migrations, dependencies and
existing app/price/identity/policy/horse/search/owner modules are unchanged.
Push may trigger the existing deployment automation; neither its completion nor
worker/native packaging is established here. Direct Sharp dependency, deployed
native assets, real Storage HTTP/limits and whole-journey acceptance remain open.

After a verified clean source completion, continue the SAME V2 private publication
attempt, immutable server-owned objects, final publish, durable cleanup and terminal
delete using the existing price/identity/policy modules. Recheck permissions and
accepted rules at final publish; prevent duplicates and resurrection on replay.
These are activation blockers, not later convenience features. See the image and
ordinary-creation contracts and the separately approved 12 October requirements.
No broad collector, general workflow engine, complete V1 rewrite, Energy, payments,
AI or search extras. Do not rerun completed installers/readers/finishers/SQL/applies.
Existing accounts, listings, images and operation journals are not deletion fixtures.

---
<!-- SELQIRO_V2_ORDINARY_FIELDS_SOURCE_ACCEPTANCE_20261011 -->
## 2026-10-11 — V2 ordinary-listing fields accepted for source completion

The 11 October 21:00–21:01 (+03) copy-correction run passed 367 Node checks
and the real Mac build. Evidence: `v2-listing-create-copy-20261011-210030-5kgvwfit.zip`,
SHA-256 `46129e936a1d0a5eae310ca308770638dc60aa58e5648f85f76b63daa7e9701b`.
All 1,935 archive entries / 1,934 manifest hashes and 463 selected source triples
were reviewed; the combined 23-path staged patch reconstructs those sources and
reverses to the 451-source HEAD baseline. HEAD stayed at `62afc1f`; source was
staged, not committed. The 21:13 repeat was blocked before new writes/tests/build.
A temporary assistant-side file-processing failure did not change the project;
the original successful archive is now readable and reviewed. Do not rerun either installer.

User browser evidence: initial field tests found no errors; ordinary/horse/ordinary
preserved ordinary input. Desktop/narrow screenshots show manual text guidance,
neutral primary-image copy and all eight Estonian truck-field labels. Image-order
interaction and category Cancel are not separately demonstrated by screenshots.
Node checks use actual modules with synthetic hooks/JSX/API, not React DOM/HTTP.

This entry accompanies `Add V2 ordinary listing fields with clear manual input`.
The finisher changes only seven documents, preserves sixteen implementation/test
files, checks three offline generators, builds, then asks COMMIT PUSH for exactly
23 paths. Read its actual result for the new commit/push/clean/remote status.
Prepared documentation is not proof of execution; deployment is checked separately.

Publication and image upload remain disconnected. The 154-currency input contract,
23 migrations, price laboratories, horse owner saves/editor, and existing renewal
remain unchanged. No AI call, Energy/payment, FX, remembered currency or price-order
feature is introduced. All current accounts/listings are user-declared test data;
that is not deletion consent or permission to weaken authorization.

After reviewed source completion, verify the exact deployment and a read-only
/v2/sell smoke check. Next implement the SAME V2 upload/publication flow from the
already exported source: private pending images, verified identity and versioned
rules acceptance, confirmed publication and duplicate/uncertain-result handling.
The tested creator currently makes an active row before images: do not wire it
blindly. Retire risky V1 writes narrowly rather than rebuilding V1 compatibility.
Review shared storage/delete and account/admin interactions before activation.
No new broad collector, price lab, AI/search feature or Energy work is required
merely to finish this input checkpoint. Preserve all old evidence and journals.

---
<!-- SELQIRO_V2_ORDINARY_COPY_CORRECTION_20261011 -->
## 2026-10-11 — V2 ordinary creation: truthful copy and Estonian truck labels

The preceding fields installer ran on the user's Mac at 14:19–14:20 (+03):
332 Node checks and the real build passed. Evidence:
`v2-ordinary-listing-fields-20261011-141958-k5rlnhdj.zip`, SHA-256
`3159faa42f547f6d32231e786559a79f5cf71f4408ea66c0cb941c8a77a34198`.
The reviewed final state was HEAD `62afc1fadd995876621ea4e6941c0c0cd7b4e4f8`,
20 staged paths, no extra unstaged/untracked files. That was NOT a new commit/push.
The user reported no browser errors and confirmed ordinary → horse → ordinary
input preservation. Sixteen desktop/narrow screenshots show price validation,
local image previews and the deliberately disabled publish action. Category OK
clears category-specific details by contract; Cancel was not separately reported.

This is a copy-only correction within that same unfinished creation checkpoint.
It changes ordinary text guidance, three JSX text blocks in the shared image
preview, and adds exactly eight FIELD_LABELS.et entries to lib/categoryFields.ts.
The shared image label is now “Põhipilt”; neither an empty preview nor its main
image claims AI is running. Horse-specific guidance/AI placeholder, existing
horse draft/policy controls and all shared event/effect logic remain unchanged.
This scope does not claim all future AI wording throughout the portal was removed.

Truck detail labels: axle_configuration → Telgede konfiguratsioon;
gross_weight → Täismass; empty_weight → Tühimass; payload → Kandevõime;
load_space_length/width/height → Koormaruumi pikkus/laius/kõrgus;
tachograph → Sõidumeerik. Only display names change. Category keys, schema,
English fallback, field order, raw input, units and existing translations remain.
Other consumers of this existing shared dictionary receive these same labels.

New tests exercise the ACTUAL shared text/image components and actual detail
renderer, not placeholder versions of those components. Hooks/JSX/object URLs
remain simulated: this is not React DOM/Next/browser or an upload test. Existing
332 tests remain unchanged. The correction requires these regressions, three
offline generator checks and a fresh Mac build before exact staging.
Read the NEW correction result for actual execution; this entry is a candidate
contract, not proof that its tests, build or browser review have already passed.

Correction scope: 11 file writes (three runtime, one new regression suite, seven
documents); final combined checkpoint: 23 staged paths, 463 selected sources.
No commit/push, package installation, SQL, Docker, Supabase, deployment, application
row operation, Storage request or AI request is part of the correction runner.
All 23 migrations, price contracts, currency registry, input/state/save logic,
validation, disabled publication and image actions remain unchanged.

NEXT: review correction ZIP and a brief desktop/narrow copy check, then finish this
SAME 23-path creation-fields checkpoint with separately confirmed commit/push.
Do not rerun the original installer or earlier completed production/diagnostic
runners. Preserve existing staged files, logs and old operation journals on STOP.
After source completion continue V2 upload and verified publication using existing
contracts; no separate full V1 compatibility project. Currency memory and local
price-search grouping are proposals, not implemented by this copy correction.
Energy/payments remain deferred until core flows and visible actions work.

---

<!-- SELQIRO_V2_ORDINARY_FIELDS_20261011 -->
## 2026-10-11 — V2 creation priority and local ordinary input fields

This dated entry supersedes old next-task instructions that require rebuilding V1
whole-listing deletion before V2 creation. All three accounts are user-declared test
accounts; this is not a DB observation or permission to delete any data. Retire unsafe
legacy listing writers narrowly, not build a parallel V1 system. Preserve shared services.

The candidate connects ordinary category/condition/price/currency/location/details
inputs to /v2/sell, reusing actual taxonomy, detail registry and exact-price validator.
New-row input has the existing closed creator's named groups, no actor/status/image URLs.
The ordinary 25-Energy placeholder and /sell CTA are removed; no AI/FX/Energy operation.
Horse save/policy/editor modules remain unchanged; inputs remain user-keyed/local.
Publication is explicitly unavailable even for valid syntax. No backend write,
image upload, policy acceptance, ID/receipt or persisted draft is created here.
Mobile Lisa target remains unchanged until the full V2 publish connection is ready.

Read docs/architecture/v2-ordinary-listing-create-v1.md for exact mapping and limits.
Installer: 332 actual-model/synthetic-hook/JSX tests, offline generators, full Mac
build and exact scoped staging; no DB/Docker/install/commit/push. Actual results are
only in its returned report, not this candidate entry. Next: targeted read-only browser
check, finish same source checkpoint, then images + rules + confirmed V2 publication.
Use existing tested creation/idempotency, not a new engine; do not expose an active row
before required images or blindly cleanup an upload after an uncertain RPC reply.
The 62afc1f price schema remains unactivated; old DELETE/Storage authorization still
needs narrow closure before activation. Do not replay completed diagnostics or tests.
Energy/payments follow working core flows and visible actions.

---
<!-- SELQIRO_LISTING_PRICE_SERVER_ACCEPTED_SOURCE_FINISH_20261010 -->
## 2026-10-10 — Price server composition accepted for source completion

The actual 10 October 20:00–20:01 (+03) V2 run passed 77 original SQL assertions,
6 dependency regressions, 17 actual JSON captures, five observed overlapping
connection cases, 26 retained-parser tests and the real Selqiro build.
Evidence: `listing-price-server-local-v2-20261010-200029-4elsr7uo.zip`;
SHA-256 `52a0a35fd10932314abfa917d98bb8f0eb4b5fe733b762fdd8d886be724b50e5`.
The reviewed archive has 949 files / 948 manifest hashes and 442 selected source
triples. The 22-path staged patch reconstructed in an isolated Git index; its
reverse reconstructed the 427-source base. All 23 migrations are unchanged.
At export 17:01:06.961196 UTC, HEAD was `835a9bbee989b0a53b698445c33a36ac917c8563`, main,
22 paths staged (7 modified docs / 15 additions), no extra changes. The final
remote observation at 17:01:05.918804 UTC matched that BASE, not a new commit.

This entry accompanies `Add tested listing price server composition and writer guards`. The source finisher writes only seven
existing documents, preserves all 15 tested additions byte-for-byte (including
the new release architecture document), checks three offline generators, builds,
then requires separate COMMIT PUSH consent for the exact 22-path checkpoint.
Its returned result and actual Git establish the new commit, push and clean state;
this prepared entry is not proof that those operations already happened. Normal
Git hooks and CI may run. No SQL, parallel cases or Node suite are replayed.

The price schema, narrow writer role and new API are NOT installed in production
or the original local application database. The candidate stays fixture-gated
outside migrations; do not remove the gate or dispatch generated SQL manually.
Structured DELETE/TRUNCATE remains closed. Account/identity deletion cascades and
admin/maintenance compatibility must be resolved before a separately approved
rollout. Fresh production role graphs, owners, column/default ACLs, existing
writers and migrations still need read-only preflight. Tests of a synthetic old
DML definer do not prove arbitrary DDL-capable functions safe. Legacy non-price
basic writes are not globally CAS-protected by this change.
The visible edit form does not import the new client yet. HTTP/JWT, real React,
browser, Storage, complete cascade behavior and load are not established here.

One next action after reviewed source completion: controlled READ-ONLY production
preflight for this same price-edit release, including the open deletion/authority
boundaries; no immediate application. Only later separately approved rollout and
actual client/form connection, four price surfaces, unsaved-input/image-reload
protection and contextual return navigation. Preserve working horse editing,
classification, location, store rubriigid, status and free renewal. No new price
engine or registry. Energy/payments wait until core flows and visible actions work.
Do not rerun completed V1/V2 installers, finishers, tests or collectors; preserve
all old journals and result ZIPs. On STOP keep files/index/any commit for review.

---

<!-- SELQIRO_PRICE_SERVER_FIXTURE_DEPENDENCY_V2_20261010 -->
## 10.10.2026 — Serverikoostise V1 peatunud; testibaasi sõltuvuse parandus V2

Kasutaja 19:17 käik peatus enne 77 assertionit: SQLSTATE 42883, puudu oli
`project_horse_wanted_owner_summary_v1(jsonb)` ainult eraldatud testialuses.
Allikas on olemas muutmata migratsioonis `20260920150000_add_owner_marketplace_wanted_summary.sql`.
See ei tõenda puuduolekut productionis; uut productioni vaatlust ei tehtud.
Tagasipööramine, 11 tühja testtabelit ja helperi eemaldamine läbisid. Lõppvaatlus
näitas puhast `835a9bb`; lähtekoodi kirjutus, build, staging ja paralleelkatsed ei alanud.

V2 taastab üksnes täpse suletud abifunktsiooni testialusesse koos allika räsi ja
sõltuvuskirjega. Koostise hinnakirjutaja, guard, API-õigused, kõik olemasolevad
migratsioonid/laborid ning 77 algset assertionit, 17 vastust ja 5 paralleelkatset säilivad.
Lisandub kuus kohustuslikku sõltuvusregressiooni (keha, tüüp/config, ACL ja eelarve).
Uus käik peab tõendama tegeliku SQL/Node/build tulemuse; ettevalmistus pole läbimine.
V1 käivitit ega vanu päevikuid ei korrata, muudeta ega kustutata.

Käiviti: `selqiro-test-listing-price-server-local-corrected.py`.
Sisend: `listing-price-server-local-20261010-191723-9z_olcso.zip`.
Kinnitus `PRICE SERVER LOCAL V2`; ainult uus võrguta helper, seejärel sama 22-failine
pakett/build/staging. Commit/push, production ja uus kasutajaliides puuduvad.
PASS-järgne järgmine töö on sama lähteetapi lõpetamine; Energy/maksed ootavad põhivooge.

---

<!-- SELQIRO_PRICE_SERVER_COMPOSITION_CANDIDATE_20261010 -->
## 2026-10-10 — Existing-listing price server composition candidate

Base 835a9bb is committed/pushed; its 10 Oct 13:45 user run had a green build and
clean remote-equal main. This new 22-path candidate composes retained contracts;
it does not replay old tests, activate production or mount the new UI writer.
A dedicated NOLOGIN/non-bypass role owns only the closed price-CAS core. The new
invoker trigger does not trust arbitrary postgres-owned legacy definers or GUC flags.
Original labs, 23 migrations, 154-code registry and current application APIs stay exact.

See docs/architecture/listing-price-server-release-v1.md for transformations, exact
legacy-writer matrix, selective grants, structured deletion boundary and test limits.
77 new SQL checks/17 captures, five overlapping connection cases and a new parser
bridge must pass in a NEW networkless PG17.6 helper; rollback and same-helper cleanup
precede source writes/build/staging. Actual outcome is in the returned result, not
this candidate entry. No full Supabase/HTTP/JWT/browser/load claim. No commit/push.

After reviewed local PASS: finish this same source checkpoint, then fresh production
preflight and separate rollout consent before the real four-kind edit/view integration.
Never run the fixture composition by hand in production. Preserve old operation journals.
Energy/payments and speculative features remain deferred until core flows/links work.

---

<!-- SELQIRO_EDIT_CLIENT_LOCAL_ACCEPTED_SOURCE_FINISH_20261010 -->
## 2026-10-10 — Listing edit client passed; source checkpoint finishing

This dated entry supersedes earlier next-step instructions for the completed installer.

The 10 October 12:36–12:37 (+03) user run passed 28 SQL assertions in a new networkless
PostgreSQL 17.6 helper, produced 10 JSON captures, and passed all 108 Node cases plus the
real Mac build. The last Node case consumed every capture from that same SQL run.
Evidence: `listing-edit-client-local-20261010-123648-1beym8qt.zip`, SHA-256
`13630d4a319818b613dc459fc41378b6dfe25a4dceb46f8f5374b688f7145a6c`.
The saved 748-file / 747-manifest report and 427 selected source exports were reviewed.
HEAD remained `7f2db6bc11ad0384ae1cf077c896f2ee77d9ea24`; exactly 16 files were staged,
with no extra unstaged/untracked paths in the final check and remote equal to that BASE.
This is not a new remote observation by this document or the offline review.

Selected schema/privileges and seven empty fixture tables were restored, and only the
new helper was removed before source writes. The original local DB and production were
not connected. SQL used synthetic auth/rows; Node used synthetic transport/actors/timers.
No new two-connection race, HTTP/JWT, React DOM, browser or load test is implied.

The source finisher preserves all nine new files byte-for-byte, amends only seven existing
documents, checks generated files, runs a fresh build and requests COMMIT PUSH before the
exact 16-path commit. Planned subject: `Add account-bound atomic listing edit client`.
Read its result for actual NEW_COMMIT, BUILD, COMMIT, PUSH, clean main and remote equality.
These documents cannot know their own future commit hash or certify a future deployment.
No SQL/Node-suite replay, Docker/Supabase, package install, reset/restore, force-push or old
operation-journal access. A stop preserves files/index/any commit; return the new ZIP first.

Preserve exact string amounts/revisions, omitted price+revision, canonical server snapshots,
synchronous in-flight locking and account/identity generation invalidation. An unknown
write retains input and requires explicit read-only reconciliation; cancellation is not
a rollback receipt. These guards still need the real route events before activation.

The new modules are still not imported by the current route. The account-bound adapters
remain fixture-gated and closed to API roles; neither persistent local nor production
price schema is installed by this source checkpoint. All 23 migrations, previous labs,
154-currency registry, existing save/image APIs, horse editing and renewal stay unchanged.

Next after reviewed source completion: finish THIS price-edit release using the existing
contracts. Assemble controlled server/read/write permissions and legacy direct/SECURITY
DEFINER writer transition; production preflight/application need separate review/consent.
Then connect the real form, auth/identity events, unsaved/image action boundaries and the
contextual named return flow. Display the same canonical price in detail/search/profile/
My Area. Do not add another registry/lab/general framework or activate only the client.
Energy/payments remain deferred until core create/edit/find/contact and visible links work.
No AI, FX, crypto, units, new creation/publication or deletion of test listings/images.

---
<!-- SELQIRO_LISTING_EDIT_CLIENT_CONNECTION_CANDIDATE_20261010 -->
## 2026-10-10 — Hinnamuutmise konto- ja identiteedipõhine kliendiühendus

Alus 7f2db6b: refaktor commit/push/build lõpetatud 09.10 kell 22:42; 10.10 kasutaja
kinnitas sama Verceli Ready/Production ning muutmis-/avaliku vaate töötamise.
Viimane Git-kontroll on endiselt 09.10 käigu tõend, mitte uus vaatlus ekraanipildist.

Uus kandidaat: täpne omaniku snapshot/ack parser, üks atomaarne salvestuspäring,
muutmata hinna väljajätmine, serveri canonical-vastus ja ühe vormi salvestussessioon.
Kaks õhukest suletud SQL-adapterit seovad JWT konto: ainult identiteedist ei piisa,
kui kaks eri kontot kuuluvad samasse ettevõttesse. Sisemist hinnareeglit ei dubleerita.

Käivitamine peab andma 28 uut SQL-kontrolli, 10 tegelikku vastust, 108 Node-testi,
rollback/oma helperi eemaldamise ja build'i. See tekst ei väida ette nende läbimist.
Edu korral 16 faili stagingus, commit/push puuduvad. Loe uus result.txt ja tagasta ZIP.
Töötavat lehte, vanu API-sid, 154 valuuta registrit, 23 migratsiooni ega 01–16 laboreid
selles etapis ei muudeta. Uut API-õigust ega hinnavalikut productionis ei avata.

Kadunud vastus/konflikt: sisestus säilib, automaatset uut kirjutust ega vana vormi
uue revisjoniga sidumist pole. Ainult teadlik lugemine ja kontrollitud versiooni
kasutuselevõtt. Konto vahetus tühjendab selle seansi teksti; A→B→A ei elusta vana vastust.
Hiljem tuleb sama sessioon ühendada päris auth-elutsükli, Reacti, piltide ja lahkumisega.
Navigeerimise ettepanek: üks sihtnimega tagasitee, privaatne lähteinfo mitte avalikku URL-i;
see kandidaat tagasilinki veel ei rakenda ega väida salvestamata sisestuse brauserikaitset.

Järgmine pärast kontrollitud lähteetappi: sama hinnaühenduse väljalaske serveri/vanade
kirjutajate ja õiguste üleminek, siis uus vorm ja neli kooskõlas hinnavaadet. Ei uut
registrit ega üldist vormiraamistikku. Energy/maksed alles pärast portaali põhivooge.
Täpsed failid/testipiirid: docs/architecture/listing-edit-client-v1.md.

---
<!-- SELQIRO_LISTING_EDIT_COMPOSITION_ACCEPTED_FINISH_20261009 -->
## 2026-10-09 — Listing edit extraction: local PASS and browser acceptance

This entry supersedes the earlier installer/browser-next instructions below.
The 9 October 21:33:30–21:33:56 (+03) user run passed 198 module tests and the
real Selqiro build. Evidence: `listing-edit-composition-20261009-213330-i2cqjhzn.zip`,
SHA-256 `b451ca55c86b1f241244580394d9aa2dc97294675dad3ebdb57e937533a9c768`.
The reviewed result contains 622 files /621 manifest hashes /418 selected sources.
At export HEAD remained `f8a624140b206611162dbd3f74ce33278bfab813`, with exactly
17 staged paths (9 added, 8 modified), no extra unstaged/untracked changes; remote
main matched the base. This was NOT a clean worktree, new commit or deployment.

The user subsequently confirmed “kõik tundub olevat korras”, with five desktop
screenshots and one narrow screenshot (filenames 21:39:55–21:41:06). Accept this
as the requested read-only browser check. It is not separate proof of individual
link clicks, all mobile actions, new saves/image writes, identity changes, HTTP
races or deployment identity. Do not repeat this accepted check merely to document it.

The edit page is now 140 rather than 704 lines, composed from eight small modules.
The three image-action bodies and ten presentation/helper bodies were preserved;
15 expanded JSX snapshots and event tests passed among the 48 new extraction checks.
The other 150 tests are existing original-price/display regressions. These tests use
synthetic hooks/JSX/APIs, not DOM/HTTP. The currency selector and atomic save are
NOT opened. Existing raw-price input, separate cards, horse editor and renewal stay.

The source finisher changes only these seven documents within the same 17 paths;
all ten tested application/test files remain byte-identical. A fresh full-index,
source and remote check, generation checks and build precede an explicit COMMIT PUSH.
Subject: `Refactor listing edit page into focused modules`. Read NEW_COMMIT, BUILD,
COMMIT, PUSH, WORKTREE and REMOTE from its result, not from this document. No SQL,
Node suite replay, install, Docker/Supabase, data mutations or old-journal access.
Normal Git hooks/CI may run; push alone does not verify deployment.

After verified completion, continue the SAME existing-listing price-edit release:
full owner snapshot, explicit price kind/currency and exact amount, one atomic
basics/price save and matching detail/search/profile/My Area reads. Reuse the tested
contracts and registry; control stale responses, legacy writers/permissions and
image reload/unsaved-input interactions before opening it. No new general lab,
registry, broad refactor or collector merely to repeat known evidence.
Energy/payments wait until core create/edit/find/contact and visible actions/links
work. AI, FX, crypto and unit conversion remain separate later work.

---

<!-- SELQIRO_LISTING_EDIT_COMPOSITION_20261009 -->
## 2026-10-09 — Listing edit composition before atomic price integration

Source base: `f8a624140b206611162dbd3f74ce33278bfab813`, previously committed/pushed
with a real Mac build and clean/remote-equal result at 20:21 +03 on 9 October.
This is the behaviour-preserving UI extraction inside that price-edit work, not a
new price model, data migration, broad collector or additional feature.

`ListingEditPage.tsx` is reduced from 704 to 140 lines. The image actions move to
`useListingEditImages`, still called unconditionally at page level before render
gates. Images, basic fields, description, details, states and actions are small
components. The original three image handler bodies and presentation helper bodies
are byte-identical. Rendering adds no DOM wrapper. Save/read/image APIs, raw price
hydration, routes, permissions, field values and separate classification/store saves
remain unchanged. This step does NOT fix existing save races, loading/error priority,
image reload/unsaved-input handling or enable structured price saving.

One scoped 17-file package: eight new modules, one new test, the existing page and
seven existing docs. All 154-currency/input files, 23 migrations, 01–16 SQL labs,
archive, handoff renderer, dependencies, horse editor, renewal and Energy are preserved.
48 new extraction checks compare 15 old expanded JSX trees, 13 exact function bodies
and event/state flows. Alongside unchanged original-price/display suites there are
198 Node tests with synthetic hooks/JSX/transport, NOT React DOM, HTTP or a browser.

Read the new `listing-edit-composition-*.zip` for actual tests/build/staging; the
installer cannot commit/push or contact a database. It checks tests in an external
source mirror before writing, then runs the real project build before exact staging.
On PASS inspect the local edit view read-only: image controls/field values, sections,
links/back and narrow layout. No new save, deletion, primary switch or upload is
required. Return ZIP + browser findings before separate source finish. On STOP keep
all files/index and return ZIP; no installer replay/reset/restore/manual staging.

After accepted refactor, continue the same price-edit release: parsed full owner
snapshot, a single in-flight/account+identity generation-safe save, structured price
field with explicit currency and normalized preview, atomic server save and coherent
reads. Existing SQL contracts are reused; controlled server roles/legacy writer
transition and HTTP/browser validation precede activation. Do not add another generic
lab or registry. Energy/payments wait until core listing/contact/visible actions work.

---

<!-- SELQIRO_PRICE_INPUT_LOCAL_ACCEPTED_SOURCE_FINISH_20261009 -->
## 2026-10-09 — Frozen currency registry and exact input: actual local PASS

This dated entry supersedes the earlier V1/V2 installation next-task entries below.
The user ran V2 on 9 October 19:00:07–19:00:42 (+03): 845 input outcomes (844
normalizer calls, one intentional JSON decode refusal), 178 currency scales,
eight boundary regressions, 1058 Node checks with actual SQL capture, three-module
TypeScript compilation, helper rollback/removal and full Selqiro build all passed.
Evidence: `listing-price-input-local-v2-20261009-190007-eepibvc8.zip`, SHA-256
`a01ba609a1d7118cf5fce3ceb17100d3ef77b2d3b70bed503e500f3c9ad2a31c`.
The reviewed result contains 1014 files /1013 manifest hashes /409 selected sources.
At that run's final check HEAD was `fb5be305745cf016afdb8db293c8ac23d270ce55`:
exactly 18 staged paths (11 new and seven docs), no extra unstaged/untracked changes,
remote equal to the BASE. Not a new commit, not a clean worktree or deployment.

The next source finisher preserves all 11 tested files byte-for-byte, changes only
these seven existing documents, checks generation and the short handoff, builds,
and asks COMMIT PUSH. Subject: `Add frozen listing currency registry and exact price input`.
Use its actual result for NEW_COMMIT, BUILD, COMMIT, PUSH, WORKTREE and REMOTE;
this document cannot predict its own commit hash. No SQL/Node suite replay or DB access.

Keep 154 explicit new-input codes (0/2/3 fractional digits), not a country/payment
support list. Stored/historical values remain separate from new-input eligibility.
Amounts stay strings, 0 is fixed rather than free, no silent rounding/currency
inference/FX. In this input, one comma or dot means a decimal separator; no grouping.
Show that rule and the normalized amount/currency when connecting the real UI.
Unchanged legacy or historical price is omitted from a basics write. ListingPriceDraft
is only local field state, never a mandatory visible draft workflow.

After reviewed completion continue the existing-listing price-edit vertical slice:
full owner snapshot, one atomic basics/price save and matching detail/search/profile/
My Area reads. The new SQL fragment remains fixture-gated and outside migrations;
API rights, legacy writers, actual HTTP and browser checks still precede opening.
Do not rerun completed installers/collectors, edit applied migrations or clean test
listings. Preserve the existing working horse editor and the 01–16 historical labs.
Energy/payments come only after create/edit/find/contact and visible actions work.
Free limited category assistance and server-enforced cost caps are later work.

---
<!-- SELQIRO_PRICE_INPUT_JSON_BOUNDARY_REPAIR_20261009 -->
## 09.10.2026 — hinnasisendi testi JSON-piiri ja generaatori eraldusparandus

16:58–16:59 V1 katse peatus enne esimest hinnakontrolli: input-suite 22P05
(235. rida), sest kogu maatriksi jsonb-laadimine kohtas bad_amount_26 U+0000 märki.
See on testi sisendipiiri viga, mitte 845 hinnareegli ebaõnnestumine. Kolm TS-moodulit
kompileerusid; Node, lähtekirjutus, build ja staging ei alanud. Valitud public-kataloog
taastus tühjaks ja ainult selle käigu abikonteiner eemaldati. Git oli alguses puhas
fb5be30 / remote-equal; katkestuse järel uut lõppkontrolli ei tehtud.
Tõend: listing-price-input-local-20261009-165859-z3on24xa.zip,
SHA256 7df7d18315cc4161e79b22d719de3d594763edfe080765bb14a67ea184808df7.

V2 säilitab kõik 845 algset sisendit/ootust ja 178 täpsuskaarti muutmata baitidega.
Test laadib JSON-i tekstina ja teisendab iga juhtumi eraldi jsonb-ks. Ainult täpne
algne nullmärgijuhtum võib keelduda dekodeerimisel 22P05-ga; ülejäänud 844 peavad
jõudma normaliseerijani. Veaallikas salvestatakse eraldi, seda ei nimetata hinnavalideerija
läbimiseks. Muud veakoodid ega vale juhtumi dekodeerimisviga ei lähe edukaks keeldumiseks.
Kaheksa lisaregressiooni eristavad algset bulk-viga, nullmärki/literaalset kaldkriipsu/
JSON nulli, fixed-nullhinda, täpset piirhinda ja täpselt kahte suletud väärtusfunktsiooni.
1058 algset Node'i kontrolli säilivad; päris SQL-vastuse võrdlus on nõutud enne paigaldust.

Generaator leidis varem lõputagi ainult rea algusest ning kaasas soovimatu
listing_price_legacy_label_v1 funktsiooni. Nüüd eraldab ta täpselt sama algse
normalize_listing_price_v1 lause (SHA256 1a703a5757cbdc7648d881db2a3af2234b891db855d4789bd44b5f1d36b33d45).
Hinnavalideerija keha ei muutu; kõrvaline abifunktsioon jäetakse uuest suletud fragmendist välja.
154 valuuta valik, skaalaandmed, klient/vormimudel, Node-test ja algmaatriks ei muutu.
Kohalik test nõuab nüüd päriselt täpselt kahte public-funktsiooni ning kummalgi puuduvat
PUBLIC käivitusõigust; varasem tühi järelkataloog üksi ei tõendanud funktsioonide arvu.

See on uus ettevalmistatud V2, mitte väide Maci SQL/build PASS-ist. Uus ainus sisend
on ülalnimetatud STOP ZIP, mitte uus XML-laadimine ega vana koguja kordus. Käivita ainult
selqiro-install-listing-price-input-corrected.py; kinnitus PRICE INPUT LOCAL V2.
Pärast kõiki teste, rollback'i ja oma abikonteineri eemaldamist kirjutab käiviti sama
18-failise paketi, teeb build'i ja staging'u. Commit/push puuduvad. STOP korral ära korda.
01–16 laborid, 23 migratsiooni, kasutajaliides, olemasolevad hinnad ja Energy säilivad.
Energy võetakse endiselt ette alles pärast põhivoogude ja nähtavate linkide valmimist.

---

<!-- SELQIRO_LISTING_CURRENCY_INPUT_20261009 -->
## 09.10.2026 — valuutaregister ja täpne hinnasisend, Energy pärast põhivooge

Kasutaja otsus 09.10: Energy ostud/maksed/esiletõstmise rahalise hinnavaste teostus
võetakse ette alles pärast põhivoo valmimist: kuulutuse lisamine ja muutmine,
otsing/detail/profiil/Minu ala, kontaktid/sõnumid ning nähtavad lingid/tegevused.
See on tööjärjekord, mitte töötava Energy eemaldamine ega luba kulukaitseid nõrgendada.
Kõik kaugema visiooni moodulid pole selle järjekorra eeltingimus. Tasulisi teenuseid
ilma kontrollitud makse/ledgerita ei avata; näidishinnad jäävad kinnitamata.

Selle paketi baas on fb5be305745cf016afdb8db293c8ac23d270ce55 (09.10 12:57
build/commit/push/clean/remote-equal, varasem tõend). Paigaldaja tulemuse ZIP näitab
tegelikku testi-, build'i- ja staging'u seisu; see tekst ei tõenda käivitamist.

Üks fikseeritud register: data/currency/listing-currency-registry.v1.json; mõlemad
SIX-i lähte-XML-id säilivad. 178 praegust koodi kirjeldatud, 154 uuteks hindadeks
valitud (16×0 /131×2 /7×3 komakohta), 24 põhjendatud välistust. See pole maksevaluutade,
riikide ega ajalooliste hindade lubatavuse loend. X-prefix ja ajaloolises loendis
esinemine pole keelureegel. VED-i ei aliasta VES-iks; CLF/UYW nelja kohta ei kärbita.

scripts/currency/generate_listing_price_registry.py tuletab registrist ühe TS-kaardi
ja suletud SQL-väärtusefragmendi. SQL kasutab vana hinnalabori normalize_listing_price_v1
keha muutmata baitidega, aga genereeritud 154-koodilist IMMUTABLE täpsuskaarti. Lab'e
ega rakendatud migratsioone ei muudeta; fragment asub supabase/releases/listing-price-v1,
mitte migrations-kaustas. See keeldub muust kui uuest selqiro_price_input_fixture baasist,
kasutab CREATE (mitte live-funktsiooni asendamist), ega ava PUBLIC käivitusõigust.

Uus src/entities/listing/model/listingPriceInput.ts valideerib kindla hinna, tasuta,
kokkuleppe- ja lisamata hinna. Summa on täpne string: Number/parseFloat, FX, ümardus
ja valuuta asukohast oletamine puuduvad. Kliendi punktiga võrguleping on sama mis SQL-il.
Vorm lubab üht koma või punkti AINULT kümnendmärgina; grouping/mixed eraldajad keelatud.
Näiteks 1,234 KWD tähendab 1.234 KWD, mitte 1234 KWD; EUR-is on kolm kohta viga.
Tulevases vormis on selle tähenduse abi ja normaliseeritud summa+valuuta enne kinnitust
nähtavad. Sisestuse algteksti ei muudeta iga klahvivajutusega.

Uus listingPriceDraft.ts on puhas vormimudel, mitte API-kirjutaja. Muutmata hind annab
changed:false ja ei läbigi uue hinna registrivalideerimist: vana/hilisem ajalooline
hind ei takista pealkirja parandust. Teadlik uus hind valideeritakse, vana algtekst ei
muutu automaatselt struktureeritud hinnaks. Valuutavahetus ei teisenda summat.

Kvaliteedivärav: 845 sisendi SQL/kliendi maatriksjuhtu, 178 koodi täpsuse kooskõla,
1058 Node'i kontrolli sh päris abibaasi maatriksi võrdlus, kolme TS-mooduli tüübikontroll,
kahe funktsiooni rollback ning oma abikonteineri eemaldamine. See ei ole kogu Supabase,
HTTP/JWT, salvestusvõistluse, brauseri ega koormuse test. Päris Maci tulemuse kontroll
on kohustuslik; ettevalmistuses ei nimetata SQL-i või projekti build'i läbituks.

Alles kõigi kohalike testide, rollback'i, koristuse ja lähtebaasi järelkontrolli järel
kirjutatakse täpsed 18 lähte-/testi-/dokumendifaili, tehakse olemasolev npm run build
ja staging. Commit/push ja production puuduvad. STOP korral säilita kõik, ära korda
või taasta; saada uus listing-price-input-local-...zip ülevaatuseks.

Järgmine samm pärast ülevaadatud lähteetappi on sama existing-listing hinnamuutmise
serveri/kliendi ühendus, mitte uus üldaudit ega teine valuutakoguja. Kasuta olemasolevat
get_my_listing_basics_v1 / save_my_listing_basics_v1 lepingut; vanade kirjutajate/õiguste
ning selgelt versioonitud lugejate üleminek peab olema kontrollitud enne UI/API avamist.
Kuulutusi, pilte, tähtaegu, hobusemustandi muutmist, Energy't ega vanu päevikuid ei puudutata.

---

<!-- SELQIRO_OWNER_PRICE_READ_SOURCE_20261009 -->
## 2026-10-09 — retain tested owner price reader as a closed lab

The reviewed local owner-read result completed 9 October 09:46 +03 at clean pushed
2e5a376. Its 190 SQL assertions, 140 parser cases (8 actual same-run JSON), typecheck,
4 nonblocking session pairs, selected rollback and helper cleanup passed. This
source checkpoint does not replay them. Actual build/commit/push belongs to the
new listing-owner-read-source result, not this prepared entry.

Retain exact 15–16 SQL and both owner parser bodies in listing-owner-read-v1,
outside migrations. One two-line re-export connects the unchanged ./priceRead
imports to the existing public-read shared module; never duplicate implementation.
Historical Node/driver sources are references with TEST_LAYOUTS, not broken repo
test commands. Preserve the actual dispatched read-only snapshot transaction.
No application import, API grant, migration or data change in this checkpoint.

Money roles stay listing_price / horse_offer_price / wanted_budget. Keep account
and active identity checks, exact amounts, independent wanted budget/search area,
30/100 bounded page and no invented totals. Source-active may include expired;
512-character list excerpts are NOT owner edit initial state. Old v1/v2 and the
working horse editor remain unchanged until a controlled replacement.

After reviewing the source result, close price release gaps in a scoped source
integration plan; do not expand into another general foundation. Prioritize real
currency registry, full owner edit reader, effective expiry before paging,
legacy writers/readers, RLS/roles and recoverable creation client.

Approved future product direction: simple category assistance is free with one
primary image + title + short description, manual fallback and server-wide budget,
quota and duplicate-call protection. Numerical pilot limits are still proposals;
this source checkpoint does not change existing Energy pricing or invoke AI.
Current handoff remains generated from CURRENT_STATE; original history is intact.

---

<!-- SELQIRO_PUBLIC_PRICE_READ_SOURCE_CHECKPOINT_20261006 -->
## 2026-10-06 — retain the tested public price-read layer, not an API rollout

This dated source checkpoint supersedes older next-task entries. Base e4b4143 was
clean and remote-equal in the user's 6 Oct 22:12:30 (+03) run. Read the new
listing-public-read-source result for actual build, staged/committed/pushed state
and NEW_COMMIT; this source document cannot know its own future commit hash.

Retain 10–14 and four TS parsers in supabase/labs/listing-public-read-v1, outside
migrations and runtime imports. Existing 01–09, their shared fixture/seed/currency
sample, all 23 migrations, application source and existing tests stay unchanged.
The new lab records exact tested bytes and dependency hashes; no second price
truth source or duplicate core is introduced. Node suites keep exact bytes as
reference files, with historical scratch layouts mapped for a future reviewed
harness. This checkpoint does not replay one-shot SQL/Docker/Node test runners.

Prior completed search run: 6 Oct 12:09, 154 SQL +156 parser cases (5 with helper
JSON) +2 nonblocking snapshots. Prior surfaces run: 6 Oct 22:12, 320 SQL (172
registry checks included) +154 parser cases (7 with helper JSON) +2 snapshots.
Both included TS checking, selected rollback and removal of only their helper.
These are selected PG17.6/synthetic-auth cases, not full HTTP/JWT/role/load/browser
proof. Retention checks file parity and the existing project build, not new SQL.

Public fields deliberately omit owner price revision/request key/receipt and
precise private location. Search/detail permit active NULL expiry; profile does
not. Detail truncation and images_has_more must be handled by later UI. Broad
legacy SELECT/RLS is not repaired. The 16-currency sample is not a global register.
No new permission or database application occurs. Preserve all original test data.

Next after reviewed source completion: owner ordinary/horse/wanted reading with
server active-identity authorization and one bounded list; preserve private owner
access, horse sale-price and wanted-budget meanings. Registry, legacy/trusted
writers, deletion/receipt policy, recoverable client and real HTTP/role/deployment
QA remain separate release gates. FX/crypto/Energy/units are outside this step.

---
<!-- SELQIRO_PRICE_INTEGRATION_SOURCE_20261006 -->
## 2026-10-06 — Retain tested atomic basics and creation integration (closed lab)

This checkpoint retains 04–09 in `supabase/labs/listing-price-integration-v1/`,
using the existing 01–03 core/fixture/seed without duplicate copies. The exact
new source outcome is `listing-price-integration-source-*.zip`, not this entry.
Base is 38d260af982bd41784ce4d5cb5fca6db31535a88, clean and remote-equal in the
06 October 09:24:49–50 +03 test result. A new commit hash is not predetermined.

Historical actual tests: 05 October 110 basics assertions + five overlapping
session pairs; 06 October creation 170 + five regressions, two isolation rejections
and seven overlapping pairs. Outer rollback and own-helper removal passed in both.
No SQL/test replay occurs merely to retain source. Exact bytes and result hashes
are recorded in the integration lab PROVENANCE.json; suites remain separate.

One basics save changes title/description/condition and optional price atomically.
Omitted price preserves a concurrent newer price. Basics uses initial-value CAS,
not a general revision/ABA detector. Price uses its own original revision.
Creation makes listing/price/receipt together; same account/key/canonical input
recovers the original current object, changed input conflicts, deleted results
are not resurrected. Only READ COMMITTED is supported; sequence gaps are allowed.

These remain closed local contracts, NOT a production migration or enabled API.
The selected PG17.6 fixture has synthetic auth and a superuser; it is not full
Supabase/JWT/HTTP, every role/definer/lock order or a performance result. Existing
pure value helpers are distinct from the closed new row-reading/writing functions.
Images, AI, geocoding and store-category relations are outside the creation SQL
transaction. Do not dispatch them automatically on receipt recovery.

Next after source review: versioned readers with exact decimal text and price kind,
coordinating search-v1, owner list and detail. Before enabling writes: full currency
registry, all three legacy writers/trusted paths, receipt/account retention and
delete flows, then actual HTTP/JWT and recoverable publish-first browser integration.
The 16 currencies stay a test subset; no guessed test-data currency backfill.

Runtime files, existing client tests/dependencies and all 23 migrations are unchanged.
No source operation calls SQL, Supabase, Docker, cleanup or an old journal; fresh
build and exact staging precede separate COMMIT PUSH consent. Actual results belong
to the new report. A stopped run must preserve files/index/commit, without replay.
FX, crypto, Energy, horse publication and Details/unit conversion remain separate.
Unit conversion is only for supported Details fields, never title/description.

The short 99 handoff is generated from CURRENT_STATE; old archived history and the
renderer are unchanged. At every important new external package explicitly say:
**Laadi see üleandmispakett nüüd alla.** This is not automatic local saving.

---
<!-- SELQIRO_PRICE_CORE_LOCAL_PASS_SOURCE_20261004 -->
## 2026-10-04 — Tested closed price lab retained as source, not deployed

Accepted evidence: `listing-price-core-local-v2-20261004-103434-t4cgfpdb.zip`,
SHA-256 `9d16717c2cc1efdbcb08f0d5573e11cc1db7a78e5cab395ec2a0f288a54d2ef2`.
Actual Mac run ended 04 Oct 10:34:57 +03: 154 PostgreSQL 17.6 assertions,
three overlapping two-session cases, selected outer rollback and exact helper
removal PASS. Git was clean at `6df0af9457d2e812788b10a7a7951d8be8271912`
and remote-equal. These tests are prior evidence, not rerun by this source step.

The byte-identical SQL modules, 16-currency laboratory subset and test files are
stored under `supabase/labs/listing-price-core-v1/`, NOT under migrations.
The core writer remains closed to API roles. No application code, current client
tests, package dependencies or the 23 applied migration files change.
No persistent local schema, production migration or new frontend feature is installed.
Use the new source result for actual build, staging, commit/push and clean-state
facts; the presence of these prepared documents is not proof of execution.

Continuity: start with `docs/99_V2_HANDOFF_NEXT_CHAT.md`, generated from
`docs/continuity/CURRENT_STATE.json`. Its former 5573 lines are preserved exactly
under `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Keep current state separate from historical NEXT instructions. Actual Git and the
latest result outrank historical proposed next steps. Do not rerun completed
lab runners, catalog audits, diagnostics, installers or production operations.

Enduring scope: fixed/free/negotiable/unspecified are distinct; preserve exact
original amount and currency separately from viewer preferences. Test-only legacy
listings do not justify elaborate backfill, nor authorize their deletion now.
Future unit conversion is restricted to supported quantitative Details fields;
never scan title/description/free text. FX, crypto payment preference, payments
and the Details editor remain separate. Preserve working horse/wanted owner flows.

Next after successful source-result review: one atomic creation/basic-fields-plus-
price contract, coherent versioned readers and coordinated old-writer retirement.
Do not attach the closed core to a second client-side partial save.

---

<!-- SELQIRO_PRICE_DISPLAY_ACCEPTED_TEST_LISTINGS_20261002 -->
## 2026-10-02 — Price display accepted; test listings are disposable later

Actual 02 Oct 14:00:11–14:00:52 +03 installer run passed 633 module cases and
real Mac build; base d8090ba remained unchanged with exactly 22 staged paths and no
unstaged changes. This was not a new commit/push. The base remote was equal then.
Evidence: listing-price-display-20261002-140011-ft9q0e9u.zip, SHA-256
e883cebe959e72d8db36176c5679cfcc473244a3c2484b6606663063d182a05e.
Review verified 354 archive files/353 hashes, 311 current/308 base source triples,
all 22 payloads, staged-patch reconstruction and 23 unchanged migrations.
633 TAP cases are prior synthetic-transport/hooks/JSX tests, not a browser/HTTP run.

User acceptance 02 Oct: "testides vigu ei leidnud". Desktop screenshots show original
5578 with "Valuuta täpsustamata" in public detail/profile and My Area, BMW 2345 €
retained, wanted budget 5000 EUR / Rapla unchanged, and edit raw 5578 with no changes.
The narrow search screenshot shows the same 5578/note without truncation.
This is user browser evidence, not independent HTTP/DB, all filter/return actions,
identity, race/load, full mobile owner/profile coverage or new deployment proof.

User explicitly states all currently posted listings are test listings and will be
deleted later. Treat old test-record preservation as a non-goal for the next schema:
do not build elaborate historical-price repair, backfill or indefinite compatibility
branches solely for them. Prefer one clean validated source amount/currency contract
for newly created listings. This does NOT authorize deletion/reset now, change the
classification of accounts/services/messages, or relax ownership, accuracy and safety.
Any later cleanup needs its own exact scope and confirmation, including linked images.
No test data, source history or completed operation journal is removed by this finish.

Freeze the accepted 17 application/test files for this finish. Only these four
current docs and the existing price contract get acceptance prefixes; build and
explicit COMMIT PUSH finish the exact 22-path checkpoint. Actual NEW_COMMIT, clean
worktree and remote equality must come from the returned result, not this text.
After reviewed success: verify the exact frontend as active Ready/Production and
read-only smoke price display/edit preservation; do not save or renew again.
Amount/currency input and writes come next separately, not FX or crypto processing.
Measurements remain limited to supported quantitative Detailid fields; never scan
or convert title/description or arbitrary Details prose. Details editor not added.

---

<!-- SELQIRO_HONEST_LISTING_PRICE_DISPLAY_CANDIDATE_20261002 -->
## 2026-10-02 — Ordinary listing price display: original text, no invented currency

User accepted the bounded next step after the d8090ba source finish and production
screenshots. The 12:09 finish committed/pushed d8090ba, built successfully and ended
clean/remote-equal. The 12:32–12:35 screenshots show that commit Ready/Production,
selqiro.vercel.app, edit raw price 5578, Gaz 53 title and unchanged-form state.
This is dated user evidence, not a new Git/DB/Vercel query by the price installer.

The next package is DISPLAY ONLY for ordinary listings: public search, detail,
profile listings, owner rows and their existing discovery/compatibility adapters.
One pure model getListingPriceDisplay owns label and optional clarification.
Nonempty original text wins over price_amount, including contradictory old values.
Do not parse/reformat/round it. Only outer display whitespace is trimmed, not saved.
Numeric text without a supplied currency has no invented symbol and says
"Valuuta täpsustamata". Explicit text (2345 €, 1000 SEK, $50, 50 kr, Tasuta,
Hind kokkuleppel, ranges or unit-price prose) stays as given without interpretation.
Missing text AND amount say "Küsi hinda"; numeric zero is not missing or free.
A supplied separate currency is a display label, not ISO validation or FX permission.
No currency is inferred from viewer/identity/country. Original amount strings remain
strings for display; an already rounded transport Number cannot recover lost digits.
Seller-snapshot enrichment must not overwrite direct listing money fields.

Horse sale/free/lease/co-rider/wanted logic is unchanged behind the content-type
boundary. Price display does not access private details or add per-card queries.
Keep d8090ba rawPrice hydration, unchanged-price omission and save behavior intact.
No new SQL, schema, persistence, prices written back, deadline/status/ranking/image/
category/Energy changes, currency preference, rates, price filters or crypto feature.

Implementation is a candidate until its returned ZIP proves tests/build/staging.
The installer requires the exact clean d8090ba and last finish ZIP; it cannot
commit/push. After PASS: read-only browser checks, then a separate source finish.
On STOP preserve source/index and return the report, never auto-retry or restore.

Future boundaries remain: original amount/currency persistence is a separate step;
viewer FX follows that contract. Crypto may later be an optional agreement marker,
not a payment system or Energy token. Unit conversion is only for supported numeric
Detailid fields with known units; never inspect/convert title/description or arbitrary
details prose. Detail editing remains a separate patch-preserving feature.

---

<!-- SELQIRO_ORIGINAL_PRICE_BROWSER_ACCEPTED_DETAILS_ONLY_UNITS_20261002 -->
## 2026-10-02 — Original-price safeguard accepted; units only in Details

The Oct1 12:01-12:02 (+03) installer passed 540 module cases and the real Mac build.
Base remains 204088f37453c716b238b6ddab34403a09128644 with eleven staged paths until
the separate finisher succeeds. Its result, not these prepared words, supplies the
new commit, build/push and clean/remote equality. Do not repeat the installer.

User browser acceptance on Oct2: "testides on korras". Desktop screenshots show a
title-only save adding "Gaz 53", raw price input still 5578, saved confirmation and
updated public title. This is a real user write to the configured DB, not an HTTP
payload/server-row audit. Narrow/auth/race checks are not independently established.
The remaining public/My Area euro display is an old, deferred display inconsistency.

Preserve rawPrice hydration and omit BOTH price columns when the input is unchanged.
Explicit price edits keep the existing parser; this is not system-wide CAS or exact
fiat persistence. Preserve all six tested app/test files in the source finish.
Next after reviewed finish: verify its exact active deployment with read-only checks;
then shared honest price display, canonical fiat amount/currency, viewer FX later.

User-approved units boundary: convert ONLY supported typed quantitative fields in
"Detailid" with a known original value and unambiguous unit. NEVER scan, parse,
convert or rewrite the listing title or description for measurement units. This
does not disable their normal editing or keyword search. Arbitrary free text inside
Details is not automatically eligible either; legacy text and unknown units remain.
Show the original first and a marked rounded conversion as a display-only aid.
Owner edit/save always uses original data; no derived value may overwrite it.

The current DetailsPreview is read-only, not a regression in the price patch. A later
details editor must preserve unedited/unknown keys, not replace the entire object from
its eight-row preview. No details editor, unit module, preference, conversion, FX,
crypto flag or payment functionality is implemented by this documentation decision.
Crypto agreement remains deferred/separate; Energy is not crypto. All 23 applied
migrations, completed journals and working horse/wanted/renewal flows stay intact.

---

<!-- SELQIRO_LISTING_ORIGINAL_PRICE_SAFETY_20261001 -->
## 2026-10-01 — Original-price editing safeguard candidate

This dated entry supersedes older next-task instructions, not historical evidence.
Base source: `204088f37453c716b238b6ddab34403a09128644`. User accepted that commit's
Vercel Ready/Production and live owner/search/wanted checks on 29 September. No new
production/Git observation is implied by preparing this candidate.

First safeguard: hydrate V2 ordinary edit from stored raw price text, not priceLabel.
Omit price AND price_amount from unrelated saves; explicit changed price keeps the
existing parser/write path. Raw text, amount-only rows and change-then-revert remain
separate. No bulk correction or automatic EUR inference. This is not general CAS.

User approved: original amount/currency authority; independent viewer display currency;
marked approximate FX with original always visible; free normal price display. A later
optional "Krüptoga tasumine kokkuleppel" is a seller preference, not a payment service.
No crypto infrastructure or crypto-denominated prices now. Energy remains separate.
These are target decisions, not capabilities delivered by this safeguard.

Exactly eleven candidate paths: four existing source files, one small form model,
one new 57-case regression suite, this contract and four current documentation files.
Installer requires eight suites/540 cases and real Mac build before staging. No commit,
push, DB/RPC, package install, migration change or renewal. Read the returned result
before claiming installation/build success. Preserve all 23 migrations and journals.

Contract: `docs/architecture/listing-price-currency-v1.md`. After targeted owner browser
acceptance, finish this source checkpoint separately; then shared honest price display,
then canonical currency write/read support, then viewer preference/FX. No new crypto UI.

---

<!-- SELQIRO_OWNER_LISTING_RENEWAL_BROWSER_ACCEPTED_20260929 -->
## 2026-09-29 — Ordinary-listing expiry/renewal browser accepted

The user reports "testides on korras" after the requested local browser checks.
Desktop screenshots show an expired flatbed listing becoming active with a new
28 December deadline and returning to public search; other expired rows remain
expired. Wanted budget (5 000 EUR) and Rapla search area agree in owner list/detail.
This is user-run browser evidence, not an automated HTTP/DB audit. Individual cancel,
reload, identity-switch and narrow-screen cases are not separately pictured.

Actual Mac installer 29 Sep 14:23-14:24 (+03): 483 client checks and full build PASS;
19 exact paths staged, no unstaged changes, HEAD remains
`08cdf0928910cb54fea616575a14ffe5e68d046b`. Remote equality referred to that base,
not a new client commit or deployment. Evidence:
`owner-listing-renewal-client-20260929-142334-uk14p449.zip`, SHA-256
`93ff7d959346319c9ab8559c05e446c4d16bf942eed3dd1aae1fd83defee9edc`.
Offline review checked all 338 entries/337 manifest hashes/CRC, 305 source triples,
14 exact client/test payloads, five historical-byte-preserving doc additions,
23 unchanged migrations and the staged patch in a real temporary Git index.

Finish only the accepted 19-file checkpoint. The finisher modifies these five
existing documents, runs a fresh build, and asks COMMIT PUSH. Application/test bytes
and every applied migration remain unchanged. Its result supplies the actual new
commit and remote equality; a prepared finisher is not a completed source checkpoint.
After successful result review, verify that exact frontend commit and use read-only
owner/search smoke checks. No new renewal write is needed just to verify deployment.

Keep explicit free 90-day server renewal, original-deadline CAS, separate status
operations and no automatic write retry. Energy, content, IDs, creation-order ranking,
images and horse/wanted contracts remain unchanged. The prior production migration
20260928160000 is already APPLIED_VERIFIED; do not repeat it or old installers.

---

<!-- SELQIRO_OWNER_LISTING_RENEWAL_CLIENT_20260929 -->
## 2026-09-29 — Ordinary-listing activity client candidate

Confirmed source base: `08cdf0928910cb54fea616575a14ffe5e68d046b` —
`Document listing renewal production rollout`, parent `d1f6bae`.
User docs run ended 29 Sep 12:59:46 (+03): real build PASS, exactly five documents /
249 additions committed and pushed, worktree clean and remote main equal in that run.
Evidence `listing-renewal-rollout-docs-20260929-125918-y0t9awlp.zip`, SHA-256
`2eca7bd7ab27dfc25a3347d3fb3ed8efe9da2b6ee826e6b45b5c96299800d661`.
Offline review checked 320 files/319 manifest hashes/CRC, 295 source triples,
23 unchanged migrations, five exact historical-byte-preserving doc prefixes,
copied production/preflight/source manifests and real temporary Git-index patch
reconstruction. That review is not a new Mac/GitHub/DB observation.

This next package is CLIENT-ONLY and not proof of installation or deployment.
It adds typed ordinary-listing deadline presentation and explicit free renewal
through the existing `renew_my_listing_activity_v1`. Original deadline strings
retain microseconds/timezone for CAS; finite input/one-row response checks reject
invalid or inconsistent acknowledgements. No client-supplied new deadline, duration,
identity, status, content, ranking, image/category or Energy mutation is added.
Historical NULL or >=90-day remaining periods do not offer the renewal button.
Server still owns time, authorization, unchanged-longer/null and stale-conflict rules.

My Area derives Aegunud from active status + elapsed deadline, not days-left rounding.
The existing active filter becomes “Aktiivsed ja aegunud”: its backend predicate is
unchanged, and expired records are NOT removed from a partial returned batch.
No expired-only filter or new persisted status is invented. Loaded counts are labelled
as loaded; at 500 show the first-batch limit rather than a complete total.
A local 30-second display clock makes no network requests and never renews anything.

One mounted list session owns read/confirmation/mutation state, synchronous single-
in-flight protection, before/after actor checks and generation-based stale suppression.
No per-card context/detail reads. Auth callbacks only invalidate synchronously; reads
are deferred out of that callback. Identity changes, logout, filter change and cleanup
invalidate old responses/confirmation. A server acknowledgement is distinct from
refresh failure. Conflict/unknown outcome blocks another write until refreshed data
and a new explicit confirmation. Aborting fetch is NOT a rollback guarantee.
No automatic write retry, effect-triggered renewal or bulk operation.

Status changes remain the existing separate API. The shared client gate prevents
status/renewal overlap in this list; no existing status database contract is changed.
A successful operation reloads canonical owner rows. Same-identity/same-filter refresh
keeps the local expanded view. Horse/wanted rows, editors, public search and all
applied SQL remain intact. This is not a global legacy-writer or SELECT-policy repair.

Validation target: 483 client assertions across seven explicit suites, TAP reporter,
serial suite execution (`--test-concurrency=1`), zero failures/skips/cancels/todos,
then the real project build. Preparation uses actual modules with synthetic transport,
clock/hooks/JSX; NOT real React DOM, Mac Next build, production HTTP or a browser test.
Serial execution avoids CPU contention in existing 1.5-second VM fixture limits;
no assertion or old VM timeout was removed. The returned installer ZIP determines
actual Mac test/build/staging success. No commit/push in the installer.

Next: run only the new client installer, review its ZIP and targeted local browser
checks (expired badge, cancel with no write, one deliberately chosen real renewal,
reload/search visibility, paused/sold, filters, wanted/horse and narrow layout).
A browser confirmation DOES change that one existing listing's deadline in its
configured database. Do not create arbitrary fixtures or renew all listings.
After accepted browser evidence, prepare a separate scoped finish and verify the
actual frontend deployment. Do not replay old scripts or edit COMPLETE journals.

---

<!-- SELQIRO_LISTING_RENEWAL_PRODUCTION_DOCUMENTED_20260929 -->
## 29 September 2026 — Ordinary-listing renewal is production-applied

This current entry supersedes older renewal SOURCE ONLY / next-preflight text.
The 28 September 21:14:55–21:16:51 (+03) user rollout applied and verified
`20260928160000_add_owner_listing_activity_renewal.sql` at project
`vyjletlmwoiwxsnsunlm`. Source was clean, remote-equal
`d1f6bae1ea57ba78bec87f025c4d5df1d6e7ecef` in that run; not a new live observation.
History is 23/23 with no pending post-dry-run migration. The apply journal ends
COMPLETE. ChatGPT's later "Thinking failed" did not mean the database apply failed.

Canonical evidence and precise bounds: see the current section of
`docs/architecture/owner-listing-activity-renewal-v1.md`. The reviewed result is
`listing-renewal-production-rollout-20260928-211455-2k5t_ztu.zip`.
The additive RPC was NOT called: no listing deadlines or application rows changed.
My Area expiry presentation and renewal button are still unconnected. Existing
ordinary/horse owner editing, wanted summaries and public search remain working.

This checkpoint changes only the four current docs and that architecture contract.
Use the new docs-result ZIP for its actual build, commit, push and final Git status;
this entry cannot know its own future commit hash. No SQL/test replay or deployment
verification occurs in the docs runner. The earlier 74 isolated-PG assertions stay
historical evidence, not production HTTP, concurrent-connection or load coverage.

Next after reviewed docs completion: one typed owner expiry/renewal client step,
then build and targeted desktop/mobile browser testing before its source finish.
Keep renewal explicit/free, expected-deadline CAS, server UTC 90 days, no automatic
stale retry, no implicit paused/sold activation and no creation-order ranking bump.
Do not rerun completed scripts, edit applied migrations or touch live journals.
Broad listing SELECT policies and legacy direct writers remain separate launch
boundaries. Keep launch publish/find/contact/manage; no speculative future modules.

---

<!-- SELQIRO_PUBLIC_SEARCH_CLIENT_BROWSER_ACCEPTED_20260927 -->
## 2026-09-27 — Public listing search client browser accepted

This dated entry supersedes the earlier failed-input/repair next-task entries.
The public listing search now has user-confirmed working input and filters in the
local browser. URL state survives reload. Keep immediate controlled-input state
separate from router/history synchronization; the tested stale-echo protection and
regression tests must remain intact.

Browser acceptance is user evidence, not an automated browser run by the finisher.
On 27 September the user reported: "testimisel on korras, peale lehe värskendamist
otsing ja filtrid säilivad". Screenshots show keyword results, category narrowing,
Paide/Türi location filtering, the Aravete empty state and the narrow-screen layout.
The 21:09–21:10 Mac repair run passed 376 synthetic client checks and the real build.
Evidence: `public-search-input-fix-20260927-210957-em02r8f_.zip`, SHA-256
`b591d38d3efe99d8fc775b7533b864eace8e5fe211931b08d56d15abae66f2f4`.
All 291 files / 290 manifest hashes / CRC and 267 source hash/blob/length triples
were reviewed. The seven corrections match the prepared repair byte-for-byte.

Finish only this 19-file client/test/documentation checkpoint from `dda6bf259f9e521ee67f512a3b59d9319cb4adf2`.
Only five documentation files change during the finish; tested application and
test bytes remain unchanged. The finish requires a fresh build, exact staged scope
and explicit COMMIT PUSH consent. Actual source/remote completion belongs to the
returned result; deployment is not implied by a push.

Next after reviewed completion: verify that exact frontend commit and smoke-test
public anonymous search and detail return. Do not claim multiple-page live browser
coverage from the supplied one/two-result screenshots. No arbitrary test listings.
No new SQL, publication, images, Energy or advanced search features in this finish.
Keep launch focused on listings, services, contact and management.

---
<!-- SELQIRO_PUBLIC_SEARCH_INPUT_REPAIR_20260927 -->
## 2026-09-27 — Public search input-state correction (browser acceptance pending)

The 20:13 client installation passed build and 360 synthetic module checks, but
its real manual browser test FAILED: query and location could not retain typing,
and category/condition selections did not affect results. Do not commit that
candidate or treat its READY_FOR_BROWSER result as browser acceptance.

Cause in `usePublicSearchUrl`: controlled fields were rendered only from
`useSearchParams`; the event handler changed history/ref without updating React
state. It forwarded `window.history.state`, including internal Next router markers,
which bypasses the framework's external-URL notification. The old test fixture
read window.location directly and could not expose the stale router snapshot.

Bounded client repair:
- React state updates synchronously during each input/select event.
- A current-input ref composes successive field changes, without being reset by
  every router render; page offset resets on filter changes as before.
- Native history uses `replaceState(null, "", url)` so Next copies its own metadata.
- URL/Back/Forward synchronization is separate; stale router echoes cannot overwrite
  newer input. A popstate outside the search route does not reset this page.
- Exact text/unfinished spaces survive; history failure keeps input and shows an
  error rather than performing a silently broadened search.
- Existing debounce, abort/stale-result guards, return context and RPC are unchanged.

The correction touches two existing client/test files and these five existing
documents. It retains the original 19-file staged candidate at `dda6bf2`; no commit,
push, package change, SQL, migration, identity/write, publication, image or Energy
change is included. All 22 migration bytes remain guarded. Do not rerun the first
client installer or any completed database/verification scripts.

Validation: the added router-state regressions reproduce the original failure.
The repair runner requires all 376 module checks and a fresh full project build.
These are synthetic hook/router/transport tests, NOT React DOM/Next/browser or
live RPC tests. User acceptance of typing, filters, refresh/Back and narrow layout
is still required; inspect the new result ZIP before the separate commit step.

<!-- SELQIRO_PUBLIC_LISTING_SEARCH_CLIENT_20260927 -->

## 27 September 2026 — Public listing search client candidate

Base: `dda6bf259f9e521ee67f512a3b59d9319cb4adf2` (five rollout/launch-focus docs,
build, committed/pushed, clean and remote-equal in the 19:18–19:19 user run).
Both search migrations were already applied and verified earlier on 27 September;
their 22-version source tree is unchanged. Do not repeat server steps.

One client feature connects `/v2/products` to `search_public_listings_v1`:
- existing global taxonomy, plain AND keywords, condition, city/country substring,
  newest order, 24-item server pages; no price/currency/nearby/purpose/horse promises;
- scalar URL parameters preserve criteria and page on refresh/detail return;
  edits reset offset; malformed/duplicate/unsupported filters show an error;
- 300 ms debounce, cancellation on scope change, 15 s client timeout, stale-result
  rejection and account-scoped response state; no automatic retry/fallback feed;
- exact response envelope/field/count/page validation, bigint strings retained,
  no arbitrary details, per-card enrichment or guessed currency;
- sticky compact search below the measured V2 header; native modal filters,
  independent panel state, close/Escape retain values, no query on opening/closing;
- keyboard/native-link cards, modifier-click preserved and no automatic prefetch;
  existing tab-local return context reused with search-only position restoration;
- discovery mock offers/services and unsupported control promises removed from
  this route only. Real existing services, owner features and other routes remain.

Sources are prepared, not a claim of installation/deployment. The installer must
verify clean exact base/source/index, run client tests and real build, then stage
only this package. It never commits/pushes or executes DB/SQL/Docker/Supabase.
Read its returned result for actual test/build/state evidence. Browser QA pending:
keywords, category hierarchy, location/condition, empty/error/retry, pages,
return position, closed-panel preservation, mobile/keyboard and owner regressions.
Do not rerun the installer after a failure; return its ZIP without resetting files.

---

<!-- SELQIRO_PUBLIC_SEARCH_PRODUCTION_COMPLETE_LAUNCH_FOCUS_20260927 -->
## 2026-09-27 — Launch focus and completed search server rollout

Current user decision: launch usefulness takes precedence over completing the
long-term platform vision. Knowledge, news and future business capabilities are
NOT launch prerequisites. Decide whether to implement them after real adoption
and feedback. Preserve modular boundaries and documented extension points; do not
build speculative tables, endpoints, empty modules or new infrastructure merely
to call them a foundation. Existing working features are not deleted by this decision.

The launch direction remains publish/find/contact/manage for listings and services.
No mediated user-to-user transactions or complex booking engine at launch. Keep
manual creation/search usable and optional AI quiet. This scope decision does not
silently revoke existing safety, identity, privacy or Energy/payment requirements.
Ship coherent user-visible steps; do not open an unrelated feature before closing
and testing the current one. Future extensibility is not a reason to delay launch.

Search source is committed at `206892e742a53500dc64b42d1baa2c3389172a02`.
The 27 September 10:15–10:17 (+03) verification-only run confirmed both production
migrations `20260926120000` and `20260926180000`: 22/22 history, exact source SQL,
function contracts/ACLs, valid-ready-live GIN and unchanged remaining public DDL.
The earlier collation stop was a verifier representation mismatch (`["0"]`), not
permission to replay. The original two journal records were preserved and one
COMPLETE record appended locally. Do not rerun completed apply/verification/test
scripts or edit either applied migration. Full schemas stay private on the Mac.

Search UI is still NOT connected. Next user-visible scope is the typed ordinary-
listing keyword client, existing supported general filters, compact sticky search
and a closable filter panel, pagination and detail-return context. No new SQL is
required for this scope. Existing horse owner editing/wanted rows remain working.
The server does not yet search public horse offers or generic buy/rent intentions;
price ranges, currency inference and distance ordering are not supported here.

# AI_MEMORY

VERSION: 2.0

## PROJECT

Type:
Marketplace + Knowledge Platform + AI Gateway

Primary goal:
Help people solve real-world problems.

Marketplace is only one module.

---

## MARKETPLACE

Participation should remain as open as possible.

Community growth is more valuable than restricting participation.

Listings are encouraged.

Services are encouraged.

Businesses are encouraged.

---

## BUSINESS MODEL

Revenue comes from added value.

Never from restricting participation.

Users pay for capability.

Not for permission.

---

## ENERGY

Internal architecture name:
Energy

User-facing name:
Energy Credits

Purpose:
Measure consumption of optional high-value capabilities.

Examples:

- AI assistance
- Knowledge databases
- VIN decoding
- Compatibility search
- Image analysis
- Translation
- Promotion
- Boost
- Automation

Marketplace participation should not consume Energy.

---

## ACCOUNTS

All accounts are equal.

Differences come from:

- Energy balance
- Optional subscriptions
- Business tools

Subscriptions provide larger Energy packages.

Not exclusive access to the marketplace.

---

## COMMUNITY

Community comes before revenue.

First user from every country matters.

Country Pioneer program planned.

Marketplace value grows through participation.

---

## AI

AI is an assistant.

AI is not the product.

Three layers:

1. Portal Assistant
2. Knowledge Assistant
3. Expert AI

AI should never interrupt users.

AI is invited.

AI respects privacy.

---

## KNOWLEDGE

Knowledge is a core module.

Knowledge comes from:

- databases
- documentation
- experts
- AI
- trusted sources

Selqiro connects users with knowledge.

It does not attempt to own all knowledge.

---

## PRIVACY

Collect only necessary information.

AI only receives information required for the current task.

Privacy is a competitive advantage.

---

## ARCHITECTURE

Small modules.

Hooks.

Components.

Shared libraries.

One Source of Truth.

Whole-file replacement.

Copy → Verify → Replace.

Documentation grows with code.

Architecture before features.

---

## LONG TERM

Every architectural decision should work:

- today
- after one year
- after ten years
- with ten million users

---

## CURRENT FOUNDATION

Knowledge System established.

Engineering Standard established.

Foundation Sprint in progress.

Current direction confirmed.

## COMMERCE

Selqiro should be commerce-ready but not webshop-first.

V2 Launch should not include a full webshop.

Future commerce may grow from Brand Space if real user behavior shows demand.

Do not design V2 around cart and checkout.

Design Brand Space so that commerce can be added later without rewriting the architecture.

## ENERGY_ARCHITECTURE

Energy belongs to wallets, not directly only to accounts or identities.

Recommended model:
Account = login
Identity = public actor
Billing Entity = who pays
Energy Wallet = spendable balance
Energy Transaction = audit trail

Energy user-facing name:
Energy Credits

Energy should be used for optional capability, not normal participation.

Business accounting requires billing entity separation.

Do not mix private and business Energy spending.

Energy recognition should be for positive community contribution only.

Do not reward reports with Energy.

Energy must not become inflationary.

## DISCOVERY

Discovery is not advertising.

Selqiro sells useful discovery opportunities, not noisy attention.

Today's Story is the most valuable discovery surface.

There is one primary story slot.

It can rotate between country story and worldwide story.

Default concept:
60 percent country
40 percent worldwide

Paid discovery must be contextual and clearly marked.

Organic ranking must remain trustworthy.

Featured content can appear in discovery areas and also in its normal organic position.

Do not show irrelevant paid content inside unrelated searches.

Today's Story content must be moderated.

Politics, protest campaigns and divisive content are not suitable for Today's Story.

Discovery should create curiosity, not interruption.

## MODERATION

Moderation protects trust.

AI can assist moderation but should not be the final authority for sensitive cases.

Today's Story needs stronger moderation than normal listings because it is high visibility.

Political ads, protest campaigns, ideological campaigns and divisive content are not suitable for Today's Story.

Reports create review signals, not automatic punishment.

Private messages are not casually inspected.

Admin access should be based on reports, support cases and safety needs.

Revenue must never override moderation rules.

## ACCOUNTING_PAYMENTS

Selqiro should not build its own payment infrastructure.

Use trusted payment providers such as Stripe.

Selqiro stores Energy ledger and internal business logic.

Money buys Energy.

Energy is spent inside Selqiro.

Business billing requires billing entity separation.

Personal and business purchases must not be mixed.

Launch does not require full Merit integration.

Merit and other accounting providers should be added later through accounting adapter architecture.

Payment provider webhook is source of truth for payment success.

Every Energy movement must be ledgered.

## TRUST

Trust is a core platform layer.

Launch should begin with quiet trust signals, not public star ratings.

Public reviews and reputation can come later.

Trust layers:
- account trust
- identity trust
- business trust
- listing trust
- service trust
- message trust
- discovery trust
- future Knowledge trust

Verified business should only be used when verification is real.

Privacy is part of trust.

Trust should be calm and not make the platform feel suspicious by default.

## LISTING_METRICS

Launch decision:
Exact listing statistics are visible only to the listing owner.

Public users do not see exact view counts, save counts or contact counts during launch.

Reason:
Early marketplace metrics may be small and could create the wrong impression.

Future:
Soft public signals such as "Popular" or "Getting attention today" can be considered after Selqiro has enough real usage.

## LISTING_DETAIL_DISCOVERY

Listing detail pages should show contextual discovery.

After main listing info, show:
- featured similar listings
- featured nearby services related to the listing
- normal similar listings when useful

Featured content must be contextual.

Do not show unrelated paid content on detail pages.

"Show more" expands the full listing information, including full description and technical details.

## BRAND_SPACE_PRESETS

Brand Space uses one shared foundation with presets and enabled modules.

Launch presets:
- Simple Seller
- Service Provider / Local Business
- Local Producer / Professional Seller

Preset is only a starting configuration, not a limitation.

Modules can be enabled later.

Important modules:
- Listings
- Services
- Product Showcase
- Updates
- Contact
- Trust basics

Future enterprise modules are not required for Launch.

## QUICK_UPDATES_AND_TEMPORARY_LOCATIONS

Brand Space should support a Quick Update module.

Quick Update is for current useful information:
- temporary service location
- fresh availability
- seasonal offer
- free time slot
- important short announcement

If no active update exists, no empty module is shown.

Service providers can use temporary service location.

Launch concept:
- one free temporary service location per day
- additional temporary locations use Energy
- temporary location can gain more visibility if tied to service highlighting
- all temporary updates expire automatically and are logged

Service highlighting duration pricing:
- 1 day highest cost per day
- 14 days medium cost per day
- 30 days lowest cost per day

Misleading temporary locations reduce trust and can be moderated.

## TEMPORARY_LOCATION_PRICING_UPDATE

Temporary service location Energy model is duration-based.

Launch:
- one free temporary location update per day
- paid 1 day access
- paid 14 day access
- paid 30 day access

Longer access is cheaper per day.

30 days should be the most cost-effective.

Paid access allows updates to one active temporary location, not many simultaneous locations.

When the provider updates location, previous active temporary location is replaced.

Service highlighting is separate but can increase visibility of the active temporary location in relevant local discovery.

## LAUNCH_ENERGY_PAYMENTS_CORRECTION

Energy and payment core must be part of V2 Launch.

Reason:
Selqiro revenue depends on paid optional capabilities from the beginning.

Launch must support:
- Energy purchase
- payment provider webhook
- Energy wallet
- Energy ledger
- Energy spending for Today's Story / featured discovery / service highlighting
- basic payment history
- receipt or invoice link

Launch does not need full Merit integration or complete accounting automation.

But paid discovery must not launch without reliable Energy ledger and payment confirmation.

## LIVE_SERVICES

Launch only needs simple Quick Update and one active temporary service location.

Future Live Services module can support businesses with multiple mobile units, such as tow trucks.

Public profile should not show every driver update as a noisy feed.

Instead:
- profile shows compact availability summary
- search/discovery uses active unit locations
- driver role can update only assigned unit
- owner/manager can manage units
- Energy can price active mobile units by duration and count

Avoid exact public GPS by default.

Use area-level availability.

## OPTIONAL_FIELDS

Service price is optional.

If a provider does not add price, public view should not show an empty price field.

General rule:
Show what exists.
Hide what is empty.

Owner view may suggest completing missing fields.
Public view must stay clean.

## SERVICE_PROVIDER_PROFILE_FINAL

Service provider profile visual direction is accepted for launch.

Profile uses:
- cover image
- logo/avatar
- business name
- short description
- Quick Update if active
- temporary location if active
- service cards
- service detail modal
- Follow instead of Save
- no public ratings at launch

Service CTA:
Use "Küsi abi", "Võta ühendust" or "Sõnum".
Avoid "Telli nüüd" unless true instant ordering exists.

Service card opens modal with more details and contact action.

Hide empty optional fields.

## UNIFIED_PROFILE_HEADER_AND_UPDATES

All profile types should use the same public header foundation.

Header:
- cover image
- avatar/logo
- name
- short description
- location/area
- trust signals
- primary contact action
- Follow action

Profile differences come from modules below the header.

Use "Jälgi" for profiles, not "Salvesta".

Use universal top action such as "Kirjuta" or "Võta ühendust".

Service-specific action "Küsi abi" can appear inside service detail modal, Quick Update or temporary location card, not necessarily as the global profile header action.

Updates and Quick Update are one system:
- Updates = history
- Quick Update = active highlighted update at top
- if no active update, hide Quick Update box

## MY_AREA

User-facing Estonian name:
Minu ala

My Area is private management workspace.

Public Profile = what others see.
My Area = where owner manages identity, profile, listings, services, updates, Energy, billing and settings.

Active identity must always be visible.

Show only relevant sections based on enabled modules and permissions.

Main sections:
- Overview
- Profile
- Listings
- Services
- Product Showcase
- Updates
- Messages
- Energy
- Billing
- Settings
- Blocked users
- Admin if permitted

My Area should stay simple for small users and expand for businesses.

## JOBS

Initial Jobs model should be employer-side.

A business is looking for a worker.

Do not start with personal "looking for work" listings.

Jobs should be simple:
- title
- company
- location
- optional salary
- optional employment type
- description
- contact/apply action

Jobs are a Brand Space module and a future My Area section.

Jobs are not required for V2 Launch unless simple to add.

Future:
job alerts near me, featured jobs, simple application flow.

## ENERGY_PAYMENT_FLOW

Energy purchase has two UX modes.

Energy page:
Buy packages such as Starter / Professional / Business.

Inside paid action:
Selqiro calculates missing Energy automatically and offers "Add missing Energy and continue".

Do not call this "custom amount" in the main UX.

If paid action requires moderation, reserve Energy first.
Spend only after approval.
Refund/release if rejected according to policy.

Webhook confirmation from payment provider is source of truth.

## ENERGY_PAYMENT_FLOW_LOCKED

Energy Payment Flow is locked for V2 Launch.

Use:
- "Lisa puuduv Energy ja jätka"
- "Jätka turvalisse maksesse"

Do not show Selqiro as collecting card data.

Payment happens through trusted payment provider.

Launch does not need save-card UX.

For Today's Story and other moderated actions:
Energy is reserved until review decision.

Use fair refund wording:
If Energy has already been used for an active service, refund may not always be possible.

Energy/payment UX should not be redesigned unless implementation exposes a major issue.

## MESSAGE_PRIVACY

Selqiro does not read private messages by default.

Admin/support/developers should not casually access message content.

Message content can be accessed only case-by-case:
- user reports conversation
- user asks support for help
- fraud/safety case
- valid legal request

During V2 Launch, AI does not access private message content at all. Future opt-in AI assistance may be considered later after a separate privacy review.

Access must be limited, justified and logged.

This should be user-facing in Selqiro principles and privacy policy.


## AI_MESSAGE_ACCESS_LAUNCH_DECISION

Launch decision:
AI does not read private messages during V2 Launch, even with user permission.

Reason:
Selqiro's first privacy promise should be simple and clear.

Private messages stay private.

Future:
AI-assisted message writing, summarizing or reporting may be considered later as an explicit opt-in feature after user trust, UX and privacy policy are clear.

## ADMIN_MODERATION_FLOW

Admin Launch foundation:
- reports queue
- identity overview
- listing overview
- service overview
- Today's Story review
- Energy/payment visibility
- audit log foundation
- message privacy case concept

Admin must not casually browse private messages.

Message content can only be accessed through a case:
- reported conversation
- support request
- fraud/safety case
- legal request

Admin actions should be logged.

Today's Story cannot be published only because it was paid.
Trust comes first.

Admin should be case-based, privacy-respecting and structured.

## ADMIN_ENERGY_ADJUSTMENTS

Admin must be able to add or remove Energy when needed.

Use cases:
- technical correction
- failed paid action
- goodwill
- reward / recognition
- Country Pioneer
- beta tester
- fraud reversal

Admin must not directly edit balance.

Every admin Energy change creates an Energy transaction and audit log.

Admin selects wallet:
- personal wallet
- business wallet
- identity-related wallet

User can see admin-added Energy in Energy history.
Internal admin notes remain private.

## MODULAR_ADMIN

Admin should be modular.

Use admin shell + admin modules.

Do not build one giant admin page.

Each feature that needs admin support should add a module:
- reports
- identities
- listings
- services
- Today's Story
- Energy/payments
- jobs later
- Knowledge later
- Live Services later

Each module should have:
- overview
- list/queue
- detail view
- actions
- notes
- audit history
- permissions later

Admin must stay case-based and privacy-respecting.

## ADMIN_AI_TRIAGE

Admin should be modular and AI-assisted.

AI does first-pass triage:
- green = safe/simple
- yellow = uncertain, escalate
- red = high-risk, urgent review

AI can help with:
- reports
- Today's Story review
- support questions
- suspicious content
- repeated system issues
- multi-country admin workload

AI Signals should detect recurring problems such as payment errors, upload failures, localization confusion.

AI reduces admin workload but sensitive decisions remain human-controlled.

## MULTILINGUAL_ADMIN_AND_CASE_OWNERSHIP

Admin cases should support original text + AI translation for non-private content.

Original is source of truth.

AI translation is a working aid.

Admin can write reply in working language and have it translated to user language.

Store both original admin reply and translated user-facing reply.

Private messages exception:
AI does not translate or analyze private messages during V2 Launch.

Case ownership:
Admin clicks "Take case"; case becomes assigned/locked.
Other admins see who is handling it.
Lock can expire or case can be reassigned.

Future routing:
manual, round robin, balanced, country, language, risk, module.

AI Signals:
detect recurring problems like payment errors, upload timeouts, localization confusion, repeated support issues.

## V2_BUILD_PLAN

Decision:
Build Selqiro V2 as a clean new V2 layer inside the existing repo.

Do not endlessly patch old large files.
Do not start a totally new repo from zero.

Reuse:
- Supabase
- auth
- existing database where suitable
- working API/RPC logic
- existing messaging logic where useful
- existing admin foundation where useful

Rebuild:
- UI
- layout
- navigation
- profiles
- discovery
- listing cards/details
- My Area
- services UI
- Energy UI
- admin UI visual layer

V2 can initially live under /v2 routes.

Development rule:
one module at a time, build, test, commit.

Build phases:
1. V2 shell/navigation
2. design system components
3. product discovery
4. listing detail
5. public profile / Brand Space
6. My Area
7. services and quick updates
8. messaging visual refresh
9. Energy/payments
10. admin/moderation
11. jobs later
12. launch QA

## V2_HOMEPAGE_MODULE_ORDER

V2 homepage order:
1. Today's Story
2. Start search direction: Products, Services, Jobs
3. Today to discover
4. Featured products near user
5. Featured services near user
6. Daily Discovery later

Homepage should feel alive but not restless.

Avoid constant auto-moving carousels.

Use manual horizontal scroll, session/page-refresh variation and fair rotation.

Do not change visible content while user is actively reading or interacting.

Featured content rotation must consider location, relevance, fairness, paid rules and trust.

## PRODUCT_DISCOVERY_LOCATION_SORTING

Default product discovery sorting is "Sinu lähedal", not "Uuemad ees".

"Sinu lähedal" means smart nearby ranking:
distance + relevance + freshness + quality + trust.

Selqiro starts from user's selected location and expands automatically when nearby results are limited.

Location change should remain possible, but launch UI should keep it simple.

Global search is a separate mode and should not rely mainly on distance.

Country-specific search can come later when multi-country usage grows.

## LOCATION_PRIVACY

Selqiro is local-first, but private sellers should not be encouraged to publish exact home address.

Private/simple seller default:
- city/area
- approximate distance
- wording like "Paide piirkond · umbes 12 km sinust"

Business default:
- may show exact public address if chosen

Listing detail should show a calm note:
"Asukoht on ligikaudne. Täpne koht lepitakse kokku müüjaga."

Distance precision must match location precision.

Do not treat approximate location as suspicious.

## PUBLIC_PROFILE_MODULE_PLACEMENT

Desktop public profile layout:
Left/main column:
- Quick Update
- Product Showcase
- Listings
- Services

Right/supporting column:
- profile information
- location
- latest updates

Latest updates should be on the right on desktop, like the reference layout.
Quick Update remains prominent near top.
On mobile, sections can stack.

## V2_HEADER_ACCOUNT_VISIBILITY

V2 header should show active identity and account access.

Logged in:
- Sõnumid
- Minu ala
- Tegutsen kui: active identity
- Logi välja

Email does not need to be constantly visible in the header.

Email belongs in account settings or future account dropdown.

My Area:
Updates are managed content and can appear in the main flow with listings/services/product showcases.

## MY_AREA_IDENTITY_PREVIEW

My Area should show active identity visually but compactly.

Use:
- small avatar/logo in global V2 header
- compact identity preview in My Area overview
- small public profile preview in "Vaata avalikku profiili" card

Do not use full public profile header inside My Area.

Reason:
My Area is private management workspace, not public profile view.

Email does not need to be always visible.
Active identity must be visible.

## V2_SERVICES_SKELETON

V2 Services page includes:
- local-first services discovery
- Quick Update / temporary service location
- featured services
- nearby services
- service cards
- service detail modal

Service card opens modal to keep context.

Service price optional.

Temporary service location can make a service visible in relevant local discovery during active time window.

## DISCOVERY_WORDING_LOCATION_NEARBY

Do not mix "Minu lähedal" and "Sinu lähedal" in controls.

Use:
- control: "Asukoht: Paide"
- sorting: "Sinu lähedal"
- section heading: "Sinu lähedal"

Reason:
Location is a setting.
Nearby/relevant is ranking.
Near you is a user-facing section heading.

Default visible sorting label is Near you. Internally, ranking may still consider freshness, quality and trust.

## PRODUCT_DISCOVERY_RELATED_SERVICES

Product Discovery can show a narrow related services strip.

Heading:
Kasulikud teenused selle otsingu juurde

Listing detail heading:
Selle tootega seotud teenused

Show only services that are:
- highlighted / paid visibility
- related to the product search/category
- useful to the user

If no related highlighted service exists, hide the strip.

Prefer closer services, but a farther service can appear if it strongly matches and no close match exists.

Do not show unrelated paid services.

## V2_SERVICES_DISCOVERY_ORDER

Services page order:
1. Compact search
2. Featured services near user
3. Quick updates / temporary service locations
4. Organic services near user

Search affects all three:
featured, quick updates, organic results.

Featured services must match query/category/context.
Quick updates must be time-relevant and contextual.
Paid visibility does not override relevance.

## PRODUCT_DISCOVERY_SEARCH_PLACEMENT

Product Discovery search controls should be in the same top section as the title/location summary, matching Services Discovery.

Order:
1. title + location summary + compact search/filter controls
2. featured products
3. related highlighted services
4. organic products

Keep Products and Services discovery patterns consistent.

## V2_ENERGY_SKELETON

V2 Energy route:
/v2/energy

Includes:
- wallet balance
- package purchase skeleton
- missing Energy flow
- reserved Energy
- Energy history
- secure payment explanation
- billing/receipt placeholder
- admin adjustment explanation

No real payment integration yet.

## WELCOME_ENERGY

New users should receive Welcome Energy if possible.

User-facing name:
Tervitus Energy

Recommended starting amount:
100 Energy, configurable.

Purpose:
Let users try paid value-added features like highlighting before buying Energy.

Rules:
- ledger transaction required
- type: welcome_grant
- visible in Energy history
- not cash
- not silently added
- abuse-aware
- one grant per account/eligible user

## V2_ADMIN_SKELETON

V2 admin route:
/v2/admin

Includes:
- modular dashboard
- case queue
- case detail
- AI triage
- AI Signals
- Energy/payment adjustment concept
- audit log preview
- multilingual original + AI translation example
- case ownership / Take case

Admin must be permission-protected before launch.
No casual private message access.

## V2_SKELETON_CHECKPOINT

First V2 skeleton phase is complete.

Created routes:
- /v2
- /v2/products
- /v2/listing/[id]
- /v2/profile/[slug]
- /v2/my-area
- /v2/services
- /v2/energy
- /v2/admin

These are skeletons, not fully connected to real data.

Next recommended phase:
connect real data gradually, starting with active identity and Product Discovery.

Do not add more large skeleton pages before checkpoint/testing.

## V2_PRODUCTION_ARCHITECTURE_DECISION

After V2 skeleton checkpoint:
Do not directly connect data into skeleton pages yet.

First define clean V2 production architecture.

Decision:
- same repo
- new clean V2 production layer
- old portal is reference only
- V2 skeleton is UX reference only
- production code separates data, feature logic and UI

Avoid launching complex hidden logic:
- profile quality ranking
- listing quality ranking
- AI content ranking
- private message AI
- advanced fraud automation
- live multi-driver services

Launch principle:
small, stable, understandable.

If feature may create instability or confusion, defer it.

Quality is more important than speed.

## AI_IMAGE_CATEGORY_ASSIST_LAUNCH

AI image category assist is included in V2 Launch.

It is user-confirmed, not automatic final decision.

Product listing:
image -> AI suggests category/title/brand/model -> user confirms or edits.

Service:
image + title/description/context -> AI suggests service category -> user confirms or edits.

Use mode:
- product_listing
- service
- product_showcase later
- job/event later

AI must choose from category tree values.
Use normalization + alias mapping + validation.

Manual category selection must always be available.

If AI fails or is unsure, user chooses manually.

## V2_PRODUCTION_SOURCE_STRUCTURE_STARTED

Production V2 source structure starts under src/.

Initial modules:
- src/shared/supabase
- src/shared/auth
- src/entities/identity
- src/features/v2-shell

Old code remains reference only.

Do not copy old SiteHeader directly.

Next production step:
create active identity entity API and V2 identity badge using that API.

## V2_ACTIVE_IDENTITY_MODULE

First production data module:
active identity in V2 header.

Created:
- getMyIdentities
- getActiveIdentity
- setActiveIdentity
- V2IdentityBadge
- V2AccountActions

Old SiteHeader was not copied.

V2Shell now uses V2AccountActions.

Active identity is loaded through src/entities/identity API.

## LISTING_ENTITY_FOUNDATION

Listing entity foundation created under src/entities/listing.

Includes:
- ProductListingCard
- ProductListingDetail
- getProductListings
- getListingById
- listing image sorting/primary selection
- price/location/distance formatting
- mappers

Old marketplace RPCs used:
- get_marketplace_listings
- get_marketplace_listings_nearby

Next step:
connect /v2/products to getProductListings without putting Supabase calls in UI components.

## V2_PRODUCT_DISCOVERY_FIRST_DATA_CONNECTION

Connected V2 Product Discovery organic results to listing entity API.

New feature files:
- useProductDiscoveryListings
- ProductListingCard
- ProductResultsSection

UI does not call Supabase directly.

Only organic results connected for now.

Featured products, related services, filters and pagination remain later.

## V2_LISTING_DETAIL_FIRST_DATA_CONNECTION

Connected /v2/listing/[id] to listing entity API.

New feature files:
- useListingDetail
- ListingDetailPage

Route passes id to feature component.

getListingById enriches seller name/slug from identity_profiles when possible.

UI does not query Supabase directly.

## V2_LISTING_DETAIL_DATA_POLISH

Listing detail polish:
- numeric price strings like "99000" should display with currency, e.g. "99 000 €"
- getListingById enriches seller name/slug from identity_profiles first, then profiles fallback
- keep price formatting and seller enrichment inside listing entity layer

## V2_LISTING_SELLER_AVATAR

Listing detail supports sellerAvatarUrl.

getListingById enriches it from identity_profiles.avatar_url when possible.

Listing detail UI shows:
- seller logo/avatar if available
- first letter fallback if no avatar exists

## V2_LISTING_SELLER_CONSISTENCY_FIX

Product Discovery and Listing Detail seller mismatch fixed.

Listing Detail now:
1. loads direct listing row
2. applies marketplace snapshot seller fields if available
3. enriches by seller_slug from identity_profiles
4. enriches by identity_id from identity_profiles
5. falls back to legacy profiles only last

Future:
create dedicated get_marketplace_listing_by_id RPC.

## V2_LISTING_SELLER_AVATAR_PUBLIC_RPC

If V2 listing detail has seller_slug, enrich seller visual data through get_store_by_slug.

Order:
1. marketplace snapshot
2. get_store_by_slug
3. identity_profiles by slug
4. identity_profiles by identity_id
5. profiles fallback

This is needed because public avatar/logo may come from the public store/profile RPC.

## V2_PUBLIC_PROFILE_FIRST_DATA_CONNECTION

Connected /v2/profile/[slug] to profile entity API.

Uses get_store_by_slug through getPublicProfileBySlug.

Real data:
- displayName
- avatarUrl
- bannerUrl
- bio
- location
- identityType

Still skeleton:
- showcases
- listings
- services
- updates

## V2_PUBLIC_PROFILE_LISTINGS_CONNECTED

Public profile "Müügis praegu" now uses real listings.

New files:
- getListingsBySeller
- usePublicProfileListings
- PublicProfileListingsSection

Listings query:
- identity_id if available
- fallback user_id if legacyUserId
- status active
- active_until > now
- order created_at desc
- limit 12

Still skeleton:
- showcases
- services
- updates

## PUBLIC_PROFILE_HORIZONTAL_SCROLL_FIX

Public profile horizontal card rows must be contained.

Use:
- grid minmax(0,1fr)
- main content min-w-0
- section overflow-hidden
- scroll wrapper max-w-full overflow-x-auto overscroll-x-contain
- cards flex-none fixed width

Do not allow profile listing carousel to create body-level horizontal scroll.

## V2_MY_AREA_LISTINGS_CONNECTED

V2 My Area "Sinu kuulutused" connected to real data.

New files:
- getMyIdentityListings
- useMyAreaListings
- MyAreaListingsSection

Uses get_my_identity_listings RPC through listing entity API.

UI does not call Supabase directly.

Still later:
- edit
- delete/restore
- status changes
- store category assignment
- pagination

## V2_MY_AREA_LISTING_ROW_ALIGNMENT

My Area listing rows use fixed desktop columns:
- listing info
- price
- status
- actions

This prevents price/status/buttons from appearing in different places per row.

Mobile can stack.

## V2_DISABLED_UNFINISHED_ACTIONS

Do not show unfinished actions as active.

Example:
My Area listings:
- Vaata works
- Muuda is disabled as "Muuda hiljem" until edit flow is built

Quality-first rule:
No silent dead buttons.

## V2_LISTING_EDIT_PLAN

V2 listing edit must be built carefully in phases.

Do not copy old My Page edit code directly.

Route:
- /v2/my-area/listings/[id]/edit

Phase order:
1. read-only edit route skeleton with owner check
2. basic fields save
3. location edit
4. category/details edit
5. store category assignment
6. image manager
7. AI assist

Image editing is separate from basic listing edit.

No dead buttons.

Editing changes production content, so each phase must be small and tested.

## V2_LISTING_EDIT_READ_ONLY_ROUTE

Created /v2/my-area/listings/[id]/edit.

Current behavior:
- read-only edit shell
- owner check
- loading/error/not found/forbidden states
- save disabled
- image edit disabled

No data is changed yet.

Next:
basic save for title/description/price/condition/status.

## V2_LISTING_EDIT_BASIC_SAVE

V2 listing edit basic save is working.

Editable fields:
- title
- description
- price
- condition
- status

Still not editable:
- images
- category
- location
- dynamic details
- AI assist

Implemented with small modules:
- buildListingSearchText
- updateListingBasics
- useListingBasicsForm

The edit UI now has:
- dirty state
- save button
- saving state
- saved confirmation
- error state

Owner check remains required before saving.

## V2_LISTING_EDIT_DATE_FORMAT

Listing edit activeUntil is now formatted for display using Intl.DateTimeFormat.

This is display-only.

No database format change.

## V2_MY_AREA_LISTING_ACTION_LAYOUT

My Area listing rows use compact actions.

- image/title/meta opens public listing
- no separate Vaata button
- status dropdown is above edit button
- edit button stays below status
- this gives listing text more room

## V2_LISTING_VISIBILITY_DECISION

Visibility decision:

- public profile shows active + not expired listings only
- My Area shows active, paused and sold listings for management
- listing detail allows owner to open own paused/sold listing
- public viewer should not see paused/sold listing as a normal active listing
- inactive owner listing detail uses active identity seller fallback when marketplace snapshot is missing

## V2_LISTING_EDIT_STATUS_REMOVED

Listing status editing moved out of edit view.

Status is managed in My Area listing rows.

Listing edit now saves:
- title
- description
- price
- condition

It no longer sends status in updateListingBasics.

This prevents edit-save from accidentally overwriting active/paused/sold state.

## V2_LISTING_EDIT_PRIMARY_IMAGE

V2 listing edit can set an existing listing image as primary.

Final implementation uses Supabase RPC set_listing_primary_image_v2.

Reason:
- client-side direct listing_images update was unreliable with current RLS/table rules
- RPC can perform owner check and update image order server-side

Rules:
- selected image becomes is_primary true and sort_order 0
- other images become is_primary false and sorted after it
- listings.image fallback is updated after image order update
- upload/delete/full reorder are separate later steps

## V2_LISTING_EDIT_DELETE_IMAGE

V2 listing edit can delete existing listing images.

Implementation:
- delete_listing_image_v2 Supabase RPC
- owner check in database function
- last image cannot be deleted
- deleting primary image promotes next image automatically
- listing_images order is normalized after delete
- listings.image fallback is updated
- storage cleanup runs after DB delete succeeds

Tested:
- delete non-primary image
- delete primary image
- prevent deleting last image
- edit/My Area/products/detail views stay consistent

## V2_LISTING_IMAGE_UI_COMPACT

Listing edit image actions were moved under each thumbnail.

Each image card now has:
- ✓ Esimene / Esimeseks
- Kustuta
- Viimane pilt when only one image remains

This replaces separate long action rows and keeps image management usable with up to 10 images.

## V2_LISTING_UPLOAD_INPUT_AND_IMAGE_FOCUS

Fixed V2 listing edit image upload input.

Important:
- copy FileList to File[] before clearing input.value
- otherwise selected files may disappear before upload handler reads them

Also tuned listing image presentation:
- My Area listing thumbnails use a wider ratio
- product discovery card images use object-position center 42%
- goal is to reduce unwanted top crop on vehicle photos

## V2_LISTING_DETAIL_THUMBNAIL_GRID

V2 listing detail uses clickable thumbnail grid.

Important:
- route app/v2/listing/[id] uses components/v2/listing/V2ListingDetailPage
- wrapper delegates to src/features/listing-detail/components/ListingDetailPage
- thumbnails are buttons, not passive img elements
- thumbnail click changes selected main image
- previous/next buttons change selected main image
- thumbnails wrap into grid rows to avoid horizontal page overflow

## V2_LISTING_DETAIL_GALLERY_REVEAL_OVERLAY

V2 listing detail gallery arrows auto-hide and reappear reliably.

Final fix:
- when arrows are hidden, render transparent overlay over main image
- overlay listens to mouse/pointer/touch/focus
- interaction reveals arrows
- visible arrow layer has higher z-index than overlay
- when arrows are visible, overlay is not rendered

## V2_LISTING_DETAIL_MOBILE_SWIPE

V2 listing detail gallery supports mobile swipe.

Rules:
- touch start stores x/y
- touch end compares x/y movement
- left swipe = next image
- right swipe = previous image
- vertical scroll is ignored
- tap reveals gallery arrows

## V2_LISTING_DETAIL_MOBILE_GALLERY_POINTER_FIX

V2 listing detail mobile gallery uses pointer events.

Rules:
- hidden controls render a transparent overlay also on mobile
- overlay uses touch-action pan-y to preserve vertical scroll
- pointer down/up detects horizontal swipe
- left swipe = next image
- right swipe = previous image
- tap/reveal shows arrows again
- avoid pointermove reveal on mobile overlay because it can unmount overlay before pointerup

## V2_LISTING_DETAIL_HORIZONTAL_THUMB_STRIP

V2 listing detail gallery uses horizontal thumbnail strip.

Decision:
- prefer old-version style thumbnail strip over multi-row grid
- grid took too much space on mobile
- horizontal strip is compact and works on desktop/mobile

Rules:
- main image stays above
- thumbnails are in one horizontal scroll row
- thumbnail click changes selected main image
- arrows remain available and auto-hide
- mobile vertical scroll over main image must work
- image order source remains listing_images is_primary + sort_order

## V2_LISTING_DETAIL_IMAGE_LIGHTBOX

V2 listing detail supports image lightbox.

Rules:
- clicking main image opens large image overlay
- backdrop click closes overlay
- close button closes overlay
- overlay arrows change selected image
- swipe should not accidentally open lightbox
- image order source remains listing_images is_primary + sort_order

## V2_LISTING_EDIT_IMAGE_PREVIEW_AND_BADGES

V2 listing edit image manager rules:

- edit main image preview should avoid crop
- use object-contain for edit preview
- prefer original_url for edit preview where possible
- thumbnail number badges like "Pilt 2" are not needed
- keep only "✓ Esimene" marker for primary image
- keep Esimeseks/Kustuta actions under thumbnails

## V2_PRODUCTS_MOBILE_IMAGE_RATIO_ONLY

Decision:
- do not rewrite V2 listing detail gallery logic
- keep detail image open/enlarge/scroll behavior
- only tune product card image ratio on mobile

Product cards:
- mobile image should be closer to old version
- use 4:3-ish ratio to reduce excessive cropping
- image/text click still opens listing detail

## V2_LISTING_DETAIL_MAIN_IMAGE_CONTAIN

V2 listing detail main image should show the full vehicle/image on mobile.

Decision:
- match product card feel more closely
- use aspect 4/3
- use object-contain instead of object-cover for the detail main image
- keep horizontal thumbnail strip
- image order source remains listing_images is_primary + sort_order

## V2_LIGHTBOX_SWIPE_AND_AUTO_HIDE_ARROWS

V2 listing detail normal gallery should remain unchanged.

Only lightbox behavior changed:
- modal image supports pointer swipe
- left swipe = next image
- right swipe = previous image
- lightbox arrows have separate visibility state
- arrows hide after about 3 seconds
- interaction with modal image reveals arrows again
- close X is always visible

Implementation caution:
- replace whole lightbox block from lightboxOpen start to return-wrapper tail
- do not stop at first nested ") : null}" inside previous/next buttons

## V2_PRODUCTS_CARD_IMAGE_CROP_NO_GRAY_BARS

V2 product cards should not use object-contain if it creates gray bars.

Decision:
- product card image should use object-cover
- keep rounded corners
- use a slightly wider/lower desktop aspect ratio
- tune crop with object-position instead of contain
- do not change image source/order logic

## V2_MY_AREA_LISTINGS_VIEW_ALL

V2 My Area listings section has a working local view-all toggle.

Rules:
- preview limit is 5 rows
- if loaded listings > 5, show "Vaata kõiki (N)"
- click toggles all loaded rows
- expanded state shows "Näita vähem"
- hook loads up to 80 owner listings
- status change remains inline
- listing image/text opens public detail
- edit button opens edit route

Implementation note:
- overwrite MyAreaListingsSection if small string replacements fail
- ensure render uses visibleListings, not displayListings directly

## V2_MY_AREA_LISTINGS_SEARCH_FILTERS

V2 My Area listings now support owner-management search/filtering.

Rules:
- search input debounced 300ms
- status filter: all/active/paused/sold
- store category filter uses active identity store_categories
- getMyIdentityListings gets searchQuery/statusFilter/storeCategoryFilter
- management limit is 500
- view-all preview remains 5 rows
- status change remains inline
- image/text opens public detail
- edit opens /v2/my-area/listings/[id]/edit

Next related work:
- add/edit/delete owner store categories
- assign listings to store categories in edit view

## V2_STORE_CATEGORY_HIERARCHY_FOUNDATION

Rules:

- owner-defined store categories use `store_categories`
- store categories are separate from Selqiro global marketplace categories
- store categories are scoped by `identity_id`
- hierarchy uses self-referencing `store_categories.parent_id`
- existing flat categories are root categories with `parent_id = null`
- V2 UI supports exactly two levels for now:
  - root category
  - child category
- database architecture may support deeper levels later
- parent and child must belong to the same identity
- self-parent and hierarchy cycles are forbidden
- deleting a category with children is restricted
- child categories require a non-null identity
- `listing_store_categories` remains the listing-to-owner-category link table
- current store category RLS is still based primarily on `user_id`; future staff/business membership support requires a separate RLS review

## V2_STORE_CATEGORY_HIERARCHY_DISPLAY

Rules:

- V2 My Area has a dedicated `StoreCategoryManagementCard`
- the first version is read-only
- `useMyAreaStoreCategories` loads `id`, `name`, `sort_order` and `parent_id`
- only categories belonging to the active identity are loaded
- root categories have `parent_id = null`
- direct children are displayed under their root category
- V2 management UI displays two levels only
- deeper database levels are not rendered in this view
- store categories remain separate from the global Selqiro category tree
- loading, error and empty states are required
- next step is root category creation

## V2_STORE_CATEGORY_COMPACT_LAYOUT_AND_IDENTITY_TEST

Rules:

- store category root cards use compact padding and `text-base` names
- category names wrap naturally and are not truncated in owner management
- category cards do not use a fixed height
- the category count badge uses nowrap
- active identity isolation was browser-tested
- Milline Vedu and Taivo Garaaž show different owner categories
- listing category filters change with the active identity
- V2 does not yet have its own identity switcher
- current identity-switch testing uses the legacy portal
- future V2 identity switching must refresh category management and listing category filters together
- store category name length is not yet constrained in the database
- audit existing names before adding the create action and database name constraints

## V2_STORE_CATEGORY_NAME_INTEGRITY

Rules:

- `store_categories.identity_id` is NOT NULL
- store category names are normalized before database write
- trim leading and trailing whitespace
- collapse repeated whitespace to one space
- category name length is 1–60 characters
- root names are case-insensitively unique within one identity
- child names are case-insensitively unique within one identity and parent
- different identities may use the same category name
- different parents may contain children with the same name
- UI must use the same 60-character limit and show clear validation
- database constraints remain the final source of truth
- production migration:
  `20260713152000_add_store_category_name_integrity.sql`
- rollback test finished with 13 existing categories, 0 test rows and 0 child categories

## V2_STORE_ROOT_CATEGORY_CREATE_SECURITY

Rules:

- root category creation RPC is:
  `public.create_my_store_root_category_v2(text)`
- V2 client sends only the category name
- client must never provide category `identity_id`
- client must never provide root category `parent_id`
- RPC resolves the active identity from `profiles.active_identity_id`
- RPC uses `auth.uid()` as the acting user
- active identity access is checked through:
  `public.current_user_has_identity_access(uuid)`
- private identity access requires `identities.user_id = auth.uid()`
- business identity access requires active `business_members` membership
- root creation always stores `parent_id = null`
- root sort order is appended after current root categories
- database-normalized row is returned to the client
- duplicate root names return a database uniqueness error
- authenticated users can execute the create RPC
- anonymous users cannot execute the create RPC
- direct table writes require:
  `auth.uid() = user_id`
  and access to the row identity
- legacy direct writes remain compatible only for an accessible identity
- cross-identity direct writes are blocked by RLS
- next step is V2 entity API, hook action and root-category form

## V2_STORE_ROOT_CATEGORY_CREATE_UI

Rules:

- V2 My Area supports creating root store categories
- entity type and limits are in:
  `src/entities/store-category/model/types.ts`
- root creation API is:
  `src/entities/store-category/api/createMyStoreRootCategory.ts`
- client-side maximum name length is 60 characters
- UI shows a character counter
- empty input keeps the create button disabled
- UI normalizes whitespace for usability
- database normalization and constraints remain authoritative
- entity API calls `create_my_store_root_category_v2`
- client sends only `p_name`
- RPC resolves user and active identity in the database
- successful creation dispatches:
  `selqiro:store-categories-changed`
- all mounted `useMyAreaStoreCategories` instances reload after the event
- management card and listing category filters refresh without page reload
- duplicate root names show:
  `Selle nimega ülemrubriik on juba olemas.`
- browser-tested with Milline Vedu and Taivo Garaaž
- created category stayed scoped to Taivo Garaaž
- next step is child-category creation
- do not add rename or delete in the same child-creation step

## V2_STORE_CHILD_CATEGORY_CREATE_RPC

Rules:

- child category creation RPC is:
  `public.create_my_store_child_category_v2(uuid, text)`
- client supplies:
  - `p_parent_id`
  - `p_name`
- client does not supply:
  - `identity_id`
  - `user_id`
  - `sort_order`
- RPC resolves active identity from `profiles.active_identity_id`
- RPC validates active identity access in the database
- selected parent must exist
- selected parent must belong to the active identity
- selected parent must be a root category
- V2 child creation RPC supports exactly two UI levels
- third-level creation is rejected by this RPC
- database adjacency-list architecture remains capable of deeper levels later
- sibling sort order is calculated server-side
- duplicate child name under the same parent is rejected
- same child name under another root is allowed
- authenticated role can execute the RPC
- anonymous role cannot execute the RPC
- rollback test completed with zero remaining test rows
- next step is child-category entity API, hook action and compact per-root UI
- do not add rename or delete in the same UI step

## V2_STORE_CHILD_CATEGORY_CREATE_UI

Rules:

- each root category card has a compact `+ Lisa alamrubriik` action
- only one child creation form is open at a time
- child creation uses:
  `src/entities/store-category/api/createMyStoreChildCategory.ts`
- feature state is managed by `useMyAreaStoreCategories`
- child form is:
  `StoreCategoryChildCreateForm.tsx`
- client sends parent ID and child name only
- maximum child name length is 60 characters
- empty input is disabled
- duplicate sibling names show a clear error
- successful creation dispatches the shared store-category invalidation event
- hierarchy display and listing filters reload without page refresh
- V2 UI does not expose third-level creation
- browser-tested with SÕIDUAUTOD, VEOAUTOD and MAASTURID under AUTOD MÜÜGIKS

Next filter behavior:

- listing category filters must not remain flat
- initially show root categories
- selecting a root filters by the root and all descendants
- selecting a child narrows to that child
- selected root reveals its direct children
- only one root group should be expanded at a time

## V2_HIERARCHICAL_STORE_CATEGORY_LISTING_FILTER

Rules:

- owner listing filter RPC remains:
  `get_my_identity_listings(integer, integer, text, text, uuid)`
- frontend still sends one selected store category UUID
- null category filter means all categories
- selected root category includes:
  - listings assigned directly to the root
  - listings assigned to all descendants
- selected child category includes that child and possible future descendants
- category scope is resolved recursively in the database
- recursive helper is:
  `get_store_category_scope_ids(uuid, uuid)`
- scope is always restricted to the active identity
- client must not calculate descendant category IDs
- listing-to-category links must not be duplicated only to support root filtering
- one child assignment is enough for root filtering
- `get_my_identity_listings` now verifies access to the stored active identity
- RPC signature, hook contract and listing entity API did not change
- rollback test confirmed root/child/unrelated branch behavior
- next step is replacing flat My Area category pills with hierarchical filter UI

## V2_MY_AREA_HIERARCHICAL_STORE_CATEGORY_FILTER_UI

Rules:

- My Area listing category filters are hierarchical
- reusable component:
  `src/features/store-category-filter/components/StoreCategoryHierarchyFilter.tsx`
- integration:
  `src/features/my-area/components/MyAreaListingsSection.tsx`
- initial state shows:
  - Kõik rubriigid
  - root categories
- child categories are not displayed as unrelated flat pills
- selecting a root:
  - selects the complete branch scope
  - expands its direct children
- selecting a child:
  - narrows the query to that child scope
  - keeps its root expanded
- only one root group is expanded at a time
- selecting another root closes the previous group
- selecting all categories closes the expanded group
- clearing filters resets the selected category and expanded group
- selected category ID remains one UUID
- `useMyAreaListings` contract did not change
- `getMyIdentityListings` contract did not change
- descendant resolution remains server-side
- no duplicate parent listing-category relation is required
- component is intended for later reuse on the public profile
- public profile visibility rules remain separate from My Area visibility

## V2_STORE_CATEGORY_RENAME_RPC

Rules:

- store category rename RPC is:
  `public.rename_my_store_category_v2(uuid, text)`
- the RPC can rename a root or child category
- client supplies:
  - category ID
  - new name
- category must belong to the authenticated user's active identity
- rename changes only `name`
- rename must not change:
  - category ID
  - parent ID
  - identity ID
  - user ID
  - sort order
- database normalization and 60-character limit remain authoritative
- root sibling-name uniqueness remains enforced
- child sibling-name uniqueness remains enforced
- same child name under another root remains allowed
- anonymous execution is disabled
- rollback test completed with zero remaining test rows
- rename UI has not yet been implemented
- next step is one inline rename form shared by root and child cards

## V2_STORE_CATEGORY_RENAME_UI

Rules:

- store category rename entity API:
  `src/entities/store-category/api/renameMyStoreCategory.ts`
- shared rename UI:
  `StoreCategoryRenameControl.tsx`
- root and child categories both support inline rename
- only one category can be edited at a time
- edit form shows the current name
- maximum length is 60 characters
- unchanged names cannot be submitted
- cancel does not modify the category
- rename changes only the category name
- parent, identity, owner and sort order remain unchanged
- successful rename dispatches the shared category invalidation event
- management hierarchy and listing filters refresh together
- delete is not implemented yet
- next step is secure store-category deletion

## V2_STORE_CATEGORY_DELETE_RPC

Rules:

- store category deletion RPC:
  `public.delete_my_store_category_v2(uuid)`
- child categories may be deleted
- root categories may be deleted only when they have no children
- child categories must never be silently cascade-deleted with a root
- listings themselves must never be deleted with a store category
- only `listing_store_categories` relations are removed
- RPC returns the number of removed listing/category relations
- deletion is limited to the authenticated user's active accessible identity
- anonymous execution is disabled
- cross-identity deletion is forbidden
- missing-category deletion is forbidden
- listing/category links are explicitly removed before deleting the category
- database foreign keys additionally enforce:
  - child protection with `ON DELETE RESTRICT`
  - listing-link cleanup with `ON DELETE CASCADE`
- rollback test completed with zero remaining category and relation rows
- delete UI has not yet been implemented
- next step is confirmed deletion UI for root and child cards

## V2_STORE_CATEGORY_DELETE_UI

Rules:

- delete entity API:
  `src/entities/store-category/api/deleteMyStoreCategory.ts`
- shared confirmation UI:
  `StoreCategoryDeleteControl.tsx`
- child categories can be deleted
- childless root categories can be deleted
- root categories with children cannot be deleted
- child categories are never silently cascade-deleted with a root
- deletion always requires explicit confirmation
- confirmation names the category
- confirmation explains that listings remain
- only listing/category relations are removed
- deletion result includes removed listing-link count
- `useMyAreaStoreCategories` tracks `deletingCategoryId`
- successful deletion dispatches the shared category invalidation event
- category management and listing filters refresh together
- if the selected listing filter no longer exists, it resets to all categories
- only one category mutation or confirmation can be active at a time
- browser tests completed successfully
- store-category launch management now supports:
  - root creation
  - child creation
  - rename
  - safe deletion
  - hierarchical owner listing filtering
- category ordering remains a later feature

## V2_LISTING_STORE_CATEGORY_ASSIGNMENT_RPC

Rules:

- listing store-category assignment RPC:
  `public.set_my_listing_store_categories_v2(text, uuid[])`
- assignment is separate from `updateListingBasics`
- client sends:
  - listing ID
  - complete explicit category ID set
- RPC atomically replaces all existing listing/category links
- empty array removes all store-category links
- duplicate IDs are removed
- null IDs are ignored
- all categories must belong to the active accessible identity
- listing must belong to the same active identity
- cross-identity listing or category assignment is forbidden
- failed validation must preserve the previous assignment set
- child selection must not automatically add its parent
- only explicitly selected category links are stored
- listing content and listing status are not changed
- rollback test completed with zero remaining test categories and links
- assignment UI has not yet been implemented
- next step is hierarchical multi-select assignment in the V2 listing edit view

## V2_LISTING_STORE_CATEGORY_ASSIGNMENT_CLIENT_LAYER

Rules:

- current assignment loader:
  `getListingStoreCategoryIds.ts`
- current assignment saver:
  `setListingStoreCategories.ts`
- assignment state hook:
  `useListingStoreCategoryAssignment.ts`
- read-only edit card:
  `ListingStoreCategoryAssignmentCard.tsx`
- only explicit listing/category links are loaded and displayed
- child links are displayed with their parent path
- parent links are not inferred or stored automatically
- assignment save remains separate from listing basic-field save
- empty category selection is valid
- hook supports dirty, reset, clear, saving, success and error state
- read-only browser connection has been verified
- next step is hierarchical explicit multi-selection and separate save controls

## V2_LISTING_STORE_CATEGORY_ASSIGNMENT_UI

Rules:

- hierarchical selector:
  `ListingStoreCategorySelector.tsx`
- assignment card:
  `ListingStoreCategoryAssignmentCard.tsx`
- assignment state:
  `useListingStoreCategoryAssignment.ts`
- root and child categories are independent explicit selections
- selecting a child must not automatically select its parent
- selecting a root must not automatically select its children
- zero, one or multiple explicit categories are allowed
- empty saved selection removes all listing store-category links
- assignment is saved separately from listing basics
- assignment is saved through `set_my_listing_store_categories_v2`
- `listing_store_categories` is the assignment source of truth
- the hook must finish loading current relations before saving is enabled
- stale or missing selected category references must block unsafe saving
- `Taasta` restores the last saved set
- `Tühjenda valik` changes local selection but does not save automatically
- successful save replaces local saved state with the RPC result
- current management UI supports two levels
- database hierarchy may support deeper levels later
- browser tests completed successfully
- next logical feature is hierarchical store-category filtering on the V2 public profile

## V2_PUBLIC_PROFILE_STORE_CATEGORY_FILTER

Rules:

- public category loader:
  `getPublicStoreCategories.ts`
- recursive category scope:
  `getStoreCategoryScopeIds.ts`
- public category hook:
  `usePublicProfileStoreCategories.ts`
- public filter component:
  `PublicProfileStoreCategoryFilter.tsx`
- filter state belongs in `PublicProfileListingsSection`
- public profile categories must come from the viewed profile `identityId`
- never use `useMyAreaStoreCategories` for a public profile
- viewer active identity must not affect the viewed profile category tree
- initial state shows only all-listings and root categories
- selecting a root filters the complete descendant branch
- selecting a child narrows to that child branch
- root and child filtering use explicit listing/category relations
- parent links must not be duplicated merely to support branch filtering
- recursive scope supports future deeper levels
- current public filter UI displays two levels
- null scope means no category filter
- empty explicit scope must fail closed and return no listings
- selected category resets when the viewed profile changes
- stale selected category resets safely
- only active and non-expired listings are public
- paused, sold and expired listings remain hidden
- use a stable primitive scope key in effects to prevent fetch loops
- browser tests completed successfully

## V2_SECURE_IDENTITY_SWITCHING

Core files:

- database migration:
  `20260720170000_add_secure_active_identity_switch.sql`
- secure switch API:
  `src/entities/identity/api/setActiveIdentity.ts`
- identity list API:
  `src/entities/identity/api/getMyIdentities.ts`
- switcher hook:
  `src/features/v2-shell/model/useV2IdentitySwitcher.ts`
- header dropdown:
  `src/features/v2-shell/components/V2IdentityBadge.tsx`

Security rules:

- active identity switching must use `set_my_active_identity_v2`
- the client must not provide a user ID
- authenticated user is resolved through `auth.uid()`
- target identity must be active
- target identity must be privately owned or available through active business membership
- anon execution must remain disabled
- direct legacy updates of `profiles.active_identity_id` remain protected by the validation trigger
- same-identity selection is idempotent
- do not restore direct `profiles.update` inside the V2 entity API

Identity loading:

- `get_my_identities` already returns slug
- do not add a second browser query to `identity_profiles`
- the redundant query caused recursive `business_members` RLS evaluation
- identity summaries should be mapped directly from the RPC response

Route behavior:

- reload active-identity owner routes after a successful change
- current owner routes include My Area, Energy and listing owner/edit pages
- do not redirect or replace the currently viewed public profile
- public profile data remains keyed by URL slug and viewed profile identity

Listing ownership:

- identity-owned listings require active identity equality
- user ID ownership is only a legacy fallback when `listing.identity_id` is null
- the same identity-first rule must be used for detail visibility, edit loading and writes
- do not let another identity under the same account edit an identity-owned listing
- wrong identity must show forbidden state before a save attempt

Refresh event:

- event name:
  `selqiro:active-identity-changed`
- event detail contains the selected identity and `changed`

## V2_PUBLIC_PROFILE_EXPANDABLE_CONTENT

V2 avaliku profiili sisumoodulid kasutavad kompaktset ja laiendatud olekut.

Reeglid:

- profiili põhijärjekord on Tootenäidised, Teenused, Müügis praegu
- kompaktne olek kuvab mobiilis horisontaalse eelvaate
- Vaata kõiki avab vertikaalse kaardivaate
- avatud olekus on nupu tekst Vaata vähem
- Vaata vähem taastab horisontaalse eelvaate
- kuulutuste poe-rubriigi filtrid ei sulge avatud Vaata kõiki olekut
- valitud filtris null tulemust jätab filtrid nähtavaks
- kui profiilil pole üldse aktiivseid kuulutusi, kuulutuste moodulit ei renderdata
- tootenäidiste ja teenuste moodulid renderdatakse ainult siis, kui neil on päris sisu
- vanad avaliku profiili mock-tootenäidised ja mock-teenused on eemaldatud
- avalik profiil laeb praegu kuni 80 aktiivset kuulutust
- suuremate mahtude jaoks tuleb hiljem päris lehekülgede või Laadi veel loogika

## 2026-07-26 — V2 product showcase image management checkpoint

Implemented and browser-tested:

- V2 My Area now has real active-identity-scoped product showcase management.
- A product showcase is first saved as a draft and the form remains open.
- Users can upload up to 10 JPG, PNG or WEBP images from desktop or mobile.
- The maximum source image size is 10 MB per image.
- Images can be deleted and a different primary image can be selected.
- Publishing is rejected unless the showcase has at least one image.
- External URL fields were removed from the management form.
- Product showcase cards do not expose a clickable external link.
- Existing legacy `image_url` and `external_url` values remain preserved.
- Database migrations `20260723173859` and `20260723184319`
  were applied successfully to the linked production database.
- Local database reset, application build and browser testing succeeded.

Current boundaries:

- Product showcases are portfolio/profile content, not marketplace listings.
- Product showcases do not need a separate global search at launch.
- Published product showcases still need to be connected to real public-profile data.
- Permanent showcase deletion must remove the row, image rows and Storage files.
- Draft and archived showcases remain owner-only.

Locked content-activity policy:

- marketplace listings are active for 90 days;
- services and product showcases are active for 365 days;
- a substantive owner edit restarts the activity period from the edit time;
- an explicit confirmation can restart the period before expiry;
- the original `created_at` and first `published_at` must remain unchanged;
- confirmation without content changes must not change `updated_at`;
- paused, sold, draft or archived content must not be published automatically;
- expired content disappears publicly but remains available in My Area;
- renewing activity must not make content appear newly created or boost ranking.

Before adding activity lifecycle fields, commit and push the current
product-showcase image-management checkpoint.

The next isolated product-showcase lifecycle patch should add:

- `last_confirmed_at`;
- `active_until`;
- a 365-day server-side confirmation rule;
- automatic renewal after substantive edits to published content;
- an explicit owner confirmation RPC;
- preservation of the original first-publication timestamp.

## 2026-07-28 — Product showcase activity lifecycle is live

Migration `20260726150000_add_product_showcase_activity_lifecycle.sql` is applied to the linked production database and must no longer be edited. Any follow-up database change requires a new migration.

Authoritative product-showcase lifecycle rules:

- published product showcases are active for 365 days;
- first publication initializes `published_at`, `last_confirmed_at` and `active_until`;
- the original `published_at` must remain unchanged;
- a substantive edit to still-active published content restarts the 365-day period from the edit time;
- a real gallery insert, update or delete counts as a substantive edit;
- editing already expired content updates its content timestamp but must not silently make it public again;
- explicit owner confirmation uses `confirm_my_product_showcase_activity_v2`;
- confirmation changes `last_confirmed_at` and `active_until`, but not `updated_at`;
- draft and archived content must never become public because of an edit or confirmation side effect;
- expired content remains available to an authorized identity owner but is hidden from public and unrelated authenticated readers;
- activity renewal must not alter creation time, first-publication time or search ranking.

Production verification completed:

- clean local database reset;
- structural SQL checks;
- lifecycle behavior tests;
- anonymous, unrelated-authenticated and owner RLS tests;
- successful application build;
- successful linked dry-run and production push;
- successful production schema dump/object verification.

Known boundary:

- the current `product-showcase-images` bucket remains public;
- database and API visibility are protected, but an already known direct public object URL is not revoked;
- private storage and signed URLs belong to a later isolated migration and application patch.

## 2026-07-29 — Product-showcase owner activity status UI

Implemented and browser-tested:

- `ProductShowcase` now exposes `lastConfirmedAt` and `activeUntil`;
- the owner management API selects and maps the lifecycle fields;
- published showcase cards derive their display state from the server-provided `activeUntil`;
- states are active, 30-day warning, 7-day urgent warning, expired and invalid;
- expired published showcases remain visible to the owner but are excluded from the public-count badge;
- draft and archived showcases do not display an activity notice;
- the client activity clock starts after mount and updates once per minute;
- no lifecycle display action changes creation time, first-publication time or ranking.

Known harmless presentation edge case:

- immediately archiving and republishing may temporarily display 366 days because the RPC timestamp is a few seconds later than the current client comparison timestamp and remaining days use ceiling;
- a refresh displays 365 days;
- the database interval remains exactly 365 days.

The next isolated product-showcase patch is permanent deletion of an archived showcase, including database rows and Storage objects.

## 2026-07-30 — Product-showcase permanent deletion foundation

The secure database foundation for permanent product-showcase deletion is live in production.

Locked behavior:

- only archived showcases may enter permanent deletion;
- preparation creates an idempotent database-issued UUID deletion token;
- a pending token freezes showcase content, status and gallery mutations;
- new Storage uploads and gallery rows are rejected for archived or deleting showcases;
- preparation returns registered image paths and orphaned Storage objects below the showcase folder;
- final deletion is rejected while any corresponding Storage object remains;
- cancellation is allowed only before registered Storage cleanup starts;
- partial cleanup must be completed rather than unlocking a broken showcase;
- final deletion removes the showcase and dependent image rows in one database transaction;
- all RPCs resolve ownership again from the authenticated user's active identity.

Production migration:

- `20260729183000_add_product_showcase_delete_rpcs.sql`;
- locally reset and behavior-tested;
- tested through the real local Storage API;
- dry-run and production push succeeded;
- production schema dump verified columns, constraint, index, functions, grants, triggers and Storage policy.

Never expose a service-role or secret key to the browser. The next isolated patch must implement the Storage cleanup in a trusted Next.js server route and only then expose the owner deletion control.

## 2026-07-30 — Product-showcase deletion server API

The trusted server-side orchestration for permanent product-showcase deletion is implemented and locally E2E-tested.

Implemented boundary:

- `POST /api/product-showcases/delete`;
- the route requires a user Bearer token;
- the token is verified against the Supabase Auth server;
- preparation and finalization RPCs run with the user's JWT;
- the service-role client is limited to trusted Auth verification, Storage cleanup and a narrow post-finalization existence check;
- the browser never supplies privileged Storage paths;
- only database-generated manifest paths are accepted;
- every path must match the expected showcase folder;
- responses are non-cacheable and contain a request ID;
- concurrent completion is handled idempotently when another request already removed the database row.

Validated locally:

- production build and route registration;
- no service-role environment reference in the static client bundle;
- unauthenticated and malformed-request guards;
- real Auth sign-in;
- draft deletion rejection;
- archived showcase deletion;
- registered and orphaned cross-member Storage cleanup;
- image-row and showcase-row removal;
- complete fixture cleanup.

The next patch may connect this endpoint to the owner hook and expose a permanent-delete control only for archived showcases.

## 2026-07-31 — Product-showcase permanent deletion UI

The owner-facing permanent deletion flow is implemented and browser-tested.

Implemented client boundary:

- the permanent-delete control is rendered only for archived showcases;
- deletion requires the exact showcase title;
- cancellation performs no mutation;
- malformed or incomplete confirmation cannot start deletion;
- all overlapping save, status and delete operations are blocked;
- the browser wrapper obtains the current Supabase session token;
- the wrapper sends only the showcase ID to the trusted deletion route;
- the hook removes the deleted showcase from local state after server success;
- stale in-flight loading cannot restore the deleted row;
- success feedback and owner counts update immediately.

The title confirmation is a destructive-action UX safeguard only. Authorization, active-identity ownership, archived status, manifest generation, Storage cleanup and final deletion remain authoritative on the server and in the database.

Manual browser validation passed for opening, cancelling, invalid confirmation, successful deletion and persistence after reload.

## 2026-08-01 — Public-profile product showcases are live

The product-showcase public-profile boundary is implemented and manually browser-tested.

Data boundary:

- query by `PublicProfile.identityId`;
- require `status = published`;
- require `active_until` later than the request timestamp;
- rely on RLS as the authoritative visibility boundary and repeat critical visibility validation in the mapper;
- load showcase rows and all matching gallery rows with two bounded queries;
- omit uploader identity, Storage object path and external URL from the public select;
- omit malformed rows, expired rows and showcases without a usable public image.

Presentation boundary:

- hide the entire section when there is no public content;
- show up to five cards in the compact horizontal preview;
- expose all cards in a responsive expanded grid;
- allow every available gallery image to become the selected card image;
- open the selected original image in an accessible fullscreen dialog;
- support pointer controls, thumbnails, keyboard arrows, Escape, backdrop close and body-scroll locking;
- hide previous/next controls after about three seconds of inactivity and restore them after interaction;
- clamp long expanded descriptions and expose `Vaata rohkem` only when measured overflow exists.

Manual validation passed for published/draft/archived filtering, authenticated and anonymous profile views, gallery selection, fullscreen navigation, long-description expansion and narrow mobile layout.

## 2026-08-01 — Product listing return-position foundation

The V2 product-discovery listing flow now preserves the browsing position when a visitor opens a listing and returns.

Implementation:

- `ProductListingCard` stores a tab-local return context before routing to `/v2/listing/[id]`;
- the source history entry receives a unique return token;
- the context records source URL, listing ID, absolute scroll position and the card's viewport offset;
- `ProductResultsSection` waits for the asynchronous listing load before restoration;
- the shared restoration hook aligns the original card over several render delays and then clears the context;
- `ListingDetailPage` uses history back when a matching context exists and retains `/v2/products` as the direct-entry fallback;
- the detail action label remains source-aware for the upcoming public-profile integration.

This mechanism is intentionally privacy-light: it uses only `sessionStorage`, does not reach the database and does not persist across browser tabs or sessions.

## 2026-08-01 — Public-profile listing return state is restored

The shared listing return-navigation foundation now supports public-profile browsing.

Stored public-profile return state:

- expanded or compact listings mode;
- selected store-category ID;
- expanded root-category ID;
- compact horizontal row `scrollLeft`;
- listing ID, absolute page scroll and listing-card viewport offset.

`PublicProfileListingsSection` restores the UI state before enabling position restoration. The public listings hook tracks `resolvedScopeKey` so a stale result set from the previous category cannot satisfy the restoration readiness check during the render before the new effect starts.

Both browser history back and the detail action labelled `Tagasi profiilile` restore the previous browsing context. The storage remains tab-local `sessionStorage` only.

## 2026-08-02 — Public-profile expanded sections are coordinated

`PublicProfilePage` now owns one shared expanded-section state for the two large public-profile content areas:

- `showcases`;
- `listings`;
- or no expanded section.

`PublicProfileProductShowcasesSection` and `PublicProfileListingsSection` are controlled components. Opening either section automatically compacts the other. The listing store-category controls render only while listings are expanded, reducing immediate page height on mobile.

When listings are compacted outside the listing-return restoration flow, the hidden selected category and expanded root are cleared so the compact preview is not silently filtered. Existing public-profile listing return restoration can still reopen listings and restore the saved category, expanded branch, card position and horizontal row position.

## 2026-08-02 — Public product-showcase touch swipe verified on a real phone

`PublicProfileProductShowcasesSection` now supports Pointer Events based horizontal swipe navigation in both the expanded card gallery and the full-screen lightbox.

Important behavior:

- minimum horizontal movement is 55 px;
- horizontal movement must exceed vertical movement by the configured axis ratio;
- `touchAction: "pan-y"` preserves vertical page scrolling;
- the compact horizontal showcase row does not capture image swipes;
- the post-swipe click is suppressed so the lightbox is not opened accidentally;
- single-image galleries ignore swipe navigation;
- thumbnails, arrow buttons, keyboard navigation, Escape handling and the three-second control auto-hide remain intact.

Production build passes. Taivo verified the Vercel deployment on a real phone: left/right swipe works in the expanded card gallery and full-screen lightbox, vertical scrolling remains natural, normal tap still opens the lightbox, and the existing three-second arrow auto-hide remains correct. The mobile swipe interaction is fully verified.

## 2026-08-02 — Public showcase gallery component extracted

The public product-showcase gallery was extracted from `PublicProfileProductShowcasesSection.tsx` into `PublicProfileProductShowcaseGallery.tsx`.

The gallery component now owns:

- selected-image state and URL resolution;
- thumbnails and previous/next image navigation;
- full-screen lightbox state and body scroll lock;
- keyboard ArrowLeft, ArrowRight and Escape handling;
- three-second lightbox control auto-hide;
- expanded-card and lightbox touch swipe;
- suppression of the synthetic post-swipe lightbox click.

The section component continues to own data loading, compact/expanded layout, card rendering, title/category/description content, long-description measurement and the shared expanded-section contract.

This was a behavior-preserving architecture patch. Production build and manual browser checks pass.

## 2026-08-02 — Public showcase description component extracted

The public product-showcase description behavior was extracted from `PublicProfileProductShowcasesSection.tsx` into `PublicProfileProductShowcaseDescription.tsx`.

The description component now owns:

- open and closed description state;
- the paragraph element ref;
- initial overflow measurement through `requestAnimationFrame`;
- responsive overflow tracking through `ResizeObserver`;
- null-safe current-element checks;
- compact three-line and expanded six-line clamping;
- the “Vaata rohkem” and “Näita vähem” controls;
- state reset when the showcase, description or section expansion changes.

The section component continues to own data loading, compact/expanded layout, card composition, title/category presentation and the connection to the gallery component.

This was a behavior-preserving architecture patch. Production build and manual browser checks pass.

## 2026-08-02 — V2 service display foundation

The first real V2 services data slice is implemented.

New boundaries:

- `src/entities/service/model/types.ts` defines the service row model, status union and price-type union;
- `src/entities/service/api/getMyServices.ts` reads only the active identity's service rows from `public.services`;
- `src/features/service-management/model/useMyServices.ts` resolves the active identity, protects against stale requests and reloads after identity changes;
- `src/features/service-management/components/MyServicesSection.tsx` owns owner-facing loading, error, empty, count and row presentation;
- `components/v2/my-area/V2MyAreaPage.tsx` no longer contains the static service mock list.

The display layer supports draft, published and archived states plus fixed, from, hourly and contact price presentation. It intentionally does not yet contain create, edit, status mutation, image management or public-profile service loading.

Manual browser verification passed with an identity that currently has zero services. Production build passes.

## 2026-08-03 — Global service category foundation

Selqiro services now have a global database-backed taxonomy in `public.service_categories`.

Architecture rules:

- service categories are global Selqiro discovery categories;
- they are separate from identity-owned `store_categories`;
- stable `code` values are stored in `services.category` and `services.subcategory`;
- Estonian and English labels can change without rewriting service rows;
- the V2 UI supports root plus direct child selection;
- the self-referencing database model remains extensible to deeper levels;
- active categories are publicly readable;
- ordinary users cannot mutate the taxonomy;
- a database trigger rejects unknown roots, orphan children and mismatched root/child pairs;
- both category fields may remain null for an unfinished draft.

Initial seed: 11 roots and 54 children. The migration is applied to production.

## 2026-08-03 — V2 service category selector

The global service taxonomy now has a reusable client-side read and selection boundary.

New files:

- `src/entities/service-category/model/types.ts`;
- `src/entities/service-category/api/getServiceCategories.ts`;
- `src/features/service-category-selection/model/useServiceCategories.ts`;
- `src/features/service-category-selection/components/ServiceCategorySelector.tsx`.

Rules:

- only active global taxonomy rows are loaded;
- V2 exposes root plus direct-child selection;
- stable codes are emitted, while Estonian labels are rendered;
- changing the root always clears the child;
- child selection is optional;
- stale loads are ignored;
- the selector is currently read-only and does not call `save_my_service_v2`;
- deeper and orphaned taxonomy rows are excluded from the two-level V2 selector.

Manual browser verification passed with `transport_roadside → towing`. Production build passes.

## 2026-08-04 — V2 service draft creation

The first writable service-management slice is complete.

Architecture and behavior:

- `SaveServiceInput` and shared limits live in the service entity model;
- `saveMyService` is the sole client wrapper for `save_my_service_v2`;
- create calls pass `serviceId: null`;
- the wrapper validates normalized fields and asserts that a newly returned service is a draft;
- `useMyServices.saveService` prevents concurrent writes and verifies active-identity ownership before updating local state;
- the create form reuses `ServiceCategorySelector`;
- root category is required in the create UI and direct child is optional;
- contact, fixed, from and hourly price types are supported;
- image URL and coordinates remain null in this slice;
- service cards resolve stable taxonomy codes to Estonian labels;
- edit, publish/archive, images, deletion and public-profile rendering remain separate patches.

Manual verification created `Murutraktorite hooldus ja remont` as a draft and displayed the expected counters, taxonomy labels, Paide location and hourly price.

## 2026-08-04 — My Area showcase card stretch fix

`ProductShowcaseManagementCard` no longer stretches its image column to match an arbitrarily long description.

Rules:

- desktop preview image height is fixed at 140 px;
- grid items align to the top;
- the management-card description is clamped to four lines;
- full content remains available through the existing edit form;
- public-profile showcase description behavior is unchanged.

Manual browser verification passed.

## 2026-08-04 — V2 service draft editing

Existing service drafts can now be edited through the same validated form used for creation.

Rules and boundaries:

- the edit UI is exposed only for `draft` services;
- the form is initialized from the selected service and submits its existing ID;
- `useMyServices.saveService` rejects IDs outside the active identity list and rejects non-draft services;
- the returned row must still belong to the active identity and remain a draft;
- only one create or edit write can run at a time;
- successful edits are locally upserted without a page reload;
- cancel closes the form without persistence;
- image URL and coordinate values, which are outside the current form, are read and preserved before calling the save RPC;
- lifecycle transitions, service images, deletion and public rendering remain later patches.

Manual browser verification passed for draft editing. Published and archived service behavior was not manually testable yet because lifecycle UI has not been implemented.

## 2026-08-05 — V2 service lifecycle

Service management now supports the complete constrained status loop:

- `draft → published`;
- `published → archived`;
- `archived → draft`.

Implementation rules:

- `setMyServiceStatus` is the only entity command for lifecycle writes and calls `set_my_service_status_v2`;
- the client validates service UUID and requested status;
- `useMyServices.changeStatus` proves active-identity ownership from the loaded identity-scoped collection;
- the requested status must equal the single allowed next status for the current service state;
- create, edit and lifecycle writes share a mutual-exclusion boundary;
- returned service identity, ID and status are verified before local upsert;
- published results must contain `publishedAt`;
- edit controls remain draft-only;
- counters and cards update after a successful server response without reload.

Manual browser verification passed for publish, archive and restore-to-draft, including persistence after refresh. Images, deletion, public-profile service rendering and service discovery remain later slices.

## 2026-08-05 — Secure V2 service image foundation

Services now have a dedicated identity-owned image persistence boundary.

Database contract:

- `public.service_images` stores service gallery rows;
- each row contains `service_id`, `identity_id`, uploader ID, original/medium/thumb URLs, Storage path, order and primary state;
- one partial unique index allows at most one primary image per service;
- an identity-integrity trigger proves the image identity matches the parent service;
- anonymous reads are limited to images whose parent service is published;
- authenticated identity members may read their own service image rows;
- ordinary clients have no direct table write privilege.

Storage contract:

- bucket: `service-images`;
- public delivery, 10 MB maximum, JPEG/PNG/WEBP;
- object path: authenticated user ID / service ID / filename;
- insert, select and delete are limited to the current user's path and an active-identity service in `draft` status.

Service images remain optional. This foundation intentionally does not yet include image RPCs or management UI.

## 2026-08-05 — Secure V2 service image RPCs

The production database now exposes three authenticated service-image commands:

- `add_my_service_image_v2`;
- `set_my_service_primary_image_v2`;
- `delete_my_service_image_v2`.

Command rules:

- the caller must be authenticated;
- the service must belong to the active identity;
- identity membership is checked explicitly;
- the parent service must be a draft;
- uploaded object paths must be rooted under user ID / service ID;
- the add command enforces a hard maximum of ten images under a parent-row lock;
- the first image becomes primary and initializes `services.image_url`;
- setting a primary image moves it to sort order zero and keeps exactly one primary row;
- deletion returns the Storage path and URL manifest, compacts ordering and selects a deterministic fallback;
- deleting the last image is valid and clears `services.image_url`.

Anon cannot execute these functions. The local authenticated E2E suite passed before the migration was applied to production. Browser upload and management UI are not implemented yet.

## 2026-08-05 — V2 service image data layer

Service-image data access is separated from UI code:

- model: `src/entities/service/model/image.ts`;
- browser API: `src/entities/service/api/serviceImages.ts`;
- authenticated delete route: `app/api/v2/service-images/delete/route.ts`.

Important invariants:

- browser code never receives the service-role key;
- uploads use the existing content-image validation rules;
- Storage paths are rooted under authenticated user ID and service ID;
- database registration uses `add_my_service_image_v2`;
- upload compensation may remove the new Storage object only before successful RPC registration;
- after the RPC commit, mapping or response-validation failures must not delete the object, because the database already references it;
- primary-image changes use `set_my_service_primary_image_v2`;
- delete requests send only service ID and image ID;
- the server obtains the trusted Storage path from `delete_my_service_image_v2`;
- the owner RPC runs with the caller token, while Storage cleanup alone uses the service-role client;
- a failed Storage cleanup is explicit and does not disguise the successful database deletion.

Next step is a draft-only responsive service-image manager connected to the service-management view.

## 2026-08-05 — V2 service image management and compact mobile cards

Draft-service image management is now connected to the My Area service cards.

UI rules:

- render the manager only for `draft` services;
- load the gallery lazily when the manager opens;
- use only the service-image entity API, never direct Supabase access in the component;
- support multiple validated files within the remaining ten-image capacity;
- update the parent service card's `imageUrl` locally after primary-image and deletion operations;
- allow deletion of the final optional image;
- surface `storageCleanupFailed` separately from database success;
- lock sibling service writes while an image mutation is active.

My Area service and product-showcase cards use compact two-column mobile geometry with the thumbnail on the left and content on the right. Mobile action areas use adaptive grids; larger breakpoints keep their existing layouts.

The user manually verified the narrow mobile layout and service-image interactions before checkpointing.

## 2026-08-05 — Mobile service-image picker compatibility

The affected device is Android/Xiaomi, not iPhone. Do not infer the user's phone platform without confirmation.

Mobile picker compatibility rules:

- use `accept="image/*"` for the system gallery;
- copy `FileList` first, but do not clear the input before asynchronous file processing;
- clear the previous value before reopening so the same file can be selected again;
- clear it again only after processing finishes;
- infer standard MIME types from `.jpg`, `.jpeg`, `.png` and `.webp` extensions when Android supplies an empty or unusual type;
- treat HEIC/HEIF conversion as best-effort and keep user-facing wording platform-neutral.

A local build does not create a Vercel deployment. The change must be committed and pushed to `main` before mobile production testing.

## 2026-08-08 — Public profile service browsing

Public service browsing is now a separate read-only boundary:

- `src/entities/service/model/public.ts`
- `src/entities/service/api/getPublicServices.ts`
- `src/features/public-profile/model/usePublicProfileServices.ts`
- `src/features/public-profile/components/PublicProfileServiceDescription.tsx`
- `src/features/public-profile/components/PublicProfileServicesSection.tsx`

Rules:

- query by public profile `identityId`;
- request and map only `published` services;
- never expose service coordinates, uploader IDs or Storage paths in the public model;
- load public `service_images` separately and sort primary first;
- keep legacy `services.image_url` only as a fallback;
- an image is optional for public service visibility;
- coordinate expanded public-profile sections through `showcases | services | listings | null`;
- do not mix the service discovery page `/v2/services` into this profile-specific feature.

Browser testing passed on desktop and narrow mobile layouts. The next service-profile step is image browsing: card image switching, lightbox, keyboard controls and mobile swipe. After that, align service and listing preview image geometry to the product-showcase cards.

## 2026-08-08 — Public profile service gallery

Public service image browsing now lives in
`PublicProfileServiceGallery.tsx`.

The gallery owns:

- selected service-image state and URL resolution;
- legacy `service.imageUrl` fallback handling;
- compact and expanded main-image rendering;
- expanded-card thumbnails;
- full-screen lightbox lifecycle;
- previous and next image navigation;
- keyboard ArrowLeft, ArrowRight and Escape handling;
- body scroll locking;
- three-second lightbox-control auto-hide;
- mobile pointer-swipe handling;
- post-swipe click suppression.

`PublicProfileServicesSection` continues to own public
service loading, category labels, card content,
compact versus expanded layout and the shared
expanded-section contract.

This change is presentation-only. It does not alter
the public service API, database schema, RLS, Storage
paths or service lifecycle. Production build and
desktop browser checks pass. Production mobile
validation is pending the Vercel deployment created
by this checkpoint.

## 2026-08-12 — My Area product showcase detail preview

My Area product showcase cards now separate viewing
from management.

Viewing links:

- image;
- title and category;
- short description.

Management controls remain outside those links:

- edit;
- publish or hide;
- archive or restore to draft;
- permanent deletion controls.

The owner detail route is `/v2/showcase/[id]`.
`ProductShowcaseDetailPage` reads the active identity,
loads the exact owner-scoped showcase through
`getMyProductShowcaseDetail`, and reuses the public
product-showcase gallery for image browsing.

Shared return-state files:

- `myAreaContentReturnContext.ts`;
- `useMyAreaContentReturnRestoration.ts`.

They use tab-local session storage plus a history
token. The stored anchor includes content type,
content ID, source URL, scroll Y and the card's
viewport-top position. Restoration waits for My Area
content loading, then realigns the same card through
several timed passes and ResizeObserver updates.

The shared content-type contract already includes
`showcase` and `service`, so the same foundation can
be reused by the next service-detail step.

No database, migration, RPC, RLS or Storage change
was required. Production build and browser tests
pass.

## 2026-08-13 — My Area service detail preview

My Area service cards now use the same view-versus-
management boundary as listings and product
showcases.

Viewing links:

- image;
- title, category and location metadata;
- short description.

Price and all management controls remain outside
those links:

- edit;
- publish;
- archive or restore to draft;
- service image management.

The owner route is `/v2/service/[id]`.
`ServiceDetailPage` loads the active identity and
uses `getMyServiceDetail` to read the exact
owner-scoped service plus its image collection.
Draft, published and archived services are available
to the owner. The existing public service gallery is
reused for image browsing.

Service cards reuse the shared My Area return-state
foundation with `contentType = "service"`. Return
restoration also reopens the complete service list
when the target service was beyond the initial
three-card preview.

No database, migration, RPC, RLS or Storage change
was required. Production build and browser tests
pass.

## 2026-08-13 — Public profile card geometry alignment

The product-showcase card remains the visual geometry
reference for public-profile content sections.

Aligned contracts:

- compact showcase, service and listing cards use
  a 250 px width;
- compact images keep the shared `h-36` height;
- expanded showcase, service and listing images use
  `h-52 sm:h-56`;
- expanded content grids use two columns from `sm`;
- the listings section shell now matches the
  showcase and service section radius and padding.

Preserved behavior:

- narrow horizontal card browsing;
- partially visible next card;
- service gallery gestures and lightbox;
- listing navigation and return restoration;
- public store-category filtering;
- listing detail gallery and its thumbnail strip.

Desktop compact and expanded views and a narrow
desktop viewport were browser-tested. A real-device
production check remains pending until after push.

No database contract changed.

## 2026-08-13 — Semantic content-type color system

Public-profile content sections now use a stable
semantic color identity:

- product showcases: indigo;
- services: teal;
- marketplace listings / “Müügis praegu”: amber.

The section-level treatment consists of a light
tinted background, matching border, 6 px top accent,
tinted eyebrow pill and matching outline action
button. Inner content cards remain white.

Do not rely on color alone: the textual section type
label remains part of the design contract.

Preserve the existing section expansion coordination.
The user decided not to add a new accordion or new
section-closing behavior at this stage.

Future marketplace and discovery design should reuse
the same semantic content-type color system rather
than inventing unrelated colors. Exact market-page
application should be audited separately.

No data, routing, gallery or navigation contract
changed.

## 2026-08-14 — V2 product discovery semantic colors

`/v2/products` now follows the stable semantic
content-type palette:

- marketplace products/listings: amber;
- related services: teal;
- product showcases/portfolio: indigo elsewhere.

Applied presentation boundaries:

- the hero remains mostly neutral;
- product result shells, type pills, active controls
  and actions carry amber;
- the related-services strip carries teal;
- inner cards remain white;
- functional status and error colors remain separate.

Behavior and scalability boundaries were preserved:

- no search, location, sorting or RPC behavior changed;
- `getProductListings` still requests 30 rows from
  offset 0;
- nearby and general marketplace RPC calls remain;
- listing detail navigation and return restoration
  remain unchanged.

Important current-state note: `/v2/products` is
hybrid. Featured products and related services are
still local design data, while `ProductResultsSection`
uses live marketplace listings.

Next: apply teal consistently to `/v2/services`, then
audit incomplete V2 functionality. AI-assisted V2
listing creation is the first major functional
priority after the color system.

## 2026-08-14 — V2 services discovery teal identity

`/v2/services` now uses teal consistently across the
hero, search focus, active nearby control, featured
services, quick updates, normal results, type pills,
section actions and the service detail modal.

Inner service cards remain white and primary card
actions remain black.

Behavior is unchanged:

- `featuredServices`, `quickUpdates` and
  `normalServices` are still local design arrays;
- card opening still uses local `selectedService`
  state;
- the modal interaction is unchanged;
- no API, route, database or discovery query was
  added.

The V2 semantic content-type palette is now complete
at presentation level:

- showcase / portfolio: indigo;
- service: teal;
- marketplace listing/product: amber.

Next major work is not more decorative color work.
Audit incomplete V2 functionality, then prioritize
AI-assisted V2 listing creation.

## 2026-08-15 — V2 Find navigation

The V2 mobile bottom navigation keeps five slots but
the former `Turg` destination is now `Leia`.

Current contract:

- `Leia` links to `/v2/products` by default;
- it is active on product, service and future jobs
  discovery branches;
- its icon is a magnifying glass;
- listing, showcase and service detail routes keep
  the existing hidden-bottom-navigation behavior;
- home product and service actions are real links;
- the home jobs action remains disabled;
- product and service discovery pages share
  `V2DiscoveryTypeSwitcher`;
- products use amber active styling;
- services use teal active styling;
- jobs remain visible as non-interactive `Tulekul`.

Do not replace the visible switcher with a popup or
bottom sheet. Preserve the five-slot mobile geometry.

No product search, service data, modal, sell,
messages, identity or database behavior changed.

Next major work: audit incomplete V2 functionality,
then prioritize AI-assisted V2 listing creation.

## 2026-08-15 — V2 listing-create foundation

A separate `/v2/sell` route now owns the first V2
marketplace-listing creation foundation.

Current behavior:

- image-first local form;
- camera and gallery selection;
- up to 10 selected JPG, PNG or WEBP files;
- source-file validation up to 25 MB;
- local previews, ordering and removal;
- first image marked as the future primary image;
- optional title and description before AI;
- field provenance is `empty`, `ai` or `user`;
- future AI merge rules must never silently replace
  `user` fields.

This checkpoint deliberately performs no AI request,
Storage upload, listing insert, draft creation or
publication.

Keep the central mobile `Müü` destination on the
working legacy `/sell` route until the V2 flow can
safely replace it. `/v2/sell` is directly testable and
is already included in the mobile active-route logic.

Next isolated checkpoint:

1. extract reusable browser image preparation;
2. extend the authenticated analyze request with
   optional title and description;
3. return a suggested description;
4. apply AI values through provenance-aware merge
   rules;
5. validate every category result against the Selqiro
   category tree.

## 2026-08-17 — Energy monetization, ads and featured content

The old Free / Premium / Business marketplace-access
model is superseded.

Stable direction:

- all accounts participate in the marketplace on
  equal terms;
- Energy pays only for optional value-added
  capabilities;
- welcome Energy may provide a limited trial;
- paid and bonus Energy must eventually be accounted
  for separately;
- legacy Premium-based AI daily limits must be
  replaced before V2 AI-assisted listing analysis is
  shipped.

Advertising V1 stays deliberately simple:

- one campaign system;
- placement types `top_ad` and `featured`;
- one fixed Energy price and one fixed duration;
- promote an existing published listing, service,
  showcase or profile;
- no separate banner upload;
- no custom free-form advertising creative;
- one calm in-flow top ad slot;
- no sticky, timer rotation, autoplay, overlay or
  dismiss requirement.

Top-ad rotation:

- a different eligible campaign may be selected on a
  new eligible page view, return navigation, refresh
  or market-context change;
- never rotate while the user is reading the page;
- use a session-level shuffled queue / round-robin;
- avoid immediate repeats when alternatives exist.

The top ad reuses the existing primary image as a
small square or 4 : 3 thumbnail. Profile ads use an
avatar or logo.

Featured content:

- remains eligible for normal organic results;
- may also appear in a dedicated featured section;
- may later receive one low-frequency insertion among
  organic results;
- must pass normal status, type, category, location
  and relevance filters;
- is labelled
  `Esiletõstetud · tasuline nähtavus`;
- is rendered only once inside one result list;
- is deduplicated against the top ad on the same page
  where possible.

Do not implement a second mid-page standalone ad in
V1. Featured placements provide the in-content paid
visibility.

## 2026-08-17 — Energy wallet foundation

The first real Energy database foundation now exists
as migration:

`20260817130000_add_energy_wallet_foundation.sql`.

Stable contract:

- one wallet per Selqiro identity;
- private and business identities have separate
  wallet scopes;
- business members share the authorized business
  identity wallet;
- paid, bonus and reserved balances are separate;
- financial history is append-only;
- `operation_key` is the idempotency boundary;
- one operation cannot receive both a commit and a
  release final event;
- owner reads are scoped through the authenticated
  active identity;
- users cannot write wallet or ledger rows directly;
- internal metadata is never returned by the owner
  history RPC.

Added RPCs:

- `ensure_my_energy_wallet_v2`;
- `get_my_energy_wallet_v2`;
- `get_my_energy_ledger_v2`.

Local Supabase reset and SQL contract tests passed.

Not implemented yet:

- welcome Energy;
- reserve / commit / release mutation RPCs;
- AI Energy charging;
- removal of legacy Premium daily limits;
- real Energy UI;
- payment provider integration.

Next isolated checkpoint should add a once-per-user
welcome bonus grant to the user's original private
identity wallet. It must be idempotent and must not
grant new welcome Energy for every additional
identity.

## 2026-08-17 — Admin test Energy seed

Added migration:

`20260817150000_add_admin_test_energy_seed.sql`.

Stable contract:

- each active admin user can receive one 5000 Energy
  development grant;
- the grant is bonus Energy, never paid Energy;
- the destination is the wallet of the identity active
  when the grant is first applied;
- private identity ownership or active business
  membership is revalidated;
- the idempotency key is user-scoped:
  `admin-test-energy:v1:<user-id>`;
- changing active identity does not create another
  grant;
- the ledger event is `bonus_grant` with feature
  `admin_test_energy`;
- authenticated and anon roles cannot execute the seed
  function;
- service role can execute it;
- the function is SECURITY DEFINER;
- existing active admins are seeded when the migration
  is applied.

The 5000 amount is test support only. It is not an
Energy price, paid balance or general welcome-credit
policy.

Local reset and SQL contract tests passed.

Not implemented yet:

- real `/v2/energy` data;
- general welcome Energy;
- reserve / commit / release operations;
- AI Energy charging;
- production migration application.

## 2026-08-18 — Energy walleti V2 kasutajaliidese leping

- Üks Energy wallet kuulub ühele identiteedile, mitte üldiselt kasutajakontole.
- Walleti saldoämbrid jäävad eraldi: `available_paid`, `available_bonus`, `reserved_paid`, `reserved_bonus`.
- Ledger on append-only; kasutajaliides loeb ainult kasutajale mõeldud `public_metadata` välja ega kuva `internal_metadata` sisu.
- `/v2/energy` on täielik saldo- ja ajaloo vaade. Minu ala peab kasutama eraldi kerget wallet-only kokkuvõtet, et mitte laadida iga ülevaate avamisel kogu ledger'it.
- Identiteedi vahetamine peab värskendama nii Energy põhivaadet kui Minu ala kokkuvõtet.
- V2 sisemised navigatsioonid peavad kasutama Next `Link` või App Routerit; plain `<a>` võib brauseri Back korral taastada aegunud laadimisoleku.
- Energy ostmist ei tohi kuvada toimivana enne makseintegratsiooni, idempotentse webhook'i ja turvalise admini paranduse voo valmimist.

## 2026-08-18 — Energy reserve / commit / release püsiv leping

- Kõik tasulised või kulupõhised serveritoimingud peavad kasutama järjekorda `reserve → väline töö → commit`, tehnilise ebaõnnestumise korral `release`.
- Uue reserveeringu puhul kulutatakse boonus-Energy enne ostetud Energy't.
- Reserveeringu `operation_key` peab olema serveri loodud, globaalselt kordumatu ja sama loogilise tegevuse korduskatsetel sama.
- Commit ja release peavad kasutama algse reserveeringu operation key'd; neid ei tohi siduda kliendi hetkel aktiivse identiteediga.
- Ühel operation key'l võib olla üks reserve ja maksimaalselt üks lõpptulemus: commit või release.
- Commit'i järel release ning release'i järel commit on keelatud.
- Klient ei tohi Energy mutation-RPC-sid otse käivitada. Server kontrollib kasutaja tokeni ja edastab RPC-le usaldusväärse user ID.
- Public metadata on kasutajale nähtav; sisemine tehniline metadata jääb `internal_metadata` väljale.

## 2026-08-19 — Production Energy mutation boundary

- Productionis on valmis serveripoolne Energy olekumasin `reserve → commit | release`.
- Brauser ei tohi saada `SUPABASE_SERVICE_ROLE_KEY` väärtust ega kutsuda Energy mutation-RPC-sid otse.
- Tulevane serveri wrapper peab tuletama kasutaja ID kontrollitud Bearer-tokenist; kliendi saadetud user ID, identity ID, wallet ID või Energy hind ei ole usaldusväärne sisend.
- Operation key luuakse serveris ja sama loogilise tegevuse korduskatsetel kasutatakse sama võtit.
- Feature'i Energy hind tuleb kesksest serverikonfiguratsioonist, mitte kliendi request body-st.
- Välist teenust kasutav voog on `reserve → väline töö → commit`; tehnilise vea korral `release`.
- AI kuulutuse analüüs ei ole veel Energy arvestusega ühendatud. Production rollout ise ei muutnud ühegi kasutaja saldot.

## 2026-08-20 — Energy wrapperi rakenduspiir

- Energy mutation wrapper asub `src/server/energy/` all ja on kasutajaliidesest eraldatud.
- `adminClient.ts` on ainus uue kihi fail, mis loeb `SUPABASE_SERVICE_ROLE_KEY` väärtust.
- `auth.ts` loob Bearer-tokenist kontrollitud `VerifiedEnergyActor` objekti; route ei tohi kliendi saadetud user ID-d usaldada.
- `featureContract.ts` määrab serveripoolse feature key ja loeb Energy hinna keskkonnast. Null-, vaikimisi- ega request body hind ei ole lubatud.
- `model.ts` valideerib operation key, RPC oleku, UUID-d, täisarvud, paid/bonus summa, wallet'i koondsaldod, metadata JSON-kuju ja SQL vead.
- `mutations.ts` ekspordib `reserveEnergy`, `commitEnergy` ja `releaseEnergy`.
- AI analüüsi voogu ei ole veel muudetud. Järgmine samm peab säilitama sama operation key korduskatsetel ja kasutama voogu `reserve → OpenAI → commit | release`.

## 2026-08-20 — V2 listing AI text-first UX checkpoint

- V2 müügivorm algab pealkirja ja kirjeldusega ning pildid tulevad teise sammuna.
- Kasutaja enda pealkiri ja kirjeldus on AI jaoks kontekst, kuid AI ei kirjuta neid vaikides üle.
- Kui tekstiväljad on tühjad, võib AI tulevikus täita ainult tühjad väljad.
- AI kasutab avaversioonis ainult esimest / põhipilti.
- Pildi ümberjärjestamisel liigub AI analüüsitava pildi tähendus koos esimesele kohale tõstetud pildiga.
- Kasutajale kuvatakse testhind 25 Energy, kuid praegune checkpoint on ainult UX ja ei kuluta Energy't.

## 2026-08-20 — Listing AI Energy route contract

- V2 contract version on `v2-energy-1` ja selle valib request header `X-Selqiro-AI-Contract`.
- Body peab sisaldama sama contract version'it, UUID v4 idempotency key'd, valikulist pealkirja ja kirjeldust ning ühte ettevalmistatud põhipildi URL-i või data URL-i.
- Server loob operation key kuju `energy:listing_ai_analysis:<uuid>`; browser ei määra feature'it ega Energy hinda.
- Tööjärjekord on `verify actor → validate → reserve → OpenAI → normalize → commit`; tehnilise vea korral tehakse release.
- Mudel on praeguses kalibreerimislepingus `gpt-4.1-mini-2025-04-14`, pilt `low` detailiga ja `store: false`.
- Commit metadata säilitab kompaktse AI tulemuse, et sama operation key vastuse kadumisel saaks tulemuse ilma uue providerikutseta taastada.
- Kulumõõdikud sisaldavad input-, cached input-, output- ja total token'eid, kestust, response ID-d, mudelit ja hinnangulist providerikulu.
- Hinnanguline kulu on testimise telemeetria, mitte lõplik kasutajahind.
- V2 client ei ole veel ühendatud. Järgmine UI samm peab genereerima ühe UUID ühe nupuvajutuse kohta ning kasutama sama UUID-d ainult sama request'i retry puhul.

<!-- SELQIRO_LAUNCH_CATEGORIES_AND_EE_HORSE_POLICY_20260822 -->
## Püsiv otsus: kategooriad, hobusekuulutused ja loomade heaolu

- Launch-kategooriapuu: 15 põhirubriiki, 187 sõlme, 164 lõpurubriiki; 163 tavalisel lõpurubriigil on väljaskeem ja `general` jääb globaalseks fallback'iks.
- Ratsutamine ja hobutarbed on `sports_outdoor > equestrian_horse_supplies` all; hobuse- ja loomaveohaagised on `vehicles > trailers > horse_livestock_trailers` all.
- Elushobuse pakkumine tuleb eraldi sisutüübina, mitte tavalise listing'u detailväljana.
- Eesti hobusepiloodis peavad `market_country_code` ja `horse_location_country_code` olema `EE`. Kasutaja IP-d ega hetke asukohta ei kasutata lubamise alusena.
- Esialgsed tehinguliigid: müük, tasuta üleandmine, rent/kasutusse andmine, kaasratsaniku otsing ja hobuse otsing.
- Müüja vastutab kuulutuse andmete, dokumentide, omandi või volituse, registritoimingute ja tehingu õigsuse eest. V1 kasutab müüja kinnitusi; passi- ega ID-dokumenti ei kontrollita vaikimisi enne iga avaldamist.
- V1 ei korralda piiriülest transporti, registritoiminguid, hobuse ostumakset, deposiiti ega oksjonit.
- Kõikides riikides on keelatud eluslooma tapmise eesmärgiga pakkumine, otsimine, kokkuost, vahendamine või transport, sealhulgas varjatud sõnastusega sama eesmärk.

<!-- SELQIRO_PUBLICATION_POLICY_ACCEPTANCE_FOUNDATION_V1 -->
## Avaldamisreeglid ja modereerimise launch-leping — 22.08.2026

Selqiro kasutab versioonitud avaldamisreegleid. Tavapärase avaliku sisu esimese avaldamise värav on `marketplace-general-v1`; Eesti hobusepakkumine nõuab lisaks `ee-horse-v1` reeglite kehtiva versiooni kinnitamist. Nõustumisajalugu on append-only, kasutajapõhine ja seotud täpse `policy_document_id`, `policy_version` ning `content_hash` väärtusega. Identity on nõustumise kontekst, mitte nõustumise omanik.

Launch-modereerimine:
- universaalset admini eelkontrolli ei ole;
- madala riskiga sisu avaldatakse kohe;
- riskisignaal võib peatada sisu enne avaldamist;
- rikkumisele või kasutaja teatele reageeritakse järelkontrolliga;
- AI modereerimise algrežiim on `off`;
- AI-d laiendatakse hiljem ainult mõõdetud riskijuhtudes, kui kasu ja tulud katavad kulud.

Hobusepakkumiste tabelid, pakkumisepõhised faktilised kinnitused ja UI tulevad järgmise eraldatud etapina. Production-andmebaasi ei ole selle checkpoint'iga veel migreeritud.

<!-- SELQIRO_EE_HORSE_OFFER_DATABASE_FOUNDATION_20260830 -->
## EE_HORSE_OFFER_DATABASE_FOUNDATION

Migration: `20260830170000_add_ee_horse_offer_foundation.sql`

- Added the Estonia-only `horse_offers`, `horse_offer_images`, and append-only `horse_offer_publication_events` data foundation.
- Horse offers remain a separate database and publication-security domain, but the user-facing creation flow stays inside the shared V2 `/v2/sell` listing form.
- Selecting a live-horse offer in the shared form will later reveal horse-specific fields and per-offer confirmations, including the explicit 18+ confirmation.
- Versioned portal-rule acceptance remains in `publication_policy_documents` and `user_publication_policy_acceptances`; the new publication-event model is for the exact per-offer content, factual confirmations, policy evidence, content hash, risk signals, and decision snapshot.
- The schema supports immediate low-risk publication and a deterministic `held_for_review` path. Universal admin prepublication review is not restored.
- Ordinary `anon` and `authenticated` roles have no direct table access. Owner/public RPCs and the Storage bucket are intentionally not part of this migration.
- Local validation passed: production build, complete local Supabase reset, transactional SQL contract test, privilege checks, identity isolation, snapshot/hash validation, and rollback cleanup.
- Production Supabase was not changed in this checkpoint.

Next isolated step: review and commit this foundation, then perform a separately controlled production rollout before adding owner draft/read RPCs or shared-form UI integration.

<!-- SELQIRO_EE_HORSE_PRODUCTION_ROLLOUT_20260830 -->
## EE_HORSE_OFFER_PRODUCTION_FOUNDATION

2026-08-30 production checkpoint:

- Git checkpoint: `2693620 Add EE horse offer foundation`.
- Linked Supabase production applied, in order:
  - `20260822130000_add_publication_policy_acceptance_foundation.sql`
  - `20260830170000_add_ee_horse_offer_foundation.sql`
- A public-schema backup was created before the push.
- Local and remote migration histories now match.
- Linked `db push --dry-run` reports that the remote database is up to date.
- Production schema verification confirmed:
  - `publication_policy_documents`
  - `user_publication_policy_acceptances`
  - `horse_offers`
  - `horse_offer_images`
  - `horse_offer_publication_events`
- The production foundation does not yet add horse-offer UI.
- User experience remains one shared `/v2/sell` flow. Selecting the live-horse content type activates horse-specific fields and per-offer confirmations before publication.
- Backend separation is an authorization, policy, audit and country-rule boundary; it is not a separate user-facing listing-creation journey.
- Never edit either production-applied migration. Any correction must use a new migration.
- Next isolated work: read-only audit of the current V2 listing-create modules, followed by the first small shared-form horse-mode patch.

<!-- SELQIRO_V2_LIVE_ANIMAL_CAPABILITY_20260830 -->
## V2_LIVE_ANIMAL_CAPABILITY_FOUNDATION

2026-08-30 checkpoint:

- `/v2/sell` remains the single user-facing listing-create route.
- The shared form now has a typed local content boundary:
  `listing | horse_offer`.
- Controlled live-animal availability is resolved through
  `liveAnimalOfferCapabilities.ts`.
- The capability key combines content type, animal species and market country.
- Only `horse + EE` is currently enabled.
- Dogs, cats, other animals and other countries are not exposed before their
  policy, fields, moderation and publication contracts are ready.
- The production `horse_offers` domain remains horse-specific; it is not
  generalized speculatively.
- Selecting `Hobusepakkumine` stays inside the same form and activates a local
  horse-mode state and explanation.
- Ordinary listing title and description state survives switching between
  ordinary listing and horse offer.
- Desktop and narrow-mobile layouts were browser-tested.
- This checkpoint does not save, upload, accept policies, create confirmations
  or publish content.
- Next isolated step: add the typed horse offer-type selector
  (`sale | free_transfer | lease | co_rider | wanted`) without persistence.

<!-- SELQIRO_V2_HORSE_OFFER_TYPE_SELECTOR_20260831 -->
## V2_HORSE_OFFER_TYPE_SELECTOR

2026-08-31 checkpoint:

- The shared `/v2/sell` form exposes a typed horse-offer subtype model:
  `sale | free_transfer | lease | co_rider | wanted`.
- User-facing choices are `Müük`, `Tasuta üleandmine`, `Rent`,
  `Kaasratsaniku otsing` and `Otsin hobust`.
- No subtype is selected silently.
- The selector is visible only in the enabled `horse + EE` mode.
- The selected subtype is local UI state only.
- Switching to an ordinary listing hides the selector; returning to horse mode
  restores the previous selection.
- Shared title and description remain intact while switching modes.
- `wanted` is the only subtype that does not require an already identified
  specific horse; later fields and confirmations must branch from this rule.
- Production build, desktop browser test and narrow-mobile browser test passed.
- This checkpoint does not save a draft, upload images, accept policies,
  create factual confirmations or publish an offer.
- Next isolated step: add the first typed horse-field model and local UI while
  keeping concrete-horse fields separate from the smaller `wanted` field set.

<!-- SELQIRO_V2_HORSE_BASIC_AI_TEXT_FLOW_20260831 -->
## V2_HORSE_BASIC_FIELDS_AND_AI_FLOW

2026-08-31 checkpoint:

- `/v2/sell` remains one shared listing-create route.
- The controlled `horse + EE` flow does not ask the user to select a duplicate
  global marketplace category.
- Horse discovery placement will later be derived from content type, species,
  market country and horse offer type.
- Shared form order is:
  content type → horse offer type → title/description → images → optional AI
  analysis → horse-specific fields.
- Ordinary listings use neutral, category-independent examples.
- BMW, E39 and other auto-part-specific default examples were removed.
- Horse title/description guidance adapts to:
  `sale | free_transfer | lease | co_rider | wanted`.
- User-authored title and description are never reset merely because the mode
  or horse offer type changes.
- Ordinary-listing AI remains category-oriented.
- Horse-mode AI does not choose an ordinary product category; it may later
  detect a visible mismatch and suggest only empty title, description or
  visible horse fields.
- AI never accepts publication policies or factual confirmations for the user.
- Concrete-horse flows show the first six basic fields:
  horse name, birth year, sex, breed, color and height.
- `wanted` shows only preferred sex and preferred breed.
- Static contract checks, production build and manual browser tests passed.
- No draft persistence, image upload, policy acceptance, confirmation or
  publication mutation is part of this checkpoint.
- Next isolated field patch: discipline, training level and suitability.

<!-- SELQIRO_V2_HORSE_USE_FIELDS_20260901 -->
## V2_HORSE_USE_FIELDS

2026-09-01 checkpoint:

- The shared `/v2/sell` horse flow now includes a separate typed use-field
  module after horse basic fields.
- Concrete-horse offer types (`sale`, `free_transfer`, `lease`, `co_rider`)
  show:
  - discipline or current use;
  - training level;
  - suitability.
- `wanted` uses a separate preference branch:
  - preferred discipline or use;
  - preferred training level;
  - intended rider/use and suitability preferences.
- Concrete-horse disclosures and wanted search preferences are separate local
  state branches and are never copied into each other.
- Temporary switching between horse offer types may preserve both local
  branches, but the future persistence mapper must submit only the branch
  relevant to the active offer type.
- The form order remains:
  title/description → images → optional AI → horse basic fields → horse use
  fields.
- Layout fix:
  - field cards are block-level and full width;
  - grid rows use `items-start`;
  - single-line inputs do not stretch to adjacent textarea height;
  - full-width textarea cards remain inside their borders.
- Production build, desktop tests and narrow-mobile tests passed.
- No database write, draft save, Storage mutation, Energy charge, confirmation
  or publication behavior was added.
- Next isolated patch: health and behavior disclosure fields.

<!-- SELQIRO_V2_HORSE_DISCLOSURE_FIELDS_20260901 -->
## V2_HORSE_DISCLOSURE_FIELDS

2026-09-01 checkpoint:

- The shared `/v2/sell` horse flow now includes a separate typed health and
  behavior disclosure module after the horse use fields.
- Concrete-horse offer types (`sale`, `free_transfer`, `lease`, `co_rider`)
  show seller-provided:
  - health notes;
  - behavior observations.
- `wanted` uses a separate preference branch:
  - health-related preferences;
  - behavior-related preferences.
- Concrete-horse disclosures and wanted preferences are separate local-state
  branches and are never copied into each other.
- UI wording explicitly states:
  - the information comes from the publisher;
  - Selqiro did not verify health, behavior, diagnoses or suitability;
  - health notes do not replace an independent veterinary assessment.
- The former use-field note saying health and behavior fields would be added
  later was removed after the new module became visible.
- Desktop and narrow-mobile layouts were tested.
- Production build and static contract checks passed.
- No database write, draft persistence, Storage mutation, Energy charge,
  policy acceptance, factual confirmation or publication behavior was added.
- Next isolated patch: define and add offer-type-aware price/budget fields
  without persistence or publication.

<!-- SELQIRO_V2_HORSE_PRICE_FIELDS_20260902 -->
## V2_HORSE_PRICE_AND_BUDGET_FIELDS

2026-09-02 checkpoint:

- The shared `/v2/sell` horse flow now contains an offer-type-aware price and
  budget module after the health and behavior fields.
- Commercial meanings remain in separate typed local-state branches:
  - sale price;
  - lease fee;
  - co-rider fee;
  - wanted-ad buyer budget.
- Sale supports `fixed`, `from` and `contact` modes.
- Lease and co-rider fees support `fixed`, `from` and `contact`, with a
  separate period value: day, week, month or agreed period.
- `free_transfer` has no editable amount and is always shown as free.
- `wanted` uses maximum-budget or flexible-budget semantics and is explicitly
  described as the buyer's budget, not a seller price.
- Switching offer types preserves each branch independently and does not copy
  sale, lease, co-rider or wanted values into another commercial meaning.
- The EE pilot UI currently fixes currency to EUR.
- Desktop and narrow-mobile browser tests completed without observed errors;
  field visibility, mode switching, value preservation and layout were
  checked.
- Production build and static contract checks passed.
- No draft persistence, database write, Storage mutation, Energy charge,
  policy acceptance, factual confirmation or publication behavior was added.
- Persistence remains intentionally blocked until a typed mapper defines the
  active branch and the database contract explicitly represents recurring fee
  periods and wanted-budget semantics.
- Next isolated UI patch: add the first privacy-safe EE horse location fields,
  without confirmations, persistence or publication.

<!-- SELQIRO_V2_HORSE_LOCATION_FIELDS_20260902 -->
## V2_HORSE_LOCATION_FIELDS

2026-09-02 checkpoint:

- The shared `/v2/sell` horse flow now contains a dedicated location module
  after the offer-type-aware price or budget section.
- Concrete-horse offers (`sale`, `free_transfer`, `lease`, `co_rider`) use a
  typed `specific` branch for the horse's actual location.
- `wanted` uses a separate typed branch for the buyer's desired search area.
- Switching offer type preserves both local branches independently and never
  copies a wanted search area into an actual horse location or vice versa.
- The first pilot fixes the country to `Eesti / EE` and exposes only city or
  municipality plus county or region.
- Exact address text, latitude and longitude remain absent from this UI and
  outside the local location state.
- The city field reuses the existing location-search API through the shared
  `LocationAutocomplete` component.
- `LocationAutocomplete` now supports an optional `locality` scope. Horse
  location uses it to exclude business, street, house-number and square
  results and to keep only matching locality-level suggestions.
- The autocomplete request lifecycle is stale-safe:
  - changing text immediately clears the old dropdown;
  - an older request is aborted;
  - request versioning also ignores a late older response;
  - clearing the field prevents an earlier response from reopening results.
- Browser testing confirmed that completed locality names such as Türi,
  Rakvere and Tartu return the correct locality after the debounce and network
  delay, without stale Tallinn or business results.
- Incomplete prefixes do not always receive a provider locality result. This
  is accepted as best-effort autocomplete behavior for this checkpoint because
  manual city and region entry remains available and incorrect stale results
  are no longer shown.
- Desktop and narrow-mobile branch switching, value isolation, selected-region
  filling, clearing behavior and layout were browser-tested without observed
  errors.
- Production build and static contract checks passed.
- No draft persistence, database write, policy acceptance, factual
  confirmation, publication or production-database change was added.
- Next isolated step: perform a read-only audit of the existing publication
  policy and horse factual-confirmation contracts before adding confirmation
  UI.

<!-- SELQIRO_V2_HORSE_PUBLICATION_GATE_UI -->
## 2026-09-03 — V2 horse publication-gate UI checkpoint

The shared `/v2/sell` horse flow now renders an UI-only
`HorseOfferPublicationGate` after `HorseOfferLocationFields`.

Implemented contract:

- two required publication-policy cards are identified by stable policy keys:
  `marketplace-general` and `horse-offer-ee`;
- the UI does not invent an acceptance state and currently marks both policy
  cards as not connected;
- all horse offer types use the four exact common confirmation keys:
  `publisher_confirms_age_18_or_over`,
  `publisher_confirms_information_accurate`,
  `publisher_accepts_transaction_responsibility` and
  `publisher_confirms_not_for_slaughter`;
- concrete-horse offer types (`sale`, `free_transfer`, `lease`, `co_rider`)
  additionally use `publisher_is_owner_or_authorized`,
  `publisher_confirms_horse_identified` and
  `publisher_confirms_passport_available`;
- `wanted` intentionally uses the four common confirmations only and does not
  ask the user to confirm ownership, identification or passport details for a
  horse that has not yet been selected;
- progress is `0/7 … 7/7` for concrete-horse offers and `0/4 … 4/4` for
  `wanted`;
- completion means only that the current local checkboxes are marked; the UI
  continues to state that publication is not connected;
- changing the horse offer type resets every local confirmation, preventing
  confirmations from silently carrying into another offer contract;
- temporarily switching to the ordinary-listing mode hides the horse gate but
  preserves the selected horse offer type and its local state when returning;
- AI must never mark policy acceptance or factual confirmations for the user.

Safety and persistence boundary:

- no policy-status RPC is called yet;
- `accept_publication_policy_v1` is not called;
- no horse draft is saved;
- no immutable `horse_offer_publication_events` row is created;
- no publication mutation, database migration or production change is included;
- later authority remains server-side validation of the exact active policy
  version and content hash plus a per-submission immutable confirmation and
  content snapshot.

Browser validation completed on desktop and narrow mobile for concrete-horse
and `wanted` branches, unchecked and completed progress states, native checkbox
interaction, offer-type reset behavior, ordinary/horse mode preservation and
responsive stacking without page-level horizontal overflow. Production build
passed.

Next exact isolated step:

1. add a read-only publication-policy status data layer around
   `get_my_required_publication_policy_status_v1`;
2. show loading, accepted, not-accepted and error states for the two required
   policies without adding an acceptance mutation;
3. keep horse draft persistence, policy acceptance writes and publication in
   later independent checkpoints.

<!-- SELQIRO_V2_HORSE_AGGREGATE_CONFIRMATION_UI -->
## 2026-09-04 — V2 horse aggregate factual-confirmation checkpoint

This checkpoint supersedes the earlier per-statement checkbox presentation in
the shared `/v2/sell` horse publication gate.

User-facing behavior:

- every required factual statement remains separately visible and readable;
- concrete-horse offers display seven statements;
- `wanted` displays the four common statements only;
- the user confirms the complete active statement set with exactly one
  aggregate checkbox;
- the wording avoids internal terms such as technical keys or aggregate state;
- the completed message says that all statements for the current offer are
  confirmed, while publication remains explicitly not connected.

Typed internal behavior remains granular:

- the aggregate checkbox sets every confirmation key required by the current
  offer type to `true` or resets every required key to `false`;
- concrete-horse offers retain all seven stable confirmation keys;
- `wanted` retains the four common stable keys only;
- changing the horse offer type resets the aggregate checkbox and all underlying
  confirmation values;
- temporarily hiding horse mode by switching to ordinary-listing mode preserves
  the current horse form state;
- the future immutable `horse_offer_publication_events.confirmation_snapshot`
  must still store the individual confirmation keys, not one undifferentiated
  boolean.

Policy acceptance remains a separate versioned evidence class. This checkpoint
does not load policy status, call `accept_publication_policy_v1`, save a horse
draft, create a publication event, publish content, change the database or touch
production.

Desktop and narrow-mobile browser tests were confirmed by the user. The seven
statements, one aggregate checkbox, checked state, status message and responsive
stacking remained usable without page-level horizontal overflow. Static source
checks and the production build passed.

Next exact isolated step:

1. add a read-only publication-policy status entity/API layer around
   `get_my_required_publication_policy_status_v1`;
2. load the two required documents for `horse_offer`, country `EE`, locale
   `et-EE`;
3. render loading, accepted, not-accepted and retryable error states;
4. keep policy acceptance writes, horse saving and publication disabled.

<!-- SELQIRO_V2_HORSE_POLICY_STATUS_READ_ONLY_2026_09_05 -->
## V2_HORSE_POLICY_STATUS_READ_ONLY

Checkpoint: 2026-09-05.

The shared `/v2/sell` horse publication gate now reads the authenticated user's required publication-policy status through `get_my_required_publication_policy_status_v1`.

Locked scope:

- content type: `horse_offer`;
- country: `EE`;
- locale: `et-EE`;
- expected active documents: `marketplace-general-v1` and `ee-horse-v1`.

Architecture:

- `HorseOfferPublicationGate`
  → `useHorseOfferPublicationPolicyStatus`
  → publication-policy entity API
  → Supabase RPC;
- UI receives the exact policy document ID, version, content hash, full body, summary and acceptance state;
- loading, ready, empty and error states are explicit;
- stale responses are ignored and retry remains read-only.

Important separation:

- versioned portal-rule acceptance is user-level append-only evidence;
- per-offer factual confirmations remain a separate offer snapshot;
- one user-facing aggregate checkbox maps to seven internal keys for a concrete-horse offer and four common keys for `wanted`;
- checking the per-offer aggregate confirmation does not accept either policy.

This checkpoint does not call `accept_publication_policy_v1`, does not save a horse offer, does not publish, and does not change the database.

Next isolated step: connect explicit acceptance of only missing active policy documents after a read-only contract review. Pass the exact server-returned document ID, version and content hash. Show the full policy text before acceptance. Keep horse save/publication absent.

<!-- SELQIRO_V2_HORSE_POLICY_ACCEPTANCE_CONNECTED_V1 -->
## V2_HORSE_POLICY_ACCEPTANCE_CONNECTED

Date: 2026-09-06

Completed and browser-confirmed:

- the shared `/v2/sell` horse publication gate reads the two required active
  policy documents through `get_my_required_publication_policy_status_v1`;
- every policy card keeps the exact active document body, version and content
  hash available, and the full text remains expandable before and after
  acceptance;
- a user who is missing current acceptance gets one aggregate policy checkbox
  and one `Salvesta nõustumine` action;
- the policy checkbox remains separate from the one aggregate per-offer factual
  confirmation checkbox;
- `accept_publication_policy_v1` is called once per missing active document with
  the exact `policy_document_id`, `policy_version` and `content_hash` returned by
  the authoritative status response;
- acceptance is owned by the authenticated user account; active identity is
  only server-resolved audit context;
- the hook guards duplicate clicks, refreshes authoritative status after every
  successful document and after any failure, and does not silently accept a
  policy whose snapshot changed during the operation;
- append-only/idempotent acceptance supports safe retry after partial success;
- a real authenticated browser test confirmed `Nõustumata` -> `Nõustutud`,
  persistence after reload, expandable full text, concrete-horse seven-statement
  confirmation, wanted four-statement confirmation, and responsive desktop and
  mobile behavior.

Current boundary:

- no horse draft save;
- no horse image upload;
- no Energy mutation;
- no publication-event creation or publication mutation;
- no database-schema change in this client checkpoint.

Next isolated work:

- audit `save_my_horse_offer_draft_v1` read-only;
- map every current shared-form branch to the exact existing persistence
  contract before connecting a write;
- keep image upload and publication mutation outside the first horse-draft
  persistence checkpoint.

<!-- SELQIRO_EE_HORSE_OWNER_DRAFT_SAVE_RPC_V1 -->
## EE_HORSE_OWNER_DRAFT_SAVE_RPC_V1

2026-09-06 local database checkpoint:

- New migration: `20260906150000_add_ee_horse_offer_owner_draft_save.sql`.
- New rollback SQL contract test: `20260906150000_ee_horse_offer_owner_draft_save_test.sql`.
- Added authenticated `save_my_horse_offer_draft_v1`.
- The RPC resolves the actor with `auth.uid()` and the authoritative owner scope with `require_my_active_identity_v2()`; the browser does not choose an identity ID.
- The first pilot remains fixed to Estonia and EUR and requires an active `horse-offer-ee` policy that supports the selected offer type.
- The RPC creates a new draft or updates only an existing `draft`/`rejected` offer owned by the active identity. Re-saving a rejected offer returns it to `draft` and clears stale publication-lifecycle fields.
- Concrete-horse and `wanted` payloads are mutually exclusive. Sale, free transfer, lease, co-rider and wanted price/budget semantics are validated independently.
- Branch-specific data uses a server-constructed `horse_offers.details` object with `schema_version = 1`; it stores a recurring fee period for lease/co-rider or wanted preferences, buyer budget and search area.
- Draft saving does not require policy acceptance, does not store per-offer factual publication confirmations, does not mutate images, does not create a publication event, does not publish and does not spend Energy.
- Production is unchanged at this checkpoint.
- Local static checks, production build, full local Supabase reset and authenticated rollback SQL tests passed.
- Next: commit and push this migration checkpoint, then apply it through a separately controlled linked-production backup, dry-run, push and schema verification. Only after production verification should the V2 client draft-save API/hook/UI be connected.


<!-- SELQIRO_EE_HORSE_OWNER_DRAFT_SAVE_PRODUCTION_ROLLOUT_V1 -->
## EE_HORSE_OWNER_DRAFT_SAVE_PRODUCTION_ROLLOUT_V1

2026-09-07 production checkpoint:

- Linked Supabase project: `vyjletlmwoiwxsnsunlm`.
- Productionis rakendati migratsioon `20260906150000_add_ee_horse_offer_owner_draft_save.sql`.
- Productionis on nüüd autentitud RPC `save_my_horse_offer_draft_v1`.
- Enne push'i oli migratsioon ainult lokaalne; pärast push'i on local ja remote ajalugu sünkroonis ning linked dry-run on tühi.
- Production public-schema järelkontroll kinnitas RPC deklaratsiooni, `SECURITY DEFINER` piiri, autentitud käivitusõiguse, anonüümse käivitusõiguse puudumise ja kõrvalmutatsioonide puudumise.
- Mustandi salvestus loob või uuendab ainult aktiivsele identiteedile kuuluvat Eesti hobusepakkumise mustandit ning hoiab `specific` ja `wanted` andmesemantika eraldi.
- Mustandi salvestus ei nõua reeglitega nõustumist, ei salvesta pakkumisepõhiseid avaldamiskinnitusi, ei halda pilte, ei avalda kuulutust ega tarbi Energy't.
- Klient ei ole veel RPC-ga ühendatud.
- Järgmine eraldatud samm on `/v2/sell` kliendi read-only audit, seejärel typed entity API ja mustandi salvestamise ühendus ilma pildi- või avaldamisvoogu lisamata.

Rollout evidence:

- `/Users/taivo/Downloads/selqiro-recovery/v2-horse-owner-draft-save-production-rollout-20260907-110828/result.txt`
- `/Users/taivo/Downloads/selqiro-recovery/v2-horse-owner-draft-save-production-rollout-20260907-110828/production-public-after-horse-owner-draft-save.sql`

<!-- SELQIRO_V2_HORSE_DRAFT_SAVE_CLIENT_CONTRACT_V1 -->
## V2_HORSE_DRAFT_SAVE_TYPED_CLIENT_CONTRACT

2026-09-07 checkpoint:

- The production `save_my_horse_offer_draft_v1` RPC now has a typed V2 browser
  boundary.
- `src/entities/horse-offer/model/types.ts` owns the exact draft input and the
  minimal returned draft model.
- `src/entities/horse-offer/api/saveMyHorseOfferDraft.ts` is the only browser
  wrapper that calls the horse owner draft-save RPC.
- `src/features/listing-create/model/horseOfferDraftSave.ts` converts the current
  form snapshot into the exact RPC payload.
- The mapper sends only the active semantic branch:
  - concrete horse data for `sale | free_transfer | lease | co_rider`;
  - wanted preferences, budget and search area for `wanted`.
- Seller price and wanted budget remain separate.
- Lease and co-rider fee periods remain explicit structured values.
- The EE pilot sends only the visible city/municipality and region values;
  `locationText`, latitude and longitude remain null.
- The browser does not send an arbitrary `details` JSON object.
- The RPC result is accepted only when exactly one row is returned with status
  `draft`; the returned offer ID is available for a later update call.
- `ListingCreatePage.tsx` is intentionally unchanged and no user-facing draft
  save action exists yet.
- Draft saving remains separate from policy acceptance, factual publication
  confirmations, horse images, review/publication and Energy.
- No database or production mutation is performed by this source checkpoint.
- Production build passed; no browser test was required because visible UI did
  not change.

Next exact client checkpoint: add one explicit user-triggered horse draft-save
flow through a feature-level mutation boundary, preserve the returned offer ID
for subsequent saves, and keep image upload and publication outside that patch.

<!-- SELQIRO_V2_HORSE_OPTIONAL_DRAFT_SAVE_ACTION_V1 -->
## V2_HORSE_OPTIONAL_DRAFT_SAVE_ACTION

2026-09-11 checkpoint:

- The shared `/v2/sell` horse branch now exposes one explicit optional draft
  save action after the horse location fields and before the publication gate.
- The action is intentionally compact and secondary:
  `Jätkad hiljem?`, `Valikuline`, `Salvesta hilisemaks`.
- A completed horse offer must later be publishable directly through the primary
  `Avalda kuulutus` action; no visible mandatory draft stage is allowed.
- There is no autosave.
- The first successful save keeps the returned `offerId` only in the mounted
  form session. Later explicit saves update that same private draft.
- One in-flight guard prevents duplicate requests.
- UI phases are `idle`, `saving`, `saved` and `error`.
- A form-revision fingerprint prevents stale success feedback after the user
  changes the form while or after a request completes.
- The custom hook is called unconditionally before the page's loading and login
  early returns, preventing React hook-order changes when auth state settles.
- Desktop and mobile browser behavior was confirmed by the user: first save,
  saved state, changed-form state, second save and compact responsive layout all
  worked without a hook-order error.
- This action does not upload images, accept policies, persist factual
  publication confirmations, publish, spend Energy, alter database schema or
  change production configuration.
- The `horse_offers` domain remains the horse-specific source of truth. After
  publication, horse offers must join the shared listing lifecycle and user
  surfaces through a deliberate read/management contract rather than a second
  independent copy of the same content.

Next exact step: perform a read-only audit of the existing generic listing
lifecycle, My Area/store-category contracts, horse image foundation and horse
publication-event foundation. Use that audit to define the smallest publish-first
orchestration and the shared listing projection before enabling real horse
publication.

<!-- SELQIRO_MARKETPLACE_ITEM_PROJECTION_V1 -->
## Shared marketplace-item read projection foundation

Canonical ordinary listings remain in `public.listings`. Canonical horse offers remain in `public.horse_offers`; no shadow `listings` row is created for a horse offer.

The internal view `public.marketplace_item_projection_v1` defines the first common read shape:

- shared identity: `content_type + content_id`;
- `content_id` is text so bigint listing IDs and UUID horse-offer IDs align without changing either canonical key;
- `source_status` preserves the domain status;
- `lifecycle_status` maps ordinary `sold` to shared `closed` and horse `published` to shared `active`;
- card-safe title, description, price, primary image, category/location, activity and search fields are aligned;
- exact horse location, coordinates, confirmations, moderation notes and unreviewed `details` are excluded.

The view is internal and read-only. Direct `anon` and `authenticated` access is revoked. It is not a universal search engine: high-volume public search may use source-specific indexed branches and return the same projection shape. This preserves search scalability and avoids unindexed full-view scans.

This checkpoint does not add publishing, public visibility, My Area integration, store-category relations or client code. The next isolated step is an owner-scoped read RPC over the shared contract.

<!-- SELQIRO_OWNER_MARKETPLACE_ITEMS_RPC_V1 -->
## Owner marketplace-item read RPC foundation

The new authenticated read-only RPC `public.get_my_marketplace_items_v1` reads the active identity through `public.marketplace_item_projection_v1` and returns the shared `content_type + content_id` identity together with source and lifecycle statuses.

The legacy `get_my_identity_listings` contract remains unchanged until the typed discriminated-union client is added. This checkpoint changes no My Area UI, status mutation, publication flow, Energy behavior or production database.

Owner filters are status, search, store category, bounded limit and offset. Store-category filtering currently matches only existing generic `listing_store_categories` relations. Horse offers remain visible without a category filter but are not treated as category-assigned until a separate polymorphic marketplace-item category relation exists.

<!-- SELQIRO_MARKETPLACE_ITEM_OWNER_READ_PRODUCTION_ROLLOUT_20260911 -->
## 2026-09-11 — Marketplace-item owner read production rollout

The linked production project `vyjletlmwoiwxsnsunlm` applied these migrations in order:

1. `20260911203000_add_marketplace_item_projection_foundation.sql`
2. `20260911220000_add_owner_marketplace_item_read_rpc.sql`

Production now contains the read-only `public.marketplace_item_projection_v1` contract and authenticated owner RPC `public.get_my_marketplace_items_v1`. The shared identity is `content_type + content_id`. Canonical generic listings remain in `public.listings`; canonical horse offers remain in `public.horse_offers`. A horse offer does not receive a duplicate generic `listings` truth row.

`public.get_my_identity_listings` remains available for legacy compatibility. Post-rollout read-only verification confirmed both migrations as local-and-remote, no pending migrations, the production schema contract, a passing production build and a clean worktree.

The first rollout script had already applied both migrations when its overly strict `pg_dump` text matcher reported a false-negative final status. The tolerant read-only verifier subsequently confirmed the deployed objects. Do not repeat the production push or perform a blind rollback because of the earlier parser result.

This rollout did not connect the new RPC to TypeScript, did not change My Area UI, and did not change status, store-category, publication or Energy mutations. Next isolated step: add the typed owner marketplace-item client read contract before changing the owner UI.

<!-- SELQIRO_OWNER_MARKETPLACE_ITEM_CLIENT_CONTRACT_V1 -->
## Typed owner marketplace-item client contract

The owner read boundary now has a typed browser client under `src/entities/marketplace-item`:

- `model/types.ts` defines a `listing | horse_offer` discriminated union;
- the stable client identity is `contentType + contentId` and every source ID is represented as a string;
- `api/mappers.ts` validates and maps the RPC snake_case row into the typed model;
- `api/getMyMarketplaceItems.ts` wraps `get_my_marketplace_items_v1` with bounded limit/offset and status, search and store-category filters.

The client keeps both `sourceStatus` and shared `lifecycleStatus`. Domain-specific writes must continue to use the canonical listing or horse-offer mutation contract; the shared read model is not permission to merge write paths.

This checkpoint does not import the new API into `useMyAreaListings`, does not render horse rows and changes no status mutation, store-category mutation, publication flow, Energy behavior, database or production state. The next step begins with a read-only hook/UI adapter audit and then connects the owner hook while preserving the current ordinary-listing UI.

<!-- SELQIRO_V2_MY_AREA_MARKETPLACE_ITEM_READ_CONNECTION_V1 -->

## 2026-09-12 V2 My Area owner marketplace-item read connection

- `useMyAreaListings` loads owner content through the typed `getMyMarketplaceItems` client via the local `getMyAreaOrdinaryListings` compatibility adapter.
- The first connection deliberately keeps only `contentType === "listing"` and maps the shared owner read model to the exact existing `MyIdentityListingCard` contract.
- Ordinary listing lifecycle presentation continues to use `sourceStatus`; existing search, status filtering, store-category filtering, five-row preview, status mutation, detail route and edit route remain unchanged.
- Horse-offer rows are deliberately not rendered in this checkpoint.
- No database, production, publication, store-category, Energy or horse-offer mutation changed.
- Manual browser verification confirmed that the existing ordinary-listing UI and filters still behave as before.
- Known follow-up: after opening a listing from an expanded `Vaata kõiki` view, browser Back currently recreates the section in its five-row preview state instead of restoring the expanded state and previous scroll position.
- Next isolated step: define and audit content-type-aware My Area routes, actions and row presentation before exposing `horse_offer` rows.

<!-- SELQIRO_V2_MY_AREA_MARKETPLACE_ITEM_ROW_ACTION_CONTRACT_V1 -->
## 2026-09-12 My Area marketplace-item row action contract

A feature-level owner-management row contract now exists under `src/features/my-area/model`:

- `myAreaMarketplaceItemRow.ts` defines a discriminated `listing | horse_offer` row model;
- `mapMyAreaMarketplaceItemRow.ts` is a pure exhaustive mapper from the shared `OwnerMarketplaceItem` read model;
- ordinary listing rows receive encoded detail/edit routes and the explicit owner status actions `active`, `paused`, and `sold`;
- horse-offer rows deliberately receive `detailHref = null`, `editHref = null`, `canChangeStatus = false`, and an empty status-action set until horse-specific owner routes and mutations exist.

This row contract is presentation and capability metadata only. It does not authorize writes and it does not merge the canonical listing and horse-offer write paths. The hook and UI are not connected in this checkpoint, horse rows are not rendered, and status, store-category, publication, Energy, database, and production behavior remain unchanged.

Next isolated step: perform a read-only audit of the exact hook/UI field and action assumptions, then connect the content-type-aware row model without enabling any new mutation. Existing ordinary-listing behavior must remain unchanged; horse rows may only expose actions whose dedicated contracts actually exist.

<!-- SELQIRO_V2_MY_AREA_CONTENT_TYPE_AWARE_ROWS_20260913 -->
## V2 My Area content-type-aware owner rows checkpoint — 2026-09-13

- The canonical owner read remains `get_my_marketplace_items_v1` through the typed marketplace-item entity boundary.
- My Area now consumes both `listing` and `horse_offer` rows while preserving the existing `MyIdentityListingCard` hook contract through a typed row mapper and type guard.
- Ordinary listing behavior is unchanged: image/title opens `/v2/listing/[id]`, edit opens `/v2/my-area/listings/[id]/edit`, and `active / paused / sold` remains the existing listing-only status action.
- Horse offers now appear in the same My Area list as compact read-only rows. They do not synthesize a generic listing ID, generic detail route, generic edit route or listing-status mutation.
- The horse row shows the offer label, title, offer/location metadata, price and source status. Desktop media alignment uses an 8 px inset so horse media aligns with ordinary listing thumbnails without increasing row height.
- Production build and read-only desktop browser verification passed. The browser test confirmed horse rows were visible and no status, store-category, publication or Energy mutation was called.
- The existing My Area return-context issue remains deferred: after `Vaata kõiki`, opening a late row and using browser Back can restore the five-row preview instead of the prior expanded position.
- Next isolated step: begin with a read-only audit of horse owner detail, edit, publication and lifecycle action contracts before enabling any horse-row action.

<!-- SELQIRO_HORSE_OWNER_DETAIL_READ_V1 -->
## 2026-09-13 — Secure owner horse-offer detail read contract

- Added database migration `20260913113000_add_owner_horse_offer_detail_read.sql`.
- Added authenticated read-only RPC `get_my_horse_offer_v1(uuid)`.
- The RPC resolves the active identity in the database through `require_my_active_identity_v2()` and never accepts a client-provided identity ID.
- Canonical source remains `horse_offers`; the shared owner identity remains `content_type + content_id`.
- The owner result contains the complete editable horse-offer fields, private owner location fields, versioned `details`, lifecycle timestamps and deterministically ordered image metadata.
- Image Storage paths, uploader IDs and `current_publication_event_id` are intentionally not returned to the browser.
- Direct authenticated/anonymous table reads remain revoked.
- No route, client wrapper, edit mutation, publication mutation, lifecycle mutation, store-category mutation, Energy mutation or production rollout was added.
- Local reset, rollback SQL contract test and production build must pass before commit.
- Next isolated patch: typed horse-owner detail model, mapper and browser RPC wrapper; do not connect a route in the same patch.

<!-- SELQIRO_OWNER_HORSE_OFFER_DETAIL_READ_PRODUCTION_V1 -->
## 2026-09-13 owner horse-offer detail read production checkpoint

- Source checkpoint `c866cde` (`Add owner horse offer detail read`) is committed and pushed to `origin/main`.
- Migration `20260913113000_add_owner_horse_offer_detail_read.sql` is applied to the linked production project `vyjletlmwoiwxsnsunlm`.
- Local and remote migration histories both contain `20260913113000`; the post-rollout linked dry-run reports no pending migrations.
- Production now exposes the read-only owner RPC `public.get_my_horse_offer_v1(uuid)`.
- The RPC resolves the authenticated actor and active identity server-side and reads the canonical `public.horse_offers` domain instead of creating a duplicate generic listing row.
- The owner detail contract includes the ordered safe image payload needed by a future owner detail/edit surface while keeping Storage paths, uploader IDs and the internal current publication-event reference out of the result.
- `PUBLIC` execute is revoked, `anon` has no direct execute grant, and only the intended authenticated/service roles receive execution access.
- Production verification passed against a fresh schema dump. The verification run was read-only and confirmed that horse offers, horse images, policy acceptances, publication events, publication state, lifecycle status, store-category relations and Energy were not mutated.
- No client route or edit/publication/status mutation was added in this checkpoint.

Next isolated step: audit the existing horse-offer entity boundary, then add a typed owner horse-offer detail model, mapper and browser RPC wrapper for `get_my_horse_offer_v1` without connecting UI or any write action yet.

<!-- SELQIRO_OWNER_HORSE_OFFER_DETAIL_CLIENT_CONTRACT_V1 -->

## 2026-09-13 — owner horse-offer detail typed client contract

Completed:

- added `OwnerHorseOfferDetail`, `OwnerHorseOfferImage` and `OwnerHorseOfferStatus` to the horse-offer entity model;
- added a strict unknown-to-domain mapper for the production owner RPC `get_my_horse_offer_v1`;
- added the read-only browser wrapper `getMyHorseOffer(offerId)`;
- the shared identity remains `content_type + content_id`, with `horse_offer` as the discriminant;
- an empty RPC result maps to `null`;
- the mapper rejects mismatched `content_id` / `offer_id`, unsupported enum values, malformed numbers and malformed image rows;
- internal Storage paths, uploader IDs and publication-event internals are not represented in the client model;
- isolated mapper behavior tests, diff checks and the production build passed.

Boundary:

- the new API is not connected to a hook, route or My Area UI yet;
- no edit, publication, status, store-category, image or Energy mutation was added;
- no database or production change was made in this client checkpoint.

Next exact step:

- run a read-only audit for the owner horse-offer detail hook and route connection;
- then connect the typed read contract without enabling edit or lifecycle mutations in the same patch.

<!-- SELQIRO_V2_OWNER_HORSE_OFFER_READ_ONLY_DETAIL_ROUTE_20260913 -->
## V2_OWNER_HORSE_OFFER_READ_ONLY_DETAIL_ROUTE

The authenticated active-identity owner now has a dedicated read-only horse-offer detail route:

- route: `/v2/my-area/horse-offers/[id]`;
- canonical owner read: `public.get_my_horse_offer_v1`;
- browser entity API: `getMyHorseOffer`;
- feature hook: `useOwnerHorseOfferDetail`;
- states: loading, success, not-found and retryable error;
- the page displays owner-safe horse fields and ordered images without mutation controls;
- the route remains separate from the generic bigint listing detail route;
- the active-identity boundary remains authoritative in the RPC;
- Minu ala horse rows are not linked to this route yet;
- edit, publication, status, store-category, image and Energy mutations remain absent.

Production build and owner-browser validation passed. The next isolated step is a read-only audit of the Minu ala horse-row navigation boundary, followed by connecting only row detail navigation while preserving ordinary listing routes and mutation rules.

<!-- SELQIRO_MY_AREA_HORSE_OWNER_DETAIL_NAVIGATION_V1 -->
## V2_MY_AREA_HORSE_OWNER_DETAIL_NAVIGATION

Checkpoint:

- `src/features/my-area/components/MyAreaHorseOfferRow.tsx` uses one `next/link` navigation boundary for the image and primary text.
- The destination is `/v2/my-area/horse-offers/${encodeURIComponent(item.contentId)}`.
- The owner row keeps price, status and the read-only explanation outside the link.
- `horse_offer` remains read-only in My Area: no edit action, publication action or lifecycle/status mutation is exposed.
- Ordinary `listing` rows preserve their existing public detail, edit and status behavior.
- The owner detail route displays canonical owner data through the existing `get_my_horse_offer_v1` client contract.
- Wide and narrow browser checks passed; the staged code patch remained unchanged.
- No database, production, category, image, Energy or publication mutation was made.

Known follow-up:

- restore My Area expanded/view-all state and scroll position after returning from detail.

Next exact direction:

- perform a read-only owner horse-offer management audit;
- then implement edit, publication and lifecycle operations as separate controlled checkpoints.


<!-- SELQIRO_V2_OWNER_HORSE_EDIT_READ_ONLY_CHECKPOINT_20260913 -->
## 2026-09-13 — Owner horse-offer read-only edit form

The owner edit-route foundation follows `649d9da` (My Area horse owner-detail navigation):

- route: `/v2/my-area/horse-offers/[id]/edit`;
- thin route and V2 wrapper compose `OwnerHorseOfferEditPage`;
- `useOwnerHorseOfferEditForm` reuses `useOwnerHorseOfferDetail` and `getMyHorseOffer`;
- `hydrateOwnerHorseOfferEditForm` maps owner data into the existing shared horse form fields;
- specific-horse fields and `details.wanted` preferences, budget and search area stay separate;
- lease/co-rider periods are read from `details.recurring_fee`;
- the form is inside a disabled fieldset; text inputs are read-only and save is disabled;
- existing safe image metadata is displayed in returned order without image actions;
- the owner detail offers `Ava muutmisvaade` with an explicit read-only explanation;
- loading, not-found, retryable read errors and return navigation are present;
- no save, publication, policy acceptance, status, store-category, image or Energy mutation is added;
- canonical horse data remains in `horse_offers`, without a duplicate `listings` row.

Validation provenance: the original source patch passed build and the user's wide/narrow browser test. Its staged SHA-256 was `f7a326dec1a88a0ee680a146fc7355e0ac0b873e97090493270a7f7d7b26af2d`. The 2026-09-13 recovery snapshot has the same six-file patch and no unstaged differences. Collection itself was not a new build or browser test. The user had no `wanted` draft, so that branch is NOT browser-verified. The documentation/checkpoint runner requires a fresh successful build before creating the commit.

Next coherent feature: draft-only owner editing and save through the existing `save_my_horse_offer_draft_v1` contract. Inspect the current save wrapper, payload builder, shared field modules and SQL before enabling writes. Hydration is currently a presentation mapping, NOT a lossless update payload: preserve unedited stored fields and explicitly review defaults, private location fields and structured details before reuse. Never reuse generic listing writes or draft saving for published horse offers.

Workflow update: group tightly related low-risk API/hook/UI/tests/docs into one logical checkpoint. Keep authorization/database changes, publication, destructive image/Storage actions and Energy/payments independently controlled. Preserve a green build, relevant browser tests, scoped commit/push and a clean checkpoint. My Area view-all/scroll restoration remains a separate follow-up.


<!-- SELQIRO_OWNER_HORSE_DRAFT_UPDATE_CONTRACT_20260913 -->
## 2026-09-13 — Revision-checked owner horse draft update foundation

Base is committed/pushed `5f59250`. The actual source audit supersedes the earlier
suggestion to reuse `save_my_horse_offer_draft_v1` unchanged for owner editing.
That legacy RPC accepts draft/rejected, replaces details and clears lifecycle data;
the create mapper and read-only hydration are not lossless update payloads.

New migration `20260913190000_add_owner_horse_offer_draft_update.sql` adds an
`edit_revision` bigint maintained on all horse updates, one owner-safe atomic edit
snapshot RPC and one update-only, exact-draft, revision-checked patch RPC.
Omitted fields and unrelated details keys are preserved. Private location and
publication/lifecycle/image/Energy fields cannot be changed through the patch.
The existing read/save RPC definitions and visible UI remain unchanged.

See `docs/architecture/horse-offer-draft-update-v1.md` for the exact allowlist,
error behavior, test boundaries and required legacy-writer transition. Legacy
writes advance revision but are not themselves CAS-protected; before enabling an
owner editor, coordinate the optional same-session save path and retire/restrict
legacy updates through a controlled release. Do not claim global lost-update
protection merely because this new endpoint exists.

Local rollback SQL tests (new update plus two existing regression suites) and the
application build passed in the checkpoint runner. The complete temporary migration
and fixtures were rolled back; this is not a persistent local or production rollout.
No browser test was performed: the application source/UI did not change. Source is
prepared for a scoped commit after result review; production remains a separate step.


<!-- SELQIRO_HORSE_DRAFT_UPDATE_PRODUCTION_20260914 -->
## 2026-09-14 — Owner horse draft update deployed; editor remains read-only

Source checkpoint `fae9914` is committed and pushed. The user's 20:08–20:11
production rollout applied `20260913190000_add_owner_horse_offer_draft_update.sql`
to linked project `vyjletlmwoiwxsnsunlm`. All 18 local/remote migration versions
matched afterward and the final dry-run reported no pending migrations. This
supersedes the earlier local-only/pending-production status for this contract.

The rollout verified the revision column/check/trigger, four function bodies,
signatures, search paths, owners and explicit grants. Its public DDL comparison,
excluding only verified additions and comments, matched the pre-rollout baseline.
Existing save/read RPC bodies stayed unchanged. Do not edit this applied migration.

The source worktree stayed clean at `fae9914`; no UI/source edits, application-data
test writes or new build/SQL/browser/deploy tests were performed in that rollout.
The real local three-suite SQL test and build passed at 09:32; its migration and
fixtures were rolled back. Runtime RPC calls, role inheritance and browser/deploy
behavior are not established by the production schema verification.

`save_my_horse_offer_draft_v1` is still not revision-checked. It can overwrite newer
content when a stale legacy session writes last. Before exposing the owner editor,
coordinate the optional create-form repeat-save path and retire/restrict legacy
updates through a separately tested release. First creation must remain usable.
Use the atomic edit snapshot, decimal-string revision and changed-field patch;
never silently replace a conflict token or reuse hydration as a full update.

Current state and environment reference: `docs/99_V2_HANDOFF_NEXT_CHAT.md` at the top.
The rollout result ZIP is `horse-draft-production-rollout-20260914-200826-q4ulosn_.zip`.
Its SHA-256 is `9599e642a855c6c2bbc746947eca91ebbe2c977c8f444a501a8238b9dde0a420`.


<!-- SELQIRO_HORSE_DRAFT_REPEAT_SAVE_CLIENT_V1 -->
## Horse draft repeat-save client v1 — 2026-09-14

The compatible client separates first creation from same-ID repeat updates. The
legacy browser wrapper refuses non-null offerId. The new create response must
contain the exact initial revision, creator, identity, market and type; that same
write's submitted form is the baseline. Repeat saves use decimal-string revision
and scalar changed-field patches through update_my_horse_offer_draft_v1. No fresh
read token is paired with old input. Conflict and unknown outcomes freeze further
mutations without discarding the visible input; unknown first creation is not
automatically retried. These guards are session-local, not durable idempotency.

The private form is keyed by authenticated user. Same-user identity changes retain
input and block the wrong context; logout/account changes discard that user's form.
Saved/uncertain offer types are locked. Images remain unsaved and this is explicit.
The optional save is secondary; publish-first remains the product direction.

No SQL is changed. Old loaded clients can still issue unsafe legacy updates until
a separate server retirement. First creation still lacks atomic expected identity
and durable idempotency. Do not expose the owner editor or claim global lost-update
protection. Runtime/build/browser/commit evidence is recorded in the installer and
subsequent checkpoint results, not inferred from this entry.


<!-- SELQIRO_REPEAT_SAVE_BROWSER_COPY_20260915 -->
## 2026-09-15 — Repeat-save browser evidence and shared helper copy

The user reported that wanted changes persist after saving and the narrow view is
usable. The later A→B→A test was explicitly confirmed: B shows a disabled save
button with the context warning; returning to A restores the save action and the
user reports the change is preserved. The screenshots establish UI states, not an
independent server UUID/count audit or a global race-condition proof.

The installed client had 53 passing fake-transport Node checks and a real build
at the user's 2026-09-14 22:10 run. Four old local-only/no-save footers remained in
shared basic/use/location/price components. Only those helper texts are corrected;
field state, event handlers, save/auth logic and SQL remain unchanged. Four copy
regression checks extend the suite to 57. Fresh build/test and final visual/commit
results must be read from the completion runner, not inferred from this entry.

Helper components now explain field meaning and privacy without claiming that all
views save or that nothing saves. The create save-action owns saving feedback;
the owner editor stays read-only. No server legacy-writer retirement, first-create
expected-identity/idempotency, publication, images or Energy work is included.


<!-- SELQIRO_HORSE_LEGACY_RETIREMENT_LOCAL_20260916 -->
## 2026-09-16 — Legacy horse update retirement: local candidate

The compatible client is committed/pushed at `86e62d6`; the user's 16 Sep screenshots
show Ready/Production and the updated form on the real Vercel domain. These are
visual deployment checks, not a new database test or API alias-to-deployment proof.

Candidate `20260916200000_retire_legacy_horse_draft_updates.sql` preserves the old
37-argument first-create contract but rejects non-null offer IDs and removes its
unsafe UPDATE branch. Revision-checked update/snapshot/trigger contracts remain
unchanged. Existing listings, accounts, identities and applied migrations are not
rewritten or deleted. The owner editor remains read-only.

This entry is written only after the local runner's rollback suites, 57 explicit-TAP
client tests and build succeed; inspect its result ZIP for actual dated evidence,
staging and later commit status. Test schema/data are rolled back, not persistently
installed locally. The candidate is NOT applied to production. Historical old-writer
success tests run before retirement only; the post-retirement suite retains trusted
writer revision invalidation. Contract: `docs/architecture/horse-legacy-draft-update-retirement-v1.md`.

Before any production rollout, validate a bounded cutover/drain with two connections.
A sequential rollback suite is not proof that already-running old function bodies
have ended. First-create expected-identity/durable-idempotency remain separate open
contracts. No owner-editor unlock, publication, images, Energy or global safety claim.


<!-- SELQIRO_LEGACY_CUTOVER_LOCAL_PASS_20260916 -->
## 2026-09-16 — local legacy-update cutover evidence and source checkpoint

The real user run `horse-legacy-cutover-local-20260916-220202-jlzrwn9t`
passed at 22:02 (+03:00), using PostgreSQL 17.6 and multiple persistent psql
connections in ONE empty, marked, disposable local database. Its result ZIP SHA-256:
`4b3a73556c8330b6d1b4838397ea2e6601c8d647b4acc06c592065e04a049d51`.
Executed external runner `horse-legacy-cutover-local-v2-capabilities` SHA-256:
`17ae0502d576e747211b150af98d1d9cef5b8e6b2e8e81ded1efae06e6de3196`.
All 51 manifest entries match; its 40 assertion labels include six synthetic
observer-input faults, not 40 distinct full production end-to-end tests.

The exact horse SQL and retirement candidate were exercised. Auth/identity/policy
dependencies were an explicit synthetic fixture, not a cloned Supabase application.
An invocation started before replacement can still finish its OLD body. The early
negative control reproduced a late legacy overwrite of newer SYNTHETIC content.
Bounded waiting stayed closed until old active AND idle-in-transaction work ended;
it did not kill sessions. A genuinely later transaction did not prolong that wait.
Prepared SQL callers used the replacement and refused old-ID updates. Two concurrent
same-revision CAS writes produced one success and one 40001 conflict; revision
advanced once and preserved the winner. Real tracking stayed ON. Live observation
of an owned idle transaction passed; malformed/hidden/disabled/prepared observation
inputs were synthetic fault injection, NOT a live tracking-off or two-phase test.

Only this run's database was removed. Before/after original database catalog,
selected row hashes/counts and database-list hash matched. No original application
schema/data changes, permission grants, tracking changes or production commands.
The earlier full local rollback/regression, 57 TAP Node tests (fake API transport)
and real build remain the 20:37-20:38 evidence, not rerun by the cutover experiment.
The nine-file staged source package and base 86e62d6 stayed unchanged in the test.

Checkpoint completion adds only this evidence to five existing documents and does
not edit the tested migration or SQL tests. Its actual commit/build/push state must
be read from its result report and current Git, not assumed from this document.
The new migration `20260916200000` is NOT production-applied by source completion.
The production-applied `20260913190000` remains immutable. Owner editor stays read-only.

Next after reviewed source commit/push: design the bounded production write-pause /
old-transaction-drain protocol and perform a separate read-only production preflight.
Replace-then-drain is NOT an ingress pause and did not prevent the negative-control
overwrite during draining. These local tests are not approval of an online lossless
production cutover; no APPLY until that separate contract, fresh checks and consent.
First-create atomic expected identity and durable idempotency remain open separately.
No publication, images, Energy, lifecycle, category, or UI unlocking is included.
Do not rerun completed local/diagnostic/cutover runners or delete their attempt journal.


<!-- SELQIRO_HORSE_LEGACY_PRODUCTION_COMPLETE_20260919 -->
## 2026-09-19 — legacy horse draft updater retired in production; operation complete

This dated result supersedes historical "retirement pending", "pause preparation"
and RESUME_INTENT next-task instructions. Source base is
`3e61c14a9cd3d2609f001a51f20ee02f6690dabc`; the docs checkpoint does not change code.

Migration `20260916200000_retire_legacy_horse_draft_updates.sql` was applied once
on 17 September around 21:01 (+03:00), through the pinned Supabase CLI. The temporary
horse-row write pause was removed in that run. The old final schema comparator
incorrectly omitted the migration's intended COMMENT ON FUNCTION change; this was
a verification bug, not a reason to replay or modify the applied migration.
Saved-schema inspection confirmed only the exact legacy function body and its
exact comment changed, with no residual statement differences.

Actual final verification: `horse-cutover-verification-20260919-082523-_vqh681n.zip`,
SHA-256 `e084a6e40cc4c1757c4a953dda66a901670aebcb4eba768114c6ea68aec9a954`.
Fresh read-only observations at 08:26:01 and 08:26:35 (+03:00) confirmed:
- all 19 source migration versions in real production history, none pending;
- the retired legacy body and six stored migration statements match the source;
- neither temporary pause object exists; no transaction predates the recorded fence;
- fresh schema comparison permits only the exact legacy body and COMMENT change;
  both dumps contain 1328 statements and there are zero residual differences;
- clean main at 3e61c14 and freshly verified remote equality in that user run.

One local records/0010.json COMPLETE entry was appended only after these checks.
Its SHA-256 is `f55027469829ba55bf27eaed1bb8dd0877880e34524a583724336b65af8c74c2`.
All ten older operation records and three local test journals stayed unchanged.
The verifier made no production writes or source edits; build/SQL/browser tests
were not rerun. Full schema bytes remain private on the Mac and are not row backups.

Server contract now: legacy save accepts first creation with null offer ID only;
existing draft changes use update_my_horse_offer_draft_v1 with the exact matching
revision and a closed scalar changed-field patch. Trusted writes still advance
revision; no claim is made that all privileged writers are CAS-only. First-create
atomic expected-identity and durable idempotency remain separate launch gaps.

The owner editor remains READ ONLY. After this four-doc checkpoint is reviewed,
audit/design existing-draft owner editing against the atomic
get_my_horse_offer_edit_snapshot_v1 response and the existing revision-checked API.
Do not pair old detail values with a separately fetched revision, unlock the old
hydration blindly, or reuse the create RPC. Preserve unedited/private data, handle
unsupported values and conflicts, and keep offer type and non-draft status locked.
Images, publication, policy acceptance, lifecycle, categories and Energy are excluded.
Completed production/apply/verification and local test scripts must not be rerun;
preserve their ZIPs, the complete operation directory and the three test journals.


<!-- SELQIRO_OWNER_HORSE_DRAFT_EDITOR_CLIENT_20260919 -->
## 2026-09-19 — Existing owner horse draft editor client

Base: `8914dc1`; production legacy-update retirement is already COMPLETE.
The client editor now reads `get_my_horse_offer_edit_snapshot_v1` and updates only
an existing draft through `updateMyHorseOfferDraft`. It never creates a replacement
horse offer, uses the retired legacy update or writes a generic listing.

Data and revision come from one atomic read. Revision remains decimal text.
The immutable loaded snapshot, corresponding form baseline and current input are
separate. Patches compare the same baseline and include only changed active scalar
fields; changing price/budget mode also includes its required amount/clear.
Unknown structured shapes do not become editable display defaults. Stored wanted
`unknown` sex is represented explicitly. Private precise location locks locality
editing without preventing title/other permitted changes; exact location stays intact.

The per-user/per-offer session has no create dependency or browser persistence.
Fields are locked during writes and rereads. Acknowledged save plus failed read is
a read-retry state, never a reason to repeat the write. Conflict/unknown result
retains input and blocks writes until an explicit discard-and-reload decision.
A newer post-save snapshot replaces data and version together, with a notice.

Only the exact UUID horse editor route avoids the identity switcher's full reload.
The editor revalidates context itself. Same-user A→B→A preserves input and original
revision; B cannot save. Account/logout changes purge this form; stale responses
cannot populate another user/offer. The entity/RPC remains authorization authority.
The client precheck is not an atomic cross-tab identity lock.

No image writes, publication, policy acceptance, lifecycle, categories or Energy
are added. Other owner routes retain their previous reload behavior. Visible Back,
reset and discard actions ask before losing local edits; beforeunload is best-effort,
not durable persistence or a complete SPA/navigation guard.

Installer runs 129 Node checks (57 create-regressions, 72 editor checks) with fake
API transport and a real local npm build before staging. One obsolete static
read-only-editor assertion is replaced by a keyed/delegated editor boundary check.
Actual browser verification and commit/push are separate gates; use result logs,
not this source entry, as evidence of executed tests. See the new client contract.


<!-- SELQIRO_OWNER_HORSE_VIEW_CORRECTION_20260919 -->
## 2026-09-19 — Owner horse view correction, client-only

Source base is committed `8914dc1` plus the 20 staged editor files. The user ran
129 checks and a real build. Browser feedback confirmed title persistence, seller
price/location, stale second-editor rejection and narrow layout. Wanted budget/
search-area persist in the editor but were absent from the owner detail/list.
Identity testing was BLOCKED by the missing V2 shell, not passed.

The 22:16 read-only collector returned 24 exact sources and unchanged local Git.
It confirms the v1 list projection/RPC does NOT return wanted budget/search-area.
The owner detail DOES return canonical `details.wanted`. This patch fixes owner
detail display and adds the existing V2Shell once per horse wrapper. The shell
owns the sole main landmark; auth/save/revision and route-reload logic are unchanged.
Wanted preferences stay preferences, budget stays budget, search area stays search
area. Exact/private location and arbitrary JSON are not rendered.

Until the separately controlled read-model extension, the list must say
`Eelarve detailvaates` / `Otsingupiirkond detailvaates`, not fabricate missing data
or say price agreed/location unset. This is an explicit interim disclosure, NOT
completion of wanted values in list rows. No N+1 detail loads or form-state cache.
Next after this client check: scoped source completion, then a minimal additive
owner list read contract returning wanted summary fields in one bounded response.
Do not copy budget/search area to seller-price/horse-location columns or edit an
already applied migration. No public/index/search semantics are silently changed.

The correction adds 37 read-view checks to the 129 client checks. They use actual
TS modules, synthetic rows/hooks/JSX interpretation, not React DOM or SQL. Fresh
Mac build and targeted wanted/detail/header identity/narrow browser validation
are separate gates. No DB commands, package installs, commit/push, deployment,
production-journal edits, images, status, publication or Energy changes here.


<!-- SELQIRO_OWNER_HORSE_EDITOR_BROWSER_ACCEPTED_20260919 -->
## 2026-09-19 — Existing horse draft editor and owner views accepted

The combined 29-file client checkpoint follows `8914dc1`. User browser acceptance
now supersedes the earlier missing-header blocker: wanted detail shows the saved
5000 EUR buyer budget and Rapla search area; the shared header is visible; the
editor A-B-A identity test and narrow layout pass. The existing same-ID sale/wanted
persistence and stale second-editor refusal are earlier user-reported evidence,
not newly repeated SQL tests. Save/auth/session code was unchanged by the view fix.

The exact 22:48 view-fix result passed 166 Node checks (synthetic API/hooks/JSX) and
a real application build, leaving 29 files staged. The checkpoint finisher only
adds these four documentation records, builds and requests COMMIT PUSH. Read its
result for actual commit/hash/push; this text cannot contain its future commit.

Next independent task after a clean checkpoint: a minimized, bounded owner-list
read contract for wanted budget and search area. V1 returns neither. Interim list
labels point to detail; do not claim actual list values are implemented. Preserve
horse_offers as canonical and buyer/seller semantics; no N+1, raw private JSON,
form-cache truth source or copying wanted values into seller columns.

No new publication, lifecycle, image/Storage, category, Energy or migration work
belongs to this finish. Production retirement 20260916200000 remains previously
applied/verified with a COMPLETE operation journal; do not replay it. First-create
identity/idempotency, My Area return context and launch QA remain separate tasks.


<!-- SELQIRO_WANTED_OWNER_READ_ISOLATED_ACCEPTED_20260922 -->
## 2026-09-22 — Minimized wanted owner-list read: isolated SQL accepted

Stable parent is `1ae842fbfcc8a8d52f3f44eae8913049a2482c38` (owner draft editing and corrected
owner views, committed/pushed Sept20). The additive server-source package adds
`get_my_marketplace_items_v2` and a private wanted-summary projection helper.
All 25 V1 columns, ownership, filters, bounds and page order are retained; only
`wanted_summary` is appended. Buyer budget/search area stay separate from seller
price/object location. No N+1 detail reads, full details exposure or shadow rows.
The browser still calls V1; actual wanted list values are NOT connected yet.

Accepted SQL evidence: `wanted-selected-schema-test-20260922-112615-yvgblt0g.zip`,
SHA-256 `303fbefa07177fc88a936a2f18d0b078c9fe5d332d120d81f5d23cb5b0ee81fe`. Actual Mac run Sept22
11:26–11:30 (+03): exact original wanted batch, 133 PASS notices and both final
markers, exit 0. The NEW isolated helper used captured real selected schema and
ACL/RLS, not auth/identity/V1 stubs. Rollback restored selected schema/privileges
and 13 empty tables; candidate functions absent; helper removed. Original selected
baseline and logical schema stayed unchanged. No original database write or test
replay, production, build, fresh remote check or repository change in that run.
This is NOT a full Supabase/Auth HTTP/browser/load test. The Sept21 original
signal-11 incident remains unexplained; that original interrupted run is not PASS.

This seven-file source checkpoint updates four current documents plus the new
contract document, preserves migration/test bytes, requires a fresh build and
explicit COMMIT PUSH. Read runner result/Git for actual completion. Next after
reviewed clean commit: separate read-only production preflight; no apply until
separate consent; connect the client only after verified deployment of this read.
Do not replay completed tests, retirement operations or their COMPLETE journals.

User-approved product direction: launch is publish/find/contact/agree, not
user-to-user transaction processing, escrow or complex booking. Selqiro's own
optional Energy purchases remain separate. Normal participation is not Energy-gated.
Use one simple adaptive form; future generic purposes are sell/want-to-buy and
offer-rental/want-to-rent, with real-estate wording adapted to üür. This read package
does not implement those ordinary-listing purposes. User-facing simplicity must
not hide budget/location semantics or require unnecessary detail-page clicks.


<!-- SELQIRO_WANTED_OWNER_READ_PRODUCTION_VERIFIED_20260923 -->
## 2026-09-23 — Wanted owner-summary read deployed and verified

Actual production rollout: `wanted-owner-production-rollout-20260923-095611-ncu89gqs.zip`,
SHA-256 `bbe1e603ac5f60a8cc40779d9ad51be8f31060c2c17df6a5f5ef65a1435132a0`.
User run Sept23 09:56-09:58 (+03), finished 09:58:51: one explicitly approved
application of `20260920150000`, CLI exit 0, 20 local/20 remote versions paired,
exact recorded migration SQL, two new function contracts/ACLs verified, post dry-run
with nothing pending. Source remained clean `53615de`; remote equality was checked
in that run. This document does not claim a new live database observation.

`get_my_marketplace_items_v2` is installed. It keeps the existing 25 v1 columns and
adds minimized `wanted_summary`; v1 itself is unchanged. The private pure helper
`project_horse_wanted_owner_summary_v1` cannot be executed directly by anon,
authenticated or service_role. V2 RPC EXECUTE: anon=false, authenticated=true,
service_role=true. Existing horse table access, writers and revision rules remain.

The browser still calls v1. Owner draft editing, wanted detail, stale-write refusal
and identity switching remain available, not reset to the old read-only phase.
ONE NEXT FEATURE after this documentation checkpoint: typed v2 owner-list loading,
strict summary mapping and My Area budget/search-area display with targeted tests.
One bounded request, no per-row detail fetch, raw details exposure or saved shadow
listing. Invalid summary sections are not zero/flexible-budget assumptions.

The 133-check real isolated SQL suite and 166 synthetic client checks remain prior
evidence; rollout did not rerun SQL/build/browser or verify frontend deployment.
The new docs-only finisher builds and requests COMMIT PUSH; read its result for
its new Git hash/status. It does not connect to any database or replay the rollout.
The three-record apply journal is COMPLETE and must be preserved. All earlier
retirement COMPLETE journals remain untouched. No generic buy/rent form is added.


<!-- SELQIRO_WANTED_OWNER_LIST_CLIENT_20260923 -->
## 2026-09-23 — Typed wanted owner-list client connection

Base: `4f44a881f264e3392c37b6a11adee24e0b4800ef` (docs rollout completed
10:30 +03, clean and pushed). Production migration `20260920150000` was applied
and verified at 09:58 +03; no new DB command belongs to this client checkpoint.

`getMyMarketplaceItems` now reads `get_my_marketplace_items_v2` with unchanged
bounded parameters. The entity parser keeps only supported version-1 budget and
coarse search-area fields. Null/invalid sections stay unavailable independently;
missing data never becomes flexible, zero/free, seller price or horse location.
No raw details or per-row reads are introduced. Only horse wanted rows use the
summary; generic and specific-horse presentation retains its existing semantics.

My Area shows maximum/flexible budget and deduplicated coarse search area. Valid
empty area says `Otsingupiirkond lisamata`; unavailable sections retain detail-view
wording and the existing row link. Budget is not copied to seller `priceAmount`;
area is not copied to horse `city`/`region`. Owner detail and list share the extracted
money formatter with unchanged detail behavior. The mixed column is `Hind / eelarve`.
Filters/order/pagination and identity-route invalidation remain unchanged; new
summary fields are not new search predicates or client-side limited-page filters.

Validation: installer runs 245 Node checks (166 prior + 79 new, synthetic transport,
hooks/JSX, actual TS modules and strict core checks), then a fresh Next build.
Use its actual result for PASS, staged scope and hashes. Browser, commit/push and
frontend deployment are NOT completed by the installer. Next: targeted list wanted,
ordinary/sale, active-identity and narrow-view browser review, then scoped completion.
Existing CAS editor, first creation, publication/images/Energy are not changed.


<!-- SELQIRO_WANTED_LIST_ACCEPTED_AND_KUULUTUSED_DECISION_20260924 -->
## 2026-09-24 — Wanted owner-list browser acceptance and naming decision

The user confirmed all four requested list checks: wanted budget/search area
matches the owner detail, sale/ordinary rows and actions remain correct,
identity A -> B -> A isolates lists, and narrow layout is usable. Screenshots
explicitly show `Eelarve kuni 5 000 €` / `Rapla maakond` in list and detail;
identity and narrow checks are user reports, not newly automated browser runs.
Actual installer evidence: `wanted-owner-list-client-20260924-095341-5cwr5sa3.zip`,
SHA-256 `77c7e457506b7f37d4e9af56c146d1e52325dc1a313e1af342b62957af25e822`.
Its 245 actual-module checks used synthetic transport/hooks/JSX; real Next build
passed on the Mac. No SQL or browser replay belongs to the separate finisher.
Use the finisher's result for its fresh build, commit, push and clean state.

USER-APPROVED NAMING: the general marketplace label is `Kuulutused`, not `Tooted`.
Live horses are not described as products. Use `Otsi kuulutusi`, `Esiletõstetud
kuulutused` and `Tagasi kuulutuste juurde` in general listing contexts. Keep
`Teenused` separate and preserve real manufacturer/product-showcase terminology
including `Tootenäidised`. Remove redundant `PRODUCT DISCOVERY` copy. The neutral
creation label is `Lisa kuulutus` (short mobile `Lisa`), without changing its
current destination or enabling unfinished capabilities. No blind global replace.

This finish records the decision; it does NOT implement the wording changes.
First finish the accepted 17-file list patch, then inspect the collected current
V2 shell/home/discovery/detail sources and apply one separate wording-only patch.
Preserve URLs (including /v2/products and current /sell action), API names,
identifiers, DB tables/functions, search logic and all existing feature gates.
Naming does not connect horses to public search or implement general buy/rent.


<!-- SELQIRO_KUULUTUSED_WORDING_UI_20260924 -->
## 2026-09-24 — General V2 content is called Kuulutused

User-approved terminology: general marketplace listings are `Kuulutused`, not
`Tooted`. This includes future wanted/rental listings and the controlled horse
content without describing live animals as products. `Teenused` stays separate;
real business `Tootenäidised` and actual producer/product descriptions remain.
Neutral create wording is `Lisa kuulutus`, mobile `Lisa`, at the same destinations.

The wording-only candidate follows completed owner-list commit `869be7b`.
Ten existing modules change 27 exact copy occurrences (including removal of the
redundant Product Discovery badge); no URL, API identifier, query, save, identity,
publication, image, Energy or user-entered value is changed. In particular the
mobile create link still opens `/sell`, not unfinished `/v2/sell` publication.
Use the installer report and later user browser result for actual validation.
The previous 245 client checks and 133 isolated SQL checks are historical evidence.


<!-- SELQIRO_KUULUTUSED_WORDING_ACCEPTED_20260925 -->
## 2026-09-25 — Kuulutused wording accepted

User confirmed the targeted browser checklist: "testides on korras". Screenshots
show Kuulutused, the search/featured/organic labels, both listing/profile back
labels, mobile Lisa, Lisa kuulutus, and preserved Teenused / Tootenäidised.
Navigation behavior and narrow layout are user-reported, not a new automated
browser or production deployment test.

Reviewed installer `kuulutused-wording-20260925-103306-93y390ug.zip` ended at
10:33:14 (+03): exact 16 staged files on `869be7b`, 39 Node checks and real local
Next build PASS. No commit/push then. The 39 checks use actual source modules
with synthetic hooks/JSX; prior 245 client / 133 isolated SQL checks were not rerun.
The completion runner preserves all application/test bytes, adds acceptance to
five docs, builds, and asks COMMIT PUSH for one exact checkpoint. Its result,
not this prewritten entry, establishes the new hash, push, clean tree and build.

General listing language stays Kuulutused; genuine product showcases and services
keep their meaning. Routes/API/DB names, /sell target, return logic, identity,
owner editor, publication, images and Energy are unchanged. Launch remains
publish/find/contact/agree, not mediated transactions or complex booking.
Remaining placeholder content and developer-facing UI explanations are separate
pre-launch work. This naming checkpoint does not implement their capabilities.


<!-- SELQIRO_PUBLIC_LISTING_SEARCH_SOURCE_CANDIDATE_20260926 -->
## 2026-09-26 — Public search source candidate, not a UI or production rollout

The 11:38 read-only collector passed at clean `2fd7145...`: 152 sources exported,
304 scanned, zero reported missing/import candidates. No remote or database query.
Review verified 170 ZIP entries/169 manifest hashes and all exported SHA/Git blobs.
The 25 September evening Ready/Production and live Kuulutused screenshots are
accepted as narrow user-run deployment evidence for `2fd7145`, not a new launch test.

Source audit found V2 only loads the first 30 unfiltered items. V1 builds but never
executes its filtered query before calling an unfiltered marketplace RPC. Neither
must be reused as a complete filtered search. Category is the global CATEGORY_TREE;
root/subcategory and details.detailCategory, separate from owner store_categories.
V1 car gearbox is free text; motorcycles use transmission. No normalized automatic
filter is inferred. Legacy listings lack a canonical currency column; no EUR or
cross-currency price-order assumption is introduced.

Candidate `20260926120000_add_public_listing_search.sql` adds one public stable,
minimal ordinary-listing search function. Public title/description words, literal
category path, condition and city/country text apply before count/newest pagination.
No raw details/location/coordinates/account IDs; no premium-ranked results. Existing
account blocks apply before count. No old function/table/policy/data is changed.

The local runner writes this entry only after 66 SQL assertions and rollback pass
in a new networkless PostgreSQL 17.6 core helper with synthetic auth/restrictive ACLs
and five baseline table declarations. It does not connect to the original local DB
or production. This is not full Supabase/Auth/HTTP/runtime inheritance/performance
proof. Consult the returned report for build/staging status, not this future text.
No commit, push or production application occurs in that runner. Existing owner
editing/wanted lists and all application UI remain unchanged.

Approved UX: compact sticky search text + Filtrid; initially closed mobile tall
panel/desktop side panel; automatic selections; X/Vaata tulemusi close without
reverting. No network request just for opening/closing. Debounce input and reject
stale results. Preserve unchanged-query position; changed query closes at results
start; detail return restores query/page/card position. Only supported filters and
real counts. Eemalda täpsustused retains query/category. No floating duplicate of
mobile Lisa navigation. Browser focus/Escape/scroll lock/keyboard QA is still needed.

Purpose remains distinct from category: Müün, Soovin osta, Annan rendile,
Soovin rentida; property uses üürile/üürida. Only supported category/country
combinations may be exposed. Manual taxonomy must not require AI. Initial launch
is classifieds/contact/agreement, not platform transactions or advanced booking.

Next: review isolated report, then separate source checkpoint and read-only
production preflight/approved additive rollout before typed search UI. Price,
proximity, normalized car fields, generic purpose writes and public horses remain
separate scoped contracts. Do not rerun old installers, tests or applied migrations.
See `docs/architecture/public-listing-search-v1.md` for exact boundaries.


<!-- SELQIRO_PUBLIC_SEARCH_SOURCE_ACCEPTED_MVP_20260926 -->
## 2026-09-26 — Public search source validation accepted; simple launch search approved

Accepted local evidence: `public-listing-search-local-20260926-161832-ol_3bwuc.zip`,
SHA-256 `2b52361f6376f45fcfa0d7563bef76cbcf426edb23daf7de078d98b25ef8cbb2`.
The user's run ended 26 September 16:19:20 (+03): real PostgreSQL 17.6 in a NEW
networkless helper passed all 66 assertions; catalog/ACL/empty-five-table rollback
and removal of only that verified helper passed. The local build passed. Eight
files remained staged, not committed, at `2fd7145f03cb333fec315b520b3b9cba97e54540`.
The archive review checked all 64 entries/63 manifest hashes, the exact runner,
eight candidate bytes and 248 original source hashes. This is historical evidence,
not a new SQL/build run. The synthetic auth/restrictive-ACL fixture is NOT the full
Supabase environment, production roles/HTTP, a performance benchmark or live data.
The original local database and production were not contacted by that test runner.

This source finisher preserves the migration, SQL suite and fixture byte-for-byte;
it only adds acceptance/decision text to the five existing documentation paths.
It checks the eight-file Git scope, runs a fresh build, and requires COMMIT PUSH
before committing/pushing. Read the finish result for actual commit/push/build and
remote status; this document cannot contain its own future commit ID. There is no
SQL, Docker, Supabase, installation, application-source or operation-journal command.
Configured Git hooks/CI can run. Production migration/deployment are not certified.

User-approved launch direction: one useful keyword search with a few general
filters; retain separate named category-specific free-text inputs for now. Do not
convert every category to select menus or build every attribute filter before
launch. Input shape and search UI are different decisions. Future enum/numeric
fields can be added selectively, preserving old values and original text.

CURRENT v1 searches title/description ONLY, with separate taxonomy, condition and
public city/country filters. It does not search brand/model/gearbox or other detail
values. The existing negative gearbox test is intentionally retained. The approved
FOLLOW-UP is category-aware inclusion of explicitly reviewed PUBLIC scalar detail
values in keyword search. Never index whole details, raw location, coordinates,
internal notes or AI payloads; even match/count differences must not expose them.
Do not advertise detail-value search until its implementation and tests pass.
Keywords are not numeric ranges and do not promise typo/synonym/prefix recognition.

Keep compact accessible search + an open/close Filtrid panel, including while
scrolling on mobile. Changes apply automatically with bounded input debounce;
X/Vaata tulemusi only close. Open/close alone does not query or discard criteria.
Preserve unchanged-search scroll; changed search returns to results start, and
detail Back restores query/page/card context. Eemalda täpsustused retains keyword
and category. Show real server-filtered counts/results, never only a filtered first
page. Actual keyboard/focus/mobile-scroll and stale-response QA remain UI work.
Purpose stays separate from category: sale, purchase request, rental offer/request,
with property-specific wording only when supported. Launch connects people for
contact/agreement, without portal-mediated transactions or complex bookings.
Horse rules, draft editing, budget/location semantics, images and Energy stay intact.

NEXT after successful finish review: audit the already collected category-field,
persistence and public-display code and prepare one bounded public-detail keyword
extension with privacy/regression tests and a justified indexing/query-cost plan.
Do not repeat the 66-test installer or apply the current migration automatically.
Separate production preflight/approval and verified contracts still precede UI use.

<!-- SELQIRO_PUBLIC_DETAIL_KEYWORD_EXTENSION_20260926 -->
## 2026-09-26 — bounded public-detail keyword search candidate

Base source checkpoint: `4eb7333e508ef8e6bec472698df4d156298e5b95`,
`Add public listing search read foundation`. The source-finish evidence from 17:51
passed build, exact eight-path commit/push and final clean/remote equality checks.
All 281 archive manifest hashes and all 252 exported source hashes were reviewed.
That source finish did not run SQL or apply the search foundation to production.

### This candidate, not a deployed capability

The separately dated migration
`20260926180000_add_public_listing_detail_keywords.sql` follows the unchanged
`20260926120000_add_public_listing_search.sql`. It adds a pure frozen immutable
`public_listing_search_document_v1` helper and an active-listing GIN expression
index, then updates only the keyword source and query-local planning configuration
of `search_public_listings_v1`. Its card shape, ordinary-listing scope, public
eligibility, account-block semantics, category/condition/public city-country
filters, counts and newest-first pagination remain the existing contract.

The existing category fields remain free text. Category selection remains separate
from listing purpose. There are no new dropdowns, UI controls, save paths, horse
publication, images, Energy changes, bookings or marketplace transactions.

### Reviewed searchable content

The frozen registry in
`supabase/tests/fixtures/public_listing_detail_search_v1_allowlist.json` records
163 exact category paths and 312 distinct allowed keys from the reviewed
`lib/categories.ts` and `lib/categoryFields.ts`. It follows the existing create
form's `getCategoryFields(detailCategory || subcategory)` selection, but validates
the full parent path. Unknown, incomplete or inconsistent paths contribute no
detail text; public title/description still work. No category names or field names
are injected as keyword values. This includes ordinary equipment/supplies paths,
not live horses or other live-animal offers.

Only top-level strings and numbers at allowed keys contribute. Arrays, nested
objects, boolean values and nulls are not reinterpreted. No recursive details JSON,
old search_text/search_vector, raw AI, private coordinates/location or unknown
keys are used. The helper reads no tables and only transforms supplied arguments;
its explicit anon/authenticated/service execution grants expose no stored data.
Existing table grants and RLS are unchanged by the migration.

Configured exclusions are intentional, not a statement that all these fields were
previously private: VIN, serial/IMEI/registration/marking identifiers, document
references, online-account text, the district field and legacy listing_type remain
outside the new detail-keyword scope. CamelCase legacy aliases and duplicated
standalone vehicle columns are not guessed. Words explicitly published in the
title/description remain searchable regardless of these detail-key exclusions.

Search stays `simple` + plain-word AND, not stemming, translation, typo correction,
prefix matching, numeric ranges, unit conversion or a synonym service. For example,
`Audi A4 automaat` can match values across title, description and allowed detail
keys when those words actually exist; `automatic` is not silently translated.

### Bounded indexing and scale limits

The index document includes at most the first 4,096 characters of the title,
32,768 of the description and 1,024 of each allowed detail value. The largest
reviewed field set contains 19 keys. Original saved strings are never truncated or
rewritten. Existing unusually long content outside these windows is not matched;
review that compatibility boundary before production rollout. These limits keep
index work bounded without adding a new rejection rule to ordinary writers.

GIN uses the identical helper expression and an immutable `status='active'`
predicate. Expiry, active identity/profile and block visibility stay in the query.
`force_custom_plan` is scoped to the search function so optional inputs are planned
using the current call's values, and is restored on return. This is not a global
PostgreSQL tuning change or a promise that every query selects the index.

Changing the frozen helper/registry later requires a versioned replacement index or
an explicitly controlled rebuild; replacing an immutable helper in place without
rebuilding its dependent index is forbidden. The current migration uses ordinary
transactional CREATE INDEX; it can block writes in a future rollout. A separate
production preflight must assess actual table size/locks, data compatibility,
permissions and both pending migrations. No production command exists here.

The new suite tests 261 assertions, including all 163 registry paths, hidden-field
negative cases, malformed shapes, cross-field AND, representative categories,
blocks/counts/pagination, expression-index maintenance by a fixture writer, and
planner usability with a test-local disabled sequential scan. That plan check is
not a latency benchmark or proof of the actual production RPC plan. Exact counts,
large offsets and broad result sets remain cost risks. Representative-volume query
plans/timings, concurrency and HTTP/role integration remain release checks before
claiming launch readiness or millions of concurrent searches.

### Execution boundary and next action

The new runner only uses a fresh networkless helper with the already-reviewed
PostgreSQL 17.6 image. It does not connect to the original local DB or production,
copy account/listing data, read real keys, install/pull packages, access operation
journals, change the UI, commit or push. It initializes the existing five-table synthetic
fixture in the new helper. It then loads both source migrations and only the new
extension suite inside one outer rollback transaction, and compares the helper
catalog/privileges/empty rows after rollback. The earlier 66-assertion test is preserved, not replayed.
Only verified helper cleanup permits the eight source/test/document writes,
fresh build and exact staging. Inspect the returned result for actual PASS/FAIL;
preparation checks are not the user's Docker/SQL/build run.

Next after a reviewed local PASS: separately finish this exact source checkpoint;
then perform an approved production preflight/rollout before connecting the typed
client and compact open/close mobile filters. Do not repeat completed finish/apply
scripts or expose unsupported UI promises. The existing owner editor and wanted
list/detail remain working, not reverted to read-only.


<!-- SELQIRO_PUBLIC_DETAIL_KEYWORDS_SOURCE_ACCEPTED_20260926 -->
## 2026-09-26 — public detail keywords: real isolated test accepted

Base: `4eb7333e508ef8e6bec472698df4d156298e5b95`
(`Add public listing search read foundation`). The reviewed local run ended at
2026-09-26 18:56:33 +03:00. Evidence:
`public-listing-detail-keywords-local-20260926-185525-oeibgkr3.zip`, SHA-256
`800495c6f3843da974b5269357c60e93a61fae25691191674ecc39ee5914a7ad`.

All 261 expected SQL assertions passed on real PostgreSQL 17.6 in a NEW networkless
helper using the reviewed five-table synthetic fixture and restrictive grants.
The whole test batch matches both exact migrations and ONLY the new detail suite;
the earlier 66 checks were preserved, not rerun. Helper catalog/privileges and all
five empty tables matched before/after rollback; the same verified helper was
removed. The original local application DB and production were not contacted.
The actual Selqiro build passed. HEAD stayed `4eb7333`; eight exact files were
staged, with no unstaged changes, no commit/push and no fresh remote query.

Review verified 66 archive entries / 65 manifest hashes and CRC, the exact supplied
runner, eight payloads, five byte-preserving documentation additions, 252 source
baseline hashes and 255 final source hashes. A real temporary Git index reproduced
the exact staged patch and all available source bytes. This was artifact review,
not another SQL/build/browser/production run.

The new source keeps named category fields as free text and indexes only approved
top-level string/number values at 163 exact category paths (312 distinct keys,
maximum 19 keys per path). Arrays, booleans, nested JSON, unknown fields, private
location/coordinates, raw AI and configured identifier/document exclusions are
not searched through details. No category names or key names are injected.
`Audi A4 automaat` cross-field AND, numeric text, all allowed paths, negative
privacy/shape cases, existing public visibility/blocks/counts/pagination, fixture
writer index maintenance and planner usability passed in the isolated suite.
No translation, synonyms, prefix/typo matching, unit conversion or numeric ranges
are claimed. Index text windows remain 4096 title / 32768 description / 1024 per
allowed detail value; source texts are not rewritten.

The completion runner amends only five documents, verifies the exact eight-path
scope and all 22 migration files, requires a fresh passing build, and gates
commit/push with `COMMIT PUSH`. The SQL migration, SQL test and allowlist JSON are
preserved byte-for-byte. Actual commit/hash/push status comes from its returned
result, not this document's preparation. Normal Git hooks/CI can run; deployment
is not certified by a source push.

Next after reviewed source completion: a separate READ-ONLY production preflight
for `20260926120000` and `20260926180000`. Verify actual history/schema, effective
roles/grants, default grants, public-source compatibility, bounded-text coverage,
existing index dependencies, table size and lock-safe index rollout. Use minimized
metadata/aggregate observations; do not export listing/user text or execute test
writes. Do not APPLY automatically or repair history. Ordinary transactional
CREATE INDEX can block writes; actual table/lock findings determine the later
explicitly approved rollout. Do not change the frozen immutable helper without a
new function/index version or an explicitly controlled rebuild. Exact counts,
large offsets and broad matches remain cost limits; no load, HTTP or production
role-inheritance test is claimed by 261 correctness assertions.

The typed search client and compact open/close filters are NOT connected yet.
Ordinary listing search is this contract's scope; it does not publish or add horses
to public results. The existing owner horse editor, wanted list/detail, publication
boundaries, images, Energy and routes stay unchanged. Preserve all completed
operation journals. Do not rerun completed installers, SQL suites, APPLY or finish
scripts. If a runner stops, review its ZIP before retrying; do not reset/restore.


<!-- SELQIRO_PUBLIC_SEARCH_ROLLOUT_LIMITS_LOCAL_20260926 -->
## Public search: writer review and transaction-local rollout limits — 26 September 2026

Latest source base: `f3da6fa145007c4514fd652274c55cb44c964be2`.
The user's 21:17–21:18 production metadata-only role check was reviewed:
`public-search-writer-roles-20260926-211754-x2r7_q6b.zip`,
SHA-256 `211adb7612c08c1697b2e9c6463ad530cc4bf6cb9b18f0c012d6810604213d96`.
All 19 entries / 18 manifest hashes, the exact executed runner, nested preflight
and 255 source hashes matched. Remote main equalled f3da6fa and worktree was clean
in that run. This documentation does not claim a newer live observation.

At that observation both search migrations/functions/index were still absent:
22 source migration versions versus 20 production versions. The sole uncovered
planned-helper writer was built-in `pg_write_all_data`: NOLOGIN, no direct members,
no non-superuser MEMBER/SET access, no owned functions and not the table owner.
Accept this as a documented non-application role exception, not a reproduced
application write failure. Do not broaden grants to PUBLIC or change role membership.
Re-evaluate if memberships/owners/grants change; catalog privileges do not prove RLS
row access. The other observed writer roles were covered by the planned grants.
Only role-specific statement defaults were returned: anon 3s, authenticated 8s.
Those are NOT proof of a future db-push session's settings.

The unapplied `20260926180000_add_public_listing_detail_keywords.sql` is amended
ONLY immediately after BEGIN with transaction-local lock 2s, statement 15s,
idle-in-transaction 10s and transaction 30s limits, plus a same-transaction assertion
and a notice. Its function bodies, frozen category registry, grants, index expression,
visibility, pagination and comments after that preamble remain byte-for-byte unchanged.
`20260926120000_add_public_listing_search.sql` and all 20 previously applied
migrations are unchanged. No new migration version is introduced. Old second-migration
SHA-256 was `e4e780546a665e7cefd30cd8434d235effc9aeae4fd6cfd8cd22903d92906aa0`;
new SHA-256 is `b080a47eb2573a0f292316c10c00cd8dc10c0a5adff0e4c6b2bbc04b855cba8d`.
The existing 66-assertion and 261-assertion SQL files and fixtures remain unchanged.
A new in-transaction assertion fixture records the exact four settings.

The local runner writes these seven repository paths only AFTER its new isolated
helper test/rollback/cleanup succeeds; then it builds and stages. A green final result
must include fresh 66+261 semantic regression assertions, 6 in-transaction assertions,
real two-connection CREATE INDEX lock-timeout rollback, statement-timeout rollback,
idle/transaction timeout lock release, and same-session reset after COMMIT/ROLLBACK.
The idle and overall-transaction tests keep synthetic marker-table changes and a
SHARE lock in an isolated transaction; they are fault-injection tests, NOT an observed
production incident or index build benchmark. The exact candidate is separately
committed inside the disposable helper to verify its final settings reset. The helper
is removed afterward. No original local DB connection, production command, credential
copy, role changes, package installation, UI change, commit or push is in this runner.
Use its result for actual local test/build/staging outcome; preparation alone is not PASS.

Configured cancellation thresholds are not a hard wall-clock outage guarantee:
normal CREATE INDEX can block writers until its transaction ends, and cancellation/
cleanup depends on PostgreSQL/operating-system progress. Only this migration transaction
receives these limits, not application sessions or global defaults. No retry loop,
concurrent-index substitution, session termination in production or history repair.
A failure must remain a stop with evidence, not an automatic second attempt.

Current production/UI status is unchanged. Search is not yet connected; the existing
owner editor and wanted summaries continue unchanged. Two unmatched category paths
in the earlier aggregate keep the title/description-only fallback; do not delete or
silently recategorize those listings. No public horse publication is added.

Next: review the local limits result, then finish this source-only checkpoint.
Only after the revised source is committed may a separate scoped rollout verify fresh
history/schema, accept only the two pending versions in order, apply through the normal
pinned CLI and verify definitions/grants/index/history afterward. Previous preflight is
historical evidence, not approval for modified bytes. Do NOT rerun completed old
collectors, role checks, installers or finishers. Keep old journals untouched.
Technical references: PostgreSQL 17 SET, client timeout settings, CREATE INDEX,
and error codes. Management-query limits do not propagate to db-push connections.


<!-- SELQIRO_PUBLIC_SEARCH_ROLLOUT_LIMITS_SOURCE_ACCEPTED_20260926 -->
## 2026-09-26 — Accepted local search-migration timeout validation

Evidence: `public-search-rollout-limits-local-20260926-220522-6swmvrc3.zip`,
SHA-256 `bfd050371a81f3e73fd10f7923a6d1d62c3fd7f8dcb635762b8e480fc6a5000f`.
The user's 22:05–22:06 (+03:00) run passed 66 foundation assertions,
261 detail-keyword assertions and 6 same-transaction setting assertions.
Real PG17.6 helper sessions also returned `55P03` for the exact candidate
index lock wait, `57014` for the synthetic slow statement, `25P03` for idle
transaction timeout and `25P04` for transaction timeout with continuing activity.
The index blocker was preserved; ended test transactions released their locks.
Commit/rollback restored the four SET LOCAL values within the same connection.
Catalog/ACL snapshots and all five empty fixture tables matched after rollback.
Only this run's verified offline helper was removed. The real Selqiro build passed.

The reviewed archive has 390 files / 389 manifest hashes. All 256 exported
source hashes, all seven planned file bytes, and the staged patch reconstructed
from the 255-source base were verified. The 249 unrelated exported files stayed
byte-identical. This is selected-source evidence, not a complete repository.

Only the BEGIN-adjacent 21-line preamble of the still-unapplied
`20260926180000_add_public_listing_detail_keywords.sql` changed: lock 2s,
statement 15s, idle-in-transaction 10s, transaction 30s, plus effective-value checks.
Search function bodies, helper grants, allowlist, GIN definition and the complete
`20260926120000` migration are preserved. No new migration version was added.
These are server cancellation thresholds, not an exact outage-duration guarantee.
The helper uses five synthetic tables/restrictive ACLs, not full Supabase,
production roles/HTTP, workload or actual production index-build performance.
The original local application DB was not contacted or persistently migrated.

Source-only finishing preserves both SQL files and all tests. It adds acceptance
notes to five documents, requires a fresh passing build, and asks `COMMIT PUSH`
before committing/pushing the exact seven-file change. Consult the finish result
for the actual new commit, remote equality and clean-worktree evidence; none is
asserted by the text of this document before the runner completes.

Production last-read evidence remains the 20:43 preflight and 21:18 writer-role
observation: 22 source versions / 20 remote, both search migrations pending.
The unused built-in `pg_write_all_data` exception needs no broadened grants under
that observed role inventory. Two unknown category paths retain title/description
search only. No deletion, account change or raw-details fallback is required.
The old preflight is NOT approval of the revised migration hash. After review of
the finish ZIP, perform an updated read-only production preflight tied to the new
commit and exact `b080a47eb2573a0f292316c10c00cd8dc10c0a5adff0e4c6b2bbc04b855cba8d`
migration SHA. Any later apply is separately approved, normal migration history,
with live before/after checks and no automatic retry/history repair on ambiguity.
No production APPLY or search UI connection occurs in this source checkpoint.
Keep the existing horse owner editor/list, publication, images and Energy intact.
Do not rerun the completed local runner or old preflights/installers/finishers.


<!-- SELQIRO_LISTING_ACTIVITY_RENEWAL_SOURCE_CANDIDATE_20260928 -->
## 2026-09-28 — Ordinary listing explicit renewal: local source candidate

28 Sep user evidence accepts deployed ea4063b anonymous search and its filters.
A separate expired-listing management gap was reported: raw active status remains
in My Area while the correct public expiry predicate excludes the listing. Status
changes and content-only edits in V2 do not request renewal. The 17:48 source-only
collector (`listing-expiry-context-20260928-174811-8jlao80y.zip`, SHA-256
`d3d84ab2f14535546bec93121951406b7b574748481bc6d8585161ad3fa5264c`) preserved clean
ea4063b/main/local origin-main, with no network/SQL/build. All 168 archive files,
167 manifest hashes and 155 exported-source triples were reviewed. Saved selected
DDL is from 27 Sep, not a fresh production observation.

New isolated candidate: `20260928160000_add_owner_listing_activity_renewal.sql`.
`renew_my_listing_activity_v1(text,timestamptz)` confirms one existing active-status
listing owned by the authenticated active identity, with a required previous
active_until compare-and-set. New expiry comes from the server UTC clock +90 days.
Same ID/content/created_at, no ranking bump, charge, image/category or Energy write.
No status flip: paused/sold/other states fail. NULL identity is not adopted.
Legacy NULL expiry and a longer existing finite period are no-ops. Existing broad
legacy direct grants/writers and public reads stay unchanged; this is not their
security retirement. Ordinary listings do not currently have showcase-style
updated_at/last_confirmed_at/published_at fields. Do not invent those fields.

Runner tests only a NEW pinned networkless PG17.6 helper with seven selected
schema tables, exact existing identity/search-vector helper bodies, synthetic auth
and restrictive fixture ACL. 69 planned behavior/permission/preservation checks,
outer rollback, catalog/data comparison and verified helper-only cleanup must
succeed before writing eight files, building and staging. Read the actual run's
result before claiming SQL/build PASS. No original local DB/production connection,
commit/push, prior-test replay or user-interface change belongs to this step.
Sequential stale-call tests are not multi-connection race or HTTP/load tests.

After reviewed local results: scoped source checkpoint, separate fresh production
preflight/approved additive rollout, then typed My Area `Aegunud` / `Uuenda kuulutust`.
Do not activate the new UI before the server contract exists in production.
Keep existing public-search visibility, owner editor and horse contracts intact.
No bulk renewal and no implicit expired republication from ordinary edits.
Substantive edit-based extension while still active remains separate work.
Details: `docs/architecture/owner-listing-activity-renewal-v1.md`.

### Local test comparator correction, 28 September v2

The 18:32 v1 run stopped at the all-column preservation assertion after 48
passes: JSON snapshots were rendered in different session time zones. Helper
rollback and cleanup passed; ea4063b and all 291 sources stayed clean/unchanged.
No source write, build or staging occurred; the old SQL suite is not PASS.
V2 fixes both-side snapshots to UTC without omitting any column and adds five
regressions (including detection of real creation-time/title changes). All 74
checks, rollback and cleanup must pass before the same eight-file candidate
write/build/staging. Migration and fixture bytes are unchanged. Await the v2
result; do not rerun v1, access production or expose renewal UI yet.


<!-- SELQIRO_LISTING_RENEWAL_SOURCE_ACCEPTED_20260928 -->
## 2026-09-28 — Explicit ordinary-listing renewal: reviewed local PASS and source checkpoint

The corrected user run ended at 19:16:05 +03:00. Evidence:
`listing-renewal-local-20260928-191538-045yg193.zip`, SHA-256
`bf79b02f6285553dd472e4109d7e710132f64de3be920235699291acf415a700`.
Review checked all 376 archive files / 375 manifest hashes and CRC, all 295
source size/blob/SHA triples, the exact runner and eight candidate payloads.
A real temporary Git index reconstructed the staged patch against the exported
base and matched all 295 selected final sources. No new remote observation was
made during that local run or this off-device evidence review.

Real isolated PostgreSQL 17.6 evidence: all 74 uniquely labelled checks passed
in the expected order with exit 0 and the exact final PASS marker. Before/after
catalog, ACL, constraints, triggers and seven-empty-table snapshots match.
The same networkless helper was removed and its absence checked before source
writes/build/staging. The user's Selqiro build passed. The original local
application database and production were not contacted; no persistent renewal
schema was installed there. This supersedes the earlier pending v2 test state,
not the historical fact that v1 stopped after 48 checks.

The UTC comparison correction is proven by the full 74-check run: raw timestamp
text differs across the tested zones; canonical snapshots match; changing a
creation timestamp or title is still detected. No preservation column was
excluded except the intentionally modified active_until. Renewal migration and
fixture remain byte-identical to the v1 candidate. Do not rerun either installer.

Source-only finish: commit `Add explicit owner listing activity renewal contract`
from base `ea4063b6b1f0ef3e390d9193cab48a5701f205a7`. Only the eight reviewed paths
belong in that commit. This finisher adds five documentation entries, preserves
the migration/test/fixture and application bytes, requires a fresh build and
explicit COMMIT PUSH, then verifies the scoped child commit, remote equality and
clean worktree. Actual completion/new SHA belong to its result, not this planned
entry. No SQL/test replay, Docker, Supabase, apply or UI connection occurs here.
Normal configured Git hooks/CI may run; deployment is not verified by this step.

Renewal remains free, single-listing and explicit: matching prior deadline,
server-resolved active identity, exact stored active status, server UTC 90 days,
no content/status/creation-order/image/category/Energy changes or duplicate.
Legacy NULL and a longer deadline remain no-ops; stale repeat requests conflict.
This is deadline compare-and-set, not general content revision or a durable
operation-ID ledger. Existing direct writers and broad SELECT policies are not
retired or fixed here. Synthetic auth and restrictive fixture ACL are not full
Supabase/HTTP permissions, parallel-connection race or performance evidence.

Next, only after the source-finish result is reviewed: fresh read-only production
preflight for the new commit and `20260928160000`. Check dependencies, actual
function/role privileges, listing triggers, existing schema and migration history;
no APPLY in that preflight. Separately approved additive rollout and verification
must precede the typed owner renewal UI. Preserve working public search and its
expiry exclusion. The present Minu ala raw-active/expired presentation discrepancy
remains until the later Aegunud / Uuenda kuulutust client patch.


## 2026-10-14 — lõppavaldamise ES2017 build-parandus (sama pooleli lähteetapp)

Algne 12:00 paigaldaja kirjutas34 rada, kuid build väljus1-ga; staging/commit/push ei alanud.
12:38 salvestatud logi diagnostika kinnitas TS2737: finalContract.ts:7:133 kasutas
9223372036854775807n literaali, projekti tsconfig.target on ES2017. Vana moodulitestide
kompileerimine kasutas ES2022; see ei kontrollinud tegelikku build-sihti. See oli
ettevalmistuse puudus, mitte kasutaja seadistusviga.

Samas ID-kontrollis asendatakse ainult literaal avaldisega BigInt("9223372036854775807").
Piir jääb täpseks; ei Number-teisendust, uut hinnareeglit, ES2020-sihttaseme tõstmist ega
tüübikontrolli väljalülitamist. Tsconfig/paketid ja23 migratsiooni säilivad.21 ülejäänud
testitud kandidaatfaili, sh kogu SQL ja vana81-testifail, jäävad muutmata. Algne143SQL
tõend säilib; vana81PASS on algse baitversiooni tõend, mitte muudetud faili uus täisvastuvõtt.

Uus tests/listing-publication-final-es2017.test.cjs kontrollib sama tegeliku ES2017/lib/strict
valikuga kompileerimist, vana literaali TS2737 negatiivkontrolli ning41 uut ID/receipt/price
regressiooni, sh1000 deterministlikku piirivõrdlust ühes testis. Assistendi Node22.16.0/
TS5.8.3 peal läbis41/41 ja kogu viie uue mooduli ühenduse ES2017 typecheck. Maci uus käik
teeb need uued kontrollid Node24.16.0/TS5.9.3 peal; vanu143/81/sarju ei korrata.

Eraldi piiratud parandaja kontrollib värskelt tegelikku baasi/koguindexit/tööpuud/558
allikat/23migratsiooni/kaug-main'i. Muutub üks olemasolev TS-rida, lisandub uus test ja
see eraldi parandustõendi dokument; seotud jooksvad dokumendid täpsustuvad. Kokku on
sama lähteetapi kavand36 rada,560valitud allikat. Ainult uute kontrollide järel kirjutused,
seejärel üks uus build ja edul täpne staging. Ei commit/push-i, SQL-i, Storage'i ega installi.
Selle ette kirjutatud teksti järgi ei tohi tulevast build'i/PASS-i eeldada: tegelik tulemus
loe private-final-source-bigint-repair ZIP-ist. STOP-il säilita kõik; vana paigaldajat ei korrata.

Upload/avaldamine jääb suletuks. Hiliste kirjutuste lõplikkus, blocked_write_settlement
objektide täielik koristus, konto/identiteedi/sõnumite ning terve kasutajatee ühendus
jäävad kohustuslikuks. Olemasolevate kontode/kuulutuste/piltide/päevikute kustutusluba puudub.


## 2026-11-07 — inglise põhikeel, eesti teine keel

Kasutaja kinnitas: Selqiro põhikeel ja puuduva tõlke varukeel on inglise (`en`),
teine keel eesti (`et`); teised suuremad keeled lisanduvad vajaduse järgi.
Sisselogitud kasutaja ühe eelistuse allikas on olemasolev `profiles.language`.
Riik ega aktiivne äriidentiteet ei muuda kasutajaliidese keelt.

Olemasolevat `lib/i18n` abi laiendatakse väikeste moodulisõnastikega. Uut
paralleelset tõlkemootorit või keeleandmemudelit ei looda. Keelevahetus ei
alusta pooleliolevat üleslaadimist uuesti ega tõlgi kasutaja sisu automaatselt.
Audit leidis V2-s eestikeelseid püsisõnesid; täielik English/Eesti katvus ei
ole veel valmis. Vt `docs/architecture/interface-language-v1.md`.


<!-- SELQIRO_HORSE_PARITY_20261108 -->
## 2026-11-08 — hobuse avaldamine nähtav, galerii ja elutsükli ühtlustamine

Kasutaja ekraanipildid kinnitavad kahe fotoga hobuse avalikku detaili, ühise
otsingu kaarti ja Minu ala rida. Leitud puudused: galerii nooled/suur vaade,
omaniku pisipilt ja elutsüklivalikud. Uus kandidaat ühendab ühise pildivaaturi,
pisipildi autentitud lugemise ning Aktiivne/Peatatud/Müüdud ja 90-päevase
uuendamise. Pilt ja pealkiri avavad sama sihi, üleliigne parempoolne link kaob.
Sisu salvestamine säilitab staatuse ja tähtaja; vana vorm ei tohi hilisemat
peatamist tühistada. Vana NULL-tähtaeg tuleneb algsest avaldamisest, mitte
uuenduse paigaldusajast. Bulk-aktiveerimist ega uut püsivat kontopiiri ei lisata.

Alus on täpne capacity-r2 1193-failine lähtekood. Maci edukas privaatne raport
ja kõik Giti objektid kontrollitakse uues uuendajas; uut commit’i ei oletata.
Värske kohalik tõend ja päris paigalduse piir on CURRENT_STATE.json-is ning
lõplikus kontrollraportis. Üks järgmine käsk asub continuity/HOSTED_PORTAL.md-s.
Teenused järgivad pärast vastuvõttu sama lihtsat Avalda / Muuda–Salvesta voogu,
töökuulutused tulevad hiljem. Varasemad dateeritud seisud on ajalugu.


<!-- SELQIRO_PROVIDER_CONTROLS_PROFILE_PLACEMENT_20261113 -->
## 13.11.2026 — pakkuja peitmine ja blokeerimine avalikul profiilil

Kasutaja püsiv paigutusotsus: **Peida pakkuja 24 tunniks** ja eraldi
**Blokeeri kasutaja** kuuluvad avaliku profiili ühisesse menüüsse. Tava-,
hobuse- ja teenusekaartidel neid juhtnuppe ei näidata. Olemasolev vestluse
blokeerimine ning Minu ala Undo/haldus säilivad. Vaatamiste koguse lävendit,
uut jälgimist või uut andmeallikat ei lisata.

Peitmine jääb vaataja konto ühe pakkuja identiteedi 24 möödunud tunni
avastuseelistuseks; püsiv kontodevaheline blokk on eraldi. Serveri õigused,
otsingufiltrid, revision’i võrdlus ja senine profile-siht säilivad. Selle
paigutuse pärast andmebaasi ega juba lõpetatud SQL-paigaldajat ei muudeta.

Alus on nüüd `40ceac78deb255d8006244ae232652956b92bea0`: Maci database/build/push
ning sama commit’i Vercel Ready / Production on kinnitatud. Kasutaja pole
hide/block toiminguid veel katsetanud; menüü nägemine ei võrdu nende eduga.
Uus profiilipaigutus on eraldi ettevalmistatud source-only parandus ja ootab
oma rakenduse tõendit. Üks praegune seis/käsk on CURRENT_STATE ja HOSTED_PORTAL.
Kõik varasemad kaardimenüü asukohad ja ootel-kirjed jäävad dateeritud ajalooks.


<!-- SELQIRO_BLOCK_REMOVAL_CAS_20261113 -->
## 13.11.2026 — blokeeringu eemaldamine nõuab täpset kinnitatud versiooni

Profiilipaigutus on Maci raportiga commit'is `371f4f4` kinnitatud. Kasutaja
võttis vastu 24 tunni peitmise/tagasivõtmise ja juba avatud telefonivestluses
kahepoolse sõnumikeelu ning kirjutamise taastumise pärast eemaldamist.
Varasema ebaselge käigu põhjus ei ole selle korduskatsega tõendatud.

Järgmise autoriseeritud paranduse püsireegel: iga eemaldamisvaade kinnitab
konkreetse oma blokeeringu `id` ja täpse `created_at` väärtuse. Hilinenud vana
käsk ei tohi eemaldada vahepeal uut blokeeringut. Kasutame olemasolevat
`blocked_account` GET/SET CAS-lepingut; kliendile ei lisata konto-ID-ga
varuteed. Vestlus seob tegeliku salvestatud vestluspartneri konto, mitte
äriprofiili omaniku oletuse. Üks toiming, üks kirjutuskatse; teadmata tulemuse
järel ainult seisulugemine ja vajaduse korral uus kasutaja kinnitus.

Kõik vanad eemaldamisteed viiakse samasse moodulisse. Vana boolean-false
serveritee ning otse-DELETE sulguvad, brauser ei saa bloki `id`/`created_at`
väärtust ette anda, uuendada ega identifikaatorite sequence'it tagasi seada.
Paaripõhine INSERT ja idempotentne blokeerimine säilitavad olemasoleva rea.
Paigaldus sulgeb vana eemaldamiskeha ja õigused; olemasoleva CAS-setteri
ainus kustutus delegeerib piiratud NOLOGIN rolli helperile. Invoker-tabelikaitse
keeldub ka varem käivitatud vana JWT-kontekstiga eemaldamiskeha kutsest.
Paigaldus ei muuda kasutajate plokke ega sisu. Usaldatud hoolduste olemasolevaid
service-role UPDATE/TRUNCATE/sequence õigusi see brauserikontode sulgemine ei
laienda ega käsitle üldise keeluna.

Tarne on klient-esimesena: täpne lähtekontroll → uus klient/build/commit/push
→ selle avaliku kliendimärgi vaatlus → värske kontroll → üks uus kaitstud
SQL-tehing ja eraldi tulemuse lugemine. Uus kontroll on autoriteetne pärast
muutunud õigusi; vanu räsitud paigaldajaid ja nende verify-käske ei korrata.
Selle kirje olemasolu ei tõenda Macis/pilves rakendamist. Praegune tõend ja
üks järgmine käsk on `CURRENT_STATE.json` ning `HOSTED_PORTAL.md`.


<!-- SELQIRO_JOBS_PUBLIC_DECISION_20261116 -->
## 16.11.2026 — avalik tööotsing, jagatav pakkumine ja ühised toonid

Kasutaja kinnitas tööpakkumiste avaliku otsingu esimesest versioonist.
Töö ilmub ka ettevõtte profiilis ning avaneb otseviitest. See asendab 15.11
profiili/otseviitega piiratud alguse ettepaneku; varasem plaanipakk säilib.
Avaldamise alus on ettevõtte identiteedi õigus, mitte tasuline Business-tase.
Tavaline avaldamine, otsing, jagamine ja pikendamine ei vaja Energy ostu.

Sama jagamistegevus kuulub tavakuulutuse, hobusepakkumise, teenuse ja töö
avalikku detaili. Puhta kanoonilise lingi jagamise või kopeerimise algatab
kasutaja; automaatseid sotsiaalmeediapostitusi ei tehta.

Kuulutuste aktsent on merevaigukollane, teenustel türkiisroheline ja tööl
sinine. Üks ühine värviallikas seob pakkumisliigi lisamis-/avaldamisnupu
ning vestluse pakkumiskaardi. Tekstisilt säilib. Enda ja teise poole
sõnumimullide paigutus/eristus jääb sõltumatuks pakkumisliigi värvist.

Töö kehtib ühe UTC kalendrikuu. Teadlik pikendus ei kuhja kuid, lühenda
kehtivat tähtaega, avalda peatatud/lõpetatud tööd ega muuda otsingujärjestuse
aluseks olevat avaldamisaega. Täpne leping on
`docs/architecture/jobs-public-v1.md`; tegelik rakendamise ja vastuvõtu
seis jääb `docs/continuity/CURRENT_STATE.json`-i.


## 2026-11-22 — Konto loomise ja sulgemise lihtne ühine mudel

Kasutaja täpsustab varasemat avamisotsust: uus konto valib eraisiku VÕI ettevõtte
profiili; mitme identiteedi haldamine ja ettevõtte liikmete/rollide/omaniku üleandmise
iseteenindus ei ole avamisulatus. Kolm olemasolevat kontot kuuluvad kasutajale;
ainult ühel on kaks identiteeti. Need andmed ja sisemised õigusseosed säilivad.
Taastatud 21.11 e-posti/registreerimise ettevalmistus loob ühe algprofiili;
48 uut faili ja auth-lehe asendus on 034211d aluses endiselt rakendamata.
Sisselogimise lahenduse paigaldamine ja SMTP/Confirm email jäävad domeenietappi
enne väliseid kasutajaid. Konto elutsükli arendus järgib sama konto/profiili piiri;
algprofiili loomine ei tohi hiljem avada sulgemisel kontot või tekitada duplikaati.
Praegune ühine leping: docs/architecture/account-model-lifecycle-20261122.md.
Varem kavandatud ettevõtteõiguste/mitme identiteedi eelvaade ei määra järgmist tööd.


## 2026-11-22 — Pärast konto elutsüklit esiletõstmine ja reklaamid

Kasutaja palus lihtsa kontomudeli kontoelutsükli tööga jätkata ning soovis
pärast seda kuulutuste esiletõstmist ja reklaamide lisamist. Järjekord:
konto sulgemise/taastamise/kustutamise tervik → olemasolevate pakkumiste
esiletõstmise väike tervik → välisreklaamide esimene teekond varasema
advertising-access-plan.md järgi. Konto metaandmekontroll on ettevalmistus,
mitte konto sulgemise funktsiooni valmimine. Reklaamija avalik müüjaprofiil
on valikuline; sama konto elutsükli haldus peab töötama ka ilma selleta.
Sisselogimise/SMTP kokkulepitud paus ning avamiseelsed kontrollid säilivad.

## 22.11.2026 — tegelik konto aluse vaatlus ja oleku vundament

Kataloogi raport 20261122-215849-e724cd8c7e46 on vastu võetud: puhas 034211d,
muutumatu kohalik seis, üks ainult lugemise päring ning kõigi 11 funktsiooni
lähtekoodi täpne vaste. Lõpetatud diagnostikat ei korrata.

Ette valmistatud on profiilist sõltumatu Minu konto vaade ja privaatne
aktiivse oleku rida Auth konto kohta. Üks kitsas lugemise RPC; Auth INSERT-trigger
ja algtäide ühes tehingus; puuduv rida annab vea. Auth konto otsest kustutamist
takistab olekurea ON DELETE RESTRICT. Active-only vundament ei ole veel
sulgemise, taastamise ega lõppkustutamise teostus.

Uue paketi allikad ja kumulatiivsed dokumendid lähevad Maci eraldi kontrollitud
uuendajaga; praegune ettevalmistus ei tõenda selle rakendamist või Productionit.
Sisselogimise/SMTP paus, üks valitav eraisiku või ettevõtte algprofiil ja
olemasoleva kolme konto andmete säilitamine jäävad jõusse.

## 23.11.2026 — konto oleku esimese paigalduse STOP ja eraldi jätk

60 v1 faili jõudsid Maci, 20 testi läbisid; build'i käivitusprotsessi exit 0 järel
peatus protsessi lõppkoristuse kinnitus. Vana raport ega unconfirmed-märge
ei muutu hiljem vaikimisi PASS-iks. SQL, staging, commit/push ei alanud.

Jätk kasutab uut päevikut ja vana täpset raportit/testilogi ainult lugemiseks.
Rakenduse/SQL-i allikad säilivad; 20 testi tulemus seotakse sama lähtekoodiga
ilma korduskäiguta. Salvestamata build'i tõend vajab üht uut kontrollitud build'i.
Konkreetset errno-t ega PID-d algsest raportist ei tuletata.

## 23.11.2026 — esimese kontooleku jätku UID-STOP ja r2

Esimene jätk kinnitas v1 60 faili, indeksi, originaalraportid ja sõltuvused ning
kasutas 20 testi tõendit. Enne kirjutusi peatus Maci ps UID-skoobi kontroll.
-U reaalse UID valikut ei võrrelda efektiivse uid väljaga; r2 loeb mõlemad.
Vana peatumine säilib ja konkreetset ps-toorväljundis olnud protsessi ei oletata.

R2 on eraldi pakett/päevik, mis hoiab ka esimese jätku STOP-originaali ainult
lugemiseks. Algallikaks jääb v1 60 faili, mitte esimese jätku rakendamata docs.
Üks uus build ja seni alustamata SQL-etapp on endiselt ees. Rakendus/SQL,
e-posti paus ning konto → esiletõstmise → reklaamide tööjärg säilivad.

## 23.11.2026 — konto olek ja Minu konto vastu võetud, 4b60782

R2 Maci raport kinnitab üht värsket build’i, varasema 20 testi tõendi kontrollitud
korduskasutust, üht SQL apply’t ja eraldi verify’t ning main 4b60782 commit/push’i.
Täispuu 8012909c809772c1fd905129cc3643f8614655a3, 2108 faili; lõppseis puhas.
Kasutaja Verceli pilt kinnitab sama commit’i Ready / Production tulemust;
Minu konto pildid kinnitavad Aktiivne olekut ja algset loomiskuupäeva.
E-posti väärtust või kõigi kontode/vaadete läbimist piltidelt ei tuletata.

Kontooleku paigaldus on lõpetatud. Vana uuendajat/jätkajaid/SQL-i ei korrata;
mõlemad ajaloolised STOP-id ja kõik päevikud jäävad muutmata. Olek on endiselt
ainult active; sulgemise/taastamise/kustutamise toiminguid ei ole.

Järgmine väike moodul on kanoonilise avaliku profiili ja selle meediaprojektsiooni
konto-oleku kontroll. Kandidaadi kanooniline valik eelneb sobivuse kontrollile;
peidetud kanoonilise slugi asemel ei avata teise konto legacy-aliast. See pole
veel kõigi avalike lugemiste, kirjutuste või pildi-URLide täielik piiramine.
Konto sulgemise teostus järgneb alles kõigi vajalike serveriteede katmise järel.
Ühe eraisiku VÕI ettevõtte profiili suund, SMTP paus ja konto → esiletõstmine →
reklaamid järjekord säilivad. Käesolev vastuvõtutäiendus on 4b60782-järgne
ettevalmistus; kasutaja Maci pole dokumentide pärast uut kirjutust tehtud.

## 23.11.2026 — avaliku profiili konto-oleku kontroll ette valmistatud

Alus on vastu võetud main 4b60782, puu 8012909c809772c1fd905129cc3643f8614655a3,
2108 faili. Konto oleku vundament ja Minu konto on Maci raporti, Ready / Production
ning kasutaja vaate järgi vastu võetud. Selle lõpetatud paigaldust ei korrata.

Uus serverimuudatus lisab privaatse account_is_available(uuid) kontrolli ja seob
selle get_store_by_slug valitud kandidaadi lõppfiltriga. Kanooniline valik eelneb
sobivusele; kättesaamatu profiili asemel ei tagastata teise konto legacy-aliast.
Ettevõtte konto tuletatakse tegelikust business_accounts.owner_user_id seosest.
Senine asukoha privaatsus, blokeerimine, vastuse kuju ja meedia delegatsioon säilivad.

Kohalikud uued kontrollid: 8 kliendi/React SSR juhtu, 22 eraldatud PostgreSQL 17.6
juhtu, 18 kviitungiparseri juhtu ning värske Next16.4.6/TypeScripti build PASS.
Maci uuendaja 24 sihitud Git/aruande/SQL-töövoo kontrolli läbisid; järgnenud
Commit-rea muudatusel on üks kontroll ja runtime-vaatluse jätkamiskaitsel seitse.
Algset 24 kontrolli ei korratud. Täpsed räsiseosed ning sõltumatu ülevaatus on
paketi proof/runner ja proof/reviews all. Varasemaid laiu kontrollipakke ei korratud.
Päris brauserikäik ootab uut Ready / Production tulemust; SSR ei asenda seda.

See on ettevalmistus, mitte uus Maci paigaldus, SQL rakendus või commit/push.
Kontoridu ega sisu ei muudeta; active-only vundament säilib. Konto sulgemise,
taastamise ja kustutamise toimingud ei ole veel avatud. Ülejäänud otsingu,
pakkumiste, sõnumite, kirjutamiste ja välise pilditöö teed vajavad järgmisi piire.
Uus sisselogimine/SMTP jääb kokkulepitud selqiro.com etappi; konto tervikule
järgnevad kuulutuste esiletõstmine ja reklaamid. Kehtiv tööjärg on ainult
CURRENT_STATE.json-s, sellest genereeritud üleandmises ning HOSTED_PORTAL.md-s.

## 23.11.2026 — avaliku profiili konto-oleku kontroll vastu võetud (8dc0b3b)

Maci raport `selqiro-profiili-konto-olek-20261123-raport-20261123-190200-2ca1275173f0.json`, SHA256 `62ec79032d68bdb6e453953f639255876bbb000da19d11e70d5584111ebf7ba9`, kinnitab ühe uue
8/8 TAP testikäigu, värske build’i, preflight/apply/verify ning commit/push’i.
Commit `8dc0b3b11777b010c8486b45a3f98f0191d97d80`, puu `fc44ed6ae9e903bbbaef1df2017fdca396a1aa02`, 2130 faili; täpselt 30 paketi rada
(8 muudetud, 22 uut). Viimane remote’i võrdsus 19:02:00.673 Europe/Tallinn.
Täielik lõppindeks/tööpuu puhas; kõik 567 käsu protsessilõpud kinnitatud.

Kasutaja Verceli pilt kinnitab sama commit’i Ready / Production. Milline Vedu
ettevõtteprofiil ja Taivo Garaaz eraisikuprofiil on piltidel avatavad koos piltidega;
Minu konto on Aktiivne. Kasutaja kinnitas „kõik lehed avanevad”. Vastu võetakse
küsitud kasutustee, mitte anonüümse, mobiili või kõigi nuppude kontrolli väide.

Kanoonilise profiili kontooleku piir on rakendatud. Täpne SQL ei muuda konto- ega
sisuridu; konto active-only alus säilib. Vana paketti või apply’t ei korrata.
Raporti READY_NOT_CHECKED jääb algseks; deployment’i tõend on eraldi kasutajapilt.
TAP/build toorlogid ei ole raportis; parsitud tulemusi ja räsisid ei nimetata
toorlogide kordusparsimiseks. Vastuvõtul ei tehtud uut testi, build’i ega pilvepäringut.

Järgmine üks moodul: tavakuulutuste avalik otsing ja üksikvaade sama kontooleku
kontrolliga, sealhulgas päriselt kasutatava ühendatud otsingu tavakuulutuste haru.
Sobivus enne lehekülje piiri; senised filtreerimise/järjestuse/hinna/asukoha reeglid
säilivad. Jõudluse hinnang vajab konkreetse päringuplaani kontrolli.
Sulgemine/taastamine/kustutamine järgnevad vajalike serveriteede katmise järel;
siis kuulutuste esiletõstmine ja reklaamid. SMTP paus ja ühe algprofiili suund säilivad.
Täpne jooksva töö allikas on CURRENT_STATE ja sellest genereeritud üleandmine.

See vastuvõtu dokumenditäiendus on 8dc0b3b-järgne ettevalmistus järgmise paketi jaoks;
Maci dokumente pole pärast seda commit’i siin muudetud ega pushitud.

## 23.11.2026 — tavakuulutuste konto-oleku kontroll ette valmistatud

Vastu võetud alus on main 8dc0b3b, puu fc44ed6ae9e903bbbaef1df2017fdca396a1aa02, 2130 faili. Eelmise profiiliparanduse
Maci raport, Ready / Production ning kasutaja eraisiku/ettevõtte profiilide ja Minu
konto kontroll on vastu võetud. Selle vastuvõtu seni ettevalmistatud dokumendid
tulevad selle uue koodipaketiga kaasa; eraldi vana paigaldust ei korrata.

Uus moodul katab kolm tavakuulutuste otsingulugejat ja avaliku üksikvaate.
Tegelik ühendatud marketplace-otsing on kaetud ordinary harus; horses haru on
baiditäpselt sama. Konto omanik ja olemasolev account_is_available on üks
autoriteetne allikas; sobivus kehtib enne koguarvu ja lehekülge. Autorikonto
blokeerimise, hindade, FTS-i, asukoha ning galerii senine leping säilib.

13/13 uut sihitud TypeScripti, anonüümse metadata ja Reacti serverrenderduse kontrolli läbisid; kõik 45 rakenduse sisendräsi säilisid. Kontrollitud on tegelik ühendatud otsingutee, tühja vastuse ja vea eristus ning eesti/inglise vaated. Transport ja vastused olid sünteetilised; see ei ole brauseritest.
37/37 lõpliku SQL-i PostgreSQL 17.6 käitumise ja metaandmete kontrolli läbisid. Parseri 18 varasemat kontrolljuhtu katavad muutmata loogikat; pärast ainult AFTER-räsi muutmist kontrolliti kolme lõplikku päris kviitungit uuesti. Konto-, õiguste-, omaniku-, blokeerimise-, peitmise-, lehekülje-, galerii- ja hobuste senise haru juhud on eraldi tõendatud.
12 000 sünteetilise kuulutusega vana/uue lugeja 14 võrdlusjuhtu säilitasid aktiivsete kontode tulemused. Veel 20 000 otsinguga mitteseotud konto lisamine ei suurendanud kuue valiva kontrolli sobivusfunktsiooni kutsete arvu. Esialgne kõiki identiteete läbiv lahendus asendati kuulutuse identiteedi võtmega piiratud lugemisega. Ühendatud otsingu varasem laia tulemushulga aeglus jääb eraldi optimeerimistööks enne suuremat kasutusmahtu.
Värske täielik Next.js 16.4.6 / TypeScripti build läbis 33,042 sekundiga. Kõik 765 koostamissisendit säilisid. Kasutati täpseid olemasolevaid lukufaili sõltuvusi ja inertseid lokaalseid seadeid; sõltuvusi ei paigaldatud ega uuendatud. Logi SHA256 on 1ac746178e79605831e14522e0247620eb09b91ebb993639600983c1e4de9936.
Uuendaja 14/14 uut sihitud töövoojuhtu läbisid. Lõpliku SQL-kviitungi järel kontrolliti uuesti ainult kolme olemasolevat asjakohast juhtu; kogu komplekti ei korratud. Uus kviitungi kontroll, kadunud kinnituse järel sõltumatu lugemine ja ebaselge kirjutuse automaatse kordamise keeld läbisid. Seitse varasemat Giti, protsessi, sõltuvuste ja transpordi abimoodulit säilivad baiditäpselt.

Lähtekood on ette valmistatud. Maci rakendus, SQL, commit/push, Vercel ja päris
brauseri kasutustee on eraldi ootel. Konto- ega sisuridu ei muudeta. Konto
sulgemise/taastamise/kustutamise käsk ootab ülejäänud vajalikke serveriteid.
SMTP paus ning konto tervik → esiletõstmine → reklaamid järjekord säilivad.
Täpsed piirid on docs/architecture/account-listing-read-fence-v1.md-s;
ainus praegune käivituskäsk on CURRENT_STATE.json-st genereeritud juhendis.

## 23.11.2026 — tavakuulutuste konto-oleku kontroll vastu võetud (87bff3f)

Maci raport `selqiro-kuulutuste-konto-olek-20261123-raport-20261123-202738-2e4bf1222037.json`, SHA256 `1771fc501d411e71f45bb63a098a62abe47d6b33612782b6b30b11a7e65e8b95`, kinnitab ühe 13/13 TAP-käigu,
eduka Next16.4.6 build’i, ühe SQL rakendamise, eraldi verify ning commit/push’i.
Commit `87bff3f51a01a6953c37096ed32a1017135fd304`, puu `a6f7b7522cd0e88db25caf88b8dd4e9a48c64d77`, 2154 faili. Täpselt 32 paketi rada: 8 muudetud
ja 24 uut. Viimane remote’i võrdsus 20:27:38.314 Europe/Tallinn; lõpppuu/index puhas.
Kõik 569 käsukirjet on lõpetatud; varasemad päevikud ja raport säilisid.

Sama commit’i Ready / Production on kasutaja pildil ning kasutaja kinnitas
„kõik lehed avanevad”. Raporti READY_NOT_CHECKED säilib; pilt on eraldi tõend.
Kasutajakinnitust ei laiendata eraldi mobiili, anonüümse seansi ega kõigi nuppude
kontrolliks. TAP/build toorlogid pole eksporditud; parsitud tulemused ja räsid on
kontrollitud. Kolm SQL kviitungi ümbrist taastati täpse pikkuse/räsiga ning parsiti.
Terviklikku kataloogi toorväljundit raport ei sisalda. Uusi teste või teenusepäringuid ei tehtud.

Kolme tavakuulutuse otsingulugeja ja üksikvaate kontooleku piir on rakendatud.
Konto- ega sisuridu paigaldusega ei muudetud. Järgmine väike moodul: ühendatud
otsingu horses haru ning get_public_horse_offer_v1 sama privaatse helperiga.
Allikad ja sihitud kontrollid on docs/architecture/account-horse-read-next-20261123.md-s.
Ühendatud laiotsingu 4,25/4,72 s sünteetiline tulemus jääb eraldi optimeerimistööks
enne suuremat kasutusmahtu. Konto tervikule järgnevad esiletõstmine ja reklaamid.

Need dokumendilisad on 87bff3f-järgne ettevalmistus järgmise koodipaketi jaoks;
Maci dokumente pole siit uuesti kirjutatud ega pushitud. Lõpetatud paketti ei korrata.

## 23.11.2026 — hobuste konto-oleku kontroll ette valmistatud (alus 87bff3f)

Tavakuulutuste kontooleku etapp on Maci raporti, sama commit’i Ready / Production
ning kasutaja „kõik lehed avanevad” kinnitusega vastu võetud. Alus `87bff3f51a01a6953c37096ed32a1017135fd304`,
puu `a6f7b7522cd0e88db25caf88b8dd4e9a48c64d77`, 2154 faili. Vastu võetud seisu dokumendid kaasatakse sellesse paketti.

Uus moodul lisab sama kontooleku kontrolli search_public_marketplace_v1 horses
harusse ja get_public_horse_offer_v1 üksikvaatesse. Ordinary haru ja ühine
lehekülje/count/JSON osa säilivad. Konto helper, avaldamise lõplikkus, hinnad,
pildid, tähtajad ning omaniku/avaldaja eristus säilivad. Kontode ega sisu ridu ei muudeta.

12/12 uut kliendi, range parseri, anonüümse jagamismetadata ja Reacti serverrenderduse kontrolli läbisid. Kontrolliti päris rakenduskoodi sünteetiliste vastuste ja hook-olekutega; 42 lähte-/abifaili räsi säilisid. Null-vastus, päringuviga, segatud loendi järjekord/leheküljed, hind, pildid ja avalikud lingid on eraldi kaetud. See ei ole brauseri ega päris teenuse kontroll.

56/56 uut native PostgreSQL 17.6 kontrolli läbisid. Tegelikud konto-, avaldamis-, sisu- ja galeriilõplikkuse funktsioonid töötasid sünteetiliste andmetega. Kontroll hõlmab viis pakkumisliiki, omanikuseoseid, puuduvaid/piiratud kontosid, blokeerimist, peitmist, tähtaegu, vigaseid avaldamisfakte, segatud koguarve/lehekülgi, õigusi ning ühe kaitstud SQL rakendamise ja eraldi verify tulemust. Testitud 9 SQL/lepingu sisendi ja 54 toetava sisendi räsid säilivad; oma klaster on peatatud. Live-andmebaasi eelseis tuleb Macis värskelt kinnitada.

Vana/uue päringu võrdlus kasutas 2400 avaldamise lugemiskontrolli läbivat sünteetilist hobust, 1920 pilti ja 600 tavakuulutust: kõik 12 võrdlusjuhtu andsid samad aktiivsete kontode tulemused. Iga versiooni kohta mõõdeti 3 soojendatud päringut. Veel 20 000 kõrvalise konto lisamisel säilisid 5 valitud juhu tulemused ja konto helperi kutsete arvud 5/3/300/1/1. Segatud laiotsingu mediaan oli 2804,52 → 2954,86 ms (+5,36%, mõõtevahemikud kattusid); hobuste laiotsing 2775,87 → 2549,83 ms. Ühe omaniku 1600 vaste puhul oli 1600 kontrolli; ühe korra kontrollimist konto kohta ei lubata. 43 mõõtmise sisendpin’i jäid muutmata; neli setup’i loetud baas-release’i faili kontrolliti lisaks aktsepteeritud inventari vastu, neid ei lisatud tagantjärele mõõtmise pin’ide hulka. 52 811 päris pesastatud plaani säilivad kadudeta gzip’is ning 27 sisemist lugejaplaani eraldi. Need ühe kliendi kohalikud mõõtmised ei tõenda tootmiskoormust: laiotsingu avaldamiskontrollid, kaartide koostamine enne lehekülge ja hobuste FTS vajavad eraldi optimeerimist enne suuremat kasutusmahtu.

Uus täielik Next.js 16.4.6 / TypeScripti build läbis 32,45 sekundiga. Kõik 765 build’i sisendit säilisid; package.json, lukufail, sõltuvused ja rakenduskood on muutmata. Kasutati olemasolevaid täpseid sõltuvusi ja inertseid kohalikke koostamisseadeid. Valmis /v2/products, /v2/horse-offer/[id] ning /v2/profile/[slug] väljundid.

17/17 uut Maci uuendaja sihitud juhtumit läbisid 17,571 sekundiga. Ajutine Git/kohtvõrgu remote ja piiratud alamprotsessid olid tegelikud; runtime-proov, CLI, SQL ning rakenduse build’i tulemused neis runner’i juhtudes sünteetilised. Kontrolliti täpset 2154-failist alust, tundmatu seisu peatumist, ühe SQL kirjutuse ning ebaselge vastuse järel ainult lugemisega taastumise lepingut, täpset commit/push’i ja raporti säilimist. Kõik 17 runtime-faili vastavad testi pin’idele; seitse varasemat helperit säilivad baiditäpselt. See ei ole uus Maci käivitus.

Kasutaja Maci käivitus, üks SQL muudatus, commit/push, sama uue versiooni
Ready / Production ja tegelik brauseri lugemiskontroll on ootel. Paigaldusjuhis
on docs/continuity/HOSTED_PORTAL.md-s; põhjalik leping on
docs/architecture/account-horse-read-fence-v1.md-s. Konto sulgemise tervik,
profiili pakkumiste otselugejad, muud sisutüübid, kirjutused, sõnumid ja pilditeed
vajavad lõpetamist. Konto tervik → esiletõstmine → reklaamid ning SMTP paus säilivad.

## 24.11.2026 — hobusekuulutuste konto-oleku kontroll vastu võetud (ac5521a)

Maci raport `selqiro-hobuste-konto-olek-20261123-raport-20261123-222207-586571aebed0.json`, SHA256 `e419d6395a85b8d9a8c213bc6aad58d74878e3a5bd311230401fb38b5986c5c1`, kinnitab ühe 12/12 TAP-käigu,
eduka Next 16.4.6 build’i, ühe kahe lugeja SQL rakendamise, eraldi verify ja puhta
commit/push’i. Sama commit on Verceli pildil Ready / Production. Kasutaja
kinnitas „kuulutused avanevad” ning näitas hobuse- ja tavakuulutust, otsingut,
Minu ala loendit ja eraisiku/ettevõtte avalikke profiile. See moodul on vastu võetud.

Täpne alus `ac5521a7e944ebfb3710ea97b9913cc91b9130ee`, puu `3466f08a7134bd6fb8b334b7520924f85cfad394`, 2177 faili. Raport ja väljastatud pakett
säilivad; kontrollitud allikad, kviitungid ja räsiseosed on vastuvõtupakis.
Vastuvõtt ei korranud rakenduseteste, build’i, SQL-i ega teenusepäringuid.
Nuppude toiminguid ja kogu konto sulgemise valmimist neist piltidest ei tuletata.

Järgmine üks moodul: `get_public_profile_marketplace_v1/v2` ning
`get_public_profile_store_categories_v2` konto-oleku kontroll, üheselt lahendatud
profiili omanikule ja olemasolevale helperile toetudes. Ühise rubriigilugeja
kontroll kehtib nii marketplace kui services ulatuses; teenuste sobivusloogika
säilib. Ülejäänud domeenid, kirjutused, sõnumid ja meedia tulevad oma ulatuses.
Laiotsingu jõudlustöö jääb enne suuremat kasutusmahtu kohustuslikuks.

Üksikasjad: `docs/architecture/account-horse-read-accepted-20261124.md` ja `docs/architecture/account-profile-marketplace-read-next-20261124.md`. Need vastuvõtulisad on ette valmistatud
järgmise koodipaketi jaoks; Maci/Giti dokumente pärast ac5521a siit ei kirjutatud.
SMTP paus, ühe eraisiku VÕI ettevõtte konto suund, AI sulgemine ning konto tervik
→ esiletõstmine → reklaamid järjekord säilivad.

## 24.11.2026 — profiili kuulutuste ja rubriikide konto kontroll ette valmistatud

Alus main `ac5521a7e944ebfb3710ea97b9913cc91b9130ee`, puu `3466f08a7134bd6fb8b334b7520924f85cfad394`, 2177 faili. Hobuste etapp on Maci raporti,
sama commit'i Ready / Production ning kasutaja „kuulutused avanevad” järgi
vastu võetud. Selle vastuvõtu dokumendid kaasatakse uude paketti.

Uus moodul lisab ühekordse profiilikonto kontrolli get_public_profile_marketplace_v1/v2
ja get_public_profile_store_categories_v2 lugejatele. Sisendi/slugi, sisu,
rubriikide, koguarvu ja lehekülgede senised lepingud säilivad. Ühine rubriigilugeja
katab marketplace ja services; teenuste sobivusfunktsioonid jäävad muutmata.
Kontode ja sisu ridu ei muudeta, sulgemise/kustutamise tegevust veel ei avata.

17/17 uut sihitud kliendikontrolli läbisid päris TypeScripti parserite ja API-dega; 23 allikapinni säilisid. Lisaks läbis 7 hook’i juhtumit juhitud sünteetilise efekti/renderduse harness’iga ning 12 native PostgreSQL-i vastust tegelike parseritega. Hook’i katse pole React DOM ega brauser; native-wire’i unavailable-rühm on puuduv slug, olemasoleva sobimatu konto juhtumid on SQL-katsetes. Rakenduse kliendikood ja sõltuvused jäid muutmata.

58/58 native PostgreSQL 17.6 kontrolli läbisid. Tegelikud konto-, hobuse- ja teenuse nähtavuse/finality helperid töötasid sünteetiliste andmetega. Kontrolliti era-/ettevõttekontot, omanikku ja avaldajat, puuduvaid/piiratud kontosid, kolme lugeja õigusi, mõlemat rubriigiulatust, v1/v2 erinevusi, rubriigipuud, aegumist, avaldamise lõplikkust ning lehekülgi. Üks tegelik preflight → kaitstud apply → COMMIT-järgne kinnitus → eraldi verify läbis; triivi ja katkise tehingu juhud peatusid. 75 katse-/SQL-sisendi räsid säilisid ja oma klaster on peatatud. Täiendav live-kataloogileping on allikast koostatud ning vajab Macis värsket kinnitamist. Attempt/slot/object/policy viited on sünteetilised FK-toed, mitte kogu avaldamise või Storage’i katse.

Päris vanade/uute lugejate 14 võrdlusjuhus (13 aktiivset profiili ja üks puuduv) säilis JSON täpselt. Andmestik: 801 tavakuulutust, 801 avaldamiskontrolli läbivat hobust, 151 kehtivat teenust ja 153 rubriiki; suurel profiilil 1600 pakkumist. Üks konto helperi kutse leitud profiili kohta, puuduval profiilil null. Veel 20 000 kõrvalise konto, identiteedi, profiili, tavakuulutuse, rubriigi, teenuse ja vastavate rubriigiseoste lisamisel säilisid 8 valitud juhu tulemused ning kutsete arvud. Suure profiili v2 loendi mediaan 966,67 → 981,87 ms; mõõtmine on ühe kliendi sünteetiline katse, mitte tootmiskoormuse tõend. Eraldi piiratud plaanide järelvaatlus täiendab algse salvestusfiltri välja jäetud slugi/omaniku päringuid. Järelvaatluse 152 plaanis kasutavad slugi, omaniku ja konto kontrollid indekseid; need ei käi kõiki kontosid läbi. Senine marketplace-rubriigiharu luges mõõtmisel kõiki 20 801 tavakuulutuse-rubriigi seoseid (järelvaatluses lisandus algse katse viimane fixture-rida: vana ja uus lugesid mõlemad 20 802). Suure profiili kaartide/finality koostamine enne lehekülge jäi alles. Need on eraldi optimeerimistööd enne suuremat mahtu.

Üks uus täielik Next.js 16.4.6 / TypeScripti build läbis 33.481 sekundiga. Kõik 765 build’i sisendit säilisid; package.json, lukufail ja rakenduskood on muutmata. Kasutati olemasolevaid täpseid sõltuvusi ning inertseid kohalikke koostamisseadeid. Valmis profile, my-area ja products lehtede väljundid. Maci build ja deployment on eraldi järgmine tõend.

20/20 uut Maci uuendaja sihitud juhtumit läbisid 19.963 sekundiga. Kõik 43 sisendit säilisid. Päris ajutine Git-hoidla, kohalik bare-remote ja piiratud alamprotsessid kontrollisid järjestust ning peatumist; runtime-proov, CLI, SQL ja build’i tulemused olid selles runner’i katses sünteetilised. Seitse senist transporti/protsesse/Giti/sõltuvusi kaitsvat helperit säilivad baiditäpselt. See pole Maci ega pilveteenuse käivitus.

Uue versiooni päris brauserikontroll on ootel sama uue commit’i Ready / Production järel. Siin ei käivitatud uut brauserikatset ega kasutatud päris kontosid. Eelmine dokumenteeritud kohaliku brauseri socket-piir jääb ajalooliseks tõendiks; tänast brauseri tööd ega selle tõrget ei väideta. Kliendi, juhitud hook’i ja SQL vastuste kontrollid ei tõenda klikke, hydration’it või päris teenuse kasutusteed.

Maci rakendus, üks SQL tehing, commit/push ja sama uue versiooni Ready / Production
ning tegelik kasutuskontroll on ootel. Juhis: docs/continuity/HOSTED_PORTAL.md.
Arhitektuur: docs/architecture/account-profile-marketplace-read-fence-v1.md.
SMTP paus ja konto tervik → esiletõstmine → reklaamid säilivad.


## 24.11.2026 — profiili kuulutuste/rubriikide konto kontroll 0cb3484 vastu võetud

Maci raport kinnitab 17/17 testi, Next.js 16.4.6 build’i, ühte kolme funktsiooni
SQL rakendamist koos eraldi verify-ga ning main commit/push’i:
0cb3484675ac9267a0f9d7f52f6e3dbff5074d1a. Puu
6d213969675d86eea8e2ff56b99f9a232715b3a8, 2202 faili. Sama commit’i Verceli
Ready / Production ning kasutaja „testimisel kõik töötab” on eraldi kinnitused.

Konto kättesaadavuse kontroll katab nüüd profiili marketplace v1/v2 ning
marketplace/services poerubriikide v2 lugeja. Üks kontroll leitud profiili
kanoonilise omaniku kontole; senised sisu- ja vastuselepingud säilivad.
Kontosid ja sisu ei kustutatud; konto sulgemine/taastamine/lõppkustutamine pole
veel aktiveeritud. E-posti kinnitamise ja domeeni varasem järjekord säilib.

Järgmine üks moodul: teenuste avalik lugemine — visible_to_viewer(uuid)
konto kontroll ning profiiliteenuste v1/v2 varane omaniku kontroll.
Lähtekoodiaudit on account-service-read-next-20261124.md-s; teostust ega uut
paigaldajat veel ei ole. Kliendi konto päringuid või uusi ärireegleid ei kavandata.
Teenuste päringuplaanid ja helperi kutsete arv vajavad sihitud kontrolli;
seniste laiade kandidaat-/rubriigipäringute mastaapsust ei loeta lahendatuks.

Vastuvõtu tõendipiirid: account-profile-marketplace-read-accepted-20261124.md.
Raport sisaldab parsitud tulemusi ja väljundiräsisid, mitte kogu käsuargv-d,
TAP/build’i teksti või toorkataloogi. Uut Maci/pilvekäiku, testi ega build’i ei
tehtud. Vastuvõtudokumendid on ette valmistatud järgmise sisulise koodipaketi
jaoks; pärast 0cb3484 pole neid Maci kirjutatud ega commit/push tehtud.


## 24.11.2026 — teenuste kontooleku lugemiskontroll ette valmistatud

Alus main `0cb3484675ac9267a0f9d7f52f6e3dbff5074d1a`, puu `6d213969675d86eea8e2ff56b99f9a232715b3a8`, 2202 faili. Eelmine profiili kuulutuste/rubriikide etapp on raporti, Ready / Production pildi ja kasutaja „testimisel kõik töötab” järgi vastu võetud.

Uus moodul lisab konto kontrolli teenuste visible_to_viewer helperile ja profiiliteenuste v1/v2 eellugemisele. Olemasolev kontooleku allikas, vastuselepingud, kontakti/meedia ja kirjutajate reeglid säilivad. Konto sulgemist/kustutamist ei aktiveerita.

15/15 uut sihitud kliendikontrolli läbisid muutmata TypeScripti parserite/API-dega; 41 allikapinni säilisid. Lisaks läbis 8 juhitud hook’i juhtumit (19 pinni) ning 20 eraldatud PostgreSQL-i aktiivse või piiratud omaniku vastuse päris parsimist (12 parseripinni). Kolm puuduva slugi/null-kutsuja identiteedi juhtu lükati sisendiveana õigesti tagasi; neid ei loeta edukaks vastuseparsimiseks. Hook’i katse pole React DOM ega brauser. Rakenduskood ja sõltuvused säilisid.

51/51 uut native PostgreSQL 17.6 kontrolli läbisid: eraisiku/ettevõtte kanooniline omanik, puuduv/keelatud konto või Auth-kirje, detail, otsing, profiili v1/v2, teenuserubriigid, kahepoolne blokeerimine, lõplikkus, aegumine, õigused ja leheküljed. Üks tegelik kaitstud apply koos COMMIT-järgse kviitungi ning eraldi verify-ga läbis; tundmatu eelseis ja katkine tehing peatusid. Sünteetiliste ridade sõrmejäljed säilisid ning katseklaster peatati. Kataloogiootused on allikast ja eraldatud PostgreSQL-ist; Maci live-eelseis vajab värsket vastavust.

Vana/uue lugemise 28 võrdlusjuhtumis ja 168 ajastatud kutses säilis sama tehingu aktiivne JSON-vastus. Katse kasvas 24 teenuselt 500 sobiva teenuseni ning lisas 5000 kõrvalist kontot/teenust. Filtreeritud otsing tegi ka pärast kõrvalist kasvu 500 uut konto kontrolli; 200 teenusega profiil 201 ja üksikvaade 1. Konto ja Auth-kirje kontroll kasutab PK-indekseid. 5500 kandidaadiga filtrita otsingu mediaan 566.67 → 1105.46 ms (5500 uut konto kontrolli): see on mõõdetav lisakulu. Mõlema versiooni senine filtreeritud otsing skaneeris 5500 teenust ja eemaldas 5000; konto kontroll ei tekitanud uut globaalset kontode skanni. 77 valitud plaani on eraldi tõend, mitte ajaproov. Ühe kliendi sünteetiline katse ei kinnita productioni RPC aegumispiiri, samaaegset koormust ega suurt mahtu. Päringu kandidaatide/omanike koondamise optimeerimine jääb eraldi tööks enne suure kasutusmahu kinnitamist.

Üks uus täielik Next.js 16.4.6 / TypeScript 5.9.3 build läbis 33.23 sekundiga. Kõik 765 sisendit säilisid, samuti package.json, lukufail ja rakenduskood. Kasutati olemasolevaid täpseid sõltuvusi ja inertseid kohalikke koostamisseadeid; valmis teenuste otsingu, üksikvaate ja avaliku profiili väljundid. Maci build ja deployment on eraldi järgmised tõendid.

20/20 uut Maci uuendaja juhtumit läbisid 21.094 sekundiga; 43 sisendit säilisid. Ajutine päris Git-hoidla, kohalik bare-remote ja piiratud oma alamprotsessid kontrollisid järjestust ning peatumist. Selle katse runtime-proov, CLI, SQL ja build olid sünteetilised. Seitse senist protsessi/Giti/sõltuvuse helperit jäid baiditäpseks. See pole Maci ega pilveteenuse käivitus; vanu laiu suite’e ei korratud.

Uue versiooni päris brauserikontroll on ootel sama uue commit’i Ready / Production järel. Siin ei käivitatud uut brauserikatset ega kasutatud päris kontosid. Varasem kohaliku brauseri socket-piir on ajalooline tõend, mitte tänane katse. Kliendi/hook’i/SQL kontrollid ei tõenda hydration’it ega päris teenuse kasutusteed.

Maci rakendus, SQL tehing, commit/push ning sama versiooni Ready ja tegelik kasutuskontroll on ootel. Juhis: docs/continuity/HOSTED_PORTAL.md. Arhitektuur: docs/architecture/account-service-read-fence-v1.md. SMTP paus ning konto tervik → esiletõstmine → reklaamid järjekord säilivad.


## 24.11.2026 — teenuste avaliku lugemise konto kontroll a9d86e6 vastu võetud

Maci raport kinnitab 15/15 testi, Next.js 16.4.6 build’i, ühte kolme funktsiooni
SQL rakendamist koos COMMIT-järgse kinnituse ja eraldi verify-ga ning main
commit/push’i a9d86e63ab667545598da8e40ee2a2d0c7365df3. Puu on
e5e7d7d2253c7c89ff09bbd84d3e501674c2de90, 2227 faili. Sama commit’i Verceli
Ready / Production ning kasutaja „Testides kõik töötab” on eraldi tõendid.

Teenuste visible_to_viewer ning profiiliteenuste v1/v2 arvestavad kanoonilise
omaniku kontot sama account_is_available allika kaudu. Detaili, otsingu ja
profiili vastuselepingud säilivad. Konto- ja sisuridu ei muudetud. Sulgemine,
taastamine ja lõppkustutamine pole aktiveeritud. E-posti paus säilib.

Üks järgmine moodul on tööpakkumiste avaliku lugemise konto kontroll:
jobs_private.visible_to_viewer ning profiili tööloendi varane omaniku kontroll.
Täpne allikapõhine kavand on account-job-read-next-20261124.md-s. Selle teostust
ega uut paigaldajat selles vastuvõtus ei koostatud. Kontoelutsükli järel
jätkuvad kuulutuste esiletõstmine ning reklaamid.

Teenuste mõõdetud jõudluse piir säilib: 5500 kandidaadiga filtrita otsingu
mediaan 566,67 → 1105,46 ms; konto kontrolle tehakse hinnatud teenuse kohta.
Kandidaatide/omanike koondamine ja olemasoleva loendustöö optimeerimine jäävad
eraldi tööks enne suure mahu kinnitamist. Kasutaja toimiv kontroll ei asenda
koormuskatset. Täpsed tõendipiirid on account-service-read-accepted-20261124.md-s.

Vastuvõtul teste, build’i, SQL-i ega paigaldajat ei korratud. Uus seisukirje,
genereeritud üleandmine ning need lisad on ette valmistatud järgmise sisulise
koodipaketi jaoks; pärast a9d86e6 pole neid Maci kirjutatud ega commit/push tehtud.


## 24.11.2026 — tööpakkumiste avaliku lugemise konto kontroll ette valmistatud

Alus main `a9d86e63ab667545598da8e40ee2a2d0c7365df3`, puu `e5e7d7d2253c7c89ff09bbd84d3e501674c2de90`, 2227 faili. Eelmine teenuste etapp on raporti, sama versiooni Ready / Production pildi ja kasutaja kinnitusega vastu võetud.

Uus moodul lisab ühise konto kontrolli tööde viewer-helperile ja profiili tööde varasele lugemisele. Avalikud vastused ja kursorid, senine kontooleku allikas ning kontakt/kirjutused säilivad. Konto sulgemist ega kustutamist ei aktiveerita.

12/12 uut sihitud kliendikontrolli läbisid muutmata API-de/parseritega; 25 lähte-/lukufaili pinni säilisid. Lisaks läbis 6 päris hook’i juhitud kontrolli: vaataja/profiili vahetus, katkestus, vana edu/vea peitmine ja pooleliolev kursorileht. Hook’i katse pole React DOM ega brauser. Värske native PostgreSQL-i 22 vastusest läbis 20 päris parsingu ja 2 olid korrektsed null-detailid; 4 eraldi vigase konteksti/vastuse kontrolli lükati tagasi. Esimese katse otse sisestatud mittekanooniline sünteetiline palgasumma parandati tegeliku normaliseerija järgi; algne katse säilib. Portaali koodi, parsereid ega sõltuvusi selleks ei muudetud.

60/60 native PostgreSQL 17.6 kontrolli läbisid parandatud sünteetiliste sisenditega: kanooniline era-/ettevõtte omanik, puuduv või piiratud konto/Auth, detail, profiili null-ümbris, otsing, filtrid, kursorid, blokeerimine/peitmine, aegumine, õigused ja kataloogitriiv. Tegelik kaitstud apply, COMMIT-järgne kviitung ning eraldi verify läbisid; katkine tehing ja vale eelseis peatusid. 19 sünteetilise relatsiooni sõrmejälg säilis ja klaster peatati. Kõik 180 sisendit säilisid katse ajal; kaks genereeritud metaandmefaili finaliseeriti hiljem ning käiguaegsed koopiad on alles. Maci live-kataloog vajab eraldi värsket vastavust.

33 vana/uue võrdlusjuhtu, 198 ajastatud RPC-kutset ja 75 eraldi valitud päringuplaani. Katses kasvas 24 tööd 500 sobiva tööni ning lisati 5000 kõrvalist kontot/tööd, sh 2500 ettevõtet. Ühe kliendi muutumatutel katseandmetel olid kõik vastuseväljad võrdsed peale iga päringu read_at aja; see ei olnud üks jagatud MVCC snapshot. 5500 tööga filtrita otsing tegi 25 konto kontrolli (mediaan 13.41 → 15.57 ms), filtreeritud otsing 500 (31.21 → 79.99 ms) ja 200 tööga profiil 201 (19.75 → 36.00 ms); profiili limit=1 tegi samuti 201 kontrolli. Konto/Auth ning ettevõtte omaniku lugemine kasutas PK-indekseid. Filtrita otsing kasutas avaldamise kursoriindeksit; filtreeritud/profiili kandidaatide töö vajab eraldi optimeerimist. Kolm kordust, üks klient ja sünteetiline andmestik ei kinnita Productioni latentsust, RPC eelarvet ega samaaegset suurt mahtu. Varasem teenuste mahu piir säilib.

Üks uus täielik Next.js 16.4.6 / TypeScript 5.9.3 build läbis 34.77 sekundiga eraldi tühja build-kaustaga. Kõik 765 sisendit säilisid; valmis tööotsingu, töö üksikvaate ja avaliku profiili väljundid. Kasutati lukufaili täpseid olemasolevaid sõltuvusi ja inertseid lokaalseid seadeid. Maci build ning Verceli avaldamine on järgmised eraldi tõendid.

29/29 uut uuendaja kontrolljuhtu läbisid 36.672 sekundiga; 46 külmutatud sisendit säilisid. Päris ajutine Git-hoidla/bare-remote ning piiratud oma alamprotsessid kontrollisid järjestust ja peatumist. Runtime-proov, CLI, SQL- ja build-vastused olid selles runneri katses sünteetilised. Seitse jagatud helperit jäid baiditäpseks. Kadunud SQL kinnituse järel tuvastatud järelseis ei luba commit/push’i ega automaatset korduskirjutust.

Üks selle versiooni kohaliku Chromiumi käivituskatse peatus enne lehe loomist: socket() failed: Operation not permitted. Brauseriväiteid 0; päris kontosid ei kasutatud. Käivitust ei korratud lisalippude või teise ligipääsuteega. Tegelik veebikontroll jääb pärast sama uue commit’i Ready / Production tulemust kasutaja Macis teha.

Maci rakendus, üks SQL tehing, commit/push ning sama versiooni Ready ja tegelik kasutuskontroll on ootel. Kadunud SQL kinnitust ei asenda ainult järelseisu vastavus: uus uuendaja peatub enne commit/push’i. Juhis: docs/continuity/HOSTED_PORTAL.md. Arhitektuur: docs/architecture/account-job-read-fence-v1.md. SMTP paus ning konto tervik → esiletõstmine → reklaamid järjekord säilivad.


## 24.11.2026 — töökuulutuste konto kontroll e336a5b vastu võetud; Uudiste prioriteet

Vastu võetud alus on e336a5b9d02845c688def778babeac0f1e3fec95, puu
7734a70aa174b25b2ce5cc85aca3c0fa4e628624, 2253 jälgitavat faili. Maci
raport kinnitab 12/12 testi, Next.js 16.4.6 build’i, ühte kahe funktsiooni
SQL rakendamist koos COMMIT-järgse kinnituse ja eraldi verify-ga ning
commit/push’i. Sama commit on kasutaja pildil Ready / Production.

Pildid näitavad ettevõtte Milline Vedu tööpakkumist „Muruniiduki operaator”
otsingus, üksikvaates ja avalikul profiilil. Vaataja on Taivo Garaaž.
Kasutaja teatel pole praegu aktiivset eraisiku töökuulutust: see veebijuht
on kontrollimata, selle jaoks uut sisu ei nõuta. Pilte ei laiendata kontakti,
anonüümse jagamise, järgmise lehe ega konto sulgemise kontrolliks.

jobs_private.visible_to_viewer ja get_public_profile_jobs_v1 arvestavad
kanoonilise omaniku konto kättesaadavust sama account_is_available allika
kaudu. Otsingu/detaili/poliitika/kontakti/omaniku halduse lepingud säilivad.
Konto- ja sisuridu ei muudetud; sulgemist, taastamist ega lõppkustutamist
ei aktiveeritud. E-posti paus ja senised avamiseelsed tingimused säilivad.

Kasutaja 24.11 täpsustus: Uudised koondab tema jälgimisnimekirja lisatud
poodide/profiilide uusi kuulutusi ja teateid ning on üks portaali põhilisi
naasmise põhjuseid. Uuendatud tööjärg on kontoelutsükli tervik → Uudised →
kuulutuste esiletõstmine → reklaamid. Uudised on tavapärane põhiosalus.

Lähtekoodi audit: V2 news-link viib /v2 avalehele, profiili Jälgi nupp ei
salvesta jälgimist ja kaks Viimased teated kirjet on staatilised näited.
V1 /feed ning store_follows alus on olemas, kuid vanad päringud, õigused
ja konto kättesaadavus vajavad enne taaskasutust eraldi kontrolli. Uus V2
voog peab olema serveris piiratud, indekseeritud ja cursor-lehitsetav;
kogu jälgimisnimekirja brauserisse lugemine ei ole selle lähtealus.

Järgmise kontoetapi täpne piir on account-next-after-job-read-20261124.md-s.
Uudiste allikapõhine kavand ja pinnid on followed-news-plan-20261124 failides.
Need on auditid ja kavand, mitte uued kasutusele võetud funktsioonid.

Varasemad sünteetiliste töö-/teenusepäringute jõudluse piirid säilivad;
toimiva väikese kasutustee põhjal ei kinnitata suurt samaaegset koormust.
Täpsed tõendid ja nende piirid on account-job-read-accepted-20261124.md-s.
Vastuvõtul teste, build’i, SQL-i ega uuendajat ei korratud. Dokumendid on
eraldi ette valmistatud järgmise sisulise koodipaketi jaoks; pärast e336a5b
pole neid Maci kirjutatud ega commit/push tehtud. Vanu pakette ei muudeta.


## 24.11.2026 — suhtluse kontoõiguse eelseis ja Uudiste koondplokid

- Tootmise vastu võetud alus jääb e336a5b9d02845c688def778babeac0f1e3fec95.
- Valmis on eraldi ainult lugemise pakett selqiro-suhtluse-konto-kontroll-20261124;
  üks kitsas metadata päring, range parser, eelneva originaalraporti read-only lukk,
  aluspuu/indexi enne-pärast võrdlus ja unikaalne saadetav raport. Live-raport ootel.
- Kontakti/saatmise õiguste SQL-i veel ei muudeta ega konto sulgemist aktiveerita.
- Uudiste ettepanek: üks profiil ühe valitud perioodi plokis, kuni 4 kuulutuse
  eelvaadet ning Vaata kõiki sama perioodi kogu. Uus teade jääb eraldi nähtavale.
  7 päeva pakutav algvaade ei peida ajalugu jäädavalt; vanemad perioodid avanevad.
  Uued lisamised ei nihuta vaadet ise ning 4 eelvaadet ei märgi kõiki kirjeid loetuks.
- Uudiste kood pole paigaldatud. Järjekord: konto elutsükkel → Uudised →
  esiletõstmine → reklaamid. Varasemad paketid, raportid ja tootmise allikas säilivad.


## 24.11.2026 — suhtluse diagnostika peatumine ja v2 parandus

- V1 kontroll peatus kell 18:17:14.685: CLI_EXECUTION_FAILED; üks päring, exit 1.
- Enne päringut vastasid e336 aluspuu/index/remote ning olemasolev CLI/projekt;
  eelmise eduka originaalraporti säilimine kinnitati. Kataloogi ega järelkontrolli tulemust ei saadud.
- Leiti ja korrati eraldatud PostgreSQL-is WHEN NEW tingimuse pg_get_expr viga.
  V2 kasutab tingimuspuu DB-sisest räsi, piiratud veaklassifikatsiooni ja vea järel allikakontrolli.
- Uus ainus käivitatav pakett: selqiro-suhtluse-konto-kontrolli-parandus-20261124. Maci/live-tulemus on ootel.
- Vana vea täpne serveriteade puudub; kohalik reproduktsioon ei asenda puuduvat live-tõendit.
- Tootmise alus, varasemad paketid ja raportid säilivad. Konto sulgemine ja Uudised pole aktiveeritud.
- Uudiste nelja eelvaate kavand ning tööjärg konto → Uudised → esiletõstmine → reklaamid säilivad.


## 24.11.2026 — suhtluse metaandmed vastu võetud; kirjutuste konto piir ette valmistatud

- Parandatud diagnostika lõppes kell 18:45:39.383 edukalt: üks päring, 29 lõpetatud käsku, sama e336 allikas/index enne ja pärast.
- 20 täpset funktsioonikeha, konfiguratsioonid ja õigused sobitati olemasoleva koodiga. Varasemad diagnostikad on lõpetatud ajalugu.
- Uus eraldatud moodul: 4 kontakti + 2 saatmist + vana sõnumi INSERT-kaitse ning üks uus privaatne konto paari kontroll.
- Olemasolevad korduskviitungid ja ajaloo osalus säilivad; shared actor/peer ja fotoreserveerimine jäävad samaks.
- Konto active-only mudel säilib. Sulgemist, taastamist, lõppkustutamist ega e-posti aktiveerimist ei tehta.
- Ettevalmistuse kontrollid läbitud; Maci kirjutus/commit/push, Verceli tulemus ja kasutaja veebikontroll on ootel.
- Ainus järgmine pakett: selqiro-suhtluse-konto-olek-20261124. Uudiste nelja eelvaate kavand ja tööjärg konto → Uudised → esiletõstmine → reklaamid säilivad.


## 24.11.2026 — sõnumite uuendus vastu võetud; vestluste ja manuste piir ette valmistatud

- Vastu võetud commit 8b7db90, 2305 faili: üks SQL rakendamine ja eraldi järelkontroll, üks värske Maci build, commit/push kontrollitud.
- Verceli kasutajapilt: Ready / Production. Kasutaja: „sõnumid on testimisel korras”. Täpsemaid testisamme sellest ei tuletata.
- Järgmine koondatud moodul: vanema vestluse/osalise struktuurikirjutus ning foto reserveerimine, üleslaadimisloa kordus, valmisoleku kinnitus ja messages-bucketi uute kirjutuste piir.
- Enne DDL-i kontrollitakse värskelt täpseid vajalikke metaandmeid; eraldi diagnostika kordamist ei paluta. Konto active-only alus ja olemasolev ajalugu säilivad.
- Ettevalmistuse sihitud kontrollid on tehtud; uue paketi Maci rakendamine, Verceli tulemus ja pildiga sõnumi kasutuskontroll on ootel.
- Uus pakett: selqiro-vestluste-ja-manuste-konto-olek-20261124. E-posti töö jääb selqiro.com kasutuselevõtu juurde; konto → Uudised → esiletõstmine → reklaamid.


## 24.11.2026 — vestlused ja pildimanused vastu võetud; pakkumise teadlik jagamine

- Vastu võetud commit 908a457, 2335 faili. Tagastatud raport kinnitab ühe värske Maci buildi, ühe SQL rakendamise, eraldi järelkontrolli ja kontrollitud commit/push-i.
- Kasutaja Verceli pilt: sama commit Ready / Production. Kasutaja kinnitas teksti ja piltide kohaletoimetamist.
- Kasutaja lõplik otsus: iga teadlik pakkumise juurest kontakti avamine lisab eemaldatava kaardi järgmisele sõnumile, ka sama pakkumise uuesti avamisel. Tavakuulutus, hobusekuulutus, teenus ja töö kasutavad sama loogikat.
- Pärast kinnitatud saatmist järgmised tekstid, pildid ja vastused kaarti automaatselt ei korda. Päis tuleb viimati tegelikult jagatud kaardist. Eraldi Lisa link uuesti valikut ei lisata.
- Uue muudatuse sihitud kohalikud kontrollid on seotud ettevalmistustõenditega. Uue paketi Maci rakendamine, Verceli tulemus ja tegelik nelja pakkumisliigi kontroll on ootel.
- Pakett: selqiro-sonumite-pakkumise-link-20261124. Konto active-only alus ja varasem ajalugu säilivad. Kontoelutsükkel → Uudised → esiletõstmine → reklaamid.


## 01.12.2026 — ASUKOHT-2 8ff6207 paigaldatud; PAKKUMISED-UX-1 ettevalmistus

- Tegelik Maci jätkuraport selqiro-pakkumiste-asukoha-jatk-20261201-raport-20261201-124001-d2c0ca0bdab3.json on 2 049 800 baiti; SHA256 8f428058f606f3ef4dbb5d38a0212a9a0df9a5299ef34a8b2f4961eab069f8ba. 01.12 kell 12.40.01 Tallinn: complete, üks SQL rakendamine koos pärast-COMMIT ACK-i ja sõltumatu verify-ga, commit 8ff620783c73a57d48eb9631282a2d00c140b605 ning push verified. Rakendusteste/build’i jätk ei korranud, vaid kontrollis säilinud tõendeid; uus üleandmiskontroll läbis. Vana STOP, diagnostika ja 9b338fa aadressivaliku vastuvõtt jäävad ajalooks.
- Kasutaja Verceli pilt kinnitab sama 8ff6207 Ready / Production olekut. Mersu pakkumise Esna ja profiili Paide on eraldi; järgmise uue mustandi Paide eeltäide on kavandatud käitumine. Kolme vormi vastuvõtt on osaline: teenuse väljad olid Milline Vedu all lukus, Taivo Garaaz all oli teenus avalikus otsingus, kuid järgnev omanikuvaade teatas lugemisveast; profiili algkoha päring ebaõnnestus; töövorm vajas refresh’i. Pildid ei sisalda täpset võrgu/SQL veakoodi.
- Uus parandus koondab kuus seotud teemat: tavakuulutuse valuuta meeldejätmine; kuulutuste, teenuste ja töö avalikus otsingus 30 kirje lisandumine umbes 25. kaardini jõudmisel; kategooria lisaväljade muutmine ja kõigi lubatud avalike detailide kuvamine; kuulutuse oma salvestatud koha muutmine; teenuse taastamise ja kinnitatud salvestamise järgse lugemise selgitus; töö/algkoha piiratud lugemise taastumine. Valuuta eelistus on sama brauseri kasutaja+aktiivse profiili kaupa. Profiili põhiasukoha eeltäide ning käsitsi valiku, taastatud mustandi ja poolelioleva käsu ülimuslikkus säilivad.
- Lähtekoodist kinnitatud vead: detailide avaliku laiendatud vaate 12 rea kärpimine, puuduv omaniku lisaväljade/koha muutmisosa, pika teenusevormi all peidus taastamistegevused ja kinnitatud published-tulemusele järgnenud lugemistõrke üldine salvestusvea teade. Ajutist 55P03 lugemist katavad piiratud kordused, kuid seda ei nimetata kasutaja vea tõestatud põhjuseks. Kirjutusi ei korrata selle mehhanismiga; õiguskontrolli ega rangeid parsereid ei nõrgendata.
- Uus listing-details-location-v1 lisab kitsa omaniku detaili/koha lugemise ja salvestuse, kogu säilinud detaili ning kohaseose räsi võrdluse ja muudetud võtmete plaastri. Tundmatud või muutmata vanad väärtused, profiil ning avaldamise/piltide kviitungid säilivad. Kahe teadlikult mitteavaliku loomise välja avalikku lubatud loetellu ei lisata. Otsingud säilitavad serveri filtrid, konto piirid ja järjestuse; omaniku/profiili tööloendid jäävad seniseks.
- Lõplik ühine komplekt läbis **802/802 rakendustesti** (39 faili, 0 ebaõnnestunud, vahele jäetud või katkestatud testi). PostgreSQL 17.6 kontrollides läbis **12/12 käitumisjuhtu ja 12/12 paigaldusümbrise juhtu**; sõltumatu SQL-kinnituse parseri ülevaatus läbis 22/22 juhtu. Uuendaja isoleeritud guard-komplekt läbis **33/33 kontrolli**. Native katsete kohalik fixture ei esinda kogu hosted-andmebaasi. Muutmata tarnitav eelseisupäring lükkab selle puuduliku fixture’i tagasi; edukates ümbrisejuhtudes asendati ainult eelseisu projektsioon mälus. Uut SQL-i tootmises ei käivitatud.
- Lõplik Next.js 16.4.6 build lõpetas koodiga 0 ja sisaldab 14 nõutud route’i. Paketi `proof/app/gates.json` seob täpsed testikäsud, logid ja 2127 rakenduse/testi/SQL/config-faili räsi: enne ja pärast lõplikku koondkäiku olid sisendid samad. Dokumentatsioon finaliseeriti tulemuste järgi eraldi. Paketi kausta ja ZIP-i tervikluse tulemus esitatakse väljastamise kontrolliraportis. Esimese build’i välise node_modules sümbollingi piirang lahendati sama olemasoleva sõltuvuspuu kopeerimisega; sõltuvusi ei paigaldatud.
- Teenuse/töö päris React StrictMode’i brauserifixture’i bundle kompileerus, kuid Chromiumi binaar puudub ja ametlik allalaadimine peatus 403-ga. Uue katse tulemus BLOCKED, 0 kasutusjuhtu; browser PASS-i, visuaalset või tootmise kontrolli ei väideta. Otsingu fixture’i käivitamine on samal põhjusel blokeeritud. SSR/hook’i katsed ei asenda päris brauserit.
- Uus pakett selqiro-pakkumiste-parandused-20261201 kasutab 8ff6207 baasi ja eraldi offer-forms-20261201 päevikut. Üks uuenda.py --publish käik kontrollib allikaid/raporteid/sõltuvusi, teeb sihitud kontrollid ja värske build’i ning rakendab ühe uue SQL tehingu enne kinnitatud commit/push-i. Uue raporti täpne privaatne koopia ilmub Downloads-kausta ja Finderisse. Vana jatka.py käsku ega varasemaid paigaldajaid ei korrata.
- Uut parandust, SQL-i, commit/push-i ega deployment’i pole kasutaja Macis/tootmises tehtud. CURRENT_STATE, genereeritud üleandmine, uus OFFER_FORMS_INSTALL_20261201.et.md ja offer-forms-ux-20261201.md eristavad paigaldatud alust, ettevalmistust ja päris kasutustee vastuvõttu. ASUKOHT-3/4 ja konto kustutamise tervik jäävad oma järjekorda; vanad ajaloo-/release-failid säilivad.


<!-- SELQIRO_ACCEPTED_SPEED_SCOPE_20261205 -->
## 05.12.2026 — lehe avanemise kiirus, lihtne konto ning vana testsisu piir

- Kasutaja täpsustas: 10–15 s viivitus puudutab Kuulutuste menüü/loendi avanemist. Kiirus on praeguse etapi esmane eesmärk. Üle 8 MiB vastuse korduv ligi 3,1 MB data:-avatar tuleb eemaldada avaliku kuulutuse projektsioonist; profiili originaal säilib. Täpne tööjärg on CURRENT_STATE.json.
- Kasutaja kinnitas ligikaudu 5 minuti avaliku kuvapildi ja 60 sekundi avaliku otsingu/detaili vahemälusihid. Need pole täpsed SLA-d ega selle otsusega juba rakendatud. Eraandmed/omanikuvaated jäävad eraldi; vanade otseavalike URL-ide ja väliste otsingumootorite kadumist sama ajaga ei lubata.
- Uus tavakonto valib eraisiku VÕI ettevõtte. Ainult kasutaja olemasoleval testkontol on Taivo Garaazi eraisiku ja Milline Vedu ettevõtte identiteet. Ettevõtte liikmete/rollide/omandi üleandmise iseteenindust avamisse ei lisata. Ettevõte otsustab ise konto haldamise; serveri autentitud omanikukontroll säilib.
- Kasutaja soovib kaaluda kolme oma konto vanade V1 testkuulutuste kõrvaldamist; V1 haldust ei kohandata vaikimisi V2-ks. V2 avaldamiskviitungi puudumine ja vanus üksi ei tõenda kustutusvalikut. Enne lõplikku eemaldamist on vajalik täpne omaniku-/ID-/faililoend, jagatud kasutuse ja sõltuvuste kontroll ning konkreetse valiku kinnitus. Kontod, profiilid, praegused V2 pakkumised, kümne fotoga teenus, tööd, sõnumid ja päevikud säilivad.
- Tavakuulutuste ost/müük, sobivates kategooriates rent ning tasuta üleandmine on järgmine eraldi arendus. Kategooria ja kuulutuse eesmärk jäävad eraldi; olemasolevate kirjete tähendust ei oletata. Hobuste senised viis liiki ja turupiir säilivad. Suurkoormuse suutlikkus vajab eraldi tõendit.


<!-- SELQIRO_PUBLIC_MEDIA_ACCOUNT_FENCE_DECISION_20261205 -->
## 05.12.2026 — avaliku pildi konto kontroll ja CDN jäävad eri kihtidesse

Kasutaja kinnitas konto saadavuse ja avalike pildiseoste kitsast ühtlustamist.
Kontoreegel jääb olemasolevasse account_lifecycle_private.account_is_available
funktsiooni. Eraisiku puhul kasutatakse identities.user_id, ettevõttel
business_accounts.owner_user_id. Faili ajalooline üleslaadija ei ole ettevõtte
praeguse konto saadavuse asendus. Liikmelisust ega üleandmise iseteenindust ei lisata.

Praegune 300 s CDN-poliitika säilib. Uus kandidaat kontrollib origin’is kolme
hallatud pildiliigi avalikku haru; omaniku haru ja pildipäritolu jäävad samaks.
Umbes viieminutilist kompromissi ei esitata täpse üleilmse kustutamise SLA-na.
SQL-kataloog, kohalik build, kinnitatud tehing, Git-push ja Vercel on eraldi tõendid.
Valmistatud SQL on enne rakendamist seotud värske tegeliku kataloogiga;
ebaselget kirjutust automaatselt ei korrata. Konto sulgemine ja vana V1 testsisu
kõrvaldamine jäävad eraldi. Selle paketi tegelik rakendamine on veel kinnitamata.


<!-- SELQIRO_PUBLIC_MEDIA_ACCOUNT_EXPECTATION_CORRECTION_20261205 -->
## 05.12.2026 — täpne lähteolek ja r2 diagnostika

Esimene konto-pildi pakett peatus enne rakendamist. Selle oodatud require_actor
ACL-ist puudus varasem contact_writer grant; r2 parandab ootust, õigusi juurde
ei anta. Tegelik eelkontroll jääb kohustuslikuks. Koondvea tõttu ei järeldata,
et teadaolev ettevalmistuse viga oli ainus pilveerinevus. Üksikasjalik lugemisraport
ei anna luba tundmatu funktsiooni, õiguse ega skeemi automaatseks omaksvõtuks.
Väljastatud r1 pakett ja jooksupäevikud säilivad muutmata. Uus r2 rakendus pole
ettevalmistuse hetkel tehtud; lähtuda tuleb selle sama jooksu raportist.


## 05.12.2026 — üks praegune V2 leping

Kasutaja on ainus testija ja lubas V1 lehe ning vanade brauseriversioonide toe kõrvale jätta. Uued tehinguliigi võimalused kasutavad üht V2 lepingut, mitte kahte paralleelset kuvamisrada. Funktsiooninime `_v1` ei käsitleta eemaldamisalusena: enne kontrollitakse praegusi V2 kasutajaid. Olemasoleva sisu, fotode, kontode või päevikute kustutusluba sellest ei tulene. Salvestatud muutumatute avaldamiskäskude ning ajalooliste sõnumikaartide terviklus säilib.

Üldkuulutuse tehinguliik on hinnast ja esemekategooriast eraldi. Uus kuulutus vajab selget valikut: müük, ost, tasuta üleandmine või sobiva kategooria rent. Vana kirje teadmata liiki ei tuletata pealkirjast ega hinnast. Ost näitab eelarvet; fikseeritud rent näitab perioodi. Liigi ja hinna muutmine kasutab ühist tehingut ning mõlema versioonikontrolli.

Kataloog kinnitas listings/listing_images laia avaliku SELECT-õiguse. V2 poe-rubriikide muutmisel on veel listings-otseSELECT. Selle asendamine piiratud RPC-ga ja avalike otseteede sulgemine on eraldi konkreetne turvatöö, mitte selle tehinguliigi funktsiooni tõendatud kõrvalmõju.


## 08.12.2026 — hobuse fotode ettevalmistus ja serveri kinnitamine

c7d6496 tegelik Maci paigaldus (186/186 testi, build, commit/push), sama
commit'i Ready / Production ning hobuse telefoni 67,0664 s ja arvuti
70,2174 s mõõtmised on vastu võetud. Kasutaja tellis töökindlust säilitava
kiirenduse. Uus kandidaat valib ainult hosted hobuse jaoks kolm olemasolevat
serveri optimeeritud haru ning lisab hobuse loomise fotode kohaliku
ettevalmistuse vormi täitmise ajal. Räsid, õigused, EE/poliitika, piltide
järjekord, katkestusest taastamine ja lõplik tagasilugemine säilivad.

Loomise režiimide vahetamine vajab ühte aktiivset kohalikku pilditöötlust
ja aegunud järjekorra tulemuste kõrvalejätmist. Enne Avalda ei lisandu
serverisse saatmist. Uuendaja nõuab kaht värsket täpset ainult lugemise DB
kontrolli; SQL-i rakendamisi on 0. Uue paketi tegelik Maci/Productioni jooks
ja mõõdetud kiirusevõit on ootel. Väljastamine nõuab lõpliku lähtepuu teste,
eraldi PostgreSQL-i kontrolli, handoff'i, build'i ja pakiraamistiku tõendit.

Praegune seis ja üks järgmine tegevus: docs/continuity/CURRENT_STATE.json.
Ulatus: docs/architecture/horse-publication-performance-20261208.md.
Käsk: docs/continuity/HOSTED_PORTAL.md. Lõpetatud uuendajaid ei korrata.


## 08.12.2026 — hobuse järgmise kuulutuse alustamine ja asukoha eeltäide

Kiirenduse 72cc75c tegelik Maci jooks läbis 293 testi, handoff'i ja build'i;
commit/push ning puhas main on raportist vastu võetud. Telefonis mõõdeti
55,2253 s varasema 67,0664 s asemel; arvutis 55,9003 s varasema 70,2174 s
asemel. Kõik kümme pilti olid klõpsuhetkel valmis. Need on üksikkatsed;
telefoni piltide kinnitamine jäi ligikaudu 31,6 sekundile. Uut sama commit'i
Ready / Production kuvatõmmist selles lisade komplektis ei olnud.

Kasutaja leidis, et taastatud avaldamistulemus lukustas hobusevormi, kuid
Lisa järgmine kuulutus oli pika vormi all. Uus kasutusparandus toob tulemuse
ja taastamise paneeli vormi ette, peidab lukustatud hobuseväljad ja teeb
järgmise kuulutuse alustamise peamiseks tegevuseks. Eduka täpse reset-järel
liigub fookus vormi algusse. Ebaselget/pooleliolevat päevikut ei nullita.

Uue hobusevormi asula/piirkonna eeltäide tuleb ainult aktiivse profiili
salvestatud Eesti asukohast. See on muudetav; hobuse tegeliku asukoha ja
otsingu soovitud piirkonna tähendus säilib. Käsitsi valik või tühjendus,
taastatud käsk, omaniku muutmine ja konto/režiimi vahetus on ülimuslikud.
Täpset aadressi ega GPS-koordinaate üle ei võeta. Uus valikuline lugemistee
kasutab olemasolevat omaniku RPC-d; SQL-i ega avaldamislepingut ei muudeta.

Uus pakett: selqiro-hobuse-vormi-parandus-20261208. Uuendaja ei tee DB/Storage
toiminguid. Praegune seis ja üks järgmine tegevus on CURRENT_STATE.json;
käsk on HOSTED_PORTAL.md. Väljastamine nõuab täpse lõpliku lähtepuu teste,
värsket build'i ja paketi kontrolli. Vana kiirenduse uuendajat ei korrata.


## 08.12.2026 — töökuulutuse töökindlus

f1223b8 hobusevormi Maci käivitus (174 testi, handoff/build, commit/push),
matching Ready / Production ja asukoha eeltäite kasutajakinnitus on vastu
võetud. Töökuulutuse lisamise aega kasutaja soovil ei mõõdeta.

Töö tegeliku sessiooni/SDK juhitud katses reprodutseeriti katkestamist
eirava RPC ja HTTP-vastusevoo tõttu lõputu writing/checking. Uus kitsas
muudatus lõpetab kohaliku ootamise, jätab tulemuse tundmatuks ning säilitab
sama käsu ja võtme tulemuse kontrolliks. Automaatset kirjutamise kordust,
SQL-i muudatust ega normaalvoo lisapäringut ei lisata. Kahekordne vajutus,
profiili vahetus, mustandi taastamine ja kohe leitav järgmise töökuulutuse
tegevus säilitavad senised kaitsed.

Täpsed piirid ja testitõendid: docs/architecture/job-publication-reliability-20261208.md.
Praegune seis: docs/continuity/CURRENT_STATE.json. Üks uus Maci käsk:
docs/continuity/HOSTED_PORTAL.md. Pakett selqiro-too-tookindlus-20261208;
selle uus Maci/Productioni jooks on kohaliku ettevalmistuse järel ootel.


## 09.12.2026 — V1 toe lõpetamine ja testisisu säilitamise otsus

Kasutaja kinnitas, et esimese V1 Selqiro versiooni alleshoidmine ei ole vajalik.
Kõik senised sõnumid, pildid ja kuulutused on tehtud testimiseks; nende säilitamine
ei ole enam nõue. See kuupäevastatud otsus asendab varasemad vastupidised
testisisu säilitamise ja täiendava kustutuskinnituse nõuded. Eesmärk on töökindel
ja turvaline V2. See ei nõua toimiva V2 konto/Auth/identiteedi vundamendi kustutamist.

Käesolev kandidaat sulgeb V1 lehed, navigeerimise ning valitud vanad
sõnumi/pildi otseõigused. Jagatud V2 API-d ja andmebaasifunktsioonid säilivad.
Funktsiooni nimes olev v1 ei tõenda kuulumist vanasse kasutajaliidesesse.
Vana testsisu füüsiline koristamine ja avalike koopiate aegumine on eraldi
tegevused, mitte selle sulgemise tõend. Lõpetatud d80f92e uuendajat ei korrata.

Praegune seis: docs/continuity/CURRENT_STATE.json.
Täpne ulatus: docs/architecture/legacy-v1-retirement-20261209.md.


## 09.12.2026 — V1 vastuvõtt, meedia taastamine ja profiili järgmise etapi piir

V1 sulgemise 88f5518 on raporti ja matching Ready / Production alusel vastu
võetud; kasutaja kinnitas login/avatar/cover ja sõnumifoto mõlemad suunad.
Kasutaja palus enne uue profiilisisu arendust lõpetada poolelioleva
töökindluse töö. Meedia tähtaeg on kohaliku ootamise piir, mitte tõend
kaugkirjutuse tühistamisest. Varasem ebaselge sama võtmega katse säilib
ka hilisema kindla keeldumise järel; automaatset kirjutuse kordust ei lisata.

Kasutaja pakkus aruteluks valikulist tutvustust või piltidega kiirinfot ja
varasemate teadete vaatamist. Need ei ole veel rakendatud ega lõplik
Tootenäidiste ümberkorralduse otsus. Tootenäidised on päris kirjed; avaliku
profiili kiirteate ja viimaste teadete näidistekstid on neist eraldi.
Tulevane Uudised koondab ainult jälgitavate profiilide sisu serveris
piiratud lehekülgedena. Esmalt kinnitada uus meedia/profiili töökindluse
pakett; hilisem tutvustuse või teadete lisamine ei tohi varjatult tõsta
privaatseid andmeid avalikuks ega käsitleda iga muutmist uue uudisena.

Praegune seis: docs/continuity/CURRENT_STATE.json.
Ulatus: docs/architecture/media-profile-reliability-20261209.md.


## 09.12.2026 — peatunud meedia/profiili töö säilitamine ja täpne jätk

Kell 14.17 Tallinn peatunud tegelik jooks paigaldas 46 faili ning läbis
161 testi, handoff’i ja build’i, kuid SQL-i eelkontroll andis HTTP 400.
SQL-i rakendamisi oli 0; index jäi muutmata, stage/commit/push puuduvad.
58 kontrolliga vastu võetud raport ei sisalda SQLSTATE’i ega algset
veateksti. Lokaalselt korratud aegunud abifunktsiooni räsi ei esitata
seetõttu konkreetse live-vea kindla diagnoosina.

V1 88f5518 vastuvõtt ja kasutaja viis õnnestunud meediaga kasutusteed
säilivad. Jätkupakett ei korda lõpetatud V1 sulgemist ega kirjuta vana
meediaparanduse päevikut ümber. Õnnestunud rakenduse/build’i tõendi
kasutamine nõuab selle sisendite ja artefaktide uut vastavuskontrolli;
parandatud SQL saab eraldi värske tõendi. Ainult täpne vastu võetud
hilisem slot_asset-määratlus on lubatud, tundmatu olek peatab jätkamise.

Üks järgmine käsk on HOSTED_PORTAL.md-s: uue
selqiro-v2-piltide-ja-profiili-jatk-20261209 paketi jatka.py --publish.
Esmalt kinnitada selle tulemus ja Garaaz avalikud kuulutused. Tutvustus,
piltidega teated ja Uudised jäävad järgmise etapi aruteluks.
