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
## 11.11.2026 — teenuse rubriigiseos ja sisuga avalikud filtrid

Uus lisanduv teenuste seostetabel hoiab kanoonilist services UUID-d; sama poe
rubriigipuu jääb üheks andmeallikaks. Omaniku lugemine/kirjutamine kontrollib
salvestatud aktiivset identiteeti, eraisiku omanikku või aktiivset äriliiget,
teenust ja kogu valitud rubriigikomplekti andmebaasis. Eraldi kliendisalvestus
säilitab põhivormi ja fotode töö; teadmata tulemus vajab lugemisega lepitamist.

Profiili teenuste uus v2 lugeja filtreerib enne koguarvu ja lehekülge.
Kontekstipõhine avalik rubriigilugeja arvestab kogu nähtavat teenuste või
tava-/hobusekuulutuste jaotist ning lisab vajalikud ülemrubriigid. Omaniku
haldus näitab jätkuvalt kõiki rubriike. Vanad teenuste v1 ja marketplace v1/v2
SQL-lepingud säilivad; tähtaega ega püsivat teenuste arvupiiri ei lisata.

Leping: `docs/architecture/service-store-category-assignment-v1.md`.
Eraldi järgmiste võimete otsused — 365-päevane teenus, ühekuune tööpakkumine,
vaataja ajutine peitmine ning profiilist algavad tööpakkumised — on failis
`docs/architecture/public-discovery-controls-v1.md`. Nende kirjeldus ei tõenda
rakendamist. Tegelik ettevalmistuse/Maci/SQL-i/veebi piir on CURRENT_STATE-is.

Allpool säilivad kuupäevaga varasemad tõendid muutmata.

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
## 10.11.2026 — PREPARED: identiteediga seotud poe rubriikide haldus

Integreeritud Minu ala ettevalmistatud haldus kasutab väikseid entity-API,
valideerimise, editori/hook'i ja UI mooduleid ning uut
`manage_my_store_category_v1` RPC-d. Üks tõeallikas jääb olemasolevaks
`store_categories` tabeliks; kuulutuse seostamise olemasolev leping jääb eraldi.
UI toetab ülemrubriigi ja otsese alamrubriigi loomist, ümbernimetamist ning
kinnitatud lasteta rubriigi eemaldamist. Kuulutuse, foto ja sisu kustutamist see
ei algata. Inglise põhikeel/varukeel ja eesti keel kasutavad ühist sõnastikku.

Iga päring kannab kinnitatud aktori tokenit; server kontrollib oodatud kasutajat,
salvestatud aktiivset identiteeti ning eraomaniku või aktiivse äriliikme õigust.
Stabiilne loomise UUID, nime/parent'i võrdlus ja täpne vastusekuju piiravad vana
vormi kirjutust. Teadmata tulemus nõuab lugemisel põhinevat kontrolli, automaatset
korduskirjutust ei tehta. Focus-kontroll säilitab vormi, tegelik identiteedivahetus
lõpetab vana ulatuse. Vana otsese `listing_store_categories` kirjutuse RLS-i piir
ja fotode elutsükli avaliku avamise tööd säilivad eraldi.

Leping: `docs/architecture/store-category-management-v1.md`. Kohalikud tõendid ja
rakendamise piir: `docs/continuity/STORE_CATEGORY_MANAGEMENT_20261110.md`.
PREPARED ei tõenda Maci, päris SQL-i, commit/push'i ega Verceli uut seisu;
kuulutuse rubriigiseoste varasem kasutajavastuvõtt ei ole uue halduse vastuvõtt.
Praegune samm tuleb CURRENT_STATE.json-ist; allolev ajalugu ei ole käivitamisjuhis.

---

<!-- SELQIRO_SERVICE_PREFLIGHT_R2_20261108 -->
## 08.11.2026 — Teenuste r2 kontrollalus vastab tegelikule kataloogile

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
## 08.11.2026 — teenuse domeeni adapter ühisele avaldamisalusele

Hobuse vahetu muutmine ja järjestikune salvestamine on kasutaja katses vastu
võetud. Teenuste uus lähtekandidaat kasutab sama kasutusloogikat ja kontrollitud
salvestuse põhimõtteid: services/service_images UUID-d, aktiivne identiteet,
eeldatud revisjon, toimingu korduskasutus ja täpne lõpptulemuse lugemine.

Uus SQL asub ainult supabase/repairs/20261108_service_publication/ all.
Teenuse lisamine ei vaja eraldi mustandi avalikku sammu; olemasolevaid mustandeid
saab jätkata. Muutmine säilitab avaldatud/peatatud staatuse. Uus teenuse API,
hallatud fotode domeeni adapter, avalik otsing/detail/profiil ja tüübiga teenuse
vestluskontekst kasutavad olemasolevat kontot, andmebaasi ja sõnumeid.

Olemasolevad teenused ja legacy-fotod säilivad, listings varikoopiaid ei looda.
Teenustele ei lisata selles etapis aegumistähtaega. Kohalikud katsed ei asenda
Maci rakendamist ega live-vastuvõttu. Täpne leping on
architecture/service-publication-v1.md; praegune seis continuity/CURRENT_STATE.json.
Allpool olevad varasemad paigaldus- ja ootel-kirjed säilivad ajaloo jaoks.

---

<!-- SELQIRO_HORSE_EDIT_POLISH_20261108 -->
## 2026-11-08 — accepted horse lifecycle, saved confirmations and idle arrows

The user accepted the shared gallery, owner thumbnails/links, paused editing,
public visibility and separate 90-day renewal. The next scoped repair restores
3000-ms idle arrow hiding and references an original immutable factual
confirmation for edits of the same horse by the same confirming user.
Current policy acceptance stays independent. See
`docs/architecture/horse-confirmation-reuse-v1.md` and the single current
`docs/continuity/CURRENT_STATE.json`. New deployment remains pending; prior
accepted browser behavior does not establish a new Git commit or DB receipt.
The next updater verifies the parity success receipt and all 1226 source blobs,
including the independently checked capacity ancestor. Services follow with
canonical UUIDs and the same Publish / My Area Edit–Save interaction.

Earlier dated records below remain historical.

---

<!-- SELQIRO_UPLOAD_CAPACITY_PREFLIGHT_R2_20261108 -->
## 2026-11-08 — upload-capacity r2 corrects the preflight fixture

The returned capacity-v1 stop report preserves the accepted horse-r2 baseline
`main` `6bb4385` with 1165 source files. It stopped at `baseline_verified` with
`DATABASE_PRECONDITIONS_NOT_MATCHED`; SQL application, source replacement,
build, commit and push had not started. No new installation or Ready is claimed.

The capacity guard includes all functions in the retained private schemas.
Its local fixture omitted seventeen previously released private functions.
Restoring their exact retained definitions and original owner/ACL statements
reproduces the observed `existing_functions=93b95bd4…` and
`dependencies=bd0d02ea…`; the absent-capability fingerprint remains `d043db1c…`.
The correction restores the fixture and regenerates the exact guards. It does
not narrow the checked function scope, accept unknown drift or broaden authority.

The five application runtime files and three capacity SQL modules are unchanged
from the initial candidate. Previous runtime/build evidence remains evidence of
those bytes; r2 fixture/installation/package checks are separately recorded.
Current package: `selqiro-uleslaadimise-ruum-20261108-r2.zip`.
Use the one current command in `docs/continuity/HOSTED_PORTAL.md`, then resume
the preserved two-photo horse request after the new commit reaches Ready.
Services retain canonical UUIDs and the shared Publish / My Area Edit–Save flow
next; jobs follow later. The several-hundred-listing goal and undecided permanent
limit remain unchanged. Earlier dated architecture records are preserved below.

---

<!-- SELQIRO_UPLOAD_CAPACITY_20261108 -->
## 2026-11-08 — transient upload capacity after successful horse r2

The returned read-only report confirms the successful horse r2 receipt and clean
`main` `6bb4385`, with 1165 source files. Its 259 MiB reservation total comprises
175 MiB pending published SOURCE and 84 MiB published WEB. Two new photos add
58 MiB; the old counter refused 317 MiB. The new shared transient counter excludes
canonical published WEB, so the same request checks at 233 MiB before cleanup.
The retained 300 MiB bound is unfinished-work protection, not a permanent account
allowance. The intended several-hundred-listing product limit remains undecided.

A service-only bounded SOURCE pass rechecks the current actor/identity and access
to the original actor's historical identity, then requires exact fresh Storage
absence plus durable recording. It never selects gallery WEB. Only an exact
capacity refusal and confirmed completion permit one identical prepare retry.
Committed responses schedule bounded work without changing their success result.
The separate 3-open/20-new-per-24-hour rollout guards remain; terminal cleanup
is not part of this repair. No new live installation or Ready is claimed.

67 new runtime tests, 198 relevant existing regressions, TypeScript and focused
ESLint passed. The synthetic-configuration build passed in 28.29 seconds.
Current contract: `docs/architecture/upload-capacity-v1.md`; evidence and next
acceptance: `docs/continuity/UPLOAD_CAPACITY_20261108.md` and
`docs/continuity/HOSTED_PORTAL.md`.
Services retain canonical UUIDs and get the same Publish / My Area Edit–Save
flow next; jobs follow later. Prior dated architecture records remain below.

---

<!-- SELQIRO_LISTING_PRIMARY_IMAGE_REPAIR_20261101 -->
## 2026-11-01 — Observed preflight stop; correct the baseline fixture

The actual Mac report for release
`55d3e168491cf62bf584fdac8f57a9704d308b901d8569e9d4656a0917864814`
records a successful read-only preflight command followed by a
`DATABASE_PRECONDITIONS_NOT_MATCHED` stop at `baseline_verified`.
Only `functions` and `final_writer_policies` failed; seven other guards passed.
The observed base was `b0a04fccbf354f0480a4b6eb8dd176b3c55383a8` at the run
started 2026-11-01 12:13:23 UTC. Database application had not started; build,
commit and push had not run. The report is actual hosted-read evidence, not
application or deployment evidence.

Two source-fixture errors explain the mismatch: broad `USING(true)` fixture
policies replaced the original identity-scoped final-writer policies, and the
fixture selected the earlier 20-core `final_receipt` rather than its later
30-multipart override. Rebuilding from the correct definitions produces the
exact dependency fingerprint observed in the report. The correction belongs
to the preflight/installation baseline and its tests; it does not broaden
production policies. The capability and `changes.sql` remain unchanged.

843 source files outside continuity/docs and the uninstalled SQL repair, plus
the installer runtime, are byte-identical to the prior candidate. Prior 85
model/client, 78 handler, 50 installer, browser, build and lint proofs are
retained, not rerun. Two new installer regressions pass in 0.592 seconds using
real temporary Git/local bare remotes and synthetic DB/build; they cover the
observed guard failure without apply intent and a corrected manifest beside
the old, byte-preserved stopped journal. Corrected PGlite 18 suites pass 26
runtime and 19 guarded-installation checks. The delivered old preflight
reproduces exactly the two false guards in the real report. Corrected guards
accept retained final definitions and reject the obsolete receipt,
unconditional policies and expanded role lists. The old 23 + 15 SQL results
remain historical fixture evidence. No native PostgreSQL 17 execution,
concurrent-session race or live application is established by these tests.

The repaired package has not been applied on the Mac; no new commit/push or
Vercel Ready has been observed. Current detail:
`docs/continuity/LISTING_PRIMARY_IMAGE_REPAIR_20261101.md`. Earlier architecture
and product scope records remain below, unchanged as history.

---

<!-- SELQIRO_LISTING_PRIMARY_IMAGE_20261101 -->
## 01.11.2026 — Managed gallery primary selection; locally verified candidate

The current increment selects a primary image from an existing published,
managed gallery. It restores amber orientation in public listing search and
My Area listings, and separates content removal from unconfirmed file cleanup
in the owner UI. Image upload/removal and the complete hosted cleanup and
capacity-release lifecycle remain outstanding.

The additive SQL candidate is
`supabase/repairs/20261101_listing_primary_image/changes.sql`. The read RPC
`get_my_managed_listing_images_v1` binds the authenticated user, active identity,
listing and original publication attempt. The write RPC
`set_my_managed_listing_primary_image_v1` adds an expected presentation revision
and an original ordinal. It updates `listing_images.is_primary` and
`listings.image` together, using a separate per-attempt presentation revision.
Publication slots, media paths, object receipts and cleanup records retain
their existing meaning. A read does not create a revision; selecting the
current primary with a matching revision is a no-op. Stale revisions conflict
even when the requested target is already primary.

The existing same-origin journey handler exposes only `owner-images-read` and
`owner-images-primary` for this capability. Auth and hosted readiness precede
the RPC, exact keys and canonical IDs/revisions are checked, and known server
errors are allowlisted. The typed client captures immutable commands, checks
the actor before and after one request, preserves bigint revisions as strings,
and does not retry writes. Its saved-response parser requires unchanged
original URLs/ordinals, the requested primary and the exact revision change.
Ambiguous post-dispatch failures remain unknown. The owner hook reads the
current gallery after acknowledgement, blocks another image write on an
unconfirmed result and invalidates old actor/attempt state on context changes.

Local evidence: 85 actual model/client tests; 78 actual handler tests; 23 runtime
and 15 installation checks on PGlite 18 with non-superuser roles; 50 installer
cases in 13.634 seconds using real Git/local bare remotes and real child-group
timeout/Ctrl-C handling, with synthetic SQL/build. The final integrated edit
page, hook, client, text session and private image loader passed browser checks
at 1440/390/320 px with synthetic Auth and all HTTP intercepted. There were no
external requests or page errors; the final rerun includes deletion-confirmation
reset across A → B → A identity changes. The source build passed in 19.73 seconds
with synthetic build-only Supabase/OpenAI values; six runtime files passed
targeted ESLint without warnings.

These results do not establish native PostgreSQL 17 execution, races between
concurrent database sessions, live DB application, Mac installation, a new
commit/push or Vercel Ready. The accepted messaging baseline remains user-shown
commit `b0a04fccbf354f0480a4b6eb8dd176b3c55383a8`. The exact scope and evidence are
in `docs/continuity/LISTING_PRIMARY_IMAGE_20261101.md`; CURRENT_STATE remains the
source of the generated short handoff. Prior architecture records follow
unchanged as history.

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
## 2026-10-26 — Managed preview configuration and actual hosted boundary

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
## 2026-10-26 — Accepted local listing and native deployment-file inclusion

Local ordinary publication is user-accepted: Taivo's 19:12–19:13 evidence shows
bmw / 5257 EUR / Active, three images and the owner-visible detail/gallery.
This closes the local HMR/loading continuation. Hosted publication remains a
separate integration boundary; the same user journey is the next web objective.

next.config.ts now includes sanitize.cjs, worker.cjs, image-contract.cjs, Sharp
and its runtime dependencies only for /api/v2/publication/*. Native createRequire
and the separate child-process boundary remain intact. Default Next 16.2.1
Turbopack build passed; the route trace contains 411 entries, and its isolated
payload processed PNG→WebP with the unchanged sanitizer. This proves packaging
and dependency resolution on Linux/Node 24.22.1, not execution on Vercel.
These product bytes are still prepared in the assistant copy only; documentation
updates do not assert a new build, Mac application, commit/push or deployment.

The 20:27 Vercel screenshot accepts the existing selqiro deployment e95fa9c /
main / Ready 41s / Production / Oct 17 as visual status evidence. Existing Git
and Supabase CLI access is through the user's Mac workflow. ChatGPT plugin
availability is not a prerequisite and a new conversation is not required.

SERVICE_ACCESS.json records public service identity and the exact historical
CLI 2.117.0 pin recovered from accepted rollout evidence. The production ref is
vyjletlmwoiwxsnsunlm; region and an isolated preview target remain unconfirmed.
The prepared external next-action/selqiro-read-existing-web-context.py with
read-only-inventory.sql must establish actual project/schema/Storage/ACL context
before the hosted adapter and release; it has not run on the user's Mac. No data rows, secrets,
environment values or old private logs are needed for that metadata step.
Keep local fixture guards, native processing, writer/finality/cleanup contracts,
runtime pins, dependencies and all 23 production migrations unchanged.

---

## 24.10.2026 UTC — Avaliku profiili piiratud teenuse- ja vitriinilugemine

Teenuste ja vitriinide senine otsetabeli tee võib autentitud lugejal sõltuda
suletud `current_user_has_identity_access` abifunktsioonist. V2 profiil kasutab
nüüd `get_public_profile_services_v1` / `get_public_profile_showcases_v1` avalikku
projektsiooni. SECURITY DEFINER funktsioonid on fikseeritud search_path’i, UTC ja
STABLE lepinguga. Labs’i lähtefailid tühistavad API rollide EXECUTE-õiguse; ainult
uus isoleeritud fixture avab kaks avalikku sisenemispunkti anon/authenticated rollile.
Omaniku helperi õigusi, eraandmete lugemist ega kirjutusõigusi ei laiendata.

Üks ainus aktiivne vaadeldav slug määrab identiteedi. Duplikaat, puuduv või
inaktiivne profiil tagastab kättesaamatu ümbrise. Published sisu ning vitriini
serveri read_at-hetkel tulevikus olev active_until; kuni 80 parent’i. Ühes päringus
on kuni 10 pilti iga parent’i kohta, seotud nii parent’i ID kui sama identiteediga.
Vastuses puuduvad storage_path, uploaded_by_user_id ja muud privaatsed väljad.
Teenuse decimal hind serialiseeritakse tekstina. Kliendi range leping välistab
vaikiva vigase rea äraviskamise; HTTP/lepinguvea järel pole anonüümset varuteed.

Hook seob oleku vaadeldava identity/slug paariga ning peidab eelmised read kohe.
Non-V2 tee ja kohaliku V2 värava leping säilivad. Olemasolev avalik nähtavus säilib;
uut kasutaja/business blokeerimise semantikat selles paranduses ei leiutata.
25 kliendikontrolli, 22 päris PG rolli/ACL/piiri rühma ja päris Auth/PostgREST/Next
kolme vaataja galerii- ning tavakuulutuse kontroll on PASS. Pildid on sünteetilised
loopback-failid; Storage’i ega profile Kirjuta/Jälgi/näidisuudiseid see ei kinnita.

Ülekanne: Mac 785→790, immutable dependency image 784→790. Need on eraldi täpsed
preimage’i piirid. Uus fixture ei käivita vana journey setup’i ega lõpetatud teste.
Vana 24.10 lõppkoristuse tulemus puudutab kuut juba kustutatud katse objektiseost,
kuut lisakviitungit ja reservi lõppseisu; see pole kuus uut füüsilist kustutust.
790 allika lõppbuildi tõend seotakse pärast dokumentide külmutamist välise
BUILD.json-iga. Production’i sulgemine ja kõik 23 migratsiooni säilivad.

---

## 23.10.2026 — Minu ala integreeritud juhtimisvaade

Praegune kandidaat ja vastuvõtu piir on `docs/continuity/CURRENT_STATE.json`-is.
Minu ala identiteet ja avaliku profiili URL tulevad olemasolevatest
`getActiveIdentity` / `getListingActivityActor` lepingutest. Konto või identiteedi
vahetus tühistab aegunud tulemuse; Energy on eraldi mittekohustuslik moodul.
Päris omaniku kuulutuste haldus ja kategooriafilter säilivad. Näidisloendurid,
näidisuudised ja toimeta nupud eemaldatakse. Eraldatud avaldamisvoos peidetakse
fixture’is puuduvad kategooria-, teenuse- ja vitriinimuudatused ning Energy;
väljaspool seda voogu säilivad nende olemasolevad moodulid.

Värske fixture saab `store_categories` kuue vajaliku veeru SELECT-i rollile
`authenticated`. Senine avaliku lugemise RLS-poliitika säilib. Muutmisõigusi,
`user_id` lugemist ega puuduvate mutation/helper RPC-de EXECUTE-luba ei lisata.
Kõik 23 production-migratsiooni ja production’i API/config sulgemine on muutmata.

Varasema Maci valitud SOURCE/WEB lõppkustutuse tõend on vastu võetud, seanss
STOPPED ja luba kasutatud. See ei tõenda ajaloolise koguobjekti SOURCE-loa ega
hosted Storage’i lõplikkust. Uue allikakandidaadi build’i tõend ja värske fixture’i
käsitsi vaatlus peavad olema eraldi täpselt seotud. Korrektne profiililink ei
kinnita profiili teenusejaotise kõiki õigusi ega Kirjuta/Jälgi/Uudised toiminguid.

---

## 17.10.2026 — Sama V2 avaldamisvoo täisrepo integratsioon

<!-- SELQIRO_V2_FULL_REPOSITORY_INTEGRATION_20261017 -->

**V2 teostus on ühendatud e95fa9c päris täisrepositooriumiga.** Viimane täisbuild
on PASS; küsitud native V2 etapivaatluste koond on `PASS_WITH_SCOPE_LIMITATIONS`.
Production'i üleslaadimine ja avaldamine jäävad suletuks. See checkpoint ei kinnita
uut juurutust, hosted Storage'i lõplikkust ega tervet legacy `/my-page` teed.

Üks kasutajatee seob lisamise → pildid → avaldamise → avalikud vaated → suhtlemise
→ omaniku halduse → lõppkustutuse. Olemasolevad hinna-, identiteedi-, lugeja- ja
omanikulepingud säilivad. Täisrepo ühendused paiknevad Authi tagasitees, V2
konto/mobiili navigeerimises, lisamisvaate login-lingis ja mõlema sõnumimarsruudi
V2Shellis. Need on kuus täpsustust varasema teostuse suhtes; kaks neist olid juba
84 raja sees, seega koodimuudatuse ulatus on 88 rada.

SOURCE osade väljastus, WEB-i täpne valmidustõend ning koristuse lõplikkus on sama
publikatsioonikatse lepingus (`src/server/listing-publication/journey/` ja
`supabase/labs/listing-publication-journey-v2/`). Ebapiisav või teadmata tõend ei
muutu valmisolekuks. Juba väljastatud ajaloolise koguobjekti SOURCE-loa puuduvat
lõplikkust ei tõenda uue voo edukas katse. Kasutaja sõnumid säilivad kuulutuse
lõppkustutuse järel; automaatne kuulutuse hetkeseis pärineb serverist. Kohalik
integratsioon on seotud konto, aktiivse identiteedi, täpse katse ja käigumarkeriga.
`src/shared/config/v2Integration.ts` ja serveripiirid hoiavad production'i suletuna.

Tõendi ulatus on eristatud:

- `evidence/full-repository/build-20261017T144110Z.json`: kogu 784-failise allika
  `npm run build` PASS, Node 24.19.0 / npm 11.13.0 / Next 16.2.1 / Turbopack.
- `evidence/full-repository/native-surfaces/current-build-verdict.json`:
  seitse küsitud etappi PASS. Muutunud sõnumiümbrised ja mobiilimenüüd ning profiili
  tegelik RPC/kolm tühja jaotist on seotud 14:41 allikaga. 14:31 Authi/postkasti
  tõendi järel muutusid ainult need kaks ümbrist. Viimase raw-run'i FAIL säilib:
  legacy sihtlehe kolm read403 ja kolm keelatud kohalikku Nexti diagnostika POST-i.
  Turvaline samale origin'ile tagasisuunamine ei kinnita legacy sihtlehe tervist.
  Profiili Kirjuta/Jälgi/Uudised toimingud ei kuulu vastuvõttu.
- `evidence/full-repository/current-source-binding.json` seob allikad ja varasema
  production'i sulgemise tõendi. Viis väidet, kaheksa API 404-vastust ning 49 JS-faili
  kontroll kuuluvad 14:31 build'ile; API/config allikad säilivad 14:41 versioonis,
  kuid hilisema build'i vastu neid päringuid ega JS-kontrolli ei korratud.
- Varasema teostuspaketi 42-etapiline tervikjooks, 20 brauseriväidet ja sõltumatu
  protsessijärgne lõppkontroll PASS jäävad selle eraldatud käigu tõendiks.
  Täisrepo kontroll ei korda neid ega paranda varasemaid tõendamata failijääke.

Profiili lugemiste fixture sai kaheksa täpset baasideklaratsiooni. Jälgitud 14
olemasoleva rakendustabeli andmed säilisid; lisandunud `service_categories` jäi
0 reaga. Jälgitav neljateistkümnes tabel on varasem `store_categories`. See pole
kogu andmebaasi muutumatuse väide: päris Authi login muudab seansi metaandmeid.
Uued teenused ei tööta ja Nexti port on suletud; vanu teenuseid ega mahte ei muudeta.

Kõik 23 migratsiooni jäävad baasiga identseks. 88 koodirada ja viis sama
integratsiooni dokumenti annavad 93 rada (38 muudetud, 55 uut). Commit/push,
production'i avamine ja Maci tegelik Git-kontroll pole selle kirje tulemus.
Enne lähteülekande kirjutusi Macis on nõutav värske tegelik Git/allika/index'i
kontroll. Kinnitatud nõuded säilivad failis
`docs/architecture/v2-publication-requirements-approved-20261012.md`.
Praegune seis on `docs/continuity/CURRENT_STATE.json`; üleandmispaketi kavandatud
nimi on `selqiro-v2-fullrepo-integratsioon-e95fa9c-20261017.zip`.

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
## 2026-10-11 — ordinary V2 form inputs, no publication activation

Composition: user-keyed ListingCreateForm -> OrdinaryListingFields -> small category,
price, location, detail and validation components -> pure buildOrdinaryListingInput.
The existing horse branch is separate; ordinary data is never sent to horse draft save.
Model reuses CATEGORY_TREE, categoryFields, normalizeListingEditableBasics and
normalizeListingPriceForm with the frozen 154-code registry. No new money normalizer.

Local input check matches the existing closed row contract's named groups. Complete
ancestry is required by this UI; new fields are named free text. Confirm category-detail
clear; never carry ambiguous field meaning between categories. Country is coarse text
with optional existing suggestions, not an inferred currency/GPS. Amount is a decimal
string; nonfixed is explicit and fixed zero stays fixed. No unit/prose/FX conversion.

This package does not invoke the creator or image APIs. Current image selection stays
local and publication is disabled with visible explanation, even after input validation.
No new actor, receipt, policy, request/session persistence or hidden autosave is added.
The old /sell CTA and paid ordinary-AI placeholder disappear only from this form.
This is not server-side V1 retirement; shared APIs and mobile routing are unchanged.

Approved pivot: prioritize the V2 publish/find/manage flow; full V1 compatibility is
not required for the three user-declared test accounts. Keep the real write/privacy
boundaries. Reuse the existing creator's normalization/idempotency, but do not connect
its active-before-images behavior as final publication. Confirm image completion and
current policy/account checks before public visibility. No full V1 deletion subsystem.

Validation plan: 236 new model/synthetic-JSX cases plus 57 horse and 39 wording =332;
actual strict pure TypeScript and Mac full build. Not SQL/HTTP/React DOM or browser.
Read result ZIP and targeted browser outcome before source finish. The 23 migrations,
all price labs/guards and working owner actions stay byte-identical. No production
schema activation or security claim follows from rendering input controls.
See docs/architecture/v2-ordinary-listing-create-v1.md.

---
<!-- SELQIRO_LISTING_PRICE_SERVER_ACCEPTED_SOURCE_FINISH_20261010 -->
## 2026-10-10 — Verified local server composition; production boundary remains closed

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

Observed overlap cases: new/new CAS; raw writer first; structured writer first;
business membership removal; active identity switch. Each observed the waiting
connection's lock and its expected error, then read preserved state separately.
Selected catalogs/roles/ACLs and 11 empty tables matched after outer rollback.
The later composition COMMIT existed only in the disposable helper, which was
removed before Node checks, source writes and build. No original DB was touched.
The missing wanted helper was loaded with its exact retained private definition;
the server-composition SQL is unchanged from V1. No security check was weakened.
The max KWD decimal remained text across detail/search/profile/owner contracts.
A basics-only save preserved a concurrent price. Zero JPY stayed fixed, not free;
horse wanted money remained a budget, not an ordinary listing seller price.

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
## 2026-10-10 — Account-bound atomic edit client: tested boundary and source completion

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

The five small TS modules and two thin SQL adapters reuse the existing full-basics and
atomic-save contracts; they do not duplicate price rules. Expected actor binds even two
accounts in the same business identity. This is not global retirement of legacy writers.
No new React hook, route mount, back link or image-unsaved protection is claimed.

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
## 2026-10-09 — Accepted edit composition boundary for the price release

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

`ListingEditPage` now composes loading/owner states, header, image presentation,
basic fields, classification/location, store assignment, description, read-only
details and action controls. `useListingEditImages` is called unconditionally at
page level before render exits, preserving the former image state lifecycle.
The extraction adds no DOM wrapper and retains the same labels, classes and links.
The three mutation bodies are unchanged; Supabase access remains in the existing
entity APIs. `useListingBasicsForm` and `updateListingBasics` are unchanged.

Do not advertise this as fixing same-render write races or unsaved-input loss after
image-triggered reload. The old error-state priority, eight-detail preview and raw
price text stay as before. The next price connection must address these boundaries
without changing unrelated image/storage or category operations silently.
154-currency/input modules, 01–16 labs, all 23 migrations and dependencies are exact.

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
## 2026-10-09 — Exact price input: tested source completion boundary

Actual Mac evidence: `listing-price-input-local-v2-20261009-190007-eepibvc8.zip`
(SHA-256 `a01ba609a1d7118cf5fce3ceb17100d3ef77b2d3b70bed503e500f3c9ad2a31c`).
The 19:00 local run passed 845 outcomes /178 scales /8 JSON-function regressions,
1058 Node assertions against the SAME run's SQL JSON, three-module TypeScript and
the existing whole-project build. A new networkless PG17.6 scalar fixture contained
no application tables; two IMMUTABLE/invoker functions were explicitly verified,
then rolled back and the exact helper removed before source writes. This is not
Supabase HTTP/JWT, role-inheritance, browser, contention or production evidence.

Source was still fb5be30 at the final local/remote check; exactly 18 paths staged.
This source finish amends seven documentation paths only and commits those same
18 paths after a fresh build and explicit COMMIT PUSH. All 11 registry/XML/generator/
TS/SQL/test files keep their reviewed hashes. All 23 migrations, historical labs,
the 5573-line handoff archive and renderer stay byte-identical. Read the returned
finish result for actual commit/push and final worktree, not this prepared text.

One frozen registry is authoritative for the new price input policy:
`data/currency/listing-currency-registry.v1.json`. The existing generator derives
both TypeScript and closed SQL. Generation --check is a read-only byte check, not
SQL execution. The original normalizer CREATE statement remains unchanged:
SHA-256 `1a703a5757cbdc7648d881db2a3af2234b891db855d4789bd44b5f1d36b33d45`.
The release fragment is NOT a deployable migration; its fixture gate is preserved.
Never replace a live immutable validator with changing online registry semantics.
A later source/version update must consider existing stored values separately.

The null-character test is intentionally retained. Exactly one original payload
fails jsonb decoding with 22P05; the other 844 reach the price normalizer. Do not
call decoding rejection a normalizer success, remove the input, or widen exception
handling to turn arbitrary errors into PASS. Initial V1 STOP remains historical.

UI/API remain on their existing paths. After source completion the next coherent
work is the existing-listing editor's full snapshot and typed atomic save plus
consistent readers, with a controlled server rollout and old-writer transition.
Do not expose a currency selector backed by the old Number/direct-table writer.
Do not populate an editor from the owner's bounded list excerpts. Status, expiry,
images and store-category operations keep their explicit independent contracts.
No new expired-only filter is required just to connect the price input.

No Energy payment work, AI calls, FX, crypto, unit conversion or test-data deletion
belongs to this finish. Energy follows working core flows and visible actions;
that is the latest product priority, not removal of the existing wallet foundation.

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
## 2026-10-09 — closed owner read v3 retained-source boundary

Source base: 2e5a376bd66f437c783ce6cd891a44ae5b4847a9, clean main/remote-equal at
9 October 09:46 +03. The new source checkpoint retains the reviewed 190 SQL /
140 parser /4 pair PASS but runs only file provenance/render checks and a fresh
existing build before scoped staging and separately approved commit/push.
It does not apply SQL or open any API execution right.

`supabase/labs/listing-owner-read-v1/` retains 15_owner_money_models and
16_owner_marketplace_read_v3, two actual TS parsers and their exact test sources.
A two-line lab-only re-export resolves ./priceRead to the single public-read
implementation. Existing 01–14 labs, fixtures, currency sample and 23 migrations
are not copied/modified. TEST_LAYOUTS explicitly distinguishes the dated test
workspace, reference harnesses and actual dispatched snapshot transaction.

Server access is require_my_active_identity_v2 plus expected identity precondition;
request actor/identity are private response context, not user-selected authority.
Materialized old v1 filtering/order reads one extra row, then adds money only to
the chosen page. No per-item network query or false full inventory count.

Preserve ordinary price, horse sale/lease/from/contact/free meaning and wanted
budget/search area independently. Do not use seller fallbacks for wanted.
Source status, precise deadline and lifecycle are separate; effective expiry
must filter server-side before paging when exposed. Excerpts with truncation
flags are never edit payloads. UI still needs request-generation/auth/filter
protection as well as actor/identity equality, including A→B→A switches.

Local snapshots validated reads during uncommitted money/auth updates and denial
on a later request after committed revocation. They do not prove immediate
revocation of delivered data, full HTTP/JWT roles or load capacity.

Next is one scoped price release integration plan from existing files: full
currency registry, full edit read and expiry behavior, old writers/readers,
RLS/roles, receipt lifecycle and recoverable client creation. Do not expose a
new writer or reader by changing only an RPC name. Runtime remains unchanged.
The approved later free category assistant keeps strict server cost controls;
this checkpoint adds no AI, Energy, FX, crypto, images, units or horse publication.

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

This laboratory gate is not production hardening. Its fixture has seven selected
tables and five captured functions with synthetic auth; postgres is a superuser
there, unlike the observed production role. The three concurrent schedules prove
CAS, active-identity change and membership-status change only; they do not prove
all lock orders, full admin RPCs, HTTP/JWT, deadlock freedom or load capacity.
The source checkpoint changes no trust/ACL policy or public search response.

Before deployment integrate atomic create/basic save, full reviewed currency data,
expected identity/revision from the same snapshot, read contracts and real deletion.
Review trusted SECURITY DEFINER entrypoints and all three old price writers.
Broad public SELECT, legacy write-RLS and AI enrich authorization/cost remain
separate launch boundaries; do not claim they are fixed by retaining this lab.

---

<!-- SELQIRO_PRICE_DISPLAY_ACCEPTED_TEST_LISTINGS_20261002 -->
## 2026-10-02 — Accepted shared ordinary-price display; next contract stays simple

One pure getListingPriceDisplay model and one ListingPrice component are connected
to ordinary search, public detail/profile, My Area and the existing card/adapter.
Original nonblank text wins; bare numeric text without a supplied currency gets a
visible unknown-currency note, never inferred EUR. Missing price is "Küsi hinda".
Decimal text is preserved, zero is not implicit free, currency-bearing prose stays
as entered. The seller snapshot no longer replaces direct-row money fields.
No stored data/write path, RPC, visibility, status/renewal or image behavior changed.
rawPrice hydration and unchanged-price payload omission remain independent and intact.
Horse prices/wanted budgets and service prices stay on their existing contracts.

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

Keep the accepted display code as a small current reader, not a reason to expand
legacy parsers. Next source amount/currency validation can deliberately target the
new create/edit contract. Audit real writers/readers and schema before changing
storage; keep original amount/currency separate from viewer conversions and payments.
No automatic EUR inference, unreviewed migration or system-wide reset is authorized.
FX/rates, crypto agreement marker, payment processing and Details units stay separate.
Do not add conversion to title/description or arbitrary detail text. Existing technical
details preview is not an editor and must not blindly replace unseen JSON keys later.
This finisher only prepends five docs, builds and commits/pushes the exact tested 22
paths after consent; deployment requires a separate exact-commit read-only check.

---

<!-- SELQIRO_HONEST_LISTING_PRICE_DISPLAY_CANDIDATE_20261002 -->
## 2026-10-02 — One display model for ordinary-listing prices (candidate)

Baseline d8090ba is source-finished; the user supplied Ready/Production and live
owner/edit/detail screenshots at 12:32–12:35. They confirm raw 5578 in edit and the
existing public euro inconsistency; no new server-row, HTTP or Git check is implied.

Read/display flow:
- src/entities/listing/model/priceDisplay.ts: pure label + nullable note, original
  nonblank price text first, only supplied source currency, missing -> Küsi hinda.
- listing API mapper delegates; existing formatPriceLabel is only a forwarding
  compatibility entry point. ProductListingCard carries optional priceNote and
  permits an existing RPC decimal string for priceAmount without Number conversion.
- getListingById retains directly loaded price/price_amount/currency during seller
  snapshot enrichment; all identity/visibility/seller/gallery/query paths stay intact.
- ordinary owner rows retain a display-only priceAmountText before the existing
  Number adapter. It is absent on horse rows; existing numeric consumers unchanged.
- the owner adapter delegates only its listing branch, leaving horse/wanted labels
  byte-for-byte governed by their existing formatter/validated summary.
- src/entities/listing/ui/ListingPrice.tsx renders label and visible note; no IO or
  business rules. Search, public detail/profile/discovery and owner row reuse it.
  Price labels wrap instead of being silently truncated; no whole-layout redesign.

The narrow numeric-notation classifier ONLY decides a missing-currency note; it is
not a number parser, locale detector, currency detector or validator. Non-numeric
price text is displayed literally (escaped by React), including units and ranges.
No conversion or numeric reformatting of original text, even for large/precise sums.
A separate provided EUR label may display as €, but a token already in original
text stays verbatim. Legacy $/kr/SEK text is never turned into a new ISO truth source.
The exact string fallback cannot undo precision lost before the input reached JS.

No new source-of-truth column, migration or write. Original price/price_amount
persistence, search page/RPC/currency-null contract, filters/order, seller identity,
owner permissions, auth, status/expiry renewal, images, store categories and Energy
are outside this package. Unchanged write files and original-price regressions guard
against display leaking into form hydration or save payloads. Horse public/private
contracts and wanted budgets stay unchanged.

The targeted suite exercises real source modules and actual JSX component trees
using synthetic hooks/router/transport, not DOM/HTTP/production. It includes huge
raw/fallback strings, zero/missing/free/prose, all five display components, seller
snapshot conflict, profile/owner query boundaries, form preservation and strict
read-model type checking with a fake transport declaration. Prior ordinary-row
expectation changes only to preserve 1234.50, not to weaken horse tests.

A guarded installer verifies all 308 base sources and 23 immutable migrations,
runs all 633 cases serially with explicit TAP, runs the existing full build, then
stages only 22 client/test/docs paths. Its PASS is not browser acceptance or commit.
The new UI directory is the only new directory; three new files, 311-source export.
Actual new Mac build and staging belong to the returned report. No SQL tests rerun.
Next after browser acceptance: separate finish and exact deployment verification.

---

<!-- SELQIRO_ORIGINAL_PRICE_BROWSER_ACCEPTED_DETAILS_ONLY_UNITS_20261002 -->
## 2026-10-02 — Accepted original-price boundary and Details-only unit direction

The ordinary edit chain now separates stored rawPrice from priceLabel. The small
listingBasicsForm model hydrates original text and detects exact input changes;
useListingBasicsForm omits price for unchanged/reverted input; updateListingBasics
then omits both price and price_amount. No reread-and-write workaround or new parser.
The Oct1 installer passed 540 synthetic-transport/hooks module cases and full Mac
build. Oct2 user screenshots accept title-save/raw-price preservation. Finishing
modifies only five already staged documents; all six application/test bytes stay.
The finisher result determines actual source commit, push and clean state.

No new DB, RLS, general revision/CAS or idempotency guarantee follows from this patch.
Legacy writers and explicit-price parsing remain distinct follow-ups. Public price
formatting is still inconsistent; shared honest display is the next implementation
AFTER source finish and exact deployment verification. Unknown currency cannot be
inferred from country, user preferences or a historical UI fallback.

### Agreed later measurement scope — no runtime implementation in this finish

Use a small shared unit registry, pure converter and formatter, exposed ONLY through
allowlisted quantitative category fields in the "Detailid" section. Eligibility
requires a known field meaning, original numeric value and explicit supported unit.
Do not feed title, description or arbitrary details text to conversion or unit
extraction. Keep normal title/description editing and keyword indexing unchanged.

Store one original; derive viewer-unit output without writing it back. The original
is shown first; rounding is marked. Original inputs hydrate the owner editor, never
formatted approximations. User preference is independent from language, market and
acting identity. No network/AI/Energy is needed for fixed supported unit conversions.
Initial scope can be length/distance/mass field-by-field; no generic global engine,
empty tables/endpoints or conversion of nominal standards/model/year/code strings.
Unknown/ambiguous units and legacy strings stay unchanged until a reviewed explicit
owner edit. Currency and measurement conversions share principles, not one algorithm.
Numeric search normalization requires its own server-side pre-pagination contract.

DetailsPreview currently renders only eight non-detailCategory entries using
FieldPreview; it is not a complete editable representation. A later editor must use
category validation and changed-field updates, preserving unedited/unknown entries.
Never unlock it by sending a replacement details object built from visible rows.
The Details component, search, photos, renewal, horse/wanted and all 23 migrations
remain unchanged here. Maintain the existing crypto/payment/Energy separation.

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
## 2026-09-29 — Accepted owner expiry/renewal client checkpoint

Preserve the tested chain: MyAreaListingsSection -> useMyAreaListings -> one
OwnerListingActivitySession -> listing actor/read/status/renewal entity APIs.
The session owns the synchronous shared status/renew lock, actor/generation guards,
explicit confirmation snapshot and canonical owner reload. UI contains no RPC call.
Keep exact microseconds in expectedActiveUntil; no Date serialization before CAS.
Unknown outcomes require read refresh and fresh consent, never automatic write replay.
Auth callbacks invalidate synchronously and schedule reads outside the callback.

Aegunud is derived from active status plus elapsed deadline, not a persisted status.
The honest "Aktiivsed ja aegunud" filter retains the existing server predicate.
The 500-row loaded limit is not a complete count; no fake expired-only result filter.
Renewal uses server UTC 90 days, preserves longer/NULL deadlines and cannot silently
reactivate paused/sold items. This is not a global legacy-writer or SELECT-policy fix.

Actual Mac installer 29 Sep 14:23-14:24 (+03): 483 client checks and full build PASS;
19 exact paths staged, no unstaged changes, HEAD remains
`08cdf0928910cb54fea616575a14ffe5e68d046b`. Remote equality referred to that base,
not a new client commit or deployment. Evidence:
`owner-listing-renewal-client-20260929-142334-uk14p449.zip`, SHA-256
`93ff7d959346319c9ab8559c05e446c4d16bf942eed3dd1aae1fd83defee9edc`.
Offline review checked all 338 entries/337 manifest hashes/CRC, 305 source triples,
14 exact client/test payloads, five historical-byte-preserving doc additions,
23 unchanged migrations and the staged patch in a real temporary Git index.

User acceptance on 29 September: "testides on korras". Desktop before/after images
support expired-to-active renewal, return to public results without moving ahead of
the earlier three displayed results, and wanted budget/area preservation. Pictures
do not prove database IDs/created_at unchanged, exact RPC count or all race cases;
those are contract/test claims, not extra observations inferred from pixels.

The source finish changes only five docs within the original 19 paths. Do not add
currency formatting, list-width polishing or unrelated features to this checkpoint.
A new frontend is verified separately after the actual commit/push result. Prior
483 tests use actual modules with synthetic transport/hooks/JSX; 74 SQL assertions
are earlier isolated-helper evidence, not rerun HTTP, load or concurrency coverage.
No DB, migration, live-journal or listing write occurs in the finisher.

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
## 29 September 2026 — Renewal server rollout complete; client boundary next

This current entry supersedes older renewal deployment/next-preflight statements.
Production project `vyjletlmwoiwxsnsunlm` applied migration `20260928160000` once
in the user's 28 September 21:14–21:16 (+03) run. Source was clean and remote-equal
at `d1f6bae1ea57ba78bec87f025c4d5df1d6e7ecef`; history 23/23, post dry-run empty,
journal COMPLETE. See `docs/architecture/owner-listing-activity-renewal-v1.md`
for the exact evidence, immutable source hash and validation limits.

Verified addition: `renew_my_listing_activity_v1(text,timestamptz)`, exact body,
result/signature/settings/comment, postgres owner, explicit and effective execution
grants. The source-checked endpoint still validates auth and active-identity access.
The stored public-DDL fingerprints preserve 1354 earlier statements with six new
function-related statements. Raw full schemas remain private on the Mac; offline
review compared stored fingerprints, not unavailable full dump bytes.
No listing rows were read or renewed; existing triggers, writers, UI and Energy
were not changed. Broad SELECT/legacy-writer issues are not solved by this addition.

Next client must follow entity API -> feature hook -> compact owner UI boundaries.
Read the exported current code first. Send the exact decimal listing ID and exact
original deadline; do not lose timestamp precision by a Date round-trip. Server
computes UTC +90 days and owns authorization, deadline conflict and no-shortening
rules. A timeout/lost response is not proof of rollback: show uncertainty, refresh
the owner row, and require a fresh explicit confirmation rather than blind retry.
Use one in-flight guard and protect auth/identity changes and stale responses.

Show expired active ordinary listings as Aegunud, distinct from paused/sold.
No new persisted expired status; no client filter over a partial page presented as
complete totals. Inspect the existing read/pagination contract before promising an
expired filter; any missing server capability requires its own scoped contract.
Preserve null-deadline semantics, original ID/content/created_at, images, category
links, Energy and creation-based ordering. Do not broaden into horse publication,
public horse search or unrelated owner return-context work.

This docs-only checkpoint adds no client behavior. Actual docs build/commit/push
are known only from its returned result; browser/RPC/deployment checks are not
performed here. Do not repeat completed SQL/install/apply/verification steps or
edit applied SQL. Preserve current working features and the launch-first scope.

---

<!-- SELQIRO_PUBLIC_SEARCH_CLIENT_BROWSER_ACCEPTED_20260927 -->
## 2026-09-27 — Accepted public listing search client checkpoint

Current client chain: `/v2/products` → thin V2 wrapper → ListingSearchPage →
usePublicSearchUrl / usePublicListingSearch → searchPublicListings → existing
`search_public_listings_v1`. Entity response validation and bigint IDs/counts stay
typed. The shared header change only exposes its measurement attribute.

Input values update immediately in local React state; URL synchronization is
separate, native replaceState receives null, and lagging router snapshots cannot
overwrite newer typing. The corrected regression fixture separates browser URL
from router state. Preserve existing debounce, cancellation, stale-response and
account/audience isolation. Results are server-paged, 24 at a time, newest first.

Browser acceptance is user evidence, not an automated browser run by the finisher.
On 27 September the user reported: "testimisel on korras, peale lehe värskendamist
otsing ja filtrid säilivad". Screenshots show keyword results, category narrowing,
Paide/Türi location filtering, the Aravete empty state and the narrow-screen layout.
The 21:09–21:10 Mac repair run passed 376 synthetic client checks and the real build.
Evidence: `public-search-input-fix-20260927-210957-em02r8f_.zip`, SHA-256
`b591d38d3efe99d8fc775b7533b864eace8e5fe211931b08d56d15abae66f2f4`.
All 291 files / 290 manifest hashes / CRC and 267 source hash/blob/length triples
were reviewed. The seven corrections match the prepared repair byte-for-byte.

The completion runner edits only five existing documentation files and commits
exactly the tested 19-file package after a fresh build and explicit confirmation.
It does not modify application/test code or any of the 22 migrations. It does not
access live operation journals or run SQL. Normal Git hooks/CI may run.

Remaining evidence limits: 376 tests use synthetic router/hooks/transport/JSX;
real user screenshots do not establish multi-page pagination, anonymous access,
precise detail-return scroll restoration, load capacity or deployment identity.
Verify anonymous search and detail return on the exact deployment next; pagination
can be checked with suitable existing data, without creating production fixtures.

Boundaries preserved: ordinary listings only; text-based city/country filter, not
radius. No price/currency/purpose filters, synonyms or numeric ranges. Original
price text remains unchanged; no euro inferred from location. Currency/format
consistency is a separate launch follow-up, not permission to rewrite this package.
Horse public publication/search, images, Energy, auth and owner management remain
outside the change. No new future modules or extra collectors in the finish.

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
## 2026-09-27 — Public search production verified; next boundary is the client

Source baseline: `206892e742a53500dc64b42d1baa2c3389172a02`, clean main and remote
main equal during the user's verification run. Target: `vyjletlmwoiwxsnsunlm`.
Evidence: `public-search-verification-20260927-101559-0mtz9_56.zip`, SHA-256
`c513a191be0b99ff0df4a5b7774801b90ecee761268776d2dc3723ab8dd80ebc`.

Both migrations were applied by ONE earlier CLI dispatch at 09:36 (+03); the
verification-only completion at 10:17 did not repeat DDL, repair history or write
application rows. The original stop rejected the index collation OID represented
as a decimal string. The corrected verifier accepts exactly one zero OID as `[0]`
or `["0"]`; other index, function, ACL, history and schema checks remain enforced.
Two fresh history/schema/metadata/writer observations and a dry-run passed.
All 22 local/remote migration versions are paired; no migration is pending.

Applied immutable source files (do not edit):
- `20260926120000_add_public_listing_search.sql`: SHA-256
  `236a0821db4ff345f6cba88e7c3210e71076e1ae5ac8c40d1aaaa4309b7d1180`.
- `20260926180000_add_public_listing_detail_keywords.sql`: SHA-256
  `b080a47eb2573a0f292316c10c00cd8dc10c0a5adff0e4c6b2bbc04b855cba8d`.

Verified objects: `search_public_listings_v1`, pure immutable
`public_listing_search_document_v1` and active-listing GIN
`listings_public_keywords_v1_gin`. Function signatures, bodies, owners,
search_path/configuration, explicit and effective execution grants and index
metadata match the reviewed contract. Index is valid/ready/live. Removing only
16 reviewed search DDL additions leaves 1338 original statements, invariant SHA
`64fc3dc27e49eed32a6b961544dc7024db2ba269bb0094848035dbac40e67a79`.
Post-schema SHA: `7a680c2fb9abdf45ea107efc9bb9bfe8fd8138cd19573d6989d1181c4ace17b7`.
Full schema files were not shared and are not application-data backups.

The operation journal has three records ending COMPLETE; two prior records are
byte-identical. Documentation/client work must not write it or older journals.
Built-in `pg_write_all_data` remains a reviewed role exception with no observed
non-superuser access path; no broad grant was introduced. Future role changes
require their own review, not assumptions based on this observation.

Evidence limits: prior 333 assertions and real server-timeout tests used a NEW
networkless PostgreSQL 17.6 helper, five synthetic tables/auth and restrictive ACLs.
These were not rerun during verification. Original local DB, HTTP caller behavior,
real data writes through ordinary roles, browser, load/performance and frontend
deployment were not tested by this verification. No million-user capacity claim.

### Next coherent implementation (not implemented by this documentation)

Connect the existing search RPC through typed entity/model/UI boundaries. Use only
keyword text, the existing global category path, condition and public city/country
text filters; newest-first bounded pages. Category fields stay free text. Never
infer EUR, distance ranking, exact numeric ranges, synonyms or typo correction.
Unknown category paths retain title/description search, not guessed detail keys.

UI: compact sticky search + Filtrid; initially closed mobile panel/desktop drawer;
debounced input and stale-result protection; X/Vaata tulemusi closes without
reverting filters or causing its own network request. Preserve unchanged-query
scroll and detail return; changed query resets the result window. Reuse working
return-context contracts and show honest loading/error/empty/clear states.
Do not present skeleton featured/service data as filtered real results. Preserve
existing owner editing, wanted summaries, public-profile and legacy workflows.

### Launch scope boundary

Knowledge, news and future business capabilities are post-launch decisions based
on observed demand. Keep modular separation and stable shared identity/content
contracts, not speculative framework/table/API construction. The first target is
a useful publish/find/contact/manage experience. No user-to-user checkout or
complex booking. This decision does not remove existing features or weaken
privacy, safety or the separate Energy/payment contracts.

# Selqiro V2 Production Architecture

## Purpose

This document defines how Selqiro V2 production code should be built after the skeleton phase.

The goal is not only to make the portal work.

The goal is to build Selqiro so that:

- the code is clean
- the system is reliable
- the product is maintainable by a small team
- future developers can understand the logic quickly
- Taivo can manage and update the portal without unnecessary complexity
- the architecture can grow toward millions of users
- launch features work without fragile hidden complexity

Quality is more important than speed.

---

## Core decision

V2 production code will be built cleanly inside the existing repository.

The old portal remains available as a working reference.

The V2 skeleton remains available as UX and layout reference.

But production V2 code should not copy old large files directly.

Use old code to understand:

- what works
- which tables exist
- which RPC functions exist
- what user flows are already proven
- which edge cases already appeared

Do not copy old file structure or large mixed components into V2.

---

## Why not direct refactor

The existing portal works, but many responsibilities are mixed in larger files.

Examples of mixed responsibilities in old code include:

- UI
- Supabase queries
- active identity logic
- messaging state
- profile state
- listing state
- storage handling
- admin/support logic

V2 should avoid repeating this.

V2 should separate:

- data access
- business logic
- feature logic
- UI components
- route composition

---

## Architecture direction

Use a modular monolith.

Do not use microservices at launch.

Reason:

Selqiro is still early.

A modular monolith is easier to build, test, deploy and understand.

Microservices would add operational complexity too early.

The architecture should still be clean enough that parts can be separated later if needed.

---

## Recommended source structure

Production V2 should gradually move toward this structure:

src/
  shared/
    ui/
    lib/
    config/
    formatting/
    i18n/
    supabase/
    auth/

  entities/
    identity/
    listing/
    service/
    profile/
    message/
    energy/
    payment/
    admin/

  features/
    product-discovery/
    listing-detail/
    public-profile/
    my-area/
    services-discovery/
    energy-wallet/
    admin-dashboard/
    messaging/

  server/
    auth/
    data/
    actions/
    permissions/

app/
  v2/
    page.tsx
    products/page.tsx
    listing/[id]/page.tsx
    profile/[slug]/page.tsx
    my-area/page.tsx
    services/page.tsx
    energy/page.tsx
    admin/page.tsx

app/v2 routes should mostly compose feature modules.

They should not contain large business logic.

---

## Route responsibility

Route files should be small.

Good route:

- loads page shell
- calls feature page component
- passes params if needed

Bad route:

- contains Supabase queries
- contains large business logic
- contains large UI sections
- handles many unrelated concerns

Rule:

If a route grows large, move logic to a feature or entity module.

---

## Entity modules

Entities represent core Selqiro objects.

Examples:

- identity
- profile
- listing
- service
- message
- energy
- payment
- admin case

Each entity may have:

- types
- API/data access
- mappers
- validation
- small business rules

Example:

src/entities/listing/
  types.ts
  api/getListings.ts
  api/getListingById.ts
  mappers.ts

---

## Feature modules

Features represent user-facing workflows.

Examples:

- Product Discovery
- Listing Detail
- Public Profile
- My Area
- Services Discovery
- Energy Wallet
- Admin Dashboard

A feature can use several entities.

Example:

Product Discovery uses:

- listings
- profiles
- services
- location
- highlighting

Feature modules may contain:

- page component
- view components
- filters
- empty states
- loading states

---

## Data access rule

Do not scatter Supabase calls across UI components.

Preferred:

UI component
↓
feature component / hook
↓
entity API module
↓
Supabase/RPC

This makes the code easier to test and understand.

Exception:

Temporary skeletons may use mock data.

Production code should move data access into entity/server modules.

---

## Stable launch first

Launch should prefer simple stable logic over complex smart logic.

Do not add complexity just because architecture can support it.

Launch goal:

Everything that exists should work reliably.

Avoid features that are likely to create confusing behavior, unstable results or hidden maintenance burden.

---

## Ranking simplicity

Do not launch complex ranking based on profile quality, listing quality, behavior prediction, AI scoring or similar hidden logic.

Architecture may allow these later.

Launch visible sorting should stay simple.

Examples:

- Sinu lähedal
- Uuemad ees
- Odavamad ees
- Kallimad ees

Internal ordering can use basic safe rules:

- active listings first
- valid listings only
- paid highlighting where relevant
- distance if location exists
- created_at as fallback
- simple category match

Do not launch a black-box ranking system.

Reason:

Users should not feel that Selqiro decides what is suitable for them without clarity.

Complex ranking can be added later after enough real data and testing.

---

## Highlighting rule

Paid highlighting can improve visibility.

But paid visibility must not override relevance.

Example:

If user searches for lawn mower, highlighted garden equipment services may appear.

A highlighted tow truck should not appear unless it is contextually relevant.

This keeps trust.

---

## AI launch rule

AI can be used where it is clearly safe and useful.

AI should not be added where reliability, privacy or user trust could be harmed.

Launch AI can help with:

- listing text improvement when user asks
- product categorization if user confirms
- admin triage for non-private content
- support suggestions if safe

Launch AI should not:

- read private messages
- make final moderation decisions
- silently rank all users/content
- perform critical payment decisions
- replace human review in sensitive cases

If AI may create confusion or risk, defer it.

---

## Feature reliability classes

### Class A — Launch-critical

These must be very reliable before public launch:

- authentication
- active identity
- browsing listings
- listing detail
- creating/editing listing
- messages
- public profile
- basic My Area
- Energy ledger
- payments/webhook
- basic admin moderation

If these are unstable, do not launch.

### Class B — Revenue/value features

Important, but can be introduced carefully:

- listing highlighting
- service highlighting
- temporary service location
- Today’s Story
- Welcome Energy
- related highlighted services

These must have clear ledger/audit behavior.

### Class C — Later/advanced features

Can be designed now, but should not block launch:

- complex ranking
- profile quality scoring
- listing quality scoring
- AI support automation
- AI private message assistance
- global advanced search
- multi-driver live service tracking
- reputation system
- full appeals system
- advanced fraud scoring

Architecture should not block them.

But do not rush them.

---

## Quality gate

A feature should only move from idea to launch if:

- the behavior is clear
- user-facing wording is clear
- failure behavior is known
- build passes
- basic manual test passes
- data access is not scattered
- errors are handled
- empty state exists
- permissions are considered
- audit/ledger exists if money or Energy is involved
- documentation is updated

If these are not true, the feature should stay later.

---

## Definition of Done for V2 production work

Every production V2 step should include:

1. small scoped change
2. clear route or module affected
3. typed data model where needed
4. data access isolated
5. UI component kept readable
6. loading state if data is loaded
7. empty state if list can be empty
8. error state if request can fail
9. build green
10. browser check
11. docs updated if decision changed
12. commit pushed

Do not merge large unclear changes.

---

## Work style rule

Because Taivo manages the project hands-on, work must be easy to follow.

Each task should be:

- small
- explainable
- reversible
- build-tested
- committed separately

Avoid instructions that require too many simultaneous file changes unless necessary.

---

## 10 million user direction

The 10 million user goal should influence architecture, but not create premature complexity.

Prepare for scale through:

- clean modular code
- stable database schema
- indexes
- pagination
- server-side filtering
- image storage/CDN
- caching later
- background jobs later
- audit logs
- permissions
- monitoring
- rate limiting
- simple reliable flows

Do not overbuild distributed systems before real usage requires them.

---

## Old code usage rule

Old code is reference, not foundation.

Allowed:

- inspect old logic
- reuse proven SQL/RPC ideas
- reuse working Supabase table knowledge
- reuse translations where useful
- reuse simple helpers if clean

Not allowed:

- copy large old page files into V2
- copy mixed UI/data logic without refactor
- spread Supabase queries everywhere again
- bring old backup files into production structure
- keep temporary skeleton mock data as production

---

## Skeleton role

The V2 skeleton phase is useful.

Skeleton role:

- validate route structure
- validate module order
- validate UX logic
- validate product decisions
- guide implementation

Skeleton is not final production architecture.

Production implementation must cleanly separate data, features and UI.

---

## Conservative launch principle

If a feature might create instability, confusion or hidden maintenance burden, defer it.

Better:

small and reliable

Than:

large and fragile

Launch should prove that Selqiro works.

Advanced intelligence can come later.

---

## Final rule

Build Selqiro V2 as a clean, modular, reliable production system.

Use the old portal as a working reference.

Use the V2 skeleton as a UX reference.

Ship fewer features if needed, but make the shipped features stable.

---

## Launch exception: AI image category assist

AI image category assist is allowed in V2 Launch.

Reason:

It is useful, visible and user-confirmed.

It does not create hidden ranking or irreversible decisions.

Allowed launch behavior:

- analyze listing photos
- suggest category
- suggest title
- suggest brand/model if confident
- suggest service category in service mode
- user confirms or changes result

Not allowed:

- AI final category without confirmation
- AI-created categories outside category tree
- AI private message reading
- AI hidden ranking by quality
- AI auto-publishing

AI category assist must have manual fallback.

If AI fails, the user can still create the listing or service manually.

---

## Initial production source structure

V2 production source structure has started under:

src/

Initial folders:

- src/shared/supabase
- src/shared/auth
- src/entities/identity
- src/features/v2-shell

Purpose:

Create a clean place for production V2 logic before connecting real data.

This avoids putting new data logic directly into skeleton UI components.

First entity:

identity

First feature:

v2-shell

Next planned production step:

Create active identity data module and connect V2 header through that module.

---

## First production data module: active identity

The first V2 production data module connects active identity to the V2 shell.

Implemented production structure:

- src/entities/identity/api/getMyIdentities.ts
- src/entities/identity/api/getActiveIdentity.ts
- src/entities/identity/api/setActiveIdentity.ts
- src/features/v2-shell/components/V2IdentityBadge.tsx
- src/features/v2-shell/components/V2AccountActions.tsx

Rules followed:

- old SiteHeader was not copied
- active identity logic moved into identity entity API
- V2 shell uses feature component
- V2 route layout no longer owns identity data loading
- user email remains hidden from header
- active identity is visible

This is the model for future production modules.

---

## Listing entity production foundation

Listing entity production foundation has started.

Created:

- src/entities/listing/model/types.ts
- src/entities/listing/model/image.ts
- src/entities/listing/model/format.ts
- src/entities/listing/api/mappers.ts
- src/entities/listing/api/getProductListings.ts
- src/entities/listing/api/getListingById.ts

Rules followed:

- old marketplace page is used as reference only
- Supabase/RPC access is isolated into entity API
- V2 UI should use ProductListingCard and ProductListingDetail types
- listing image selection logic is separated from UI
- price, distance and location formatting are separated from UI

Next step:

Connect /v2/products to getProductListings through a small feature-level data component or hook.

---

## First V2 Product Discovery data connection

V2 Product Discovery now starts using the listing entity API for the organic results section.

Added:

- src/features/product-discovery/model/useProductDiscoveryListings.ts
- src/features/product-discovery/components/ProductListingCard.tsx
- src/features/product-discovery/components/ProductResultsSection.tsx

Rules followed:

- UI does not call Supabase directly
- ProductResultsSection uses a feature hook
- feature hook uses listing entity API
- listing entity API owns Supabase/RPC access
- loading, error and empty states exist

Current scope:

Only organic product results are connected.

Still skeleton:

- featured products
- related highlighted services
- filters actually affecting results
- pagination / infinite loading

Next step:

Add pagination and filter input flow through feature model.

---

## First V2 Listing Detail data connection

V2 Listing Detail now starts using the listing entity API.

Added:

- src/features/listing-detail/model/useListingDetail.ts
- src/features/listing-detail/components/ListingDetailPage.tsx

Updated:

- components/v2/listing/V2ListingDetailPage.tsx now wraps the feature component
- app/v2/listing/[id]/page.tsx passes route id to the feature component
- getListingById enriches seller name/slug from identity_profiles when possible

Rules followed:

- UI does not call Supabase directly
- feature hook calls listing entity API
- listing entity API owns Supabase access
- loading, error and empty states exist

Current scope:

Listing detail uses real listing data.

Still later:

- real contact action
- save listing
- related featured listings
- related services
- full translation handling
- exact public/private location precision model

---

## Listing detail data polish

After connecting V2 listing detail to real data, two small production polish fixes were added:

- numeric price strings are formatted with currency
- listing detail enriches seller name/slug from identity_profiles or legacy profiles when direct listing row does not contain seller fields

Reason:

Product Discovery RPC returns seller and price fields, but direct listing detail query may need enrichment.

The formatting and seller enrichment remain inside the listing entity layer, not UI components.

---

## Listing seller avatar support

V2 listing detail now supports seller avatar/logo.

Rules:

- seller avatar URL belongs in listing entity mapped data
- UI does not query seller logo directly
- getListingById enriches seller avatar from identity_profiles when available
- if avatar is missing, UI shows a simple initial fallback

This keeps seller visual data inside the listing entity layer.

---

## Listing detail seller consistency fix

A mismatch appeared between Product Discovery seller name and Listing Detail seller name.

Cause:

- Product Discovery used marketplace RPC seller fields.
- Listing Detail used direct listings table lookup and then legacy profile fallback.

Fix:

Listing Detail now first applies a marketplace listing snapshot for seller fields when available.

Then it enriches seller logo/avatar from identity_profiles by seller_slug or identity_id.

Fallback to legacy profiles only happens after identity profile enrichment.

This keeps Product Discovery card and Listing Detail seller identity consistent.

Later improvement:

Create a dedicated RPC such as get_marketplace_listing_by_id so Listing Detail does not need to read a marketplace snapshot from the listing feed.

---

## Listing detail seller avatar via public store RPC

Listing detail seller avatar enrichment now uses the existing public store/profile RPC when seller_slug is available.

Preferred enrichment order:

1. marketplace snapshot
2. get_store_by_slug by seller_slug
3. identity_profiles by slug
4. identity_profiles by identity_id
5. legacy profiles fallback

Reason:

The old public store/profile flow already resolves public avatar_url, banner_url and display name through get_store_by_slug.

This keeps Listing Detail consistent with public profile/store data.

---

## First V2 Public Profile data connection

V2 Public Profile now starts using the profile entity API.

Added:

- src/entities/profile/model/types.ts
- src/entities/profile/api/getPublicProfileBySlug.ts
- src/features/public-profile/model/usePublicProfile.ts
- src/features/public-profile/components/PublicProfilePage.tsx

Updated:

- components/v2/profile/V2PublicProfilePage.tsx wraps the feature component
- app/v2/profile/[slug]/page.tsx passes route slug to the feature component

Current scope:

- real public profile name
- real avatar/logo
- real banner
- real bio
- real location label
- real identity type

Still skeleton:

- product showcases
- listings
- services
- updates

---

## V2 Public Profile listings connection

The public profile "Müügis praegu" section now uses real listing data.

Added:

- src/entities/listing/api/getListingsBySeller.ts
- src/features/public-profile/model/usePublicProfileListings.ts
- src/features/public-profile/components/PublicProfileListingsSection.tsx

Logic:

- public profile entity provides identityId / legacyUserId
- listing entity loads public active listings for that seller
- UI displays loading, error, empty and success states
- Supabase access stays inside listing entity API

Current scope:

Only "Müügis praegu" is connected.

Still skeleton:

- product showcases
- services
- updates

---

## Public profile horizontal scroll containment

Public profile horizontal modules must not create page-level horizontal scrolling.

Rules:

- grid main column should use minmax(0, 1fr)
- left content column should use min-w-0
- horizontal card rows should be inside max-w-full overflow-x-auto containers
- cards should be flex-none with explicit width
- section can use overflow-hidden to keep visual boundaries stable

Reason:

Profile modules can have horizontal card rows, but scrolling must stay inside the row, not move the whole page.

---

## V2 My Area listings connection

The V2 My Area "Sinu kuulutused" section now uses real active identity listing data.

Added:

- src/entities/listing/api/getMyIdentityListings.ts
- src/features/my-area/model/useMyAreaListings.ts
- src/features/my-area/components/MyAreaListingsSection.tsx

Logic:

- My Area listings use get_my_identity_listings RPC
- RPC is wrapped inside listing entity API
- UI does not call Supabase directly
- loading, error, empty and success states exist
- edit/delete actions remain later

Current scope:

Only the My Area listings overview is connected.

Still later:

- edit listing modal
- image editing
- status change actions
- delete/restore
- store category assignment
- pagination / load more

---

## My Area listings row alignment

My Area listing rows should use fixed desktop columns.

Recommended desktop layout:

- listing image/title/info
- price
- status
- actions

Reason:

Prices, status badges and action buttons must not jump to different positions based on title length.

Mobile can stack naturally.

Desktop should stay aligned and easy to scan.

---

## Disabled unfinished actions

V2 UI should not show unfinished actions as fully active.

If an action is not implemented yet, it should be visibly disabled or clearly marked as coming later.

Example:

In My Area listings:
- "Vaata" works and opens listing detail
- "Muuda" is not implemented yet, so it is shown as disabled "Muuda hiljem"

Reason:

Quality-first launch means users should not click buttons that silently do nothing.

---

## V2 Listing Edit direction

Listing edit must be built in phases.

Do not copy the old large My Page edit implementation directly.

Editing affects live production content and should be more conservative than read-only pages.

Recommended route:

/v2/my-area/listings/[id]/edit

First implementation should be read-only owner-checked edit shell.

Saving comes later.

Image editing comes after basic text/status edit is stable.

AI category assist comes after manual edit is reliable.

---

## V2 Listing Edit read-only route

V2 Listing Edit first route has been added.

Route:

/v2/my-area/listings/[id]/edit

Current scope:

- loads listing
- checks authentication
- checks active identity / ownership
- shows read-only edit shell
- shows existing images
- shows basic fields
- shows details
- save button is disabled
- image editing is disabled

No production data is changed yet.

Next phase:

Add basic field save for title, description, price, condition and status.

---

## V2 Listing Edit basic save

V2 Listing Edit now supports safe basic field saving.

Editable fields:

- title
- description
- price
- condition
- status

The update is intentionally limited.

Not included yet:

- image editing
- category editing
- location editing
- dynamic details editing
- AI category assist

Architecture:

- UI uses useListingBasicsForm
- data update goes through listing entity API updateListingBasics
- search_text is rebuilt with buildListingSearchText
- owner check is done before update
- UI shows dirty, saving, saved and error states

This keeps editing small and testable.

---

## V2 Listing Edit date display

Listing edit should not expose raw ISO timestamps to users.

activeUntil is displayed through a small formatting helper.

Database value remains unchanged.

---

## V2 My Area listing action layout

My Area listing rows should not waste a separate column for "View".

The listing image/title/meta area opens the public listing.

The right action column contains:

- status selector
- edit link

This preserves horizontal room for listing content.

---

## V2 Listing visibility model

Public profile is a storefront, not a management view.

Rules:

- public profile: active + not expired listings only
- My Area: all owner listings, including active, paused and sold
- detail view: owner may open own paused/sold listing
- public direct link should not expose paused/sold listing as active public content
- inactive owner detail view must use active identity seller fallback if marketplace snapshot is missing

---

## V2 Listing status management location

Listing status is a management action, not a content edit action.

Rules:

- My Area listing row manages active / paused / sold
- Listing edit manages title, description, price and condition
- updateListingBasics must not update status
- this avoids stale edit forms overwriting listing status

---

## V2 Listing Edit primary image

Primary image source of truth is listing_images.

listings.image is only a fallback/snapshot for cards and legacy surfaces.

Primary image changes must go through RPC:

- set_listing_primary_image_v2
- owner check happens in database function
- selected image gets is_primary true and sort_order 0
- other images are made non-primary and sorted after it
- listings.image fallback is updated after listing_images update

Direct client update to listing_images should be avoided for this operation because RLS/table rules made it unreliable.

---

## V2 Listing Edit delete image

Image deletion is handled through Supabase RPC.

Rules:

- user must own listing
- image must belong to listing
- last image cannot be deleted
- deleting primary image promotes the next image
- listing_images remains the source of truth
- listings.image is updated as fallback/snapshot
- storage cleanup is attempted only after DB delete succeeds

Upload remains separate because it has more moving parts.

---

## V2 Listing image management UI

Image management actions should live near the image they affect.

UI rule:

- each thumbnail card owns its primary/delete actions
- avoid separate global action rows like "Tee pilt 7 esimeseks"
- keep text labels for accessibility and clarity
- upload/delete/primary logic remains separate APIs

---

## V2 Listing image upload input handling

When using file inputs, copy FileList before resetting input value.

Rule:

- const files = Array.from(input.files || [])
- then reset input.value
- pass File[] to upload handler

This prevents browsers from clearing the live FileList before upload begins.

Card image presentation should avoid excessive crop:
- use wider thumbnail ratio where possible
- use object-position tuning for product/listing images

---

## V2 Listing detail component ownership

V2 listing route imports components/v2/listing/V2ListingDetailPage.

That wrapper should delegate to the feature component:

src/features/listing-detail/components/ListingDetailPage

Gallery rules:

- thumbnails wrap into grid rows
- thumbnail is button and changes selected main image
- selected image state is UI-only
- listing_images remains source of truth for ordering
- parent layout uses minmax/min-w-0 to avoid overflow

---

## V2 Listing detail gallery reveal overlay

Auto-hidden gallery controls need a reliable reveal target.

Rule:

- if controls are hidden, render transparent overlay over main image
- overlay reveals controls on user interaction
- if controls are visible, remove overlay so arrow buttons are clickable
- selected image state remains UI-only

---

## V2 Listing detail mobile gallery

Mobile gallery should support swipe.

Rules:

- horizontal swipe changes selected image
- vertical movement should not trigger image change
- tap/reveal behavior remains separate from image order
- image ordering source remains listing_images

---

## V2 Listing detail mobile gallery pointer handling

Mobile gallery must support both vertical page scroll and horizontal image swipe.

Rules:

- overlay may be present while controls are hidden
- overlay must use touch-action: pan-y
- do not reveal controls on pointermove for touch overlay
- detect swipe on pointer down/up
- vertical movement should not trigger image change
- image order source remains listing_images

---

## V2 Listing detail horizontal thumbnail strip

Listing detail gallery should use a compact horizontal thumbnail strip.

Rules:

- thumbnail row scrolls horizontally inside gallery column
- thumbnails are fixed width and flex-none
- row must not widen the page
- thumbnail click changes selected image
- arrow controls remain optional navigation
- image ordering source remains listing_images

---

## V2 Listing detail image lightbox

Listing detail main image can open a larger lightbox view.

Rules:

- lightbox is UI-only
- selected image state is shared with gallery
- backdrop and close button close lightbox
- arrows can change selected image
- gallery image order remains listing_images

---

## V2 Listing edit image preview

Edit view and public detail view have different image goals.

Rules:

- edit preview should show as much of the uploaded image as possible
- object-contain is acceptable in edit view
- public detail can use more polished cover layout
- thumbnail number badges are unnecessary in edit image manager
- primary marker should remain visible

---

## V2 Products mobile image ratio

Do not change listing detail gallery when tuning product card images.

Rules:

- product card mobile image ratio can be adjusted independently
- detail gallery behavior should remain stable
- image/text card click opens listing detail
- image ordering source remains listing_images

---

## V2 Listing detail main image sizing

Listing detail main image should not crop important vehicle content on mobile.

Rules:

- use 4/3 visual ratio for the main image
- prefer object-contain for listing detail main image
- use neutral background behind contained images
- thumbnails remain horizontal scroll strip
- image ordering source remains listing_images

---

## V2 listing detail lightbox controls

Lightbox is separate from normal detail gallery.

Rules:
- do not change normal gallery when tuning lightbox
- lightbox uses separate control visibility state
- pointer swipe works on opened image
- arrows auto-hide after inactivity
- close button remains visible

---

## V2 Products card crop

Product discovery card images should fill their visual frame.

Rules:

- avoid object-contain if it creates gray/empty side bars
- prefer object-cover with tuned object-position
- keep rounded card/image corners
- do not change listing image source or ordering logic

---

## V2 My Area listing preview/expanded state

My Area overview stays compact but allows full owner management.

Rules:

- listing section preview limit is 5 rows
- "Vaata kõiki" expands to all loaded rows
- no separate route is needed for first version
- hook can load a larger owner-management batch
- status controls and edit route remain row-level actions

---

## V2 My Area listing search and filters

Owner listing management must support large inventories.

Rules:

- use server-side getMyIdentityListings filters where possible
- searchQuery, statusFilter and storeCategoryFilter are first-class hook inputs
- preview/expanded UI remains local state
- store categories are active-identity scoped
- category management and listing-category assignment are separate follow-up modules

---

## V2 store category hierarchy architecture

Store categories are owner-defined profile/store organization.

They are not part of the global Selqiro product category tree.

Source of truth:

- `store_categories`

Hierarchy model:

- adjacency list using `parent_id`
- root category has `parent_id = null`
- child category references another `store_categories.id`

Launch UI rule:

- V2 exposes two levels only
- root category
- direct child category

Long-term rule:

- the database model remains capable of deeper hierarchy
- adding another level later must not require replacing the table structure
- UI depth and database capability are separate concerns

Database protections:

- parent and child identity must match
- child identity cannot be null
- a category cannot reference itself
- recursive cycles are forbidden
- deleting a parent with children uses `ON DELETE RESTRICT`
- existing flat categories remain valid root categories

Listing assignment remains separate:

- `listing_store_categories` links listings to owner-defined store categories
- assigning categories to listings is a later feature step
- global marketplace category and owner store category must not be mixed into one business concept

Current RLS note:

- current management policy primarily checks `auth.uid() = user_id`
- future business staff/member permissions require a dedicated identity-membership RLS revision
- this hierarchy migration does not change existing RLS behavior

---

## V2 store category management display

The first V2 store category management module is read-only.

Structure:

- feature UI:
  `src/features/store-category-management/components/StoreCategoryManagementCard.tsx`
- loading hook:
  `src/features/my-area/model/useMyAreaStoreCategories.ts`
- composition:
  `components/v2/my-area/V2MyAreaPage.tsx`

Display rules:

- query categories by active `identity_id`
- load `parent_id` as part of the category model
- roots are rows where `parent_id` is null
- direct children are grouped below their root
- sort roots and children by `sort_order`, with name as fallback
- V2 UI renders two levels only
- database support for deeper levels remains independent from launch UI depth

Development sequence:

1. hierarchy display
2. root category creation
3. child category creation
4. rename
5. delete
6. listing assignment

Do not combine all management actions into one large implementation step.

---

## V2 store category card density and active identity refresh

Owner category management should remain compact even when an identity has many categories.

Display rules:

- root category cards use compact padding
- root names use a readable base font
- long category names wrap instead of being silently truncated
- management cards do not use fixed heights
- category counts stay on one line where possible
- direct children remain visually nested under their root

Active identity rule:

- category data is scoped to the current active identity
- listing category filters use the same active identity scope
- a future V2 identity switcher must trigger a shared active identity refresh
- category management and listing filters must not retain the previous identity's data
- identity switching should not require independent manual refreshes for each feature

Naming constraint status:

- `store_categories.name` is currently unrestricted `text`
- database length and sibling-name uniqueness constraints are not implemented yet
- existing category names must be audited before introducing those constraints

---

## V2 store category naming integrity

Store category naming rules are enforced at database level.

Canonicalization:

- trim the name
- collapse repeated whitespace
- preserve user-entered letter case for display
- compare sibling uniqueness case-insensitively

Validation:

- minimum length: 1 character
- maximum length: 60 characters
- every store category must have `identity_id`

Uniqueness scopes:

Root category:

- unique by `identity_id + lower(name)`
- applies where `parent_id is null`

Child category:

- unique by `identity_id + parent_id + lower(name)`
- applies where `parent_id is not null`

Consequences:

- different identities can use the same category names
- different root categories can contain children with the same name
- one sibling group cannot contain case-only or whitespace-only duplicates
- UI validation improves usability, but database constraints are authoritative

Creation and rename operations must handle:

- empty-name validation
- 60-character limit
- duplicate-name database errors
- active identity ownership
- database-normalized returned values

---

## V2 secure root store category creation

V2 store category writes use database RPCs.

Preferred flow:

UI component
→ feature hook
→ store-category entity API
→ Supabase RPC
→ database validation and authorization

Root creation RPC:

- `create_my_store_root_category_v2(text)`

Client contract:

- client supplies only `p_name`
- client does not choose `identity_id`
- client does not choose `user_id`
- client does not choose `parent_id`
- client does not calculate authoritative `sort_order`

Server contract:

- actor comes from `auth.uid()`
- active identity comes from `profiles.active_identity_id`
- identity access is verified in the database
- root category uses `parent_id = null`
- normalized database row is returned
- database constraints remain authoritative

Identity access helper:

- `current_user_has_identity_access(uuid)`
- private identity: active identity owned by current user
- business identity: current user has active business membership
- inactive identities are not accepted

Defense in depth:

- V2 writes use the RPC
- `store_categories` RLS also validates identity access
- direct legacy writes cannot use an inaccessible identity
- anonymous roles cannot execute category creation
- client-side validation is usability only, not authorization

Current compatibility note:

- `store_categories.user_id` currently records the acting/creating user
- future multi-staff business category management may require a dedicated
  identity-level permission and ownership model
- do not weaken current RLS before that model is designed

---

## V2 root store category creation feature

Root category creation follows the production module flow:

`StoreCategoryManagementCard`
→ `useMyAreaStoreCategories`
→ `createMyStoreRootCategory`
→ `create_my_store_root_category_v2`
→ database authorization and validation

Module responsibilities:

### Store-category model

Owns:

- `StoreCategory` type
- name maximum length
- client-side name normalization helper

### Store-category entity API

Owns:

- RPC invocation
- RPC result mapping
- database error mapping
- entity-level input validation

### My Area store-category hook

Owns:

- loading state
- category collection
- create-in-progress state
- root creation action
- category invalidation event handling

### Management UI

Owns:

- input state
- character counter
- disabled and saving states
- success and error messages
- rendering the hierarchy

Refresh architecture:

- successful mutations dispatch
  `selqiro:store-categories-changed`
- category hook instances listen for that event
- management display and listing filters reload together
- the event is local browser-state invalidation, not an authorization mechanism
- database authorization remains inside the RPC and RLS

Root creation rules:

- root means `parent_id = null`
- only the name is client input
- active identity is resolved server-side
- authoritative sort order is calculated server-side
- normalized stored row is returned
- identity isolation was browser-tested across multiple identities

Later improvements:

- a shared query cache may replace the local event mechanism if V2 data
  coordination becomes larger
- the future secure V2 identity switcher must invalidate all active-identity
  data, including store categories

---

## V2 secure child store category creation

Child category creation follows the same layered flow as root creation:

UI
→ feature hook
→ store-category entity API
→ `create_my_store_child_category_v2`
→ database authorization and validation

Client contract:

- send root category ID
- send child category name
- do not send identity ID
- do not send acting user ID
- do not calculate authoritative sort order

Server contract:

- actor is `auth.uid()`
- active identity comes from the authenticated user's profile
- active identity access is checked server-side
- parent category is locked and validated
- parent must belong to the active identity
- parent must be a root category
- created category inherits the active identity
- server calculates the next sibling sort order
- normalized created row is returned

Two-level V2 rule:

- launch management UI supports root and direct child only
- the V2 child RPC rejects a child category as the selected parent
- the underlying adjacency-list table may support additional levels through
  a future separately designed feature
- launch UI restrictions must not require replacing the database model later

Sibling uniqueness:

- duplicate names are rejected within the same parent
- the same child name can exist under another root
- the same names can exist under another identity
- database constraints remain authoritative

Required UI behavior:

- each root card may open one compact child creation form
- maximum name length is 60 characters
- character counter is shown
- only one child creation operation should be active at a time
- successful creation invalidates all mounted store-category views
- management hierarchy and listing category filters refresh together

---

## V2 child store category creation UI

Child creation follows:

`StoreCategoryManagementCard`
→ `StoreCategoryChildCreateForm`
→ `useMyAreaStoreCategories`
→ `createMyStoreChildCategory`
→ secure database RPC

UI rules:

- creation belongs visually inside the selected root card
- only one child form can be open at a time
- child form uses the shared 60-character naming rule
- success and validation messages remain local to the affected root
- child cards do not expose a further child-creation action
- successful mutations invalidate all mounted category views

---

## V2 hierarchical listing category filter direction

Owner and public listing filters must represent the category hierarchy.

Initial state:

- show `Kõik rubriigid`
- show root categories
- do not show every child as an unrelated flat filter

Root interaction:

- clicking a root selects it
- clicking a root reveals its direct children
- only one root group is expanded at a time
- root selection includes listings assigned directly to the root
- root selection also includes listings assigned to descendants

Child interaction:

- clicking a child keeps its root visually open
- child selection narrows results to the selected child scope
- V2 two-level UI means the child currently has no visible descendants

Data rule:

- do not duplicate listing-category links merely to support parent filtering
- a listing assigned to a child does not also need a stored parent link
- category ancestry is resolved by the query
- backend scope resolution should be recursive so deeper future trees do not
  require replacing the filter architecture

Shared UI direction:

- My Area and public profile should reuse the same hierarchy-filter foundation
- My Area and public profile may use different listing visibility queries
- public profile must continue to hide paused, sold and expired listings

---

## Hierarchical store-category scope for listing queries

Store-category ancestry is resolved server-side.

Data flow:

UI selected category ID
→ listing feature hook
→ listing entity API
→ `get_my_identity_listings`
→ recursive category scope
→ listing/category relation lookup

Scope semantics:

- no selected category:
  all listings matching the other filters
- selected root:
  root plus every descendant
- selected child:
  child plus every descendant below it

Architecture rules:

- the client sends one category ID
- the client does not fetch or construct descendant ID arrays
- the database owns ancestry traversal
- scope is restricted by active identity
- cycles are guarded during recursive traversal
- the existing RPC signature remains stable

Listing assignment rule:

- store only the category or categories explicitly selected for the listing
- do not add parent links automatically only for discovery/filter behavior
- parent filtering is derived from hierarchy
- this avoids duplicate links and inconsistent ancestry data

Future compatibility:

- V2 UI currently exposes two levels
- recursive server-side scope remains compatible with deeper future trees
- public profile filtering should reuse the same category-scope principle
- public profile listing visibility remains a separate concern:
  only active and non-expired listings are public

---

## V2 hierarchical store-category filter component

The listing category hierarchy now has a reusable presentation component:

- `StoreCategoryHierarchyFilter`

Data inputs:

- complete active-identity store category collection
- selected category ID
- all-categories sentinel value
- selection callback

The component owns:

- grouping direct children under roots
- root and child sorting
- currently expanded root
- root/child visual selection
- accessible expanded-state attributes
- one-expanded-branch behavior

The listing feature owns:

- selected category state
- resetting category state
- passing the selected UUID to the listing hook
- resetting preview expansion when a filter changes

The listing hook and entity API own:

- loading owner listings
- forwarding the selected UUID to the database RPC
- loading and error state

The database owns:

- active identity authorization
- recursive category ancestry
- root-plus-descendant scope resolution
- listing/category relation matching

Interaction rules:

- root click selects the root branch and expands children
- child click selects the child and keeps the root expanded
- all-categories selection closes the hierarchy
- clear-filters resets the hierarchy through selected-state changes
- the UI must not calculate descendant category IDs

Shared component direction:

- the same hierarchy-filter foundation should later be reused on public
  profiles
- My Area queries may include active, paused and sold owner listings
- public profile queries must continue to expose only active,
  non-expired listings

---

## Secure store-category rename operation

Store-category rename uses:

UI
→ feature hook
→ store-category entity API
→ `rename_my_store_category_v2`
→ database authorization and validation

Rename contract:

- accept category ID and new name
- resolve actor from `auth.uid()`
- resolve active identity from the authenticated user's profile
- verify access to the active identity
- verify that the category belongs to that identity
- update only the category name
- return the normalized updated category row

Hierarchy invariants:

- renaming a root keeps it as a root
- renaming a child keeps the same parent
- rename does not move a category
- rename does not change order
- rename does not change ownership or identity

UI direction:

- root and child cards use the same inline rename interaction
- only one category should be edited at a time
- edit mode shows:
  - input
  - 60-character counter
  - Salvesta
  - Tühista
- success refreshes every mounted store-category view
- duplicate and validation errors are shown near the edited category
- moving categories is a separate future feature

---

## V2 store-category inline rename UI

Rename flow:

`StoreCategoryRenameControl`
→ `useMyAreaStoreCategories`
→ `renameMyStoreCategory`
→ `rename_my_store_category_v2`
→ database authorization and validation

UI responsibilities:

- display the current name
- open one inline editor
- enforce the shared 60-character input limit
- show saving and validation states
- support cancel
- show a local success or error message

Feature-hook responsibilities:

- track `renamingCategoryId`
- prevent simultaneous category mutations
- invoke the entity API
- invalidate mounted store-category views after success

Database responsibilities:

- verify active identity access
- normalize the new name
- enforce sibling uniqueness
- modify only `name`
- preserve hierarchy and ordering

Delete remains a separate operation because it changes relations between categories and listings.

---

## Secure store-category deletion

Deletion flow:

UI confirmation
→ `useMyAreaStoreCategories`
→ store-category entity API
→ `delete_my_store_category_v2`
→ database authorization and relation cleanup

Allowed operations:

- delete one child category
- delete one root category that has no children

Forbidden operations:

- deleting a root that still has children
- automatic cascading deletion of child categories
- deleting a category from another identity
- deleting listings together with a category

Relation behavior:

- listings remain intact
- only `listing_store_categories` rows for the deleted category are removed
- RPC explicitly counts and deletes those relations
- the foreign key also provides cascade cleanup as defense in depth

RPC result:

- deleted category identity
- deleted display name
- former parent ID
- deleted level
- removed listing-link count

Required UI behavior:

- deletion requires explicit confirmation
- confirmation names the category being deleted
- confirmation explains that listings remain
- confirmation explains how many listing links may be removed when known
- roots with children show deletion as disabled with an explanation
- child categories and childless roots can expose the delete action
- successful deletion invalidates all mounted category views
- a deleted selected listing filter must reset to all categories
- only one category mutation may run at a time

---

## V2 store-category deletion UI

Deletion flow:

`StoreCategoryDeleteControl`
→ `StoreCategoryManagementCard`
→ `useMyAreaStoreCategories`
→ `deleteMyStoreCategory`
→ `delete_my_store_category_v2`
→ database authorization and relation cleanup

UI responsibilities:

- expose deletion for child categories
- expose deletion for childless root categories
- disable root deletion when children exist
- explain why deletion is disabled
- require explicit confirmation
- name the affected category
- explain that listings remain
- expose cancel and deleting states
- show the removed listing-link count after success

Feature-hook responsibilities:

- track `deletingCategoryId`
- prevent concurrent category mutations
- invoke the entity API
- invalidate every mounted category view after success

Listing-filter behavior:

- category views reload after deletion
- a selected category that no longer exists must reset to all categories
- the reset must also close the expanded hierarchy branch
- the client must not keep a stale deleted category UUID as an active filter

Database responsibilities:

- authorize against the authenticated user's active identity
- reject cross-identity deletion
- reject deletion of a root with children
- remove listing/category relations
- preserve all listings
- return the deleted category metadata and relation count

No automatic child deletion is allowed.
Moving or reordering categories remains a separate future feature.

---

## Secure listing store-category assignment

Assignment flow:

hierarchical listing-category selector
→ listing-category feature hook
→ listing entity API
→ `set_my_listing_store_categories_v2`
→ atomic `listing_store_categories` replacement

Operation boundary:

- listing basic-field save remains a separate operation
- status management remains in My Area
- image management remains separate
- store-category assignment has its own saving, success and error states

Database responsibilities:

- resolve the authenticated user
- resolve and authorize the active identity
- lock and verify the listing
- verify every selected category
- normalize duplicate and null category IDs
- replace the complete relation set atomically
- roll back the deletion if any insertion or validation fails

Data rules:

- store only categories explicitly selected by the owner
- do not duplicate parent links for selected children
- hierarchy is derived from `store_categories.parent_id`
- parent filtering is handled by recursive query scope, not duplicated relations
- an empty selected set is valid and removes all store-category relations

Current identity rule:

- V2 assignment requires `listings.identity_id`
- legacy user-only listings must be migrated to identity ownership before using this RPC

RPC result:

- listing ID
- normalized selected category IDs
- assigned category count
- removed previous-link count

---

## V2 listing store-category client assignment layer

Client architecture:

`ListingStoreCategoryAssignmentCard`
→ `useListingStoreCategoryAssignment`
→ listing entity APIs
→ secure assignment RPC

Entity APIs:

- `getListingStoreCategoryIds`
  loads current explicit relation IDs
- `setListingStoreCategories`
  replaces the explicit relation set through the RPC

Hook responsibilities:

- retain the last saved category set
- retain the current selected category set
- detect unsaved changes independently of array order
- support selecting, clearing and resetting
- expose separate loading and saving states
- reload local saved state from the RPC result after success

Presentation responsibilities:

- combine relation IDs with the active identity category tree
- display root names directly
- display child names with their root path
- distinguish missing or stale category references
- keep this operation independent of listing basics and images

The current card is read-only for connection verification.
The next UI version adds hierarchical explicit selection and a separate save action.

---

## V2 listing store-category hierarchical assignment UI

UI flow:

`ListingStoreCategorySelector`
→ `ListingStoreCategoryAssignmentCard`
→ `useListingStoreCategoryAssignment`
→ `setListingStoreCategories`
→ `set_my_listing_store_categories_v2`
→ `listing_store_categories`

Selector responsibilities:

- render root categories
- group direct children under their root
- keep every root and child selection independent
- display selected and unselected states clearly
- support multiple explicit selections
- avoid implicit parent or child mutations
- warn when deeper unsupported UI levels exist

Assignment-card responsibilities:

- combine active-identity categories with current listing relation IDs
- expose the selected count
- expose unsaved-change state
- provide clear, reset and save actions
- display loading, saving, success and error states
- prevent saving before the existing assignment set has loaded
- prevent saving stale missing category references

Hook responsibilities:

- retain the last saved normalized category set
- retain the current selected normalized category set
- compare sets independently of array order
- support toggle, clear and reset actions
- save the complete selected set atomically
- replace saved local state from the RPC result

Operation boundaries:

- listing basics remain a separate save operation
- image management remains separate
- listing status remains managed from My Area
- store-category assignment changes only `listing_store_categories`

Data principle:

- only explicit relations are stored
- parent filtering includes descendants through recursive database scope
- parent relations are not duplicated merely to support filtering

---

## V2 public-profile hierarchical store-category filtering

Public filter flow:

`PublicProfileStoreCategoryFilter`
→ selected category state in `PublicProfileListingsSection`
→ `getStoreCategoryScopeIds`
→ `usePublicProfileListings`
→ `getListingsBySeller`
→ `listing_store_categories`
→ publicly visible listings

Category ownership boundary:

- the viewed public profile supplies the category `identity_id`
- the current viewer active identity is irrelevant to this category query
- changing the viewer active identity must not change the viewed profile tree
- switching the viewed profile clears the previous category selection

Scope semantics:

- `null` means all publicly visible listings
- a root category resolves to the root and every descendant
- a child resolves to the child and every possible descendant
- an invalid or stale category resolves to an empty scope
- an empty explicit scope returns no listings
- recursive scope supports future deeper category levels

Query behavior:

- without a category filter, no category relation join is required
- with a category filter, use an inner `listing_store_categories` relation
- a listing matches when it has at least one explicit relation inside the scope
- parent filtering works through scope expansion
- parent relations are not automatically duplicated on listings

Public visibility boundary:

- listing identity must match the viewed profile
- listing status must be `active`
- listing expiration must be in the future
- paused, sold and expired listings remain invisible
- category filtering must never weaken these rules

UI behavior:

- render all-listings and root pills initially
- open direct children only for the active root
- selecting a root immediately applies the branch filter
- selecting a child applies a narrower filter
- selecting another root closes the previous branch
- selecting all closes the branch and removes the filter
- current UI renders two visible levels while the data scope remains recursive

---

## V2 secure active-identity switching

Canonical switch flow:

`V2IdentityBadge`
→ `useV2IdentitySwitcher`
→ `setActiveIdentity`
→ `set_my_active_identity_v2`
→ validated update of `profiles.active_identity_id`

Database boundary:

- RPC resolves the authenticated user through `auth.uid()`
- RPC validates the target active identity
- RPC validates private ownership or active business membership
- RPC serializes concurrent switches through a profile-row lock
- RPC returns the selected identity summary and whether the value changed
- authenticated role may execute the RPC
- anon role may not execute the RPC

Legacy compatibility:

- a trigger validates every authenticated direct update of `profiles.active_identity_id`
- the old application may continue using its direct update path
- inaccessible and empty identities remain blocked
- trusted postgres/backend operations without an end-user JWT remain possible

V2 client boundary:

- `setActiveIdentity` accepts only `identityId`
- V2 code must not write `profiles.active_identity_id` directly
- V2 code must not trust a client-supplied user ID
- successful RPC response becomes the immediate active identity state

Identity list loading:

- `get_my_identities` is the authoritative accessible-identity list
- slug is read from the RPC response
- no secondary `identity_profiles` browser query is required
- this avoids recursive business-membership RLS evaluation

Owner-route refresh:

- My Area and other active-identity owner modules require a full refresh after a real switch
- listing detail and edit pages require a refresh because ownership can change
- public profile pages remain tied to their route slug and are not automatically reloaded or redirected

Listing ownership precedence:

1. when `listing.identity_id` exists, ownership requires equality with the active identity
2. when `listing.identity_id` is null, legacy `listing.user_id` may be used
3. account ownership alone never overrides an existing listing identity

This precedence must remain consistent across:

- editable-listing loading
- listing-detail owner visibility
- basic listing updates
- listing images
- listing status
- store-category assignment

---

## Public profile compact and expanded modules

Public profile content must remain easy to scan on mobile.

Rules:

- compact content is a horizontal preview
- expanded content is a vertical responsive grid
- view state is independent from listing category filters
- filter changes must not reset the expanded state
- only profile sections with real content are rendered
- zero total listings hides the complete listing section
- zero filtered listings keeps the section and filters visible
- mock showcase and service content must not appear as production profile data
- product showcases and services can reuse the same compact/expanded component after their real entity APIs are connected

## V2 product showcase media and content activity lifecycle

### Product showcase role

Product showcases are identity-owned public-profile portfolio content.

They are separate from:

- marketplace listings;
- marketplace search;
- services;
- Selqiro global product categories;
- identity-owned store categories.

A product showcase can represent a completed job, a product example,
previous experience or other portfolio content without claiming that the
item is currently for sale.

### Product showcase image architecture

The first production image-management implementation uses these rules:

- a showcase is saved as a draft before images are uploaded;
- the stable showcase ID scopes all related image operations;
- images are stored through the dedicated showcase image data model;
- an identity can manage only showcases belonging to its active identity;
- a showcase supports at most 10 images;
- accepted source formats are JPG, PNG and WEBP;
- the maximum source file size is 10 MB;
- one image is selected as the primary image;
- deleting or changing the primary image is handled through server RPCs;
- publishing is rejected unless at least one image exists;
- legacy `image_url` remains available for compatibility;
- legacy `external_url` values remain preserved but are not exposed as
  clickable links in the current V2 interface.

Permanent showcase deletion is a separate future operation. It must remove:

1. the identity-owned showcase row;
2. all related image rows;
3. all related Storage objects.

Database rows and Storage files must not be allowed to become orphaned.

Published showcase data still needs a separate public-profile query and UI
connection. Draft and archived showcases must remain owner-only.

### Locked content activity contract

Content activity represents the latest owner confirmation that public
information is still current.

The lifecycle must keep these meanings separate:

- `created_at` is the original creation time and never resets;
- `published_at` is the first publication time and never resets;
- `updated_at` records a substantive content change;
- `last_confirmed_at` records the latest owner freshness confirmation;
- `active_until` defines public visibility expiry.

Activity periods:

- marketplace listing: 90 days;
- service: 365 days;
- product showcase: 365 days.

All activity timestamps must be calculated server-side using database time.

For published content, a substantive owner edit must set:

- `updated_at = now()`;
- `last_confirmed_at = now()`;
- `active_until = now() + the content activity period`.

An explicit freshness confirmation without a content edit must set:

- `last_confirmed_at = now()`;
- `active_until = now() + the content activity period`;

and must not change `updated_at`.

The new period always starts from the confirmation or edit time. Remaining
days from the previous period are not accumulated.

### Status and expiry separation

Publication status and expiry are separate concepts.

An expired item does not require a background job to rewrite its status.
Public queries exclude content whose `active_until` is not in the future.

Owner views may continue to show the stored publication status together with
a calculated state such as:

- active;
- expiring soon;
- expired and requiring confirmation.

Editing must not automatically publish:

- paused listings;
- sold listings;
- draft showcases;
- archived showcases;
- hidden or otherwise non-public services.

Reactivation of expired content must be explicit where an edit would make
previously invisible content public again.

### Ranking and freshness safety

Renewing activity must not:

- change the original creation time;
- change the first publication time;
- add a new-content badge;
- move content to the top as if newly created;
- grant an advertising or ranking advantage.

The activity lifecycle exists only to keep public information current.

The owner UI should later provide:

- an advance warning 30 days before expiry;
- a stronger warning 7 days before expiry;
- individual confirmation controls;
- selection-based bulk confirmation;
- expired-content recovery without data loss.

The first isolated lifecycle implementation should be added to product
showcases before the same pattern is applied to services and listings.

### Implemented product-showcase lifecycle checkpoint — 2026-07-28

The linked production database now contains the product-showcase activity lifecycle introduced by migration `20260726150000_add_product_showcase_activity_lifecycle.sql`.

Data model:

- `product_showcases.last_confirmed_at timestamptz`;
- `product_showcases.active_until timestamptz`;
- published rows must have a valid activity interval;
- existing published rows received a fresh transition period of 365 days.

Server-side lifecycle:

- `set_product_showcase_content_activity_v2()` preserves first publication time and renews still-active published content after substantive edits;
- `touch_product_showcase_after_image_change_v2()` handles real gallery inserts, updates and deletes;
- `confirm_my_product_showcase_activity_v2(uuid)` performs explicit owner confirmation without changing `updated_at`;
- expired content edits do not silently reactivate public visibility.

Visibility:

- anonymous readers see only `status = 'published'` rows whose `active_until` is in the future;
- unrelated authenticated readers have the same public boundary;
- authorized identity members retain owner access to active, expired, draft and archived rows;
- public image-row access follows the parent showcase activity boundary;
- the separate identity-member image policy preserves owner access.

Performance:

- `product_showcases_identity_activity_idx` supports identity, status, expiry and profile-order access patterns;
- activity confirmation does not change ranking or make old content appear newly created.

Storage boundary:

- `product-showcase-images` is still a public bucket;
- RLS protects database rows and discovery paths, not an already known direct public object URL;
- a future private-bucket design must use signed URLs and must be implemented as a separate migration plus application rollout.

### Implemented product-showcase owner activity UI — 2026-07-29

The owner management view now consumes the production lifecycle fields `last_confirmed_at` and `active_until`.

Client rules:

- activity state is calculated from the server-provided expiry timestamp;
- hydration-safe time evaluation starts after the component mounts;
- the comparison clock refreshes once per minute;
- active content has more than 30 days remaining;
- warning content has 8–30 days remaining;
- urgent content has 1–7 days remaining;
- expired or invalid published content is not counted as publicly active;
- draft and archived content has no public-activity presentation;
- the UI calculation does not mutate lifecycle data or influence ranking.

A short-lived 366-day label can appear immediately after a status RPC because the client clock can predate the newly generated server timestamp by a few seconds. A refresh resolves the presentation to 365 days. This does not represent an incorrect database interval.

Permanent deletion remains a separate security-sensitive workflow. It must remove the owner-authorized showcase row, dependent image rows and corresponding Storage objects without exposing a partial-delete state.

### Implemented product-showcase permanent-deletion foundation — 2026-07-30

Permanent deletion is a coordinated database-and-Storage workflow rather than a direct client-side table delete.

Production invariants:

1. Only an active-identity archived showcase can be prepared.
2. Preparation places a UUID deletion token and timestamp on the showcase.
3. A deletion token freezes parent content, status changes and all gallery mutations.
4. Archived or deleting showcases reject new Storage uploads and image-row insertion.
5. The preparation manifest includes registered gallery paths and orphaned objects beneath the showcase folder.
6. Database deletion is rejected while any corresponding Storage object remains.
7. Cancellation is permitted only before registered Storage cleanup begins.
8. Once cleanup is partial, the workflow must be retried to completion.
9. Final deletion removes the parent and dependent image rows transactionally.
10. Ownership and active-identity access are revalidated inside each security-definer RPC.

Storage objects must be removed through the Storage API, not by direct SQL against `storage.objects`. Cross-member business-identity cleanup requires a trusted server environment because browser Storage deletion is scoped to the uploader's own path.

The service/secret key must never be included in a client bundle. The next layer is an authenticated Next.js server route that validates the user's session, prepares the deletion, removes every manifest path with the server client and finalizes the database deletion.

### Implemented trusted product-showcase deletion orchestration — 2026-07-30

Permanent product-showcase deletion now has a trusted Next.js server layer above the production database foundation.

Request boundary:

1. The browser submits only the archived showcase ID and its current user access token.
2. The server verifies the token through Supabase Auth.
3. A user-scoped Supabase client calls the preparation RPC so `auth.uid()`, active identity and membership checks remain authoritative.
4. The server accepts only the Storage manifest returned by the database.
5. Every manifest path is validated against the requested showcase folder before privileged deletion.
6. A server-only service-role client removes the Storage objects in bounded batches.
7. The user-scoped client calls the final RPC with the database-issued UUID deletion token.
8. A narrow service-role existence check resolves a concurrent already-completed deletion as idempotent success.

Security invariants:

- the service-role key is never exposed to the browser;
- client input cannot select arbitrary Storage objects;
- database RPCs are not replaced with service-role ownership decisions;
- malformed, unauthenticated and non-archived requests fail before destructive work;
- partial Storage cleanup remains retryable through the database deletion lock;
- route responses use `Cache-Control: no-store`;
- server errors expose a request ID but not privileged internal details.

The route has passed a complete local Auth, HTTP, database and real Storage API E2E test, including cleanup of an object stored below another uploader's user-ID directory.

### Implemented product-showcase deletion owner UI — 2026-07-31

The trusted server deletion workflow now has an owner-facing management UI.

Client sequence:

1. The permanent-delete control is shown only when the local entity status is `archived`.
2. The owner opens an inline destructive confirmation panel.
3. The owner must enter the normalized showcase title exactly.
4. The browser retrieves the current authenticated session token.
5. The browser sends only the showcase UUID to `POST /api/product-showcases/delete`.
6. The trusted server and database perform all authoritative authorization and deletion checks.
7. After successful completion, the management hook removes the showcase from local state.
8. The owner receives success feedback without requiring a full page reload.

Client safety invariants:

- title confirmation is never treated as authorization;
- the browser cannot submit Storage paths or a deletion token;
- draft and published showcases have no permanent-delete control;
- the server still rejects any non-archived showcase even if client code is bypassed;
- saving, status changes and deletion are mutually exclusive;
- confirmation cannot be cancelled while final deletion is running;
- a failed deletion leaves the confirmation open and displays the server-safe error beside the affected showcase;
- a successful deletion cannot be reintroduced by an older in-flight list request.

The complete flow has passed manual browser testing in addition to the previously completed Auth, HTTP, database and Storage E2E test.

### Implemented public product-showcase profile read model — 2026-08-01

Public profile product-showcase reads now use a dedicated minimal model rather than the owner-management entity.

Read sequence:

1. Resolve the public profile and its stable identity UUID.
2. Query `product_showcases` for the identity, `published` status and `active_until > request time`.
3. Map and validate UUIDs, dates, status and identity ownership on the client boundary.
4. Query all matching `product_showcase_images` rows in one bounded request.
5. Sort each gallery by primary flag, sort order, creation time and ID.
6. Drop any showcase that has no usable public image.
7. Render the resulting immutable public model.

Privacy and scalability properties:

- the public select excludes `uploaded_by_user_id`, `storage_path` and `external_url`;
- no owner mutation APIs are imported into the public-profile feature;
- gallery loading does not create an N+1 query pattern;
- showcase and image result sizes are bounded;
- database RLS remains authoritative for anonymous and authenticated viewers;
- client-side validation is defense in depth, not authorization.

Public UI invariants:

- no section is rendered for an empty public result;
- compact cards are horizontally contained and do not widen the page;
- expanded cards use a one-column mobile and two-column wider layout;
- the selected card image and fullscreen image remain synchronized;
- fullscreen navigation supports keyboard and pointer input;
- body scrolling is restored on every lightbox cleanup path;
- long descriptions are measured with a null-safe `ResizeObserver` flow before showing the expansion control.

### Implemented listing return-navigation foundation — 2026-08-01

Listing detail navigation now has a shared tab-local return-context boundary.

Stored return fields:

- context version and unique token;
- trusted same-origin source route;
- source type;
- listing ID;
- absolute `scrollY`;
- listing-card viewport offset;
- creation timestamp with a short validity window.

Restoration rules:

1. Save the context immediately before client-side detail navigation.
2. Mark the source browser-history entry with the same token.
3. Restore only when the current route, source type and history token match.
4. Wait until the source listing collection has completed loading.
5. Prefer aligning the original card to its former viewport offset.
6. Fall back to the saved absolute scroll position when the card is unavailable.
7. Repeat alignment across short render delays to tolerate asynchronous layout changes.
8. Clear the context after successful restoration.

The storage boundary is `sessionStorage`; no navigation history is written to Supabase or analytics. The design is extensible to public-profile UI state without coupling listing entities to profile components.

### Public-profile listing return-state extension — 2026-08-01

The tab-local listing return context now has an optional public-profile state payload:

- `showAll`;
- `selectedCategoryId`;
- `expandedRootId`;
- `horizontalScrollLeft`.

Public-profile restoration sequence:

1. Validate the same-origin profile URL and matching history token.
2. Restore the category and expanded/compact UI state.
3. Resolve the category scope IDs.
4. Wait until the listing request associated with the current `categoryScopeKey` has settled.
5. Render the correct filtered listing collection.
6. Restore horizontal row position when the compact view is active.
7. Align the original listing card to its previous viewport position.
8. Clear the temporary return context.

The public listing data hook stores an internal `resolvedScopeKey`. A render whose requested category key differs from the resolved key is exposed as loading, even before React runs the new request effect. This prevents stale query results from triggering premature scroll restoration.

### Coordinated public-profile expansion state — 2026-08-02

The public profile now owns a single expansion state instead of allowing independent large child sections to remain open simultaneously.

State boundary:

- `PublicProfilePage` owns the active expanded section;
- product showcases receive controlled `expanded` and `onExpandedChange` props;
- listings receive controlled `showAll` and `onShowAllChange` props.

Behavioral rules:

1. Opening product showcases closes expanded listings.
2. Opening listings closes expanded product showcases.
3. Store-category controls are mounted only in expanded listings mode.
4. Compact listings mode clears hidden category state after the profile return state has been prepared.
5. Listing-return restoration remains authoritative and may reopen listings before card-position restoration.
6. No database or persistent profile preference is used for this transient presentation state.

This keeps the public page easier to scan on narrow screens while preserving the previously implemented return-navigation contract.

### Public product-showcase pointer-swipe boundary — 2026-08-02

The public product-showcase gallery now uses a local Pointer Events gesture boundary.

Gesture rules:

1. Record the pointer start coordinates only for non-mouse pointers and multi-image galleries.
2. Accept a swipe only when horizontal movement reaches the minimum threshold and clearly dominates vertical movement.
3. Use `touch-action: pan-y` so vertical document scrolling remains native.
4. In expanded card mode, update the selected image without opening the lightbox.
5. Suppress the synthetic post-swipe click for a short interval.
6. In the lightbox, reuse the existing previous/next image functions and reschedule control auto-hide.
7. Do not attach card-level image swipe capture in the compact horizontal showcase row.
8. Preserve thumbnail, keyboard, arrow-button and modal-close navigation as independent accessible controls.

This is transient presentation behavior only. It does not add persistence, analytics, database writes or new public data fields.

Real-device verification on the Vercel deployment confirmed that the pointer boundary behaves correctly on a phone: horizontal swipes change images, vertical movement keeps native page scrolling, and normal taps remain available for opening the lightbox.

### Public showcase gallery component boundary — 2026-08-02

The public product-showcase presentation is now split across two focused components.

`PublicProfileProductShowcasesSection` owns:

1. public showcase data loading;
2. compact versus expanded section layout;
3. card collection rendering;
4. title, category and description presentation;
5. long-description overflow measurement;
6. parent-controlled section expansion.

`PublicProfileProductShowcaseGallery` owns:

1. gallery-selected image state;
2. main image and thumbnail rendering;
3. previous/next navigation;
4. full-screen lightbox lifecycle;
5. keyboard and modal-close behavior;
6. body scroll locking;
7. control auto-hide timing;
8. pointer-swipe gesture handling.

The boundary is presentation-only. It does not change public data minimization, API contracts, database state, storage paths or navigation state.

### Public showcase description component boundary — 2026-08-02

Public product-showcase text presentation now has a dedicated component boundary.

`PublicProfileProductShowcaseDescription` owns:

1. description expansion state;
2. DOM measurement state and refs;
3. initial animation-frame measurement;
4. responsive `ResizeObserver` measurement;
5. compact and expanded line-clamp selection;
6. the accessible expand/collapse control.

`PublicProfileProductShowcasesSection` continues to own:

1. public showcase data loading;
2. compact versus expanded section layout;
3. card collection and card composition;
4. title and category presentation;
5. gallery and description component composition;
6. parent-controlled section expansion.

The boundary is presentation-only and does not change API contracts, public data minimization, database state, storage paths or navigation state.

### V2 service owner-display boundary — 2026-08-02

The owner-facing V2 service display now follows the entity → feature model → feature component boundary.

`src/entities/service/model/types.ts` owns:

1. service status and price-type unions;
2. the normalized owner-facing `Service` entity shape.

`src/entities/service/api/getMyServices.ts` owns:

1. UUID and row normalization;
2. explicit field selection from `public.services`;
3. active-identity filtering;
4. deterministic owner ordering;
5. bounded result size;
6. database error translation.

`src/features/service-management/model/useMyServices.ts` owns:

1. authentication and active-identity resolution;
2. loading, error and service collection state;
3. stale-request protection;
4. active-identity change reloads;
5. manual refresh.

`MyServicesSection` owns owner-facing presentation states and compact versus full list display.

The database contract remains the existing `public.services` table with RLS. This patch adds no migration and performs no direct service mutation.

### Global service taxonomy — 2026-08-03

`public.service_categories` is the canonical global taxonomy for services.

It is intentionally separate from `public.store_categories`:

- `service_categories` supports platform-wide service discovery, filtering, AI suggestions and related-service grouping;
- `store_categories` remains identity-scoped and organizes one profile's marketplace listings.

The service taxonomy uses stable text codes with localized labels. `parent_code` is a self-reference. V2 renders exactly two levels, while the persistence model allows future deeper trees.

Integrity is enforced in the database:

1. the selected root must be active and have `parent_code is null`;
2. an optional child must be active and belong to the selected root;
3. a child cannot exist without a root;
4. both values may be null for an incomplete draft;
5. `trg_services_validate_category_pair_v2` applies the rule to inserts and category updates.

Public clients have read-only access to active taxonomy rows. Mutation remains migration/admin controlled.

### Service category client boundary — 2026-08-03

The global service taxonomy is consumed through a dedicated entity and feature boundary.

`service-category/model/types.ts` owns:

1. stable category and selection shapes;
2. code validation;
3. deterministic ordering;
4. projection of the self-referencing taxonomy into the two-level V2 tree;
5. detection of deeper and orphaned rows.

`getServiceCategories.ts` owns the bounded read-only query of active global taxonomy rows.

`useServiceCategories.ts` owns loading, error, refresh and stale-request protection.

`ServiceCategorySelector` owns:

1. root and optional direct-child controls;
2. automatic child clearing when the root changes;
3. invalid-value recovery;
4. loading, error and empty states;
5. responsive one-column/two-column presentation.

The selector emits stable database codes. It performs no mutation and is designed to be reused by service create and edit forms.

### Service draft creation boundary — 2026-08-04

Service creation now follows the established entity → feature → UI boundary.

`service/model/types.ts` owns the writable input shape and field limits.

`saveMyService.ts` owns:

1. normalization and client-side integrity checks;
2. the `save_my_service_v2` RPC contract;
3. database error translation;
4. mapping the returned database row through the shared service mapper;
5. verification that a create operation returned a draft.

`useMyServices.ts` owns:

1. active-identity presence checks;
2. single-flight write protection;
3. returned identity verification;
4. local upsert and deterministic sorting;
5. the public mutation busy state.

`ServiceDraftCreateForm.tsx` owns create-only form state and validation. The form deliberately excludes images, coordinates, editing, lifecycle transitions and deletion.

The management list resolves stored category codes through the global taxonomy read boundary rather than displaying machine codes.

### Product-showcase management preview geometry — 2026-08-04

The owner management card treats image geometry and textual content independently.

A long `product_showcases.description` may contain up to the database limit, but it must not control the image-column height. Desktop cards therefore use a fixed 140 px media frame with top alignment, while the management description is a four-line preview.

The canonical full description remains unchanged and is exposed by the edit workflow. This is a presentation-only boundary; no product-showcase data or public-profile behavior changed.

### Service draft editing boundary — 2026-08-04

Service editing reuses the existing `save_my_service_v2` command boundary instead of adding a second write path.

The feature layer must prove all of the following before an existing service ID is sent:

1. an active identity exists;
2. the ID belongs to a service already loaded for that active identity;
3. the service is in `draft` status;
4. no other service write is in progress.

After the RPC returns, the client verifies identity ownership and that the status remains `draft`, then performs a deterministic local upsert.

The current form does not own service image or coordinate fields. The API therefore reads and preserves those values during an edit so a partial form cannot silently erase data owned by later modules.

Published and archived editing is intentionally unavailable. Status lifecycle remains a separate command and UI patch.

### Service lifecycle command boundary — 2026-08-05

Service lifecycle transitions use the existing security-definer `set_my_service_status_v2` RPC. Browser code does not update the `services` table directly.

The client feature applies a deliberately narrow transition matrix:

1. `draft` may transition only to `published`;
2. `published` may transition only to `archived`;
3. `archived` may transition only to `draft`.

Before the RPC call, the feature verifies that the service is present in the active identity's loaded collection and that no create, edit or lifecycle write is already in progress. After the RPC returns, identity ownership, service ID and resulting status are verified before the local collection is updated.

The database remains authoritative for ownership, accepted statuses and `published_at`. The UI transition matrix prevents confusing arbitrary jumps but does not replace server authorization.

Public reading, image management, deletion and service discovery are separate architectural boundaries.

### Service image persistence boundary — 2026-08-05

`public.service_images` is the canonical gallery table for services. `services.image_url` remains the denormalized primary-image cache used by compact cards and future discovery reads.

The image foundation follows these boundaries:

1. image rows are identity-owned and reference both the service and uploader;
2. a trigger rejects cross-identity parent/image combinations;
3. one partial unique index permits only one primary image per service;
4. public table reads require a published parent service;
5. owner reads use identity membership;
6. direct table writes are unavailable to anon and authenticated clients;
7. Storage writes require the authenticated user's path, active identity ownership and a draft parent service;
8. bucket validation limits uploads to JPEG, PNG or WEBP and 10 MB.

The bucket is public for efficient image delivery, while object mutation remains authorization-controlled. The next command boundary must register uploaded objects through SECURITY DEFINER RPCs, synchronize `services.image_url`, enforce the ten-image limit and select deterministic fallback primaries after deletion.

A service is allowed to exist and be published without an image.

### Service image command boundary — 2026-08-05

All ordinary service-image table writes are mediated by three SECURITY DEFINER RPCs. Each command locks the parent `services` row before counting or reordering images, which serializes concurrent writes for the same service and protects the ten-image limit.

The command boundary proves:

1. authenticated caller;
2. active identity;
3. identity membership;
4. parent-service ownership;
5. draft-only mutation;
6. user/service Storage path scope;
7. deterministic primary-image and ordering invariants;
8. synchronized `services.image_url` cache.

`delete_my_service_image_v2` deliberately returns the deleted `storage_path` and URL manifest rather than deleting the Storage object inside PostgreSQL. The browser data layer must remove the object after the database command succeeds. If registration fails after an upload, the browser data layer must compensate by removing the newly uploaded object.

The service-image gallery is optional, so deletion of the final image is allowed and clears the denormalized primary-image cache.

### Service-image browser/server data boundary — 2026-08-05

Service-image mutation uses two deliberately asymmetric multi-step flows.

Upload flow:

1. validate the browser file;
2. upload it to `service-images`;
3. derive its public URL;
4. register it through `add_my_service_image_v2`;
5. compensate by deleting the Storage object only when registration has not committed.

The `databaseRegistered` boundary prevents a post-commit mapper or response-validation error from deleting an object that is already referenced by `service_images` and possibly by `services.image_url`.

Delete flow:

1. browser sends only service ID and image ID with its access token;
2. the Node route validates the token;
3. a user-scoped Supabase client calls `delete_my_service_image_v2`;
4. the RPC returns the trusted Storage path after ownership and draft-state checks;
5. the route validates the returned path shape;
6. a service-role client removes only that Storage object.

Database deletion is authoritative. Storage cleanup failure is returned as `storageCleanupFailed`, producing an orphaned object rather than a broken database reference. A later cleanup job can safely remove such orphans.

### Service-image management UI boundary — 2026-08-05

`ServiceImageManager` is a draft-only presentation/controller layer. It imports the service-image entity API and model, but it does not import a Supabase client or access database tables directly.

The parent `useMyServices` hook exposes a narrow local-cache mutation, `updateServiceImageUrl(serviceId, imageUrl)`. This keeps the service card synchronized after image operations without issuing an unrelated full reload.

Busy-state coordination is identity-section scoped: while an image mutation is active, other service writes are disabled. This prevents status publication from racing with an unfinished image upload or deletion.

Responsive management cards use a mobile-first two-column layout:

- fixed compact media column;
- `minmax(0,1fr)` content column;
- clamped long text;
- adaptive button grids;
- breakpoint restoration for tablet and desktop.

The responsive change is presentation-only and does not alter service or product-showcase persistence contracts.

### Mobile file-picker boundary — 2026-08-05

System gallery selection and Storage upload are separate lifecycle phases. The source `<input type="file">` must retain its selected files until browser-side preparation has completed.

The compatible sequence is:

1. clear the old input value immediately before opening the picker;
2. receive and copy the new `FileList`;
3. prepare and validate each copied file;
4. upload/register the prepared file;
5. clear the input after the operation finishes.

This avoids invalidating Android content-backed file handles too early while still allowing the same photo to be selected again. MIME inference and optional HEIC/HEIF conversion belong in the entity API, not in the React presentation component.

### Public profile services — 2026-08-08

Published services are read directly through the browser Supabase client under existing RLS. No public service RPC is required at this stage.

The public boundary uses two reads:

1. `services`, filtered by `identity_id` and `status = published`;
2. `service_images`, restricted to the returned service IDs and the same identity.

The mapper repeats identity, status, UUID, date, URL and price normalization rather than treating RLS as the only validation layer. The public TypeScript model intentionally omits exact coordinates, uploader identity and Storage paths.

Public profile expansion is exclusive across product showcases, services and listings. The service section remains independent from the global `/v2/services` discovery architecture.

Gallery interaction is intentionally deferred to a separate component-level checkpoint. This keeps the read-only data boundary stable before adding lightbox, swipe and image navigation state.

### Public service gallery component boundary — 2026-08-08

The public service presentation is split across
focused component boundaries.

`PublicProfileServicesSection` owns:

1. public service data loading;
2. category-label resolution;
3. compact versus expanded section layout;
4. service-card collection rendering;
5. title, location, description and price content;
6. parent-controlled section expansion.

`PublicProfileServiceGallery` owns:

1. service-image selection state;
2. primary image and thumbnail rendering;
3. legacy `services.image_url` fallback resolution;
4. previous and next image navigation;
5. full-screen lightbox lifecycle;
6. keyboard and modal-close behavior;
7. body scroll locking;
8. control auto-hide timing;
9. expanded-card and lightbox touch swipe;
10. suppression of the synthetic click after swipe.

The boundary is presentation-only. It does not change
public data minimization, service-image query
contracts, database state, RLS, Storage object paths
or navigation state.

The card media dimensions remain intentionally
unchanged in this checkpoint: compact `h-36` and
expanded `h-48 sm:h-52`. Cross-section image-geometry
alignment remains a separate later layout patch.

### My Area owner content detail and return-state boundary — 2026-08-12

The first owner-content detail route is
`/v2/showcase/[id]`.

Responsibilities are separated as follows.

`ProductShowcaseManagementCard` owns:

1. owner collection rendering;
2. separate image, title and description links;
3. management controls outside navigation links;
4. capturing the return anchor before navigation;
5. initiating My Area return restoration after data
   loading.

`ProductShowcaseDetailPage` owns:

1. authenticated and active-identity loading;
2. owner-scoped draft, published and archived access;
3. full detail presentation;
4. reuse of the shared public gallery;
5. browser-history return;
6. explicit `/v2/my-area` fallback return intent.

`myAreaContentReturnContext` owns:

1. tab-local return-state serialization;
2. source-route validation;
3. content-type and content-ID validation;
4. history-entry token marking;
5. fallback-return intent;
6. stale-context expiry and cleanup.

`useMyAreaContentReturnRestoration` owns:

1. waiting for owner content to be ready;
2. locating the exact card with data attributes;
3. restoring the card's previous viewport position;
4. compensating for late dynamic layout changes;
5. temporary manual browser scroll restoration;
6. final cleanup.

The return-state mechanism is navigation UX state,
not analytics. It remains browser-tab local and is
not sent to Selqiro's database.

`MyAreaContentType` includes both `showcase` and
`service`; the service detail route should reuse this
boundary instead of introducing another return-state
implementation.

No production database contract changed in this
checkpoint.

### My Area service owner-detail parity — 2026-08-13

The owner service detail route is
`/v2/service/[id]`.

Responsibilities are separated as follows.

`MyServicesSection` owns:

1. rendering the active identity's service collection;
2. separate image, title/meta and description links;
3. management controls outside navigation links;
4. capturing the service return anchor;
5. restoring the exact service card after data load;
6. reopening the full service list when the return
   target is beyond the preview limit.

`ServiceDetailPage` owns:

1. authenticated and active-identity loading;
2. owner-scoped draft, published and archived access;
3. full service detail presentation;
4. reuse of `PublicProfileServiceGallery`;
5. browser-history return;
6. explicit `/v2/my-area` fallback return intent.

`getMyServiceDetail` owns:

1. validating service and identity IDs;
2. selecting one service restricted by both IDs;
3. loading its service-image collection;
4. validating image ownership boundaries;
5. mapping owner images into the gallery contract.

The route is included in the identity-scoped reload
boundary and in the mobile-navigation hidden-route
boundary.

This checkpoint reuses the existing browser-tab
return-state architecture and does not change any
database contract.

### Public-profile content card geometry — 2026-08-13

Public-profile product showcases, services and
listings now share one presentation geometry
contract while retaining separate data and behavior
components.

Shared geometry:

1. compact card width: 250 px;
2. compact image height: `h-36`;
3. expanded image height: `h-52 sm:h-56`;
4. expanded grid: two columns from `sm`;
5. content-section shell: 30 px radius with
   `p-5 sm:p-6`.

The product-showcase implementation is the current
visual reference. Service and listing components
were aligned to it through class-level changes only.

Behavior boundaries remain independent:

- service gallery owns service swipe, thumbnail and
  lightbox behavior;
- listing section owns category filtering,
  navigation and profile-return restoration;
- listing detail owns its large gallery and
  thumbnail strip.

The geometry change does not alter queries, models,
routing contracts, database schema, authorization or
storage behavior.

### Semantic content-type presentation tokens — 2026-08-13

The V2 public profile establishes a semantic visual
identity for the three current content types:

1. product showcases — indigo;
2. services — teal;
3. active marketplace listings — amber.

Each public-profile section uses four coordinated
presentation layers:

- a light tinted section background;
- a matching section border;
- a persistent 6 px top accent;
- a matching eyebrow pill and action-button accent.

Inner content cards remain white and continue using
the shared card geometry contract. The semantic
identity is intentionally applied at section level,
not inside gallery gesture wrappers or data-aware
components.

Accessibility contract:

- color is supplementary;
- the explicit content-type label remains visible;
- main headings remain high-contrast black;
- functional error and status colors remain
  independent of the decorative section palette.

The current expansion coordination in
`PublicProfilePage` is preserved. No accordion or
new close/open state model was added.

Future market, services and work discovery surfaces
should reuse these semantic content-type tokens where
appropriate, following a separate source audit.

### Discovery semantic color boundary — 2026-08-14

V2 discovery surfaces extend the public-profile
semantic content-type contract:

1. marketplace products and active listings — amber;
2. services and related service assistance — teal;
3. product showcases and portfolio examples — indigo.

The palette is applied only to presentation layers:

- result-section shell;
- top accent;
- explicit content-type pill;
- active filter or sorting state;
- matching section action;
- accessible focus accent.

Data-aware components, RPC calls, result limits,
location behavior and navigation contracts remain
independent of these decorative tokens.

`/v2/products` remains a hybrid composition:

- local design arrays currently render featured
  products and related services;
- `ProductResultsSection` renders live marketplace
  listing data;
- live results use the existing bounded listing API
  and RPC pagination inputs.

This design checkpoint deliberately does not connect
the remaining design arrays to live data and does not
add listing creation or AI behavior. Those are
separate functional milestones.

### Completed V2 presentation color contract — 2026-08-14

The semantic content-type presentation contract is
now applied across the current V2 public-profile and
discovery designs:

1. product showcases and portfolio examples — indigo;
2. services and service assistance — teal;
3. marketplace listings and products for sale — amber.

The service discovery page applies teal to:

- explicit type labels;
- section shells and 6 px top accents;
- active nearby control;
- input focus;
- matching section actions;
- the service detail modal boundary.

White cards and black primary actions remain neutral
content and action layers.

Current service discovery remains presentation-only
data composition. The local service arrays and modal
state are not a production discovery data layer.
Connecting public service records, search, filters,
distance ordering and pagination is a separate
functional architecture milestone.

This checkpoint changes no database, route, RPC,
storage, identity or query contract.

### V2 discovery navigation contract — 2026-08-15

The V2 shell now treats product, service and future
job browsing as one discovery destination on mobile.

Mobile contract:

1. the bottom navigation remains a five-column grid;
2. the discovery item is named `Leia`;
3. its default route is `/v2/products`;
4. active route families include:
   - `/v2/products`;
   - `/v2/services`;
   - future `/v2/jobs`;
5. deeper listing, showcase and service detail
   routes remain outside the bottom-navigation shell.

Page-level contract:

- products and services render the shared
  `src/features/v2-shell/components/
  V2DiscoveryTypeSwitcher.tsx`;
- products use amber active styling;
- services use teal active styling;
- jobs have no live route and are rendered as an
  accessible disabled `Tulekul` state;
- the selector is directly visible and does not use
  a popup, drawer or bottom sheet.

The shared selector is presentation and navigation
only. It does not own search state, filters, results,
pagination, service records or listing records.

This checkpoint changes no database, RPC, storage,
identity, search-index or API contract.

### V2 listing-create client foundation — 2026-08-15

The V2 marketplace listing-create feature now has a
dedicated route and feature boundary:

- `app/v2/sell/page.tsx`;
- `components/v2/sell/V2SellPage.tsx`;
- `src/features/listing-create`.

The first client-only checkpoint owns:

- source-image selection and validation;
- a 10-image local limit;
- local object-URL previews;
- local ordering and removal;
- future-primary-image ordering;
- optional title and description context;
- field provenance for AI-safe merging.

Field provenance contract:

1. `empty` can receive an AI value;
2. `ai` can be refreshed by a later AI analysis;
3. `user` cannot be silently overwritten;
4. AI never publishes automatically.

The first checkpoint intentionally creates no
database row and no Storage object. This avoids
orphaned uploads and premature public data while the
secure active-identity draft contract is still
separate work.

The production `/sell` route remains the mobile
default. The V2 shell already recognizes `/v2/sell`
as the sell branch, but cutover must happen only after
AI, draft persistence, images and publication are
complete and tested.

This checkpoint changes no database, RPC, RLS,
Storage or existing legacy publication contract.

### Energy, advertising and featured visibility contract — 2026-08-17

#### Marketplace access

Marketplace participation is not tier-gated.

Normal listing publication, organic discovery,
service publication, profile visibility and messaging
must not depend on Premium or Business access.

Paid differentiation is based on:

- Energy balance;
- optional AI operations;
- optional promoted visibility;
- future business and operational tools.

Future package names such as Starter, Professional,
Business and Enterprise are Energy or tooling bundles,
not privileged marketplace-ranking classes.

#### Energy boundary

Before V2 AI-assisted listing analysis is shipped,
the legacy Premium-based daily-limit branch must be
replaced by an Energy transaction boundary.

The future transaction pattern is:

1. validate wallet and balance;
2. reserve Energy;
3. run the optional operation;
4. commit the debit on success;
5. release or refund the reservation on a technical
   failure;
6. retain separate technical abuse and rate limits.

Paid and bonus Energy require separate accounting
semantics.

#### Campaign model

V1 should use one small campaign model with placement
types:

- `top_ad`;
- `featured`.

Both placements initially use:

- one existing published Selqiro object;
- one market scope;
- one fixed duration;
- one fixed Energy price;
- simple lifecycle states such as pending, active,
  paused, rejected and ended;
- the same basic admin moderation queue.

Do not introduce an auction, CPC, CPM, freely chosen
radius, auto-optimization, multiple creative
variants or a separate ad wallet in V1.

#### Top-ad placement

The top ad is a compact, neutral, horizontal strip in
the normal page flow.

It must:

- be clearly labelled `Reklaam`;
- use the existing listing, service or showcase
  primary image as a small square or 4 : 3 thumbnail;
- use avatar or logo for a profile campaign;
- use a fallback icon if no image exists;
- show advertiser, market context, content-type chip,
  title and relevant meta;
- expose one CTA;
- never be sticky, animated, blinking, autoplaying,
  overlaid or dismiss-required.

V1 does not require a separate wide banner upload.
Optional crop or focal-point controls may come later.

A campaign can change only on a new eligible page
view, return navigation, refresh or explicit market
context change. It cannot rotate on a timer, while
scrolling or on every filter interaction.

A simple session-level shuffled queue / round-robin
should:

- show eligible campaigns before repeats where
  possible;
- avoid an immediate repeat when alternatives exist;
- require no cross-site behavioural tracking.

Start with one top-ad slot. Do not add a second
standalone mid-page ad in V1.

#### Featured placement

A featured listing or service must remain eligible for
the normal organic result set.

It may also appear:

- in a dedicated featured section;
- later, at low frequency, in one paid insertion slot
  after the first organic result block.

Payment supplements visibility but never bypasses:

- content type;
- publication status;
- category;
- market / location;
- search relevance;
- safety and quality rules.

The visible badge is:

`Esiletõstetud · tasuline nähtavus`.

Within one result list, the promoted object is
rendered once:

- either at its natural organic position with the
  badge;
- or in a paid insertion slot while suppressing its
  duplicate organic copy on that page.

If the same object is selected for both `top_ad` and a
featured placement on one page, choose another
eligible campaign for one placement where possible.

Product showcases remain portfolio/profile objects,
not marketplace sale listings. They may be used in a
top ad or a suitable showcase/profile placement but
must not be mixed into ordinary sale-listing results.

#### Initial frequency

Start conservatively:

- one top ad;
- dedicated featured sections;
- at most one featured insertion after the first
  block of organic results;
- never two paid insertions consecutively;
- expand only from real usage evidence.

This contract is architectural only. No campaign,
Energy-ledger or advertising schema is created by this
documentation checkpoint.

### Energy wallet and append-only ledger foundation — 2026-08-17

#### Ownership

Energy is identity-scoped.

`energy_wallets.identity_id` is unique, producing one
wallet per Selqiro identity.

This supports:

- one private-identity wallet;
- shared business-identity wallets for authorized
  members;
- active-identity switching without mixing balances.

Welcome Energy remains a user-level entitlement and
must later be granted only once to the user's original
private identity wallet.

#### Balance model

The wallet stores four non-negative integer balances:

- `available_paid`;
- `available_bonus`;
- `reserved_paid`;
- `reserved_bonus`.

Purchased and promotional value are not merged.
Reserved value is not available for another
operation.

The wallet row is a current-balance projection.
Financial history is the append-only ledger.

#### Ledger model

`energy_ledger_entries` records deltas for all four
balance buckets.

Initial event types:

- `paid_grant`;
- `bonus_grant`;
- `reserve`;
- `commit`;
- `release`;
- `adjustment`.

The ledger is append-only:

- update is rejected;
- delete is rejected;
- corrections require a new adjustment event.

`operation_key` is the idempotency key.

The schema prevents:

- duplicate event types for the same wallet and
  operation;
- more than one final event (`commit` or `release`)
  for the same wallet and operation.

`public_metadata` is owner-visible.
`internal_metadata` is server-only and is excluded
from owner-history RPC output.

#### Access boundary

The schema reuses:

- `require_my_active_identity_v2()`;
- `current_user_has_identity_access()`.

Authenticated users can read only through active-
identity owner RPCs:

- `get_my_energy_wallet_v2`;
- `get_my_energy_ledger_v2`.

The internal idempotent helper
`ensure_my_energy_wallet_v2` is executable only by
service role and by trusted SECURITY DEFINER calls.

Direct authenticated table writes are not granted.

#### Current implementation boundary

The schema does not yet implement a financial
mutation operation that changes wallet balances.

The next mutation layer must atomically:

1. lock the wallet row;
2. validate the operation key;
3. update the balance projection;
4. append the matching ledger event;
5. return the authoritative wallet summary.

Welcome grant, reserve, commit and release must be
separate audited checkpoints.

The current migration was validated with a complete
local Supabase reset and SQL contract tests.

Committing this migration does not itself deploy it to
the production Supabase database.

### Admin test Energy seed — 2026-08-17

The admin test seed is an operational development
grant, not a marketplace package or purchase.

#### Entitlement

The entitlement is user-scoped:

`admin-test-energy:v1:<admin-user-id>`.

This prevents a second grant when an administrator
switches from a private identity to a business
identity or creates additional identities.

#### Destination wallet

The first successful application grants 5000
`available_bonus` Energy to the wallet of the
administrator's current active identity.

The function revalidates:

- active `admin_users` status;
- active identity status;
- private identity ownership; or
- active business membership.

The resulting wallet remains identity-scoped even
though the entitlement is user-scoped.

#### Financial event

The operation atomically:

1. verifies the user-level entitlement;
2. ensures the identity wallet exists;
3. locks the wallet row;
4. checks idempotency again;
5. increases `available_bonus`;
6. appends one `bonus_grant` ledger event.

Purchased Energy is never changed.

#### Security boundary

`grant_active_admin_test_energy_v2()` is:

- SECURITY DEFINER;
- revoked from public, anon and authenticated;
- executable by service role only.

The migration invokes the function once so active
administrators already present in the target
environment receive the seed after migration.

Future administrators can be seeded by an explicit
trusted service-role operation. The client must never
call this function directly.

#### Scope boundary

This seed is not:

- general welcome Energy;
- a recurring allowance;
- a subscription benefit;
- a price signal;
- a payment;
- an AI usage limit.

The current UI still contains placeholder Energy data.
Production schema deployment and real UI reads remain
separate checkpoints.

## V2 Energy read architecture — 2026-08-18

### Active-identity data flow

```text
authenticated user
→ active identity
→ get_my_energy_wallet_v2
→ identity-owned Energy wallet
```

Täielik `/v2/energy` vaade loeb lisaks:

```text
get_my_energy_ledger_v2(limit=50, offset=0)
→ owner-visible append-only ledger entries
```

Minu ala kasutab eraldi `useEnergySummary` hook'i, mis loeb ainult aktiivse identiteedi ja walleti. See väldib ledger'i laadimist ülevaatekaardi jaoks.

### Client boundaries

- `src/entities/energy/model/types.ts` kirjeldab walleti, ledger'i ja sündmuste tüübid.
- `src/entities/energy/api/getMyEnergyWallet.ts` valideerib RPC vastused ning koondsaldode vastavuse saldoämbritele.
- `src/features/energy-wallet/model/useEnergyWallet.ts` ühendab aktiivse identiteedi, walleti ja ledger'i.
- `src/features/energy-wallet/model/useEnergySummary.ts` teenindab Minu ala kerget saldokokkuvõtet.
- `src/features/energy-wallet/components/EnergyWalletPage.tsx` kuvab päris saldo, ajaloo, laadimise, vea ja tühja ajaloo olekud.

### Security and mutation boundary

See checkpoint on read-only kasutajaliidese ühendus. Klient ei muuda walleti ridu ega ledger'it otse. Tulevased grant/reserve/commit/release/adjustment toimingud peavad jääma serveripoolsete idempotentsete RPC-de taha.

### Navigation reliability

Minu ala sisemised profiili-, Energy- ja adminilingid kasutavad Next `Link` komponenti. See hoiab navigatsiooni App Routeri ajaloos ja väldib brauseri Back korral aegunud täisdokumendi laadimisoleku taastamist.

## Energy mutation architecture — 2026-08-18

### Server-only mutation boundary

```text
authenticated browser
→ Selqiro server route verifies bearer token
→ service_role RPC with verified user_id
→ Energy wallet transaction
```

Brauseri `authenticated` rollil puudub execute õigus funktsioonidele:

- `reserve_user_energy_v2`
- `commit_user_energy_v2`
- `release_user_energy_v2`

### Reservation state machine

```text
none
  → reserve
      → commit
      or
      → release
```

Ühel operation key'l on globaalselt kuni üks reserve-sündmus ja kuni üks lõppsündmus. Osalised unikaalsed indeksid välistavad paralleelse topeltreserveerimise ning commit/release topelttulemuse.

### Atomic reserve

Reserve:

1. valideerib user ID, operation key, feature'i, summa ja metadata;
2. võtab operation key advisory transaction lock'i;
3. lahendab ja kontrollib kasutaja aktiivse identiteedi;
4. loob vajadusel identity walleti;
5. lukustab walleti `FOR UPDATE`;
6. arvutab jaotuse boonus enne ostetud Energy't;
7. liigutab Energy available bucketitest reserved bucketitesse;
8. lisab samas tehingus append-only reserve ledger event'i.

### Atomic finalization

Commit ja release leiavad algse reserveeringu operation key kaudu, mitte kasutaja hetkel aktiivse identiteedi kaudu.

- Commit vähendab reserveeritud paid/bonus bucketeid ning ei tagasta available saldot.
- Release vähendab reserveeritud bucketeid ja taastab täpselt algse paid/bonus jaotuse.
- Vastandlik või korduv lõpptulemus on vastavalt blokeeritud või idempotentselt tagastatud.

### Verified local contract

Kohalik SQL test kontrollis:

- bonus-first reserveerimist;
- operation key idempotentsust ja payload konflikti;
- ebapiisava saldo täielikku rollback'i;
- võõra kasutaja ligipääsu blokeerimist;
- aktiivse identiteedi vahetamist reserve ja finalization vahel;
- commit/release korduskatseid;
- vastandlike lõpptulemuste blokeerimist;
- walleti saldo võrdumist ledger'i delta projektsiooniga.

## Energy reservation production status — 2026-08-19

### Rollout evidence

```text
Supabase project: vyjletlmwoiwxsnsunlm
Migration: 20260818130000_add_energy_reservation_operations.sql
Remote history: 20260818130000 -> 20260818130000
Post-push dry-run: no pending migrations
```

Productionis on nüüd andmebaasikiht:

- `reserve_user_energy_v2`
- `commit_user_energy_v2`
- `release_user_energy_v2`

RPC-d on ainult `service_role` jaoks. `authenticated` brauseriklient ei saa neid otse käivitada.

### Next server TypeScript layer

Järgmine serverikiht peab:

1. valideerima request'i Bearer-tokeni `auth.getUser(token)` kaudu;
2. võtma kasutaja ID ainult valideeritud auth-vastusest;
3. valima feature'i ja Energy hinna kesksest serverikonfiguratsioonist;
4. looma serveripoolse, korduskatsetel stabiilse operation key;
5. kutsuma service-role kliendiga reserve/commit/release RPC-sid;
6. kaardistama andmebaasi vead tüübitud serverivigadeks;
7. hoidma `internal_metadata` serverisisesena;
8. mitte avaldama service-role võtit ega sisemist metadata't brauserile.

Esimene wrapperi checkpoint peab jääma kasutajaliidesest ja OpenAI kutsest eraldi. Selle eesmärk on kontrollida tüüpe, auth-piiri ja RPC vastuste kaardistamist enne AI arvelduse ühendamist.

## Server-only Energy mutation wrapper — 2026-08-20

### Failid

```text
src/server/energy/adminClient.ts
src/server/energy/auth.ts
src/server/energy/featureContract.ts
src/server/energy/model.ts
src/server/energy/mutations.ts
src/server/energy/README.md
```

### Usalduspiir

```text
browser
  → Bearer-token + feature'i tegevussisend

server route
  → auth.getUser(token)
  → VerifiedEnergyActor
  → serveri feature/price contract
  → service-role reserve / commit / release RPC
```

Brauser ei määra autoriteetselt:

- kasutaja ID-d;
- aktiivse identiteedi ID-d;
- wallet ID-d;
- Energy hinda;
- paid/bonus jaotust;
- service-role võtit;
- sisemist ledger metadata't.

### Esimene feature contract

```text
feature: listing_ai_analysis
ledger feature: listing_ai_analysis
price env: SELQIRO_ENERGY_COST_LISTING_AI_ANALYSIS
```

Keskkonnamuutuja peab olema positiivne safe integer. Kuni see puudub, katkestab wrapper tegevuse server configuration veaga. See on tahtlik, sest kommertshinda ei tohi juhuslikult koodi sisse peita.

### Veapiir

Avalikud vastused kasutavad ohutuid koode ja sõnumeid. PostgREST/SQL detailid jäävad ainult `internalMessage` väljale serverilogimiseks. Tulemuse mapper kontrollib ka paid/bonus summat ja wallet'i koondsaldode kooskõla.

### Ühendamata osa

Wrapper ei ole veel ühendatud `/api/ai/analyze-listing` route'i, OpenAI päringu ega V2 müügivormiga. Järgmine checkpoint peab muutma ainult AI route'i serverivoo ja jätma kasutajaliidese eraldi sammu.

## V2 listing-create text-first UI boundary — 2026-08-20

### Render order

```text
1. title + description
2. image selection and ordering
3. AI analysis preview
```

### Initial AI input contract

```text
title: optional user context
description: optional user context
image: only the current first / primary image
price shown in UI: 25 Energy
```

This checkpoint changes only the listing-create UI and its feature documentation. It does not call `/api/ai/analyze-listing`, does not read the server price environment variable and does not reserve or commit Energy.

The current form provenance rules remain in force: user-owned text is not silently overwritten; future AI output may fill empty or AI-owned fields. The next route checkpoint must preserve this boundary while connecting `reserve → OpenAI → commit | release`.

## V2 listing AI Energy route — 2026-08-20

### Versioned boundary

```text
browser
  → X-Selqiro-AI-Contract: v2-energy-1
  → Bearer token
  → contractVersion + UUID v4 + optional text + one primary image

server route
  → verifyEnergyActorFromRequest
  → normalize and hash request
  → reserveEnergy(listing_ai_analysis)
  → OpenAI Responses API
  → normalize category and allowed fields
  → commitEnergy | releaseEnergy
```

The server owns the Energy feature key, Energy amount, operation-key prefix, category tree, model contract and internal ledger metadata. The browser cannot provide user ID, identity ID, wallet ID, bucket allocation or price.

### Idempotency

```text
new operation
→ reserve + provider call + commit

same committed operation
→ return stored result snapshot

same active operation
→ 409 ai_analysis_in_progress

stale reserved operation
→ release and require a new operation UUID

same UUID with different request hash
→ 409 ai_operation_conflict
```

### Cost instrumentation

The route records provider usage only in append-only internal ledger metadata:

```text
response ID
returned model
input tokens
cached input tokens
cache-write tokens when available
output tokens
total tokens
duration
estimated provider cost
pricing version
```

The estimate uses a versioned calibration constant and must be recalculated if the configured model or provider price changes. It is not exposed in the normal browser response.

### Rollout boundary

The legacy caller without the V2 contract header continues to use the old Premium/daily-limit branch. The V2 form is still disconnected, so this checkpoint deploys server capability without automatically charging users. Before enabling the V2 button in production, configure `SELQIRO_ENERGY_COST_LISTING_AI_ANALYSIS=25` in the deployment environment.

<!-- SELQIRO_LAUNCH_CATEGORIES_AND_EE_HORSE_POLICY_20260822 -->
## Launch-kategooriad ja tulevane hobusepakkumiste domeen

### Kategooriapuu checkpoint

- 15 põhirubriiki
- 187 kategooriasõlme
- 164 lõpurubriiki
- 163 tavalisel lõpurubriigil on detailväljade skeem
- `general` on teadlik globaalne fallback
- kategooriaväärtused on unikaalsed ja kõigil sõlmedel on eestikeelne silt

### Hobusepakkumiste arhitektuuriline piir

Hobusepakkumine peab olema eraldi domeen või selgelt eristatav sisuvariant, mitte tavalise `listings` rea juhuslik JSON-erand. Esimene turupoliitika:

```text
policy_version = ee-horse-v1
market_country_code = EE
horse_location_country_code = EE
cross_border_flow = false
payment_flow = false
auction_flow = false
```

Lubamine põhineb hobuse tegelikul asukohariigil ja kuulutuse tururiigil. Seda ei seota kasutaja IP, GPS-i, kodakondsuse ega hetke asukohaga. Tulevane riigipõhine konfiguratsioon peab võimaldama riike ükshaaval aktiveerida.

Esialgsed pakkumise liigid:

```text
sale
free_transfer
lease
co_rider
wanted
```

Avaldamisel nõutakse kasutaja kinnitusi omandi või volituse, hobuse nõuetekohase identifitseerimise, andmete õigsuse, registri- ja üleandmiskohustuste ning vähemalt 18-aastaseks olemise või seadusliku esindaja nõusoleku kohta. Selqiro ei märgi dokumente „kontrollituks”, kui neid pole päriselt üle vaadatud.

Eluslooma tapmise eesmärgiga sisu on liigist ja riigist sõltumata keelatud. Reegel peab kehtima kuulutustele, ostusoovidele, teenustele, reklaamidele, profiilitekstidele ja muule avalikule sisule. Veterinaarne eutanaasia, päästmine/ümberpaigutamine ja tavapärane loomavedu ei kuulu keelu alla, kui eesmärk ei ole tapmine.

See checkpoint dokumenteerib arhitektuuriotsuse; hobusepakkumiste tabelit, migratsiooni, RPC-sid, UI-d ega modereerimisvoogu pole veel loodud.

<!-- SELQIRO_PUBLICATION_POLICY_ACCEPTANCE_FOUNDATION_V1 -->
## Versioned publication-policy acceptance foundation

Migration: `20260822130000_add_publication_policy_acceptance_foundation.sql`

### Data model

`publication_policy_documents`
- immutable `policy_key + policy_version + country_code + locale` document versions;
- exact `content_hash`;
- active/effective lifecycle and content-type applicability;
- technical moderation/publication metadata;
- same-version content mutation is blocked.

`user_publication_policy_acceptances`
- append-only acceptance history owned by `user_id`;
- optional active-identity snapshot for audit context;
- exact document ID, version and content hash snapshot;
- idempotent uniqueness per user and exact policy document;
- no update or delete path for the authenticated client.

### Reusable RPC boundary

- `get_required_publication_policies_v1`
- `accept_publication_policy_v1`
- `get_my_publication_policy_acceptances_v1`
- `get_my_required_publication_policy_status_v1`
- `has_my_current_publication_policy_acceptance_v1`
- `require_my_current_publication_policy_acceptance_v1`

Publication mutations must call the reusable require/gate contract server-side. UI-only gating is insufficient.

### Active V1 policies

`marketplace-general-v1`
- general marketplace use and publication rules.

`ee-horse-v1`
- additional Estonia-only horse-offer rules;
- `market_country_code=EE`;
- horse-location country must be `EE` in the future horse-offer mutation;
- no default passport upload or ID-document check;
- seller remains responsible for statements, documents and transaction duties.

### Launch moderation contract

- `immediate_low_risk_publication=true`
- `universal_admin_prepublication_review=false`
- `risk_based_prepublication_review=true`
- `post_publication_review=true`
- `notice_and_action=true`
- `ai_moderation_mode=off`

This migration deliberately does not create `horse_offers`, `horse_offer_images`, payment, deposit, auction, registry or transport workflows. Production Supabase remains unchanged until a separate reviewed rollout.

<!-- SELQIRO_EE_HORSE_OFFER_DATABASE_FOUNDATION_20260830 -->
## Eesti hobusepakkumiste andmebaasivundament

Migratsioon: `20260830170000_add_ee_horse_offer_foundation.sql`

### Kasutajakogemuse piir

Hobusepakkumise tehniline domeen on eraldatud, kuid kasutajale ei looda eraldi lisamisvoogu. V2 kasutab jätkuvalt sama `/v2/sell` vormi. Kui valitud kategooria tähistab elushobuse pakkumist, lisab vorm hobusepõhised väljad ja enne avaldamist pakkumisepõhised kinnitused.

### Andmemudel

- `horse_offers` — identiteedipõhine Eesti hobusepakkumise põhikirje;
- `horse_offer_images` — järjestatud ja ühe põhipildiga pildileping;
- `horse_offer_publication_events` — muutmatu avaldamissnapshot täpse reeglinõustumise, kinnituste, sisu, SHA-256 räsi, riskisignaalide ja otsusega.

`publication_policy_documents` ja `user_publication_policy_acceptances` jäävad versioonitud portaali- ja hobusereeglite ainsaks tõeallikaks. Pakkumisepõhised faktilised kinnitused ei asenda reeglitega nõustumist ning salvestatakse iga avaldamiskatse kontekstis uuesti.

### Launchi moderatsioonipiir

Andmemudel toetab kahte tulemust:

- madala riskiga sisu: `published`;
- deterministliku riskisignaaliga sisu: `held_for_review`.

Kõigile hobusepakkumistele üldist admini eelkontrolli ei rakendata. AI-modereerimist see checkpoint ei lisa.

### Turvalisus ja teadlikult tegemata töö

- `anon` ja `authenticated` ei saa domeenitabelitesse otse kirjutada ega neid otse lugeda;
- RLS on sisse lülitatud ning tavakasutaja õigused eemaldatud;
- omanikupõhised draft/RPC lepingud, avalikud read-RPC-d, Storage bucket ja kasutajaliides tulevad eraldi etappidena;
- production-andmebaasi selles checkpoint'is ei muudetud.

Kohalik build, täielik Supabase reset ja tehinguline SQL-lepingutest läbisid.

<!-- SELQIRO_EE_HORSE_PRODUCTION_ROLLOUT_20260830 -->
## EE horse-offer production rollout checkpoint

Production rollout completed on 2026-08-30.

### Applied migration chain

The linked production database applied the dependency chain in timestamp order:

1. `20260822130000_add_publication_policy_acceptance_foundation.sql`
2. `20260830170000_add_ee_horse_offer_foundation.sql`

A public-schema dump was created before the push. After the push:

- local and remote migration histories matched;
- linked dry-run reported no pending migrations;
- the production schema dump confirmed the policy, acceptance, horse-offer, horse-image and append-only publication-event tables.

### Immutable production boundary

Both applied migration files are immutable history. Do not patch, rename or reuse their timestamps. Future corrections require a new migration and a new local/production verification cycle.

### Shared creation UX boundary

The separate `horse_offers` database domain does not create a separate user-facing add flow.

The V2 contract is:

`/v2/sell`
→ shared listing-create experience
→ live-horse selection activates horse mode
→ horse fields and offer-type-specific factual confirmations appear
→ the form calls the horse-offer contract instead of the generic listing contract

The user should experience the same calm listing-creation flow as for other listings. The visible difference is only the information and confirmations required for a controlled live-horse offer.

### Next implementation sequence

1. Audit the current `/v2/sell`, listing-create feature and category-selection modules without changing behavior.
2. Add a typed horse-mode/category boundary without a mutation.
3. Add horse-specific fields in the same form.
4. Add the publication-policy gate and per-offer confirmations, including 18+.
5. Connect draft persistence and publication in separate tested steps.
6. Add horse image handling only after the shared form and draft contract are stable.

<!-- SELQIRO_V2_LIVE_ANIMAL_CAPABILITY_20260830 -->
## Shared V2 live-animal capability boundary

The V2 listing-create experience uses one route and one shared form:

`/v2/sell`
→ typed content selection
→ optional controlled live-animal capability
→ species-specific fields
→ offer-type-specific confirmations
→ secure species/country publication contract

### Capability registry

`src/features/listing-create/model/liveAnimalOfferCapabilities.ts` is the
small UI-capability registry for controlled live-animal creation modes.

A capability is identified by:

- listing-create content type;
- animal species;
- market country;
- enabled state;
- user-facing labels and selected-state guidance.

The registry is not a substitute for database authorization or publication
policy enforcement. It only decides which reviewed creation mode may appear in
the client UI.

### Current launch boundary

Only the following capability is enabled:

- content type: `horse_offer`;
- species: `horse`;
- market country: `EE`.

Unsupported species and countries remain absent from the UI until all of these
exist:

1. reviewed country policy;
2. species-specific fields;
3. moderation and safety contract;
4. secure draft and publication contract;
5. required policy documents and confirmations;
6. browser and database tests.

### Domain rule

The production `horse_offers` domain stays horse-specific. Future dog, cat or
other-animal support may add separate controlled domains or another reviewed
domain pattern, but the shared `/v2/sell` experience must not be replaced or
copied.

### State preservation

Changing the local content type must not reset ordinary shared form state.
Manual browser testing confirmed that title and description remain intact while
switching between ordinary listing and horse offer.

### Current non-goals

This checkpoint does not add:

- horse offer-type selection;
- horse fields;
- policy acceptance UI;
- per-offer confirmations;
- horse draft persistence;
- horse image upload;
- publication mutation;
- dog, cat or another-country functionality.

The next isolated patch adds only the typed horse offer-type model and selector.

<!-- SELQIRO_V2_HORSE_OFFER_TYPE_SELECTOR_20260831 -->
## V2 horse-offer subtype boundary

The enabled `horse + EE` creation capability contains a typed subtype layer.

Canonical values:

- `sale`
- `free_transfer`
- `lease`
- `co_rider`
- `wanted`

The values match the production `horse_offers.offer_type` contract, but the
current selector is local UI state and does not call the database. No subtype
is selected automatically.

`wanted` does not describe an already selected concrete horse. It must not
inherit fields or confirmations asserting ownership, identification or passport
availability for a particular horse. The other four subtypes describe a
concrete horse. This distinction belongs in the typed model and future
confirmation builder, not in scattered component conditions.

State rules:

- ordinary-listing mode hides the subtype selector;
- returning to horse mode restores the selected subtype;
- switching modes does not clear shared title or description;
- no route change occurs.

This checkpoint adds no horse fields, policy acceptance, confirmations, draft
persistence, image upload, publication mutation or production database change.
The next patch should add a small typed horse-field model and one focused fields
component, with concrete-horse fields separate from `wanted` search criteria.

<!-- SELQIRO_V2_HORSE_BASIC_AI_TEXT_FLOW_20260831 -->
## V2 controlled horse creation flow: text, AI and basic fields

The shared `/v2/sell` form now distinguishes two classification contracts.

### Ordinary marketplace listing

- user may enter title and description;
- user adds images;
- optional AI primarily suggests a valid Selqiro category path;
- manual category selection must remain available;
- default examples are neutral and category-independent.

### Controlled horse offer

- user explicitly selects `horse_offer`;
- the enabled capability resolves species `horse` and market `EE`;
- user explicitly selects the horse offer type;
- no duplicate global marketplace category selector is shown;
- public discovery placement is derived later from controlled structured data;
- optional AI may check a visible content mismatch and suggest only missing
  text or visible horse data;
- AI cannot accept rules, attest age, ownership, identification, passport
  availability, information accuracy or the slaughter-purpose prohibition.

### Shared form order

1. content type;
2. horse offer type when horse mode is active;
3. title and description;
4. images, with the first image as future AI input;
5. optional AI analysis;
6. horse-specific fields;
7. later: price, location, policy acceptance, factual confirmations and
   publication.

This order keeps the V2 text-first contract while preserving one calm form.

### Horse text guidance

Text guidance is isolated in
`src/features/listing-create/model/listingCreateTextGuidance.ts`.

It owns:

- neutral ordinary-listing wording;
- horse-mode hero and section guidance;
- offer-type-specific title and description placeholders;
- `wanted` wording that does not imply an already owned concrete horse.

Guidance changes presentation only. It must never reset user-authored fields.

### Horse basic fields

`HorseOfferBasicFieldState` owns the first local horse field state.

Concrete horse types (`sale`, `free_transfer`, `lease`, `co_rider`) show:

- horse name;
- birth year;
- sex;
- breed;
- color;
- height in centimetres.

`wanted` shows only preferred sex and preferred breed.

Hidden local values may survive temporary UI switching, but the future
persistence mapper must send only fields relevant to the active offer type.

### Current non-goals

This checkpoint adds no:

- database write;
- draft save;
- Storage upload;
- Energy charge;
- policy acceptance;
- factual confirmation;
- publication mutation;
- production database change.

The next isolated UI patch adds discipline, training level and suitability
without mixing location, price, confirmations or persistence into it.

<!-- SELQIRO_V2_HORSE_USE_FIELDS_20260901 -->
## V2 horse use fields

Horse use information is isolated from horse basic identity fields.

### Module boundary

- model:
  `src/features/listing-create/model/horseOfferUseFields.ts`
- UI:
  `src/features/listing-create/components/HorseOfferUseFields.tsx`
- composition:
  `src/features/listing-create/components/ListingCreatePage.tsx`

The UI and model contain no Supabase, RPC, Storage, policy-acceptance or
publication mutation.

### State contract

`HorseOfferUseFieldState` contains two semantic branches:

1. `specific`
   - `discipline`
   - `trainingLevel`
   - `suitability`
2. `wanted`
   - `preferredDiscipline`
   - `preferredTrainingLevel`
   - `intendedUse`

A concrete horse disclosure is not interchangeable with a wanted-ad
preference. The UI may preserve hidden local values during temporary switching,
but persistence must map only the active offer-type branch.

### Concrete-horse UI

Used by:

- `sale`
- `free_transfer`
- `lease`
- `co_rider`

Fields:

- use or discipline;
- training level;
- suitability for a rider/user and purpose.

### Wanted UI

Used by `wanted`.

Fields are phrased as search preferences:

- preferred use or discipline;
- preferred training level;
- intended rider/use and suitability preferences.

The wording must not imply that a concrete horse has already been selected or
verified.

### Layout contract

- all field-card labels are `block` and `w-full`;
- two-column desktop grids use `items-start`;
- single-line inputs keep their natural compact height;
- full-width textareas stay inside one complete card;
- narrow mobile stacks every field into one column;
- no page-level horizontal scrolling is introduced.

### Safety boundary

This checkpoint adds local form state only. It does not add:

- draft persistence;
- database mapping;
- image mutation;
- Energy charging;
- publication-policy acceptance;
- seller factual confirmations;
- publication.

The existing production `horse_offers` contract already has eventual
`discipline`, `training_level` and `suitability` fields. Client integration must
still use a separately reviewed typed mapper and server/RPC boundary.

Next isolated UI module:

- health notes;
- behavior notes;
- clear seller-provided disclosure wording;
- no medical verification claims;
- no persistence or publication in the same patch.

<!-- SELQIRO_V2_HORSE_DISCLOSURE_FIELDS_20260901 -->
## V2 horse health and behavior disclosure fields

Health and behavior information is isolated from horse basic fields and use
fields.

### Module boundary

- model:
  `src/features/listing-create/model/horseOfferDisclosureFields.ts`
- UI:
  `src/features/listing-create/components/HorseOfferDisclosureFields.tsx`
- composition:
  `src/features/listing-create/components/ListingCreatePage.tsx`

The model and UI contain no Supabase, RPC, Storage, Energy, policy-acceptance
or publication mutation.

### State contract

`HorseOfferDisclosureFieldState` contains two semantic branches:

1. `specific`
   - `healthNotes`
   - `behaviorNotes`
2. `wanted`
   - `healthPreferences`
   - `behaviorPreferences`

A seller disclosure about a concrete horse is not interchangeable with a
wanted-ad preference. Temporary UI switching may preserve both local branches,
but a future persistence mapper must submit only the branch relevant to the
active offer type.

### Concrete-horse wording contract

Concrete-horse fields are explicitly publisher-provided:

- `Avaldaja teada olev terviseinfo`
- `Avaldaja tähelepanekud käitumise kohta`

Selqiro must not imply that it:

- verified the horse's health;
- verified behavior;
- confirmed a diagnosis;
- confirmed suitability;
- replaced an independent veterinary assessment.

### Wanted wording contract

The `wanted` branch asks only for search preferences:

- health-related preferences;
- behavior-related preferences.

The wording must not imply that a concrete horse has already been selected,
inspected or verified.

### Layout contract

- desktop uses an `items-start` two-column grid;
- narrow mobile stacks fields into one column;
- textarea cards are block-level and full width;
- counters stay inside the card;
- no page-level horizontal overflow is introduced.

### Safety boundary

This checkpoint adds local UI state only. It does not add:

- draft persistence;
- database mapping;
- image mutation;
- Energy charging;
- policy acceptance;
- seller factual confirmations;
- publication.

The production `horse_offers` contract already has eventual `health_notes` and
`behavior_notes` fields. Client integration still requires a separately
reviewed typed mapper and secure server/RPC boundary.

Next isolated UI work:

- define offer-type-aware price semantics;
- keep `free_transfer` free;
- avoid treating a wanted-ad budget as a seller price;
- keep location, confirmations, persistence and publication separate.

<!-- SELQIRO_V2_HORSE_PRICE_FIELDS_20260902 -->
## V2 horse price and budget semantics

The horse create flow keeps commercial meaning separate from visual form
composition and from eventual persistence.

### Module boundary

- model:
  `src/features/listing-create/model/horseOfferPriceFields.ts`
- UI:
  `src/features/listing-create/components/HorseOfferPriceFields.tsx`
- composition:
  `src/features/listing-create/components/ListingCreatePage.tsx`

The new model and UI contain no Supabase, RPC, Storage, Energy,
policy-acceptance or publication mutation.

### Typed local-state branches

`HorseOfferPriceFieldState` owns four independent branches:

1. `sale`
   - mode: `fixed | from | contact`
   - amount
   - currency: `EUR`
2. `lease`
   - mode: `fixed | from | contact`
   - amount
   - recurring/agreed period
   - currency: `EUR`
3. `coRider`
   - mode: `fixed | from | contact`
   - amount
   - recurring/agreed period
   - currency: `EUR`
4. `wanted`
   - mode: maximum budget or flexible budget
   - buyer budget amount
   - currency: `EUR`

Temporary UI switching may preserve all four local branches. A future mapper
must submit only the branch that matches the active offer type and must ignore
an amount when the selected mode does not use one.

### Offer-type contract

- `sale` represents a seller price.
- `free_transfer` is always free and has no editable amount.
- `lease` represents a lease fee and requires period semantics when a numeric
  fee is used.
- `co_rider` represents a co-rider fee and requires period semantics when a
  numeric fee is used.
- `wanted` represents the buyer's search budget and is not a seller price.

UI labels and future public formatting must retain these distinctions.

### Persistence boundary

The production horse foundation already supports `price_amount`,
`price_type = fixed | from | contact | free` and `currency`. This is sufficient
for sale and free-transfer semantics, but it does not explicitly represent:

- a lease or co-rider fee period;
- a wanted-ad buyer budget and its budget mode.

Do not connect this UI by silently:

- writing a wanted budget into ordinary seller-price semantics;
- concatenating the recurring period into free text;
- submitting hidden values from an inactive branch;
- coercing an empty or contact-mode amount into zero.

Before persistence integration, use a separately reviewed migration and typed
server/RPC mapper. The preferred long-term direction is explicit structured
fields for recurring fee period and buyer-budget semantics rather than an
untyped text convention.

### Input and normalization rule

The browser keeps the amount as a constrained decimal string so the user can
edit naturally. A future trusted mapper must:

- normalize comma or dot decimal input;
- reject invalid, negative or out-of-range amounts;
- map contact/flexible modes to a null amount;
- keep the EE pilot currency contract explicit;
- let database constraints remain authoritative.

### Safety boundary

This checkpoint adds only local UI state. It does not add:

- draft persistence;
- database or schema changes;
- image mutation;
- Energy charging;
- policy acceptance;
- seller confirmations;
- publication.

Next isolated work is privacy-safe horse location UI for the EE pilot. Market
country and horse location country remain EE; exact private location must not
be exposed by default.

<!-- SELQIRO_V2_HORSE_LOCATION_FIELDS_20260902 -->
## V2 horse location UI and stale-safe autocomplete

The first Estonia horse pilot represents location through a small UI model,
keeps actual-horse and wanted-search meanings separate, and reuses the shared
location search without exposing exact location data.

### Module boundary

- local field model:
  `src/features/listing-create/model/horseOfferLocationFields.ts`
- horse location UI:
  `src/features/listing-create/components/HorseOfferLocationFields.tsx`
- shared autocomplete:
  `app/components/LocationAutocomplete.tsx`
- create-flow composition:
  `src/features/listing-create/components/ListingCreatePage.tsx`

The horse model and UI contain no Supabase, RPC, Storage, policy-acceptance or
publication mutation.

### Location meaning

`HorseOfferLocationFieldState` owns two independent branches:

1. `specific`
   - applies to sale, free transfer, lease and co-rider offers;
   - means the actual location of the concrete horse.
2. `wanted`
   - applies only to the wanted offer type;
   - means the area from which the buyer wants to find a horse.

Both branches currently contain:

- fixed country code `EE`;
- city or municipality;
- county or region.

A future persistence mapper must submit only the active branch. It must not map
`wanted` search-area values into the concrete horse's `city`, `region`,
`location_text`, `horse_lat` or `horse_lng` fields without a separately defined
wanted-search-area contract.

### Privacy boundary

The first UI intentionally does not request or hold:

- exact street address;
- exact owner-entered location text;
- latitude;
- longitude.

Public location must stay at city or region precision by default. Exact
location and coordinates remain a private future capability and must not be
introduced through a visual autocomplete convenience.

### Shared autocomplete contract

`LocationAutocomplete` now accepts:

- default scope `all`, preserving existing consumers;
- optional scope `locality`, used by the horse form.

The locality scope:

- accepts locality and administrative place types;
- ranks exact matches before prefix and substring matches;
- removes duplicate locality results;
- excludes business, street, house-number and square suggestions from the
  horse location dropdown.

The request lifecycle uses both cancellation and response versioning:

1. input change invalidates the current request;
2. the previous `AbortController` is aborted;
3. old suggestions are cleared before waiting for the new request;
4. a late response is ignored unless its request ID is still current;
5. clearing the input keeps the dropdown closed.

This dual guard is intentional because cancellation alone is not a complete
correctness boundary across every fetch timing and runtime condition.

### Best-effort prefix behavior

The external search provider may not return a locality for every incomplete
prefix. The UI therefore does not promise that two characters always produce a
suggestion. Current accepted behavior is:

- a complete or sufficiently specific locality name produces a correct result
  after debounce and network latency;
- incorrect old-query results must never remain visible;
- manual city and region entry always remains available.

Improving partial-prefix recall would require a separately reviewed search API,
locality dataset, ranking or caching change. It is not part of this horse UI
checkpoint.

### Validation status

The checkpoint passed:

- production build;
- static source and form-order checks;
- desktop browser tests;
- narrow-mobile browser tests;
- concrete/wanted value-isolation tests;
- Türi, Rakvere, Tartu, input-clearing and stale-response tests;
- browser-console review.

No database, production, persistence, confirmation or publication behavior was
changed.

<!-- SELQIRO_V2_HORSE_PUBLICATION_GATE_UI -->
## V2 horse publication-gate UI contract

The shared listing-create route composes the first horse publication gate after
price and location fields. The gate is a feature-level presentation boundary,
not an authorization or persistence boundary.

### Two separate evidence classes

Horse publication must keep these concepts separate:

1. **Versioned policy acceptance**
   - applies to the user and exact active policy document;
   - current EE horse publication requires `marketplace-general` and
     `horse-offer-ee`;
   - authority is the exact `policy_document_id`, `policy_version` and
     `content_hash` accepted through the publication-policy foundation;
   - the server-side guard remains
     `require_my_current_publication_policy_acceptance_v1`.
2. **Per-submission factual confirmations**
   - apply to one concrete publication attempt;
   - are represented by stable confirmation keys;
   - must be captured again in the immutable
     `horse_offer_publication_events.confirmation_snapshot` for every
     publication attempt;
   - must never be inferred from a previously accepted portal-rule document.

### Current UI behavior

`HorseOfferPublicationGate` receives only the active `HorseOfferType`, typed
local confirmation state and an `onChange` callback. It contains no Supabase,
RPC, Storage, save or publication call.

Required confirmation sets:

- common for every horse offer:
  `publisher_confirms_age_18_or_over`,
  `publisher_confirms_information_accurate`,
  `publisher_accepts_transaction_responsibility`,
  `publisher_confirms_not_for_slaughter`;
- additionally for `sale`, `free_transfer`, `lease` and `co_rider`:
  `publisher_is_owner_or_authorized`,
  `publisher_confirms_horse_identified`,
  `publisher_confirms_passport_available`;
- `wanted` uses the common set only.

The local progress indicator is intentionally non-authoritative. A completed
local state must not enable publication or claim that the policy gate has been
satisfied. Offer-type changes reset all local confirmation values because the
meaningful publication contract changed. Merely hiding horse mode does not
mutate the retained horse-form state.

### Required future layering

The next checkpoint may add read-only policy state through this flow:

`HorseOfferPublicationGate`
→ feature hook
→ publication-policy entity/API module
→ `get_my_required_publication_policy_status_v1`
→ Supabase RPC.

That read-only layer must expose loading, accepted, not-accepted and error
states, must ignore stale responses after identity or mode changes, and must not
call `accept_publication_policy_v1`.

A later explicit acceptance action must submit the exact document ID, version
and hash returned by the status query. A still later publication mutation must
re-check current policy acceptance server-side, accept only the confirmation
set required for the active offer type, generate the canonical content hash and
append one immutable `horse_offer_publication_events` record before changing the
public offer state.

Client-side completion is usability feedback only. Database constraints and
server guards remain authoritative.

<!-- SELQIRO_V2_HORSE_AGGREGATE_CONFIRMATION_UI -->
## V2 horse aggregate factual-confirmation presentation

The publication gate may present multiple required factual statements with one
user action, while the domain and audit model continue to retain every statement
as a separate stable confirmation key.

### Presentation contract

For the active horse offer type:

- render every required statement separately;
- render exactly one aggregate confirmation checkbox after the complete list;
- do not allow AI or a default value to mark that checkbox for the user;
- use ordinary user-facing wording rather than exposing implementation terms;
- keep policy acceptance cards visually and semantically separate from factual
  offer confirmations;
- a checked aggregate box is local form feedback only and must not claim that
  publication is authorized or complete.

### Typed state contract

The single checkbox is a projection over typed per-key state, not a replacement
for it.

- Common keys for every horse offer remain:
  `publisher_confirms_age_18_or_over`,
  `publisher_confirms_information_accurate`,
  `publisher_accepts_transaction_responsibility` and
  `publisher_confirms_not_for_slaughter`.
- Concrete-horse offers additionally retain:
  `publisher_is_owner_or_authorized`,
  `publisher_confirms_horse_identified` and
  `publisher_confirms_passport_available`.
- `wanted` uses the common set only.
- Checking the aggregate control applies the same boolean to every key returned
  by `getHorseOfferRequiredPublicationConfirmationKeys`.
- Changing `HorseOfferType` clears the full confirmation state so one contract's
  declaration cannot silently carry into another.
- Temporarily hiding the horse branch must not destroy unrelated retained form
  state.

### Persistence and audit contract

The later save/publication boundary must never persist only an
`all_confirmed=true` field. Every publication attempt must reconstruct and
validate the exact required key set for the active offer type and write the
individual values into the append-only
`horse_offer_publication_events.confirmation_snapshot`.

Versioned portal-rule acceptance remains separately recorded against exact
policy document, version and content hash. Client-side aggregate completion does
not satisfy the server-side publication-policy guard.

The next read-only policy-status checkpoint should follow:

`HorseOfferPublicationGate`
→ feature hook
→ publication-policy entity API
→ `get_my_required_publication_policy_status_v1`
→ Supabase RPC.

It must handle loading, accepted, not-accepted, error and stale-response states
without introducing an acceptance, save or publication mutation.

<!-- SELQIRO_V2_HORSE_POLICY_STATUS_READ_ONLY_2026_09_05 -->
## V2 horse publication-policy status: read-only connection

The first live data connection inside the V2 horse publication gate is deliberately read-only.

Data flow:

`HorseOfferPublicationGate`
→ `useHorseOfferPublicationPolicyStatus`
→ `src/entities/publication-policy`
→ `get_my_required_publication_policy_status_v1`

Request scope:

- `p_content_type = 'horse_offer'`;
- `p_country_code = 'EE'`;
- `p_locale = 'et-EE'`.

The entity boundary retains the exact server response required by a later safe acceptance mutation:

- `policy_document_id`;
- `policy_key`;
- `policy_version`;
- `content_hash`;
- localized title, summary and full body;
- metadata;
- accepted state and acceptance timestamp.

UI contract:

- explicit loading, ready, empty and error phases;
- stale/out-of-order responses do not replace the current scope;
- retry repeats only the read operation;
- the active general and EE horse documents are shown separately;
- status labels are based on server acceptance evidence, not local checkbox state.

Security and domain boundary:

- policy acceptance and per-offer factual confirmations are different records;
- the single aggregate offer checkbox is only a usability control over stable internal confirmation keys;
- local aggregate confirmation must never be treated as policy acceptance;
- this checkpoint contains no policy-acceptance mutation, horse-owner save mutation, publication mutation or database change.

Browser verification passed on desktop and narrow mobile widths. Both required policies correctly rendered as „Nõustumata” for a user without current acceptance, while the per-offer aggregate checkbox continued to work independently.

Next architecture step: inspect and then connect `accept_publication_policy_v1` for missing documents only. The UI must expose the full active text before explicit acceptance and send the exact document ID, version and hash returned by the status RPC. A partial failure must be recoverable and reloading status must remain authoritative. Horse save and publication stay outside that patch.

<!-- SELQIRO_V2_HORSE_POLICY_ACCEPTANCE_CONNECTED_V1 -->
## V2 horse publication-policy acceptance connection

Checkpoint date: 2026-09-06

The shared horse flow now connects versioned publication-policy acceptance while
keeping horse-offer persistence and publication outside the checkpoint.

Layered flow:

`HorseOfferPublicationGate`
→ `useHorseOfferPublicationPolicyStatus`
→ publication-policy entity API
→ `accept_publication_policy_v1`
→ append-only authenticated-user acceptance history.

Contract:

- `get_my_required_publication_policy_status_v1('horse_offer', 'EE', 'et-EE')`
  remains the authoritative read model;
- the client retains the complete body plus exact document ID, version and
  content hash returned by that read model;
- the user reviews all currently missing documents and confirms them with one
  aggregate policy checkbox;
- the feature executes one acceptance RPC call per document, never a fabricated
  client-side batch contract;
- each call submits the exact loaded snapshot and uses the publication-gate
  source; the server validates active status, exact version and exact hash;
- authenticated user account owns the acceptance; identity is audit context and
  is not the acceptance owner;
- after each success and after every failure, status is re-read from the server;
- if any required snapshot changed after review, the operation stops and the new
  text must be reviewed rather than accepted from stale consent;
- partial success is safe because the database contract is append-only and
  idempotent; retry targets only documents still reported missing.

UX separation:

- policy acceptance uses one aggregate checkbox;
- the active horse offer uses a different aggregate factual checkbox;
- concrete-horse offers expose seven factual statements;
- `wanted` exposes only the four common statements;
- policy acceptance never marks offer facts, and offer-type changes never revoke
  valid account-level policy acceptance.

Verified browser behavior:

- both required documents moved from `Nõustumata` to `Nõustutud`;
- accepted state survived reload;
- full text remained expandable after acceptance;
- desktop and narrow-mobile layouts remained usable without observed page-level
  horizontal overflow;
- no new error was found in the tested normal flow.

Persistence boundary:

- this checkpoint writes only policy acceptance;
- it does not call the horse owner draft-save RPC;
- it does not upload horse images;
- it does not spend Energy;
- it does not create the immutable horse publication event or publish content;
- it does not change the database schema.

Next architecture checkpoint must start with a read-only audit of
`save_my_horse_offer_draft_v1`. The audit must compare the RPC signature and
server validation against every current UI branch, including concrete horse vs
`wanted`, price vs budget semantics, fee periods, actual location vs search area,
and all optional disclosure/use fields. Only after that mapping is explicit may
a small owner-draft persistence patch be designed. Image upload and publication
remain separate later checkpoints.

<!-- SELQIRO_EE_HORSE_OWNER_DRAFT_SAVE_RPC_V1 -->
## EE horse-offer owner draft-save RPC v1

Local database implementation completed on 2026-09-06.

### Server-owned write boundary

The first horse-offer persistence mutation is:

`save_my_horse_offer_draft_v1`

The write path is intentionally database-owned:

`V2 listing-create UI later`
→ typed feature model
→ horse-offer entity API
→ `save_my_horse_offer_draft_v1`
→ authenticated active-identity authorization
→ `horse_offers`

The client must not send an authoritative identity ID. The RPC derives the actor from `auth.uid()` and resolves the current authorized identity through `require_my_active_identity_v2()`.

### Draft capability and country contract

The RPC:

- accepts only the Estonia pilot boundary: market country `EE`, horse location country `EE`, currency `EUR`;
- requires an active `horse-offer-ee` policy for `et-EE` whose metadata supports the selected offer type;
- does not require the authenticated user to have accepted the publication policies merely to save a private draft;
- creates a new identity-owned draft when no offer ID is supplied;
- updates only the same active identity's `draft` or `rejected` offer;
- returns a rejected offer to `draft` and clears stale publication lifecycle pointers/timestamps;
- cannot edit a held, published, paused, closed or archived offer.

### Branch semantics

Concrete-horse and wanted-search data remain separate.

Concrete offer types use the dedicated horse columns. Lease and co-rider store the normalized recurring fee period in the server-built `details` object.

`wanted` keeps concrete horse identity, disclosure and actual-location columns empty. Its preferred sex, breed, discipline, training level, intended use, health/behavior preferences, buyer budget and search area are stored in the versioned server-built details object.

The first details contract is:

- `schema_version = 1`;
- `branch = specific` or `branch = wanted`;
- no arbitrary browser-provided details JSON.

### Deliberate exclusions

This migration does not:

- accept publication policies;
- persist the aggregate factual confirmation or its expanded keys;
- upload or register horse images;
- create an immutable publication event;
- publish an offer;
- mutate Energy;
- connect a client UI.

The migration and rollback SQL contract test passed locally after a complete Supabase reset. Production remains unchanged until a separate controlled rollout.

### Next sequence

1. Commit and push the migration and documentation checkpoint.
2. Back up the linked production `public` schema.
3. Run a linked migration dry-run and confirm only `20260906150000` is pending.
4. Apply the migration.
5. Verify local/remote migration history, a clean post-push dry-run and the exact production function definition/privileges.
6. Document the production rollout in a new checkpoint.
7. Connect the V2 typed draft payload, entity API, hook and explicit `Salvesta mustand` UI in separate browser-tested steps.


<!-- SELQIRO_EE_HORSE_OWNER_DRAFT_SAVE_PRODUCTION_ROLLOUT_V1 -->
## EE horse owner draft-save production rollout

Production state as of 2026-09-07:

- project ref: `vyjletlmwoiwxsnsunlm`;
- applied migration: `20260906150000_add_ee_horse_offer_owner_draft_save.sql`;
- production RPC: `save_my_horse_offer_draft_v1`;
- migration history: local and remote synchronized;
- post-push linked dry-run: no pending migrations;
- production schema verification: passed.

The owner draft-save boundary is now available in production, but the V2 client is intentionally not connected yet.

Required client architecture for the next patch:

`ListingCreatePage`
→ focused horse draft-save feature hook
→ horse-offer entity API
→ `save_my_horse_offer_draft_v1`
→ database authorization and validation.

Client rules:

- the browser must not write `horse_offers` directly;
- the server resolves the authenticated actor and active identity;
- a new draft sends no offer ID;
- an existing editable draft sends its UUID and updates the same row;
- only `draft` or `rejected` owner rows are editable through this RPC;
- `specific` and `wanted` fields remain separate;
- draft saving must not require policy acceptance;
- aggregate factual confirmation state remains local until a later publication snapshot;
- horse images remain a separate operation;
- publication and Energy remain absent;
- returned database data becomes the authoritative saved draft state.

Do not modify the production-applied migration. Any correction must use a new migration.

Rollout evidence:

- `/Users/taivo/Downloads/selqiro-recovery/v2-horse-owner-draft-save-production-rollout-20260907-110828/result.txt`
- `/Users/taivo/Downloads/selqiro-recovery/v2-horse-owner-draft-save-production-rollout-20260907-110828/production-public-after-horse-owner-draft-save.sql`

<!-- SELQIRO_V2_HORSE_DRAFT_SAVE_CLIENT_CONTRACT_V1 -->
## V2 horse-offer typed draft-save client boundary

Checkpoint date: 2026-09-07.

The production owner RPC is now represented by a layered V2 client contract:

`HorseOfferDraftFormSnapshot`
→ `buildHorseOfferDraftSaveInput`
→ `SaveMyHorseOfferDraftInput`
→ `saveMyHorseOfferDraft`
→ `save_my_horse_offer_draft_v1`
→ identity-owned `horse_offers` row with status `draft`
→ `SavedHorseOfferDraft`.

The composition stops before the page layer in this checkpoint. The shared
`/v2/sell` form does not call the mutation yet.

### Module ownership

- `src/entities/horse-offer/model/types.ts`
  - stable offer, price, sex, recurring-period and wanted-budget unions;
  - the exact camelCase entity input;
  - a minimal validated saved-draft result.
- `src/entities/horse-offer/api/saveMyHorseOfferDraft.ts`
  - the single browser RPC invocation;
  - snake_case parameter mapping;
  - database error propagation through a dedicated error type;
  - strict one-row and `draft`-status response validation.
- `src/features/listing-create/model/horseOfferDraftSave.ts`
  - projection from active form state into the entity input;
  - form-oriented numeric validation;
  - branch isolation;
  - no Supabase access.

### Branch semantics

Concrete-horse offer types send the visible concrete-horse basics, use fields,
disclosures, seller price contract and actual Estonia area. Every wanted-only
field is sent as null/default.

`wanted` sends preferred sex/breed, use and training preferences, intended use,
health and behavior preferences, maximum/flexible budget, and the Estonia search
area. Concrete-horse columns and seller price are sent as null/contact.

Temporarily retained values from an inactive UI branch never cross the client
payload boundary.

### Price and location semantics

- `sale` uses its own fixed/from/contact seller-price branch;
- `free_transfer` is always `free` with no amount;
- `lease` and `co_rider` keep their own seller-fee values and require a separate
  recurring fee period;
- `wanted` uses a separate maximum/contact budget contract and is never encoded
  as seller price;
- the pilot market and location country are fixed to `EE` and currency to `EUR`;
- only city/municipality and region are sent from the current UI;
- exact location text and coordinates remain null.

### Security and side-effect boundary

The client does not choose the authoritative identity. Authentication, active
identity, ownership, EE policy and draft lifecycle validation remain in the
RPC. The client does not submit a free-form `details` object.

This draft operation does not:

- accept publication policies;
- persist per-publication factual confirmations;
- upload or register images;
- create an immutable publication event;
- submit for review or publish;
- mutate Energy;
- change database schema.

### Next composition checkpoint

Add a focused feature-level mutation state and one explicit `Salvesta mustand`
action to the horse branch of `ListingCreatePage`. The first successful create
must retain the returned `offerId`; later clicks must update the same owner draft.
Use one in-flight request guard and visible idle/saving/saved/error states. Do not
combine image upload, policy acceptance, factual-confirmation persistence,
review submission, publication or Energy into that patch.

<!-- SELQIRO_V2_HORSE_OPTIONAL_DRAFT_SAVE_ACTION_V1 -->
## Optional horse draft save and publish-first boundary

Checkpoint date: 2026-09-11.

The shared horse creation form now composes the draft capability as:

`ListingCreatePage`
→ `useHorseOfferDraftSave`
→ `buildHorseOfferDraftSaveInput`
→ `saveMyHorseOfferDraft`
→ `save_my_horse_offer_draft_v1`
→ identity-owned `horse_offers` draft.

### User experience contract

The draft action is a recovery/pause tool, not the primary creation path.

- visible wording: `Jätkad hiljem?` and `Valikuline`;
- first action: `Salvesta hilisemaks`;
- after a saved draft is edited: `Salvesta muudatused`;
- no automatic save;
- no required draft wizard step;
- future valid-form primary action: `Avalda kuulutus`.

The compact action is rendered only for a selected horse-offer branch, after
`HorseOfferLocationFields` and before `HorseOfferPublicationGate`. Ordinary
listing creation does not receive this horse-specific action.

### Request and state contract

`useHorseOfferDraftSave` owns:

- mounted-session `offerId` retention;
- create-on-first-save and update-on-later-save behavior;
- a single in-flight guard;
- `idle | saving | saved | error` presentation state;
- the last successfully saved form-revision fingerprint;
- stale success/error suppression when the current form no longer matches the
  request revision;
- user-facing mapping of payload and RPC errors.

The hook is invoked before all top-level conditional early returns. Rendering
may remain conditional, but hook invocation order cannot depend on loading,
authentication or content-type state.

### Side-effect boundary

Draft save stores only the current textual and structured horse form payload.
It does not:

- upload or register horse images;
- accept publication policies;
- store the per-attempt factual confirmation snapshot;
- create an immutable publication event;
- publish or submit for review;
- mutate Energy;
- modify schema or production configuration.

### Shared post-publication lifecycle target

Horse creation and publication remain specialized, while the user-facing
post-publication lifecycle must be shared with other listings:

- discoverable in the general listing/search surfaces subject to the same
  relevance and visibility rules;
- visible on the identity's public profile;
- manageable together with other listings in My Area;
- compatible with the common active-period policy;
- assignable to the active identity's `store_categories`;
- manageable through shared status/edit actions where semantics match.

`horse_offers` remains the horse-specific authoritative record. The integration
must use a stable shared read/management projection or index and must not copy
horse data into an unrelated `listings.details` JSON source of truth.

### Next architecture checkpoint

Before adding another mutation, audit:

1. generic listing public and owner read contracts;
2. active/paused/sold/expiry semantics and horse status mapping;
3. store-category relation ownership and filtering;
4. public profile and My Area card/detail identifiers;
5. horse image Storage/RPC capabilities;
6. immutable horse publication-event validation;
7. the smallest trusted publish-first orchestration required by one
   `Avalda kuulutus` action.

The audit should recommend one incremental implementation order without enabling
publication, image upload or a new projection in the audit itself.

<!-- SELQIRO_MARKETPLACE_ITEM_PROJECTION_V1 -->
## Shared marketplace-item projection contract

Selqiro now has an internal normalized read contract for ordinary listings and controlled horse offers:

`public.marketplace_item_projection_v1`

Architecture boundary:

- `public.listings` remains the canonical source for ordinary listings;
- `public.horse_offers` remains the canonical source for horse-specific data, policy state and publication events;
- the projection is a `UNION ALL` view, not a writable table and not a second source of truth;
- the shared key is `(content_type, content_id)`;
- bigint listing IDs and UUID horse IDs are serialized to text only at the read boundary;
- raw domain status is retained beside a normalized lifecycle status;
- public/private surface RPCs must still apply their own authorization and visibility rules.

Normalized lifecycle mapping in V1:

- ordinary listing `active` → `active`;
- ordinary listing `paused` → `paused`;
- ordinary listing `sold` → `closed`;
- horse offer `published` → `active`;
- other horse statuses retain their canonical names.

Privacy boundary:

- horse `location_text`, exact coordinates, confirmation fields, review notes and raw `details` are not projected;
- direct browser-role SELECT is revoked;
- future client access must use bounded RPCs.

Scalability boundary:

The projection defines the common row shape, but high-volume public search is allowed to query each canonical source with its own indexes and `UNION ALL` the already-filtered branches. The projection must not force an unindexed scan across all content.

Not included:

- horse publication mutation;
- owner/public RPCs;
- client integration;
- horse store-category assignment;
- status mutations.

Next implementation: add a bounded owner-scoped `get_my_marketplace_items_v1` read RPC before changing My Area UI.

<!-- SELQIRO_OWNER_MARKETPLACE_ITEMS_RPC_V1 -->
## Shared owner marketplace-item read contract

Migration `20260911220000_add_owner_marketplace_item_read_rpc.sql` adds `public.get_my_marketplace_items_v1(integer, integer, text, text, uuid)`.

Contract:

- canonical generic source remains `public.listings`;
- canonical horse source remains `public.horse_offers`;
- the RPC reads the internal `public.marketplace_item_projection_v1` view;
- the shared identity is `content_type + content_id`;
- `source_status` remains authoritative for domain-specific actions;
- `lifecycle_status` provides the shared owner-management status (`sold` maps to `closed`, `published` maps to `active` in the projection);
- active identity is resolved server-side with `require_my_active_identity_v2()`;
- result limits are bounded to 500 and offsets to 1,000,000;
- anonymous execution and direct client access to the projection remain blocked;
- the existing `get_my_identity_listings` RPC remains untouched for compatibility.

The store-category parameter reuses `get_store_category_scope_ids`. Until a polymorphic category relation is introduced, a category filter matches only generic listings with explicit `listing_store_categories` links. This is an honest temporary boundary, not a silent horse-to-listing shadow relation.

This checkpoint does not connect the TypeScript client or My Area UI and adds no mutation.

<!-- SELQIRO_MARKETPLACE_ITEM_OWNER_READ_PRODUCTION_ROLLOUT_20260911 -->
## Marketplace-item shared owner-read production checkpoint — 2026-09-11

Production has the first shared read boundary that can represent ordinary listings and horse offers without merging their canonical write models:

- canonical ordinary listing source: `public.listings`;
- canonical controlled horse source: `public.horse_offers`;
- read-only shared projection: `public.marketplace_item_projection_v1`;
- authenticated owner read RPC: `public.get_my_marketplace_items_v1`;
- stable polymorphic key: `content_type + content_id`;
- legacy owner RPC retained: `public.get_my_identity_listings`.

Applied migration order:

1. `20260911203000_add_marketplace_item_projection_foundation.sql`;
2. `20260911220000_add_owner_marketplace_item_read_rpc.sql`.

The linked production history contains both versions locally and remotely, a post-push dry-run reports no pending migrations, and a tolerant read-only production schema audit passed. The original rollout's final exact-text matcher was a verification false negative after the database push had already succeeded; operationally, migration history and a fresh schema audit are authoritative before any retry or rollback decision.

This checkpoint changes only the database read contract. It does not create a duplicate generic listing row for horse offers and does not yet alter client reads, My Area rendering, owner status writes, store-category relations, public discovery, public profiles or horse publication orchestration.

Implementation order from this checkpoint:

1. add a typed entity API and row mapper for `get_my_marketplace_items_v1`;
2. connect the owner feature hook to the shared read contract while preserving existing UI behavior;
3. add content-type-aware routes and actions in separate patches;
4. extend status and store-category mutations polymorphically only after their contracts are audited and tested;
5. keep the horse publication write path canonical to `horse_offers` and append-only publication events.

<!-- SELQIRO_OWNER_MARKETPLACE_ITEM_CLIENT_CONTRACT_V1 -->
## Typed owner marketplace-item client boundary

The production owner-read RPC now has a dedicated TypeScript entity boundary:

- entity root: `src/entities/marketplace-item`;
- model: `model/types.ts`;
- RPC row mapper: `api/mappers.ts`;
- browser read API: `api/getMyMarketplaceItems.ts`;
- RPC: `public.get_my_marketplace_items_v1`;
- content variants: `listing` and `horse_offer`;
- stable client key: `contentType + contentId`;
- `contentId` is always a string because generic listing IDs and horse-offer UUIDs have different database shapes.

The model is a discriminated union by `contentType`. It preserves `sourceStatus` for domain-specific actions and `lifecycleStatus` for shared owner-management presentation. The mapper rejects unknown content types or lifecycle statuses and validates required row fields before data reaches a feature hook.

`getMyMarketplaceItems` is read-only. It normalizes limit to 1–500, offset to a non-negative integer and forwards status, search and store-category filters. Supabase access remains in the entity API rather than the UI.

The first client checkpoint deliberately has no runtime connection: `useMyAreaListings`, `MyAreaListingsSection`, routes and every mutation remain unchanged. The next isolated stage must first audit the existing hook/UI adapter, then connect the shared read API while keeping ordinary listing rows visually and behaviorally unchanged. Horse-specific rendering and content-type-aware actions remain a later separate patch.

<!-- SELQIRO_V2_MY_AREA_MARKETPLACE_ITEM_READ_CONNECTION_V1 -->

## V2 My Area owner marketplace-item read connection

The canonical owner read boundary is now the discriminated marketplace-item client contract backed by `get_my_marketplace_items_v1`.

The first My Area connection uses a deliberately narrow compatibility adapter:

`getMyMarketplaceItems`
→ filter `contentType === "listing"`
→ map to the exact existing `MyIdentityListingCard`
→ existing `useMyAreaListings`
→ unchanged ordinary-listing UI.

Architecture rules confirmed by this checkpoint:

- `contentType + contentId` remains the shared identity for polymorphic owner content;
- `contentId` remains a string at the shared boundary;
- ordinary-listing lifecycle presentation uses `sourceStatus`;
- the shared read model does not force a duplicate generic listing row for a horse offer;
- existing listing-only status, edit and public-detail actions remain unchanged until a content-type-aware action layer is designed;
- the first connection does not render horse offers and does not alter any mutation;
- the database and linked production schema are unchanged.

A known owner-navigation follow-up remains separate: My Area currently stores `Vaata kõiki`, filters and scroll position only in local component state. Returning from a listing detail therefore resets the section to its compact five-row preview. A later isolated return-context patch should restore expanded state, active filters and scroll position without coupling that behavior to the shared read migration.

<!-- SELQIRO_V2_MY_AREA_MARKETPLACE_ITEM_ROW_ACTION_CONTRACT_V1 -->
## My Area marketplace-item row action boundary

The shared owner entity model and the My Area presentation/action model are separate layers:

`OwnerMarketplaceItem`
→ pure `mapMyAreaMarketplaceItemRow`
→ `MyAreaMarketplaceItemRow`
→ future My Area hook/UI connection.

The row model is discriminated by `contentType` and makes capabilities explicit rather than inferring them from ID shape or route strings.

For `listing` rows:

- `contentId` is URL-encoded before route construction;
- public detail route: `/v2/listing/[id]`;
- owner edit route: `/v2/my-area/listings/[id]/edit`;
- allowed owner status actions: `active`, `paused`, `sold`.

For `horse_offer` rows in the current architecture checkpoint:

- public detail route is absent;
- owner edit route is absent;
- status mutation is disabled;
- allowed status actions are empty.

These null/false/empty values are intentional capability boundaries, not unfinished buttons. The UI must not synthesize a route or call the ordinary-listing mutation for a horse offer. Server-side domain APIs remain authoritative for every write.

The mapper has no Supabase access or side effects and uses an exhaustive `contentType` branch. This checkpoint does not connect the mapper to `useMyAreaListings`, does not change `MyAreaListingsSection`, and does not modify database or production state.

<!-- SELQIRO_V2_MY_AREA_CONTENT_TYPE_AWARE_ROWS_20260913 -->
## My Area content-type-aware owner-row connection — 2026-09-13

The owner workspace now reads the shared `marketplace_item_projection_v1` through `get_my_marketplace_items_v1` and maps its discriminated `content_type + content_id` result into a My Area row contract.

Current supported owner-row variants:

- `listing`: preserves the established detail route, edit route and listing-only status mutation.
- `horse_offer`: renders a compact read-only management row with no generic listing shadow row, no generic listing ID coercion, no generic detail/edit route and no call to the listing status mutation.

Implementation boundaries:

- entity read: `src/entities/marketplace-item`;
- My Area loader: `getMyAreaMarketplaceItemRows`;
- pure row mapper: `mapMyAreaMarketplaceItemRow`;
- typed row/action contract: `MyAreaMarketplaceItemRow`;
- hook remains compatible with the existing `MyIdentityListingCard` consumer contract;
- UI narrows horse rows through `isMyAreaHorseOfferMarketplaceItemRow`;
- `MyAreaHorseOfferRow` owns only read-only horse presentation.

The horse row stays inventory-dense. It uses the same practical media footprint as ordinary rows, reserves more horizontal room for title/metadata and applies only a desktop 8 px media inset for visual alignment. This is presentation-only and does not change lifecycle state, publication state, categories, Energy, database schema or production data.

Before any horse-row action is enabled, define dedicated horse owner contracts for detail, editing, publication and lifecycle state transitions. Do not route a horse UUID through generic bigint listing routes and do not call `updateListingStatus` for `horse_offer`.

<!-- SELQIRO_HORSE_OWNER_DETAIL_READ_V1 -->
## Secure owner horse-offer detail read boundary

The owner list and owner detail are separate contracts. `get_my_marketplace_items_v1` remains the bounded shared owner list surface, while `get_my_horse_offer_v1(uuid)` returns one canonical `horse_offers` row for the authenticated user's active identity.

Authorization rules:

- actor comes from `auth.uid()`;
- active identity is resolved by `require_my_active_identity_v2()`;
- the client sends only the horse-offer UUID;
- another active identity receives no row;
- direct browser access to `horse_offers` and `horse_offer_images` remains revoked.

Owner result rules:

- preserve the shared identity pair `content_type = horse_offer` and `content_id = offer UUID text`;
- expose complete owner-editable horse fields, `details`, private owner location values and lifecycle timestamps;
- aggregate images in deterministic primary/order/time/ID order;
- expose image IDs and safe URLs, but not Storage paths or uploader IDs;
- do not expose `current_publication_event_id`; it remains an internal publication-integrity pointer.

This is a read-only foundation. A later typed client contract may consume it, followed by a separate read-only owner detail route. Draft editing continues to use `save_my_horse_offer_draft_v1`; publication and lifecycle mutations remain separate future contracts.

<!-- SELQIRO_OWNER_HORSE_OFFER_DETAIL_READ_PRODUCTION_V1 -->
## Owner horse-offer detail read contract in production

Production migration `20260913113000_add_owner_horse_offer_detail_read.sql` adds `public.get_my_horse_offer_v1(uuid)` as the authenticated owner-side read boundary for one horse offer.

Architecture rules:

- `public.horse_offers` remains the canonical horse-domain source of truth.
- The shared marketplace-item projection remains the compact cross-type list/management read model; it does not replace the domain-specific owner detail contract.
- The client supplies only the horse-offer content ID. The database resolves `auth.uid()` and the active identity through the existing identity authority.
- A horse offer is returned only when it belongs to the caller's current accessible active identity.
- The RPC is read-only, `STABLE`, `SECURITY DEFINER`, and uses a fixed search path.
- Ordered horse images are returned as safe owner-facing metadata. Internal Storage paths, uploader IDs and the current publication-event ID are not exposed.
- Direct table privileges for `horse_offers` and `horse_offer_images` remain closed to ordinary browser roles.
- `PUBLIC` execution is revoked; `anon` has no direct execute grant; authenticated and service execution remain explicit.
- The contract does not publish, pause, close, reject or archive an offer and does not change confirmations, policy acceptance, store categories or Energy.
- No shadow `listings` row is created for a horse offer.

The first client patch after this production checkpoint must stay read-only: add the typed entity model, row mapper and RPC wrapper under the horse-offer entity boundary. Route composition, editing, publication orchestration and lifecycle mutations remain separate later checkpoints.

<!-- SELQIRO_OWNER_HORSE_OFFER_DETAIL_CLIENT_CONTRACT_V1 -->

## Owner horse-offer detail typed client boundary

The production owner-detail RPC `public.get_my_horse_offer_v1(uuid)` is consumed through the horse-offer entity layer rather than directly from UI components.

Client structure:

- `src/entities/horse-offer/model/types.ts`
  - owns `OwnerHorseOfferDetail`, ordered safe image metadata and the owner-visible lifecycle status union;
- `src/entities/horse-offer/api/mappers.ts`
  - maps `unknown` RPC rows field by field;
  - verifies the `horse_offer` discriminant and the shared `content_id = offer_id` identity;
  - validates numeric, enum, object and image-array values;
  - intentionally omits Storage paths, uploader IDs and internal publication-event references;
- `src/entities/horse-offer/api/getMyHorseOffer.ts`
  - validates the UUID input;
  - performs one browser RPC call;
  - returns one typed owner detail or `null`;
  - rejects malformed payloads and unexpected multi-row responses.

Architecture rules:

- canonical horse data remains in `public.horse_offers`;
- UI must not read the horse tables directly;
- detail read and future mutations stay separate contracts;
- the first client checkpoint is read-only and has no hook, route or UI connection;
- edit, publication, lifecycle, category and image operations require later isolated server contracts and checkpoints.

<!-- SELQIRO_V2_OWNER_HORSE_OFFER_READ_ONLY_DETAIL_ROUTE_20260913 -->
## Owner horse-offer read-only detail route

The controlled `horse_offer` domain now has a private owner detail surface without creating a duplicate generic `listings` row.

### Route and layers

- `app/v2/my-area/horse-offers/[id]/page.tsx`;
- `components/v2/my-area/V2HorseOfferDetailPage.tsx`;
- `src/features/horse-offer-detail/components/OwnerHorseOfferDetailPage.tsx`;
- `src/features/horse-offer-detail/model/useOwnerHorseOfferDetail.ts`;
- `src/entities/horse-offer/api/getMyHorseOffer.ts`;
- `public.get_my_horse_offer_v1`.

The route parameter is the canonical horse-offer UUID and must not be coerced into the generic bigint listing ID shape. The data path is:

`route → feature page → useOwnerHorseOfferDetail → getMyHorseOffer → get_my_horse_offer_v1`.

The hook owns loading, error, not-found, retry and stale-result cancellation. UI components do not call Supabase directly.

### Security and read-only boundary

`get_my_horse_offer_v1` resolves the authenticated user's active identity and returns only the matching identity-owned horse offer. A missing or inaccessible offer uses the same calm not-found owner state.

This checkpoint contains no edit, publication, lifecycle/status, store-category, image, Energy, database or production mutation. Generic listing detail and edit routes remain unchanged.

`MyAreaHorseOfferRow` is not linked to this route yet. The next patch must first audit navigation and return-context behavior, then connect only horse-row detail navigation while preserving ordinary listing detail/edit/status behavior.

<!-- SELQIRO_MY_AREA_HORSE_OWNER_DETAIL_NAVIGATION_V1 -->
## Owner horse-offer row → owner-detail navigation contract

The My Area marketplace-item surface now connects `horse_offer` rows to the authenticated owner detail route without weakening the controlled horse-offer domain boundary.

### Navigation contract

- source component: `src/features/my-area/components/MyAreaHorseOfferRow.tsx`;
- destination: `/v2/my-area/horse-offers/[id]`;
- canonical route ID source: `item.contentId`;
- URL encoding: `encodeURIComponent(item.contentId)`;
- clickable surface: row image or placeholder plus the primary text block;
- price, lifecycle badge and read-only explanation stay outside the link.

The shared marketplace-item identity remains `content_type + content_id`. The route does not infer a numeric generic-listing ID and does not create a duplicate row in `public.listings`.

### Read-only boundary

This checkpoint deliberately keeps the horse row and detail route read-only:

- no edit route is exposed;
- no publish action is exposed;
- no status selector is exposed;
- no store-category assignment is changed;
- no image mutation is added;
- no Energy operation is added.

The ordinary listing branch keeps its existing `/v2/listing/[id]`, `/v2/my-area/listings/[id]/edit` and listing-only status actions.

### Validation

The patch passed:

- the production build;
- a wide-layout owner-flow browser test;
- a narrow-layout browser test;
- ordinary-listing detail/edit/status regression checks;
- staged-diff integrity verification.

### Deferred return-context contract

My Area view-all/filter/scroll restoration is not part of this navigation checkpoint. Returning with the browser Back action may still restore the five-row overview preview. A later isolated return-context patch should preserve the expanded state, filters and relevant row/scroll position without coupling that state to the horse-offer mutation work.

### Next controlled sequence

Begin with a read-only audit of owner horse-offer edit, policy acceptance, publication and lifecycle mutation contracts. Add each write boundary separately after the existing owner-detail read contract.


<!-- SELQIRO_V2_OWNER_HORSE_EDIT_READ_ONLY_CHECKPOINT_20260913 -->
## Owner horse-offer read-only edit-form boundary — 2026-09-13

### Implemented layers

`app/v2/my-area/horse-offers/[id]/edit/page.tsx`
→ `components/v2/my-area/V2HorseOfferEditPage.tsx`
→ `src/features/horse-offer-edit/components/OwnerHorseOfferEditPage.tsx`
→ `useOwnerHorseOfferEditForm`
→ existing `useOwnerHorseOfferDetail` / `getMyHorseOffer`
→ existing owner read RPC `get_my_horse_offer_v1`.

The feature uses the canonical horse-offer UUID, not a generic numeric listing ID. Authorization stays in the existing owner-read server contract. No new database or authorization rule is introduced here.

`horseOfferEditHydration.ts` owns the pure owner-detail-to-form mapping. It reuses the shared listing-create horse state factories and separates concrete-horse facts from wanted preferences. `details.wanted.budget` stays a buyer budget; `details.wanted.search_area` stays a search area. `details.recurring_fee.period` remains structured. Current EE/EUR form defaults are reused, not generalized to unsupported markets.

The feature page composes the existing basic, use, disclosure, price and location field components inside a disabled fieldset. Title/description are additionally read-only. The image section only renders the ordered owner image metadata. Navigation and read retry are available; mutation actions are not.

### Write boundary remains closed

There is no save import or mutation in this edit feature. Publication, policy acceptance, lifecycle status, store categories, image upload/deletion/primary selection and Energy remain outside this checkpoint. Existing My Area row navigation and ordinary listing management are not changed.

Do not treat this hydration state as a complete persistence snapshot. Before the draft-save connection, audit round-trip behavior against the actual existing RPC and mapper, especially values not represented in the form, private location/coordinates, structured details and fallback defaults. Unsupported stored values must not be silently erased or reinterpreted. Draft-only write authorization must remain server-enforced; other statuses stay read-only until their own mutation contracts exist.

### Validation and following work

The original six-file patch passed build and user-confirmed desktop/narrow-browser checks. Its recovery snapshot still matches the tested staged diff. `wanted` was optional in that browser checklist and was not tested because no wanted draft existed. Recovery collection did not rerun build or browser tests; the checkpoint runner reruns build before commit.

The next logical capability may combine an existing draft-save API connection, guarded feature hook, editable fields, dirty/saving/success/error states, targeted tests and documentation. This is one cohesive change, not permission to merge unrelated or security-sensitive operations. Publication, destructive Storage work, database/authorization changes and Energy/payments keep separately validated boundaries.

The prior My Area `Vaata kõiki` / Back / scroll-restoration issue stays deferred.


<!-- SELQIRO_OWNER_HORSE_DRAFT_UPDATE_CONTRACT_20260913 -->
## Owner horse draft update and version boundary — 2026-09-13

The audited `5f59250` edit form stays read-only. The previous plan to directly reuse
the create/resubmit RPC is superseded by the update-only contract documented in
`docs/architecture/horse-offer-draft-update-v1.md`.

- `horse_offers.edit_revision` is the server-maintained optimistic version; it is
  serialized as text and must never be parsed as a JavaScript Number.
- `get_my_horse_offer_edit_snapshot_v1` returns the existing owner-safe detail and
  its matching revision in one SQL statement; separate detail/revision fetches
  are not permitted for editor initialization.
- `update_my_horse_offer_draft_v1` requires an existing UUID, expected revision and
  closed scalar patch; authority is resolved server-side and ownership is in the
  row-lock predicate. Only exact draft status is writable.
- Missing keys preserve values; optional explicit null clears only that field.
  Branch-specific JSON leaves are changed without replacing unrelated metadata.
- Offer kind, country/currency, lifecycle, private coordinates, images, policies,
  categories and Energy remain outside the mutation allowlist.
- Existing timestamp and search-vector triggers remain in place; revision changes
  also observe legacy/trusted writers. This does not make legacy writes themselves
  revision-checked. Coordinate their retirement before exposing the new editor.

Local transactional contract/regression checks and build passed. The migration and
all test fixtures were rolled back, with pre/post catalog and row-count checks.
No client, browser-flow or production deployment was performed in this checkpoint.


<!-- SELQIRO_HORSE_DRAFT_UPDATE_PRODUCTION_20260914 -->
## 2026-09-14 — Production installation of owner draft-update v1

The controlled rollout from source `fae9914` applied migration `20260913190000`
to `vyjletlmwoiwxsnsunlm`. Post-rollout history contains 18 paired local/remote
versions; post-dry-run has no pending migration. Source and Git worktree were
unchanged and remote equality was verified during that user run.

Installed additions: `horse_offers.edit_revision` (bigint, default 1, not null,
check >= 1), `trg_horse_offers_edit_revision_v1` and these functions:
- `advance_horse_offer_edit_revision_v1()`;
- `apply_horse_offer_draft_patch_v1(public.horse_offers, jsonb)`;
- `get_my_horse_offer_edit_snapshot_v1(uuid)`;
- `update_my_horse_offer_draft_v1(uuid, bigint, jsonb)`.

The rollout compared function signatures/bodies/search_path/owners and explicit
ACLs to the reviewed migration. The two owner RPCs have authenticated/service-role
execute grants; authorization remains server-side. The helper boundary stays
closed to anon/authenticated. Existing save/read bodies and other compared public
DDL were unchanged. The normalized public invariant contained 1185 statements
and SHA-256 `8c698d4a0dfd9932a60e44f32f84fb6632706ac628d176a41a065c596f1c079d`.

Pre-schema SHA-256: `e62c9372f77febc58236dd11f1e9d91a8dd81d85cd722e7e7522fef592867b12`.
Post-schema SHA-256: `014872091409064d819041f06e35e228f789891a2030c62095ecd3cda3a56c28`.
Full schema files remain private in the user's rollout report directory. They are
schema copies, not application-data backups. This check did not cover Storage,
cluster-role inheritance, runtime RPC writes or browser/deployment behavior.

The earlier table-detection stop was a confirmed `CREATE TABLE IF NOT EXISTS`
parser false negative, not absent production tables. No table reconstruction was
needed. The existing pinned native Supabase CLI 2.117.0 completed the rollout.

The owner edit form is NOT enabled by installing these functions. A separate
legacy-writer transition must protect both entry points before writable UI ships;
the old save RPC is not made CAS-safe by the new revision trigger alone.
Publication, images, lifecycle, store categories and Energy stay outside this step.
Future database corrections require a new migration, never edits to this one.


<!-- SELQIRO_HORSE_DRAFT_REPEAT_SAVE_CLIENT_V1 -->
## Compatible horse draft repeat-save client — 2026-09-14

ListingCreatePage is now only the auth boundary. A keyed ListingCreateForm composes
the shared horse fields, extracted text/image sections and useHorseOfferDraftSave.
The hook subscribes to one user-scoped HorseDraftSession with cached immutable
state snapshots. This pure controller owns the in-flight lock, actor binding, last
acknowledged payload/revision and conflict/unknown-result gates. It has no global
cache and no automatic write retry. Auth callbacks do not await Supabase work.

getHorseDraftActor reads the verified user and exact stored active_identity_id,
without a display fallback. It is a precheck, not atomic server authorization.
saveMyHorseOfferDraft accepts creation only; its existing RPC argument mapping is
unchanged. updateMyHorseOfferDraft validates ID/revision/result and sends a closed
scalar patch. horseDraftChanges excludes private coordinates/location text, full
details, type, status, images, policy acceptance, lifecycle, categories and Energy.
Server-side normalization may produce a no-op, preserving the returned revision.

Source tests use a fake Supabase boundary; they cannot prove runtime RLS or React
behavior. The actual installer build and manual sale/wanted/identity/type-lock
regression results must be reviewed before commit. Full contract and remaining
risks: docs/architecture/horse-draft-repeat-save-client-v1.md.

Production 20260913190000 remains installed and unchanged. The owner editor remains
read-only. After compatible-client validation/deployment, separately retire legacy
updates and resolve first-create identity/idempotency risks with server tests.


<!-- SELQIRO_REPEAT_SAVE_BROWSER_COPY_20260915 -->
## 2026-09-15 — Shared horse-field text and client validation boundary

Four shared components (HorseOfferBasicFields, HorseOfferUseFields,
HorseOfferLocationFields and HorseOfferPriceFields) no longer state that everything
is only local and unsaved. They describe data meaning without coupling themselves
to an editable or read-only page. Wanted preferences/search area/budget remain
separate from concrete-horse facts/location/seller price. No new props, event
handlers, API calls, data mapping or save behavior are introduced by this cleanup.

The user's browser evidence covers wanted persistence, narrow layout and A→B→A
identity gating/preservation. Owner read-only hydration was shown separately.
Screenshots do not independently establish UUID/counts, SQL concurrency or every
browser branch. The original 53 Node tests use fake transport, not mounted React
integration; the completion adds four copy/transpilation checks. Confirm fresh
build, visual check, commit and deployment separately using actual result evidence.

The client-first transition remains compatible with the installed server. Old
loaded clients can still update via the legacy RPC; this must be retired only in
a separate controlled server release after client deployment is verified. The
first-create expected-identity and durable-idempotency gaps are still open. No
owner-editor saving is enabled and no applied migration is edited.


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
## 2026-09-16 — legacy retirement cutover validation boundary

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
## Production legacy-writer retirement — verified 2026-09-19

This is the completed rollout state, superseding earlier pending-rollout entries.
Source base: `3e61c14a9cd3d2609f001a51f20ee02f6690dabc`.
Production project: `vyjletlmwoiwxsnsunlm`.
Applied migration: `20260916200000_retire_legacy_horse_draft_updates.sql`;
SHA-256 `d79344d09c2ef23914cc2405262cf1a8e6bd1bcabc8da7944c33a30faf5d4c84`.
The migration and earlier applied migrations are immutable.

### Completed transition and authoritative writes

The 17 September 21:01 (+03:00) rollout installed an exception-only, ALWAYS,
statement-level write guard on horse_offers, dispatched the exact migration once,
checked body plus real migration history, established a post-replacement fence
and drained earlier transactions before removing its own guard. This was a
horse-row pause, not a portal-wide maintenance mode. No application-row test writes
were made by the rollout. The guard is no longer installed.

save_my_horse_offer_draft_v1 preserves the existing null-ID first-create contract.
Non-null p_offer_id is rejected; it cannot overwrite or replace an existing draft.
Existing draft edits use update_my_horse_offer_draft_v1 with expected edit_revision
and a scalar patch. horse_offers remains canonical; no generic listing is duplicated.
The revision trigger, atomic edit snapshot, existing authorization and update
contract were not replaced by retirement.

### Verification and evidence scope

The final verification-only run was 19 September 08:25-08:26 (+03:00).
Its result ZIP is horse-cutover-verification-20260919-082523-_vqh681n.zip,
SHA-256 e084a6e40cc4c1757c4a953dda66a901670aebcb4eba768114c6ea68aec9a954.
Two actual read-only metadata responses confirmed exact new body/history, all 19
versions, no pause and zero pre-fence transactions. The final dry-run was empty.
A fresh private public-schema dump matched the approved body-plus-comment
comparison: 1328 statements per dump; zero residual additions/removals.
Normalized multiset SHA-256:
8666beb34076339096c99645d092d69fe04195ba1bb1d9cf2117864e7965f469.

The previous body-only comparator was too narrow: COMMENT ON FUNCTION is an
intentional schema change in this migration. Only that exact same function's old/new
comment was added to the allowlist, not all comments or unrelated differences.
No corrective production migration or history repair was needed.

Only a local COMPLETE record was added after final verification; ten existing
records and three earlier COMPLETE test journals were preserved. This documents
dated evidence, not a promise about a later live database state. Private schema
dumps were not sent in the result ZIP and do not back up application rows.
The verifier did not rerun SQL, Node, browser, build or deployment tests.
Earlier real local tests remain separate; isolated auth/identity/policy and
history-gap fixtures were synthetic and are not a full production integration test.

### Next boundary

Owner editing is not enabled by this rollout. Its next source audit must use an
atomic detail+revision snapshot and changed-field update of the same existing ID.
Preserve unedited nested/private data; refuse unsupported mappings rather than
normalizing unknown values into destructive defaults. Handle identity/auth changes,
stale responses, conflicts and uncertain saves without silent replay. Keep other
statuses, images, offer type, publication, categories, lifecycle and Energy outside
the draft edit patch. First-create expected-identity/idempotency is still a separate
server/launch contract, not solved by retiring legacy updates.


<!-- SELQIRO_OWNER_HORSE_DRAFT_EDITOR_CLIENT_20260919 -->
## Existing horse draft editing client — 2026-09-19

Base source: `8914dc1`. No new migration or permission change. Existing production
`20260913190000` and retired legacy updates under `20260916200000` are prerequisites
already verified in the completed rollout; neither is replayed here.

### Layering

`OwnerHorseOfferEditPage` is the authentication/UUID gate and keys
`OwnerHorseOfferEditor` by user ID plus canonical offer UUID.
`useOwnerHorseOfferEditForm` wires auth, identity, focus and beforeunload events to
one `OwnerHorseDraftSession`; effect cleanup invalidates reads and unsubscribes.
The session uses only actor/read/update dependencies and keeps immutable cached
snapshots. UI fields/images/composition are separate small modules.

`getMyHorseOfferEditSnapshot` invokes only `get_my_horse_offer_edit_snapshot_v1`.
It accepts 0/1 rows, validates revision as bigint decimal text and verifies both
returned IDs and identity UUID. The existing owner-safe detail mapper is reused.
`ownerHorseDraftForm` validates supported schema/branch/budget/period shapes before
using display hydration. It fixes stored wanted unknown sex in the editor model,
without modifying the ordinary creation mapper. Unsupported shapes remain read-only.
`buildOwnerHorseDraftChanges` compares active scalar input projections of the SAME
baseline and current form, validates changed values and sends a closed patch.
No raw details object, private coordinate, lifecycle or identity field is sent.

### State and failure contracts

- One synchronous in-flight write guard precedes the first await.
- Identity epochs invalidate actor/read results, not the historical fact of a
  possibly committed dispatched write. A late valid ACK is retained for read-only
  reconciliation under the original user/identity, not rebound to another actor.
- Acknowledged write rereads the atomic snapshot; stale/backwards data are refused.
  A later whole snapshot is displayed with a notice; no field merge with old input.
- Failed post-ACK read allows only read retry. Conflict, unknown transport/ACK or
  non-draft rejection preserves input and blocks another write until explicit reload.
- Known validation rejection allows explicit same-revision retry. Server remains
  authoritative for policy capability, active-identity ownership and constraints.
- Non-draft status, offer type, EE market and EUR currency cannot be changed here.
- Locality is locked if any precise private location field is non-null.

### Identity/navigation integration

`identityRouteReload.ts` preserves the prior route predicate except for the exact
`/v2/my-area/horse-offers/<uuid>/edit` path (optional trailing slash).
Other My Area, Energy and owner detail routes still reload. `/v2/sell` is untouched.
Wrong-context fields are hidden but retained only in the same user's mounted
session. Rechecking an existing editor context does not fetch a new revision.
Logout/another account purges the session; user/offer keys prevent route reuse.
Visible Back/reset/discard actions require confirmation. Native SPA Back and
other navigation not intercepted by this feature may discard unsaved input;
refresh/close warnings are browser-dependent and do not make drafts durable.

### Scope and validation

Owner detail now labels the draft link `Muuda mustandit`; other statuses link to
read-only fields. My Area row behavior, scroll/filter return state and generic
listing management stay untouched. Image metadata is displayed without actions.
No publication, new policy acceptance, image/storage operation, status mutation,
store category, Energy or first-create identity/idempotency change is included.

Node tests use actual selected TS modules and fake API responses; UI wiring tests
are static/transpilation checks, not React rendering or authenticated E2E.
The local installer runs both suites and npm build, then stages only this package.
Manual existing-draft persistence, two-tab conflict, editor A→B→A, narrow and
ordinary-flow regression checks must be reviewed before commit/push.


<!-- SELQIRO_OWNER_HORSE_VIEW_CORRECTION_20260919 -->
## Owner horse read presentation and shell wiring — 2026-09-19

The actual layout chain has no V2/my-area/horse owner layout or template. Root
layout supplies SiteHeaderGate; working V2 pages compose V2Shell locally. Both
V2HorseOfferDetailPage and V2HorseOfferEditPage now compose that existing shell
once. Do not add a second global shell, identity selector, or nested main landmark.
The exact UUID edit path continues to skip identity full-reload; other owner
paths retain their existing reload contract. Save/auth hooks and session are not
rewritten for a rendering defect.

`entities/horse-offer/model/ownerPresentation.ts` is a pure owner-read presentation
adapter over OwnerHorseOfferDetail, not a persistence mapper. Specific horse fields
remain specific. Recognized schema-version-1 wanted objects expose buyer budget,
search-area coarse locality, preferences, and preference-oriented disclosures.
Missing/unsupported budget is never read from top-level seller price; missing/
unsupported search area is never read from actual horse location. Unknown shapes
show an explicit warning, not a guessed financial or location value. Equal locality
and region text is displayed once without geocoding or changing stored data.
No arbitrary details objects, private address, coordinates, or verification claim
are rendered. The original read object stays unchanged.

Owner detail UI is split into presentation model, labels/date helpers, reusable
description-list cards and the composing page. Shared helper copy no longer claims
that an already stored budget belongs to a future data contract.

### Actual list-contract limitation — NOT solved with per-row reads

`marketplace_item_projection_v1` selects seller price, actual horse city/region,
not `details.wanted`. `get_my_marketplace_items_v1` returns the same explicit narrow
columns. The types and mapper cannot derive missing budget/search area. This patch
uses explicit detail-only list labels for wanted; real amount/area remains visible
in owner detail/editor only. Ordinary listing mapping is unchanged. Non-draft
horse actions remain read-only; draft row guidance points to editing in detail.

Next server work must use a new additive, owner-authorized bounded read contract
or versioned projection/RPC, returning only semantic wanted summary fields. Prefer
one response with discriminated summary over per-row detail RPCs, browser raw-table
reads or cached editor data. Preserve active-identity rules, pagination/order,
status/category behavior and seller/wanted semantics; review search-area search
coverage separately. This patch neither implements nor applies that SQL.

### Verification scope

User evidence: editor installer 129 checks/build PASS; collector no edits/network.
New correction: 37 pure/element-composition/static checks plus unchanged 129 tests;
actual shared shell/account/identity button UI is interpreted with synthetic hooks,
not a browser. User build and targeted identity A-B-A are still needed. Database
migrations (19), operation COMPLETE journal, old test journals, write APIs and
session/revision logic remain byte-identical. Commit/push remains a separate gate.


<!-- SELQIRO_OWNER_HORSE_EDITOR_BROWSER_ACCEPTED_20260919 -->
## Existing-draft editor: accepted client checkpoint — 2026-09-19

The update-only owner editor uses an atomic owner-safe snapshot with its matching
opaque text revision, a retained form baseline and only deliberate scalar changes.
It preserves unedited/private data, keeps type locked and accepts only drafts.
ACK plus failed reread retries reading, not writing; stale or uncertain writes do
not silently refresh a revision and overwrite newer content. These contracts are
unchanged in the owner-detail/header correction.

Both horse owner wrappers now compose the existing V2Shell once. The editor's
exact UUID route handles identity changes without the old full reload: hide and
block under B; preserve in-memory input and revision on return to A. Other My Area
reload behavior remains unchanged. Wanted detail presentation reads buyer budget,
search area and preferences from details.wanted, never seller price/location.

User confirms wanted detail, A-B-A and narrow layout. Earlier sale/wanted reopen
and second stale-editor refusal were user-reported; there is no new independent
browser/SQL verification by the finishing script. Uploaded evidence has 166 passing
Node cases using actual modules with synthetic transport/hooks/JSX, and a real
Next build. The finisher makes one new build; no source or migration change.

Remaining read-contract gap: the bounded My Area v1 projection/RPC omits wanted
summary fields. Current labels explicitly refer to detail. Next design must add
only owner-authorized summary fields in a separately validated compatible read
contract, retaining filters, ordering, bounds and ordinary-listing behavior.
Never solve the gap with per-card detail queries, full details/private location
exposure, duplicated seller columns or client state as authoritative data.

Known minor UI note: identical city and region may repeat in the editor's area
summary; detail already deduplicates. It is not a data-loss defect and is not
changed in the accepted checkpoint. Non-draft/real-network/logout/ordinary-route
launch regression coverage must not be inferred from the narrow user test report.
Publication, images, lifecycle, store assignment and Energy remain excluded.


<!-- SELQIRO_WANTED_OWNER_READ_ISOLATED_ACCEPTED_20260922 -->
## 2026-09-22 — Additive wanted owner-summary read, selected-schema SQL acceptance

Migration: `20260920150000_add_owner_marketplace_wanted_summary.sql`.
Contract: `docs/architecture/listing-purpose-and-owner-summary-v1.md`.
This is a server-source checkpoint on `1ae842f`, NOT production application.

`get_my_marketplace_items_v2(integer,integer,text,text,uuid)` materializes the
existing owner-authorized V1 page with ordinality, enriches only wanted horse rows
by canonical UUID plus matching identity and restores V1 order. It appends one
versioned JSONB wanted_summary; all 25 V1 output columns remain unchanged.
`project_horse_wanted_owner_summary_v1(jsonb)` is immutable, invoker-security,
private to the owner RPC. Authenticated/service_role may execute only the RPC;
PUBLIC/anon cannot. Existing table/view grants, writers, lifecycle and policy
acceptance are unchanged. No extra schema/data state or duplicate listings.

Summary output is an allowlist: version, budget and coarse search_area. Invalid
sections become explicit null, not fabricated flexible budgets, zero money or
seller-field fallbacks. Valid maximum and flexible budgets retain distinct modes.
The future client validates version/shape and deduplicates identical area labels
only for presentation. No extra detail query per row. V1 pagination, search and
store-category semantics remain authoritative; this does not add search by wanted
budget/area or horse category assignment. Public search scalability requires its
own query-plan/load evidence; this is only a bounded owner-management enrichment.

Validation accepted Sept22 11:26–11:30 (+03): exact unchanged test batch on captured
selected real schema in a NEW network-isolated helper. 13 tables, one view, one
sequence, 22 functions, logical constraints/indexes/triggers, ACL/RLS, selected
schema/role/default privileges matched before and after. The restricted postgres
actor remained non-superuser. 133 exact PASS notices and both completion markers,
exit 0, no helper restart/crash observed, 13 empty tables and candidate absent after
rollback; own helper removed. Original seven catalog sections/ten table digests
and selected logical schema matched after the run. Sequence values are not claimed
to rewind; the helper is discarded. No original test replay.

Evidence: `wanted-selected-schema-test-20260922-112615-yvgblt0g.zip`,
SHA-256 `303fbefa07177fc88a936a2f18d0b078c9fe5d332d120d81f5d23cb5b0ee81fe`.
Not included: the complete Supabase services/extensions/locale/GUC context, Auth
HTTP, production runtime, browser or load tests. Original Sept21 SIGSEGV cause is
not established. Do not call that original run successful or the engine repaired.

Source completion requires new build and exact seven-file commit/push, with no
DB commands. Current client stays on V1; owner editing/saving and corrected detail
remain working, not reverted to read-only. Next: independent production read-only
preflight, separately approved additive migration rollout, then one typed
entity/mapper/My Area presentation patch with browser verification. No write pause
is planned for this additive read; do not reuse the legacy-writer cutover runners.
Launch remains a simple classified-ad/service-contact platform; do not introduce
orders, transaction mediation or booking machinery through this summary work.


<!-- SELQIRO_WANTED_OWNER_READ_PRODUCTION_VERIFIED_20260923 -->
## Deployed minimized wanted owner-summary read — 2026-09-23

Actual production rollout: `wanted-owner-production-rollout-20260923-095611-ncu89gqs.zip`,
SHA-256 `bbe1e603ac5f60a8cc40779d9ad51be8f31060c2c17df6a5f5ef65a1435132a0`.
User run Sept23 09:56-09:58 (+03), finished 09:58:51: one explicitly approved
application of `20260920150000`, CLI exit 0, 20 local/20 remote versions paired,
exact recorded migration SQL, two new function contracts/ACLs verified, post dry-run
with nothing pending. Source remained clean `53615de`; remote equality was checked
in that run. This document does not claim a new live database observation.

### Server contract now present

- `project_horse_wanted_owner_summary_v1(jsonb)`: private IMMUTABLE invoker helper;
  explicit field allowlist, only version/budget/coarse search-area, null unsupported
  sections, no full details/private location/health/preference payload.
- `get_my_marketplace_items_v2(integer,integer,text,text,uuid)`: STABLE SECURITY
  DEFINER owner RPC, existing v1-authorized bounded page plus wanted summary,
  same ordering/filter semantics, no user-supplied identity authority.
- V1, table grants, schema outside those additions, writers, publication, images,
  store-category assignment and Energy were not changed by the migration.

Post metadata confirms exact signatures/bodies/comments/owners/ACLs. The helper's
EXECUTE is closed to all three API roles; the RPC is closed to anon and available
to authenticated/service_role. The recorded migration SQL is the committed source.
Before/after observed role/default-grant and v1 contracts match.

Private post dump: 460781 bytes, SHA-256
`fd14af1eee4db6e5e17d72a3548903292df45941a8393750721106dcb271d95d`.
The on-Mac comparison validated ten added DDL statements; the remaining 1328
statements retain invariant
`8666beb34076339096c99645d092d69fe04195ba1bb1d9cf2117864e7965f469`.
Full dumps stay on the Mac and are not row-data backups. Chat-side review checked
metadata/history and report consistency, not absent complete dump bytes.

### Next client boundary (not implemented by documentation)

The current `getMyMarketplaceItems.ts` still invokes v1; change it only with typed
`wanted_summary` validation and row presentation in the same isolated client patch.
Validate version, object shapes, money mode/amount/currency and coarse area before
display. Preserve the distinction between valid flexible budget and unsupported
summary; never fall back to seller price or actual horse location for wanted.
Deduplicate identical city/region only for display; do not rewrite stored values.
Preserve non-wanted rendering, pagination/order, filters and identity invalidation.
Existing v1 search predicates do not search the new budget/search-area summary;
this UI connection must not pretend otherwise or post-filter a limited page.
Targeted tests cover valid maximum/flexible/zero budget, missing/invalid sections,
non-wanted rows, identity boundaries and narrow layout. Test the visible list
against existing drafts, without requiring re-save or production test SQL.

This docs-only checkpoint makes no runtime code change. Existing editor/wanted
detail remains working; first-create safeguards, images, publication/lifecycle,
store assignment, general listing purposes and public-search scale remain separate.


<!-- SELQIRO_WANTED_OWNER_LIST_CLIENT_20260923 -->
## Typed minimized owner-list client — 2026-09-23

Current base: `4f44a88`, after the completed production read rollout and documentation.
No migration, SQL test, apply, history or operational-journal change in this patch.

Read path:
`useMyAreaListings` -> `getMyAreaMarketplaceItemRows` -> `getMyMarketplaceItems`
-> `get_my_marketplace_items_v2` -> entity mapper -> row mapper -> horse row.
The API still supplies the same five bounded/paginated filter inputs. V2 server
continues to use V1 authorization, filters and ordered page selection. There is
no silent V1 fallback, row-by-row detail fetching, browser identity parameter,
raw details, or additional filtering of an already limited result page.

`ownerWantedSummary.ts` owns the version-1 allowlisted model/parser. Only the horse
wanted branch retains it. Envelope version must be numeric 1; sections validate
independently. Budget is maximum with a finite JSON number within 0..9999999999.99
and at most two decimal digits, or contact with explicit null amount, always EUR.
Search area is EE with explicit string/null city/region, at most 160 Unicode code
points per trimmed label. Missing required output fields or invalid values are
unsupported, not guessed. Unknown keys are not copied into the mapped state.
SQL normalizes valid missing stored fields to explicit nulls before this parser.

`myAreaWantedSummary.ts` builds display labels. A malformed/missing section points
to the existing detail view. A valid empty area is distinguishable from unsupported
area. Identical city/region labels are shown once without rewriting stored values.
`ownerMoney.ts` extracts the existing detail money formatter unchanged, including
explicit grouping; both list and detail use it. Seller amounts remain separate.
My Area horse row wraps wanted area text, while non-wanted metadata keeps its
existing truncation. The mixed desktop heading is `Hind / eelarve`. No action is
added to the row; draft management is still reached through the existing detail.

Existing lifecycle/card keys, generic status/edit actions, V1 search/category
semantics, list effect cleanup and identity-route reload remain intact. Main list
still reloads on header identity switch; owner editor retains its controlled
unsaved-context behavior. This patch does not broaden cross-tab invalidation.

Tests cover max/flexible/zero/invalid budget, area bounds and deduplication,
unknown versions, independent unavailable sections, whitelisting, empty/invalid
list response, bounded one-RPC parameters, returned order, no automatic retry,
actual input adapter and late-response cleanup, row JSX and shared detail money.
Node tests use synthetic transport/hook/JSX fixtures, not React DOM or production.
Installer runs the four suites (245 checks) and actual project build before stage.
Only the user's subsequent browser test and separate completion establish release
readiness. The checklist needs no listing-content write or new fixture; switching
identity uses the existing active-identity setting operation.


<!-- SELQIRO_WANTED_LIST_ACCEPTED_AND_KUULUTUSED_DECISION_20260924 -->
## 2026-09-24 — Accepted owner-list client; separate vocabulary patch

The 17-file V2 owner-list client was installed and built on base `4f44a88`.
The 2026-09-24 09:53 (+03) installer result records 245 passing actual-module
checks (synthetic API transport, hooks and JSX), a successful Next build, exact
staged scope and no DB command. The user subsequently confirmed wanted list /
detail consistency, sale/ordinary preservation, identity A -> B -> A and narrow
layout. These are accepted manual results, not automatic or deployment tests.
Finishing changes only the five existing checkpoint docs; twelve tested runtime/
test files remain byte-identical. It builds, then asks for COMMIT PUSH. The
actual resulting hash and remote/clean state belong to its result report.

The minimized v2 summary stays read-only and bounded: no per-row detail fetch,
raw details leak, copied seller price/location, extra search predicate or second
horse truth source. The production migration `20260920150000` is prior applied
and verified evidence from Sept23 09:58 (+03), with 20/20 history. Do not replay
SQL/APPLY or edit completed journals. The list frontend deployment is unverified.

The user approved `Kuulutused` as the visible umbrella for general listings,
including horses and wanted/rental intents. This is a vocabulary decision, not a
schema rename or public-read contract. `Teenused` and genuine `Tootenäidised`
remain distinct. Change only inspected user-facing labels, headings, search/
empty/error/back copy and neutral creation labels; remove redundant PRODUCT
DISCOVERY. Keep route URLs, component/API identifiers, auth, ranking, filters,
return-context behavior and publication gates unchanged. Do not globally replace
product/showcase terms or alter user-entered titles/descriptions.

The finisher collects allowlisted tracked V2 source and bounded local-import
context read-only for the following patch. Collection is not implementation,
semantic coverage proof, code execution or a new UI test. Review any excluded,
unresolved or limit-truncated entries before writing. Browser-check desktop and
narrow nav, discovery, listing return navigation and preserved service/showcase
labels after the later wording change, then commit that change separately.


<!-- SELQIRO_KUULUTUSED_WORDING_UI_20260924 -->
## 2026-09-24 — V2 Kuulutused presentation vocabulary

This is a presentation-only change on committed/pushed owner-list base
`869be7b83d22d2376ca8038df326fbf5be2944ac`; see
`docs/architecture/kuulutused-wording-v1.md` for exact scope and exclusions.
Menus, discovery/home headings, search placeholder, category fallback and listing
return labels use Kuulutused. Store-category help uses neutral category wording.
The create heading/accessible label is Lisa kuulutus; mobile shorthand is Lisa.

Existing `/v2/products`, `/sell`, source key `products`, storage/history keys,
component names and import/data flow stay intact. Only one static decorative
Product Discovery paragraph is removed. No new category capability, public horse
read, ranking/filter logic, listing purpose field or paid visibility is implemented.
The existing mixed skeleton/live discovery sections are not made production-ready
by changing their headings; those capabilities need their own launch review.

The candidate adds 39 module checks with synthetic hooks/data/JSX (not browser DOM).
The installer runs those checks and a real local build before staging only the
16-file candidate. User browser review precedes a separate commit/push.


<!-- SELQIRO_KUULUTUSED_WORDING_ACCEPTED_20260925 -->
## 2026-09-25 — Accepted V2 listing terminology checkpoint

The reviewed naming candidate changes exactly 27 occurrences in ten existing
modules plus a 39-check test file and five documents (16 paths total).
Installer evidence: `kuulutused-wording-20260925-103306-93y390ug.zip`, SHA-256
`d505b01fba1f912114c5e70eec49205cf492ae9056bdfe4d5f87fcef705dfdb3`.
All 238 manifest hashes / 239 ZIP entries and 205 exported sources matched;
the staged patch reconstructed against the exact base in a temporary Git index.
This review did not contact the user's live Git, database or deployment.

Actual Mac evidence, 25 Sept 10:33:14 (+03): build exit 0; 39/39 Node tests,
zero fail/cancel/skip/todo; 16 staged paths, no unstaged diff, HEAD `869be7b`.
The user subsequently accepted desktop/narrow wording and back-navigation tests.
Test transports/hooks/JSX are synthetic; real browser evidence is the user's
manual confirmation, not an automated DOM test. Vercel remains unverified.

`selqiro-finish-kuulutused-wording.py` preserves the eleven application/test
files and all unrelated source. Only the existing five documentation files
receive exact acceptance additions. A fresh build, full index/source/migration
scope check and explicit COMMIT PUSH precede the same 16-path commit. No new
migration, DB query, Storage action, operational-journal change or install.
Applied migration `20260920150000` remains prior verified production evidence.

The /v2/products route, internal products keys, entity types and return-context
behavior remain stable. /sell is still the mobile add destination. A label change
does not imply general buy/rent persistence, public horse search or publication.
Do not silently upgrade visible discovery/filter placeholders during this finish.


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

### Query-cost boundary

The present source computes the public title/description vector and materializes
matches for an exact count. Page/query limits are not proof of affordable work at
scale. Review the next allowlisted document expression and index together; do not
reuse the old overbroad vector. Measure plans and representative volume separately
before enabling public traffic. Avoid adding external search infrastructure or
complex ranking merely to deliver the initial keyword experience. No millions-of-
concurrent-searches claim follows from the isolated correctness suite.

### Evidence scope is not application behavior

The helper's exact five baseline declarations and synthetic auth make assertions
repeatable but do not establish production role inheritance or public HTTP access.
The new RPC preserves current active/expiry/identity/block semantics, not a universal
public-visibility audit. Currency-aware numeric comparisons, proximity, generic
purpose persistence, public horse search and category-specific numeric filters
remain separate unsupported capabilities. The existing working owner editor is
NOT returned to read-only by this search source checkpoint.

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


## 09.12.2026 — meedia/profiili töökindlus ja peatunud SQL-i jätk

V1 88f5518 sulgemine ja kasutaja login/avatar/cover/sõnumifoto tavakasutus
on vastu võetud. Järgmine meedia ja avaliku profiili kandidaat paigaldati
Macis 46 failina, 161 testi/handoff/build läbisid, kuid 14.17 Tallinn
read-only SQL-eelkontroll peatus HTTP 400 vastusega. Rakendamisi 0,
HEAD/index jäid aluseks ja uut commit/push’i ei tehtud.

Jätkupakett säilitab rakenduse piiritletud ootamise, hiliste tulemuste
kõrvalejätmise ja ebaselge meediakirjutuse taastamise. Profiilipäringu
parandus lahendab Garaaz laadimise tõrget praeguse avatari ühekordse
lahendamise ning lubatud lehekülje valimisega enne kaartide koostamist.
Avaliku schema 3 lepingu, nähtavuse, õiguste ja kategooriaseoste piirid
säilivad. Uut profiili- või uudisefunktsiooni ei lisata.

Algne SQL-kaitse kasutas meedia abifunktsiooni aegunud räsi. Hilisema
vastu võetud 68c3996 määratlusega korrati tõrget lokaalselt; Maci raportis
puuduvat veateksti ei esitata kinnitatud live-diagnoosina. Parandatud
kaitse lubab ainult täpse hilisema slot_asset-määratluse, säilitades
atribuudid ja õigused. Abifunktsiooni ennast ega andmeridu ei muudeta.

Algse päeviku ning rakenduse/build’i tõendi säilitamine on jätkamise
leping, mitte luba kasutada kontrollimata praegust tööpuud. Jätk kontrollib
sisendeid ja artefakte uuesti, hoiab uue SQL/raamistiku tõendi eraldi ning
lubab commit/push’i alles ühe kaitstud rakendamise sõltumatu järelkontrolli
järel. Tundmatu seis peatab. Tegelik uus deployment ja Garaaz kasutuskatse
jäävad uue raporti ja matching Ready / Production tõendada.

Praegune seis/käsk: docs/continuity/CURRENT_STATE.json ja HOSTED_PORTAL.md.
Täpne jätkamise arhitektuur:
docs/architecture/media-profile-reliability-recovery-20261209.md.
