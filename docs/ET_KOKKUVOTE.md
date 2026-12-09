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
## 11.11.2026 — teenuste enda rubriigid ning järgmiste võimete kokkulepped

Jätkame teenuste ühendamisega enda poe rubriikidega. Omanik salvestab need
teenuse muutmisvaates eraldi. Avaliku profiili teenustel ja kuulutustel näidatakse
vaid nähtava sisuga rubriike koos vajalike ülemrubriikidega. Minu alas on
nähtavad kõik omaniku rubriigid. Teenused jäävad omaette loendiks ning üle
esimese 80 tulemuse viib päris lehekülgedega lugemine, mitte uus arvupiir.

Edasised tooteotsused: teenus üks aasta, tööpakkumine üks kuu; ettevõtte
tööpakkumine algul avalikul profiilil ja jagataval detaililingil, Selqiro üldises
tööotsingus hiljem. Üldotsinguks vajalikud rubriigid ja andmed kogutakse kohe
ning esialgset nähtavust selgitatakse avaldamisel. Ajutise pakkuja peitmise
soovitus on vaataja enda 7-päevane otsingueelistus koos tagasivõtmisega.
Need hilisemad võimed ei kuulu käesolevasse rubriikide tarnesse.

Täpne üks praegune seis on `docs/continuity/CURRENT_STATE.json`; käivitusjuhend
on `docs/continuity/HOSTED_PORTAL.md`. Allpool säilib varasem ajalugu, mitte
paralleelne tänane NEXT-nimekiri.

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
## 10.11.2026 — PREPARED: enda poe rubriikide haldus

Praeguse Minu ala uus ettevalmistatud osa lubab lisada poe ülemrubriike ja nende
alamrubriike, muuta nime ning kinnitusega eemaldada ühe lasteta rubriigi.
Rubriigi eemaldamisel jäävad kuulutused, pildid ja kirjeldused alles. Haldus on
inglise ja eesti keeles. Kuulutuse muutmisvaatest avaneb haldus uues vahelehes,
et salvestamata kuulutuse sisestus säiliks.

Salvestus seotakse kontrollitud kasutaja ja aktiivse identiteediga; õiguse
otsustab andmebaas. Ebakindla tulemuse korral jääb sisestus alles ja enne järgmist
kirjutust tuleb salvestatud seis käsitsi üle kontrollida. Vana seostetabeli
otsekirjutuse RLS-i parandust ega fotode automaatse koristuse lõpetamist sellest
ei järeldata.

Kohaliku lähtekoodi kontrollid ja päris kasutuse piir on kirjas
`docs/continuity/STORE_CATEGORY_MANAGEMENT_20261110.md`; arhitektuur on
`docs/architecture/store-category-management-v1.md`. Selle uue etapi Maci
rakendamist, päris SQL-i, commit/push'i ega Verceli tulemust pole veel kinnitatud.
Varasem rubriigivalikute salvestamise ja profiilifiltri kasutajavastuvõtt säilib.
Üks praegune tööjärg on CURRENT_STATE.json-is; allpool olevad vanad käsud on ajalugu.

---

<!-- SELQIRO_SERVICE_PREFLIGHT_R2_20261108 -->
## 08.11.2026 — Teenuste paigalduspaketi r2 parandus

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
## 08.11.2026 — hobuse muutmine vastu võetud; teenused ühise voo peale

Kasutaja kinnitas, et „Muuda” avab kohe muudetavad väljad, pärast salvestamist
saab samas vormis uuesti muuta ja salvestada ning kõik muudatused on avalikus
vaates nähtavad. Hobuse vahetu muutmise parandus on kasutuskatse järgi vastu
võetud; seda katset ega varasemaid galerii katseid ei küsita uuesti.

Teenuste uus kandidaat ühendab ühe „Avalda” vormi, Minu ala „Muuda” / „Salvesta
muudatused”, fotod, aktiivse/peatatud oleku, päris avaliku otsingu ja detaili ning
olemasolevad sõnumid. Kanooniline services UUID ja olemasolevad teenused säilivad.
Eraldi kohustuslik mustandiks salvestamine jääb ära. Teenuse avaldamine ja muutmine
kasutavad kontrollitud tulemust, revisjoni ning taastatavat toimingut.

Praegune tõendipiir ja järgmine samm: `docs/continuity/CURRENT_STATE.json`.
Paigaldusjuhis: `docs/continuity/HOSTED_PORTAL.md`. Leping:
`docs/architecture/service-publication-v1.md`. Teenuste live-paigaldust ei
väideta enne selle raportit ja kasutuskatset. Allpool olevad vanad ootel-kirjed
on ajalugu.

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
## 08.11.2026 — ruumiparanduse r2 parandab eelkontrolli alust

Esimene üleslaadimisruumi pakett peatus `DATABASE_PRECONDITIONS_NOT_MATCHED`
teatega enne andmebaasi või lähtefailide muutmist. Build, commit ja push ei
alanud. Kasutaja saadetud `result.json` kinnitab endiselt edukat hobuse r2
alust: `main` `6bb4385` ja 1165 faili. Vana peatuse päevik säilib.

Põhjus oli meie kohaliku kontrollaluse koostamises: sealt puudusid 17
varasema väljalaske privaatset funktsiooni. Nende täpsete määratluste,
omanike ja õiguste taastamine säilitatud lähtekoodist annab mõlemad
tegelikus raportis nähtud räsid. Uus r2 parandab kontrollalust ja sellest
tekkivaid kaitseid. Rakenduse viis runtime-faili ja ruumiparanduse kolm
SQL-moodulit on eelmise kandidaadiga samad; tootmise õigusi ei laiendata.

Praegune pakett on `selqiro-uleslaadimise-ruum-20261108-r2.zip`; üks käsk ja
sama kahe fotoga hobusetoimingu jätkamine on `docs/continuity/HOSTED_PORTAL.md`-s.
R2 ruumiparanduse Maci paigaldus, Ready ja avalik kahe fotoga tulemus on veel
ootel. Mitmesaja kuulutuse eesmärk, otsustamata püsiv arvupiir ning teenuste
järgmine Avalda / Minu ala Muuda–Salvesta töö säilivad; töökuulutused hiljem.
Allpool säilib varasem ajalugu; vanad ootel-olekud ei ole tänased juhised.

---

<!-- SELQIRO_UPLOAD_CAPACITY_20261108 -->
## 08.11.2026 — hobuse r2 paigaldatud; kahe foto ajutise ruumi parandus

R2 edu on raportiga kinnitatud: puhas `main` `6bb4385`, 1165 faili ning
andmebaasi/build'i/push'i edukas tulemus. Kaks uut fotot peatusid vana
reserviarvestuse tõttu: 175 MiB algfaile + 84 MiB avaldatud veebipilte +
58 MiB uut reservi = 317 MiB. Uus ajutise töö arvestus saab 233 MiB juba enne
koristamist. 300 MiB ei ole kontole kokku lepitud püsiv mahu- ega kuulutuste piir;
kasutaja soovib mitusada kuulutust ja täpne arvupiir on veel otsustamata.

Parandus sisaldab sama algse kasutaja avaldatud SOURCE-failide piiratud
lõpetamist. Kolm avatud toimingut ja 20 uut toimingut/24 h jäävad eraldi
kasutuselevõtukaitseteks. Terminalne koristus vajab eraldi tööd. 67 uut
runtime-katset, 198 senist regressiooni, TypeScript ja viie muudetud runtime-faili
ESLint läbisid; kohalik build läbis 28,29 s sünteetiliste seadetega. Uue
paranduse Maci paigaldus, Ready ja kahe fotoga avalik tulemus on veel ootel.

Praegune käsk ja sama toimingu jätkamine on `docs/continuity/HOSTED_PORTAL.md`-s;
täpne tõend on `docs/continuity/UPLOAD_CAPACITY_20261108.md`-s. EN/ET ning üks
vastu võetud 9 s fotolisamine säilivad. Järgmisena teenused kanoonilise UUID
ja sama Avalda / Minu ala Muuda–Salvesta vooga, töökuulutused hiljem.
Allpool säilib varasem ajalugu; vanad ootel-olekud ei ole tänased juhised.

---

<!-- SELQIRO_LISTING_PRIMARY_IMAGE_REPAIR_20261101 -->
## 01.11.2026 — Tegelik peatumine ja põhipildi paketi eelduste parandus

Kasutaja tegelik jooksuraport kinnitab, et eelmine põhipildi pakett peatus
`DATABASE_PRECONDITIONS_NOT_MATCHED` teatega etapis `baseline_verified`.
Maci 12:13:23 UTC alanud käik kontrollis baasi
`b0a04fccbf354f0480a4b6eb8dd176b3c55383a8`. Ainult lugemiseks tehtud andmebaasi
eelkontroll lõppes exit 0-ga; üheksast kaitsest ebaõnnestusid `functions` ja
`final_writer_policies`. Andmebaasi kirjutamist, build'i, uut commit'i ega
push'i ei alustatud. Raport ja vana jooksupäevik säilivad.

Põhjus tuvastati meie kohaliku kontrollaluse koostamises: kasutati
identiteediga piiratud poliitikate asemel `USING(true)` näidispoliitikaid ning
`final_receipt` funktsiooni varasemat 20-core määratlust hilisema 30-multipart
määratluse asemel. Õigest allikast taastatud sõltuvuste räsi kattub täpselt
kasutaja raportiga. Parandus taastab õige kontrollaluse; õiguste piire ei avardata.

Rakenduse runtime, põhipildi SQL-muudatus ja paigaldaja runtime on muutumatud.
85 kliendi-, 78 HTTP-piiri-, 50 paigaldaja-, brauseri-, build'i- ja lindi tõendid
säilivad varasemast; neid selles paranduses uuesti tehtuna ei esitata.
Kaks uut paigaldaja regressioonikatset ning parandatud kontrollalusega 26 SQL-i
runtime- ja 19 paigalduskaitse katset läbisid. Vana paketi täpselt kahe kaitse
peatus taastoodeti; õige kontroll võtab kehtiva aluse vastu ning tõrjub aegunud
funktsiooni ja laiendatud poliitikaid. Need on kohalikud PGlite 18 kontrollid.
Paranduspaketi Maci rakendamist ega Verceli Ready tulemust pole nähtud.

Uus paigalduspakk on `selqiro-kuulutused-pohipilt-parandus-20261101.zip`;
eraldi üleandmine uuendatakse nimega `selqiro-uleandmine-20261101.zip`.
Ulatus ja edasine järjekord säilivad: põhipilt ning merevaigutoon; seejärel
kuulutuspiltide täielik elutsükkel ja hobused samas kuulutuste voos.
Jooksev tõend: `docs/continuity/LISTING_PRIMARY_IMAGE_REPAIR_20261101.md` ja
`docs/continuity/CURRENT_STATE.json`. Allpool on säilitatud varasem ajalugu.

---

<!-- SELQIRO_LISTING_PRIMARY_IMAGE_20261101 -->
## 01.11.2026 — Põhipildi valik ja kuulutuste värvitoon: kontrollitud kohalik jätk

Kuulutuste esimene väike jätk on lähtekoopia koodis ette valmistatud: omanik
saab avaldatud kuulutuse olemasolevatest hallatud piltidest valida põhipildi.
Kuulutuste otsingu ja Minu ala kuulutuste sektsiooni merevaigutoon on taastatud,
sisukaardid jäävad valgeks. Koristamise tekst eristab sisu eemaldamist ja
pildifailide veel kinnitamata lõppkoristust. Uute piltide lisamine, olemasolevate
eemaldamine ja kogu failikoristuse lõpetamine jäävad järgmisse töösse.

85 mudeli/kliendi ja 78 HTTP-piiri katset läbisid. Lõpliku lähte integreeritud
muutmisvaadet kontrolliti 1440, 390 ja 320 px laiuses sünteetilise Authi ning
kinni püütud HTTP-ga; välispäringuid ega lehevigu ei olnud. PGlite 18 kohalikud
23 SQL-i runtime- ja 15 paigalduskaitse katset ning paigaldaja 50 katset läbisid.
Lõplik build läbis 19,73 sekundiga ja kuue runtime-faili ESLint hoiatusteta.
Need kontrollid ei kinnita päris andmebaasi, Maci rakendamist, uut commit/push'i
ega Verceli Ready tulemust.

31.10 vastu võetud sõnumifotod, Viofo foto ja telefoni kirjutusväli säilivad.
Viimane kasutaja näidatud commit on
`b0a04fccbf354f0480a4b6eb8dd176b3c55383a8`; uut commit'i ei oletata.
Järgmisena jätkame kuulutuspiltide kogu elutsükliga ning hobuste ühendamisega
samasse kuulutuste voogu. Logod, Uudised ja ülejäänud moodulid järgnevad senises
plaanis; Energy/maksed jäävad avaliku käivitamise eelseks kohustuseks.

Selle etapi paranduspaketi nimi on `selqiro-kuulutused-pohipilt-20261101.zip`;
eraldi üleandmise nimi on `selqiro-uleandmine-20261101.zip`. Üleandmine antakse
suurema kontrollitud etapi järel, vestluse või töökonteksti vahetamisel ning
kasutaja soovil. Jooksev seis ja kontrollide piir on
`docs/continuity/CURRENT_STATE.json` ja
`docs/continuity/LISTING_PRIMARY_IMAGE_20261101.md`. Allpool säilib varasem ajalugu.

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
## 26.10.2026 — Veebikeskkond loetud; hosted-ühenduse esimene kood valmis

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
## 26.10.2026 — Kohalik pildiga kuulutus töötab; jätkame senise teenusetöövooga

Taivo kinnitas kell 19:12–19:13 kohaliku tavakuulutuse lisamise: „bmw”, 5257 €,
aktiivne kuulutus, kolm pilti, detailvaade ja avanev galerii. HMR-i laadimistõrke
parandus on kasutuskäiguga vastu võetud. Vanad alglaadimise ja HMR-i NEXT-juhised
on ajalugu; sama kohalikku avaldamist ega lõpetatud paigaldajaid ei korrata.

Veebipakendi järgmine parandus lisab next.config.ts kaudu avaldamise API
failijälge native pilditöötleja kolm CJS-faili ning Sharpi sõltuvused. Vaikimisi
Next 16.2.1 Turbopack-build ja eraldatud failikomplekti PNG→WebP töötlus läbisid.
See parandus on assistendi lähtekoopia ettevalmistus; Maci ülekanne, commit/push
ning uus Verceli juurutus on tegemata. Dokumentide uuendamine ei ole uus build.

20:27 Verceli kuvatõmmis näitab olemasoleva selqiro projekti main-haru e95fa9c
versiooni Ready 41s / Production, kuupäevaga Oct 17. See on visuaalne
juurutustõend, mitte värske Maci Git-seis ega Verceli API kontroll.

Jätkame kasutaja soovil samas vestluses: Maci terminal, olemasolev Git ja
pinnitud Supabase CLI, push ning Verceli automaatjuurutus. ChatGPT ühenduste
puudumine selles vestluses ei muuda seda senist tööviisi kasutamatuks.
Täpne avalik teenuseinfo ja taastatud CLI pin on docs/continuity/SERVICE_ACCESS.json.
Järgmine väike samm on olemasoleva ligipääsuga ainult metadata lugemine veebieelvaate
sidumiseks. Välise paketi next-action/selqiro-read-existing-web-context.py ja
read-only-inventory.sql on ette valmistatud; kasutaja Macis on käik veel tegemata.
Praegune tööjärg on CURRENT_STATE.json-is; allolev tekst säilib ajaloona.

---

## 24.10.2026 UTC — Avaliku profiili pildid ja pakkumised

Minu ala parandus ja viimane valitud lõppkoristus on vastu võetud. Varasemad
peatatud testseansid jäävad alles ning nende käivitajaid uuesti ei kasutata.
Uus sama Selqiro parandus teeb profiili avalikud teenused, vitriinid ja nende
pildigaleriid loetavaks nii omanikule, teisele kasutajale kui ka kontota külastajale.
Mustandid, arhiivitud sisu, aegunud vitriinid ja valesti seotud pildid ei ilmu.

25 uut kliendikontrolli ja 22 päris andmebaasi kontrollirühma läbisid. Päris
brauseris toimisid kõigi kolme vaataja galeriid, järgmise pildi avamine, teenuse
varupilt ning tavaline kuulutusekaart. Teise kasutaja vaadet kontrolliti ka 390px
mobiililaiusel. Need on uue sünteetilise keskkonna tulemused; olemasolevaid kontosid,
kuulutusi, pilte ega päevikuid ei kustutatud. Esimese brauserikatse ebaõige
kuulutusekaardi valija parandati testis, rakendus selle tõttu ei muutunud.

Üks jätkupakk ühendab lähteparanduse ja uue profiilikatse. Enne Macis kirjutamist
kontrollib see tegelikku Git-seisu ning säilitab mõlemad vanad peatatud konteinerid.
Uue 790-failise lähtekoodi build’i tulemus tuleb eraldi samade räsidega aruandest;
see tekst ei ennusta tulevase Maci käigu õnnestumist. Commit/push ja production’i
avamine siia ei kuulu. Profiili näidisuudised ja Kirjuta/Jälgi jäävad eraldi tööks.
Praegune juhis on CURRENT_STATE.json-is; allolevad vanad käsud on ajalugu.

---

## 23.10.2026 — Jätkame Minu ala parandusega

Varem testitud V2 voog ja valitud lõppkustutus on vastu võetud. Vana testseanss
on peatatud ning selle käivitusfaili ei kasutata uuesti. Kasutaja kinnitas viimases
katses toimivad pildid, staatuste muutmise ja kahesuunalise sõnumivahetuse.

Järgmine sama rakenduse kandidaat teeb Minu ala identiteedi ja profiililingi
Energy-st sõltumatuks, eemaldab näidisnumbrid/uudised ning jätab nähtavale
toimivad haldus- ja navigeerimisvõimalused. Kategooria lugemisõigus parandatakse
värskes eraldatud keskkonnas. Uued sihitud kontrollid: 11 brauserijuhtumit ja
6 PostgreSQLi õigustejuhtumit / 23 väidet PASS. Täisbuild’i ja Maci rakendamise
tulemus tuleb lugeda sama allikaga seotud uuest aruandest, mitte sellest tekstist.

Üks uus käivitus kontrollib enne kirjutamist tegelikku Git-seisu, rakendab ainult
läbi vaadatud lähteparanduse ning avab värske testkeskkonna. Commit’i, push’i ega
production’i avamist see ei tee. Olemasolevad kontod, kuulutused, pildid ja päevikud
säilivad. Praegune juhis on `docs/continuity/CURRENT_STATE.json`; allolev tekst
säilib ajaloona ja selle vanu käske ei korrata.

---

## 17.10.2026 — V2 avaldamisvoog on integreeritud täisrepositooriumiga

<!-- SELQIRO_V2_FULL_REPOSITORY_INTEGRATION_20261017 -->

**Eraldatud täisrepo viimane päris build on PASS. Küsitud seitse V2 brauserietappi
on tõendatud; koondotsus on `PASS_WITH_SCOPE_LIMITATIONS`. Viimase brauserikäigu
toortulemus jääb `FAIL`. Üleslaadimine ja avaldamine production'is on suletud.**

Alus on vastu võetud `e95fa9ce1d41b9b4c6e4884b6076f414173a946d`; selle SOURCE RELEASE
commit/push ning Ready/Production tõend on lõpetatud ajalugu. Täisrepo 729 baasfailile
lisandub 55 uut faili: kokku 784. Harus `work/v2-integrated-flow` on 88 koodirada ja
samasse muudatusse kuuluvad viis dokumenti, kokku 93 rada (38 muudetud, 55 uut).
Ühtegi baasfaili pole kustutatud; kõik 23 migratsiooni säilivad. Uut commit'i ega
push'i see checkpoint ei kinnita. Kasutaja Maci tegelikku Git-seisu pole siin mõõdetud.

Olemasoleva avaldamisvooga on seotud lisamine, pildid, avaldamise taastumine,
avalikud vaated, konto ja identiteediga seotud suhtlemine, omaniku haldus ning
lõppkustutus. Täisrepo integratsioon täpsustab login'i turvalist tagasiteed,
Lisa/Sõnumid navigeerimist ning mõlema `/v2/messages` vaate V2Shelli. Valmis lugejaid,
hinna- ja omaniku lepinguid kasutatakse edasi.

- Viimane `npm run build`: 17.10 kell 14:41:10–14:41:23 UTC, Node 24.19.0,
  npm 11.13.0, Next 16.2.1, vaikimisi Turbopack, exit 0.
- Päris Auth ja navigeerimine ning säilinud sõnumite lugemine on seotud 14:31
  build'iga; pärast seda muutusid ainult kaks sõnumivaate ümbrist. Need vaated,
  mobiili Lisa/Sõnumid, päris profiili RPC koos kolme tühja jaotisega ning välise
  `next`-i asemel samale origin'ile `/my-page` naasmine on kontrollitud 14:41 allikal.
  Viimane toorraport jääb FAIL: legacy `/my-page` kolm lugemist said 403 ning nende
  järel keelati kolm kohalikku Nexti diagnostika POST-i. Legacy sihtlehe täielikku
  töökorda ega profiili Kirjuta/Jälgi/Uudised nuppe ei ole vastu võetud.
- Production'i sulgemise varasem päris kontroll seostub 14:31 build'iga:
  viis väidet, kaheksa tühja `404` / `no-store` API-vastust ja 49 kliendi JS-faili
  saladusekontroll PASS. API ja konfiguratsiooni allikad on 14:41 versioonis samad;
  neid päringuid ega JS-kontrolli hilisema build'i vastu ei korratud.
- Varasema teostuspaketi 42-etapiline Linuxi tervikjooks, 20 brauseriväidet ja
  sõltumatu protsessijärgne lõppkontroll olid PASS. Need pole täisrepo uus tervikjooks.

Täpsed tõendid on uue üleandmise `evidence/full-repository/` all:
`build-20261017T144110Z.json`, `current-source-binding.json` ning
`native-surfaces/current-build-verdict.json`; koond säilitab algsete raportite
versioonid ja vead. Kavandatud pakett on
`selqiro-v2-fullrepo-integratsioon-e95fa9c-20261017.zip`; valmimist ega tulevast SHA-d
see kirje ei ennusta.

**Järgmine töö:** sama integreeritud muudatuse ülevaatus ja kontrollitud lähteülekanne.
Enne Macis kirjutamist tuleb mõõta tegelik HEAD, haru, index, tööpuu, lähtefailid,
23 migratsiooni ja lubatud remote. Olemasolevad kontod, kuulutused, pildid ja päevikud
säilivad. Production'i avamine vajab eraldi kontrollitud integratsiooniotsust.
Praegune tõde on `docs/continuity/CURRENT_STATE.json`; allolev ajalugu säilib muutmata.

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
## 13.10.2026 — lähtepaigaldus üle vaadatud; sama 28-rajalise etapi lõpetamine

Lähtepaigaldaja ON käivitatud ja üle vaadatud. Tõend:
`publication-attempt-source-install-20261013-100540-z_s6nsyk.zip`, SHA-256
`6cdb59d5531992ad92e33d530183c6d16fb40ddce2d457e12c945019caf38b0e`.
Kõik 502 allikat ja 28-rajaline muudatus vastavad; 18 testitud faili on projektis ja staging’us.
23 migratsiooni, olemasolevad rakendusmoodulid, sõltuvused ja pildikontroll säilivad.
Uus päris Maci build lõpetas 13.10 kell 10:05:56 koodiga 0; privaatset väljundit siin ei loetud.
Runtime oli Node24.16.0/npm11.13.0/Next16.2.1/TypeScript5.9.3. SQL195/Node109/native119 ei kordunud.
Viimane täielik kohalik vaatlus 10:05:59.825383 Tallinn: main/cb6b68b, 28 staged rada,
staging’uväliseid muudatusi pole, tööpuu EI OLE puhas. Kaugseis kattus 10:05:58.644430.
Need on selle käigu salvestatud vaatlused, mitte uus praegune vaatlus või uus commit.

Sama lähteetapi eraldi lõpetaja säilitab kõik 18 testitud faili ja commit’i 28-rajalise ulatuse.
Täpsustuvad ainult kaheksa dokumenti; kinnitatud nõuded ja testiinventuur jäävad muutmata.
Enne kirjutusi nõutakse tegelikke Git/index/tööpuu/allika/migratsiooni/kaugsihtmärgi kontrolle.
Uus commit/push/puhas-seis selgub lõpetaja result.json-ist ja commit/remote-tõenditest;
ettekirjutatud dokument ei tõenda õnnestumist. Loe tulemus üks kord üle. STOP-il säilita
osaline seis ja päevik; kordus/reset/restore puudub. Pärast edukat ülevaatust jätka otse
SAMA V2 privaatse Storage’i, muutmatu pildi, lõppavaldamise, püsiva koristuse, lõppkustutuse
ja müüja/ostja/anonüümse kasutajatee ühendusega, mitte uue dokumendilõpetamise ringiga.
SQL jääb labs-kausta ja upload/avaldamine suletuks. Push võib käivitada Verceli automaatika,
kuid ei kinnita uut Ready/Production-seisu, native-käitust ega Storage HTTP lepingut.
Kontode, olemasolevate kuulutuste, piltide või päevikute kustutamiseks luba puudub.
Allpool säiliv ajalooline paigaldus-/testi-/järgmise töö sõnastus pole korduskäsk.

---
<!-- SELQIRO_PRIVATE_ATTEMPT_RETAINED_SOURCE_20261013 -->
## 13.10.2026 — testitud privaatse avaldamiskatse lähtepakett

Praegune baas on cb6b68bf2afedd138f18d0f1eccb0562d05e36cb. Pildikontrolli lõpetaja
commit/push/puhas-seis ja sama commit'i Ready/Production ekraanitõend on üle vaadatud.
12.10 kell 23:38 läbis v3 ajutises PostgreSQL 17.6 abis 195 SQL-kontrolli (157+36+2);
109 Node'i testi ja TypeScripti PASS on v2 tõendi taaskasutus. Oma abikonteiner eemaldati.
Viimane täielik kohalik vaatlus 12.10 kell 23:38:26.647430 Tallinn: puhas main/cb6b68b,
481 valitud allikat ja 23 migratsiooni. See pole uus tänane Maci/GitHubi vaatlus.

Uus lähtepakett säilitab 18 testitud kandidaati täpselt, lisab lepingu, tõendiinventuuri
ja muutmata kinnitatud nõuded ning uuendab seitset dokumenti. Kokku 28 rada, lõplik
valitud eksport 502 faili, mitte täisrepo. Paigaldus/build/staging/commit ei ole selle
ettekirjutatud teksti järgi juba tehtud: loe uue lähtepaigaldaja tegelikku tulemust.
Enne kirjutusi kontrollitakse Git/index/tööpuu/allikad/kaugsiht; lisatud lähtega tehakse
uus build ja muudetud jooksva üleandmise kontroll. Vanad testid ja SQL ei kordu.

Loe `docs/architecture/v2-private-publication-attempt-v1.md` ja
`docs/verification/v2-private-attempt-tests-20261012.json`. Kandidaadi vana README on
säilinud ettevalmistusaegne tekst, mitte käsk teste uuesti teha. See ei ole migratsioon
või avatud API. Upload/avaldamine jääb suletuks. Päris privaatne Storage, muutmatu
kontrollitud pilt, lõppavaldamine, püsiv koristaja, lõppkustutus ja konto/identiteedi/
sõnumite kooskõla ning kogu eri rollidega kasutajatee on enne avamist endiselt vajalikud.
Koristusviide ei võrdu kustutatud failiga. Olemasolevaid kontosid/kuulutusi/pilte/päevikuid
ei kustutata. Energy, maksed, AI ja otsingu mugavused ootavad; üldmootorit ega V1 täiskihti
ei lisata. Ajaloolised „järgmised tööd” allpool ei ole praegused käivitamisjuhised.

---
<!-- SELQIRO_V2_IMAGE_VERIFIER_SOURCE_REVIEWED_20261012 -->
## 12.10.2026 — Maci pildikontroll läbis; lähteetapi kontrollitud lõpetamine

See kirje asendab pildikontrolli varasema „Maci käik tegemata” sõnastuse.
Baas c8da6f1d3e850ad35da9bf30ea76c8212b964696 oli juba commit'itud, push'itud,
Vercelis Ready/Production ja kasutaja vastu võetud. Storage'i lugemine on lõpetatud.
Allpool ajaloolised „järgmised tööd” ei ole praegused käivitamisjuhised.

Õige tulemus: image-verification-source-20261012-191732-ga_qx0vo.zip; SHA-256
811e98e82e2528b0a99e3da6b9f93aa9b8960ba0d3ae17a3ed0df217e17fcd18.
Kontrolliti kõiki 490 faili / 489 manifestiräsi, 481 valitud lähtefaili ja 24-rajalist
muudatust. Maci Node 24.16.0, Sharp 0.34.5, libvips 8.17.3 ja TypeScript 5.9.3:
119/119 TAP testi läbisid; null viga, vahelejätmist, tühistamist või TODO-t.
Päris native/protsessikatsed ja sünteetilised rikkekatsed on lepingus eristatud.
Päris npm run build läbis täpse käiviti eduka väljumiskoodi järgi. Privaatset toorlogi
ZIP-is pole ja selle hoiatusi eraldi ei loetud. Seda kausta ei ole vaja saata.

12.10 kell 16:17:55 UTC / 19:17:55 Europe/Tallinn oli main baasil c8da6f1;
24 rada staging'us (18 uut, kuus olemasoleva dokumendi uuendust), kõrvalmuudatusteta.
See EI olnud puhas tööpuu ega uus commit/push. Värske tegelik Git-seis kontrollitakse
uuesti enne kirjutusi. Eraldi lõpetaja täpsustab ainult seitset dokumenti ning
commit'ib ja push'ib sama 24-rajalise etapi alles COMMIT PUSH nõusoleku järel.
Tegelik uus commit, push ja puhas/kaugseis tõendatakse lõpetaja tulemusega, mitte
selle ette kirjutatud dokumendiga. Pildi-, rakendus- ja SQL-teste ega build'i ei
korrata; kontrollitakse ainult muudetud jooksva üleandmise generaatori kooskõla.

Rakendus-, testi- ja näidispildibaidid säilivad muutmata. Moodul on endiselt
ühendamata; uut uploadi, avaldamist, koristust ega kustutamist ei avata. 23 migratsiooni,
sõltuvused ning olemasolevad hinna-, identiteedi-, reegli-, hobuse- ja omanikuvaated
säilivad. Push võib käivitada olemasoleva juurutusautomaatika; uut Ready/Production
seisu, native-pakendust ega kogu kasutajateed sellest veel ei järeldu.

Pärast puhta lähteetapi tulemuse ülevaatust jätkub SAMA V2 voo privaatse katse,
muutmatute failiviidete, kinnitatud lõppavaldamise, püsiva koristuse ja lõppkustutuse
serverileping olemasolevate hinna-, identiteedi- ja reeglimoodulite peal.
Need ning õigused, kordustaotluse turvalisus ja päris Storage HTTP/piiride kontroll
on enne avamist vältimatud, mitte hilisemad mugavused. Kogu tee lisamine → leidmine →
detail/profiil → suhtlus → haldamine → kustutamine vajab eri seansside vastuvõttu.
Paigaldajat, lugejat, vanu lõpetajaid, SQL-teste ega rakendamisi ei korrata. Kasutaja
kontode, kuulutuste, piltide ega päevikute kustutamiseks luba ei ole.
Energy, maksed, AI ja otsingu lisad ootavad; üldmootorit ega V1 täiskihti ei ehitata.

---
<!-- SELQIRO_V2_ORDINARY_FIELDS_SOURCE_ACCEPTANCE_20261011 -->
## 11.10.2026 — V2 tavakuulutuse sisestusetapp vastu võetud lõpetamiseks

21:00–21:01 sõnastusparanduses läbisid 367 Node kontrolli ja päris Maci build.
Õige tulemus on `v2-listing-create-copy-20261011-210030-5kgvwfit.zip`, SHA-256
`46129e936a1d0a5eae310ca308770638dc60aa58e5648f85f76b63daa7e9701b`.
Kontrolliti 1935 arhiivifaili, 1934 manifestiräsi ja 463 lähtefaili. 23-rajaline
staging taastus eraldatud Giti indexis ja pöördus tagasi 451-failisele baasallikale.
HEAD jäi 62afc1f juurde. 21:13 korduskatse kaitse peatas töö enne uusi kirjutusi,
teste ja build’i; selle NOT_RUN ei tühista esimest PASS-i. Vestluse failitöötluse
ajutine tõrge on ületatud, õige ZIP on üle vaadatud. Parandajat enam ei käivita.

Kasutaja algses brauseritestis vigu ei leidnud; tava/hobune/tava säilitas sisestuse.
Uued töölaud/kitsas pildid näitavad käsitsi tekstijuhist, Põhipilt-märgist ja kõiki
kaheksat eestikeelset veoautosilti. Pildijärjekorra klõpsukatset ja kategooria Cancel
tegevust ei loeta piltidest eraldi kinnitatuks. Node katsed ei ole DOM/HTTP-testid.

Lõpetaja muudab ainult seitset dokumenti ning jätab 16 rakendus-/testifaili samaks.
Pärast generaatorikontrolle ja uut build’i küsitakse COMMIT PUSH; kogu etapp on
23 rada. Tegelik uus commit, push ja puhas/sünkroonne seis selguvad lõpetaja ZIP-ist.
Valmis juhis ei tähenda juba tehtud commit’i või Verceli juurutust.

Tavakuulutuse avaldamine ja pildiüleslaadimine on veel ühendamata. 154 valuuta
register, 23 migratsiooni, hinnalaborid, hobuse haldus ja kuulutuse uuendamine
säilivad. Valuuta meeldejätmine ning hinnaotsing on ettepanekud, mitte selle etapi
funktsioonid. AI, Energy ja maksed ootavad. Testandmeid praegu ei kustutata.

Pärast lähteetapi ülevaatust kontrolli sama juurutust ja tee ainult lugemise
/v2/sell kontroll. Seejärel ühenda sama V2 piltide/avaldamise voog, mitte V1
täisühilduvus: pilte ei tehta enneaegselt avalikuks ja ebaselge vastus ei loo
uut topeltkuulutust ega käivita ennetavat pildikoristust. Olemasolev creator loob
aktiivse rea enne pilte; seda ei ühendata pimesi. Õigused, reeglite nõustumine ja
vana ohtliku kirjutustee sulgemine vajavad kitsast serverikontrolli.

---
<!-- SELQIRO_V2_ORDINARY_COPY_CORRECTION_20261011 -->
## 11.10.2026 — V2 sisestusvormi sõnastuse piiratud parandus

Kasutaja 14:19–14:20 paigaldus läbis 332 testi ja päris build'i. Kontrollitud
ZIP on `v2-ordinary-listing-fields-20261011-141958-k5rlnhdj.zip`, SHA-256
`3159faa42f547f6d32231e786559a79f5cf71f4408ea66c0cb941c8a77a34198`.
Lõppseis: `62afc1f`, 20 stage'itud rada, kõrvalmuudatusi ei leitud; commit/push
tegemata. Kasutaja ei leidnud brauseris vigu ja kinnitas tavaharust hobuseharusse
ning tagasi tulles sisestuse säilimise. Pildid näitavad töölauda ja kitsast vaadet,
EUR/HUF eelvaadet, JPY komakohaviga, kohalikke pilte ning suletud avaldamisnuppu.
Kategooriavahetuse OK tühjendab detailid; Cancel-tulemust ei kinnitatud eraldi.

Sama etapi järelparandus eemaldab tavakuulutuse tekstijuhisest ja ühise pildiploki
kolmest tekstikohast ühendamata AI lubadused. Põhipildi märk on „Põhipilt”.
Kaheksa veoauto lisavälja saavad eestikeelsed nimetused olemasolevas sõnastikus:
Telgede konfiguratsioon, Täismass, Tühimass, Kandevõime, Koormaruumi pikkus,
Koormaruumi laius, Koormaruumi kõrgus ja Sõidumeerik. Võtmeid, järjekorda,
kasutaja sisestatud teksti ega ühikuid ei muudeta. Ühine sõnastik aitab ka teisi
sama tõlkefunktsiooni kasutavaid vaateid; kogu portaali tõlkeid ei muudeta.
Hobuse erijuhised ja senine AI näidiskaart jäävad selle kitsa paranduse piirist välja.

Parandaja kirjutab 11 faili: kolm kuvamisfaili, ühe regressioonitesti ning seitse
dokumenti. Koos eelmise kandidaadiga on lõpus 23 stage'itud rada ja 463 valitud
lähtefaili, mitte endiselt 20 rada. Uus test kasutab tegelikke shared komponente;
Reacti olek/JSX on sünteetiline, mitte uus päris brauserikatse. Kõik varasemad
332 testi säilivad. Kolm generaatorikontrolli ja värske build peavad läbima.
Tegelik käivituse tulemus loe uuest ZIP-ist; see ettevalmistatud kirje ei tõenda PASS-i.

Avaldamine ja üleslaadimine jäävad ühendamata, hinna/kategooria/valideerimise ning
pildieelvaate loogikat ei muudeta. SQL-i, paigaldusi, commit/push-i, Energyt ega
operatsioonipäevikute muutmist ei tehta. Sisestus kaob endiselt värskendamisel.
Valuuta meeldejätmine ja kohaliku hinnaotsingu ettepanekud on veel rakendamata.

Järgmine: paranduse ZIP ja lühike töölaud/kitsas sõnastuskontroll, seejärel selle
sama 23-failise etapi eraldi kinnitatud lõpetamine. Edasi V2 pildilaadimine ja
kinnitatud avaldamine, mitte V1 ümberarendus. Peatumisel säilita staging ja failid;
algset paigaldajat ega varasemaid lõpetatud käiviteid ei korrata.

---

<!-- SELQIRO_V2_ORDINARY_FIELDS_20261011 -->
## 11.10.2026 — V2 tavakuulutuse väljad; avaldamine veel ühendamata

Kasutaja kinnitas, et kolm praegust kontot on tema loodud ja kuulutused on testimiseks.
V2 lisamine on esikohal; V1 täisühilduvust ei ehita. See pole andmete kustutamise luba.
Uus kohalik pakett ühendab /v2/sell tavaharusse kategooria, seisukorra, hinna ja
valuuta, riigi/piirkonna ning kategooriale vastavad vabateksti detailid. Summa jääb
tekstiks; 154 valuuta olemasolev register ja komakohtade reeglid on muutmata.
Kategooria vahetamisel küsitakse täidetud detailide tühjendamiseks kinnitust.
Pealkirja, kirjelduse ega detailide mõõtühikuid ei teisendata; AI/FX/Energy kõnesid pole.
Tavaharust eemaldatakse vana /sell CTA ja tasulise kategooriaabi placeholder.

Avalda kuulutus on teadlikult suletud ka korrektse vormingu puhul. Sisestus ja
pildieelvaade on lokaalsed, lehe värskendamisel kaovad; serveri salvestust pole.
Mobiili Lisa senine siht ei muutu veel; testi avades otse /v2/sell. Hobuse mustandi
salvestus ja nõustumised säilivad, neid selle lugemiskatsega ei vajutata.

Paigaldaja peab läbima 332 testi, generaatorite kontrollid ja päris build'i ning
stage'ima ainult selle paketi. Tegelikku läbimist loe uuest tulemus-ZIP-ist.
Järgmine tegevus: lokaalne desktop/kitsas sisestuse brauserikontroll, seejärel sama
lähteetapi lõpetamine. Siis ühendame sama V2 voo pildid ja serveri kinnitatud avaldamise.
Hinna serverikoostis on 62afc1f lähtekoodis, mitte productionis aktiveeritud.
Salvestatud eelkontrolli ajatempliparandus läbis; vanu päringuid ja käiviteid ei korrata.
Leping: docs/architecture/v2-ordinary-listing-create-v1.md. Energy ja maksed ootavad.

---
<!-- SELQIRO_LISTING_PRICE_SERVER_ACCEPTED_SOURCE_FINISH_20261010 -->
## 10.10.2026 — Hinna serverikoostise kohalik katse läbis; lähteetapi lõpetamine

Kasutaja 20:00–20:01 V2 käigus läbisid 77 SQL-kontrolli ja kuus sõltuvusregressiooni,
17 tegeliku serverivastuse kontroll, viis kattuvat kahe ühenduse katset, 26 parseritesti
ning päris Selqiro build. Tõend `listing-price-server-local-v2-20261010-200029-4elsr7uo.zip`,
SHA-256 `52a0a35fd10932314abfa917d98bb8f0eb4b5fe733b762fdd8d886be724b50e5`. Kontrolliti
949 arhiivifaili, 442 valitud lähtefaili ja täpset 22-rajalist staging'ut. See pole kogu repo.

HEAD jäi baasile `835a9bbee989b0a53b698445c33a36ac917c8563`; 22 faili olid staging'us,
commit/push veel tegemata. Lõpu lähte- ja kaugkontroll pärinevad sellest kasutajakäigust.
Abikonteiner eemaldati enne failikirjutusi. Algset rakendusbaasi ega productionit ei ühendatud.
Varasem puudunud wanted-abifunktsioon oli testialuse viga, nüüd kuue regressiooniga kontrollitud;
hinnakirjutaja õigusi ega V1 serverikoostise SQL-i selle paranduse jaoks ei muudetud.

Lõpetaja muudab ainult seitset sama paketi dokumenti. Kõik 15 uut faili säilivad,
ka uus arhitektuurileping. Kolm generaatori --check ja uus build, siis eraldi COMMIT PUSH.
Uus commit ja tegelik push/puhas lõppseis tuleb lugeda lõpetaja tulemusest; neid ei
järeldata sellest dokumendist. SQL-i, 26 parseritesti ja paralleelkatseid ei korrata.

Uus hinnavorm ei ole veel ekraanile ühendatud ja hinnaskeemi pole productionis rakendatud.
Struktureeritud hinnaga rea otsene kustutamine ja tabeli tühjendamine on kandidaadis keelatud.
Enne võimalikku rakendamist tuleb kontrollida konto kustutamise kaskaade, admini/hoolduse vooge,
tegelikke rolle ja õigusi. See läbimine ei ole productioni rakendamisluba ega kogu portaali test.
Pärast kontrollitud lähteetappi tuleb sama väljalaske ainult lugemise eelkontroll, mitte uus
hinnamootor. Seejärel eraldi rollout-nõusolek ja päris vormi/neli hinnavaadet ühendav töö,
sealhulgas salvestamata teksti ning pildijärgse laadimise kaitse ja selge tagasitee.

Kõik 23 migratsiooni, valuutaregister, senised laborid, pildid, hobusemuutmine, rubriigid,
asukoht, staatus ja tasuta uuendamine säilivad. Energy ja maksed ootavad põhivoogude ning
nähtavate linkide/tegevuste töökorda saamist. V1/V2 paigaldajaid enam ei korda; peatumisel
säilita failid, staging ja võimalik commit. Vanad päevikud ja tulemused jäta alles.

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
## 10.10.2026 — Hinnamuutmise kliendiühendus läbis; lõpetatakse sama lähteetapp

Kasutaja 12:36–12:37 käigus läbisid uues võrguta PostgreSQL 17.6 abibaasis kõik 28 SQL-kontrolli,
kümme salvestatud JSON-vastust, 108 Node’i testi ning päris Selqiro build. Viimane Node’i test
võrdles kõiki kümmet selle sama SQL-käigu vastust. Suur täpne summa säilis tekstina, muutmata
hind ei kirjutatud üle ning hinnakonflikti korral säilisid nii põhiväljad kui ka hind.

Tõend: `listing-edit-client-local-20261010-123648-1beym8qt.zip`, SHA-256
`13630d4a319818b613dc459fc41378b6dfe25a4dceb46f8f5374b688f7145a6c`.
748 faili / 747 manifestiräsi ja 427 valitud lähtefaili kontrolliti. Käigu lõpus oli HEAD
`7f2db6bc11ad0384ae1cf077c896f2ee77d9ea24`, täpselt 16 faili staging’us ning GitHub vastas
baascommit’ile. CLEAN=False tähendas seda staging’ut, mitte riket. See pole värske kaugpäring.

Testibaasi valitud skeem ja õigused taastusid, seitse testtabelit jäid tühjaks ning oma
abikonteiner eemaldati enne lähtekoodi kirjutamist. Algset kohalikku baasi ega productionit
ei ühendatud. Kontod/andmed ja Node’i transport/taimerid olid sünteetilised; see ei asenda
päris HTTP/JWT, Reacti, brauseri või koormuse kontrolli ega uut kahe ühenduse võistlustesti.

Lõpetaja muudab ainult seitset olemasolevat dokumenti. Üheksa uut faili — viis kliendimoodulit,
kaks SQL-faili, Node-test ja arhitektuurileping — säilivad bait-baidilt. Sama 16-failine commit
vajab uut build’i ja eraldi COMMIT PUSH kinnitust. Tegelik uus räsi, puhas main ja GitHubi
võrdsus selguvad ainult lõpetaja tulemusest; neid ei eeldata selle dokumendi olemasolust.
SQL-i ega 108 Node’i testi ei korrata. Dockerit, Supabase CLI-d, pakettide paigaldust või
vanu operatsioonipäevikuid ei kasutata. Peatumisel säilita failid/index/commit ja saada ZIP.

Töötav muutmisvorm uut klienti veel ei kasuta. Valuutavalikut ega uusi tagasilinke pole
avatud, pilditoimingute salvestamata teksti kaitse pole veel ühendatud. Kõik 23 migratsiooni,
154 valuuta register, laborid, hobusemuutmine ja uuendamine säilivad. Andmebaasi hinnaskeemi
selles lähteetapis ei rakendata. Push ei kinnita iseenesest Verceli juurutust.

Pärast lähteetapi ülevaatust viime sama hinnamuutmise töö lõpuni: kontrollitud serveriõigused
ja vanade kirjutusteede üleminek, eraldi productioni eelkontroll/rakendamisnõusolek, siis
päris vorm ja konto-/identiteedisündmused. Üks Salvesta kinnitab põhiväljad ja teadlikult
muudetud hinna; sama hind peab jõudma detaili, otsingusse, profiili ja Minu alasse. Kadunud
vastus ei käivita uut salvestust ega seo uut revisjoni vaikides vana sisestusega.

Energy ja maksed ootavad, kuni lisamine, muutmine, leidmine, ühenduse võtmine ning nähtavad
lingid/toimingud töötavad. AI, kursid, krüpto, ühikud ja testkuulutuste kustutamine jäävad välja.
Uue olulise üleandmise juures tuleta kasutajale meelde: Laadi see üleandmispakett nüüd alla.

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
## 09.10.2026 — Muutmislehe eraldamine läbis; kasutaja vaatamiskontroll vastu võetud

Kasutaja 21:33:30–21:33:56 (+03) käigus läbisid kõik 198 moodulitesti ja päris build.
Tulemus: `listing-edit-composition-20261009-213330-i2cqjhzn.zip`, SHA-256
`b451ca55c86b1f241244580394d9aa2dc97294675dad3ebdb57e937533a9c768`.
622 faili /621 manifestiräsi /418 valitud lähtefaili kontrollitud. Lõpus oli HEAD
f8a624140b206611162dbd3f74ce33278bfab813, 17 faili staging'us (9 uut, 8 muudetud),
kõrvalmuudatusi polnud ja GitHub vastas baasile. See polnud veel uus commit ega juurutus.

Kasutaja kinnitas „kõik tundub olevat korras”. Viis arvutivaate ja üks kitsa vaate
pilt (nimedes 21:39:55–21:41:06) toetavad tellitud vaatamiskontrolli vastuvõtmist.
Piltidel on päis/identiteet, galerii, põhiväljad, senine hinnatekst, kategooria/asukoht,
poe-rubriigid, kirjeldus ning Detailide eelvaade. Kitsa kategooriakaardi paigutus säilib.
See ei tõenda eraldi iga lingi klõpsu, kogu mobiilivoogu, uusi salvestusi/pildikirjutusi,
identiteedivahetust või HTTP-rasse. Vastu võetud vaatamiskontrolli ei pea kordama.

Muutmisleht on nüüd 704 rea asemel 140 rida; kaheksa eraldatud moodulit on väikesed.
Piltide kolm toimingut ja kümme abifunktsiooni säilisid. 48 uut testi +150 senist
hinnaregressiooni kasutavad päris mooduleid, aga asendatud hook'e/JSX-i/API-sid.
Uut valuutavalikut ega atomaarset hinnasalvestust veel ei avata. Detailid jäävad
ainult eelvaateks; pilditoimingu järgse reload'i ja salvestamata teksti risk pole parandatud.

Lõpetaja muudab ainult seitset dokumenti sama 17-failise paketi sees, säilitab kümme
testitud koodi-/testifaili, teeb värske lähte/indexi/kaugseisu kontrolli ja build'i.
Commit `Refactor listing edit page into focused modules` vajab eraldi COMMIT PUSH
kinnitust. Tegelik uus räsi, push ja puhas seis selguvad lõpetaja tulemusest.
SQL-i, 198 testi ja brauserit ei korrata. 23 migratsiooni, register ja laborid säilivad.

Pärast kinnitatud lõpetamist järgneb sama kuulutuse hinna ja valuuta tervikühendus:
täielik omaniku algseis, neli hinnaliiki, täpne summa, üks atomaarne salvestus ja
sama hind kõigis vaadetes. Õigused, vanad kirjutajad ja aegunud vastused kuuluvad
kontrolli enne avamist. Energy/maksed alles pärast põhivooge ja nähtavaid linke.
AI, kursiteisendused, krüpto, ühikud ja muud kõrvalfunktsioonid jäävad ootele.
Ära korda paigaldajat ega tee käsitsi taastamist; vea korral säilita failid ja raport.

---

<!-- SELQIRO_LISTING_EDIT_COMPOSITION_20261009 -->
## 09.10.2026 — Muutmisleht väikesteks mooduliteks enne hinnaliidestust

Alus on kontrollitud ja push'itud `f8a6241`; viimane päris Maci build ja puhas Git
on 09.10 kell 20:21 käigust. Käesolev kirje ei kinnita uut paigaldust ega uut commit'i.

704-realine ListingEditPage muutub 140-realiseks koosteleheks. Pilditegevused liiguvad
väiksesse hook'i, mida kutsutakse samas lehe elutsüklis; väljad, pildid, kirjeldus,
detailid, veateated ja tegevused eralduvad väikestesse komponentidesse. Olemasolevad
funktsioonikehad, sõnastused, klassid, väljaväärtused ja API-kutsed jäävad samaks.
Uut hinnavalikut, salvestust, õigust ega uut kohustuslikku mustandit ei avata.

Pakett on täpselt 17 faili: kaheksa uut moodulit, uus test, senine leht ja seitse
dokumenti. 48 uut kontrolli võrdlevad 15 vana JSX-kuju, 13 täpset funktsioonikeha ning
pildi- ja väljasündmusi. Koos kahe senise hinnaregressioonisviidiga 198 Node-testi.
Need kasutavad asendatud hook'e/API-sid, mitte päris brauserit ega andmebaasi.
Päris paigaldus/testid/build/staging selguvad uuest tulemus-ZIP-ist, mitte sellest tekstist.

Pärast PASS-i piisab lugemise brauserikontrollist: olemasoleva kuulutuse muutmisleht,
põhiandmed, galerii juhtelemendid, rubriigid, kirjeldus/detailid, tagasilingid ja kitsas
vaade. Ära korda selleks salvestamist, pildikustutust või kuulutuse uuendamist.
Commit/push tuleb eraldi pärast ülevaatust. STOP-i korral säilita failid ja staging.

Seejärel jätkame sama hinnatööga: täielik omaniku algseis, neli hinnaliiki, täpne summa
ja kasutaja valitud valuuta, üks atomaarne salvestus ning sama hind kõigis vaadetes.
Vanade kirjutusteede/õiguste üleminek jääb vajalikuks. Selle refaktoriga ei väideta
parandatuks seniseid võistlustingimusi ega pilditoimingute järel lehe uuestilaadimise riske.
Hobusemuutmine, uuendamine, 23 migratsiooni, varasemad laborid ning registrifailid säilivad.
Energy/maksed alles pärast põhivooge ja nähtavaid toiminguid; AI/FX/krüpto/ühikud ootavad.

---

<!-- SELQIRO_PRICE_INPUT_LOCAL_ACCEPTED_SOURCE_FINISH_20261009 -->
## 09.10.2026 — Valuutaregister ja täpne hinnasisend läbisid kohaliku katse

Kasutaja V2 käik kell 19:00 läbis päris PostgreSQLi ja Selqiro build'i.
Kontrollitud on 845 sisendit (844 hinnavalideerimist ja üks õige JSON-keeldumine),
178 valuutakoodi täpsuskaart, kaheksa piiriregressiooni ning 1058 Node'i kontrolli
sama käigu andmebaasiväljundiga. Kolme uue mooduli TypeScript samuti läbis.
V1 nullmärgiga testisisend jääb alles: viga parandati testilaadimises, mitte testi eemaldades.

Tulemus: `listing-price-input-local-v2-20261009-190007-eepibvc8.zip`, SHA-256
`a01ba609a1d7118cf5fce3ceb17100d3ef77b2d3b70bed503e500f3c9ad2a31c`.
Üle vaadatud 1014 faili, 1013 manifestiräsi ja 409 lähtefaili. Lõpus oli sama
fb5be30 baas ja GitHubi võrdsus, kuid 18 faili staging'us — uut commit'i polnud.

Nüüd lõpetame sama lähteetapi. Lõpetaja muudab ainult seitset seotud dokumenti,
säilitab 11 testitud faili, kontrollib build'i ja küsib COMMIT PUSH kinnitust.
Tegelik uus commit, push ja puhas lõppseis tuleb lugeda uuest tulemuse ZIP-ist.
Varem läbitud SQL-i, Node'i teste ega paigaldajat selleks ei korrata.

Valuutavalikut pole veel ekraanile ühendatud. Järgnev nähtav tervik on kuulutuse
hinna muutmine: kindel/tasuta/kokkuleppel/lisamata, täpne summa ja valuuta, üks
põhiväljadega ühine salvestus ning sama hind detailis, otsingus, profiilis ja Minu alas.
Koma või punkt tähendab kümnendkohta, mitte tuhandete eraldajat. Valuutavahetus ei
teisenda summat. Muutmata vana hinna jätame kirjutusest välja. Üleliigseid komakohti
ei ümardata vaikimisi ning nullsumma ei muutu tasuta pakkumiseks.

Algset kohalikku andmebaasi ega productionit ei muudeta; abikonteiner on eemaldatud.
Kuulutused, pildid, tähtajad, senine hobusemuutmisvorm ja 23 migratsiooni säilivad.
Energy ja maksed võtame ette alles pärast lisamise, muutmise, leidmise, kontakti
ning nähtavate linkide ja tegevuste valmimist. Tasuta piiratud kategooriaabi on hilisem töö.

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
## 09.10.2026 — testitud omaniku hinnalugeja talletamise lähteetapp

Omaniku katse 09.10 kell 09:46 läbis päris PostgreSQLis 190 kontrolli, 140 parseritesti,
tüübikontrolli, neli samaaegset lugemiskatset ning tagasipööramise ja oma abikonteineri
koristuse. Kaheksa parseritesti kasutasid sama käigu tegelikku SQL-vastust. Lähtekood
jäi puhtaks commit’il 2e5a376 ja GitHubiga võrdseks. Need on varasemad testid, mitte
selles talletuses korratavad käsud.

Uus lähtepakett talletab 15–16 omaniku SQL-lugejad, kaks algset parserit ja testiallikad
suletud laborina väljapoole migrations-kausta. Olemasolevat ühist hinnaparserit ei
kopeerita: kahe realise suunava failiga jääb üks teostus. Omaniku testi snapshot
säilib tegelikult käivitatud READ ONLY/UTC tehinguna koos päritoluga.

Tavakuulutuse hind, hobuse hind ja ostusoovi eelarve jäävad eraldi. Täpsed summad
liiguvad tekstina. Puuduvat eelarvet ei asendata hobuse hinna ega müüja asukohaga.
Lehekülg on kuni 100 rida, vaikimisi 30; esimese lehe põhjal ei väideta koguarvu.
Loendi lühendatud tekstid pole muutmisvormi algandmed. Vana töötav Minu ala ja
hobusemustandi muutmine jäävad samaks.

Paigaldaja kontrollib failide täpsust, dokumentatsiooni ja uut build’i, siis teeb
täpselt plaanitud staging’u. Commit/push vajab eraldi kinnitust. Tegelik uus räsi ja
puhas/sünkroonne seis tulevad listing-owner-read-source raportist. Andmebaasi,
kuulutusi, pilte ja rakendatud migratsioone ei muudeta ega vanu teste korrata.

Pärast tulemuse ülevaatust seome hinnatöö ühe kasutajale nähtava terviku plaaniks:
valuutaregister, täisvormi lugemine, õige aegumisfilter, vana salvestuse/lugejate ja
õiguste üleminek. Ei lisa järjest uusi kõrvalisi vundamendietappe.

Kasutaja kinnitas hilisema tasuta lihtsa kategooriaabi koos pildi, pealkirja ja
lühikirjeldusega ning serveri kulu-/kasutuskaitsega. Käsitsi lisamine peab alati
töötama. AI arendust ega praeguse Energy hinna muutmist sellesse sammu ei lisata.
Jooksev üleandmine jääb lühikeseks; vana ajalooarhiiv säilib. Uue olulise paketi
juures tuletame eraldi meelde selle allalaadimist.

---

<!-- SELQIRO_PUBLIC_PRICE_READ_SOURCE_CHECKPOINT_20261006 -->
## 06.10.2026 — testitud avaliku hinnalugemise talletamine

Lähtealus e4b4143 oli kasutaja 22:12:30 (+03) käigu lõpus puhas ja GitHubiga võrdne.
Selle uue talletamise build, staging, commit ja push selguvad alles
listing-public-read-source-…zip tulemusest. Tulevast commit-räsi ei kirjutata ette.

Üks labor talletab 10–14 SQL-moodulid, neli parserit ning otsingu ja avaliku
detaili/profiili eraldi testiallikad. Varasemaid 01–09 mooduleid, testialust ega
valuutavalimit ei dubleerita. Failid ei kuulu migrations-kausta ja töötav UI ei
impordi uusi parsereid. 23 migratsiooni, rakenduskood ja olemasolevad testid säilivad.

Läbitud 12:09 otsingukatse: 154 SQL +156 parserit (5 päris abibaasi JSON-iga) +2
samaaegset lugemist. Läbitud 22:12 detaili/profiili katse: 320 SQL (172 registri
kontrolli nende sees) +154 parserit (7 päris JSON-iga) +2 samaaegset lugemist.
Mõlemal tüübid, valitud tagasipööramine ja ainult oma helperi eemaldamine PASS.
Neid katseid selles lähteetapis ei korrata. Kontrollitakse failide säilimist ja
olemasolevat build’i, mitte andmebaasi ega brauserit.

Täpne summatekst ja valuuta jäävad eraldi kuvavaluutast. Avalik lugeja ei väljasta
omaniku revisjoni, loomise võtit või kviitungit. Detail/otsing lubavad nulltähtaega,
profiil mitte; teksti/pildipiiride lipud peab hilisem UI ausalt arvestama. Olemasolev
lai tabelilugemine ei saanud parandatud. Valuutavalim pole lõplik register.

Järgmine töö pärast tulemuse ülevaatust on omaniku segaloend: oma tavakuulutuse
hind, hobuse müügihind ja otsija eelarve säilitavad erineva tähenduse. Uusi API-sid,
valuutateisendusi, krüptot, Energyt ega ühikuteisendust ei avata. Praegusi
testkuulutusi, pilte ja vanu päevikuid ei kustutata.

Uue olulise välise üleandmise juures tuleb öelda „Laadi see üleandmispakett nüüd
alla”; see pole automaatne Maci salvestus ega nõue kohe vestlust vahetada.

---
<!-- SELQIRO_PRICE_INTEGRATION_SOURCE_20261006 -->
## 06.10.2026 — Testitud salvestuse ja loomise labori talletamine

Selles lähtecheckpoint’is talletame 04–09 moodulid eraldi suletud integratsioonilaborisse.
01–03 hinnatuum, fixture ja seed jäävad ainult senisesse hinnalaborisse. Mõlema
integratsiooni testisviidid säilivad eraldi ja kõik testitud SQL-baidid muutmata.

05.10 läbisid 110 põhiväljade testi ja viis kattuvat seansipaari. 06.10 läbisid
170 loomistesti, viis regressiooni, kaks isolatsioonikeeldumist ning seitse kattuvat
seansipaari. Rollback ja ainult oma ajutise helperi eemaldamine läbisid. Neid teste
lähtekoodi talletamisel ei korrata. Viimane puhas/sünkroonne baas: 38d260a, 06.10 09:24 +03.

Ühe salvestuse hind ja põhiväljad õnnestuvad koos või jäävad muutmata. Puutumata
hind ei kirjuta teise seansi uut hinda üle. Loomisel saab sama võtme ja sisuga
päring tagasi sama kuulutuse, ka kadunud vastuse taastamisel; muudetud sisu annab
konflikti ning kustutatud kuulutust ei taastata salaja. See on serverilabori tõend,
mitte veel valmis brauserivoog. Pildid, AI, geokodeerimine ja poe-rubriigid on eraldi.

Tegeliku uue paigalduse, build’i, commit’i ja push’i loeme listing-price-integration-source
raportist. See tekst ei ennusta tulevast commit’i. Labor pole productionis ega
algses kohalikus andmebaasis rakendatud, uusi API-õigusi või valuutavalikut ei avata.
Säilivad 23 migratsiooni ning kogu rakenduskood; testkuulutusi ja päevikuid ei kustutata.

Järgmine töö pärast talletamise ülevaatust: täpse summateksti ja hinnaliigiga
versioonitud lugemisleping. Täielik valuutaregister, vanad kirjutajad, usaldatud rollid,
kustutus/kviitungi säilitamine ning HTTP/brauseri ühendus jäävad avamise eeltingimusteks.
16 valuutat on testivalim, mitte riikide piirang. FX/krüpto/Energy/hobuseavaldamine ja
Detailide mõõtühikud ei lisandu. Mõõtühikuid ei otsita pealkirjast ega kirjeldusest.

Jooksev üleandmine säilib lühikesena: muudetakse CURRENT_STATE ja sellest genereeritud
99-lehte koos; vana ajalooarhiiv ja renderdaja jäävad muutmata. Uue olulise välise
paketi juures ütle eraldi **Laadi see üleandmispakett nüüd alla**. See ei salvesta
faili automaatselt Maci ega nõua vestluse vahetamist.

---
<!-- SELQIRO_PRICE_CORE_LOCAL_PASS_SOURCE_20261004 -->
## 04.10.2026 — Hinnatuuma katse läbitud; labor talletatakse lähtekoodi

Kasutaja 10:34–10:35 katse läbis 154 SQL-kontrolli ning kolm päriselt kattuvate
andmebaasiühenduste katset. Kontrolliti vana revisjoni konflikti, aktiivse identiteedi
vahetust ja ettevõtte liikmelisuse muutumist mitteaktiivseks. Tagasipööramine ning
ainult selle käigu abikonteineri eemaldamine läbisid. Lõpus oli main puhas commit’il
6df0af9 ja GitHubiga võrdne. Need on varasemad katsed, mitte lähteetapis uuesti tehtud.

Testitud SQL-i, valuutavalimit ja teste hoitakse nüüd paki sihtkohana kaustas
`supabase/labs/listing-price-core-v1/`, mitte rakendatavate migratsioonide seas.
Tegelik paigaldus/build/commit/push selgub selle lähteetapi uuest tulemuse-ZIP-ist.
Töötavat portaali, andmebaasi ega 23 migratsiooni ei muudeta. Valuutavalik pole veel
kasutajale avatud. Labori 16 valuutat pole maailma või käivitamise piirang.

Vestluse vahetamiseks alusta lühikesest `docs/99_V2_HANDOFF_NEXT_CHAT.md` failist.
Selle ainus toimetatav lähtealus on `docs/continuity/CURRENT_STATE.json`; vana
5573-realise dokumendi kõik baidid jäävad eraldi docs/archive faili alles.
Lähtekoodi, kohaliku katse, päris andmebaasi ja juurutuse seisud on eraldi.
Vanad NEXT juhised ei ole tänased käivitamiskäsud. Täpne keskkond ja failikaart
on `docs/continuity/README.md` failis; vanu teste ja auditeid ei korrata.

Järgmine sisuline töö on algsumma/valuuta ning kuulutuse loomise või põhiväljade
ühe tervikliku salvestuse ühendamine koos lugejatega. Pealkirja ja hinda ei salvestata
kahe varjatud pooliku toiminguna. Praeguste testkuulutuste keerukat taastäitmist ei
tehta, kuid neid praegu ei kustutata. Kuvavaluuta, kursid ja krüpto jäävad eraldi.
Mõõtühikute teisendus tuleb ainult toetatud Detailide mõõduväljadest, mitte
pealkirjast või kirjeldusest. Detailiredaktor on samuti eraldi järgmine töö.

---

<!-- SELQIRO_PRICE_DISPLAY_ACCEPTED_TEST_LISTINGS_20261002 -->
## 02.10.2026 — Ühine hinnakuvamine läbis kasutajakatse; testkuulutuste piir

Kasutaja 14:00 käigus läbisid 633 moodulitesti ja päris Maci build. Aluseks jäi
d8090ba, 22 faili stage'itud, muid unstaged muudatusi polnud; uut commit/push'i veel ei
tehtud. Tõend: listing-price-display-20261002-140011-ft9q0e9u.zip, SHA-256
e883cebe959e72d8db36176c5679cfcc473244a3c2484b6606663063d182a05e.
354 arhiivifaili / 353 manifestiräsi, 311 lähtefaili ja täpne muudatus kontrolliti;
kõik 23 migratsiooni säilisid. See pole uus andmebaasi või Giti vaatlus.

Kasutaja kinnitus: „testides vigu ei leidnud”. Avalikus detailis, profiilil ja Minu
alas on 5578 ilma oletatud eurota ning „Valuuta täpsustamata”. Kitsas otsingukaart
näitab sama loetavalt. BMW 2345 € jääb alles, wanted-real säilib 5000-eurone eelarve
ja Rapla maakond. Muutmisvormi algtekst on 5578 ja tegevus „Muudatusi pole”.
Pildid ei tõenda eraldi kõiki filtri/tagasi-tegevusi, HTTP sisu, serveriridu,
identiteedivahetust, koormust ega selle uue koodi production-juurutust.

Oluline täpsustus: kasutaja sõnul on kõik praegu üleval olevad kuulutused ainult
testimiseks ja need kustutatakse hiljem. Me ei ehita nende pärast keerukat vana
hinna parandamist, täitmist ega pikaajalist ühilduvust. Edasine summa/valuuta
salvestusleping võib lähtuda uutest õigesti sisestatud andmetest. Õiguste kontroll,
algandmete õigsus ja turvaline salvestamine jäävad vajalikuks ka uute kuulutuste puhul.
See pole praegune kustutamiskäsk ega väide, et kontod, teenused või sõnumid oleksid
samuti kustutatavad. Hilisem koristus vajab eraldi ulatust ja kinnitust; praegu ei
kustutata kuulutusi, pilte, migratsioone, lähtekoodiajalugu ega COMPLETE päevikuid.

Lõpetame ainult selle 22-failise etapi: 17 testitud rakendus-/testifaili ei muudeta,
viide olemasolevasse dokumenti lisatakse kinnitus, tehakse uus build ning eraldi
COMMIT PUSH. Tegelik uus commit selgub lõpetaja ZIP-ist. Seejärel kontrollitakse
sama uut versiooni productionis ainult lugedes, uut salvestust või pikendamist tegemata.
Järgmine arendus on lihtne summa ja valuuta leping. Kursid ja krüpto jäävad eraldi.
Mõõtühikuid teisendame hiljem vaid toetatud Detailide mõõduväljadest, mitte pealkirjast,
kirjeldusest või suvalisest tekstist. Detailide redaktorit selles etapis ei lisata.

---

<!-- SELQIRO_HONEST_LISTING_PRICE_DISPLAY_CANDIDATE_20261002 -->
## 02.10.2026 — Tavakuulutuse ühtne hinnakuvamine, paranduspakk

Algse hinna kaitse etapp lõppes commit'iga d8090ba: uus build ja push läbisid,
12:09 lõppseis oli puhas ja GitHubiga võrdne. Kasutaja 12:32–12:35 piltidel on
õige Ready/Production versioon, päris veebiaadress, hinnaväljal 5578 ja pealkirjal
Gaz 53. See on kasutaja juurutuse/lugemiskontroll, mitte uus andmebaasirea audit.

Järgmine eraldi parandus ühtlustab ainult tavakuulutuste kuvamise otsingus,
avalikus detailis, avalikul profiilil ja Minu alas. Üks ühine hinnamudel hoiab
alles avaldaja algteksti. 5578 ei muutu oletuse põhjal 5578 euroks; arvu all on
väike märge „Valuuta täpsustamata”. 2345 €, 1000 SEK, Hind kokkuleppel, Tasuta,
hinnavahemik või tunnitasu säilivad tekstina. Kui puuduvad nii tekst kui summa,
näitame „Küsi hinda”. Null ei tähenda puuduvat hinda ega automaatselt tasuta asja.

Algset numbriteksti ei ümardata, ümber ei vormindata ega asendata vana tuletatud
summaga. Valuutat ei oletata riigi, keele või vaataja järgi. Valuutatähis vanas
tekstis ei luba veel vahetuskurssi rakendada. Detaili müüjainfo lisamine ei tohi
kirjutada otseloetud kuulutuse hinnainfot üle. Väike selgitus jääb nähtavaks ka
telefonis; hinnateksti ei peideta kolme punkti taha.

Hobuse müügihinnad ja „Otsin hobust” ostueelarve jäävad eraldi senise loogika alla.
Salvestatud hindu, muutmisvormi, staatust, kehtivusaega, pilte, rubriike, Energyt
ja otsingu järjekorda ei muudeta. Ei lisata uusi andmepäringuid, valuutavalikut,
kursse, makseid, krüptot, Detailide redaktorit ega mõõtühikute teisendust.
Mõõtühikud puudutavad hiljem ainult toetatud Detailide mõõduvälju; pealkirja ja
kirjeldust selleks ei analüüsita ega teisendata.

Paigaldaja selqiro-unify-listing-price-display.py nõuab puhast d8090ba baasi,
viimast lõpetamise ZIP-i ning kinnitust PRICE DISPLAY. Pakett on 22 faili:
kliendikood, testid ja viis olemasolevat dokumenti. Kõik 633 kontrolli ja päris
Maci build peavad läbima enne staging'ut. Commit/push'i ega SQL-i skript ei tee.
Tegelik tulemus selgub tagastatavast ZIP-ist, mitte selle ettevalmistuse tekstist.

Pärast edukat paigaldust kontrollime kohalikus brauseris ainult lugemist,
hinnasilte, olemasolevaid filtreid ja kitsast vaadet. Kuulutusi ei salvestata,
pikendata ega looda testiks juurde. Seejärel lõpetame etapi eraldi commit'iga.
Vea korral säilita failid ja saada raport; vana skripti ega migratsioone ei korda.

---

<!-- SELQIRO_ORIGINAL_PRICE_BROWSER_ACCEPTED_DETAILS_ONLY_UNITS_20261002 -->
## 02.10.2026 — Algse hinna kaitse läbis brauseritesti; mõõdud ainult Detailides

Kasutaja kinnitas: „testides on korras”. Piltidel säilib muutmisvormis algne 5578,
pealkirjale lisatud Gaz 53 salvestub ja jõuab avalikku vaatesse. Nähtav tähtaeg ei
muutu. See oli kasutaja päris salvestus brauseri seadistatud andmebaasi; lõpetaja
seda ei korda. Minu ala ja avaliku detaili vana euromärk jääb eraldi kuvamistööks.

1. oktoobri 12:01–12:02 käigus läbisid 540 moodulijuhtu ja päris build. ZIP sisaldab
340 faili, 339 manifestiräsi ja 308 lähtefaili. Lõppseis oli 204088f ning 11 faili
staging'us, mitte uus commit. Uut Giti/productioni seisu pildid ei tõenda.

Lõpetaja lisab ainult viie juba olemasoleva tööfaili dokumenditäiendused, säilitab
kuus testitud rakendus-/testifaili, käivitab build'i ja küsib COMMIT PUSH. Tegeliku
uue commit'i, push'i ja puhta lõppseisu loeme uuest tulemuse ZIP-ist. Seejärel
kontrollime just seda veebiversiooni andmeid muutmata. Hinnaparanduse paigaldajat ei
korrata; järgmine kooditöö on alles siis ühtne aus hind ja hiljem valuutaleping.

Uus kinnitatud mõõtühikureegel: teisendame ainult „Detailid” osa toetatud mõõduvälju,
kus algne arv ja ühik on üheselt teada. Pealkirjast ja kirjeldusest mõõte ei otsita,
eemaldata, teisendata ega kirjutata ümber. Tavapärane tekstimuutmine ja märksõnaotsing
säilivad. Ka suvalist Detailide vabateksti ei hakata automaatselt mõõduks oletama.
Originaal on esmane; ümardatud abiteisendus on märgistatud ning ei asenda salvestatud
väärtust. Teadmata ühik, mudelinumber ja tehniline standard jäävad muutmata.

Praegune Detailide plokk on ainult eelvaade, mitte veel redaktor. See ei kadunud
hinnaparandusega. Redaktor ja väike ühikumoodul tulevad hilisema eraldi tööna;
nähtavate kaheksa välja järgi ei tohi kogu details-objekti üle kirjutada.

Praegu ei lisata teisendusi, valuutavalikut, krüptomärgist ega maksesüsteemi. Energy
jääb krüptost eraldi. SQL-i, 23 migratsiooni, lõpetatud päevikuid, hobuse/wanted-vooge,
kuulutuse uuendamist ega pilte selles lõpetamises ei muudeta.

---

<!-- SELQIRO_LISTING_ORIGINAL_PRICE_SAFETY_20261001 -->
## 01.10.2026 — Algse hinna kaitse enne valuutade ühendamist

29. septembril lõpetati uuendamise kliendietapp commit'iga `204088f`. Kasutaja
kinnitas sama commit'i Ready/Production juurutuse ja päris veebis omaniku/otsingu
kontrolli. Neid samme ei korrata; uus ettevalmistus pole uus Giti või baasi kontroll.

Kasutajaga kinnitatud suund: müüja määrab algsumma ja valuuta, vaataja valib
kuvavaluuta. Teisendus on ligikaudne ning originaalhind jääb nähtavaks. Tavaline
hinnakuvamine ei maksa Energy't. Makse-eelistus on hinnast eraldi: hilisem valikuline
„Krüptoga tasumine kokkuleppel” ei tähenda krüptohindu ega Selqiro makseteenust.
Rahakotte, võtmeid, ülekandeid, vahetust ega Energy krüptorahaks muutmist ei arendata.

Esimene väike parandus kaitseb algandmeid. Praegune V2 muutmisvorm võttis hinnaväljale
vormindatud kuvatud hinna; pealkirja salvestamine saatis ka selle hinna baasi tagasi.
Uus kandidaat kasutab algteksti ning jätab mõlemad hinnaväljad päringust välja, kui
kasutaja hinda ei muutnud. Ainult arvulise hinnaga vana kirje säilib samuti. Hinna
teadlik muutmine kasutab selles sammus veel vana salvestusloogikat.

Kokku 11 faili, 57 uut regressioonikontrolli ja koos varasematega 540 kliendikontrolli.
Skript nõuab Maci build'i ja lisab failid staging'usse; commit/push ning andmebaasi
käsud puuduvad. Tegelik läbimine tuleb uuest ZIP-ist ja järgnevast brauserikatsest.
Testiks salvestamine muudab valitud kuulutust päriselt ka localhostist; kasuta ainult
enda olemasolevat testkuulutust. Pilte, staatust ega tähtaega selleks ei muudeta.

Ühtne hinnakuvamine, valuutavalik ja kursid tulevad järgmiste eraldi sammudena.
Tundmatut valuutat ei asendata euroga ega parandata vanu hindu hulgi. Hobuse otsija
eelarve, töötav muutmisvorm, otsing ja uuendamine säilivad. 23 rakendatud migratsiooni
ning lõpetatud operatsioonipäevikuid ei puudutata.

---

<!-- SELQIRO_OWNER_LISTING_RENEWAL_BROWSER_ACCEPTED_20260929 -->
## 29.09.2026 — Aegunud kuulutuse uuendamine läbis kasutaja brauseritesti

Kasutaja kinnitus: "testides on korras". Arvutivaate piltidel on aegunud kuulutus
õigesti tähistatud; üks valitud platvormveoki kuulutus saab uue tähtaja 28. detsembrini
ja ilmub tagasi otsingusse. Teised aegunud read jäävad aegunuks. "Otsin hobust"
eelarve 5 000 eurot ja Rapla maakond säilivad nimekirjas ning detailis.
See on kasutaja brauserikatse, mitte meie automaatne brauseri- või andmebaasitest.

Paigaldaja tegelik käik lõppes 29.09 kell 14:24: 483 kliendikontrolli ja päris build
läbisid. Tulemuse fail on owner-listing-renewal-client-20260929-142334-uk14p449.zip.
Kontrollitud on 338 arhiivifaili, 337 manifestiräsi, kõik 305 lähtefaili ja muutmata
23 migratsiooni. 19 faili on stage'itud, kuid uus commit ja push on veel tegemata;
baas on 08cdf09. Testid kasutavad osaliselt asendatud võrgu- ja kasutajaliidese keskkonda.

Nüüd lõpetame ainult selle testitud etapi. Uus lõpetaja lisab viide olemasolevasse
dokumenti kinnituse, käivitab build'i ning küsib COMMIT PUSH. Rakenduskoodi ja teste
enam ei muudeta. Tegelik uus commit ning puhas/sünkroonne lõppseis tulevad uuest ZIP-ist.
Seejärel kontrollime sama commit'i Verceli juurutust ja teeme lühikese lugemiskontrolli.
Juba uuendatud kuulutust pole vaja juurutuse kontrollimiseks uuesti pikendada.

Uuendamine on tasuta ega kasuta Energy't. See kinnitab ühe olemasoleva pakkumise
kehtivust 90 päevaks; ei loo uut kuulutust ega tõsta selle loomiskuupäeva. Staatuse
muutmine on eraldi tegevus. Ühenduse tõrke korral tuleb tegelik seis uuesti laadida,
mitte kirjutust automaatselt korrata. Brauseri kinnitus muudab päris tähtaega ka
localhostist; paigaldaja ja lõpetaja ise kuulutusi ei uuenda.

Serveri migratsioon on juba rakendatud. SQL-i, Dockerit, Supabase'i, pilte, avaldamist,
Energy't ega lõpetatud päevikuid ei puudutata. Hinna/valuuta ühtlustamine ja Minu ala
kitsa sisuveeru viimistlus jäävad eraldi tööks, mitte selle lõpetamise lisamuudatuseks.

---

<!-- SELQIRO_OWNER_LISTING_RENEWAL_CLIENT_20260929 -->
## 29.09.2026 — Dokumenteerimine lõpetatud; aegumise ja uuendamise kliendipakett

Kasutaja 12:59 käik lõppes commit'iga `08cdf0928910cb54fea616575a14ffe5e68d046b`.
Build läbis, viis dokumenti / 249 lisatud rida said commit'i ja push'i, tööpuu jäi
puhtaks ning GitHubi võrdsus kontrolliti. Ülevaatus kinnitas kõik 320 arhiivifaili,
319 manifestiräsi, 295 lähtefaili, muutmata 23 migratsiooni ja täpse viie faili patch'i.
See ei olnud uus andmebaasi- ega brauseritest. Dokumenteerijat ei korrata.

Järgmine paigaldus ühendab ühe kasutajavoo: Minu ala näitab aktiivse staatusega,
kuid lõppenud tähtajaga tavakuulutust kui „Aegunud”. „Uuenda kuulutust” avab ühe
konkreetse pakkumise kinnituse. „Kinnita ja uuenda tasuta” pikendab selle tähtaja
serveri järgi 90 päevani. Sisu, pildid, algne loomisaeg, järjestus ja Energy ei muutu.
„Tühista” ei saada kirjutust. Peatatud ja müüdud kuulutust see toiming ei aktiveeri.
Määramata või juba pikema tähtajaga kuulutust ei lühendata.

Olemasolev staatusefilter nimetatakse „Aktiivsed ja aegunud”: serveri filter hõlmab
mõlemaid. Eraldi aegunud-filtrit ei teeselda esimese 500 tulemuse kohalikul lõikamisel.
Näidatakse laaditud ridade arvu; 500 puhul teatatakse piirist. Algne tähtajatekst
säilib päringus täieliku täpsusega, mitte ümardatud JavaScripti kuupäevana.
Topeltklõps, identiteedi vahetus ja hilinenud vastus ei tohi käivitada topeltsalvestust
ega taastada vana identiteedi ridu. Ebaselge vastuse või konflikti järel tuleb
nimekiri uuesti laadida ja uus kinnitus anda; kirjutust automaatselt ei korrata.

Paigaldaja nõuab 483 kliendikontrolli ja päris Maci build'i, seejärel stage'ib
19 täpset faili. Commit/push/SQL/Docker/Supabase puuduvad. Need arvud on nõuded,
mitte väide seni käivitamata paigaldaja läbimisest. Ettevalmistuse kontrollides on
transport, hook'id ja JSX asendatud; need ei ole päris brauseri ega productioni test.

Järgmine kontroll pärast edukat paigaldust on brauseris: aegunud märgis, tühistamine,
ühe tahtlikult valitud päris kuulutuse uuendamine, värskenduse järel säilivus,
peatatud/müüdud read, filtrid, hobuse/otsingu read ja kitsas vaade. Kinnitus brauseris
muudab selle ühe kuulutuse tähtaega kasutatavas andmebaasis. Testandmeid ega
massuuendamist ei looda. Lõpuks saada paigaldaja ZIP ja brauseritulemus.

Hobuste muutmisvorm, wanted-ridade eelarve/piirkond ja avalik otsing säilivad.
Üldvaate varasemad näidisstatistikad ning vana tabelikirjutuse/avalike lugemisõiguste
ülevaatus jäävad eraldi käivitamise tööks. Juba rakendatud SQL ja COMPLETE-päevikud
jäävad puutumata; uusi tulevikumooduleid ei ehitata.

---

<!-- SELQIRO_LISTING_RENEWAL_PRODUCTION_DOCUMENTED_20260929 -->
## 29.09.2026 — Kuulutuse uuendamise serveriosa on productionis valmis

See kirje asendab varasemad juhised, mis suunasid uuendamise eelkontrolli või
rakendamist alles tegema. 28. septembri käik kell 21:14–21:16 (+03) rakendas ja
kontrollis migratsiooni `20260928160000_add_owner_listing_activity_renewal.sql`.
Kõik 23 kohalikku ja productioni versiooni olid paaris, järelkuivproovis ootel
tööd polnud ning rakendamise päevik lõppes COMPLETE-ga. Kood jäi puhtaks ja
GitHubiga võrdseks commit'il `d1f6bae`. See on tolle käigu tõend, mitte uus vaatlus.

Tõend: `listing-renewal-production-rollout-20260928-211455-2k5t_ztu.zip`.
Vestluse hilisem „Thinking failed” ei tähendanud andmebaasi rakendamise viga.
Ülevaatus kontrollis arhiivi ja selle lähtekooditõendit; vanu toiminguid ei korratud.
Täpsem leping ja kontrolli piirid on failis
`docs/architecture/owner-listing-activity-renewal-v1.md`.

Ühtegi kuulutust selle käiguga ei uuendatud. Minu ala eksitav aktiivse/aegunud
näit ja uuendamisnupu puudumine on veel parandamata. Praegune samm lisab lõppseisu
ainult viide olemasolevasse dokumenti, teeb build'i ning küsib enne commit'i ja
push'i eraldi kinnitust. Selle tegelik tulemus selgub uuest raportist.
Andmebaasi, SQL-teste, kasutajaliidest, pilte ja Energy't selles sammus ei muudeta.

Pärast dokumentatsiooni etapi kontrollimist ühendame ühe kasutajavoona Aegunud
näidu ja Uuenda kuulutust tegevuse. Omanik kinnitab, et üks pakkumine on alles;
server seab tasuta uue 90-päevase tähtaja. Kuulutuse ID, sisu, loomisaeg, pildid ja
rubriigid jäävad samaks ning seda ei tõsteta uue kuulutusena järjekorra ette.
Peatatud või müüdud kuulutust vaikimisi ei taasavaldata. Pikemat või varasemat
lõputut kehtivust ei lühendata; muutunud tähtaja korral näidatakse konflikti.
Võrgukatkestust ei tõlgendata kindla ebaõnnestumisena ega korrata uuendamist pimesi.

Töötav otsing, tavaliste kuulutuste ja hobusemustandite muutmine ning Otsin hobust
andmed säilivad. Käivitamise fookus on lisamine, leidmine, ühendus ja enda sisu
haldamine; uusi tulevikumooduleid ei lisata. Säilita varasemad ZIP-id ja päevikud.
Ära korda läbinud skripte, muuda rakendatud migratsiooni ega taasta faile vea korral
ilma uut tulemust üle vaatamata. Brauseri, päris uuendamiskutse ja juurutuse
kontrollid on eraldi; dokumentatsiooni build ei tõenda neid.

---

<!-- SELQIRO_PUBLIC_SEARCH_CLIENT_BROWSER_ACCEPTED_20260927 -->
## 27.09.2026 — Kuulutuste otsing ja filtrid läbisid kasutaja brauseritesti

Kasutaja kinnitus: „testimisel on korras, peale lehe värskendamist otsing ja filtrid
säilivad”. Piltidel leiab mitme märksõnaga õige kuulutuse, rehvide kategooria
kitsendab tulemusi, Paide/Türi asukohavalik vahetab tulemusi ja Aravete puhul
kuvatakse õige tühi tulemus. Kitsas vaates on otsing ja filtrinupp kasutatavad.
Varasem lukus sisestusväljade viga on selle kasutajakatse järgi parandatud.

Paranduse 21:09–21:10 jooksus läbisid 376 kliendikontrolli ja päris Maci build.
Tulemus `public-search-input-fix-20260927-210957-em02r8f_.zip`:
291 faili, 290 manifestiräsi ja kõik 267 lähtefaili kontrolliti üle. Seitse
parandatud faili vastavad ettevalmistatud parandusele; muud kliendifailid säilivad.
See ei olnud veel commit ega juurutus: 19 faili olid endiselt stage'itud.

Nüüd lõpetatakse ainult see testitud otsinguetapp. Lõpetaja lisab kinnituse viide
olemasolevasse dokumenti, kontrollib build'i ning küsib enne commit/push'i eraldi
kinnitust. Rakenduskoodi, teste ja 22 migratsiooni enam ei muudeta. SQL-i,
kuulutuste muutmist, pilte, avaldamist, Energyt ega live-päevikuid ei puudutata.
Tegelik uus commit ja puhas/sünkroonne lõppseis selguvad lõpetaja tulemus-ZIP-ist.

Pärast eduka tulemuse ülevaatust kontrollime sama commit'i Verceli juurutuses ning
teeme lühikese kontota otsingu ja kuulutusest tagasi tulemise kontrolli. Pildid ei
tõenda mitme lehekülje läbimist: nähtavaid tulemusi oli üks või kaks. Rohkemate
lehtede testi saab teha siis, kui sobivaid olemasolevaid kuulutusi on üle 24.

Hoiame algversiooni lihtsa: märksõnad ja üldfiltrid, lisaväljad jäävad vabatekstiks.
Asukohafilter on teksti järgi, mitte kilomeetrites; teadmiste, uudiste ja tulevaste
ärivõimaluste arendus ootab päris kasutajate tagasisidet. Hinna algteksti ei
asendata oletatud valuutaga; ühtne hinna/valuuta kuvamine on eraldi käivitamise töö.

---
<!-- SELQIRO_PUBLIC_SEARCH_INPUT_REPAIR_20260927 -->
## 2026-09-27 — Otsingu sisestusväljade parandus, brauseritest veel vajalik

Kasutaja 20:13 kliendipaigaldus läbis build'i ja 360 moodulitesti, kuid järgnev
brauseritest EI läbinud: otsingusõna ja asukoht ei jäänud väljale ning kategooria
ja seisukord ei muutnud otsingut. Seda klienti ei või veel commit'ida.

Viga oli uues kliendi otsinguolekus. Väljad sõltusid ainult aadressiparameetritest;
sisestamine muutis aadressi ja ref'i, mitte kohe Reacti olekut. Lisaks anti
Nexti sisemised ajaloomarkerid tagasi uue aadressi kirjutusse. Vana sünteetiline
test luges aadressiriba otse ega eristanud seda hilinevast ruuteri olekust.

Parandus uuendab teksti/valiku kohe Reacti olekus, kasutab aadressi muutmiseks
Nextiga kooskõlas olevat kutset ning eristab uut sisestust hilinevast aadressi
kinnitusest. Tagasi/Edasi taastab väljad; olemasolev märksõnaotsing, 300 ms
päringuviivitus, piiratud tulemuste leheküljed ja turvapiirid jäävad samaks.

Muutuvad ainult otsinguoleku fail, selle regressioonitestid ja viis olemasolevat
dokumenti. Kogu varasem 19-failine kliendipakett jääb stagingusse, commit/push
puuduvad. Andmebaasi, 22 migratsiooni, kuulutusi, omanikuvaateid, pilte, Energyt
ega operatsioonipäevikuid ei muudeta. Vana paigaldajat ei korrata.

Parandaja nõuab 376 moodulikontrolli ning värsket build'i. Testides on ruuter,
hook'ide elutsükkel ja API asendatud; need ei asenda päris brauseritesti.
Järgmine samm on uuesti proovida kirjutamist, filtreid, värskendust/tagasi ning
kitsast vaadet ja saata uus tulemus-ZIP. Alles seejärel lõpetame commit'i.

<!-- SELQIRO_PUBLIC_LISTING_SEARCH_CLIENT_20260927 -->

## 27.09.2026 — Päris kuulutuste otsingu kasutajaliidese kandidaat

Dokumenteerimise etapp lõppes kasutaja arvutis kell 19:19: commit `dda6bf2`,
build korras, push tehtud ja tööpuu puhas. Viis dokumenti ja 256 lähtefaili
kontrolliti tulemuse ZIP-ist. See ei olnud uus andmebaasi- ega brauseritest.

Järgmine pakett ühendab päris otsingu: märksõnad, Selqiro üldine kategooria,
seisukord ja kuulutusse kirjutatud linna/riigi tekst. Kuvatakse 24 tulemust lehel,
uuemad ees. Otsing ja lehekülg on aadressis; kuulutusest tagasi tulles taastame
koha. Sisestamisel ootame 300 ms ja katkestame vananenud päringu. Paneeli avamine
või sulgemine ise uut päringut ei tee; rist ja Escape jätavad valikud alles.

Telefonis ja arvutis on päise all väike kaasaliikuv otsing koos Filtrid-nupuga.
Selle lehe näidiskuulutused ja teenused eemaldatakse, mitte ei esitata päris
otsingutulemustena. Hinna-, raadiuse- ja ostu/rendi eesmärgi filtreid ei lubata:
server neid veel ei toeta. Hobusepakkumiste avalik otsing pole selles RPC-s.
Otsingu kaart ei mõtle hinnale valuutat juurde; kuvatakse algne hinnatekst.

Paigaldaja teeb ainult kliendifailid, nende testid ja viis olemasolevat dokumenti.
Päris build ja testide tulemus selgub paigaldaja raportist. Commit/push puudub.
Järgmine kontroll on brauseris. Productioni migratsioone, avaldamist, pilte,
identiteediõigusi, omaniku haldust ega Energy't selle paketiga ei muudeta.

Teadmised, uudised ja tulevased ärivõimalused ei laienda käivitamise ulatust.
Praegune fookus on lisamine, leidmine, ühenduse võtmine ja enda sisu haldamine.

---

<!-- SELQIRO_PUBLIC_SEARCH_PRODUCTION_COMPLETE_LAUNCH_FOCUS_20260927 -->
## 27.09.2026 — Otsingu serveriosa valmis; käivitamise fookus täpsustatud

Mõlemad tavakuulutuste otsingumigratsioonid on productionis rakendatud ja kinnitatud.
27. septembri 10:15–10:17 kontroll ei rakendanud midagi uuesti: kõik 22 versiooni
olid paaris, kuivproov ei leidnud ootel migratsioone, funktsioonid/õigused ja
otsinguindeks vastasid lepingule. Muus avalikus skeemis kõrvalmuutusi ei leitud.
Varasema järelkontrolli peatumise põhjus oli null-OID tekstiline esitus kontrollijas,
mitte vajadus andmebaasi parandada. Kohalik operatsioonipäevik lõpeb nüüd COMPLETE-ga.

Tõend: `public-search-verification-20260927-101559-0mtz9_56.zip`.
Lähtekood jäi puhtaks commit'il `206892e742a53500dc64b42d1baa2c3389172a02`.
Dokumenteerimise etapp muudab ainult viit olemasolevat dokumenti ja nõuab build'i
ning eraldi COMMIT PUSH kinnitust. Selle tegelikku tulemust loeme uuest ZIP-ist.
Rakendatud SQL-faile, varasemaid teste, kuulutusi ja päevikuid ei muudeta ega korrata.

Kasutajale nähtav otsing on veel ühendamata. Järgmine tulemus on toimiv
märksõnaotsing, olemasoleva kategooriatee/seisukorra/linna-riigi filtrid,
lehekülgede laadimine ja telefoni/arvuti avatav-suletav filtripaneel.
Esimene järjestus on uuemad ees; kauguse, hinnavahemiku, valuutateisenduse või
hobuste avaliku otsingu valmidust selle serverilepinguga ei lubata.
Omaniku hobusemustandi muutmine ja Otsin hobust nimekirja/detaili andmed säilivad.

Kasutajaga kinnitatud käivitamise piir: teadmised, uudised ja tulevased ärivõimalused
jäävad võimalikeks hilisemateks mooduliteks, mitte käivitamise eeltingimuseks.
Vundament tähendab selgeid moodulipiire ja võimalust hiljem lisada — mitte tühjade
moodulite või keeruka tulevikusüsteemi ette ehitamist. Nende tegeliku vajaduse
otsustame pärast portaali käivitumist ja kasutajate tagasisidet.

Praegu keskendume sellele, et inimene saaks kuulutuse või teenuse lisada, selle
leida, avaldajaga ühendust võtta ja enda sisu hallata. Tehingute vahendamist ega
keerukat broneerimist alguses ei lisa. Lihtsustamine ei tähenda juba töötava
kustutamist ega turva-, privaatsus- või Energy/maksete nõuete eiramist.

# Selqiro eestikeelne kokkuvõte

See dokument on omaniku/tootejuhi vaade Selqiro praegusele suunale.

Ingliskeelsed dokumendid on projekti tehniline ja AI mälu.
See kokkuvõte on selleks, et oleks lihtne eesti keeles üle vaadata, kuhu Selqiro liigub ja miks me selliseid otsuseid tegime.

---

# 1. Mis Selqiro tegelikult on

Selqiro ei ole ainult marketplace.

Selqiro on platvorm, mis aitab inimesel lahendada päris elu probleeme, ühendades teda õigete:

- toodetega
- teenustega
- töövõimalustega
- ettevõtetega
- teadmistega
- AI abiga

Põhimõte:

Selqiro ei küsi esmalt, millist funktsiooni inimene kasutada tahab.
Selqiro aitab inimesel leida lahenduse sellele, mida ta päriselt vajab.

Näide:

Kui Mari muruniiduk läheb katki, siis Selqiro ei mõtle ainult “otsime muruniidukit”.

Selqiro võib pakkuda:

- müügis olevaid muruniidukeid
- lähedal olevaid remonditeenuseid
- tulevikus teadmisi, kuidas hinnata, kas tasub remontida või osta uus
- AI abi, kui kasutaja seda ise soovib

Lõpptulemus:

Mari saab abi.

---

# 2. Selqiro põhivisioon

Selqiro on:

Globaalne platvorm, mis tundub igas riigis kohalik.

Põhimõte:

Me ei ehita Eesti portaali.
Me ehitame maailma portaali, mis töötab igas riigis sama loogikaga, kuid tundub kasutajale kohalik.

Näited:

- Eestis näeb kasutaja Eesti sisu ja lähedal olevaid võimalusi.
- Soomes näeb kasutaja Soome sisu ja lähedal olevaid võimalusi.
- Jaapanis näeb kasutaja Jaapani sisu ja lähedal olevaid võimalusi.
- Global sisu on olemas, aga ei tohi kohaliku kogemuse üle domineerida.

Selqiro peab olema:

- global by architecture
- local by experience

---

# 3. Launchi fookus

Launch ei pea sisaldama kõiki tuleviku ideid.

Launch peab olema lihtne, kasulik ja töötav.

V2 Launchi põhisambad:

1. Marketplace / tooted
2. Nearby Services / lähedal olevad teenused
3. Identiteedid
4. Sõnumid
5. Discovery / avastamine
6. AI portaalisisene abiline
7. Energy süsteemi vundament
8. Admin ja moderatsioon

Launchis ei pea veel valmis olema:

- professionaalsed andmebaasid
- OEM / VIN / remondijuhendid
- täielik maksesüsteem
- Merit raamatupidamise integratsioon
- täismahus e-pood
- täielik tööportaal
- täismahus Brand Space globaalsetele ettevõtetele
- advanced reputation süsteem

Põhimõte:

Kõigepealt ehitame portaali, mida inimesed tahavad kasutada.
Siis lisame järjest sügavamaid teadmisi, Energy teenuseid ja professionaalseid tööriistu.

---

# 4. Marketplace

Marketplace on Launchi üks põhisambaid.

Kasutaja peab saama:

- tooteid vaadata
- tooteid otsida
- kuulutuse detaili avada
- müüjaga ühendust võtta
- kuulutusi lisada
- kuulutusi hallata

Marketplace peab olema:

- lihtne
- kiire
- local-first
- usaldusväärne
- mitte ülekoormatud

Põhimõte:

Marketplace peab olema võimalikult avatud.
Me ei taha alguses piirata liiga tugevalt kuulutuste lisamist, sest portaali väärtus kasvab koos sisu ja kogukonnaga.

Kuulutuste limiit peaks olema seadistatav, mitte koodi sisse kivisse raiutud.

---

# 5. Nearby Services

Nearby Services on Launchi teine suur sammas.

See on koht, kus kasutaja leiab enda lähedalt teenuseid ja ettevõtteid.

Näited:

- muruniiduki remont
- autoremont
- ehitusteenus
- transport
- puhastusteenus
- juuksur
- reisiteenus
- meelelahutus

Põhimõte:

Nearby Services peab alguses olema ettevõtetele tasuta liitumiseks.

Miks?

Sest teenuste osa töötab ainult siis, kui seal on palju ettevõtteid.
Kogukonna ja võrgustiku kasv on alguses olulisem kui varajane piiramine.

Tulu tuleb hiljem:

- nähtavusest
- Today's Story võimalustest
- Energy tööriistadest
- automatsioonist
- analüütikast
- ettevõtte lisavõimekusest

---

# 6. Identiteedid

Selqiro üks eripära on identiteedisüsteem.

Üks konto võib omada mitut identiteeti.

Näiteks:

Konto:
taivo17@example.com

Identiteedid:

- Taivo
- Milline Vedu
- Taivo Garaaž

Konto on privaatne.
Identiteet on avalik.

Kasutaja peab alati nägema, kelle nimel ta tegutseb.

Näide:

Tegutsed kui: Milline Vedu

E-mail ei pea olema kogu aeg nähtav.
Aktiivne identiteet peab olema nähtav.

Sõnumid, kuulutused, teenused ja Brand Space peavad kõik olema identiteedipõhised.

---

# 7. Brand Space

Brand Space on ettevõtte või brändi avalik kodu Selqiros.

See ei ole ainult pood.

Brand Space peab sobima:

- väikesele kohalikule ettevõttele
- teenusepakkujale
- professionaalsele müüjale
- suurele globaalsele brändile
- tulevikus tootjale või teadmistepartnerile

Väike ettevõte võib kasutada ainult:

- logo
- kirjeldus
- teenused
- asukoht
- kontakt

Suur globaalne ettevõte võib tulevikus kasutada:

- tooted
- teenused
- uudised
- tööpakkumised
- dokumendid
- juhendid
- videod
- support
- Brand Story
- Today's Story

Põhimõte:

Brand Space peab olema commerce-ready, aga mitte webshop-first.

See tähendab:

- Launchis ei ehita täismahus e-poodi.
- Tulevikus võib Brand Space kasvada e-poeks.
- Arhitektuur ei tohi seda takistada.

---

# 8. Commerce / e-pood

Selqiro ei alusta e-poena.

Launchis ei tule:

- ostukorvi
- checkouti
- laoseisu
- tarnehaldust
- tagastusi
- tellimuste haldust

Aga arhitektuur peab olema valmis, et tulevikus saab lisada:

- e-poe mooduli
- tellimused
- laoseisu
- tarne
- arved
- B2B tellimused
- väliste e-poodide ühendused

Põhimõte:

Commerce-ready, not webshop-first.

Kõigepealt vaatame, milliseks Selqiro päriselt kujuneb.
Kui ettevõtted ja kasutajad seda vajavad, lisame e-poe hiljem.

---

# 9. Discovery

Discovery tähendab avastamist.

See ei ole klassikaline reklaam.

Selqiro ei taha näidata kasutajale häirivaid bännereid.

Selqiro tahab tekitada tunnet:

“Huvitav, mis täna siin on?”

Discovery osad:

- Today's Story
- Today's Discoveries
- esiletõstetud tooted
- esiletõstetud teenused
- tulevikus Daily Discovery
- tulevikus isikupärased avastused

Põhimõte:

Discovery peab tekitama uudishimu, mitte katkestama kasutajat.

---

# 10. Today's Story

Today's Story on Selqiro üks kõige väärtuslikumaid nähtavuse kohti.

See on rahulik, kitsas ja elegantne ala portaali ülaosas.

Seal võib olla:

- ettevõte
- toode
- teenus
- töökoht
- reis
- kontsert
- sündmus
- hooajakampaania
- uue toote tutvustus
- muu Selqiro sisuga sobiv võimalus

Põhimõte:

Today's Story ei ole lihtsalt reklaam.
See on päeva lugu.

Kui kasutaja klikib, avaneb suurem vaade rohkema infoga.

Today's Story võib vahelduda:

- riigi Today's Story
- worldwide Today's Story

Esialgne idee:

- 60% kasutaja riigi lugu
- 40% worldwide lugu

Üks koht on väärtuslikum kui mitu konkureerivat kohta.

---

# 11. Today's Story reeglid

Today's Story ei tohi muutuda poliitiliseks või häirivaks reklaamipinnaks.

Ei sobi:

- poliitilised kampaaniad
- valimisreklaamid
- protestikampaaniad
- ideoloogiline sisu
- vägivaldne sisu
- täiskasvanute sisu
- hasartmängulaadne sisu
- eksitavad väited
- ühiskonda lõhestav sisu
- Selqiro sisuga mitteseotud üldreklaam

Sobib:

- toode
- teenus
- töökoht
- reis
- sündmus
- meelelahutus
- ettevõtte avamine
- uus toode
- innovatsioon
- kasulik kohalik või globaalne võimalus

Põhimõte:

Selqiro peab jääma rahulikuks, kasulikuks ja neutraalseks.

---

# 12. Today's Story hind ja broneerimine

Today's Story ei peaks töötama keerulise oksjonina.

Parem mudel:

- süsteem näitab Energy nõuet
- ettevõte otsustab, kas sobib
- kui sobib, broneerib

Hind sõltub nõudlusest.

Kui järjest palju päevi on broneeritud, tõuseb Energy nõue.

Kui nõudlust ei ole, püsib madalam.

Me ei tee odavamaks lihtsalt sellepärast, et keegi broneerib kaugele tulevikku.
See tekitaks augu, kus ettevõte saaks odavalt terve kuu ette ära võtta.

Broneering on tõsine ettevõtte otsus.

Tühistamine võiks olla võimalik ainult lühikese eksimuse akna jooksul või väga piiratud tingimustel.

---

# 13. Featured kuulutused ja teenused

Esiletõstetud kuulutused ja teenused võivad olla nähtavad kahes kohas:

1. oma tavapärases orgaanilises positsioonis
2. eraldi Discovery alas

Orgaaniline otsing ei tohi muutuda peidetud reklaamijärjestuseks.

Kui kuulutus on featured, võib kaart visuaalselt erineda, kuid otsingu usaldus peab jääma alles.

Põhimõte:

Raha võib suurendada avastatavust, aga ei tohi salaja rikkuda orgaanilist järjestust.

---

# 14. Energy

Energy on Selqiro sisemine majandus.

Kasutajale võib esialgu nimetada seda:

Energy Credits

Arhitektuuris on mõiste:

Energy

Põhimõte:

Energy ei ole vajalik tavaliseks osalemiseks.
Energy annab lisavõimekust.

Energy võib kuluda:

- AI abile
- pildi analüüsile
- tõlkele
- kategooria soovitusele
- Discovery nähtavusele
- Today's Story broneeringule
- tulevikus VIN/OEM/Knowledge päringutele
- automatsioonile

Tavaline kasutamine peab jääma võimalikult vabaks:

- sirvimine
- otsing
- kuulutuste vaatamine
- normaalne müümine
- teenuste lisamine
- sõnumid

---

# 15. Premium muutus Energy paketiks

Algne mõte oli Free / Premium / Business.

Uus mõte on parem:

Kõik kontod on põhimõtteliselt võrdsed.

Erinevus tuleb sellest:

- kui palju Energy’t on
- milliseid lisavõimekusi kasutaja otsustab kasutada
- kas ettevõttel on lisatööriistu

Premium ja Business võivad tulevikus olla pigem Energy paketid või subscription tasemed.

Näiteks:

- Starter
- Professional
- Business
- Enterprise

Need annavad rohkem Energy’t või parema ühikuhinna, mitte privileegi osaleda marketplace’is.

---

# 16. Energy omanik

Energy ei peaks kuuluma otse ainult kasutajakontole ega otse ainult identiteedile.

Parim mudel:

- Account = kes logib sisse
- Identity = kelle nimel tegutsetakse
- Billing Entity = kes maksab
- Energy Wallet = saldo
- Energy Transaction = ajalugu

Näide:

Taivo konto võib omada:

- eraisiku wallet
- Milline Vedu OÜ wallet
- Taivo Garaaž wallet

Kui kasutaja tegutseb ettevõtte identiteedina, kulub ettevõtte wallet.

See on vajalik raamatupidamise, töötajate halduse ja tuleviku ettevõtete jaoks.

---

# 17. Energy teenimine

Energy’t saab tulevikus ka teenida, kuid ettevaatlikult.

Sobib positiivse panuse eest:

- Country Pioneer
- sõbra kutsumine, kui sõber muutub päriselt aktiivseks kasutajaks
- beta testimine
- kasulik teadmiste panus
- tõlkimisel abistamine

Ei sobi:

- reportimise eest Energy andmine

Põhjus:

Raportite premeerimine võib tekitada vale motivatsiooni.

Energy recognition peab olema haruldane ja tähenduslik.
See on tänu, mitte palk.

---

# 18. Country Pioneer

Esimene päris kasutaja uuest riigist on väga oluline.

Põhimõte:

Ära kaota esimest kasutajat uuest riigist.

Country Pioneer võib tulevikus saada:

- Energy
- badge’i
- tunnustuse
- võib-olla muud eelised

Aga Pioneer ei tohi põhineda lihtsalt profiilis valitud riigil.
Vastasel juhul saaks seda lihtsasti kuritarvitada.

Vaja on usaldusväärset signaali, et tegemist on päriselt uue riigi kogukonna algusega.

---

# 19. AI

Selqiro ei ehita AI portaali.

Selqiro ehitab head portaali, kus AI aitab vajadusel.

AI peab olema:

- vaikne
- kutsutud, mitte pealesurutud
- privaatsust austav
- abistav
- mitte peategelane

AI ei tohiks hüpata kasutajale kohe ette.

Kui kasutaja abi ei vaja, ei pea AI midagi tegema.

Põhimõte:

AI assists. AI does not interrupt.

---

# 20. AI kihid

Pikaajaliselt võib AI-l olla kolm sisemist kihti:

1. Portal Assistant
   - aitab portaali kasutada
   - aitab kuulutust luua
   - aitab kategooriat valida
   - selgitab funktsioone

2. Knowledge Assistant
   - ühendab kasutaja teadmistega
   - tulevikus andmebaasid, kataloogid, juhendid

3. Expert AI
   - sügavam analüüs
   - ettevõtte tööriistad
   - automatsioon
   - professionaalsed võimalused

Kasutaja ei pea neid kihte nägema.

Kasutaja näeb lihtsalt:

Selqiro Assistant

---

# 21. Knowledge Platform

Knowledge on Selqiro tuleviku väga oluline osa, aga Launch ei sõltu sellest.

Knowledge Gateway tuleb hiljem.

See võib kasutada:

- professionaalseid andmebaase
- tootjate infot
- remondijuhendeid
- katalooge
- partnerteadmisi
- AI-d
- eksperte

Selqiro ei pea kõiki teadmisi ise omama.

Selqiro on värav õigete teadmiste juurde.

Põhimõte:

AI serves knowledge.
AI does not own knowledge.

---

# 22. Knowledge usaldus

Tehnilise info puhul on usaldus kõige tähtsam.

Näiteks:

Kui mehaanik saab valed poldi pingutusmomendid, võib kahju olla suur.

Seetõttu:

- AI ei tohi tehnilisi andmeid välja mõelda
- tuleb kasutada usaldusväärseid allikaid
- võimalusel võrrelda mitut allikat
- näidata usaldustaset
- öelda ausalt, kui kindlust pole

Põhimõte:

Selqiro ei müü vastuseid.
Selqiro müüb usaldust.

---

# 23. Knowledge hinnastamine

Kasutaja ei peaks nägema välise andmepakkuja tegelikku kulu.

Kasutaja näeb Energy hinda.

Selqiro taustal võib teha:

- ühe andmebaasi päringu
- mitu andmebaasi päringut
- AI analüüsi
- valideerimise
- cache kasutuse

Kasutaja maksab ühe Energy hinna.

Energy hind peab katma:

- andmepakkuja kulu
- AI kulu
- infrastruktuuri
- Selqiro kasumi

Põhimõte:

Kasutaja maksab väärtuse ja kindluse eest, mitte lihtsalt päringu eest.

---

# 24. Andmepakkujad

Selqiro ei tohi sõltuda ühest teadmistepakkujast.

Professionaalsed andmebaasid võivad keelata info edasimüügi tavalise kasutajalitsentsiga.

Selqiro vajab tulevikus partnerluslepinguid või API-lepinguid, mitte lihtsalt “ostame ühe töökoja konto”.

Knowledge Gateway peab toetama mitut pakkujat.

Põhimõte:

Provider Independence.

Kui üks partner kaob või tõstab hinda, ei tohi kogu platvorm katki minna.

---

# 25. Makse ja arved

Selqiro ei tohiks ehitada ise maksesüsteemi.

Maksed peaksid käima usaldusväärse teenuse kaudu, näiteks Stripe.

Selqiro ei salvesta kaardiandmeid.

Stripe või muu makseteenus tegeleb:

- maksega
- kaardiandmetega
- Apple Pay / Google Pay
- arvetega või receiptidega
- webhookidega
- vajadusel maksutööriistadega

Selqiro peab ise pidama Energy ledgerit.

---

# 26. Raamatupidamine

Ettevõtetele peab olema võimalik saada dokumente raamatupidamiseks.

Launchis ei pea kohe olema täielik Merit integratsioon.

Mõistlik järjekord:

1. Stripe / makseteenuse arved või receiptid
2. Selqiro Energy ledger
3. CSV / eksport
4. hiljem Merit API integratsioon
5. veel hiljem teised raamatupidamistarkvarad

Põhimõte:

Selqiro ei ehita ise raamatupidamistarkvara.
Selqiro integreerub raamatupidamise süsteemidega.

---

# 27. Trust / usaldus

Usaldus on Selqiro üks tähtsamaid kihte.

Launchis ei pea kohe olema tähtede ja review süsteemi.

Alguses on parem kasutada vaikseid trust signaale:

- identiteedi vanus
- aktiivne hiljuti
- profiil täidetud
- verified business hiljem
- report-free staatus
- admin reviewed hiljem

Põhimõte:

Trust ei ole ainult badge.
Trust on järjepidev õiglane platvormikäitumine.

---

# 28. Moderatsioon

Moderatsioon kaitseb usaldust.

AI võib aidata esimese kontrollijana, aga AI ei tohiks olla lõplik otsustaja tundlikes olukordades.

Today's Story vajab tugevamat kontrolli kui tavaline kuulutus, sest see on väga nähtav koht.

Reportid ei tähenda automaatset karistust.
Reportid on signaalid, mida admin vajadusel vaatab.

Revenue ei tohi ületada moderation reegleid.

Kui ettevõte maksab Today's Story eest, aga sisu rikub reegleid, siis seda ei avaldata.

---

# 29. Sõnumid

Sõnumid ei ole eraldi chat-rakendus.

Sõnumid on sild discovery ja päris tegevuse vahel.

Sõnumil peab olema kontekst:

- millise kuulutuse kohta
- millise teenuse kohta
- millise ettevõtte kohta
- millise töökoha kohta tulevikus

Kasutaja võib sirvida ilma kontota.
Konto loomist küsitakse siis, kui selleks on põhjus, näiteks müüjale kirjutamine.

---

# 30. Privaatsus

Privaatsus on Selqiro konkurentsieelis.

AI ei tohiks saada ligipääsu isikuandmetele, kui tal pole seda konkreetse ülesande jaoks vaja.

AI ei loe privaatsõnumeid niisama.

Admin ei sirvi privaatsõnumeid niisama.

Ligipääs peab olema põhjendatud:

- report
- support case
- ohutus
- vajalik moderatsioon

Põhimõte:

AI sees ei ole kasutajaid.
AI näeb ainult seda, mida on konkreetse ülesande jaoks vaja.

---

# 31. Tooted, teenused, töökohad

Kasutaja vaates jäävad need eraldi:

- tooted
- teenused
- töökohad
- teadmised

Aga arhitektuuri mõttes võivad nad jagada palju sama loogikat.

Neid võib mõelda kui võimalusi.

Opportunity:

- product
- service
- job
- event
- travel
- future types

Kasutaja ei pea teadma seda arhitektuuri.

Kasutaja näeb lihtsat ja arusaadavat portaali.

---

# 32. Product Discovery

Toodete avastamine peab olema lihtne.

Kasutaja näeb kõigepealt tooteid, mitte filtreid.

Filtrid aitavad siis, kui kasutaja soovib täpsustada.

Põhimõtted:

- tulemused muutuvad kohe, ilma “Rakenda filtreid” nuputa
- filtrid on ajutine paneel, mitte alati ekraanil
- hind on kompaktne üks kast, mis avanedes näitab “alates” ja “kuni”
- asukoht jääb “minu lähedal” loogikaga
- tulemused laadivad automaatselt juurde
- kaugemal olev kuulutus ei ole halb, lihtsalt kaugemal

---

# 33. Listing Card

Kuulutuse kaart on väga tähtis komponent.

Kasutaja näeb kaarte palju sagedamini kui detailvaadet.

Kaart peab aitama kiiresti otsustada:

Kas see väärib avamist?

Kaart peab olema:

- lihtne
- rahulik
- usaldusväärne
- piisavalt informatiivne
- mitte ülekoormatud

Sama kaardi arhitektuuri saab tulevikus kasutada toodete, teenuste, töökohtade ja muude võimaluste jaoks.

---

# 34. Listing Detail

Detailvaade on koht, kus uudishimu muutub tegevuseks.

Kasutaja peab aru saama:

- mis see on
- kes pakub
- kus asub
- mis maksab
- mida edasi teha

Detailvaade ei tohi olla ummik.

Seotud sisu võib olla:

- sarnased tooted
- sama müüja teised kuulutused
- lähedal olevad teenused
- tulevikus teadmised
- tulevikus Brand Space seosed

---

# 35. Avaleht

Selqiro avaleht ei peaks algama suure AI kastiga.

Kasutaja tahab esmalt aru saada, mis koht see on.

Avaleht peab jutustama loo.

See peab tekitama tunde:

“Huvitav, mis siin veel on?”

Põhimõte:

Avaleht = Discovery Page

Mitte ainult landing page.

Avalehel võiks olla:

- Today's Story
- Tooted
- Teenused
- Töökohad
- Teadmised
- Today's Discoveries
- Near You
- Daily Discovery hiljem
- vaikne AI ikoon

---

# 36. Daily Discovery

Daily Discovery on tuleviku funktsioon.

See ei ole pikk AI vestlus.

See on väike isiklik päeva avastus.

Kasutaja valib teemad, mis teda huvitavad.

AI võib leida:

- üks uudis
- üks innovatsioon
- üks huvitav kuulutus
- üks toode
- üks teenus
- üks artikkel

AI ei kirjuta pikka arvamust.

Võib teha lühikese kokkuvõtte ja anda lingi allikale.

Põhimõte:

Selqiro ei näita rohkem infot.
Selqiro aitab kiiremini leida väärtuslikku infot.

---

# 37. Original First

Kõik originaalsisu peab säilima.

Kui kuulutus või reklaam on jaapani keeles, peab originaal olema alles.

AI tõlge võib aidata kasutajat, aga see peab olema selgelt märgistatud.

Näide:

Original

AI Translation

AI Translation may contain inaccuracies

Põhimõte:

Originaal kuulub autorile.
AI aitab lugejat.

---

# 38. Valuuta

Müüja hind on originaalvaluutas.

Kui ostja vaatab teisest riigist, võib näidata ligikaudset teisendust.

Näide:

¥380 000
≈ 2 350 €

Originaalhind jääb alati alles.

Teisendus on ainult arusaamise jaoks.

Valuuta loogika kuulub global layerisse, mitte ainult marketplace’i.

---

# 39. Global layer

Selqirol peab olema globaalne kiht, mida kasutavad kõik moodulid.

Näited:

- riigid
- keeled
- valuutad
- mõõtühikud
- ajavööndid
- kaugused
- aadressiformaadid

Need ei kuulu ainult marketplace’i.

Need kuuluvad kogu platvormile.

---

# 40. Pärast launchi arendamine

Peale launchi ei tohi arendus muutuda kaootiliseks.

Arendus toimub moodulite ja sprintide kaupa.

Iga suurem muudatus peab läbima küsimused:

- kas see sobib PROJECT_DNA-ga?
- kas see teeb süsteemi lihtsamaks?
- kas see töötab 10 aasta pärast?
- kas see töötab 10 miljoni kasutajaga?
- kas dokumentatsioon muutub koos koodiga?

Sprint lõpeb:

- build
- brauseritest
- dokumentatsioon
- vajadusel AI_BOOT / AI_MEMORY uuendus
- git commit

---

# 41. Launchi peamine eesmärk

Launchi eesmärk ei ole näidata kõiki tuleviku funktsioone.

Launchi eesmärk on tõestada:

- kasutaja leiab tooteid
- kasutaja leiab teenuseid
- kasutaja saab müüa
- kasutaja saab suhelda
- portaal tundub kasulik ja elus
- AI aitab, aga ei sega
- Discovery tekitab huvi

Kui kasutaja mõtleb:

“See koht aitab mind.”

siis Launch on õnnestunud.

---

# 42. Selqiro suur põhimõte

Selqiro ei ehita funktsioone lihtsalt funktsioonide pärast.

Iga asi peab vastama küsimusele:

Kas see aitab inimesel paremini jõuda vajaliku lahenduseni?

Kui jah, siis see võib kuuluda Selqirosse.

Kui ei, siis ei kuulu.

---

# 43. Kõige olulisem mõte

Selqiro on:

Globaalne platvorm, mis tundub kohalik.

Ta ühendab inimesed võimalustega:

- tooted
- teenused
- tööd
- teadmised
- ettevõtted
- AI abi
- tuleviku võimalused

Kasutaja vaates on kõik lihtne.

Arhitektuuri sees on kõik moodulid, kihid ja loogika hästi eraldatud.

See ongi Selqiro tugevus.

---

# 44. Järgmine suund

Kui dokumentatsioon ja Product Blueprint on piisavalt valmis, siis järgmine suur samm on V2 disaini ja arhitektuuri ehitamine.

Järgmised vaated/vood:

1. avaleht / Discovery
2. tooted / Product Discovery
3. kuulutuse kaart
4. kuulutuse detail
5. teenused
6. Brand Space
7. sõnumid
8. identiteedid
9. admin
10. Energy ja maksed hiljem
11. Knowledge Gateway hiljem

Põhimõte:

Ärme ehita liiga palju korraga.

Ehita kõigepealt see, mis teeb Selqiro kasulikuks esimesest päevast.

---

# 45. Kuulutuse vaadatavus ja statistika

Launchis näeb kuulutuse täpset statistikat ainult kuulutuse omanik.

Avalik kasutaja ei näe:

- täpset vaatamiste arvu
- täpset salvestamiste arvu
- täpset kontaktivajutuste arvu

Omanik võib hiljem näha:

- vaatamised
- salvestamised
- sõnumid
- kontaktivajutused
- telefonikõned, kui seda toetame
- Discovery / esiletõstmise tulemused

Põhjus:

Alguses võivad numbrid olla väikesed ja see võib jätta hea kuulutuse kohta vale mulje.

Kasutaja peaks otsustama kuulutuse üle sisu, hinna, asukoha, usalduse ja sobivuse järgi, mitte selle järgi, kas teised on seda palju vaadanud.

Tulevikus võib kaaluda pehmeid avalikke signaale:

- Populaarne
- Täna tähelepanu saanud
- Paljud kasutajad uurivad seda

Aga täpsed avalikud numbrid ei kuulu Launchi.

---

# 46. Kuulutuse detailvaate "Näita rohkem"

Kuulutuse detailvaates näidatakse alguses kõige olulisemat infot:

- pildid
- pealkiri
- hind
- asukoht
- müüja
- lühikirjeldus
- kõige olulisemad detailid
- kontaktinupp

Kui kasutaja vajutab "Näita rohkem", avaneb kogu kuulutuse info:

- täispikk kirjeldus
- kõik tehnilised detailid
- lisaväljad
- kategooriapõhine lisainfo
- müüja lisatud täielik info

Põhimõte:

Alguses näita olulist.
Sügavam info ava siis, kui kasutaja seda soovib.

---

# 47. Kuulutuse detailvaate esiletõstmised

Kuulutuse detailvaade võib näidata all kontekstuaalseid esiletõstmisi.

Näiteks muruniiduki kuulutuse all:

- esiletõstetud sarnased muruniidukid
- lähedal olevad esiletõstetud muruniiduki remonditeenused
- tavapärased sarnased kuulutused
- sama müüja teised kuulutused

See annab väärtust nii kasutajale kui ka esiletõstmise ostjale.

Oluline reegel:

Esiletõstetud sisu peab olema seotud kuulutuse sisuga.

Kui kasutaja vaatab muruniidukit, ei tohi sinna juhuslikult kuvada restorani reklaami.

Esiletõstmine peab tunduma abina, mitte häiriva reklaamina.

---

# 48. Profiili / Brand Space Launch presetid

Selqiros ei tehta eraldi süsteemi eraisikule, teenusepakkujale ja suurele ettevõttele.

Kõigil on sama Brand Space vundament.

Erinevus tuleb sellest, milline algne profiilitüüp valitakse ja millised moodulid on sisse lülitatud.

Põhimõte:

Preset alustab profiili.
Moodulid kasvatavad profiili.

Launchis on kolm algset profiilitüüpi:

1. Müüja
2. Teenusepakkuja / kohalik ettevõte
3. Kohalik tootja / professionaalne müüja

Müüja vajab lihtsat profiili ja müügikuulutusi.

Teenusepakkuja vajab teenuseid, asukohta, kontaktivõimalust ja uuendusi.

Kohalik tootja vajab tootenäidiseid, kuulutusi ja võimalust näidata professionaalsemat profiili.

Suurte globaalsete ettevõtete lisamoodulid tulevad hiljem.

---

# 49. Product Showcase ja Updates moodul

Product Showcase ei ole sama mis tavaline müügikuulutus.

Müügikuulutus:
konkreetne asi müügiks.

Product Showcase:
tootenäidis, portfoolio või tootesarja tutvustus.

Näiteks mööblitootja saab näidata mööbli näidiseid, isegi kui iga asi ei ole kohe tavaline müügikuulutus.

Updates ehk Värske info on moodul, millega ettevõte saab anda lühikesi kasulikke uuendusi.

Näited:

- Täna kell 14 olen Tallinnas Gonsiori tänaval.
- Uus teenus saadaval.
- Hooajaline pakkumine.
- Otsime kahte töötajat.
- Töökoda on reedel suletud.

Updates peab jääma kasulikuks ja mitte muutuma häirivaks sotsiaalmeedia vooluks.

---

# 50. Müüja profiilitüübi nimetus

Algne mõte oli nimetada esimene lihtne profiilitüüp "eraisikust müüjaks".

Otsus:

Kasutajale nähtav nimetus peaks olema:

Müüja

Põhjus:

"Eraisikust müüja" on liiga kitsas ja paneb kasutaja kohe lahtrisse.

Sama lihtsat profiili võib kasutada:

- eraisik
- hobi-müüja
- väikeettevõtja
- käsitöö tegija
- inimene, kes müüb üksikuid kasutatud asju
- väike tegija, kes ei vaja kohe suurt ettevõtteprofiili

See profiilitüüp tähendab ainult, et kasutaja alustab lihtsa müügiprofiiliga.

See ei otsusta tema juriidilist staatust.

Kui müüja vajab hiljem arveid, raamatupidamise infot, teenuseid, tootenäidiseid või uuenduste moodulit, saab neid lisada.

Põhimõte:

Kasutaja kirjutab oma profiilis ise, kes ta on ja mida ta teeb.

Profiilitüüp määrab ainult algse lihtsa struktuuri.

---

# 51. Kiire teade ja ajutine teenindusasukoht

Profiilil võib olla Kiire teade.

See on lühike ajaliselt oluline info.

Näited:

- Puksiir täna Tallinnas Gonsiori tänava piirkonnas kuni 16:00.
- Täna saadaval värsked tomatid.
- Täna vabad ajad rehvivahetuseks.
- Uus kaup saabus.
- Töökoda on reedel suletud.

Kui aktiivset kiiret teadet ei ole, siis seda kasti profiilis ei näidata.

Teenusepakkuja saab kasutada kiiret teadet ajutise teenindusasukoha jaoks.

Näiteks puksiirifirma, kelle põhipiirkond on Järvamaa, saab lisada:

Puksiir Tallinnas, Gonsiori tänava piirkonnas kuni 16:00.

Sellisel juhul võib tema teenus ilmuda Tallinnas asjakohases puksiiriteenuse otsingus.

Oluline reegel:

Ajutine asukoht peab sobima asukoha, aja ja teenuse kategooriaga.

Puksiiri ei näidata suvaliselt restoranide või diivanite vahel.

---

# 52. Ajutise asukoha Energy loogika

Launchi põhimõte:

- üks ajutine teenindusasukoht päevas võib olla tasuta
- järgmised ajutised asukohad kasutavad Energy’t
- ajutine asukoht koos teenuse esiletõstmisega annab rohkem nähtavust
- kõik ajutised asukohad aeguvad automaatselt
- kõik lisamised logitakse

See annab ausale teenusepakkujale kasuliku tööriista, aga vähendab süsteemi ärakasutamist.

Kui puksiir kasutab ajutisi asukohti päriselt töövahendina, siis on mõistlik, et see kasutab Energy’t.

---

# 53. Teenuse esiletõstmise kestus

Teenuse esiletõstmine võiks olla soodsam, kui seda kasutatakse pikemalt.

Põhimõte:

- 1 päev = kõige kallim ühe päeva kohta
- 14 päeva = keskmine ühe päeva hind
- 30 päeva = kõige soodsam ühe päeva hind

See motiveerib tõsiseid teenusepakkujaid kasutama stabiilset nähtavust.

Lühike esiletõstmine jääb võimalikuks, kuid maksab ühe päeva kohta rohkem.

---

# 54. Usaldus ja kiire info

Kui teenusepakkuja annab kiiretes teadetes valesid asukohti või valet saadavust, vähendab see usaldust.

Jälgijad võivad lõpetada jälgimise.

Kasutajad võivad teenusepakkujat mitte valida.

Selqiro peaks siiski hoidma ajalugu ja võimaldama reportimist.

Usaldusväärselt kasutatud Kiire teade kasvatab teenusepakkuja väärtust.

Eksitavalt kasutatud Kiire teade võib hiljem vähendada nähtavust või minna admini ülevaatusse.

---

# 55. Ajutise teenindusasukoha uuendatud Energy loogika

Ajutise teenindusasukoha Energy loogika peaks olema perioodipõhine.

Launchi põhimõte:

- üks tasuta ajutise asukoha uuendus päevas
- tasuline 1 päeva ligipääs
- tasuline 14 päeva ligipääs
- tasuline 30 päeva ligipääs

Mida pikem periood, seda soodsam ühe päeva kohta.

30 päeva peaks olema kõige kasulikum aktiivsele teenusepakkujale, kes kasutab ajutist asukohta töövahendina.

Näiteks:

- puksiir
- liikuv remonditeenus
- torumees
- liikuv hooajaline müüja
- tulevikus muud live-teenused

Oluline reegel:

Tasuline ligipääs ei tähenda, et teenusepakkuja saab olla korraga nähtav mitmes linnas.

Tal on üks aktiivne ajutine teenindusasukoht korraga.

Kui ta uuendab asukohta, asendatakse eelmine aktiivne asukoht.

Näide:

12:00 Tallinn
15:00 Tartu
19:00 Paide

Süsteem kasutab igal hetkel ainult aktiivset asukohta.

See vähendab kuritarvitamist ja säilitab usalduse.

---

# 56. Ajutine asukoht ja teenuse esiletõstmine

Ajutine teenindusasukoht ja teenuse esiletõstmine on seotud, aga erinevad asjad.

Ajutine asukoht ütleb:

kus teenus on praegu saadaval.

Esiletõstmine annab:

rohkem nähtavust sobivas piirkonnas ja kategoorias.

Kui teenusepakkujal on mõlemad:

- aktiivne ajutine asukoht
- aktiivne teenuse esiletõstmine

siis võib ta ilmuda vastavas piirkonnas esiletõstetud teenuste hulgas.

Näide:

Puksiir on ajutiselt Tallinnas ja kasutab teenuse esiletõstmist.

Kasutaja otsib Tallinnas puksiiri.

Puksiir võib ilmuda esiletõstetud puksiirteenuste hulgas.

---

# 57. Energy ja maksed peavad olema Launchis valmis

Täpsustatud otsus:

Energy ja maksete minimaalne tuum peab olema V2 Launchis olemas.

Põhjus:

Selqiro esimene tulumudel sõltub lisaväärtustest, näiteks:

- Today's Story
- esiletõstetud avastamine
- teenuse esiletõstmine
- ajutise teenindusasukoha tasuline kasutamine
- hiljem AI lisavõimekused
- hiljem Knowledge Gateway päringud

Launchis peab olemas olema:

- Energy wallet
- Energy saldo
- Energy tehingute ajalugu
- Energy ostmine
- makseteenuse pakkuja ühendus
- makse õnnestumise webhook
- Energy lisamine pärast kinnitatud makset
- Energy kulutamine tasulistele funktsioonidele
- makseajalugu
- receipt või arve link
- admin vaade maksete ja Energy kontrolliks

Launchis ei pea veel olemas olema:

- täielik Merit integratsioon
- kõigi riikide e-arved
- väga keeruline subscription süsteem
- täielik maksude automaatika igas riigis

Põhimõte:

Tasulist esiletõstmist ei tohi käivitada ilma usaldusväärse Energy ledgerita.

Iga Energy liikumine peab olema tehinguna salvestatud.

Raha ostab Energy’t.
Energy kasutatakse Selqiro sees.

---

# 58. Teenusepakkuja profiil ja tegevusnupud

Teenusepakkuja profiil peab olema professionaalne, aga lihtne.

Puksiiri või sarnase teenuse puhul ei sobi Launchis hästi nupp "Telli nüüd", sest enne teenuse kinnitamist on vaja täpsustada:

- kus auto on
- kuhu see viia
- mis sõiduk see on
- kas auto on kraavis või tee peal
- kas vaja on vintsi
- kas vaja on eritehnikat

Seetõttu on parem kasutada:

- Küsi abi
- Võta ühendust
- Kirjuta
- Küsi teenust

Puksiiri puhul on eriti sobiv:

Küsi abi

---

# 59. Liikuvad teenused tulevikus

Launchis piisab lihtsast mudelist:

- üks Kiire teade
- üks aktiivne ajutine teenindusasukoht

Tulevikus võib lisanduda Live Services ehk Liikuvad teenused moodul.

See sobib näiteks puksiirifirmadele, kellel on mitu autot ja juhti.

Ettevõttel võib olla mitu liikuvat üksust:

- Puksiir 1
- Puksiir 2
- Puksiir 3

Igal üksusel võib olla:

- staatus
- ajutine asukoht
- kehtivuse aeg
- määratud juht

Avalikus profiilis ei näidata iga juhi asukohta uudisvoona.

Kasutajale näidatakse lihtsat infot:

Praegu saadaval:
3 puksiiri Tallinna piirkonnas.
Lähim: Gonsiori tänava piirkond.

See on kasutajale arusaadav ega tee profiili kirjuks.

---

# 60. Rollid liikuvate teenuste jaoks

Tulevikus võib ettevõttel olla mitu kasutajat erinevate õigustega.

Näiteks:

Omanik:
- haldab ettevõtet
- haldab Energy’t
- näeb arveldust
- haldab töötajaid

Haldaja:
- haldab teenuseid ja üksusi
- ei pruugi näha arveldust

Juht:
- saab muuta ainult enda puksiiri asukohta ja staatust
- ei saa muuta ettevõtte profiili
- ei saa muuta Energy’t
- ei saa muuta teisi juhte

See võimaldab kasutada Selqirot töövahendina ilma, et igale töötajale antakse liiga palju õigusi.

---

# 61. Live Services ja Energy

Tulevikus võib liikuvate üksuste nähtavus olla Energy põhine.

Näiteks:

- 1 aktiivne üksus
- 5 aktiivset üksust
- 10 aktiivset üksust

Perioodid:

- 1 päev
- 14 päeva
- 30 päeva

Pikem periood on ühe päeva kohta soodsam.

Ajutine asukoht ja esiletõstmine jäävad eraldi mõisteteks.

Ajutine asukoht näitab, kus teenus hetkel saadaval on.

Esiletõstmine annab rohkem nähtavust sobivas piirkonnas ja kategoorias.

---

# 62. Teenuse hind ja tühjad väljad

Teenuse puhul peab hinna lisamine olema vabatahtlik.

Paljude teenuste puhul ei saa ausat hinda näidata enne, kui on teada:

- mida klient vajab
- kus töö asub
- kui suur töö on
- kas on vaja eritehnikat
- kas olukord on kiireloomuline

Näited:

- puksiirabi
- ehitustööd
- remont
- torutööd
- transport
- eritellimusel tootmine

Teenuse hinna kuvamise võimalused võivad olla:

- alates hind
- hinnavahemik
- hind kokkuleppel
- hinda ei kuvata

Kui hinna väli on tühi, siis avalikus vaates seda ei näidata.

Üldine reegel:

Kui valikuline väli on tühi, siis seda avalikus vaates ei kuvata.

See kehtib ka kirjelduste, tehniliste detailide, piltide, lahtiolekuaegade, lisainfo ja teiste valikuliste väljade kohta.

Avalik profiil peab jääma puhas.

Omaniku vaates võib Selqiro soovitada, mida võiks veel lisada.

---

# 63. Teenusepakkuja profiili Launch-vaade

Teenusepakkuja profiili Launch-vaate põhimõte on paigas.

Profiil sisaldab:

- kaanepilt
- logo või avatar
- ettevõtte nimi
- lühikirjeldus
- tegevuspiirkond
- peamine kontaktinupp
- jälgimise nupp
- Kiire teade, kui see on aktiivne
- ajutine teenindusasukoht, kui see on aktiivne
- pakutavad teenused
- teenuse detaili avamine suuremas vaates
- lihtsad usaldussignaalid

Profiili puhul kasutame nuppu:

Jälgi

mitte:

Salvesta

Põhjus:

Kuulutust salvestatakse.
Ettevõtet või profiili jälgitakse.

Jälgimine tähendab, et kasutaja võib tulevikus näha selle profiili Kiireid teateid, uuendusi ja olulist infot.

---

# 64. Teenuse kaardid ja detailvaade

Pakutavad teenused peaksid profiilis olema visuaalsed kaardid.

Teenuse kaart sisaldab:

- pilt
- teenuse nimi
- lühikirjeldus
- hind, kui see on lisatud
- olulisem info, kui see on olemas

Kui kasutaja klikib teenuse kaardil, avaneb suurem detailvaade ehk modal.

See töötab sarnaselt suure pildi avamisele:

- taust muutub hämaramaks
- teenuse detail avaneb profiili peale
- kasutaja saab sulgeda X-iga või klikkides kõrvale
- näeb suuremat pilti
- näeb pikemat kirjeldust
- näeb teenuse detaile
- saab võtta ühendust

See hoiab kasutaja profiili sees ja ei vii teda segadusse.

---

# 65. Teenusepakkuja nupud

Teenuse puhul ei kasuta Launchis automaatselt nuppu "Telli nüüd".

Paljud teenused vajavad enne täpsustamist:

- mida klient vajab
- kus töö asub
- kui palju tööd on
- kas vaja on eritehnikat
- kas olukord on kiire

Puksiiri puhul on parem:

Küsi abi

või

Võta ühendust

või

Sõnum

"Telli nüüd" sobib ainult siis, kui teenus toetab päriselt kohest tellimist.

---

# 66. Hinnangud Launchis

Teenusepakkuja profiilis ei näita Launchis avalikke hinnanguid ega tühja arvustuste plokki.

Põhjus:

Alguses ei ole piisavalt päris kasutajate hinnanguid.

Tühi 0.0 hinnang või tühi arvustuste kast võib jätta vale mulje.

Launchis kasutame vaikseid usaldussignaale:

- profiil täidetud
- aktiivne hiljuti
- vastab kiiresti
- liitunud Selqiroga
- hiljem kinnitatud profiil
- hiljem verified business

Avalikud hinnangud ja arvustused saab lisada hiljem, kui päris kasutust on piisavalt.

---

# 67. Ühtne profiili ülemine osa

Kõik profiilitüübid kasutavad sama profiili ülemist vundamenti.

See kehtib:

- müüjale
- teenusepakkujale
- kohalikule tootjale
- professionaalsele müüjale
- tulevikus suurele brändile

Ülemine osa sisaldab:

- kaanepilt
- logo või avatar
- nimi
- lühikirjeldus
- asukoht või tegevuspiirkond
- usaldussignaalid
- peamine kontaktinupp
- Jälgi nupp

Erinevus profiilitüüpide vahel tuleb allpool olevatest moodulitest.

Müüjal on esikohal kuulutused.

Teenusepakkujal on esikohal teenused.

Kohalikul tootjal on esikohal tootenäidised.

Suur bränd saab tulevikus lisada rohkem mooduleid.

Põhimõte:

Sama profiili vundament kõigile.
Erinevad moodulid vastavalt vajadusele.

---

# 68. Profiili tegevusnupud

Profiili üldine ülemine kontaktinupp peaks olema universaalne.

Sobivad nimetused:

- Kirjuta
- Võta ühendust

Profiilil kasutame:

Jälgi

mitte:

Salvesta

Põhjus:

Kuulutust salvestatakse.
Profiili jälgitakse.

Teenusepõhised nupud nagu "Küsi abi" võivad olla konkreetse teenuse detailvaates, Kiire teates või ajutise asukoha kaardis.

Kogu profiili ülemine osa jääb kõigil sama loogikaga.

---

# 69. Uuendused ja Kiire teade

Uuendused ja Kiire teade on sama süsteemi kaks vaadet.

Uuendused on profiili teadete ajalugu.

Kiire teade on kõige värskem aktiivne ja oluline uuendus, mis kuvatakse profiili ülaosas.

Kui aktiivset uuendust ei ole, siis Kiire teate kasti ei näidata.

Näited uuendustest:

- Värsked tomatid saadaval täna.
- Töökoda on reedel suletud.
- Puksiir Tallinnas kuni 16:00.
- Uus teenus saadaval.
- Otsime kahte töötajat.

Ajutine teenindusasukoht on eriline uuendus, sest see võib mõjutada teenuse leidmist vastavas piirkonnas ja kategoorias.

Tavaline uuendus on nähtav profiilis ja jälgijatele.

Põhimõte:

Üks uuenduste süsteem.
Aktiivne oluline uuendus saab olla Kiire teade.

---

# 70. Minu ala

Avalik profiil ja Minu ala on kaks erinevat asja.

Avalik profiil:
seda näevad teised kasutajad.

Minu ala:
seal haldab kasutaja enda tegevust.

Minu ala alla kuuluvad:

- ülevaade
- profiili haldus
- kuulutused
- teenused
- tootenäidised
- uuendused
- sõnumid
- Energy
- arveldus
- seaded
- keel ja asukoht
- blokeeritud kasutajad
- admin, kui kasutajal on õigused

Aktiivne identiteet peab Minu alas alati nähtav olema.

Näide:

Tegutsen kui: Milline Vedu

E-mail ei pea kogu aeg nähtav olema.

Oluline on, kelle nimel kasutaja tegutseb.

---

# 71. Minu ala peab olema lihtne

Minu ala ei tohi väikesele kasutajale tunduda keeruline.

Müüja näeb peamiselt:

- kuulutused
- sõnumid
- profiil
- seaded

Teenusepakkuja näeb lisaks:

- teenused
- Kiire teade
- ajutine teenindusasukoht

Kohalik tootja näeb lisaks:

- tootenäidised
- uuendused

Ettevõte näeb hiljem:

- Energy
- arveldus
- maksed
- arved
- rollid
- analüütika

Põhimõte:

Näita ainult seda, mida kasutaja vajab.

Keerukus avaneb ainult siis, kui kasutaja vajab rohkem võimalusi.

---

# 72. Töökuulutused

Töökuulutused tulevad Selqirosse tulevikus lihtsa mudelina.

Algne loogika:

Ettevõte otsib töötajat.

Mitte:

Eraisik lisab kuulutuse, et otsib tööd.

See hoiab süsteemi lihtsa ja usaldusväärse.

Töökuulutus võiks sisaldada:

- ametinimetus
- ettevõte
- asukoht
- lühikirjeldus
- palk, kui ettevõte soovib lisada
- töö tüüp, kui vaja
- Kandideeri või Võta ühendust nupp

Kui palk puudub, siis tühja palgavälja ei näidata.

Töökohad oleksid ettevõtte profiili ehk Brand Space moodul.

Kui ettevõttel töökohti ei ole, siis avalikus profiilis seda plokki ei kuvata.

Minu alas tekib tulevikus töökohtade haldus ainult nendele identiteetidele, kellel on töö moodul sisse lülitatud.

Launchis ei pea töökuulutused olema kohustuslikud, kui see teeb arenduse liiga suureks.

Arhitektuur peab neid aga toetama.

---

# 73. Minu ala ülevaade ja täishaldus

Minu ala esimene vaade on ülevaade.

Seal näidatakse lühidalt:

- sinu kuulutused
- sinu teenused
- kiired teated
- sõnumid
- Energy, kui vaja
- profiili täitmise soovitused

Kui kasutaja vajutab "Vaata kõiki", avaneb vastava osa täishaldus.

Näiteks:

Minu ala / Kuulutused

Seal saab:

- otsida oma kuulutuste hulgast
- filtreerida staatuse järgi
- kasutada enda rubriike
- muuta kuulutusi
- lisada kuulutusi

Teenuste puhul on eraldi:

Minu ala / Teenused

Seal saab teenuseid lisada ja muuta.

Teenuste jaoks ei ole Launchis vaja enda rubriike.

---

# 74. Sõnumid peavad olema alati kättesaadavad

Sõnumid peavad olema ülevalt menüüst alati kättesaadavad.

Kasutaja peab pääsema sõnumitesse ükskõik millisel lehel ta parasjagu on.

Sõnumid avanevad aktiivse identiteedi järgi.

Kui kasutaja tegutseb kui Milline Vedu, siis avaneb Milline Vedu sõnumite postkast.

Kui kasutaja vahetab identiteeti, muutub ka sõnumite kontekst.

---

# 75. Energy ostmine: paketid ja puuduv Energy

Energy ostmiseks on kaks erinevat olukorda.

## 1. Energy leht

Kui kasutaja avab Energy lehe, saab ta osta pakette.

Näiteks:

- Starter
- Professional
- Business

Suurem pakett võib anda parema Energy ühikuhinna.

See sobib siis, kui ettevõte soovib Energy’t ette varuda.

## 2. Tasulise tegevuse sees

Kui kasutaja teeb konkreetset tasulist tegevust, arvutab Selqiro automaatselt, kui palju Energy’t on puudu.

Näide:

Today's Story vajab 5000 Energy’t.

Ettevõtte walletis on 1200 Energy’t.

Puudu on 3800 Energy’t.

Selqiro näitab:

Lisa 3800 Energy ja jätka.

Kasutaja ei pea ise arvutama ega valima juhuslikku paketti.

Pärast makset lisatakse Energy walletisse ja kasutaja jõuab tagasi sama tegevuse juurde.

Põhimõte:

Kasutaja ei kaota pooleliolevat tegevust.

---

# 76. Puuduva Energy ja suurema paketi valik

Kui Energy’t on puudu, võib Selqiro pakkuda kahte võimalust.

Näide:

Puudu on 330 Energy’t.

Valikud:

- Lisa täpselt 330 Energy ja jätka
- Osta 500 Energy parema ühikuhinnaga

See annab kasutajale valiku.

Kui ta tahab ainult praeguse tegevuse lõpetada, valib täpse puuduva Energy.

Kui ta plaanib hiljem veel esiletõstmisi või muid funktsioone kasutada, võib valida suurema paketi.

---

# 77. Energy reserveerimine ja kulutamine

Kõik tasulised tegevused ei käitu samamoodi.

Kui tegevus aktiveerub kohe, võib Energy kohe kuluda.

Näide:

Tavaline kuulutuse esiletõstmine.

Kui sisu vajab ülevaatust, tuleb Energy kõigepealt reserveerida.

Näide:

Today's Story.

Loogika:

- Energy reserveeritakse
- sisu läheb ülevaatusse
- kui kinnitatakse, muutub Energy kulutatuks
- kui lükatakse tagasi, Energy vabastatakse või tagastatakse vastavalt reeglitele

See on õiglane ettevõtte suhtes ja kaitseb Selqiro usaldust.

---

# 78. Energy maksevoog on Launchiks lukus

Energy maksevoo põhimõte on Launchiks paigas.

Kui kasutaja või ettevõte alustab tasulist tegevust, näiteks Today's Story või esiletõstmine, kontrollib Selqiro Energy saldot.

Kui Energy’t ei piisa, arvutab Selqiro automaatselt puuduva Energy.

Kasutaja näeb:

Lisa puuduv Energy ja jätka.

Kasutaja ei pea ise arvutama, kui palju Energy’t on vaja.

Lisaks võib Selqiro pakkuda suuremat paketti parema ühikuhinnaga.

---

# 79. Turvaline makse

Makse nupu tekst peaks olema:

Jätka turvalisse maksesse

Mitte:

Ava makse

Põhjus:

Kasutaja peab aru saama, et makse toimub turvalises makseteenuse keskkonnas.

Selqiro ei salvesta kaardiandmeid.

Launchis ei ole vaja "salvesta kaart" võimalust.

Makse õnnestumist kinnitab makseteenuse webhook.

Frontend edu ei ole piisav.

---

# 80. Energy reserveerimine ülevaatuse korral

Kui tasuline tegevus aktiveerub kohe, näiteks tavaline kuulutuse esiletõstmine, võib Energy kohe kuluda.

Kui tasuline tegevus vajab ülevaatust, näiteks Today's Story, siis Energy kõigepealt reserveeritakse.

Kasutajale tuleb selgelt öelda:

Energy reserveeritakse kuni ülevaatuse otsuseni.

Kui sisu kinnitatakse, muutub Energy kulutatuks ja tegevus aktiveerub.

Kui sisu lükatakse tagasi, Energy vabastatakse või tagastatakse vastavalt reeglitele.

---

# 81. Tagastuse sõnastus

Tagastuse sõnastus ei tohiks olla liiga karm.

Vältida võiks lauset:

Energy’t ei saa pärast kasutamist tagastada.

Parem sõnastus:

Kui Energy on juba kasutatud aktiivse teenuse jaoks, ei pruugi tagastus alati olla võimalik.

See on õiglasem, inimlikum ja jätab ruumi klienditoe otsustele.

---

# 82. Privaatsõnumite põhimõte

Selqiro ei loe kasutajate privaatsõnumeid vaikimisi.

See peab olema üks Selqiro avalikult leitavaid põhimõtteid.

Kasutaja peab aru saama:

- Selqiro ei luura kasutajate järel
- admin ei saa niisama sõnumeid lugeda
- AI ei loe privaatsõnumeid Launchis üldse
- sõnumeid ei kasutata reklaamiks
- sõnumeid ei kasutata üldiseks analüütikaks

Privaatsus on Selqiro usalduse osa.

---

# 83. Millal Selqiro võib sõnumeid vaadata

Sõnumite sisu võib vaadata ainult konkreetse juhtumi lahendamiseks.

Näited:

- kasutaja raporteerib vestluse
- kasutaja küsib supportilt abi
- on tõsine pettusekahtlus
- on turva- või ohutusjuhtum
- on seaduslik ametlik nõue

See ei tähenda üldist jälgimist.

Iga ligipääs peab olema:

- põhjendatud
- piiratud
- seotud konkreetse juhtumiga
- logitud

---

# 84. Vestluse raporteerimine

Kui kasutaja raporteerib vestluse, peab Selqiro selgelt ütlema:

Kui raporteerid selle vestluse, jagad asjakohase vestluse sisu Selqiro toega ülevaatamiseks.

Selqiro kasutab seda ainult selle juhtumi lahendamiseks.

See on aus ja arusaadav.

Üks kasutaja ei anna luba piiramatult kõiki teise kasutaja andmeid vaadata.

Ligipääs on ainult konkreetse raporteeritud vestluse ja juhtumi jaoks.

---

# 85. AI ja sõnumid

Launchis AI ei loe privaatsõnumeid ka kasutaja loal.

See on teadlik otsus.

Põhjus:

Selqiro esimene privaatsuse lubadus peab olema lihtne ja arusaadav.

Privaatsõnumid jäävad privaatsõnumiteks.

Launchis ei tee me funktsiooni, kus AI aitab privaatsõnumeid kirjutada, kokku võtta või analüüsida.

Tulevikus võib seda eraldi kaaluda ainult siis, kui:

- kasutaja seda selgelt soovib
- funktsioon on täiesti opt-in
- kasutajale selgitatakse täpselt, mida AI näeb
- privaatsuspoliitika on selleks valmis
- kasutajate usaldus ja tagasiside toetab seda

Praegu on lihtsam ja parem sõnum:

AI ei loe sinu privaatsõnumeid.

# 86. Admini ligipääs sõnumitele

Admin ei näe privaatsõnumite sisu tavalises adminivaates.

Admin võib näha ainult tehnilist või juhtumiga seotud metaandmeid, näiteks:

- vestluse ID
- osapooled
- seotud kuulutus või teenus
- raporteeritud staatus
- blokeeringu staatus
- viimane aktiivsus

Sõnumite sisu avaneb ainult konkreetse juhtumi kaudu.

Kõik sellised ligipääsud tuleb logida.

---

# 87. Kasutajale nähtav privaatsuse selgitus

Tulevikus peab Selqiros olema kasutajale arusaadav privaatsuse leht või põhimõtete leht.

Seal peab lihtsas keeles olema kirjas:

- me ei loe sinu privaatsõnumeid vaikimisi
- AI ei loe sinu sõnumeid ilma sinu soovita
- kui raporteerid vestluse, vaatame selle juhtumi lahendamiseks asjakohast sisu
- õigusliku nõude või tõsise ohu korral võib olla vajalik piiratud ligipääs
- kõik ligipääsud on piiratud ja logitud

See aitab kasutajal mõista, et Selqiro austab privaatsust, kuid saab vajadusel sekkuda pettuse, ohu või seadusliku nõude korral.


---

# 88. AI sõnumiabiga ootame

Otsus:

Launchis ei lisa me võimalust, et AI loeb või analüüsib privaatsõnumeid isegi kasutaja loal.

Seda võib tulevikus uuesti hinnata.

Põhjus:

Kasutajad peavad kõigepealt tundma, et Selqiro austab privaatsust.

Kui hiljem lisame AI abi sõnumites, peab see olema täiesti vabatahtlik, selgelt selgitatud ja kasutaja kontrolli all.

Launchis on sõnum lihtne:

Selqiro ei loe sinu privaatsõnumeid.
AI ei loe sinu privaatsõnumeid.
Admin ei loe sinu privaatsõnumeid ilma konkreetse juhtumita.

---

# 89. Admin ja moderatsioon

Launchiks peab Selqirol olema lihtne, aga usaldusväärne admini ja moderatsiooni süsteem.

Admin ei ole avalik toode.

Admin on kontrollikiht, mis aitab kaitsta:

- kasutajaid
- müüjaid
- teenusepakkujaid
- ettevõtteid
- tasulist esiletõstmist
- usaldust
- privaatsust
- platvormi kvaliteeti

Launchis peab admin toetama vähemalt:

- raportite ülevaatus
- identiteetide ülevaade
- kuulutuste ülevaade
- teenuste ülevaade
- Today's Story ülevaatus
- Energy ja maksete baasiline nähtavus
- admini märkmed
- audit logi vundament

---

# 90. Raportid

Raportid ei tähenda automaatset karistust.

Raport on signaal, et admin peab midagi üle vaatama.

Raportil peaks olema:

- raporteerija
- raporteeritud identiteet
- seotud objekt
- põhjus
- kirjeldus
- aeg
- staatus

Staatuse näited:

- open
- reviewing
- actioned
- dismissed

Admin otsustab juhtumi põhjal.

---

# 91. Today's Story ülevaatus

Today's Story on väga nähtav koht ja vajab tugevamat kontrolli.

Admin peab nägema:

- kes tellis
- milline sisu
- mis riik või global
- milline kuupäev
- Energy nõue
- Energy reserveerimise staatus
- pilt/video
- AI kontrolli tulemus tulevikus
- varasemad parandused
- admini otsus

Today's Story ei tohi avalduda ainult sellepärast, et selle eest maksti.

Kui sisu rikub reegleid, tuleb see tagasi lükata või parandusse saata.

Usaldus on tähtsam kui üks makse.

---

# 92. Admin ja privaatsõnumid

Admin ei näe privaatsõnumite sisu tavalises adminivaates.

Admin võib näha ainult metaandmeid:

- vestluse ID
- osapooled
- seotud kuulutus või teenus
- raporti staatus
- blokeeringu staatus
- viimane aktiivsus

Sõnumi sisu saab vaadata ainult konkreetse juhtumi kaudu:

- raporteeritud vestlus
- support juhtum
- pettusekahtlus
- turvajuhtum
- seaduslik nõue

Kõik ligipääsud peavad olema logitud.

---

# 93. Energy ja maksete adminivaade

Admin peab nägema Energy ja maksete infot supporti jaoks.

Näiteks:

- makse staatus
- Energy ost
- Energy kulutamine
- wallet saldo
- seotud billing entity
- seotud tasuline funktsioon
- ebaõnnestunud maksed
- tagastused
- adjustmentid

Admin ei tohiks saldot otse muuta.

Kui on vaja parandust, peab tekkima eraldi Energy adjustment tehing.

Kõik peab jääma jälgitavaks.

---

# 94. Audit log

Kõik olulised admini tegevused peavad olema logitud.

Näited:

- kuulutuse peitmine
- kuulutuse taastamine
- teenuse peitmine
- identiteedi peitmine
- Today's Story kinnitamine
- Today's Story tagasi lükkamine
- raporti lahendamine
- privaatsõnumi sisu vaatamine juhtumi kaudu
- Energy korrigeerimine

Audit log on väga oluline siis, kui Selqiro kasvab ja meeskonda tuleb juurde inimesi.

---

# 95. Admini põhimõte

Admini eesmärk ei ole kasutajaid jälgida.

Admini eesmärk on kaitsta usaldust.

Admini ligipääs peab olema:

- piiratud
- põhjendatud
- seotud konkreetse juhtumiga
- logitud

Selqiro peab olema turvaline, aga mitte pealetükkiv.

---

# 96. Admini Energy lisamine ja korrigeerimine

Adminil peab olema võimalus vajadusel Energy’t lisada või eemaldada.

Näited:

- tehniline viga
- ebaõnnestunud tasuline tegevus
- klienditoe otsus
- heatahte kompensatsioon
- preemia
- Country Pioneer
- beta testija preemia
- pettuse või tagastuse juhtum
- käsitsi korrigeerimine

Oluline reegel:

Admin ei muuda Energy saldot otse.

Iga muudatus peab looma Energy tehingu.

Tehingusse peab jääma:

- kelle walletit muudeti
- millise identiteediga see seostub
- milline admin tegi muudatuse
- summa
- põhjus
- sisemine märkus
- vajadusel support juhtumi viide
- aeg
- saldo pärast muudatust

See hoiab Energy süsteemi usaldusväärsena.

---

# 97. Energy preemia kasutajale või ettevõttele

Admin võib anda Energy’t ka positiivse panuse eest.

Näited:

- kasutaja aitas testida Selqirot
- esimene päris kasutaja uuest riigist
- kogukonna kasvu toetamine
- tehnilise vea kompenseerimine
- klienditoe heatahe

Preemiaid ei tohiks jagada liiga kergekäeliselt, et Energy väärtus ei muutuks tühiseks.

Energy preemia peab jääma eriliseks ja tähenduslikuks.

---

# 98. Admini Energy muudatused ja nähtavus

Kasutaja peaks nägema Energy ajaloos, kui Selqiro lisas talle Energy’t.

Näiteks:

Energy lisatud Selqiro toe poolt.
Põhjus: tehniline parandus.

Või:

Energy lisatud.
Põhjus: Country Pioneer tunnustus.

Sisemine admini märkus ei pea kasutajale nähtav olema.

Kasutajale kuvatav selgitus võib olla lihtsam.

Kõik admini Energy muudatused peavad olema audit logis.

---

# 99. Admin peab olema moodulitena

Adminit ei ehitata ühe suure lehena, kuhu lisatakse järjest uusi asju.

Admin peab olema moodulitena.

Põhimõte:

Admin Shell
+
Admin moodulid

Näiteks:

- raportid
- identiteedid
- kuulutused
- teenused
- Today's Story ülevaatus
- Discovery
- Energy
- maksed
- audit log
- töökuulutused tulevikus
- Knowledge tulevikus
- Live Services tulevikus

Kui Selqirosse lisandub uus funktsioon, siis vajadusel lisandub ka uus admin moodul.

Me ei ehita kogu adminit ümber.

---

# 100. Admin mooduli ülesehitus

Iga admin moodul peaks olema sarnase loogikaga.

Moodulis võiks olla:

- ülevaade
- nimekiri või järjekord
- filtrid
- detailvaade
- tegevused
- admini märkmed
- audit ajalugu
- seotud objektid
- õigused tulevikus

Näide:

Raportite moodul näitab raportite järjekorda, raporti detaili, seotud kuulutust või teenust, raporteerijat, raporteeritud identiteeti ja admini tegevusi.

Today's Story moodul näitab ülevaatust ootavaid lugusid, ettevõtet, kuupäeva, Energy reserveeringut ja kinnita / paranda / tagasi lükka tegevusi.

---

# 101. Admin dashboard

Admini avaleht peab olema plokkidena.

Seal ei pea olema kõik tööriistad korraga.

Seal peaks olema see, mis vajab tähelepanu täna.

Näited:

- avatud raportid
- Today's Story ülevaatused
- probleemsed kuulutused
- probleemsed teenused
- Energy või makse probleemid
- viimased admini tegevused
- support juhtumid tulevikus

Kui lisame uue funktsiooni, saab see vajadusel lisada oma admin ploki.

See hoiab admini lihtsa ja laiendatavana.

---

# 102. Admini kasvamine tulevikus

Tulevikus võivad lisanduda uued admin moodulid:

- töökuulutused
- Knowledge Gateway
- Live Services
- brändi kinnitamine
- raamatupidamise ekspordid
- Country Pioneer ülevaatus
- pettuse mustrid
- vaidlused ja apellatsioonid
- töötajate rollid
- õiguslikud päringud

Kõik need peavad sobituma sama admini vundamendi külge.

Admin ei tohi muutuda segaseks suureks kontrollpaneeliks.

Admini eesmärk on kaitsta usaldust ja aidata lahendada konkreetseid juhtumeid.

---

# 103. AI abistab admini, aga ei asenda vastutust

Kui Selqiro kasvab paljudesse riikidesse, ei saa admin kõike käsitsi üle vaadata.

AI peab aitama teha esmast sorteerimist.

AI võib vaadata esimesena:

- raportid
- Today's Story sisud
- kahtlased kuulutused
- teenuseprofiilid
- korduvad support küsimused
- makseprobleemid
- tehnilised vead
- keele või tõlke probleemid

AI jagab juhtumid lihtsustatult:

Green:
madal risk või selge juhtum.

Yellow:
kahtlane või ebaselge juhtum, vajab inimese ülevaatust.

Red:
kõrge risk, kiire admini tähelepanu.

AI ei tee tundlikes asjades lõplikku otsust.

Inimene otsustab siis, kui mängus on:

- kasutaja usaldus
- maksed
- ettevõtte maine
- privaatsus
- õiguslik risk
- Today's Story
- konto või identiteedi piiramine

---

# 104. AI Signals

AI Signals on tuleviku admin moodul, mis aitab leida korduvaid probleeme.

Näited:

- mitu kasutajat raporteerib makse vea
- piltide üleslaadimine jääb paljudel seisma
- kasutajad katkestavad Energy ostu samas kohas
- sama tõlkeprobleem kordub ühes keeles
- palju kasutajaid küsib sama support küsimust

AI peaks sellised mustrid adminile nähtavaks tegema.

See aitab parandada portaali enne, kui väike probleem muutub suureks.

---

# 105. Multi-country admin

Kui Selqiro töötab paljudes riikides, peab admin nägema koormust riikide kaupa.

Näiteks:

- Eesti
- Soome
- Jaapan
- Brasiilia
- Saksamaa

Iga riigi kohta võiks näha:

- avatud juhtumid
- AI poolt lahendatud osa
- inimese ülevaatust vajavad juhtumid
- keele või lokaliseerimise probleemid
- maksete või supporti probleemid

See aitab hallata globaalset portaali ilma, et kõik läheks käsitsi üle jõu.

---

# 106. Admini eesmärk

Admin ei ole koht kasutajate jälgimiseks.

Admin on koht, kus lahendatakse juhtumeid ja kaitstakse usaldust.

AI aitab adminil näha, mis vajab tähelepanu.

Admin teeb otsused seal, kus otsus päriselt loeb.

Põhimõte:

AI vähendab halduskoormust.

Inimene vastutab tundlike otsuste eest.

---

# 107. Mitmekeelne admin

Selqiro on globaalne platvorm ja admin peab saama töötada erinevate riikide ning keeltega.

Kui juhtum tuleb näiteks jaapani, portugali, saksa või mõnes muus keeles, peaks admin nägema:

- originaalteksti
- AI tõlget admini töökeelde
- AI kokkuvõtet
- riskitaset
- soovitatud järgmist sammu

Originaaltekst peab alati nähtav olema.

Originaal on tõe allikas.

AI tõlge on ainult töövahend.

Privaatsõnumite puhul AI Launchis tõlget ega analüüsi ei tee.

---

# 108. Admini vastuse tõlkimine kasutaja keelde

Admin võib kirjutada vastuse enda töökeeles.

Näiteks eesti või inglise keeles.

Kui kasutaja keel on teine, võib Selqiro tõlkida admini vastuse kasutaja keelde.

Enne saatmist näeb admin:

- enda originaalvastust
- AI tõlget kasutaja keelde
- sihtkeelt
- võimalust tõlget vajadusel muuta

Kasutaja näeb vastust enda keeles.

Kasutaja ei pea nägema admini töökeelt.

Süsteem peaks säilitama mõlemad:

- admini originaalvastus
- kasutajale saadetud tõlge

See on vajalik auditiks ja vaidluste korral.

---

# 109. Case ownership ehk juhtumi omanik

Kui adminne on mitu, ei tohi kaks admini sama juhtumit korraga lahendada.

Selleks peab juhtumil olema omanik või lukustus.

Töövoog:

1. Juhtum ilmub järjekorda.
2. Admin vajutab "Võtan käsile".
3. Juhtum määratakse sellele adminile.
4. Teised adminid näevad, et juhtum on juba töös.
5. Admin lahendab, lükkab tagasi, eskaleerib või määrab ümber.

Kui admin ei tegutse mõnda aega, võib lukustus aeguda ja juhtum läheb tagasi järjekorda.

See väldib topeltvastuseid ja vastuolulisi otsuseid.

---

# 110. Juhtumite jagamine adminide vahel

Launchis võib tööjaotus olla lihtne:

admin valib järjekorrast juhtumi ja võtab selle käsile.

Tulevikus saab lisada automaatse jaotuse:

- round robin
- koormuse järgi
- riigi järgi
- keele järgi
- riski järgi
- mooduli järgi

Näiteks:

- maksejuhtumid lähevad finance/support tiimile
- Today's Story juhtumid lähevad moderation tiimile
- Jaapani juhtumid lähevad jaapani keelt oskavale tiimile
- kõrge risk läheb kogenumale adminile

Launchis ei pea seda üle ehitama.

Arhitektuur peab lihtsalt lubama seda hiljem lisada.

---

# 111. AI Signals korduvate probleemide jaoks

Kui paljud kasutajad kogevad sama probleemi, ei tohiks admin näha ainult kümneid eraldi juhtumeid.

AI peaks tuvastama mustri ja looma signaali.

Näited:

- mitmel kasutajal ei tööta makse
- mitmel kasutajal jääb pildi üleslaadimine seisma
- kasutajad katkestavad Energy ostu samas kohas
- ühes keeles ei saada nupu tekstist aru
- mitu kasutajat raporteerib sama kuulutust

AI Signal peaks näitama:

- probleemi kokkuvõte
- mõjutatud funktsioon
- mõjutatud kasutajate arv
- riigid või keeled
- tõsidus
- trend
- soovitatud järgmine samm
- seotud juhtumid

See aitab adminil ja arendusel parandada süsteemi, mitte ainult üksikuid sümptomeid.

---

# 112. V2 ehitusotsus

Selqiro V2 ehitatakse uue puhta V2 kihina olemasoleva repo sees.

Me ei tee lõputut vana koodi lappimist.

Me ei alusta ka täiesti uut projekti nullist.

Parim tee on vahepealne:

uus V2 kasutajakogemus
+
sama olemasolev repo
+
olemasolev töötav vundament seal, kus see on mõistlik.

---

# 113. Mida jätame alles

V2 kasutab edasi seda, mis juba töötab ja on kasulik.

Näiteks:

- Supabase projekt
- autentimine
- olemasolevad andmetabelid, kui sobivad
- toimivad RPC funktsioonid
- toimiv listing/search loogika, kui sobib
- toimiv messaging loogika
- olemasolevad API route’id
- location/geocode/search
- olemasolev deploy ja keskkond

Me ei ehita backendit uuesti ainult selleks, et uuesti ehitada.

---

# 114. Mida ehitame uuesti

V2 jaoks ehitame puhtamalt kasutajaliidese ja komponendid.

Näiteks:

- uus layout
- header ja navigatsioon
- avaleht / discovery
- Product Discovery
- Listing Card
- Listing Detail
- avalik profiil / Brand Space
- Minu ala
- teenuste UI
- Kiire teade
- Energy UI
- maksevoog
- admini UI visuaalne kiht
- ühised disainikomponendid

See annab uue puhta kogemuse ilma, et kaotaksime olemasolevat töötavat vundamenti.

---

# 115. V2 ehitusjärjekord

Soovitatud järjekord:

1. V2 shell ja navigatsioon
2. disainisüsteemi komponendid
3. Product Discovery
4. Listing Detail
5. avalik profiil / Brand Space
6. Minu ala
7. teenused ja Kiire teade
8. sõnumite visuaalne värskendus
9. Energy ja maksed
10. admin ja moderatsioon
11. töökuulutused hiljem
12. Launch QA

Kõik ehitatakse väikeste sammudega.

Iga samm:

- väike muudatus
- build
- brauseritest
- dokumentatsioon vajadusel
- commit
- push

---

# 116. Miks mitte täiesti uus repo

Täiesti uus repo tundub alguses puhtam, aga tooks palju lisatööd:

- auth uuesti
- Supabase ühendused uuesti
- env failid
- deploy
- API route’id
- storage
- olemasolevad andmed
- sõnumid
- admin
- AI
- geocode

See võib alguses tunduda kiirem, aga hiljem tekitaks palju dubleerimist.

Seetõttu teeme V2 olemasolevas repos.

---

# 117. Kõige tähtsam V2 arendusreegel

Me ei tee enam suuri kogu faili ümberkirjutamisi.

Teeme ühe mooduli korraga.

Põhimõte:

üks moodul
build
test
commit
järgmine moodul

See hoiab arenduse kontrollitava ja sobib paremini projekti keerukusega.

---

# 118. V2 avalehe moodulite järjekord

V2 avalehe moodulite järjekord on järgmine:

1. Täna tähelepanu keskmes
2. Alusta otsingut: Tooted, Teenused, Töökohad
3. Täna avastamiseks
4. Esiletõstetud tooted sinu lähedal
5. Esiletõstetud teenused sinu lähedal
6. Daily Discovery hiljem

Põhimõte:

Kõigepealt tekitame huvi.

Seejärel kasutaja valib suuna.

Siis näitame kasulikke avastusi.

---

# 119. Avalehe liikumine ja vaheldumine

Avaleht peaks tunduma elav, aga mitte närviline.

Me ei tee pidevalt automaatselt liikuvat karusselli.

Põhjused:

- see võib tunduda reklaamina
- see võib kasutajat häirida
- mobiilis võib see olla ebamugav
- tekst võib liikuda enne, kui kasutaja jõuab lugeda
- ligipääsetavuse mõttes on pidev liikumine halb

Parem lahendus:

- kasutaja saab horisontaalseid plokke ise kerida
- sisu võib muutuda, kui kasutaja tuleb hiljem esilehele tagasi
- järjekord võib vahelduda sessioonide vahel
- Today's Story võib vahetuda rahulikult riigi ja maailma loogikaga
- nähtav sisu ei tohiks muutuda siis, kui kasutaja seda parajasti loeb või sellega suhtleb

Selqiro peaks tunduma elus, mitte lärmakas.

---

# 120. Esilehe esiletõstmiste õiglus

Esilehe esiletõstetud sisu peab vahelduma õiglaselt ja asjakohaselt.

Arvesse tuleb võtta:

- asukoht
- rubriigi sobivus
- makstud nähtavuse reeglid
- värskus
- kasutaja kontekst
- näitamiste õiglus
- usaldus ja moderatsiooni staatus

Me ei kasuta lihtsalt juhuslikku järjekorda, kui see muudab nähtavuse ebaõiglaseks.

Esilehe discovery peab jääma kasutajale kasulikuks.

---

# 121. Product Discovery vaikimisi järjestus

Toodete ja teenuste otsingus peab Selqiro vaikimisi jääma local-first loogikale.

Vaikimisi järjestus ei ole "Uuemad ees".

Vaikimisi järjestus on:

Sinu lähedal

See ei tähenda ainult kõige lühemat kaugust.

See tähendab tarka järjestust, mis arvestab:

- kaugust
- otsingu sobivust
- kuulutuse värskust
- kuulutuse kvaliteeti
- müüja või profiili usaldussignaale
- rubriigi sobivust

Selqiro alustab kasutaja valitud asukohast ja laiendab ringi automaatselt, kui lähedal olevaid tulemusi jääb väheks.

---

# 122. Asukoha muutmine

Vanas versioonis saab muuta asukohta, linna või riiki.

See võimalus peab arhitektuuris alles jääma.

Launchis ei peaks seda liiga suurelt esile tõstma, et kasutaja ei peaks kohe mõtlema paljude valikute peale.

Lihtne nähtav lahendus:

Minu lähedal: Paide

või

Minu lähedal
Paide
Muuda

Kui kasutaja soovib, saab ta hiljem muuta linna või riiki.

---

# 123. Global otsing

Global otsing peab olema eraldi mõiste.

Local otsingus on kõige tähtsam:

- lähedus
- sobivus
- kasutaja piirkond

Global otsingus ei ole kaugus alati kõige mõistlikum järjestuse alus.

Näiteks kasutaja võib soovida otsida toodet kindlast riigist, isegi kui see ei ole talle füüsiliselt lähim.

Global otsingus võib olulisem olla:

- riik
- sobivus
- hind
- usaldus
- värskus
- originaalvaluuta
- tarne või ekspordi võimalus tulevikus

Teenused jäävad Launchis local-first loogikale.

Global sobib rohkem toodetele, brändidele, tootenäidistele ja tulevikus Knowledge sisule.

---

# 124. Asukoha privaatsus ja kaugus sinust

Selqiro on local-first platvorm, seega kaugus kasutajast on oluline.

Samas ei tohiks eraisikust või väikemüüjast müüjat suunata avaldama täpset kodust aadressi.

Eraisiku või lihtsa müüja puhul on soovitatav näidata:

- linn
- piirkond
- ligikaudne kaugus

Näide:

Paide piirkond · umbes 12 km sinust

Või:

Paide piirkond, Eesti
umbes 12 km sinust

Detailvaates võib lisada rahuliku selgituse:

Asukoht on ligikaudne. Täpne koht lepitakse kokku müüjaga.

---

# 125. Ettevõtte asukoht

Ettevõte võib soovi korral näidata täpset aadressi.

See sobib näiteks:

- poele
- töökojale
- kontorile
- teeninduspunktile
- avalikule äriaadressile

Näide:

Paide, Kesk 12 · 3.2 km sinust

Aga ka ettevõte võib valida ainult teeninduspiirkonna, kui täpne aadress ei ole vajalik.

---

# 126. Kuulutuse loomisel asukoha soovitus

Kuulutuse lisamisel võiks Selqiro eraisikule öelda:

Privaatsuse huvides lisa linn või piirkond, mitte täpne kodune aadress.

Ettevõttele võib öelda:

Kui soovid, lisa avalik äriaadress, et kliendid leiaksid sind lihtsamalt.

Põhimõte:

Selqiro aitab leida lähedal olevaid võimalusi, aga ei sunni erakasutajat täpset asukohta avaldama.

---

# 127. Avaliku profiili moodulite paigutus

Avalikus profiilis kasutame desktopis kahe veeru loogikat.

Vasakul põhisisu:

- Kiire teade
- Tootenäidised
- Müügis praegu
- Pakutavad teenused

Paremal toetav info:

- teave profiili kohta
- asukoht
- viimased uuendused

See teeb lehe visuaalselt paremini täidetuks ja hoiab põhilise sisu selgelt vasakul.

Kiire teade ja Uuendused on sama süsteemi kaks vaadet.

Kiire teade on aktiivne oluline teade üleval.

Paremal Uuenduste plokis on varasemad või viimased teated.

Mobiilis võivad need plokid minna üksteise alla.

---

# 128. V2 ülemine riba: identiteet ja logi välja

V2 ülemisel real peab kasutajal olema alati selge ligipääs kontoga seotud tegevustele.

Kui kasutaja on sisse logitud, peaks üleval olema:

- Sõnumid
- Minu ala
- Tegutsen kui: aktiivne identiteet
- Logi välja

Sisse logimise e-mail ei pea kogu aeg nähtav olema.

Olulisem on aktiivne identiteet, sest Selqiros tegutseb kasutaja identiteedi alt.

E-mail võiks olla nähtav:

- konto seadetes
- turvaseadetes
- tulevases konto menüüs

Kui kasutaja ei ole sisse logitud, peab üleval olema:

Logi sisse / Loo konto

Põhimõte:

Kasutaja peab alati aru saama, kelle nimel ta tegutseb ja kuidas kontost väljuda.

---

# 129. Uuendused Minu alas

Minu alas sobivad Uuendused / Viimased teated põhivoogu koos kuulutuste, teenuste ja tootenäidistega.

Avalikus profiilis võivad viimased teated olla paremal toetava infona.

Minu alas on need aga hallatav sisu.

Seetõttu on loogiline, et Minu alas on Uuendused samas haldusreas nagu:

- kuulutused
- teenused
- tootenäidised

See paigutus jääb praegu sobivaks.

---

# 130. Minu ala identiteedi visuaalne eelvaade

Minu alas peab olema visuaalselt arusaadav, millist identiteeti kasutaja haldab.

Lahendus:

- ülemises ribas väike avatar/logo aktiivse identiteedi kõrval
- Minu ala ülemises plokis kompaktne identiteedi eelvaade
- "Vaata avalikku profiili" kaardis väike avaliku profiili eelvaade

Täis avaliku profiili suurt päist Minu alasse ei kopeeri.

Põhjus:

Minu ala on haldusvaade.

Avalik profiil on see, mida teised kasutajad näevad.

Kasutaja peab aru saama, et ta haldab seda identiteeti, aga vaade ei tohi segi minna avaliku profiiliga.

E-mail ei pea olema kogu aeg nähtav.

Olulisem on aktiivne identiteet.

---

# 131. V2 teenuste skeleton

V2 teenuste leht sisaldab:

- teenuste otsing
- Minu lähedal loogika
- Kiire teade / ajutine teenindusasukoht
- esiletõstetud teenused
- teenused sinu lähedal
- teenusekaart
- teenuse detaili modal

Teenusekaart ei pea kasutajat kohe uuele lehele viima.

Klikk avab suurema detailvaate ehk modali.

Seal saab näha:

- teenuse pilti
- teenuse nime
- teenusepakkujat
- piirkonda
- kaugust
- hinda, kui see on lisatud
- kirjeldust
- lisainfot
- kontaktinuppu

Teenuse hind on vabatahtlik.

Kui hinda ei ole lisatud, ei kuvata tühja hinnavälja.

---

# 132. Ajutine teenindusasukoht teenuste lehel

Teenuste discovery peab toetama ajutist teenindusasukohta.

Näide:

Puksiirifirma tegutseb tavaliselt Järvamaal.

Ta lisab ajutise asukoha:

Gonsiori piirkond, Tallinn kuni 16:00.

Sel juhul võib teenus ilmuda Tallinnas asjakohases puksiiriotsingus.

Nähtavus sõltub:

- teenuse kategooriast
- asukohast
- ajast
- usaldusest
- esiletõstmisest, kui see on aktiivne

Ajutine asukoht ei tohi teha teenust nähtavaks ebaolulistes kohtades.

---

# 133. Asukoha ja lähedal loogika sõnastus

V2-s ei tohiks nuppudes segamini kasutada:

Minu lähedal

ja

Sinu lähedal

Parim lahendus:

Nupus:
Asukoht: Paide

Järjestuses:
Sinu lähedal

Ploki pealkirjas:
Sinu lähedal

Põhjus:

"Asukoht" on valik või seadistus.

"Sinu lähedal" kirjeldab järjestust.

"Sinu lähedal" sobib sisubloki pealkirjaks, sest see räägib kasutajale loomulikult.

See sobib paremini ka teistesse keeltesse.

Näiteks inglise keeles:

Location: Paide
Near you
Near you

Vaikimisi järjestus ei ole ainult kaugus.

See arvestab:

- kaugust
- sobivust
- värskust
- kvaliteeti
- usaldust


---

# 134. Nähtav järjestuse sõnastus

Järjestuse nähtav nimetus peaks olema:

Sinu lähedal

Mitte:

Lähedal ja sobiv

Põhjus:

"Sinu lähedal" on lühike ja kasutajale üheselt arusaadav.

"Lähedal ja sobiv" võib tekitada küsimuse, et miks portaal otsustab, mis kasutajale sobib.

Süsteem võib sisemiselt siiski arvestada:

- kaugust
- värskust
- kuulutuse kvaliteeti
- usaldussignaale
- rubriigi sobivust

Aga kasutajale nähtav sõnastus jääb lihtsaks.

Nupud:

Asukoht: Paide
Sinu lähedal

Plokid:

Sinu lähedal
Esiletõstetud tooted sinu lähedal
Teenused sinu lähedal

---

# 135. Toodete juures seotud teenused

Toodete vaates võib olla kitsas seotud teenuste riba.

Pealkiri:

Kasulikud teenused selle otsingu juurde

Näide:

Kasutaja otsib muruniidukit.

Siis võib näidata:

- aiatehnika hooldus
- murutraktori transport
- varuosad ja nõustamine
- remont

Selles ribas näitame ainult teenuseid, mis on:

- tootega või otsinguga seotud
- esiletõstetud
- kasutajale päriselt kasulikud

Kui tootega haakuvaid esiletõstetud teenuseid ei ole, siis seda riba ei näita.

Teenusepakkujale annab see lisaväärtust, sest esiletõstmine võib tuua nähtavust ka seotud toodete otsingus.

---

# 136. Seotud teenuste asukoha loogika

Seotud teenuste kuvamisel eelistame lähedal olevaid teenuseid.

Kui lähedal ei ole sobivat esiletõstetud teenust, võib näidata kaugemal olevat teenust, kui see haakub tootega väga hästi.

Oluline reegel:

Makstud esiletõstmine ei tohi asendada asjakohasust.

Kui kasutaja otsib muruniidukit, ei näita me seal puksiiri ainult sellepärast, et puksiir on esiletõstetud.

Teenuse sobivus tootega on kohustuslik.

---

# 137. V2 teenuste lehe järjestus

V2 teenuste lehe järjestus on:

1. kompaktne otsing ja asukoha valik
2. esiletõstetud teenused sinu lähedal
3. kiired teated / ajutised teenindusasukohad
4. tavalised teenused sinu lähedal

Põhjus:

- otsing on kohe nähtav
- esiletõstetud teenused saavad rohkem väärtust
- kiired teated on kontekstuaalsed ja kasulikud
- tavalised tulemused jäävad selgelt alla

Otsing mõjutab kõiki kolme osa:

- esiletõstetud teenused
- kiired teated
- tavalised tulemused

Näide:

Kasutaja otsib juuksurit.

Selqiro näitab:

- esiletõstetud juuksurid lähedal
- juuksurite kiired teated või vabad ajad
- kõik sobivad juuksurid lähedal

Kui täpset esiletõstetud teenust ei ole, võib näidata lähedast seotud kategooriat ainult siis, kui see on kasutajale päriselt kasulik.

Makstud nähtavus ei tohi asendada asjakohasust.

---

# 138. Toodete otsingu paigutus

Toodete otsingukast ja filtrid peaksid olema samas ülemises plokis nagu teenuste lehel.

Järjekord:

1. lehe pealkiri ja asukoha info
2. kompaktne otsing / hind / asukoht / filtrid / järjestus
3. esiletõstetud tooted
4. kasulikud seotud teenused
5. tavalised tooted

Põhjus:

Toodete ja teenuste discovery peaks kasutajale tunduma sama loogikaga.

Kasutaja õpib ühe mustri ära ja saab seda kasutada nii toodete kui teenuste puhul.


---

# 139. V2 Energy skeleton

V2 Energy vaade sisaldab:

- Energy walleti ülevaade
- Energy paketid
- puuduv Energy ja jätkamise näide
- reserveeritud Energy näide
- Energy ajalugu
- turvalise makse selgitus
- arvelduse ja receipt’i koht
- admini adjustmenti põhimõtte selgitus

See on praegu UX skeleton.

Päris makseteenuse ühendus tuleb hiljem.

Makset ei tohi ühendada enne, kui wallet, ledger ja webhook loogika on valmis.

---

# 140. Energy vaate sõnastuse täpsustus

V2 Energy vaate paigutus on sobiv.

Väikesed sõnastuse otsused:

- "Puuduv Energy" plokk peab tunduma seotud konkreetse tasulise tegevusega.
- Parem pealkiri on "Kui Energy’t jääb puudu".
- Reserveeritud Energy plokki näidatakse siis, kui kasutajal on aktiivne ülevaatust ootav tegevus.
- Kasutajale nähtavas Energy vaates ei kasuta sõna "Admin adjustment".
- Parem sõnastus on "Selqiro tugi", "Parandused" või "Preemiad".

Kasutaja peab aru saama:

- Energy pakette saab osta tavaliselt Energy lehelt.
- Puuduv Energy ilmub siis, kui ta jätkab konkreetset tasulist tegevust.
- Reserveeritud Energy ilmub siis, kui tegevus ootab ülevaatust.
- Kui Selqiro tugi lisab Energy’t, on see nähtav Energy ajaloos.

---

# 141. Tervitus Energy uuele liitujale

Uuele Selqiro kasutajale võiks anda kingitusena väikese koguse Energy’t.

Nimetus:

Tervitus Energy

Eesmärk:

kasutaja saab proovida Selqiro tasulisi lisavõimalusi enne, kui ta Energy’t ostab.

Näiteks:

- kuulutuse esiletõstmine
- teenuse esiletõstmine
- väiksem discovery nähtavus
- tulevikus mõni muu Energy põhine lisavõimalus

Soovitus Launchiks:

100 Energy

Täpne kogus peab olema seadistatav.

---

# 142. Tervitus Energy reeglid

Tervitus Energy ei tohi lihtsalt vaikselt saldole ilmuda.

See peab olema Energy tehing.

Tehingu tüüp:

welcome_grant

Kasutaja näeb seda Energy ajaloos.

Näide:

Tervitus Energy
Uue liituja kingitus
+100 Energy

Tervitus Energy ei ole raha.

Seda ei saa rahaks vahetada.

Seda kasutatakse Selqiro sees lisavõimaluste proovimiseks.

---

# 143. Tervitus Energy kuritarvitamise vältimine

Tervitus Energy võib tekitada kuritarvitamise riski, kui keegi loob palju kontosid.

Võimalikud kontrollid:

- üks boonus konto kohta
- e-maili kinnitus
- esimese identiteedi loomine
- tulevikus telefonikinnitus
- profiili täitmise nõue
- riigi või kampaania järgi seadistatav kogus
- pettuse jälgimine
- võimalus boonus välja lülitada

Boonus peab olema piisav, et kasutaja saab proovida Selqiro väärtust, aga mitte nii suur, et kontode massiline loomine muutub atraktiivseks.

Põhimõte:

Tervitus Energy aitab kasutajal väärtust kogeda.

Kui väärtus on nähtav, on Energy ostmine hiljem loomulikum.

---

# 144. V2 Admin skeleton

V2 Admin vaade sisaldab:

- modulaarne admin dashboard
- juhtumite järjekord
- valitud juhtumi detail
- AI esmane sorteerimine
- AI Signals korduvate probleemide jaoks
- Energy ja maksete adjustmenti põhimõte
- audit logi eelvaade
- originaaltekst + AI tõlge adminile
- "Võtan käsile" ehk juhtumi omanik

See on praegu UX skeleton.

Päris õigused, päris järjekorrad ja tundlike andmete ligipääsukontroll tulevad hiljem.

Admin route peab enne launchi olema õigustega kaitstud.

Admin ei tohi olla koht, kus saab kasutajate privaatsõnumeid niisama sirvida.

---

# 145. V2 skeleton checkpoint

V2 esimene skeleton-faas on valmis.

Olemas on järgmised V2 vaated:

- /v2
- /v2/products
- /v2/listing/[id]
- /v2/profile/[slug]
- /v2/my-area
- /v2/services
- /v2/energy
- /v2/admin

Need vaated ei ole veel päris andmetega lõplikult ühendatud.

Need on V2 puhas raam ja moodulite asetus.

---

# 146. Mis on V2 skeletonis paigas

Paigas on:

- V2 header
- aktiivne identiteet
- sõnumite ligipääs
- Minu ala ligipääs
- Logi välja nupp
- Product Discovery
- kuulutuse detail
- avalik profiil
- Minu ala
- teenuste leht
- Energy vaade
- admin dashboard
- asukoha privaatsuse põhimõte
- seotud teenuste loogika
- esiletõstmise väärtuse loogika
- Tervitus Energy
- admini case-põhine loogika

---

# 147. Mis ei ole veel tehtud

Veel ei ole tehtud:

- päris Supabase andmete ühendamine
- päris listing query
- päris profiili andmed
- päris teenuste andmed
- päris Energy ledger
- päris makseteenuse checkout
- webhook
- admini päris õigused
- päris moderatsiooni järjekorrad
- lõplik mobiilidisain
- lõplik visuaalne lihv
- täielik QA

---

# 148. Järgmine soovitus

Praegu ei lisa rohkem suuri skeleton lehti.

Järgmine mõistlik etapp on andmete ühendamine väikeste sammudega.

Soovitatud järjekord:

1. aktiivne identiteet V2 headeris
2. Product Discovery päris andmed
3. Listing Detail päris andmed
4. Avaliku profiili päris andmed
5. Minu ala päris andmed
6. Teenuste päris andmed
7. Energy ledger ja maksed
8. Admin päris andmed hiljem

Põhimõte jääb:

üks väike samm
build
test
commit
järgmine samm

---

# 149. V2 production arhitektuuri otsus

Pärast V2 skeleton checkpointi ei ühenda me kohe kõiki V2 vaateid päris andmetega.

Kõigepealt paneme paika puhta production-arhitektuuri.

Otsus:

- kasutame sama repot
- ehitame uue puhta V2 production-kihi
- vana portaal jääb tööpõhimõtte allikaks
- vana koodi suuri faile ei kopeeri otse
- V2 skeleton on UX ja moodulite paigutuse reference
- päris V2 kood peab olema puhtam ja väiksemateks mooduliteks jagatud

Eesmärk ei ole ainult midagi kiiresti tööle saada.

Eesmärk on ehitada Selqiro nii, et seda oleks võimalik hallata, parandada ja kasvatada.

---

# 150. Kvaliteet enne kiirust

Selqiro V2 eesmärk on kvaliteet.

Kui mõni funktsioon võib töökindlust vähendada, tekitada segadust või muuta koodi liiga keeruliseks, siis lükkame selle hilisemaks.

Parem on launchida vähem funktsioone, aga teha need hästi.

Esimene avalik versioon peab tõestama, et Selqiro töötab kindlalt.

---

# 151. Mida launchis ei kiirusta

Launchis ei lisa keerulist nähtamatut loogikat, kui see ei ole hädavajalik.

Näiteks ei kiirusta:

- profiili kvaliteedi järgi järjestamine
- kuulutuse kvaliteedi järgi keeruline järjestamine
- AI-põhine nähtamatu sisusortimine
- AI privaatsõnumites
- keeruline reputatsioonisüsteem
- automaatne pettuseotsustaja
- mitme juhi live service tracking

Arhitektuur võib neid tulevikus toetada.

Aga esimene eesmärk on, et olemasolev põhifunktsionaalsus töötaks tõrgeteta.

---

# 152. V2 koodi ehitamise reegel

Iga päris V2 funktsioon peab olema jagatud loogilisteks osadeks.

Soovitud kihid:

- data / API
- entity types
- feature logic
- UI components
- route composition

Ei tee enam nii, et üks suur page.tsx sisaldab kõike.

Route peab olema väike.

Andmepäringud ei tohiks olla visuaalsetes komponentides laiali.

See teeb koodi loetavamaks ja tulevikus lihtsamini hallatavaks.

---

# 153. Lihtne ja töökindel launch

Launchi eesmärk:

- autentimine töötab
- aktiivne identiteet töötab
- kuulutused töötavad
- kuulutuse detail töötab
- profiil töötab
- Minu ala töötab
- sõnumid töötavad
- teenused töötavad
- Energy ledger töötab
- makse kinnitus töötab
- admini minimaalne moderatsioon töötab

Alles siis lisame keerulisemaid asju.

Põhimõte:

vähem, aga kindlamalt.

---

# 154. AI pildi tuvastus ja kategooria soovitus

AI pildi tuvastus ja kategooria soovitus kuulub V2 Launchi.

See on oluline funktsioon, sest aitab kasutajal kuulutust või teenust kiiremini lisada.

Põhimõte:

AI aitab.

Kasutaja kinnitab.

AI ei tee lõplikku otsust kasutaja eest.

---

# 155. AI toote kuulutuse lisamisel

Toote kuulutuse puhul töövoog:

1. kasutaja lisab pildi
2. AI tuvastab objekti
3. AI pakub kategooriat ja alamkategooriat
4. AI võib pakkuda pealkirja
5. AI võib pakkuda brändi või mudelit, kui on kindel
6. kasutaja kinnitab või muudab
7. alles siis salvestatakse kuulutus

Kui AI eksib või ei ole kindel, saab kasutaja kategooria käsitsi valida.

Käsitsi kategooria valik peab alati alles jääma.

---

# 156. AI teenuse lisamisel

Teenuse puhul saab kasutada sama põhimõtet, aga AI peab töötama teenuse režiimis.

Teenuse kategooriat ei tohiks valida ainult pildi põhjal.

Teenuse puhul arvestame:

- pilti
- teenuse pealkirja
- lühikirjeldust
- aktiivset identiteeti

Näide:

Puksiirauto pilt toote režiimis võib tähendada sõidukit.

Puksiirauto pilt teenuse režiimis tähendab pigem puksiiriteenust.

Seetõttu peab AI teadma, kas kasutaja lisab toodet või teenust.

---

# 157. AI kategooria mapping

AI ei tohi vabalt leiutada kategooriate nimesid.

AI peab valima olemasoleva kategooriapuu väärtuste seast.

Töövoog:

AI vastus
↓
normaliseerimine
↓
alias mapping
↓
kontroll kategooriapuust
↓
kui ei sobi, fallback
↓
kasutaja kinnitab või muudab

See teeb süsteemi stabiilsemaks.

---

# 158. AI õpib hiljem parandustest

Tulevikus võib Selqiro salvestada AI soovituse ja kasutaja lõpliku valiku.

Näide:

AI soovitas:
vehicles > accessories

Kasutaja valis:
vehicles > riding_gear

Kui sama parandus kordub palju, saab sellest teha uue alias’e või prompt hint’i.

Launchis ei pea see automaatselt süsteemi muutma.

Alguses võib koguda andmeid ja hiljem teha parandusi kontrollitult.

---

# 159. V2 production kaustastruktuuri algus

V2 production-koodi jaoks alustame puhta src/ struktuuriga.

Alguses:

- src/shared/supabase
- src/shared/auth
- src/entities/identity
- src/features/v2-shell

Eesmärk:

enne päris andmete ühendamist luua puhas koht, kuhu V2 production-loogika hakkab minema.

Vana SiteHeaderi koodi ei kopeeri otse.

Vana kood on tööpõhimõtte allikas.

Uus V2 production-kood peab olema väiksemateks osadeks jagatud.

Esimene päris entity:

identity

Esimene päris feature:

v2-shell

Järgmine samm:

aktiivse identiteedi moodul ja V2 headeri ühendamine selle kaudu.

---

# 160. Esimene V2 production andmemoodul: aktiivne identiteet

Esimene päris V2 production andmemoodul on aktiivne identiteet ülemises ribas.

Loodud loogika:

- getMyIdentities
- getActiveIdentity
- setActiveIdentity
- V2IdentityBadge
- V2AccountActions

Vana SiteHeaderi koodi ei kopeeritud otse.

Aktiivse identiteedi laadimine on viidud identity entity moodulisse.

V2Shell kasutab nüüd eraldi V2AccountActions komponenti.

E-mail ei ole ülemises ribas pidevalt nähtav.

Aktiivne identiteet on nähtav.

See on näide, kuidas edaspidi V2 production mooduleid ehitame.

---

# 161. Listing entity production vundament

V2 production-koodi jaoks alustasime listing entity mooduliga.

Loodud:

- ProductListingCard
- ProductListingDetail
- getProductListings
- getListingById
- piltide sortimise ja primary image loogika
- hinna vormindus
- kauguse vormindus
- asukoha vormindus
- mapperid

Vana marketplace'i koodi kasutame ainult tööpõhimõtte allikana.

Supabase ja RPC päringud ei lähe otse UI komponentidesse.

Järgmine samm on ühendada /v2/products getProductListings mooduliga nii, et UI jääb puhas.

---

# 162. Product Discovery esimene päris andmeühendus

V2 Product Discovery tavaliste tulemuste plokk hakkab kasutama listing entity API-t.

Lisatud:

- useProductDiscoveryListings
- ProductListingCard
- ProductResultsSection

Oluline:

UI komponent ei tee otse Supabase päringut.

Töövoog:

ProductResultsSection
↓
useProductDiscoveryListings
↓
getProductListings
↓
listing entity API
↓
Supabase / RPC

Praegu ühendame ainult tavalised tulemused.

Esiletõstetud tooted, seotud teenused, filtrite mõju ja automaatne juurde laadimine jäävad järgmisteks sammudeks.

---

# 163. Listing Detail esimene päris andmeühendus

V2 kuulutuse detailvaade kasutab nüüd listing entity API-t.

Lisatud:

- useListingDetail
- ListingDetailPage

Route /v2/listing/[id] annab kuulutuse id edasi feature komponendile.

getListingById rikastab võimalusel müüja nime ja slug’i identity_profiles tabelist.

Oluline:

UI ei tee otse Supabase päringut.

Töövoog:

ListingDetailPage
↓
useListingDetail
↓
getListingById
↓
listing entity API
↓
Supabase

Hiljem lisame:

- päris kontaktitegevuse
- salvestamise
- seotud esiletõstetud kuulutused
- seotud teenused
- tõlked
- täpsema asukoha privaatsusmudeli

---

# 164. Listing detail andmete väike lihv

Pärast V2 kuulutuse detailvaate pärisandmetega ühendamist parandame kaks asja:

- numbriline hind peab kuvama valuutaga, näiteks "99 000 €"
- kui detailvaate otsepäring ei anna müüja nime, rikastame seda identity_profiles või profiles kaudu

See loogika jääb listing entity kihti.

UI komponent ei hakka ise müüja andmeid ega hinna vormindust otsustama.

---

# 165. Müüja logo kuulutuse detailvaates

V2 kuulutuse detailvaates toetame müüja logo või avatari.

Loogika:

- listing entity sisaldab sellerAvatarUrl välja
- getListingById rikastab selle identity_profiles.avatar_url kaudu, kui võimalik
- UI ei tee ise eraldi müüja logo päringut
- kui logo puudub, näitame müüja nime esimest tähte

See hoiab andmeloogika listing entity kihis ja UI jääb puhtaks.

---

# 166. Product Discovery ja kuulutuse detaili müüja ühtlustus

Tekkis olukord, kus Product Discovery kaardil oli müüja üks, aga kuulutuse detailvaates teine.

Põhjus:

- Product Discovery kasutas marketplace RPC müüja välju
- kuulutuse detail kasutas otse listings tabelit ja kukkus legacy profiles fallback’i peale

Parandus:

Kuulutuse detail võtab võimalusel marketplace snapshot’i müüja info.

Seejärel rikastab ta müüja logo ja nime identity_profiles kaudu.

Legacy profiles fallback tuleb alles viimasena.

Nii näitab Product Discovery kaart ja detailvaade sama müüja identiteeti.

Hiljem oleks parem teha eraldi RPC:

get_marketplace_listing_by_id

Siis ei pea detailvaade marketplace list snapshot’i kasutama.

---

# 167. Müüja logo avaliku profiili RPC kaudu

Kui V2 kuulutuse detailvaates on olemas seller_slug, kasutame müüja logo ja avaliku profiili info leidmiseks get_store_by_slug RPC-d.

Järjekord:

1. marketplace snapshot
2. get_store_by_slug seller_slug järgi
3. identity_profiles slug järgi
4. identity_profiles identity_id järgi
5. legacy profiles fallback

Põhjus:

Vana avaliku poe/profiili loogika kasutab get_store_by_slug RPC-d ja sealt tuleb avaliku profiili avatar_url.

Nii on kuulutuse detailvaate müüja info kooskõlas avaliku profiili andmetega.

---

# 168. Avaliku profiili esimene päris andmeühendus

V2 avalik profiil /v2/profile/[slug] kasutab nüüd profile entity API-t.

Lisatud:

- getPublicProfileBySlug
- usePublicProfile
- PublicProfilePage

Kasutame olemasolevat get_store_by_slug RPC-d.

Päris andmetest kuvatakse nüüd:

- profiili nimi
- avatar/logo
- kaanepilt
- bio/kirjeldus
- asukoha label
- identiteedi tüüp

Veel skeletonina jäävad:

- tootenäidised
- kuulutused
- teenused
- uuendused

See on väike ja kontrollitud andmeühendus.

---

# 169. Avaliku profiili "Müügis praegu" päris andmed

V2 avaliku profiili "Müügis praegu" plokk kasutab nüüd päris kuulutusi.

Lisatud:

- getListingsBySeller
- usePublicProfileListings
- PublicProfileListingsSection

Loogika:

- avalik profiil annab identityId või legacyUserId
- listing entity laeb selle müüja aktiivsed kuulutused
- kuvatakse ainult active kuulutused
- aegunud kuulutusi avalikus vaates ei näidata
- UI-l on loading, error, empty ja success seisud

Supabase päring jääb listing entity kihti.

Avaliku profiili UI ei tee otse Supabase päringut.

Veel skeletonina jäävad:

- tootenäidised
- teenused
- uuendused

---

# 170. Avaliku profiili horisontaalse scrolli piiramine

Avaliku profiili horisontaalsed kaardiread ei tohi kogu lehte külgsuunas liigutada.

Parandus:

- põhigrid kasutab minmax(0, 1fr)
- vasak põhiveerg kasutab min-w-0
- horisontaalne kaardirida on eraldi overflow-x-auto konteineris
- kaardid on kindla laiusega flex-none
- mooduli section võib kasutada overflow-hidden

Põhimõte:

kuulutuste rida võib olla horisontaalselt scrollitav, aga kogu leht ei tohi kaasa liikuda.

---

# 171. Minu ala "Sinu kuulutused" päris andmed

V2 Minu ala "Sinu kuulutused" plokk kasutab nüüd päris aktiivse identiteedi kuulutusi.

Lisatud:

- getMyIdentityListings
- useMyAreaListings
- MyAreaListingsSection

Kasutame olemasolevat get_my_identity_listings RPC-d, aga mitte otse UI komponendis.

Töövoog:

MyAreaListingsSection
↓
useMyAreaListings
↓
getMyIdentityListings
↓
listing entity API
↓
Supabase RPC

Praegu on ühendatud ainult ülevaate plokk.

Hiljem lisame:

- kuulutuse muutmine
- piltide muutmine
- staatuse muutmine
- kustutamine / taastamine
- store kategooria määramine
- pagination / laadi juurde

---

# 172. Minu ala kuulutuste rea joondus

Minu ala "Sinu kuulutused" ridades peavad hind, staatus ja tegevused olema joondatud.

Desktopis kasutame veerge:

- kuulutuse info
- hind
- staatus
- tegevused

Põhjus:

Kui pealkirjad on erineva pikkusega, ei tohi hind ja "Aktiivne" märk liikuda eri kohtadesse.

Mobiilis võib rida loomulikult stackida.

---

# 173. Poolikud tegevused ei tohi näida töötavat

V2-s ei tohiks näidata poolikut funktsiooni täiesti aktiivse nupuna.

Kui tegevus ei ole veel valmis, peab see olema:

- disabled
- või selgelt märgitud kui "hiljem"

Näide Minu ala kuulutustes:

- "Vaata" töötab ja avab kuulutuse detaili
- "Muuda" ei ole veel valmis, seega kuvame "Muuda hiljem"

Põhimõte:

kasutaja ei tohi vajutada nuppu, mis näeb töötav välja, aga ei tee midagi.

---

# 174. V2 kuulutuse muutmise plaan

Kuulutuse muutmine on tundlikum kui vaatamine, sest see muudab päris avalikku sisu.

Seetõttu ei tee me seda ühe suure sammuna.

V2 edit route:

/v2/my-area/listings/[id]/edit

Plaan:

1. edit route skeleton ja omaniku kontroll
2. põhiandmete muutmine
3. asukoha muutmine
4. kategooria ja detailide muutmine
5. poe/profiili kategooria määramine
6. piltide haldus
7. AI kategooria assist

Vana My Page edit-koodi ei kopeeri otse.

Kasutame vana koodi tööpõhimõtte allikana, aga ehitame V2 jaoks väiksemateks mooduliteks.

---

# 175. Kuulutuse muutmise kvaliteedireegel

Kui mingi edit-funktsioon ei ole valmis, ei näita seda aktiivse nupuna.

Näiteks:

- "Muuda hiljem"
- "Piltide muutmine hiljem"
- "AI soovitus hiljem"

Kasutaja ei tohi arvata, et nupp töötab, kui see tegelikult veel ei tööta.

---

# 176. Esimene edit implementation samm

Esimene koodisamm ei ole veel salvestamine.

Esimene samm on:

- /v2/my-area/listings/[id]/edit route
- getEditableListingById
- useEditableListing
- read-only ListingEditPage
- owner check
- loading/error/empty state

Alles pärast seda lisame salvestamise.

---

# 177. V2 kuulutuse muutmise esimene route

Loodud on V2 edit route:

/v2/my-area/listings/[id]/edit

Praegu see ei salvesta midagi.

See teeb:

- laadib kuulutuse
- kontrollib sisselogimist
- kontrollib aktiivset identiteeti / omanikku
- näitab read-only edit vaadet
- näitab olemasolevaid pilte
- näitab põhiandmeid
- näitab detaile
- salvestamise nupp on disabled
- piltide muutmine on disabled

See on ohutu esimene samm.

Järgmine etapp:

põhiandmete salvestamine.

---

# 178. V2 kuulutuse muutmise põhiandmete salvestus

V2 edit-vaates töötab nüüd põhiandmete muutmine ja salvestamine.

Muudetavad väljad:

- pealkiri
- kirjeldus
- hind
- seisukord
- staatus

Veel ei muuda:

- pilte
- kategooriat
- asukohta
- detailvälju
- AI soovitusi

Lisatud moodulid:

- buildListingSearchText
- updateListingBasics
- useListingBasicsForm

UI näitab nüüd:

- kas on muudatusi
- salvestamise olekut
- salvestatud kinnitust
- veateadet

See on esimene turvaline edit-funktsioon.

---

# 179. V2 edit-vaate aegumise kuupäev loetavaks

Kuulutuse edit-vaates kuvame aegumise kuupäeva nüüd inimesele loetaval kujul.

Varem oli näide:

2026-09-18T19:56:28.089+00:00

Nüüd kuvatakse see lühikese kuupäeva ja kellaajana.

See on ainult kuvamise parandus, mitte andmemudeli muutus.

---

# 180. Minu ala kuulutuste rea tegevuste paigutus

Minu ala kuulutuste reas eemaldasime eraldi "Vaata" nupu.

Kuulutuse pilt ja tekstiosa avavad avaliku kuulutuse vaate.

Paremas veerus on nüüd:

- staatus
- Muuda

See annab kuulutuse pealkirjale ja infole rohkem ruumi.

---

# 181. V2 kuulutuse detailvaate inactive omanikuvaade

Otsustasime V2 nähtavuse reegli:

- avalik profiil näitab ainult active ja mitte aegunud kuulutusi
- Minu ala näitab active, paused ja sold kuulutusi
- omanik saab enda paused/sold kuulutust detailvaates avada
- avalik kasutaja ei näe paused/sold kuulutust tavapärase aktiivse kuulutusena

Parandatud on ka paused/sold omanikuvaate müüja fallback:

- kui marketplace snapshot puudub, kasutatakse aktiivse identiteedi profiili
- paused/sold kuulutus ei kuku enam vale legacy müüja peale

---

# 182. V2 edit-vaatest staatuse muutmine eemaldatud

Kuulutuse staatuse muutmine toimub nüüd Minu ala kuulutuste nimekirjas.

Edit-vaade ei muuda enam status välja.

Edit-vaates jäävad põhiandmete muutmiseks:

- pealkiri
- hind
- seisukord
- kirjeldus

Põhjus:

- active / paused / sold on haldustegevus
- My Area on haldusvaade
- edit-vaade on kuulutuse sisu muutmiseks
- edit-save ei tohi kogemata My Area staatust üle kirjutada

---

# 183. V2 edit-vaates põhipildi valimine

V2 kuulutuse edit-vaates saab nüüd valida, milline olemasolev pilt on esimene/põhipilt.

Probleem:

- kliendist otse listing_images tabeli uuendamine ei olnud töökindel
- RLS või tabeli õigused lubasid lugeda, aga mitte piisavalt kindlalt uuendada
- listings.image fallback võis muutuda, kuid listing_images järjekord jäi samaks

Lahendus:

- põhipildi muutmine toimub Supabase RPC kaudu
- RPC kontrollib, kas kasutaja on kuulutuse omanik
- valitud pilt saab is_primary = true ja sort_order = 0
- ülejäänud pildid saavad is_primary = false ja uue sort_order väärtuse
- listings.image fallback uuendatakse pärast listing_images järjekorra muutmist

See on esimene turvaline osa V2 pildihaldusest.

Veel hiljem:

- uue pildi üleslaadimine
- pildi kustutamine
- piltide täielik järjekorra muutmine

---

# 184. V2 edit-vaates pildi kustutamine

V2 kuulutuse edit-vaates saab nüüd olemasolevat pilti kustutada.

Loogika:

- kustutamine toimub Supabase RPC kaudu
- RPC kontrollib, kas kasutaja on kuulutuse omanik
- viimast pilti ei saa kustutada
- kui kustutatakse primary pilt, saab järgmine pilt automaatselt primary pildiks
- piltide sort_order väärtused korrastatakse uuesti
- listings.image fallback uuendatakse uue esimese pildi järgi
- storage cleanup käivitub alles pärast DB kustutuse õnnestumist

Testitud olukorrad:

- mitte-primary pildi kustutamine
- primary pildi kustutamine
- viimase pildi kustutamise keelamine
- vaadete kooskõla edit, Minu ala, products ja detailvaates

Uue pildi üleslaadimine tuleb eraldi järgmises etapis.

---

# 186. V2 pildihalduse UI kompaktsemaks

V2 kuulutuse edit-vaates tõstsime pilditegevused iga pildi alla.

Varem olid eraldi pikad read:

- Tee pilt X esimeseks
- Kustuta pilt X

10 pildiga muutus see liiga müraseks.

Nüüd on iga thumbnail oma väike kaart:

- ✓ Esimene või Esimeseks
- Kustuta
- kui alles on ainult üks pilt, näitab “Viimane pilt”

See teeb pildihalduse arusaadavamaks ja hoiab UI kompaktse.

---

# 188. V2 pildi upload input ja kaardipiltide fookus

Parandasime V2 edit-vaate pildi lisamise.

Probleem:

- file input tühjendati enne, kui upload handler valitud failid kindlalt ära luges
- tulemuseks oli olukord, kus kasutaja valis pildi, aga upload ei käivitunud

Parandus:

- FileList kopeeritakse kohe tavaliseks array'ks
- alles siis tühjendatakse input value
- mitme pildi upload jääb järjestikuseks ja kasutab olemasolevat uploadListingImage API-t

Lisaks häälestasime pildikaartide kuvamist:

- Minu ala kuulutuse pisipilt sai laiema kuvasuhte
- toote kaartide pildifookus nihkus veidi ülespoole
- eesmärk on vältida sõidukite ülemise osa liigset äralõikamist

---

# 189. V2 detailvaate pisipildid mitmele reale

Parandasime V2 kuulutuse detailvaate pildigalerii.

Põhjus:

- V2 route kasutas wrapperit components/v2/listing/V2ListingDetailPage.tsx
- detaili feature-komponent oli endiselt vana loogikaga
- pisipildid olid tavalised img elemendid ühe flex reana
- pildile vajutamine ei saanud suurt pilti muuta

Parandus:

- V2 wrapper kasutab nüüd feature ListingDetailPage komponenti
- ListingDetailPage asendatud klikitava galeriiga
- thumbnailid on responsive gridis ja lähevad mitmele reale
- thumbnail on button ja muudab suure pildi
- lisatud eelmine/järgmine pilt nupud
- layout kasutab minmax/min-w-0 kaitset

Piltide järjekorra allikas jääb listing_images: is_primary ja sort_order.

---

# 190. V2 detailvaate galerii nooled ilmuvad uuesti liikumisel

Täpsustasime V2 kuulutuse detailvaate galerii nooleloogikat.

Probleem:

- nooled kadusid 3 sekundi järel
- hiire liigutamine suure pildi peal ei toonud nooli tagasi

Parandus:

- kui nooled on peidus, lisatakse suure pildi peale nähtamatu overlay
- overlay püüab mouse/pointer/touch/focus tegevuse kinni
- kasutaja tegevus teeb nooled uuesti nähtavaks
- kui nooled on nähtaval, on overlay eemaldatud ja noolenupud klikitavad

See hoiab pildi puhta, aga võimaldab juhtelemendid kohe tagasi tuua.

---

# 191. V2 detailvaate galerii mobiili swipe

Lisatud V2 kuulutuse detailvaate galeriile mobiili swipe tugi.

Käitumine:

- vasakule swipe näitab järgmist pilti
- paremale swipe näitab eelmist pilti
- tavaline puudutus toob nooled tagasi nähtavale
- vertikaalne scroll ei tohiks pilti vahetada, sest kontrollime ka Y-liikumist
- pisipildile vajutus töötab edasi

See teeb galerii kasutatavaks ka mobiilis ilma, et peaks tingimata väikeseid noolenuppe vajutama.

---

# 192. V2 detailvaate mobiilgalerii touch ja scroll

Parandasime V2 kuulutuse detailvaate mobiilgalerii käitumist.

Probleem:

- vertikaalne scroll töötas
- aga kui nooled kadusid, siis mobiilis ei tulnud nooled tagasi
- vasak/parem swipe ei vahetanud pilti

Parandus:

- peidetud noolte ajal jääb suure pildi peale nähtamatu overlay
- overlay on olemas ka mobiilis
- overlay kasutab touch-action: pan-y, et vertikaalne scroll jääks lubatuks
- pointer down/up mõõdab horisontaalset liikumist
- vasakule swipe näitab järgmist pilti
- paremale swipe näitab eelmist pilti
- tap või hiire liikumine toob nooled tagasi

Desktopis jääb hover/reveal loogika alles.

---

# 193. V2 detailvaate pisipildid horisontaalseks ribaks

Muutsime V2 kuulutuse detailvaate pildigalerii tagasi vana versiooni loogikale lähemale.

Põhjus:

- mitmerealine thumbnail-grid võttis mobiilis liiga palju ruumi
- vana versiooni horisontaalselt scrollitav pisipildiriba oli kompaktsem
- desktopis ja mobiilis on üks scrollitav pisipildiriba lihtsam ja tuttavam

Käitumine:

- suur pilt jääb üleval
- väikesed pildid on suure pildi all horisontaalses scrollitavas reas
- väike pilt on klikitav ja vahetab suure pildi
- nooltega saab endiselt pilte vahetada
- nooled peituvad automaatselt
- mobiilis pildi pealt vertikaalne scroll töötab edasi
- mobiilis väikeste piltide rida on näpuga vasakule/paremale scrollitav

Piltide järjekorra allikas jääb listing_images: is_primary ja sort_order.

---

# 194. V2 detailvaate suure pildi lightbox

Lisatud V2 kuulutuse detailvaatele suure pildi vaade.

Käitumine:

- suurele pildile vajutades avaneb pilt tumedal taustal suuremalt
- X sulgeb suure pildi vaate
- taustale vajutamine sulgeb suure pildi vaate
- lightbox vaates saab noolega liikuda eelmise/järgmise pildi juurde
- tavalise galerii nooled ja pisipiltide horisontaalne riba töötavad edasi

Oluline:

- swipe ei ava kogemata lightboxi
- piltide järjekorra allikas jääb listing_images: is_primary ja sort_order

---

# 196. V2 edit-vaate pildi eelvaade ja badge'id

Parandasime V2 kuulutuse edit-vaate pildiplokki.

Muudatused:

- suur eelvaade kasutab object-contain loogikat
- edit-vaates eelistame võimalusel original_url pilti
- eesmärk on vältida pildi ülemise osa äralõikamist
- väikestelt piltidelt eemaldati numbrimärgid nagu “Pilt 2”
- alles jääb ainult esimese pildi “✓ Esimene” märgis
- Esimeseks ja Kustuta tegevused jäävad pildi alla alles

Avaliku detailvaate pildigalerii jäi muutmata.

---

# 193. V2 toodete mobiilkaardi pildiproportsioon

Otsustasime mitte muuta V2 kuulutuse detailvaate galeriiloogikat.

Põhjus:

- detailvaates peab jääma alles senine suure pildi avamise ja piltide sirvimise loogika
- vana detailvaate pildiloogika on desktopis parem
- mobiilis ei olnud vaja kogu detailgaleriid ümber teha

Muutsime ainult V2 toodete vaate mobiilset pildiproportsiooni:

- kaardipilt on mobiilis rohkem 4:3
- eesmärk on näidata objekti terviklikumalt
- pilt ei tohiks sõidukit/eset nii palju ära lõigata
- pildile ja tekstile vajutamine avab kuulutuse edasi

Detailvaate piltide järjekorra allikas jääb listing_images: is_primary ja sort_order.

---

# 194. V2 detailpilt toote kaardiga sama loogika järgi

Muutsime V2 kuulutuse detailvaate suure pildi kuvamist.

Põhjus:

- tooted vaates on auto/pilt paremini tervikuna nähtav
- detailvaates võis suur pilt object-cover tõttu servad ära lõigata
- mobiilis võiks detailpildi suurus olla toote kaardiga sarnasem

Parandus:

- detailvaate suur pilt kasutab 4/3 kuvasuhet
- object-cover asemel kasutame object-contain
- pildile lisatud hele taust, et kogu pilt oleks nähtav
- väikeste piltide horisontaalne riba jäi samaks
- piltide järjekorra allikas jääb listing_images: is_primary ja sort_order

See teeb avatud kuulutuse pildi mobiilis rahulikumaks ja sarnasemaks tooted vaate kaardiga.

---

# 194. V2 lightbox pildi swipe ja noolede peitumine

Parandasime ainult avatud suure pildi lightbox vaadet.

Tavaline kuulutuse detailvaate pildiosa jäi muutmata:
- suur pilt üleval
- väikesed pildid all
- väikesed pildid vahetavad suurt pilti

Lightbox muudatus:
- avatud suurel pildil vasakule swipe näitab järgmist pilti
- avatud suurel pildil paremale swipe näitab eelmist pilti
- nooled on alguses nähtaval
- umbes 3 sekundi järel nooled peituvad
- pildi puudutamine või hiire liigutamine toob nooled tagasi
- X sulgemisnupp jääb nähtavaks
- nooltega pildi vahetamine töötab edasi

---

# 196. V2 toodete kaardi pildicrop ilma hallide äärteta

Parandasime V2 toodete kaardi desktop pildiala.

Eelmine contain-lahendus näitas objekti tervikuna, aga tekitas hallid ääred ja ei sobinud visuaalselt.

Uus lahendus:

- eemaldatud desktop object-contain
- eemaldatud hall neutraalne taust pildi ümbert
- tagasi object-cover loogika
- desktop pildiala on veidi madalam/laiem
- fookus on natuke ülespoole seatud
- pildi ümarad nurgad jäävad alles
- pildile ja tekstile klikkimine avab endiselt kuulutuse

Pildi allika ja järjekorra loogikat ei muudetud.

---

# 197. V2 Minu ala kuulutuste “Vaata kõiki”

Parandasime V2 Minu ala kuulutuste ploki “Vaata kõiki” nupu.

Eelmine katse ei muutnud tegelikku nuppu, sest sektsioonis jäi alles staatiline “Vaata kõiki” nupp ja nimekiri renderdas endiselt kõik `displayListings` read.

Uus käitumine:

- “Sinu kuulutused” näitab ülevaates alguses 5 kuulutust
- kui kuulutusi on rohkem kui 5, kuvatakse “Vaata kõiki (N)”
- nupule vajutades kuvatakse kõik laetud kuulutused
- laiendatud vaates muutub nupp tekstiks “Näita vähem”
- “Näita vähem” viib tagasi 5 kuulutuse eelvaatesse

Andmeloogika:

- useMyAreaListings laeb kuni 80 kuulutust
- staatuse muutmine jääb tööle
- pilt/tekst viib avalikku kuulutuse vaatesse
- Muuda viib edit-vaatesse

---

# 198. V2 Minu ala kuulutuste otsing ja filtrid

Lisatud V2 Minu ala kuulutuste plokki otsing ja filtrid.

Käitumine:

- kasutaja saab otsida oma kuulutusi otsingusõnaga
- olemas on staatuse filter: kõik / active / paused / sold
- kui aktiivsel identiteedil on store_categories rubriigid, saab kuulutusi nende järgi filtreerida
- filtrite all näidatakse tulemuste arvu
- filtrid saab korraga tühjendada
- “Vaata kõiki (N)” ja “Näita vähem” jäävad tööle
- staatuse inline muutmine jääb tööle
- pilt/tekst avab avaliku kuulutuse
- Muuda avab edit-vaate

Andmeloogika:

- useMyAreaListings võtab vastu searchQuery, statusFilter ja storeCategoryFilter
- haldusvaates laetakse kuni 500 tulemust
- store_categories laaditakse aktiivse identiteedi järgi

---

# 199. V2 poe rubriikide hierarhia andmebaasivundament

Lisasime poe enda rubriikidele hierarhilise andmemudeli.

Oluline:

- poe rubriigid on kasutaja enda identiteedi rubriigid
- need ei ole seotud Selqiro üldise tootekategooriate puuga
- `store_categories` tabelisse lisati `parent_id`
- olemasolevad rubriigid jäid juurrubriikideks, mille `parent_id` on null
- V2 kasutajaliides toetab esialgu kahte taset:
  - ülemrubriik
  - alamrubriik
- andmebaasimudel võimaldab tulevikus vajadusel rohkem tasemeid

Andmebaasi kaitsed:

- vanem ja laps peavad kuuluma samale identiteedile
- rubriik ei saa olla iseenda vanem
- hierarhias ei saa tekitada tsüklit
- lastega ülemrubriiki ei saa kustutada
- puu laadimiseks lisati identity/parent/sort indeks
- `identity_id` jäeti olemasolevate legacy-andmete tõttu praegu nullable väljaks
- alamrubriigil peab olema identiteet

Migratsioon:

- `supabase/migrations/20260713133000_add_store_category_hierarchy.sql`

Kontroll:

- migratsioon käivitati production Supabase andmebaasis edukalt
- parent_id, foreign key, indeks ja trigger kontrolliti
- rollback-test läbis juur-, alam- ja sügavama taseme loomise
- keelatud iseendale viitamine ja tsükkel blokeeriti
- testandmed eemaldati rollback'iga
- pärast testi oli andmebaasis 13 rubriiki ja 0 alamrubriiki
- `npm run build` korras

---

# 200. V2 poe rubriikide hierarhiline kuvamine Minu alas

Lisasime V2 Minu alasse aktiivse identiteedi poe rubriikide halduskaardi esimese, ainult vaatamiseks mõeldud versiooni.

Tehtud:

- `useMyAreaStoreCategories` laadib nüüd ka `parent_id`
- lisati eraldi `StoreCategoryManagementCard`
- kaart kuvab juurrubriigid ja nende otsesed alamrubriigid
- juurrubriigid järjestatakse `sort_order` ja nime järgi
- alamrubriigid järjestatakse samuti `sort_order` ja nime järgi
- kaart näitab ülem- ja alamrubriikide arvu
- laadimise, vea ja tühja seisu vaated on olemas
- sügavama taseme rubriike ei näidata V2 kahetasandilises haldusvaates
- rubriigid on selgelt eristatud Selqiro üldisest tootekategooriate puust

Praegune piirang:

- kaart on ainult vaatamiseks
- lisamine, muutmine ja kustutamine tulevad eraldi väikeste sammudena

Brauseritest:

- `/v2/my-area` avanes
- aktiivse identiteedi kaks olemasolevat rubriiki kuvati juurrubriikidena
- kuvatud tulemus oli `2 ülemrubriiki · 0 alamrubriiki`
- kuulutuste plokk ja ülejäänud Minu ala jäid tööle
- `npm run build` korras

---

# 201. V2 poe rubriigikaardi kompaktsem paigutus ja identiteeditest

Muutsime V2 Minu ala poe rubriigikaardi kompaktsemaks.

Visuaalsed muudatused:

- ülemrubriigi kaardi padding vähendati
- rubriigi nime font vähendati `text-lg` pealt `text-base` peale
- rubriigikaardi ümardus tehti kompaktsemaks
- alamrubriikide plokk ja read tehti väiksemaks
- ülem- ja alamrubriikide arvu märk ei murdu enam tarbetult mitmele reale
- pikad nimed võivad loomulikult järgmisele reale murduda
- rubriiginime ei lõigata haldusvaates ära
- kaartidel ei ole fikseeritud kõrgust

Brauseritest:

- Milline Vedu identiteet kuvab 2 ülemrubriiki
- Taivo Garaaž identiteet kuvab 6 ülemrubriiki
- identiteedi vahetamisel kuvatakse erinevad rubriigid
- kuulutuste rubriigifilter muutub sama aktiivse identiteedi järgi
- teiste identiteetide ja kontode rubriike ei segata
- pikem nimi `ALFA-ROMEO 164 VARUOSAD` kuvatakse arusaadavalt kahel real
- `npm run build` korras

Oluline:

- V2 identiteedivahetaja ei ole veel valmis
- testis muudeti aktiivset identiteeti vana portaali kaudu
- tulevane V2 identiteedivahetaja peab värskendama kõiki aktiivse identiteedi mooduleid
- rubriigi nime maksimaalne pikkus ei ole veel andmebaasis piiratud

---

# 202. V2 poe rubriikide nime- ja identiteedikaitse

Lisasime `store_categories` tabelile tootmiskindlad nime- ja identiteedireeglid.

Migratsioon:

- `supabase/migrations/20260713152000_add_store_category_name_integrity.sql`

Rakendatud reeglid:

- `identity_id` on nüüd kohustuslik
- rubriigi nimi puhastatakse enne salvestamist
- alguse ja lõpu tühikud eemaldatakse
- mitu järjestikust tühikut muudetakse üheks
- nimi peab olema 1–60 tähemärki
- sama identiteedi juurrubriikide nimed peavad olema unikaalsed
- nime võrdlus ei sõltu suur- ja väiketähtedest
- sama vanema all ei saa olla kahte samanimelist alamrubriiki
- eri identiteetidel võib olla sama nimega rubriik
- eri ülemrubriikide all võib olla sama nimega alamrubriik

Enne migratsiooni tehtud audit:

- rubriike kokku: 13
- pikim olemasolev nimi: 23 tähemärki
- üle 60 tähemärgi pikkuseid nimesid: 0
- tühje nimesid: 0
- identiteedita rubriike: 0
- duplikaatgruppe sama identiteedi ja vanema piires: 0

Kontroll:

- identity_id NOT NULL kontroll läbitud
- nime CHECK constraint olemas
- nime normaliseerimise trigger olemas
- juurrubriikide unikaalne indeks olemas
- alamrubriikide unikaalne indeks olemas
- normaliseerimata nimesid: 0
- vigase pikkusega nimesid: 0
- identiteedita rubriike: 0

Rollback-test:

- nime automaatne puhastamine töötas
- sama taseme duplikaatnimi blokeeriti
- eri ülemrubriikide all sama alamrubriigi nimi oli lubatud
- eri identiteetidel sama juurrubriigi nimi oli lubatud
- tühi nimi blokeeriti
- 61 tähemärgi pikkune nimi blokeeriti
- identiteedita rubriik blokeeriti
- pärast rollback-testi oli alles 13 rubriiki
- test-ridu jäi alles 0
- alamrubriike jäi alles 0
- `npm run build` korras

---

# 203. V2 poe juurrubriigi loomise turvaline RPC ja RLS

Lisasime V2 poe juurrubriigi loomise andmebaasivundamendi.

Migratsioonid:

- `supabase/migrations/20260714113000_add_create_store_root_category_rpc.sql`
- `supabase/migrations/20260714114500_harden_store_category_rls.sql`

Lisatud funktsioonid:

- `public.current_user_has_identity_access(uuid)`
- `public.create_my_store_root_category_v2(text)`

Juurrubriigi loomise RPC reeglid:

- funktsiooni saab käivitada ainult autentitud kasutaja
- anonüümne kasutaja ei saa funktsiooni käivitada
- klient saadab ainult rubriigi nime
- klient ei saada `identity_id` väärtust
- klient ei saada `parent_id` väärtust
- RPC loeb aktiivse identiteedi `profiles.active_identity_id` kaudu
- RPC kontrollib aktiivse identiteedi tegelikku kasutusõigust
- privaatne identiteet peab kuuluma kasutajale
- ettevõtte identiteedi puhul peab kasutaja olema aktiivne `business_members` liige
- loodava juurrubriigi `parent_id` on alati null
- `sort_order` arvutatakse olemasolevate juurrubriikide järel
- nimi normaliseeritakse andmebaasis
- tühi ja üle 60 tähemärgi pikkune nimi blokeeritakse
- sama identiteedi samanimeline juurrubriik blokeeritakse
- RPC tagastab andmebaasi poolt salvestatud rea

RLS-i tugevdamine:

- vana otsekirjutamise tee jäi oma identiteedi jaoks tööle
- kirjutamisel peab `user_id = auth.uid()`
- lisaks peab kasutajal olema ligipääs rea `identity_id` väärtusele
- teise kasutaja või ligipääsmatu identiteedi alla kirjutamine blokeeritakse
- RLS kasutab identiteedi ligipääsu kontrollimiseks sama keskset helper-funktsiooni

Kontroll:

- identiteedi ligipääsu helper-funktsioon olemas
- juurrubriigi loomise RPC olemas
- `authenticated` saab loomise RPC-d käivitada
- `anon` ei saa loomise RPC-d käivitada
- RPC autentitud rollback-test läbitud
- RLS oma aktiivse identiteedi otsekirjutamise test läbitud
- RLS teise identiteedi alla kirjutamise blokeerimise test läbitud
- kõik testread eemaldati rollback'iga
- pärast teste jäi alles 0 test-rida
- `npm run build` korras

---

# 204. V2 uue ülemrubriigi lisamine Minu alas

Lisasime V2 Minu ala poe rubriikide kaardile uue ülemrubriigi loomise.

Kasutajaliides:

- lisati väli „Uus ülemrubriik”
- lisati nupp „Lisa ülemrubriik”
- sisendi maksimaalne pikkus on 60 tähemärki
- kuvatakse märgiloendur, näiteks `11/60`
- tühja sisendiga nupp on keelatud
- salvestamise ajal kuvatakse „Lisan...”
- edukal lisamisel kuvatakse roheline kinnitusteade
- vea korral kuvatakse punane selgitav teade
- sama nimega ülemrubriigi lisamine blokeeritakse
- andmebaasi duplikaadiviga tõlgitakse kasutajale arusaadavaks tekstiks

Arhitektuur:

- lisati `src/entities/store-category/model/types.ts`
- lisati `src/entities/store-category/api/createMyStoreRootCategory.ts`
- UI ei kutsu Supabase RPC-d otse
- feature hook kasutab store-category entity API-d
- entity API kasutab `create_my_store_root_category_v2` RPC-d
- klient saadab ainult rubriigi nime
- klient ei saada `identity_id`, `user_id`, `parent_id` ega `sort_order`
- lõplik identiteedi kontroll ja valideerimine toimub andmebaasis
- loodud rubriigi normaliseeritud väärtus tagastatakse RPC-st

Värskendamine:

- pärast edukat loomist saadetakse lokaalne
  `selqiro:store-categories-changed` sündmus
- rubriikide halduskaart laadib andmed uuesti
- kuulutuste rubriigifilter laadib andmed uuesti
- käsitsi browser refresh ei ole vajalik

Brauseritest:

- tühja sisendiga nupp oli keelatud
- loendur algas väärtusega `0/60`
- üle 60 tähemärgi sisestada ei saanud
- Taivo Garaaž identiteedile lisati „Aiasaadused”
- Taivo Garaaži ülemrubriikide arv muutus 6 pealt 7 peale
- uus rubriik ilmus ka kuulutuste rubriigifiltrisse
- sama nime uuesti lisamine kuvati veana
- duplikaatrida ei loodud
- Milline Vedu identiteedile uut rubriiki ei lisatud
- Milline Vedu kuvab jätkuvalt ainult oma kahte rubriiki
- identiteetide andmed jäid eraldatuks
- `npm run build` korras

---

# 205. V2 alamrubriigi loomise turvaline RPC

Lisasime V2 poe alamrubriigi loomise turvalise andmebaasi-RPC.

Migratsioon:

- `supabase/migrations/20260714123000_add_create_store_child_category_rpc.sql`

Lisatud RPC:

- `public.create_my_store_child_category_v2(uuid, text)`

Kliendi sisend:

- valitud ülemrubriigi ID
- alamrubriigi nimi

Klient ei määra:

- `identity_id`
- `user_id`
- `sort_order`

Andmebaasi reeglid:

- kasutaja peab olema autentitud
- aktiivne identiteet loetakse `profiles.active_identity_id` kaudu
- kasutajal peab olema aktiivsele identiteedile tegelik ligipääs
- valitud ülemrubriik peab eksisteerima
- valitud ülemrubriik peab kuuluma aktiivsele identiteedile
- valitud ülemrubriik peab olema juurrubriik
- V2 RPC lubab ainult kahe taseme struktuuri:
  - ülemrubriik
  - otsene alamrubriik
- kolmanda taseme lisamine selle RPC kaudu blokeeritakse
- alamrubriigi `sort_order` arvutatakse sama ülemrubriigi olemasolevate laste järel
- nimi normaliseeritakse andmebaasis
- nimi peab olema 1–60 tähemärki
- sama vanema all samanimeline alamrubriik blokeeritakse
- sama nimega alamrubriik eri ülemrubriikide all on lubatud
- loodud andmebaasirida tagastatakse kliendile

Õigused:

- `authenticated` saab RPC-d käivitada
- `anon` ei saa RPC-d käivitada

Rollback-test:

- otsene alamrubriik loodi edukalt
- nimi normaliseeriti
- sama vanema duplikaatnimi blokeeriti
- sama nimi teise ülemrubriigi all oli lubatud
- kolmanda taseme loomine blokeeriti
- teise identiteedi vanema kasutamine blokeeriti
- olematu vanema kasutamine blokeeriti
- pärast rollback'i jäi alamrubriigi test-ridu 0
- kolmanda taseme test-ridu jäi 0
- teise identiteedi test-ridu jäi 0
- puuduva vanema test-ridu jäi 0
- `npm run build` korras

---

# 206. V2 alamrubriigi lisamine Minu alas

Lisasime V2 Minu ala poe rubriigihaldusse alamrubriigi loomise kasutajaliidese.

Tehtud:

- lisati alamrubriigi entity API
- My Area rubriikide hook toetab alamrubriigi loomist
- iga ülemrubriigi kaardil on „+ Lisa alamrubriik”
- korraga avaneb ainult ühe ülemrubriigi alamrubriigi vorm
- vorm näitab, millise ülemrubriigi alla uus rubriik lisatakse
- nime maksimaalne pikkus on 60 tähemärki
- vormis on märgiloendur
- tühja sisendiga lisamisnupp on keelatud
- lisamise ajal kuvatakse „Lisan...”
- edukal lisamisel kuvatakse roheline kinnitusteade
- vea korral kuvatakse punane arusaadav teade
- sama vanema alla samanimeline alamrubriik blokeeritakse
- alamrubriigi juures ei kuvata kolmanda taseme lisamisvormi
- pärast lisamist värskenduvad rubriigihaldus ja kuulutuste rubriigifilter ilma lehe refresh'ita

Brauseritest:

- „AUTOD MÜÜGIKS” alla lisati alamrubriigid
  - SÕIDUAUTOD
  - VEOAUTOD
  - MAASTURID
- alamrubriigid kuvati õige ülemrubriigi sees
- alamrubriikide arv kuvati ülemrubriigi kaardil
- sama nime uuesti lisamine blokeeriti
- duplikaadi kohta kuvati selge veateade
- kuulutuste filter värskendus ilma käsitsi refresh'ita
- kolmanda taseme loomise nuppu alamrubriigi juures ei ole
- `npm run build` korras

Järgmine UX-parandus:

- kuulutuste rubriigifilter ei tohi kuvada ülem- ja alamrubriike ühe lameda nimekirjana
- alguses kuvatakse ülemrubriigid
- ülemrubriigi valimine kuvab kõik selle haru kuulutused
- valitud ülemrubriigi alamrubriigid avanevad selle all
- alamrubriigi valimine kitsendab tulemuse sellele rubriigile

---

# 207. V2 kuulutuste hierarhiline poe-rubriigi filter

Muutsime `get_my_identity_listings` RPC poe-rubriigi filtri
hierarhiateadlikuks.

Migratsioon:

- `supabase/migrations/20260714140000_add_hierarchical_store_category_filter.sql`

Lisatud andmebaasifunktsioon:

- `public.get_store_category_scope_ids(uuid, uuid)`

Rubriigiscope'i reeglid:

- scope algab valitud rubriigist
- scope sisaldab valitud rubriiki
- scope sisaldab rekursiivselt kõiki selle järglasi
- scope sisaldab ainult sama identiteedi rubriike
- rekursioonis on tsüklikaitse
- helper-funktsioon ei ole otse `authenticated` ega `anon` rollile käivitatav

`get_my_identity_listings` muudatus:

- RPC signatuur jäi samaks
- klient saadab endiselt ühe `store_category_filter` UUID
- null tähendab kõiki rubriike
- ülemrubriigi UUID tähendab ülemrubriiki ja kõiki selle järglasi
- alamrubriigi UUID tähendab alamrubriiki ja selle võimalikke järglasi
- aktiivne identiteet loetakse kasutaja profiilist
- aktiivse identiteedi ligipääs kontrollitakse andmebaasis
- otsing, staatusefilter, sortimine, limit ja offset jäid tööle

Oluline andmereegel:

- alamrubriigiga seotud kuulutusele ei salvestata ainult filtri pärast
  dubleerivat ülemrubriigi seost
- ülemrubriigi filter leiab alamrubriigi kuulutuse rekursiivse scope'i kaudu

Kontroll:

- recursive category scope helper olemas
- `get_my_identity_listings` RPC olemas
- hierarhiline scope on RPC-ga ühendatud
- aktiivse identiteedi ligipääsukontroll on RPC-ga ühendatud
- `authenticated` saab listings RPC-d käivitada
- sisemist scope helperit ei saa otse käivitada `authenticated`
- sisemist scope helperit ei saa käivitada `anon`

Rollback-test:

- testkuulutus seoti ajutiselt ainult alamrubriigiga
- filtreerimata omanikuvaade leidis kuulutuse
- alamrubriigi filter leidis kuulutuse
- ülemrubriigi filter leidis alamrubriigiga seotud kuulutuse
- mitteseotud ülemrubriik kuulutust ei leidnud
- kõik test-rubriigid eemaldati rollback'iga
- juurrubriigi test-ridu jäi 0
- alamrubriigi test-ridu jäi 0
- mitteseotud juurrubriigi test-ridu jäi 0
- `npm run build` korras

---

# 208. V2 Minu ala hierarhiline poe-rubriigi filter

Asendasime Minu ala kuulutuste lameda rubriigifiltri hierarhilise filtriga.

Lisatud komponent:

- `src/features/store-category-filter/components/StoreCategoryHierarchyFilter.tsx`

Uuendatud ühendus:

- `src/features/my-area/components/MyAreaListingsSection.tsx`

Kasutajaliidese reeglid:

- alguses kuvatakse „Kõik rubriigid” ja ülemrubriigid
- alamrubriike ei kuvata alguses eraldi lameda nimekirjana
- ülemrubriigi valimine valib kogu rubriigiharu
- valitud ülemrubriigi otsesed alamrubriigid avanevad selle kaardi sees
- korraga on avatud ainult üks ülemrubriigi haru
- alamrubriigi valimine hoiab selle ülemrubriigi avatuna
- valitud alamrubriik kitsendab tulemuse selle rubriigi scope'ile
- teise ülemrubriigi valimine sulgeb eelmise haru
- „Kõik rubriigid” sulgeb avatud haru
- „Tühjenda” taastab otsingu, staatuse ja rubriigi algseisu
- pikad rubriiginimed võivad loomulikult mitmele reale murduda
- mobiilis kuvatakse ülemrubriigid ühes veerus

Filtriloogika:

- klient saadab jätkuvalt ühe valitud rubriigi UUID
- hook'i ja listing entity API lepingut ei muudetud
- ülemrubriigi valik hõlmab andmebaasis ülemrubriiki ja selle järglasi
- alamrubriigi valik hõlmab alamrubriigi scope'i
- klient ei arvuta ise alamrubriikide ID-de loendit
- kuulutusele ei lisata dubleerivat ülemrubriigi seost ainult filtreerimise jaoks

Brauseritest:

- ülemrubriigid kuvati algseisus ilma lahtiste alamrubriikideta
- ülemrubriigi valimine avas selle alamrubriigid
- ülemrubriigi filter laadis kogu haru kuulutused
- alamrubriigi valimine kitsendas tulemuse
- valitud alamrubriigi ülemrubriik jäi avatuks
- teise ülemrubriigi valimine sulges eelmise haru
- „Kõik rubriigid” taastas kõik kuulutused
- „Tühjenda” taastas kõik filtrid
- kuulutuste otsing jäi tööle
- staatusefilter jäi tööle
- „Vaata kõiki” jäi tööle
- kuulutuse staatuse muutmine jäi tööle
- kuulutuse „Muuda” jäi tööle
- pärast puhast dev-serveri restarti ei kordunud
  `useEffect changed size between renders`
- pärast puhast dev-serveri restarti ei kordunud
  `Failed to fetch` veatsükkel
- `npm run build` korras

---

# 209. V2 poe rubriigi turvaline ümbernimetamise RPC

Lisasime turvalise andmebaasi-RPC, millega saab ümber nimetada
aktiivsele identiteedile kuuluva ülem- või alamrubriigi.

Migratsioon:

- `supabase/migrations/20260717140000_add_rename_store_category_rpc.sql`

Lisatud RPC:

- `public.rename_my_store_category_v2(uuid, text)`

Kliendi sisend:

- muudetava rubriigi ID
- uus nimi

RPC ei muuda:

- `parent_id`
- `identity_id`
- `user_id`
- `sort_order`
- rubriigi ID-d

Turvareeglid:

- kasutaja peab olema autentitud
- aktiivne identiteet loetakse `profiles.active_identity_id` kaudu
- kasutajal peab olema aktiivsele identiteedile ligipääs
- muudetav rubriik peab kuuluma aktiivsele identiteedile
- teise identiteedi rubriiki ei saa ümber nimetada
- anonüümne kasutaja ei saa RPC-d käivitada

Nimereeglid:

- nimi puhastatakse alguse ja lõpu tühikutest
- korduvad tühikud muudetakse üheks
- nimi peab olema 1–60 tähemärki
- sama identiteedi samanimeline ülemrubriik blokeeritakse
- sama vanema samanimeline alamrubriik blokeeritakse
- sama alamrubriigi nimi erinevate ülemrubriikide all on lubatud

Kontroll:

- rename-RPC on andmebaasis olemas
- `authenticated` saab RPC-d käivitada
- `anon` ei saa RPC-d käivitada
- identiteedi ligipääsukontroll on funktsiooniga ühendatud
- funktsioon muudab ainult nime

Rollback-test:

- ülemrubriigi nimi muudeti edukalt
- alamrubriigi nimi muudeti edukalt
- nimed normaliseeriti
- `parent_id` säilis
- `identity_id` säilis
- `user_id` säilis
- `sort_order` säilis
- duplikaatne ülemrubriigi nimi blokeeriti
- duplikaatne alamrubriigi nimi sama vanema all blokeeriti
- sama alamrubriigi nimi teise vanema all oli lubatud
- tühi nimi blokeeriti
- üle 60 tähemärgi nimi blokeeriti
- teise identiteedi rubriigi muutmine blokeeriti
- olematu rubriigi muutmine blokeeriti
- pärast rollback'i jäi test-ridu 0
- `npm run build` korras

---

# 210. V2 poe rubriikide ümbernimetamine Minu alas

Lisasime V2 Minu ala poe rubriikide haldusse ülem- ja alamrubriikide ümbernimetamise kasutajaliidese.

Tehtud:

- lisati `renameMyStoreCategory` entity API
- `useMyAreaStoreCategories` toetab ümbernimetamist
- hook jälgib aktiivselt muudetava rubriigi ID-d
- lisati jagatud `StoreCategoryRenameControl`
- „Muuda nime” on olemas ülemrubriigil
- „Muuda nime” on olemas alamrubriigil
- korraga saab muuta ainult ühte rubriiki
- vorm avaneb otse rubriigi kaardi sees
- vormis kuvatakse olemasolev nimi
- nime maksimaalne pikkus on 60 tähemärki
- kuvatakse märgiloendur
- muutmata nimega salvestamine on keelatud
- vormis on „Salvesta” ja „Tühista”
- salvestamise ajal kuvatakse „Salvestan...”
- duplikaatnimi kuvab arusaadava veateate
- edukas muutmine värskendab rubriigihaldust
- edukas muutmine värskendab kuulutuste hierarhilist filtrit
- käsitsi lehe refresh ei ole vajalik

Hierarhia reeglid:

- ülemrubriigi ümbernimetamisel jäävad alamrubriigid selle alla
- alamrubriigi ümbernimetamisel jääb selle `parent_id` samaks
- nime muutmine ei muuda rubriigi järjekorda
- nime muutmine ei muuda identiteeti ega omanikku

Brauseritest:

- ülemrubriigi nime muutmine töötas
- alamrubriigi nime muutmine töötas
- tühistamine töötas
- ainult üks inline-editor oli korraga avatud
- uus nimi ilmus rubriigihalduses ilma refresh'ita
- uus nimi ilmus kuulutuste filtris ilma refresh'ita
- ülem- ja alamrubriikide lisamisvormid jäid tööle
- `npm run build` korras

---

# 211. V2 poe rubriigi turvaline kustutamise RPC

Lisasime turvalise andmebaasi-RPC, millega saab kustutada aktiivsele identiteedile kuuluva poe rubriigi.

Migratsioon:

- `supabase/migrations/20260717215000_add_delete_store_category_rpc.sql`

Lisatud RPC:

- `public.delete_my_store_category_v2(uuid)`

Kustutamisreeglid:

- alamrubriiki saab kustutada
- lasteta ülemrubriiki saab kustutada
- lastega ülemrubriigi kustutamine blokeeritakse
- alamrubriike ei kustutata koos ülemrubriigiga automaatselt
- rubriigi kustutamine ei kustuta kuulutusi
- eemaldatakse ainult kustutatud rubriigi kuulutusseosed
- kuulutusseosed eemaldatakse RPC-s selgelt enne rubriigi kustutamist
- foreign key `listing_store_categories.store_category_id` kasutab lisaks `ON DELETE CASCADE`
- foreign key `store_categories.parent_id` kasutab `ON DELETE RESTRICT`

Turvareeglid:

- kasutaja peab olema autentitud
- aktiivne identiteet loetakse `profiles.active_identity_id` kaudu
- kasutajal peab olema aktiivsele identiteedile tegelik ligipääs
- kustutatav rubriik peab kuuluma aktiivsele identiteedile
- teise identiteedi rubriiki kustutada ei saa
- anonüümne kasutaja ei saa RPC-d käivitada
- olematu rubriigi kustutamine blokeeritakse

RPC tagastab:

- kustutatud rubriigi ID
- kustutatud rubriigi nime
- kustutatud rubriigi parent ID
- taseme: `root` või `child`
- eemaldatud kuulutusseoste arvu

Andmebaasi audit enne muudatust:

- rubriike kokku: 19
- ülemrubriike: 16
- alamrubriike: 3
- alamrubriikidega ülemrubriike: 1
- kuulutustega seotud rubriike: 12
- kuulutuse-rubriigi seoseid kokku: 66

Rollback-test:

- testkuulutus seoti ajutiselt ülem- ja alamrubriigiga
- lastega ülemrubriigi kustutamine blokeeriti
- blokeeritud kustutamine ei eemaldanud kuulutusseoseid
- alamrubriigi kustutamine õnnestus
- alamrubriigi üks kuulutusseos eemaldati
- kuulutus jäi pärast alamrubriigi kustutamist alles
- pärast lapse eemaldamist õnnestus ülemrubriigi kustutamine
- ülemrubriigi üks kuulutusseos eemaldati
- kuulutus jäi pärast ülemrubriigi kustutamist alles
- teise identiteedi rubriigi kustutamine blokeeriti
- olematu rubriigi kustutamine blokeeriti
- pärast rollback'i jäi testkategooriaid 0
- pärast rollback'i jäi testseoseid 0
- `npm run build` korras

---

# 212. V2 poe rubriikide kustutamine Minu alas

Lisasime V2 Minu ala poe rubriigihaldusse turvalise kustutamise kasutajaliidese.

Lisatud moodulid ja ühendused:

- `src/entities/store-category/api/deleteMyStoreCategory.ts`
- `src/features/store-category-management/components/StoreCategoryDeleteControl.tsx`
- `useMyAreaStoreCategories` toetab kustutamist
- `StoreCategoryManagementCard` kuvab kustutamistegevused
- `StoreCategoryRenameControl` toetab eraldi tegevuste footer-ala
- `MyAreaListingsSection` taastab puuduva valitud rubriigi korral filtri väärtusele „Kõik rubriigid”

Kasutajaliidese reeglid:

- alamrubriigil on tegevus „Kustuta”
- lasteta ülemrubriigil on tegevus „Kustuta”
- alamrubriikidega ülemrubriigi kustutamine on keelatud
- keelatud tegevuse juures kuvatakse eemaldamist vajavate alamrubriikide arv
- kustutamine nõuab eraldi kinnitamist
- kinnituses kuvatakse kustutatava rubriigi nimi
- kinnituses selgitatakse, et kuulutused jäävad alles
- kinnituses selgitatakse, et eemaldatakse ainult rubriigi seosed kuulutustega
- kasutaja saab valida „Jah, kustuta” või „Tühista”
- kustutamise ajal kuvatakse „Kustutan...”
- korraga saab toimuda ainult üks rubriigi muutmise tegevus

Pärast kustutamist:

- rubriik eemaldatakse haldusvaatest
- rubriik eemaldatakse kuulutuste hierarhilisest filtrist
- rubriikide koguarv värskendub
- eemaldatud kuulutusseoste arv kuvatakse kasutajale
- kuulutused ise jäävad alles
- käsitsi lehe refresh ei ole vajalik
- kui kustutatud rubriik oli kuulutuste filtris valitud, taastub filter automaatselt valikule „Kõik rubriigid”

Brauseritest:

- lasteta ülemrubriigi kinnituskast avanes
- „Tühista” jättis rubriigi alles
- lasteta ülemrubriigi kustutamine õnnestus
- edukas teade kuvas kustutatud rubriigi nime
- edukas teade kuvas eemaldatud kuulutusseoste arvu
- kuulutuste allesjäämise teade kuvati
- alamrubriikide kustutamisnupud töötasid
- lastega ülemrubriigi kustutamine oli keelatud
- lastega ülemrubriigi juures kuvati „Eemalda esmalt 3 alamrubriiki”
- lisamine jäi tööle
- ümbernimetamine jäi tööle
- hierarhiline kuulutuste filter jäi tööle
- `npm run build` korras

---

# 213. V2 kuulutuse poe-rubriikide atomaarne määramise RPC

Lisasime turvalise andmebaasi-RPC, millega saab asendada V2 kuulutuse kõik poe-rubriigi seosed ühe atomaarse toiminguna.

Migratsioon:

- `supabase/migrations/20260718103000_add_set_listing_store_categories_rpc.sql`

Lisatud RPC:

- `public.set_my_listing_store_categories_v2(text, uuid[])`

RPC sisend:

- kuulutuse ID tekstina
- valitud poe-rubriikide UUID massiiv

Turvareeglid:

- kasutaja peab olema autentitud
- aktiivne identiteet loetakse `profiles.active_identity_id` kaudu
- kasutajal peab olema aktiivsele identiteedile ligipääs
- kuulutus peab kuuluma aktiivsele identiteedile
- kõik valitud rubriigid peavad kuuluma samale aktiivsele identiteedile
- teise identiteedi kuulutust muuta ei saa
- teise identiteedi rubriiki määrata ei saa
- olematu või aegunud rubriigi ID blokeerib terve muudatuse
- vigane kuulutuse ID blokeeritakse

Seostekomplekti reeglid:

- olemasolevad `listing_store_categories` seosed asendatakse tervikuna
- toiming toimub ühe andmebaasitransaktsiooni sees
- ebaõnnestumise korral taastub eelmine seostekomplekt automaatselt
- `NULL` rubriigi-ID-d eemaldatakse sisendist
- korduvad rubriigi-ID-d eemaldatakse sisendist
- tühi massiiv eemaldab kuulutuselt kõik poe-rubriigi seosed
- salvestatakse ainult otseselt valitud rubriigid
- alamrubriigi valimisel ei lisata automaatselt ülemrubriigi seost
- kuulutust ennast ei muudeta ega kustutata

RPC tagastab:

- kuulutuse ID
- normaliseeritud valitud rubriikide ID-d
- salvestatud rubriikide arvu
- eemaldatud varasemate seoste arvu

Rollback-test:

- kuulutusele määrati ainult alamrubriik
- alamrubriigi ülemrubriiki automaatselt ei lisatud
- kuulutusele määrati korraga kaks rubriiki
- duplikaat-ID puhastati
- `NULL` ID puhastati
- vana seostekomplekt asendati
- võõra identiteedi rubriik blokeeriti
- ebaõnnestunud võõra rubriigi määramine ei muutnud olemasolevaid seoseid
- olematu rubriik blokeeriti
- ebaõnnestunud olematu rubriigi määramine ei muutnud olemasolevaid seoseid
- vigane kuulutuse ID blokeeriti
- teise identiteedi kuulutuse muutmine blokeeriti
- tühi massiiv eemaldas kõik poe-rubriigi seosed
- kuulutus jäi kogu testi vältel alles
- pärast rollback'i jäi test-rubriike 0
- pärast rollback'i jäi testseoseid 0
- `npm run build` korras

---

# 214. V2 kuulutuse poe-rubriikide assignment-andmekiht

Lisasime V2 kuulutuse edit-vaatesse poe-rubriikide seoste kliendipoolse andmekihi ja read-only kontrollvaate.

Lisatud failid:

- `src/entities/listing/api/getListingStoreCategoryIds.ts`
- `src/entities/listing/api/setListingStoreCategories.ts`
- `src/features/listing-edit/model/useListingStoreCategoryAssignment.ts`
- `src/features/listing-edit/components/ListingStoreCategoryAssignmentCard.tsx`

Uuendatud fail:

- `src/features/listing-edit/components/ListingEditPage.tsx`

Andmekihi reeglid:

- olemasolevad otsesed `listing_store_categories` seosed laaditakse kuulutuse ID järgi
- rubriigi-ID-d normaliseeritakse ja duplikaadid eemaldatakse
- salvestamine kasutab turvalist `set_my_listing_store_categories_v2` RPC-d
- valik võib sisaldada ühte või mitut rubriiki
- tühi valik on lubatud
- salvestamine on eraldi kuulutuse põhiandmete salvestamisest
- hook jälgib laadimist, salvestamist, vigu, edu ja muutmata/muudetud olekut

Read-only kontrollvaade:

- asub Põhiandmete ja Kirjelduse vahel
- kuvab määratud rubriikide arvu
- ülemrubriik kuvatakse nime järgi
- alamrubriik kuvatakse teena `Ülemrubriik → Alamrubriik`
- automaatselt tuletatud ülemrubriiki eraldi seosena ei kuvata
- tühja määrangu jaoks on eraldi tühi olek
- valiku muutmine ei ole selles checkpoint'is veel kasutajale avatud

Brauseritest:

- kuulutuse üks olemasolev alamrubriigi seos laaditi
- kuvati `1 määratud`
- kuvati tee `AUTODE MÜÜK → SÕIDUAUTOD`
- dubleerivat ülemrubriigi seost ei kuvatud
- edit-vaate põhiandmed ja kirjeldus jäid tööle
- `npm run build` korras

---

# 215. V2 kuulutuse poe-rubriikide hierarhiline mitmikvalik

Lisasime V2 kuulutuse edit-vaatesse aktiivse identiteedi poe-rubriikide päris muutmise ja salvestamise.

Lisatud komponent:

- `src/features/listing-edit/components/ListingStoreCategorySelector.tsx`

Uuendatud moodulid:

- `ListingStoreCategoryAssignmentCard.tsx`
- `useListingStoreCategoryAssignment.ts`
- `ListingEditPage.tsx`

Valiku reeglid:

- kuvatakse aktiivse identiteedi ülemrubriigid
- ülemrubriigi all kuvatakse selle otsesed alamrubriigid
- ülemrubriik ja alamrubriik on sõltumatud valikud
- alamrubriigi valimine ei vali automaatselt ülemrubriiki
- ülemrubriigi valimine ei vali automaatselt alamrubriike
- korraga saab valida null, ühe või mitu rubriiki
- salvestatakse ainult kasutaja otseselt valitud rubriigid
- tühi valik on lubatud ja eemaldab kõik poe-rubriigi seosed
- sügavamaid tasemeid andmebaas toetab, kuid V2 UI kuvab praegu kaks taset

Salvestamise kasutajaliides:

- valitud rubriikide arv kuvatakse kaardi ülaosas
- muutunud valiku korral kuvatakse salvestamata olek
- `Salvesta rubriigid` salvestab valiku eraldi toiminguna
- `Taasta` taastab viimati salvestatud valiku
- `Tühjenda valik` eemaldab kõik märgistused enne salvestamist
- salvestamise ajal kuvatakse `Salvestan...`
- edukas salvestamine kuvab rohelise kinnituse
- vead kuvatakse rubriigikaardi sees
- valikut ei saa salvestada enne olemasolevate seoste täielikku laadimist
- aegunud või puuduva rubriigiseose korral blokeeritakse ebaturvaline salvestamine

Arhitektuur:

- poe-rubriikide salvestamine on eraldi kuulutuse põhiandmete salvestamisest
- poe-rubriikide salvestamine ei muuda pealkirja, kirjeldust, hinda, staatust ega pilte
- seosed salvestatakse turvalise `set_my_listing_store_categories_v2` RPC kaudu
- `listing_store_categories` jääb kuulutuse poe-rubriikide ainsaks tõeallikaks

Brauseritest:

- olemasolev alamrubriigi valik laaditi korrektselt
- alamrubriigi valik ei märkinud ülemrubriiki
- ülemrubriigi valik ei märkinud alamrubriike
- mitu ülem- ja alamrubriiki sai korraga valida
- `Taasta` töötas
- `Tühjenda valik` töötas
- rubriikide eraldi salvestamine töötas
- salvestamise järel kuvati roheline teade
- lehe refresh säilitas salvestatud valiku
- tühja valiku salvestamine eemaldas kõik poe-rubriigi seosed
- kuulutuse põhiandmed ja pildid ei muutunud
- Minu ala alamrubriigi filter leidis kuulutuse
- Minu ala ülemrubriigi filter leidis alamrubriiki määratud kuulutuse
- teise haru filter kuulutust ei kuvanud
- teise identiteedi rubriike valikusse ei ilmunud
- `npm run build` korras

---

# 216. V2 avaliku profiili hierarhiline poe-rubriikide filter

Lisasime V2 avaliku profiili kuulutuste sektsiooni kompaktse hierarhilise poe-rubriikide filtri.

Lisatud failid:

- `src/entities/store-category/api/getPublicStoreCategories.ts`
- `src/entities/store-category/model/getStoreCategoryScopeIds.ts`
- `src/features/public-profile/model/usePublicProfileStoreCategories.ts`
- `src/features/public-profile/components/PublicProfileStoreCategoryFilter.tsx`

Uuendatud failid:

- `src/entities/listing/api/getListingsBySeller.ts`
- `src/features/public-profile/model/usePublicProfileListings.ts`
- `src/features/public-profile/components/PublicProfileListingsSection.tsx`

Identiteedireeglid:

- avaliku profiili rubriigid laaditakse vaadatava profiili `identityId` järgi
- sisselogitud külastaja aktiivset identiteeti ei kasutata avaliku profiili rubriikide allikana
- aktiivse identiteedi vahetamine ei muuda parajasti vaadatava teise profiili rubriike
- teise profiili avamisel taastatakse filter valikule „Kõik kuulutused”
- aegunud või eemaldatud valitud rubriik lähtestatakse turvaliselt

Filtri kasutajaliides:

- alguses kuvatakse ainult „Kõik kuulutused” ja ülemrubriigid
- alamrubriike alguses ei kuvata
- ülemrubriigi valimine filtreerib kohe kogu selle haru kuulutused
- ülemrubriigi valimine avab selle otsesed alamrubriigid
- korraga on avatud ainult üks ülemrubriigi haru
- sama aktiivse ülemrubriigi teine klikk sulgeb alamrubriigid, kuid jätab harufiltri aktiivseks
- alamrubriigi valimine kitsendab tulemuse sellele alamrubriigile
- lasteta ülemrubriik filtreerib tulemused ilma tühja alamrubriikide plokki avamata
- „Kõik kuulutused” eemaldab filtri ja sulgeb avatud haru
- tühja filtreeritud tulemuse jaoks kuvatakse rubriigipõhine tühi olek

Andmekiht:

- avaliku profiili rubriigid loetakse `store_categories` tabelist vaadatava `identity_id` järgi
- valitud rubriigi haru arvutatakse rekursiivselt `parent_id` kaudu
- ülemrubriigi scope sisaldab valitud ülemrubriiki ja kõiki järglasi
- alamrubriigi scope sisaldab valitud alamrubriiki ja võimalikke tulevasi järglasi
- UI kuvab praegu kaks taset, kuid scope-arvutus toetab sügavamaid tasemeid
- filtriga kuulutuste päring kasutab `listing_store_categories` sisemist seost
- filtri puudumisel ei lisata relation join’i
- vigane või tühi aktiivne scope tagastab turvaliselt null tulemust ega muutu kõikide kuulutuste päringuks
- päringu dependency kasutab stabiilset scope-võtit, et vältida korduvat fetch-tsüklit

Avaliku nähtavuse reeglid:

- kuvatakse ainult `active` staatusega kuulutused
- `active_until` peab olema tulevikus
- `paused`, `sold` ja aegunud kuulutusi avalikus profiilis ei kuvata
- poe-rubriikide filter ei nõrgenda olemasolevat avaliku nähtavuse piiri
- ülemrubriigi filtreerimiseks ei salvestata kuulutusele dubleerivat parent-seost

Brauseritest:

- algvaates kuvati ainult ülemrubriigid
- alamrubriike alguses ei kuvatud
- `AUTODE MÜÜK` valimine avas kolm alamrubriiki
- ülemrubriigi valik muutis kuulutuste tulemust
- alamrubriigi valik kitsendas tulemust
- teise ülemrubriigi valik sulges eelmise haru
- „Kõik kuulutused” taastas täieliku tulemuse
- avaliku profiili paigutus jäi kompaktseks
- vaadatava profiili rubriigid ei sõltunud külastaja aktiivsest identiteedist
- terminalis ei tekkinud korduvat päringutsüklit
- `npm run build` korras

---

# 217. V2 turvaline identiteedivahetus

Lisasime V2 päisesse turvalise aktiivse identiteedi vahetamise era- ja ettevõtteidentiteetide vahel.

Andmebaas:

- lisatud migratsioon `20260720170000_add_secure_active_identity_switch.sql`
- lisatud RPC `set_my_active_identity_v2(uuid)`
- lisatud trigger `validate_profile_active_identity_before_write`
- trigger kaitseb ka vana portaali otsest `profiles.active_identity_id` uuendamist
- RPC tuvastab kasutaja ainult `auth.uid()` kaudu
- klient ei saada enam kasutaja ID-d
- valida saab ainult aktiivse identiteedi
- privaatne identiteet peab kuuluma kasutajale
- ettevõtteidentiteet nõuab aktiivset ettevõtteliikmesust
- anonüümne RPC täitmine on keelatud
- sama identiteedi kordusvalik on idempotentne ja tagastab `changed=false`
- võõras, passiivne ja tühi identiteet blokeeritakse

V2 entity API:

- `setActiveIdentity.ts` kasutab ainult `set_my_active_identity_v2` RPC-d
- otsene `profiles.update` eemaldati V2 entity API-st
- `userId` eemaldati identiteedivahetuse sisendist
- RPC vastusest kaardistatakse valitud identiteedi nimi, tüüp, avatar ja slug
- vigane või ootamatu RPC vastus blokeeritakse

V2 päis:

- lisatud `useV2IdentitySwitcher`
- staatiline identiteedibadge asendati kompaktse rippmenüüga
- menüüs kuvatakse kõik kasutajale ligipääsetavad aktiivsed identiteedid
- aktiivne identiteet on märgistatud
- identiteedivahetuse ajal kuvatakse laadimisolek
- menüü sulgub pärast edukat vahetamist
- väljaspool menüüd klikkimine ja Escape sulgevad menüü
- päise nimi ja avatar uuenevad kohe RPC vastuse põhjal
- väljastatakse sündmus `selqiro:active-identity-changed`

Lehtede värskendamine:

- `/v2/my-area` laaditakse identiteedivahetusel uuesti
- `/v2/energy` laaditakse identiteedivahetusel uuesti
- `/v2/listing/*` omaniku- ja muutmisvaated laaditakse uuesti
- avalikku `/v2/profile/[slug]` lehte identiteedivahetusel automaatselt ei muudeta
- avaliku profiili URL, profiiliandmed, rubriigid ja kuulutused jäävad URL-is valitud identiteedi omadeks

Kuulutuse identity-first omandireegel:

- kui kuulutusel on `identity_id`, peab see vastama aktiivsele identiteedile
- sama konto teine identiteet ei ole automaatselt kuulutuse omanik
- `user_id` fallback kehtib ainult pärandkuulutustele, millel `identity_id` puudub
- sama reeglit kasutavad nii kuulutuse detailvaade, edit-vaate laadimine kui ka salvestamine
- vale aktiivse identiteediga edit-vorm ei avane
- keelatud olek kuvatakse enne salvestuskatset
- õige identiteedi taastamisel avaneb edit-vorm uuesti

Identiteetide laadimine:

- `get_my_identities` RPC tagastab juba identiteedi slug’i
- redundantne brauseripäring `identity_profiles` tabelisse eemaldati
- sellega eemaldati `business_members` RLS-i lõputu rekursiooni hoiatus
- identiteetide laadimine ei tekita enam korduvaid terminalihoiatusi

Kontrollid:

- authenticated RPC EXECUTE õigus: korras
- anon RPC EXECUTE õigus: puudub
- aktiivse identiteedi trigger: korras
- `current_user_has_identity_access` ühendus: korras
- eraidentiteedi vahetamine: korras
- ettevõtteidentiteedi vahetamine: korras
- võõra identiteedi blokeerimine: korras
- otsese legacy-update’i valideerimine: korras
- rollback taastas algse aktiivse identiteedi
- V2 päise brauseritest: korras
- Minu ala identiteedieraldus: korras
- kuulutuse edit-vaate identiteedieraldus: korras
- avaliku profiili isolatsioon: korras
- `business_members` rekursioonihoiatus eemaldatud
- `npm run build`: korras

# V2 avaliku profiili kompaktne ja laiendatud sisu

Avaliku profiili mobiilivaadet muudeti kasutajale paremini jälgitavaks.

Käitumine:

- järjekord on Tootenäidised, Teenused ja Müügis praegu
- vaikimisi on sisu horisontaalses kompaktses eelvaates
- Vaata kõiki avab sisu vertikaalse loendina
- nupp muutub tekstiks Vaata vähem
- Vaata vähem taastab kompaktse horisontaalse vaate
- kuulutuste filtrite kasutamine ei sulge Vaata kõiki vaadet
- filtreeritud nulltulemus jätab filtrid alles
- kuulutuste plokk puudub, kui profiilil ei ole ühtegi aktiivset kuulutust
- tootenäidiste ja teenuste plokid puuduvad, kui neis ei ole päris sisu
- ajutised tootenäidiste ja teenuste näidisandmed eemaldati

## 2026-07-26 — V2 tootenäidiste pildihalduse checkpoint

Valmis ja brauseris kontrollitud:

- tootenäidise saab luua mustandina;
- pärast mustandi salvestamist jääb vorm avatuks;
- telefonist ja arvutist saab lisada kuni 10 JPG-, PNG- või WEBP-pilti;
- ühe pildi suuruse piir on 10 MB;
- pilte saab kustutada ja põhipilti vahetada;
- ilma vähemalt ühe pildita ei saa tootenäidist avaldada;
- väline veebiaadress eemaldati haldusvormist ja seda ei kuvata klikitava lingina;
- olemasolevad vanad `image_url` ja `external_url` väärtused säilitatakse;
- migratsioonid `20260723173859` ja `20260723184319` on tootmisbaasis rakendatud;
- build, kohalik andmebaasi reset ja brauseritest õnnestusid.

Veel tegemata:

- terve tootenäidise jäädav kustutamine koos Storage’i failidega;
- avaldatud tootenäidiste ühendamine avaliku profiili pärisandmetega;
- tootenäidiste aktiivsus- ja aegumisloogika.

Lukustatud aktiivsuse põhimõte:

- müügikuulutus on aktiivne 90 päeva;
- teenus ja tootenäidis on aktiivsed 365 päeva;
- avaliku sisu sisuline muutmine alustab uut aktiivsusperioodi muutmise hetkest;
- eraldi aktiivsuse kinnitamine alustab uut perioodi kinnitamise hetkest;
- `created_at` ja esimene `published_at` ei muutu;
- ainult aktiivsuse kinnitamine ei muuda `updated_at` väärtust;
- peatatud, müüdud, mustandis või arhiveeritud sisu ei avaldata automaatselt;
- aegunud sisu kaob avalikust vaatest, kuid jääb omaniku Minu alasse alles;
- aktiivsuse pikendamine ei tõsta sisu otsingus uuesti uueks.

Järgmine väike patch on tootenäidiste `last_confirmed_at` ja
`active_until` vundament koos 365-päevase kinnitamisloogikaga.

## 2026-07-28 – V2 tootenäidiste aktiivsuse elutsükkel tootmises

Valmis ja tootmisbaasis rakendatud:

- migratsioon `20260726150000_add_product_showcase_activity_lifecycle.sql`;
- `product_showcases` tabelis on `last_confirmed_at` ja `active_until`;
- avaldatud tootenäidis on aktiivne 365 päeva;
- esmakordne avaldamine alustab aktiivsusperioodi;
- aktiivse avaldatud sisu sisuline muutmine alustab muutmise hetkest uut 365-päevast perioodi;
- aktiivse galerii muutmine alustab samuti uut 365-päevast perioodi;
- aegunud sisu muutmine ei tee seda automaatselt uuesti avalikuks;
- aegunud avaldatud sisu saab uuesti aktiivseks kinnitada RPC-ga `confirm_my_product_showcase_activity_v2`;
- aktiivsuse kinnitamine ei muuda `updated_at` väärtust;
- algne `published_at` säilib;
- aegunud tootenäidis ja selle andmebaasi pildikirjed kaovad avalikust vaatest, kuid jäävad omanikule nähtavaks;
- olemasolevad avaldatud tootenäidised said üleminekul uue 365-päevase perioodi.

Kontrollitud:

- kohalik `supabase db reset`;
- migratsiooni struktuur ja õigused;
- esmakordne avaldamine ja 365-päevane periood;
- sisumuudatuse ning galeriimuudatuse automaatne pikendamine;
- aegunud sisu vaikimisi mitteaktiveerimine;
- selgesõnaline aktiivsuse kinnitamine;
- anonüümse, võõra kasutaja ja omaniku RLS-käitumine;
- rakenduse tootmisbuild;
- tootmisbaasi dry-run;
- päris tootmismigratsioon;
- tootmisskeemi järelkontroll.

Alles jääv piirang:

- `product-showcase-images` Storage-bucket on praegu avalik;
- aegunud sisu ei leita enam profiili ega API kaudu, kuid varem teadaolev otsene avalik pildi URL võib jätkuvalt avaneda;
- täielik URL-tasemel sulgemine vajab hiljem privaatset bucket’it ja allkirjastatud URL-e.

Järgmine eraldatud UI-etapp:

- kuvada omanikule aktiivsuse tähtaeg ja olek;
- lisada 30 päeva ning 7 päeva eelhoiatused;
- lisada nupp aktiivsuse kinnitamiseks;
- kuvada aegunud sisu Minu alas taastatavana, kuid mitte avalikus profiilis.

## 2026-07-29 – V2 tootenäidiste aktiivsuse omanikuvaade

Valmis ja brauseris kontrollitud:

- tootenäidise mudel ja API laadivad väljad `last_confirmed_at` ning `active_until`;
- avaldatud tootenäidise kaardil kuvatakse aktiivsuse olek, tähtaeg ja järelejäänud päevad;
- üle 30 päeva jäänud sisu kuvatakse olekuga `Aktiivne`;
- 8–30 päeva jäänud sisu kuvatakse olekuga `Aegub varsti`;
- 1–7 päeva jäänud sisu kuvatakse tugevama hoiatusega `Aegub peagi`;
- aegunud sisu kuvatakse omanikule olekuga `Aegunud`, kuid see ei lähe avalike tootenäidiste loendurisse;
- mustandil ja arhiveeritud tootenäidisel aktiivsuse teadet ei kuvata;
- kliendipoolne aktiivsuse kell värskendub kord minutis;
- tegevusnupud, pildihaldus, arhiveerimine ja uuesti avaldamine töötavad edasi.

Teadaolev kahjutu kuvamisnüanss:

- kohe pärast `Arhiveeri` ja `Avalda` toimingut võib kasutajaliides näidata hetkeks 366 päeva;
- põhjus on see, et RPC määrab tähtaja paar sekundit pärast komponendi viimast võrdlusaega ja päevad ümardatakse üles;
- lehe värskendamisel kuvatakse 365 päeva;
- andmebaasis on aktiivsusperiood korrektselt 365 päeva ning andmeviga ei ole.

Järgmine eraldatud etapp on arhiveeritud tootenäidise turvaline jäädav kustutamine koos pildikirjete ja Storage-failide puhastamisega.

## 2026-07-30 – V2 tootenäidise jäädava kustutamise turvakiht

Tootmisbaasis rakendatud ja kontrollitud:

- jäädavalt saab kustutada ainult arhiveeritud tootenäidist;
- kustutamise ettevalmistamise RPC lukustab tootenäidise UUID-tokeniga;
- ettevalmistamine tagastab kõik galerii ja võimalike orvuks jäänud Storage-objektide teed;
- sama poolelioleva kustutamise korduv ettevalmistamine tagastab sama tokeni;
- lukustatud tootenäidise sisu, staatust ja galeriid ei saa paralleelselt muuta;
- arhiveeritud või kustutamisel olevale tootenäidisele ei saa uusi pilte üles laadida;
- lõplik RPC keeldub andmebaasiridu kustutamast, kuni Storage-kaustas on veel objekte;
- kustutamise saab enne failide eemaldamise alustamist turvaliselt tühistada;
- osalise Storage-puhastuse järel ei saa katkist tootenäidist uuesti avada, vaid kustutamine tuleb lõpule viia;
- lõplik kustutamine eemaldab tootenäidise ja kõik seotud pildiread;
- test kontrollis ka teise ettevõtteliikme kasutaja-ID kaustas oleva faili eemaldamist serverivõtmega.

Kontrollid:

- kohalik andmebaas taastati nullist;
- struktuuri- ja käitumistestid läbisid kontrolli;
- päris kohaliku Storage API käitumistest õnnestus;
- tootmise kuivproov õnnestus;
- migratsioon `20260729183000` rakendati tootmisbaasi;
- tootmisskeemi järelkontroll kinnitas kõik RPC-d, õigused, triggerid, veerud, piirangud ja poliitikad.

Selles checkpoint'is ei ole veel kasutajaliidese kustutamisnuppu. Järgmine eraldatud etapp on serveripoolne API, mis kasutab serverivõtit Storage-failide eemaldamiseks ja kutsub seejärel lõpliku kustutamise RPC-d.

## 2026-07-30 – V2 tootenäidise jäädava kustutamise serveri-API

Valmis ja täieliku kohaliku E2E-testiga kontrollitud:

- lisatud `POST /api/product-showcases/delete`;
- route nõuab `Authorization: Bearer` kasutaja access-tokenit;
- kasutaja JWT kontrollitakse serveris Supabase Authi kaudu;
- kustutamise ettevalmistamise ja lõpetamise RPC-d töötavad kasutaja JWT õigustes;
- Storage-failid eemaldatakse ainult usaldatud serverikeskkonnas service-role võtmega;
- brauser ei saa ise anda kustutatavate failide nimekirja;
- server kasutab ainult andmebaasi koostatud kustutamismanifesti;
- iga Storage’i tee kontrollitakse enne privilegeeritud kustutamist;
- tee peab kuuluma oodatud tootenäidise kausta;
- Storage’i eemaldamine toimub piiratud suurusega partiidena;
- vastused kasutavad `no-store` cache-poliitikat ja sisaldavad päringu ID-d;
- samaaegse korduskatse lõplik juba-kustutatud seis käsitletakse idempotentse õnnestumisena.

Kontrollitud turvapiirid:

- puuduv autentimine;
- vigane JSON;
- puuduv tootenäidise ID;
- vigane UUID;
- kehtetu access-token;
- mustandi jäädava kustutamise keeld.

Täielik E2E-test kontrollis:

- päris kohaliku Auth-kasutaja loomist ja sisselogimist;
- aktiivse identiteedi omandit;
- arhiveeritud tootenäidise kustutamist HTTP route’i kaudu;
- registreeritud galeriiobjekti eemaldamist;
- teise üleslaadija kasutaja-ID kaustas oleva orvuks jäänud objekti eemaldamist;
- pildiridade ja tootenäidise rea lõplikku kustutamist;
- kõigi ajutiste testiandmete puhastamist.

Järgmine isoleeritud etapp on omaniku kasutajaliidese kustutamisnupp, tugev kinnitusvaade ja haldushooki ühendamine serveri-API-ga.

## 2026-07-31 – V2 tootenäidise jäädava kustutamise kasutajaliides

Valmis ja brauseris kontrollitud:

- jäädava kustutamise nupp kuvatakse ainult arhiveeritud tootenäidisel;
- avalikku ega mustandis tootenäidist ei saa haldusvaatest jäädavalt kustutada;
- kasutaja peab enne kustutamist sisestama tootenäidise täpse pealkirja;
- pealkiri peab pärast väliste tühikute eemaldamist kattuma täpselt, sealhulgas suur- ja väiketähtede osas;
- vale või puuduv pealkiri jätab lõpliku kustutamise nupu blokeerituks;
- kinnituse tühistamine ei muuda tootenäidist, pilte ega staatust;
- kinnituse ja kustutamise ajal on teised tootenäidiste haldustoimingud blokeeritud;
- brauseri API-wrapper lisab kasutaja access-tokeni olemasolevale serveri-route'ile;
- haldushook ei luba salvestamisel, staatuse muutmisel ja kustutamisel kattuda;
- edukalt kustutatud tootenäidis eemaldatakse kohe kohalikust olekust;
- koguarv ja arhiveeritud tootenäidiste arv uuenevad kohe;
- kasutajale kuvatakse õnnestumise teade;
- lehe värskendamise järel kustutatud tootenäidis enam tagasi ei ilmu.

Brauseris kontrolliti:

- nupu õiget nähtavust eri staatuste korral;
- kinnituse avamist;
- vale nime blokeerimist;
- tühistamist;
- päris arhiveeritud tootenäidise ja selle piltide lõplikku kustutamist;
- tulemuse püsimist pärast lehe värskendamist.

Selles patch'is ei muudetud andmebaasi ega serveri-route'i. Turvaline serveri-API ja Storage'i puhastus olid valmis eelmises checkpoint'is.

## 2026-08-01 – V2 avaliku profiili tootenäidised ja interaktiivne galerii

Valmis ning brauseris kontrollitud:

- avalik profiil laadib päris tootenäidised profiili identiteedi järgi;
- avalikult kuvatakse ainult staatusega `published` tootenäidised, mille `active_until` on tulevikus;
- mustandid, arhiveeritud, aegunud, vigase aktiivsusajaga ja pildita tootenäidised jäävad avalikust vaatest välja;
- tootenäidised ja nende galerii laaditakse kahe piiratud koondpäringuga, mitte eraldi päringuga iga kaardi kohta;
- avalik päring ei küsi üleslaadija kasutaja ID-d, Storage'i sisemist teed ega tootenäidise välist URL-i;
- profiili tootenäidiste plokk peidetakse täielikult, kui avalikku sisu pole;
- kompaktne vaade kuvab kuni viis horisontaalselt keritavat kaarti;
- laiendatud vaade kuvab kõik tootenäidised responsive ruudustikus;
- mitme pildiga tootenäidisel saab pilti valida pisipiltidest;
- valitud pilti saab avada täisekraangaleriis;
- täisekraangaleriis töötavad eelmine/järgmine nupud, klaviatuuri nooled, `Escape`, taustale vajutamine ja kerimise lukustus;
- galerii nooled peituvad umbes kolme sekundi tegevusetuse järel ning ilmuvad kasutaja tegevuse korral uuesti;
- pikk kirjeldus on vaikimisi piiratud ja avaneb nupuga „Vaata rohkem“;
- kirjelduse nupp kuvatakse ainult siis, kui tekst tegelikult ei mahu;
- kitsas mobiilipaigutus, pisipiltide horisontaalne kerimine ja alumise navigatsiooni koosmõju on kontrollitud;
- nii sisse logitud kui ka anonüümne avalik profiil kuvavad sama lubatud avaliku sisu.

Production build ja TypeScripti kontroll õnnestusid pärast kirjelduse mõõtmise null-kontrolli tugevdamist.

## 2026-08-01 – Toodete vaatest kuulutusse ja tagasi samasse kohta

Valmis ning brauseris kontrollitud:

- `/v2/products` kuulutuse avamisel salvestatakse ajutine tagasipöördumise kontekst;
- kontekst sisaldab lähteaadressi, kuulutuse ID-d, lehe kerimiskohta ja kaardi asukohta vaateaknas;
- tagasipöördumise andmed asuvad ainult sama brauserivahekaardi `sessionStorage`-is;
- brauseri tagasi-nupp taastab sama kuulutuse kaardi ligikaudu samasse nähtavasse kohta;
- kuulutuse detailvaate nupp „Tagasi toodete juurde” kasutab sama taastamisvoogu;
- otse avatud kuulutusel jääb turvaliseks varuvariandiks toodete leht;
- asünkroonselt uuesti laaditavate kaartide tõttu korrigeeritakse kerimiskohta mitmes järjestikuses renderdusfaasis;
- tagasipöördumise token seotakse lähtelehe ajalookirjega, et tavaline toodete lehele liikumine ei kasutaks vana kerimiskohta;
- pärast edukat taastamist ajutine kontekst kustutatakse.

Production build õnnestus. Manuaalne test läbis nii detailvaate tagasi-nupu kui brauseri tagasi-nupu voo.

## 2026-08-01 – Avaliku profiili kuulutusest tagasi samasse sirvimiskohta

Valmis ning brauseris kontrollitud:

- avalikult profiililt kuulutuse avamisel salvestatakse sama vahekaardi ajutine tagasipöördumise kontekst;
- kuulutuse detailvaate nupp kuvab selle lähtekoha puhul teksti „Tagasi profiilile”;
- nii detailvaate tagasi-nupp kui brauseri tagasi-nupp taastavad profiili kuulutuste varasema sirvimiskoha;
- taastatakse „Vaata kõiki” avatud olek;
- taastatakse valitud poe ülem- või alamrubriik;
- taastatakse avatuks jäetud ülemrubriigi haru;
- kompaktses horisontaalses kuulutusreas taastatakse ka `scrollLeft`;
- taastamine ootab õige rubriigipäringu lõplikku valmimist;
- `resolvedScopeKey` välistab olukorra, kus eelmise rubriigi tulemusi peetakse uue filtri valmis andmeteks;
- filtreerimata, filtreeritud ja kompaktne horisontaalne voog läbivad manuaalse testi.

Production build õnnestus. Tagasipöördumise andmed jäävad ainult `sessionStorage`-isse ega lähe andmebaasi.

## 2026-08-02 – Avaliku profiili mahukad sektsioonid on vastastikku välistavad

Valmis ning brauseris kontrollitud:

- avaliku profiili tootenäidiste ja kuulutuste laiendatud olekut juhib nüüd ühine lehe taseme olek;
- korraga saab olla laiendatud ainult tootenäidiste või kuulutuste sektsioon;
- tootenäidiste „Vaata lähemalt” sulgeb avatud kuulutuste „Vaata kõiki” vaate;
- kuulutuste „Vaata kõiki” muudab laiendatud tootenäidised kompaktseks;
- poe rubriikide juhtnupud kuvatakse alles kuulutuste laiendatud vaates;
- kuulutuste kompaktseks sulgemisel lähtestatakse peidetud rubriigifilter, et eelvaade näitaks taas kõiki kuulutusi;
- kuulutuste avamisnupp jääb kättesaadavaks ka väheste kuulutuste korral, kui profiilil on poe rubriike;
- olemasolev kuulutusest tagasi profiilile taastamine saab kuulutuste sektsiooni uuesti avada ning säilitab valitud rubriigi ja sirvimiskoha;
- kitsas mobiilivaade ning sektsioonide vastastikune avamine ja sulgemine läbivad manuaalse testi.

Production build õnnestus.

## 2026-08-02 – Avaliku profiili tootenäidiste galerii puutepühkimine

Rakendatud, production build'iga ja päris telefonis kontrollitud:

- laiendatud tootenäidise kaardi põhipildil saab puuteseadmega liikuda vasakule ja paremale;
- täisekraangaleriis saab puuteseadmega liikuda vasakule ja paremale;
- vasakule pühkimine avab järgmise ning paremale pühkimine eelmise pildi;
- pühkimine nõuab vähemalt 55-pikslist horisontaalset liikumist ja horisontaaltelg peab vertikaalsest liikumisest selgelt domineerima;
- `touchAction: "pan-y"` säilitab lehe tavapärase vertikaalse kerimise;
- kompaktses horisontaalses tootenäidiste reas jääb pühkimine kaartide vahel liikumiseks;
- pühkimise järel blokeeritakse juhuslik täisekraangalerii avamine;
- ühe pildiga galerii pühkimisele ei reageeri;
- pisipildid, noolenupud, klaviatuuri vasak/parem juhtimine, `Escape` ja täisekraani sulgemine säilisid;
- noolenupud peituvad endiselt ligikaudu kolme sekundi järel.

Muudatus on `main` harus ja Verceli päris telefonivaates kontrollitud. Vasakule ja paremale pühkimine töötab nii laiendatud kaardigaleriis kui täisekraanvaates; vertikaalne kerimine, tavavajutus ja umbes kolmesekundiline noolte peitumine töötavad samuti korrektselt.

## 2026-08-02 – Avaliku profiili tootenäidiste galerii eraldati oma komponenti

Arhitektuurisprindi muudatus on valmis ja brauseris kontrollitud:

- loodi `PublicProfileProductShowcaseGallery.tsx`;
- galerii valitud pildi olek, pisipildid, eelmine/järgmine juhtimine ja täisekraanvaade liiguvad nüüd oma komponenti;
- samasse komponenti jäid klaviatuuri nooled, `Escape`, keha kerimise lukustus, noolte automaatne peitumine ja puutepühkimine;
- pühkimisjärgse juhusliku täisekraanvaate avamise tõkestus säilis;
- `PublicProfileProductShowcasesSection.tsx` vastutab nüüd sektsiooni andmete, paigutuse, kaartide ja kirjelduste eest;
- pika kirjelduse „Vaata rohkem” loogika jäi sektsiooni komponendi vastutusse;
- kasutajale nähtav käitumine ei muutunud;
- kompaktne ja laiendatud vaade, pisipildid, täisekraanvaade, pühkimine, klaviatuur ja sektsioonide vastastikune sulgemine läbivad manuaalse testi.

Production build õnnestus. Andmebaasi, avalikke päringuid ega püsivat olekut ei muudetud.

## 2026-08-02 – Avaliku profiili tootenäidise kirjeldus eraldati oma komponenti

Arhitektuurisprindi teine komponentide eraldamise samm on valmis ja brauseris kontrollitud:

- loodi `PublicProfileProductShowcaseDescription.tsx`;
- kirjelduse avatud ja suletud olek asub nüüd oma komponendis;
- samasse komponenti liiguvad tegeliku teksti ületäitumise mõõtmine, `requestAnimationFrame` ja `ResizeObserver`;
- kompaktse vaate kolme rea ning laiendatud vaate kuue rea piirangud säilisid;
- „Vaata rohkem” ja „Näita vähem” juhtimine säilis muutmata;
- `PublicProfileProductShowcasesSection.tsx` vastutab nüüd andmete, sektsiooni paigutuse, kaartide ning galerii ja kirjelduse ühendamise eest;
- varem eraldatud galerii komponent jäi muutmata;
- kasutajale nähtav käitumine ei muutunud;
- lühikese, pika ja tühja kirjelduse, mobiilivaate, galerii ning sektsioonide avamise käsitestid läbivad.

Production build õnnestus. Andmebaasi, avalikke päringuid ega püsivat olekut ei muudetud.

## 2026-08-02 – V2 teenuste pärisandmete kuvamise vundament

Teenuste esimene funktsionaalne etapp on valmis ja brauseris kontrollitud:

- loodi teenuse tüübimudel `src/entities/service/model/types.ts`;
- loodi aktiivse identiteedi teenuste lugemis-API `getMyServices.ts`;
- loodi identiteedivahetusele reageeriv hook `useMyServices.ts`;
- loodi Minu ala päris teenuste sektsioon `MyServicesSection.tsx`;
- `V2MyAreaPage.tsx` staatilised näidisteenused eemaldati;
- teenuste sektsioon kuvab nüüd aktiivse identiteedi tegelikke teenuseid;
- lisati laadimis-, vea-, puuduva identiteedi ja tühja loendi olekud;
- teenuste staatuste, hindade, asukoha, kategooria ja kirjelduse kuvamine on valmis;
- rohkem kui kolme teenuse korral on olemas „Vaata kõiki / Näita vähem” juhtimine;
- sidebar’i eksitav staatiline teenuste loendur eemaldati;
- ülemine staatiline kokkuvõttekaart ei esita enam valet teenuste arvu;
- brauseris kontrolliti nullteenustega identiteedi tühiolekut ja paigutuse säilimist.

Selles etapis ei lisatud teenuse loomist, muutmist, staatuse muutmist, piltide haldust ega avaliku profiili teenuseid. Production build õnnestus.

## 2026-08-03 – Teenuste globaalne rubriigipuu

Teenuste rubriigivundament on loodud, lokaalselt kontrollitud ja tootmisandmebaasi rakendatud:

- loodi globaalne `public.service_categories` tabel;
- rubriigid on Selqiro üldine taksonoomia, mitte identiteedi enda poe rubriigid;
- kasutajaliidese V2 esimene versioon kasutab kahte taset: ülemrubriik ja alamrubriik;
- andmebaasi self-reference mudel võimaldab hiljem sügavamaid tasemeid;
- lisati 11 aktiivset ülemrubriiki ja 54 aktiivset alamrubriiki;
- teenustele salvestatakse stabiilsed masinloetavad koodid, mitte kuvatavad nimetused;
- anonüümne ja autenditud kasutaja saavad aktiivseid rubriike lugeda;
- tavaline kasutaja ei saa globaalset taksonoomiat muuta;
- lisati root- ja child-koodi paari valideeriv funktsioon;
- lisati `services` tabeli trigger, mis tõkestab tundmatud ja valesse ülemrubriiki kuuluvad alamrubriigid;
- mustandteenus võib ajutiselt olla ilma rubriigita;
- olemasolevat teenuste lugemisvaadet ega muid V2 mooduleid ei muudetud.

Kohalik andmebaasi reset, struktuuri- ja käitumiskontroll, production build, linked dry run, tootmismigratsioon, migratsiooniajalugu ning production-skeemi kontroll läbisid.

## 2026-08-03 – V2 teenuste kahetasandiline rubriigivalik

Teenuste globaalse rubriigipuu esimene rakenduskiht on valmis ja brauseris kontrollitud:

- loodi `ServiceCategory` ja `ServiceCategorySelection` entity mudel;
- loodi aktiivsete globaalsete rubriikide read-only API;
- loodi vananenud päringu tulemusi vältiv rubriikide laadimishook;
- loodi korduvkasutatav `ServiceCategorySelector`;
- valik kuvab täpselt kahte V2 taset: ülemrubriik ja otsene alamrubriik;
- ülemrubriigi muutmisel puhastatakse eelmine alamrubriik;
- alamrubriik on valikuline;
- vigane, puuduva ülemaga või sügavama taseme väärtus ei jõua V2 valikusse;
- lisati laadimis-, vea- ja tühiolek;
- Minu ala teenuste sektsioonis ühendati read-only proovivalik;
- valikut ei salvestata ja teenust selles etapis ei looda;
- brauseris kontrolliti valikut „Transport ja autoabi → Puksiirabi”;
- tootmisbuild õnnestus.

Teenuse loomine ühendatakse sama komponendiga järgmises eraldiseisvas patch'is.

## 2026-08-04 – V2 teenuse loomine mustandina

Teenuse loomise esimene kirjutav etapp on valmis ja brauseris kontrollitud:

- lisati `SaveServiceInput` ning teenuse väljade ühised piirangud;
- lisati `saveMyService`, mis kasutab olemasolevat `save_my_service_v2` RPC-d;
- uus teenus luuakse ainult aktiivsele identiteedile ja alati olekus `draft`;
- API kontrollib pärast salvestamist tagastatud ID-d, aktiivset identiteeti ja uue teenuse mustandistaatust;
- `useMyServices` sai paralleelsalvestamist tõkestava `saveService` mutatsiooni;
- salvestatud teenus lisatakse kohe kohalikku nimekirja ja loenduritesse;
- read-only rubriigieelvaade asendati päris `ServiceDraftCreateForm` vormiga;
- vorm kasutab globaalset kahe taseme `ServiceCategorySelector` komponenti;
- ülemrubriik on loomisel kohustuslik ja alamrubriik valikuline;
- toetatud hinnatüübid on kokkuleppel, fikseeritud, alates ja tunnitasu;
- asukohaväljal tuletatakse eraisikule meelde, et kodu täpset aadressi ei sisestataks;
- teenuse kaardil kuvatakse tehniliste koodide asemel rubriikide eestikeelsed nimetused;
- pildid, muutmine, staatuse muutmine, kustutamine ja avaliku profiili teenused jäid eraldi etappidesse.

Brauseris loodi edukalt teenus „Murutraktorite hooldus ja remont”. Loendur näitas ühte mustandit, kaart kuvati inimloetava rubriigi, Paide asukoha ja tunnitasuga ning teenus jäi omaniku haldusvaatesse.

## 2026-08-04 – Minu ala tootenäidise kaardi paigutusparandus

Pika tootenäidise kirjeldusega halduskaart ei venita enam pilti kogu tekstiveeru kõrguseks:

- desktopi pildiala on fikseeritud 140 piksli kõrgusele;
- grid joondab pildi ja sisu kaardi ülaossa;
- pildi `object-cover` proportsioonid säilisid;
- kirjeldus kuvatakse halduskaardil nelja rea eelvaatena;
- täielik kirjeldus säilib andmebaasis ja on endiselt avatav nupu „Muuda” kaudu;
- lühikeste kirjelduste, staatuse, tegevusnuppude ja mobiilivaate loogikat ei muudetud.

Brauseritest kinnitas, et pika tekstiga kaart on taas kompaktne ja pilt ei veni.

## 2026-08-04 – V2 teenuse mustandi muutmine

Olemasoleva teenuse mustandi muutmise etapp on valmis ja brauseris kontrollitud:

- mustandteenuse kaardile lisati nupp „Muuda”;
- muutmisvorm kasutab sama valideerimist ja globaalset rubriigivalikut nagu loomise vorm;
- vorm täidetakse teenuse olemasolevate väärtustega;
- salvestamisel saadetakse `save_my_service_v2` RPC-le olemasolev teenuse ID;
- hook kontrollib, et teenus leidub aktiivse identiteedi nimekirjas ja selle staatus on `draft`;
- andmebaasist tagastatud teenuse identiteeti ja mustandistaatust kontrollitakse uuesti;
- muutmise ajal on avatud ainult üks teenusevorm ning uue teenuse loomise kaart on peidetud;
- tühistamine sulgeb vormi ilma teenust muutmata;
- edukas salvestamine uuendab kaarti kohe ilma lehe värskendamiseta;
- vormis veel puuduvad pildi- ja koordinaadiväljad säilitatakse muutmisel;
- avaldamine, arhiveerimine, pildihaldus, kustutamine ja avaliku profiili teenused jäid eraldi etappidesse.

Brauseritest kinnitas mustandi väärtuste muutmise, eduteate, säiliva mustandistaatuse ja lehe värskendamise järel püsivad andmed. Avaldatud ning arhiveeritud teenuse käsitsi kontroll jäi lifecycle-etappi, sest nende staatuste kasutajaliidest ei ole veel lisatud.

## 2026-08-05 – V2 teenuse olekute elutsükkel

Teenuse olekute elutsükkel on valmis ja brauseris täielikult kontrollitud:

- lisati `setMyServiceStatus`, mis kasutab ainult `set_my_service_status_v2` RPC-d;
- lubatud olekusiirded on `draft → published`, `published → archived` ja `archived → draft`;
- hook kontrollib enne kirjutamist aktiivset identiteeti, teenuse omandit, praegust olekut ja lubatud järgmist olekut;
- samaaegne loomine, muutmine või teine olekumuutus on tõkestatud;
- pärast RPC-d kontrollitakse tagastatud teenuse ID-d, identiteeti ja olekut;
- avaldamise korral kontrollitakse ka `published_at` olemasolu;
- olekupõhised tegevused on „Avalda”, „Arhiveeri” ja „Taasta mustandiks”;
- „Muuda” jääb nähtavaks ainult mustandteenusele;
- kaardi olek, tegevusnupud ja loendurid uuenevad kohe ilma lehe värskendamiseta;
- õnnestumis- ja veateated kuvatakse teenuste sektsioonis;
- uut migratsiooni ei olnud vaja, sest tabel, olekud ja turvaline RPC olid tootmisbaasis juba olemas;
- pildid, kustutamine, avaliku profiili teenusevaade ja teenuste otsing jäid eraldi etappidesse.

Brauseritest läbis kogu ahela: mustand avaldati, avalik teenus arhiveeriti ja arhiveeritud teenus taastati mustandiks. Iga sammu järel kontrolliti olekumärki, tegevusnuppe, loendureid ja püsivust pärast lehe värskendamist.

## 2026-08-05 – Turvaline V2 teenusepiltide vundament

Teenusepiltide andmebaasi- ja Storage-vundament on loodud, lokaalselt kontrollitud ning tootmisandmebaasi rakendatud:

- loodi identity-owned `public.service_images` tabel;
- iga pildirida seotakse teenuse, identiteedi ja üleslaadijaga;
- piltidel on `original_url`, tulevaste tuletiste `medium_url` ja `thumb_url`, Storage'i tee, järjestus ning põhipildi märge;
- teenusel saab olla maksimaalselt üks `is_primary = true` pilt;
- trigger tõkestab pildi sidumise teise identiteedi teenusega;
- anonüümne lugemine on lubatud ainult avaldatud teenuse piltidele;
- identiteedi liikmed saavad lugeda ka enda mustandi ja arhiveeritud teenuse pilte;
- tabelisse kirjutamine jääb tulevaste SECURITY DEFINER RPC-de kaudu tehtavaks;
- loodi avalik `service-images` bucket 10 MB failipiirangu ning JPG, PNG ja WEBP tüüpidega;
- Storage'i üleslaadimine, loetlemine ja kustutamine on lubatud ainult sisse logitud kasutaja enda tee all ning ainult aktiivse identiteedi mustandteenusele;
- teenuse pilt jääb vabatahtlikuks ja lifecycle ei nõua avaldamiseks pilti;
- selles etapis ei lisatud veel pildi registreerimise, põhipildi valimise ega kustutamise RPC-sid ega kasutajaliidest.

Kohalik reset, struktuuri-, RLS-, Storage- ja õiguste kontroll, production build, linked dry run, tootmismigratsioon, migratsiooniajalugu, production-skeem ning bucket'i seaded läbisid kontrolli.

## 2026-08-05 – Turvalised V2 teenusepiltide RPC-d

Teenusepiltide serveripoolne kirjutuskiht on valmis, lokaalse autentitud E2E testi läbinud ja tootmisandmebaasi rakendatud:

- lisati `add_my_service_image_v2`;
- lisati `set_my_service_primary_image_v2`;
- lisati `delete_my_service_image_v2`;
- kõik kolm RPC-d töötavad ainult sisse logitud kasutajale ja aktiivse identiteedi teenusele;
- pildihaldus on lubatud ainult `draft` olekus teenusel;
- Storage'i tee peab algama autentitud kasutaja ja teenuse ID-ga;
- server jõustab maksimaalselt 10 pilti teenuse kohta;
- esimene pilt muutub automaatselt põhipildiks;
- põhipildi muutmine viib valitud pildi järjestuse algusesse ja sünkroonib `services.image_url` väärtuse;
- kustutamine tagastab Storage'i tee ja URL-id, järjestab allesjäänud pildid ümber ning valib deterministliku uue põhipildi;
- viimase pildi kustutamine on lubatud ning see tühjendab `services.image_url` väärtuse;
- anon-rollil ei ole RPC-de käivitamisõigust;
- brauseri üleslaadimise ja pildihalduse UI jäi järgmisse eraldiseisvasse etappi.

Kohalik E2E test kontrollis 10 pildi lisamist, 11. pildi tagasilükkamist, arhiveeritud teenuse kaitset, põhipildi vahetamist, põhipildi kustutamise fallback'i, Storage'i manifesti ning viimase pildi eemaldamist. Production build, linked dry run, tootmismigratsioon, migratsiooniajalugu, post-push dry run ja production-skeemi kontroll läbisid.

## 2026-08-05 – V2 teenusepiltide TypeScripti andmekiht

Teenusepiltide browser- ja serveriandmekiht on loodud:

- lisati `ServiceImage` ja `ServiceImageRow` mudelid;
- lisati andmebaasiridade range mapper ning deterministlik sortimine;
- lisati teenusepiltide laadimine;
- lisati JPG-, PNG- ja WEBP-failide kontroll ning 10 MB failipiirang;
- failid laaditakse `service-images` bucket'isse teega `<user-id>/<service-id>/<fail>`;
- lisamine registreeritakse `add_my_service_image_v2` RPC kaudu;
- enne edukat RPC commit'i koristatakse ebaõnnestunud üleslaadimise Storage'i objekt;
- pärast edukat RPC commit'i Storage'i objekti enam kompenseerivalt ei kustutata, et andmebaasirida ei jääks puuduvale failile viitama;
- põhipilti muudetakse `set_my_service_primary_image_v2` RPC kaudu;
- kustutamine käib autenditud Next.js route'i kaudu;
- route kutsub omaniku RPC-d kasutaja Bearer-tokeniga ja kasutab `service_role` klienti ainult RPC tagastatud Storage'i objekti eemaldamiseks;
- klient ei saa Storage'i teed kustutamisroute'ile ette anda;
- Storage'i koristamise ebaõnnestumine tagastatakse eraldi `storageCleanupFailed` lipuna;
- production build läbis.

Teenusepiltide haldusliidest selles etapis veel ei lisatud.

## 2026-08-05 – V2 teenusepiltide haldus ja kompaktsed mobiilikaardid

Mustandteenuste pildihaldus on Minu ala teenusekaardiga ühendatud ja telefonis kontrollitud:

- teenuse pildid laaditakse alles halduri avamisel;
- lisada saab korraga mitu JPG-, PNG- või WEBP-faili;
- serveri kümne pildi piirangule lisati kasutajaliidese allesjäänud kohtade kontroll;
- esimene pilt muutub automaatselt põhipildiks;
- põhipilti saab vahetada ilma lehe värskendamiseta;
- tavalise, põhipildi ja viimase pildi saab eemaldada;
- põhipildi muutmine ja kustutamine uuendavad teenusekaardi `imageUrl` väärtuse kohalikus olekus;
- Storage'i koristusvea korral kuvatakse eraldi hoiatus;
- pildihaldus kuvatakse ainult `draft` olekus teenusele;
- pilditoimingu ajal lukustatakse sama teenuste ploki muud kirjutustoimingud.

Lisaks muudeti Minu ala teenuse- ja tootenäidiste kaardid kitsal ekraanil kompaktseks:

- pilt asub vasakul ja põhisisu paremal;
- pealkiri, kategooria, kirjeldus ja staatusemärgid kasutavad mobiilis väiksemat geomeetriat;
- hind jääb teenuse tekstiveergu;
- tegevusnupud kasutavad automaatselt saadaolevat laiust;
- tahvli- ja desktopipaigutus säilis.

Production build läbis ning teenusepiltide lisamine, põhipildi vahetamine, kustutamine ja kitsas mobiilivaade kontrolliti brauseris.

## 2026-08-05 – Mobiilse teenusepildi valija deploy-parandus

Android/Xiaomi telefonis avanes galerii, kuid valitud pilt ei jõudnud enne parandust teenusepiltide töötlemisse. Paranduse deploy-versioon:

- lubab süsteemsel fotovalijal avada kõik pildivormingud `accept="image/*"` kaudu;
- ei nulli File input'i kohe pärast galerii sulgemist;
- nullib valiku enne järgmist avamist ja pärast faili töötlemise lõppu;
- tuvastab JPG-, PNG- ja WEBP-faili tüübi ka faililaiendi järgi;
- proovib HEIC/HEIF faili brauseris JPG-ks teisendada;
- vähendab väga suure mobiilifoto pikema külje kuni 3200 pikslini;
- kuvab teisendusvea korral selge platvormineutraalse teate;
- production build läbis.

See checkpoint push'ib paranduse GitHubi, et Vercel saaks luua uue production deployment'i. Telefonitest tehakse pärast uue deployment'i valmimist.

## 2026-08-08 – Avaldatud teenused avalikul profiilil

Avalikule V2 profiilile lisati identiteedipõhine read-only teenuste sirvimine.

Valmis:

- eraldi avalik teenusemudel, mis ei väljasta kasutaja ID-d, Storage'i sisemist teed ega täpseid koordinaate;
- avalik API pärib ainult `published` teenuseid ja kontrollib staatust ka kliendipoolses mapperis;
- teenusepildid loetakse `service_images` tabelist, järjestatakse põhipildi, `sort_order` ja loomise aja järgi ning vana `services.image_url` jääb varuvariandiks;
- eraldi hook avaliku profiili identiteedi teenuste laadimiseks;
- teenuse rubriigi ja alamrubriigi eestikeelsed nimetused;
- asukoha, kirjelduse ning `fixed`, `from`, `hourly` ja `contact` hinnatüübi kuvamine;
- pika kirjelduse „Vaata rohkem / Näita vähem” juhtimine;
- teenuste eelvaaterida ja laiendatud adaptiivne ruudustik;
- teenused liideti eksklusiivsesse `showcases / services / listings` laiendamisolekusse;
- desktop- ja kitsas mobiilivaade läbisid brauseritesti;
- mustand- ja arhiveeritud teenused avalikul profiilil ei kuvata;
- andmebaasimigratsiooni polnud vaja, sest olemasolev RLS lubab anonüümset lugemist ainult avaldatud teenustele ja nende piltidele.

Praegune teadlik piir:

- teenuse avalikul kaardil ei saa veel pilte vahetada, suureks avada ega mobiilis pühkida;
- teenuste ja „Müügis praegu” pildiakna geomeetria ühtlustatakse hiljem tootenäidiste pildialaga, pärast teenuste galerii valmimist.

## 2026-08-08 – Avaliku profiili teenusegalerii

Avaliku profiili teenusekaartide pildiala sai eraldatud
`PublicProfileServiceGallery` komponenti.

Valmis käitumine:

- kompaktse teenusekaardi pildiala jäi kõrgusega `h-36`;
- laiendatud teenusekaardi pildiala jäi kõrgusega
  `h-48 sm:h-52`;
- teenuse põhipilt avaneb täisekraanvaates;
- mitme pildi korral kuvatakse pildiloendur;
- laiendatud kaardil kuvatakse valitavad pisipildid;
- pilte saab vahetada pisipiltide, nuppude,
  klaviatuuri noolte ja puutepühkimisega;
- `Escape`, sulgemisnupp ja taust sulgevad
  täisekraanvaate;
- pühkimisjärgne sünteetiline vajutus ei ava
  kogemata täisekraanvaadet;
- vana `services.image_url` jääb varuvariandiks,
  kui seotud `service_images` ridu ei ole.

`PublicProfileServicesSection` vastutab endiselt
teenuste laadimise, sektsiooni paigutuse, kaartide
teksti ja laiendamislepingu eest. Galerii vastutab
ainult teenuse piltide interaktsiooni eest.

Production build ja desktopi manuaalne brauseritest
õnnestusid. Telefonitest tehakse pärast GitHubi push'i
ja Verceli deployment'i. Andmebaasi, migratsioone,
avalikke päringulepinguid ega Storage'i reegleid ei
muudetud.

## 2026-08-12 – Minu ala tootenäidise detail-eelvaade

Minu ala tootenäidise halduskaart sai vaatamise ja
haldamise vahel selge piiri.

Valmis käitumine:

- tootenäidise pilt avab omaniku detail-eelvaate;
- pealkiri ja rubriik avavad sama detail-eelvaate;
- lühikirjeldus avab sama detail-eelvaate;
- Muuda, Avalda, Peida, Arhiveeri, Taasta mustandiks
  ja kustutamise kontroll jäävad vaatamislinkidest
  eraldi;
- detailmarsruut on `/v2/showcase/[id]`;
- Minu alast avamisel kasutatakse `from=my-area`
  tagasipöördumise konteksti;
- mustandit, avaldatud ja arhiveeritud tootenäidist
  saab aktiivse identiteedi omanik detailvaates
  kontrollida;
- detailvaade kasutab olemasolevat tootenäidise
  galeriid;
- aktiivse identiteedi vahetamine laadib
  identiteedist sõltuva detailroute'i uuesti;
- mobiili alumine navigatsioon on detailvaates
  peidetud.

Lisati ühine Minu ala sisu tagasipöördumise alus.
See salvestab samas brauserivahekaardis sisu ID,
kaardi asukoha ekraanil, scrollipositsiooni ja
ajalooseisundi tunnuse. Tagasi jõudes joondatakse
sama kaart pärast dünaamiliste sektsioonide
laadimist uuesti, mistõttu kaart taastub samale
ekraanikõrgusele.

Muudatus ei lisa andmebaasi, migratsiooni, RPC,
RLS-i ega Storage'i muudatusi. Production build ja
manuaalne brauseritest õnnestusid.

## 2026-08-13 – Minu ala teenuse detail-eelvaade

Minu ala teenusekaardil on vaatamine ja haldamine
nüüd selgelt eraldatud.

Valmis käitumine:

- teenuse pilt avab omaniku detail-eelvaate;
- pealkiri koos rubriigi ja asukohaga avab sama vaate;
- lühikirjeldus avab sama vaate;
- hind jääb vaatamislinkidest välja;
- Muuda, Avalda, Arhiveeri, Taasta mustandiks ja
  teenusepiltide haldus jäävad vaatamislinkidest
  eraldi;
- detailmarsruut on `/v2/service/[id]`;
- mustandit, avaldatud ja arhiveeritud teenust saab
  aktiivse identiteedi omanik detailvaates kontrollida;
- detailvaade kuvab kogu kirjelduse, rubriigi,
  hinnainfo, asukoha, staatuse ja avaldamise aja;
- detailvaade kasutab olemasolevat teenusegaleriid;
- aktiivse identiteedi vahetamine laadib
  identiteedist sõltuva detailroute'i uuesti;
- mobiili alumine navigatsioon on detailvaates
  peidetud.

Teenused kasutavad sama Minu ala tagasipöördumise
alust nagu tootenäidised. Tagasi tulles taastatakse
sama teenusekaart eelmisele ekraanikõrgusele. Kui
teenus oli esimese kolme kaardi järel peidetud,
avatakse tagasitulekul automaatselt uuesti kogu
teenuste loend ja seejärel taastatakse õige kaart.

Muudatus ei lisa andmebaasi, migratsiooni, RPC,
RLS-i ega Storage'i muudatusi. Production build ja
manuaalsed brauseritestid õnnestusid.

## 2026-08-13 – Avaliku profiili kaartide geomeetria

Avaliku profiili tootenäidiste, teenuste ja
„Müügis praegu” kaartide pildi- ning kaardigeomeetria
on ühtlustatud. Visuaalseks etaloniks jäi
tootenäidise kaart.

Valmis muudatused:

- teenuse kompaktkaart kasutab nüüd 250 px laiust;
- kuulutuse kompaktkaart kasutab nüüd 250 px laiust;
- kõigi kolme sisutüübi kompaktpilt on sama kõrgusega;
- teenuse avatud galerii kasutab `h-52 sm:h-56`
  kõrgust;
- kuulutuse avatud pildiala kasutab sama kõrgust;
- teenuse, tootenäidise ja kuulutuse avatud vaade
  kasutab kahte veergu;
- „Müügis praegu” sektsiooni kest kasutab sama
  ümardust ja padding'ut nagu teised sisusektsioonid;
- kitsas vaates säilib horisontaalne sirvimine ja
  osaliselt nähtav järgmine kaart;
- kuulutuse detailvaade ning põhipildi all olevad
  pisipildid jäid muutmata;
- teenusegalerii, kuulutuse avamine ja
  tagasipöördumine jäid muutmata.

Production build, desktopi kompakt- ja avatud vaated
ning arvutis simuleeritud kitsas vaade on kontrollitud.
Päris telefoni production-test tehakse pärast push'i.

Muudatus ei puuduta andmebaasi, migratsioone, RPC-sid,
RLS-i ega Storage'i.

## 2026-08-13 – Avaliku profiili sisutüüpide värvitoonid

Avaliku profiili kolm peamist sisusektsiooni said
selgelt eristatava, kuid heleda visuaalse identiteedi:

- tootenäidised kasutavad indigo-sinist tooni;
- teenused kasutavad teal-rohelist tooni;
- „Müügis praegu” kuulutused kasutavad amber-oranži
  tooni.

Iga sektsioon kasutab nüüd:

- väga heledat toonitud tausta;
- sama värvi piiri;
- 6 px värvilist ülaserva;
- toonitud pillikujulist sektsioonisilti;
- toonitud outline-tegevusnuppu;
- valgeid sisukaarte hea loetavuse säilitamiseks.

Eristus ei sõltu ainult värvist: tekstilised sildid
„Tootenäidised”, „Teenused” ja „Kuulutused” jäävad
alati nähtavaks.

Kaartide geomeetria, horisontaalne sirvimine,
galeriid, kuulutuste filter, detailvaated,
tagasipöördumine ning olemasolev sektsioonide
avamise ja sulgemise loogika jäid muutmata.

Kasutaja otsus: eraldi accordion'i või uut
sektsioonide sulgemise loogikat praegu ei lisata.
Tulevikus peab turu eri sisutüüpide disain kasutama
sama semantilist värvisüsteemi, et kasutaja saaks
asukoha sisutüübi järgi kohe aru.

Production build ja desktopi brauserivaade on
kontrollitud. Päris telefoni production-test tehakse
pärast push'i.

Muudatus ei puuduta andmebaasi, route'e, andmekihti,
RLS-i ega Storage'it.

## 2026-08-14 – V2 toodete discovery värvisüsteem

V2 toodete discovery kasutab nüüd avaliku profiiliga
sama semantilist sisutüüpide värvisüsteemi:

- müügikuulutused ja tooted kasutavad amber-oranži;
- toodete juurde kuvatav seotud teenuste riba kasutab
  teal-rohelist;
- indigo jääb tootenäidiste ja portfoolio tähiseks.

Muudetud said:

- toodete sisutüübisildid;
- aktiivsed toolbar'i ja sortimise valikud;
- asukohavaliku aktiivne olek;
- filtriploki dekoratiivne taust;
- esiletõstetud toodete sektsioon;
- päris kuulutuste tulemuste sektsioon;
- seotud teenuste sektsioon;
- kuulutusekaardi klaviatuurifookus.

Hero põhistruktuur ja sisukaardid jäävad valgeks või
neutraalseks. Funktsionaalsed edu-, vea- ja
esiletõstmisvärvid jäid eraldi olekuvärvideks.

Andme- ja käitumisleping jäi muutmata:

- päris tulemused laaditakse endiselt olemasoleva
  V2 listing entity API kaudu;
- päringu piir on endiselt 30 tulemust alates
  offset'ist 0;
- nearby ja üldise turu RPC-d jäid muutmata;
- kuulutuse detaili avamine ja toodete vaatesse
  tagasipöördumine jäid muutmata.

Praegune `/v2/products` on hübriidvaade:
esiletõstetud tooted ja seotud teenused on veel
näidisandmed, alumine tulemuste sektsioon kasutab
päris kuulutusi.

Production build ja desktopi brauseritest läbivad.
Päris telefoni production-test tehakse pärast push'i.

Järgmine värvietapp on `/v2/services` teal-identiteet.
Pärast värvisüsteemi lõpetamist liigume V2
funktsionaalsuse auditi ning AI-abiga kuulutuse
lisamise juurde.

## 2026-08-14 – V2 teenuste discovery teal-värvisüsteem

V2 teenuste discovery kasutab nüüd kogu lehel sama
teal-rohelist sisutüübi identiteeti.

Teal-identiteet rakendati:

- hero „Teenused” pill-sildile;
- teenuseotsingu fookusele;
- vaikimisi aktiivsele „Sinu lähedal” valikule;
- esiletõstetud teenuste sektsioonile;
- kiirete teadete sektsioonile;
- tavaliste teenusetulemuste sektsioonile;
- sektsioonide ülaribadele, pill-siltidele ja
  „Vaata kõiki” tegevusnuppudele;
- teenusekaartide tüübimärkidele;
- kiire teate kaardi piirile;
- teenuse detailmodaali piirile ja tüübimärgile.

Kõik sisukaardid jäid valgeks. Peamised kaardi
tegevusnupud jäid mustaks, et tegevushierarhia oleks
selge.

Käitumisleping jäi muutmata:

- `featuredServices`, `quickUpdates` ja
  `normalServices` on endiselt kohalikud
  näidisandmed;
- kaartide avamine kasutab endiselt lokaalset
  `selectedService` olekut;
- detailmodaal ja selle sulgemine jäid muutmata;
- route'e, API-sid, Supabase'i ega andmebaasi ei
  muudetud.

Production build ja desktopi brauseritest läbivad.
Päris telefoni production-test tehakse pärast push'i.

Sellega on V2 põhivaadete semantiline värvisüsteem
disainitasemel valmis:

- tootenäidised / portfoolio — indigo;
- teenused — teal;
- müügikuulutused / turu tooted — amber.

Järgmine suurem etapp on V2 puuduva funktsionaalsuse
audit. Esimene suur prioriteet on AI-abiga kuulutuse
lisamine V2-s.

## 2026-08-15 – V2 Leia-navigeerimine

V2 mobiili põhimenüü kasutab nüüd senise „Turg”
asemel laiemat „Leia” sihtkohta:

- alumises navis säilis viis kohta:
  Avaleht, Leia, Müü, Sõnumid ja Minu ala;
- Leia kasutab ostukoti asemel luubiikooni;
- Leia avab vaikimisi `/v2/products`;
- Leia on aktiivne nii `/v2/products`,
  `/v2/services` kui ka tulevasel `/v2/jobs`
  discovery-harul;
- kuulutuse, teenuse ja tootenäidise detailvaadete
  senine alumise navi peitmine jäi muutmata.

Avalehe otsingukaardid on nüüd selge käitumisega:

- „Vaata tooteid” avab `/v2/products`;
- „Leia teenus” avab `/v2/services`;
- „Tulekul” on mitteklikitatav tulevikuseisund.

Lisati jagatud
`V2DiscoveryTypeSwitcher`, mida kasutavad nii
toodete kui teenuste discovery-leht.

Switcher kuvab alati:

- Tooted — aktiivsena amber;
- Teenused — aktiivsena teal;
- Töö — nähtav, kuid „Tulekul” ja mitteklikitatav.

Popup-menüüd ega täiendavat bottom sheet'i ei
lisatud. Otsingu, filtrite, tulemuste, teenuste
näidisandmete, detailmodaali, müügivoo, sõnumite ja
identiteedivahetuse käitumist ei muudetud.

Production build ning kohalik lai ja kitsas
brauseritest läbivad. Production-telefoni kontroll
tehakse pärast deployment'i.

Järgmine suurem etapp on V2 puuduva funktsionaalsuse
audit. Esimene suur prioriteet on AI-abiga kuulutuse
lisamine V2-s.

## 2026-08-15 – V2 kuulutuse lisamise vormialus

Lisati eraldatud V2 kuulutuse loomise route:

- `/v2/sell`.

Uus vormialus on pildipõhine ja toetab praegu:

- telefoni kaamera valikut;
- galerii valikut;
- mitme pildi lisamist;
- kuni 10 pilti;
- JPG-, PNG- ja WEBP-algfailide kontrolli;
- kuni 25 MB algfaili kontrolli;
- kohalikke pildieelvaateid;
- piltide järjestamist;
- pildi eemaldamist;
- esimese pildi tulevase põhipildina tähistamist;
- valikulist pealkirja;
- valikulist kirjeldust.

Pealkirja ja kirjelduse jaoks lisati väljade päritolu
mudel:

- `empty` — väli on tühi;
- `ai` — välja täitis AI;
- `user` — kasutaja sisestas või muutis väärtust.

AI ühendamiseks on olemas merge-reegel, mille järgi
kasutaja väärtust ei kirjutata vaikides üle.
Tühja või AI-päritolu välja saab tulevane AI analüüs
täita või värskendada.

Selles checkpoint'is ei tehta veel:

- AI päringut;
- piltide serverisse laadimist;
- kuulutuse mustandi loomist;
- andmebaasi salvestamist;
- automaatset avaldamist.

Mobiili keskne „Müü” nupp jääb seni töötava `/sell`
voo peale. `/v2/sell` on eraldi testitav aadress ning
vana voog saab jätkuvalt kuulutusi päriselt avaldada.

Production build ja kohalik kitsas vaade läbivad.
Kasutaja kinnitas piltide lisamise, järjestamise,
eemaldamise ning pealkirja ja kirjelduse sisestamise.

Järgmine eraldatud etapp on piltide ettevalmistamine
AI jaoks ning autentitud analüüsipäringu laiendamine
valikulise pealkirja ja kirjeldusega.

## 2026-08-17 – Energy, reklaami ja esiletõstmise lihtne leping

Selqiro vana Free / Premium / Business osalusmudel on
asendatud Energy-põhise suunaga.

Põhimõte:

- kõik kontod osalevad marketplace'is võrdsetel
  alustel;
- tavaline kuulutamine, otsimine, teenuste pakkumine
  ja suhtlus ei vaja Energy't;
- Energy annab valikulisi lisavõimalusi;
- tulevased Starter, Professional, Business ja
  Enterprise paketid annavad eelkõige rohkem Energy't,
  parema ühikuhinna või ettevõtte tööriistu;
- uus kasutaja võib saada piiratud, rahaks
  mittevahetatavat tervitus-Energy't;
- vana Premium-põhine AI päevapiir tuleb enne V2 AI
  analüüsi avalikku kasutamist eemaldada.

Esimene reklaami- ja esiletõstmise leping peab jääma
lihtsaks:

- üks ühine kampaaniasüsteem;
- kaks paigutust: `top_ad` ja `featured`;
- üks fikseeritud Energy hind;
- üks fikseeritud periood, alguses näiteks 7 päeva;
- reklaamitakse juba olemasolevat avalikku Selqiro
  sisu;
- eraldi bänneripilti ega vabalt sisestatavat
  reklaamteksti V1-s ei ole;
- admini põhitoimingud on kinnita, lükka tagasi,
  peata ja lõpeta.

### Reklaam

Reklaam on kitsas horisontaalne riba avalehe või
discovery-lehe ülemises osas.

Reeglid:

- korraga kuvatakse üks reklaam;
- reklaam ei ole sticky;
- reklaam ei vilgu, animeeru ega vahetu taimeriga;
- reklaam ei kata sisu ega nõua sulgemist;
- uus sobiv reklaam võib valituks osutuda lehe
  avamisel, lehele tagasi tulles, refresh'il või
  turukonteksti muutmisel;
- lihtne sessioonipõhine segatud järjekord näitab
  võimalusel kõik sobivad kampaaniad enne kordusi;
- sama kampaaniat ei korrata kohe, kui alternatiive
  leidub;
- esimese versiooni sihtimine kasutab kasutaja valitud
  turupiirkonda, mitte vabalt joonistatavat
  kilomeetriraadiust.

Reklaam kasutab olemasolevat põhipilti väikese
ruudu- või 4 : 3 pisipildina. Profiilireklaam kasutab
avatari või logo. Eraldi laia reklaamipildi lisamist
ei nõuta.

Reklaamiriba sisaldab:

- silti „Reklaam”;
- reklaamija nime;
- piirkonda;
- sisutüübi märgist;
- pealkirja ja sobivat metaandmet;
- ühte tegevusnuppu.

### Esiletõstetud sisu

Esiletõstetud kuulutus või teenus:

- kuvatakse eraldi „Esiletõstetud” rubriigis;
- jääb samal ajal orgaaniliste tulemuste jaoks
  sobivaks;
- võib hiljem ilmuda ühe tasulise vahekaardina
  orgaaniliste tulemuste vahel;
- peab läbima sama staatuse, sisutüübi, kategooria,
  piirkonna ja otsingurelevantsuse kontrolli;
- ei pääse tasu tõttu valesse kategooriasse või
  piirkonda;
- saab märgise
  „Esiletõstetud · tasuline nähtavus”.

Ühe tulemuste loendi sees kuvatakse sama objekt ainult
üks kord. Kui objekt paigutatakse tasulisse
vahepositsiooni, jäetakse selle teine orgaaniline
koopia samalt tulemuste lehelt ära.

Kui sama objekt on sellel lehevaatamisel valitud nii
ülemiseks reklaamiks kui esiletõstetud paigutuseks,
valitakse teise paigutuse jaoks võimalusel teine
kampaania.

Esimeses versioonis lisatakse ainult üks ülemine
reklaamikoht. Eraldi teist lehe keskosa reklaami ei
lisata, sest esiletõstetud kaardid täidavad
sisupõhise tasulise nähtavuse rolli.

See checkpoint dokumenteerib otsused ega lisa veel
reklaami-, kampaania- või Energy andmebaasitabeleid.

## 2026-08-17 – Identity-põhine Energy wallet ja append-only ledger

Lisati esimene päris Energy andmebaasialus:

- `supabase/migrations/20260817130000_add_energy_wallet_foundation.sql`.

Wallet kuulub Selqiro identiteedile, mitte otse
kasutajakontole. Seetõttu:

- eraisiku aktiivsel identiteedil on oma wallet;
- ettevõtte identiteedil on ühine wallet;
- ettevõtte volitatud liikmed kasutavad ettevõtte
  identiteedi wallet'it;
- aktiivse identiteedi vahetamisel vahetub ka Energy
  kontekst.

`energy_wallets` hoiab eraldi:

- `available_paid`;
- `available_bonus`;
- `reserved_paid`;
- `reserved_bonus`.

See eraldab ostetud, boonus- ja poolelioleva toimingu
jaoks reserveeritud Energy.

`energy_ledger_entries` on append-only sündmuste
ajalugu. Toetatavad sündmusetüübid on:

- `paid_grant`;
- `bonus_grant`;
- `reserve`;
- `commit`;
- `release`;
- `adjustment`.

Olemasolevat ledger'i rida ei saa muuta ega kustutada.
Parandus peab tulema uue sündmusena.

Igal sündmusel on stabiilne `operation_key`.
Unikaalsed indeksid blokeerivad:

- sama toimingu sama sündmuse topeltlisamise;
- sama toimingu jaoks korraga nii `commit` kui
  `release` lõpptulemuse.

Lisati aktiivse identiteedi turvalised RPC-d:

- `ensure_my_energy_wallet_v2`;
- `get_my_energy_wallet_v2`;
- `get_my_energy_ledger_v2`.

Wallet'i loomine on idempotentne. Kasutaja ei anna
RPC-le ise identiteedi ID-d; andmebaas kasutab
`require_my_active_identity_v2()` tulemust.

Omaniku ajalugu tagastab ainult `public_metadata`.
`internal_metadata` jääb serveri, maksepakkuja,
AI-kulu ja admini sisemiste andmete jaoks.

Tabelite otsekirjutus on authenticated kasutajalt
eemaldatud. Service role saab tulevikus kasutada
turvalisi Energy operatsioone.

Kohalikult läbisid:

- production build;
- täielik Supabase `db reset`;
- migratsioonide rakendamine;
- wallet'i idempotentsuse SQL test;
- omaniku saldo- ja ajaloo-RPC test;
- duplikaatsündmuse blokeerimise test;
- append-only mutatsioonikaitse test.

Selles checkpoint'is ei lisatud veel:

- tervitus-Energy grant'i;
- reserve / commit / release toimingufunktsioone;
- AI Energy hinda;
- Premium-põhise AI piiri eemaldamist;
- Energy UI pärisandmeid;
- makseid;
- reklaami või esiletõstmise kampaaniaid.

Production-andmebaasi migratsiooni see checkpoint
automaatselt ei rakenda. Migratsioon lisatakse
versioonihaldusse eraldi turvaliseks deploy'ks.

## 2026-08-17 – Admini ühekordne test-Energy seed

Lisati migratsioon:

- `supabase/migrations/20260817150000_add_admin_test_energy_seed.sql`.

Migratsioon annab igale migratsiooni rakendamise ajal
aktiivsele adminile ühe korra 5000 boonus-Energy't.

Põhimõtted:

- admin tuvastatakse `admin_users` tabeli aktiivse
  kirje kaudu;
- Energy läheb selle identiteedi wallet'ile, mis on
  admini jaoks seedi esmakordsel rakendamisel aktiivne;
- privaatse identiteedi puhul peab identiteet kuuluma
  samale kasutajale;
- ettevõtte identiteedi puhul peab kasutajal olema
  aktiivne liikmelisus;
- Energy lisatakse `available_bonus` saldole;
- `available_paid` ei muutu;
- ledger'i sündmus on `bonus_grant`;
- feature on `admin_test_energy`;
- operation key on kasutajapõhine:
  `admin-test-energy:v1:<user-id>`.

Kasutajapõhine unikaalne indeks tagab, et sama admin
ei saa uut test-Energy toetust ka siis, kui tema
aktiivne identiteet hiljem muutub.

Funktsioon
`grant_active_admin_test_energy_v2()` on:

- `SECURITY DEFINER`;
- käivitatav ainult `service_role` poolt;
- `authenticated` ja `anon` rollidele keelatud;
- idempotentne.

Migratsioon käivitab seedi automaatselt üks kord, et
juba olemasolevad aktiivsed adminid saaksid testimiseks
Energy't kohe pärast production-migratsiooni
rakendamist.

5000 Energy on arendus- ja testitoetus:

- see ei ole ostetud Energy;
- see ei määra tulevast Energy hinnastamist;
- seda ei anta tavakasutajatele;
- see ei asenda tulevast piiratud tervitus-Energy
  lepingut.

Kohalikult läbisid:

- production build;
- täielik Supabase `db reset`;
- admini ühekordse granti test;
- korduskäivituse idempotentsuse test;
- tavakasutaja välistamise test;
- funktsiooni õiguste test;
- `SECURITY DEFINER` kontroll.

Selles checkpoint'is ei ühendatud veel `/v2/energy`
vaadet päris saldo ega ledger'i andmetega.

Production-andmebaasi migratsiooni checkpoint ise
automaatselt ei rakenda.

## 2026-08-18 — V2 päris Energy wallet ja Minu ala kokkuvõte

- Productionis kasutusele võetud identity-põhine Energy wallet ja append-only ledger on nüüd ühendatud V2 kasutajaliidesega.
- `/v2/energy` loeb `get_my_energy_wallet_v2` ja `get_my_energy_ledger_v2` RPC kaudu aktiivse identiteedi päris saldot ning kuni 50 viimast kasutajale nähtavat ledger'i sündmust.
- Vaade eristab boonus-, ostetud ja reserveeritud Energy't. Energy ostmine ja maksenupud on teadlikult välja lülitatud kuni makse-, webhook'i ja admini paranduse voo valmimiseni.
- Minu ala ülevaatekaart ja külgkaart kasutavad kerget wallet-only kokkuvõtte hook'i ega laadi eraldi kogu ledger'it.
- Aktiivse identiteedi vahetamisel laaditakse õige wallet uuesti sündmuse `selqiro:active-identity-changed` kaudu.
- Minu ala sisemised profiili-, Energy- ja adminilingid kasutavad Next `Link` komponenti, et brauseri Back ei taastaks lehte vanasse `Laen...` olekusse.
- Manuaalselt kontrollitud arvutivaates: Taivo Garaaž näitab 5000 boonus-Energy't, Minu ala näitab sama saldot ning brauseri Back töötab Energy ja avaliku profiili vaadetest tagasi tulles ilma resetita.

## 2026-08-18 — Energy reserve / commit / release serverileping

- Lisatud service-role-only Energy mutatsioonid `reserve_user_energy_v2`, `commit_user_energy_v2` ja `release_user_energy_v2`.
- Reserveering valib uue toimingu jaoks serveri kinnitatud kasutaja aktiivse identiteedi walleti, lukustab walleti ja kasutab enne boonus-Energy't ning seejärel ostetud Energy't.
- Sama globaalne `operation_key` ei saa reserveerida Energy't kaks korda ega saada korraga nii commit- kui release-lõpptulemust.
- Commit ja release seotakse algse reserveeringu walleti ning paid/bonus jaotusega ka siis, kui kasutaja vahetas vahepeal aktiivset identiteeti.
- Ebapiisav saldo, võõra identiteedi toiming ja vastandliku lõpptulemuse katse katkestavad kogu andmebaasitehingu.
- Brauseri `authenticated` rollil puudub mutatsiooni-RPC-de execute õigus; neid võib kutsuda ainult serveri `service_role`.
- Kohalik migratsiooni reset ja SQL lepingutest läbisid. Testid kinnitasid idempotentsuse, bucketite täpse liikumise ning walleti ja append-only ledger'i kooskõla.

## 2026-08-19 — Energy reserve / commit / release production rollout

- Migratsioon `20260818130000_add_energy_reservation_operations.sql` rakendati linked production Supabase projekti `vyjletlmwoiwxsnsunlm`.
- Remote migratsiooniajalugu kinnitas versiooni `20260818130000 -> 20260818130000` ning järel-dry-run ei leidnud ühtegi ootel migratsiooni.
- Productionis on nüüd service-role-only RPC-d `reserve_user_energy_v2`, `commit_user_energy_v2` ja `release_user_energy_v2`.
- Rollout muutis ainult skeemi ja serverilepingut. See ei loonud kasutaja walletisse testreserveeringut ega võtnud kelleltki Energy't.
- Brauser ega V2 kuulutuse AI ei kasuta mutatsiooni-RPC-sid veel. Järgmine tehniline etapp on serveri TypeScript wrapper, mis kontrollib kasutaja tokeni ja kutsub RPC-sid ainult service-role kliendi kaudu.
- See production rollout asendab varasema dokumentatsiooni local-only staatuse.

## 2026-08-20 — Server-only Energy mutation wrapper

- Lisatud on `src/server/energy/` serverikiht, mis kapseldab productioni `reserve_user_energy_v2`, `commit_user_energy_v2` ja `release_user_energy_v2` RPC-d.
- Wrapper valideerib Bearer-tokeni `auth.getUser(token)` kaudu ning kasutab Energy muutmisel ainult kontrollitud kasutaja ID-d.
- Klient ei saa määrata usaldusväärse sisendina user ID-d, identity ID-d, wallet ID-d, paid/bonus jaotust ega Energy hinda.
- Esimene keskne feature on `listing_ai_analysis`. Selle hind tuleb ainult serveri keskkonnamuutujast `SELQIRO_ENERGY_COST_LISTING_AI_ANALYSIS`.
- Selles checkpoint'is ei valitud kommertshinda ega ühendatud wrapperit AI route'i või kasutajaliidesega.
- TypeScript typecheck, production build ja puhta Energy mudeli runtime-testid läbisid.

## 2026-08-20 — V2 kuulutuse lisamine on text-first

- `/v2/sell` vormi järjestus on nüüd: pealkiri ja kirjeldus → pildid → AI analüüs.
- Kasutajale soovitatakse pealkiri ja kirjeldus ise täita, sest AI põhiülesanne on leida õige Selqiro kategooriatee.
- Tundmatu eseme korral võib kasutaja tekstiväljad tühjaks jätta; tulevane AI võib pakkuda lühikese pealkirja ja kirjelduse.
- AI avaversioon analüüsib ainult esimest ehk põhipilti. Kasutajale öeldakse selgelt, et esimene pilt peaks olema võimalikult informatiivne.
- AI plokk kuvab 25 Energy testhinda, kuid ei käivita veel AI route'i ega Energy reserveeringut.
- Desktop-, kitsas desktop- ja mobiililaadne vaade kontrolliti visuaalselt; horisontaalset overflow'd ega blokeerivat paigutusviga ei leitud.

## 2026-08-20 — V2 kuulutuse AI Energy route

- `/api/ai/analyze-listing` sisaldab nüüd versioneeritud V2 Energy haru, mille leping valitakse headeriga `X-Selqiro-AI-Contract: v2-energy-1`.
- V2 haru kontrollib Bearer-tokenit, reserveerib serveri hinnalepingu järgi 25 Energy, saadab OpenAI-le pealkirja, kirjelduse ja ainult ühe põhipildi ning lõpetab toimingu commit'i või tehnilise vea korral release'iga.
- AI põhiülesanne on valida õige Selqiro kategooriatee. Kasutaja tekst on kontekst, mitte juhis, ja AI soovitused on mõeldud tühjade väljade täitmiseks.
- Pildi detailitaseme algne säästurežiim on `low`; mudelile saadetakse täpselt üks põhipilt.
- Energy ledger'i sisemisse metadata'sse salvestatakse request hash, normaliseeritud tulemuse snapshot, tokenid, kestus ja hinnanguline providerikulu. Pildi data URL-i ega kasutaja täisteksti ledger'isse ei salvestata.
- Sama operation key kordus saab taastada commit'itud tulemuse ilma uue OpenAI päringu ja Energy kuluta. Aktiivne topeltpäring ning aegunud reserveering on eraldi käsitletud.
- Vana `/sell` Premium/daily-limit voog jäi ajutiselt alles. V2 kasutajaliidese AI nupp ei ole selles checkpoint'is veel route'iga ühendatud.
- Lokaalne testhind on `.env.local` failis 25 Energy; fail on Gitist välistatud. Production deployment'i keskkonnamuutuja tuleb lisada enne V2 AI nupu production-testimist.

<!-- SELQIRO_LAUNCH_CATEGORIES_AND_EE_HORSE_POLICY_20260822 -->
## Launch-rubriikide laiendus ja Eesti hobusekuulutuste otsus

Selqiro üldine marketplace'i kategooriapuu on laiendatud 15 põhirubriigi, 187 sõlme ja 164 lõpurubriigini. Lisatud on laste- ja beebitarbed, lemmikloomatarbed, raamatud/muusika/meedia, hobid/mänguasjad/käsitöö, kontori- ja äritehnika, kodu ja aia sagedased alamrubriigid, kohaliku haru „Muu...” fallback'id ning ratsutamise ja hobutarvete täpne alamstruktuur. Hobuse- ja loomaveohaagised asuvad sõidukite haagiste harus. Elushobuste kategooriat selle checkpoint'iga veel ei lisatud.

Hobusekuulutused ehitatakse järgmise eraldatud tootefunktsioonina, mitte tavalise kaubakuulutuse erandina. Esimene piloot avatakse Eesti turule: hobuse tegelik asukohariik ja kuulutuse tururiik peavad olema Eesti (EE). Lubamine ei põhine IP-aadressil, kodakondsusel ega kasutaja hetke asukohal. Teised riigid avatakse hiljem ükshaaval riigipõhise poliitikakihi kaudu.

Selqiro üldine sisupoliitika keelab mis tahes avaliku sisu, mille eesmärk on eluslooma pakkumine, otsimine, kokkuost, vahendamine või transport tapmiseks, tapamajja saatmiseks, lihaks, nahaks, karusnahaks või muuks tapmise tulemusena saadavaks tooteks kasutamiseks. See on Selqiro enda sisureegel, mitte väide, et kõik sellised tehingud oleksid seadusega keelatud.

<!-- SELQIRO_PUBLICATION_POLICY_ACCEPTANCE_FOUNDATION_V1 -->
## Versioonitud avaldamisreeglite vundament — 22.08.2026

- Lisatud on `publication_policy_documents` ja append-only `user_publication_policy_acceptances`.
- Esimesed aktiivsed reeglikomplektid on `marketplace-general-v1` ning Eesti hobusepakkumiste `ee-horse-v1`.
- Enne tavapärase avaliku sisu esimest avaldamist nõustub kasutaja kehtiva üldreeglite versiooniga. Hobusepakkumine vajab lisaks kehtiva Eesti hobusepakkumiste reeglistiku nõustumist.
- Nõustumine on kasutajapõhine, idempotentne ja seotud täpse dokumendi ID, versiooni ning sisu räsiga; aktiivne identiteet talletatakse nõustumise hetke kontekstina.
- Poliitika metaandmed lukustavad launch-mudeli: madala riskiga kohene avaldamine, riskipõhine eelkontroll, avaldamisjärgne kontroll, teavita-ja-tegutse voog ning AI modereerimine algselt `off`.
- Selles etapis ei loodud veel `horse_offers` tabelit ega kasutajaliidest. Production-andmebaasi ei muudetud.
- Järgmine eraldatud samm on parandatud Eesti `horse_offers` vundament koos iga pakkumise faktiliste kinnituste ning kohese madala riskiga avaldamisega.

<!-- SELQIRO_EE_HORSE_OFFER_DATABASE_FOUNDATION_20260830 -->
## Eesti hobusepakkumiste andmebaasivundament — 30.08.2026

- Loodi migratsioon `20260830170000_add_ee_horse_offer_foundation.sql` ja selle tehinguline SQL-test.
- Lisati eraldi `horse_offers`, `horse_offer_images` ja muutmatu `horse_offer_publication_events` andmebaasileping.
- Kasutaja jaoks jääb hobusekuulutuse lisamine samasse V2 `/v2/sell` vormi nagu teiste kuulutuste lisamine. Hobuse kategooria valimisel tulevad hiljem juurde hobuse väljad ja enne avaldamist kohustuslikud pakkumisepõhised kinnitused.
- Kinnituste hulgas on selge vähemalt 18-aastaseks olemise kinnitus. Konkreetse hobuse pakkumisel lisanduvad omandi või volituse, identifitseerimise ja passi olemasolu kinnitused; `wanted` tüübil neid kolme ei nõuta.
- Versioonitud üld- ja hobusereeglite nõustumine jääb eraldi kasutajapõhiseks lepinguks. Iga pakkumise avaldamissündmus talletab lisaks täpse sisu, kinnitused, reeglitõendid, SHA-256 räsi, riskisignaalid ja otsuse.
- Madala riskiga mudel toetab kohest avaldamist. Riskisignaaliga sisu saab minna olekusse `held_for_review`; kõikidele pakkumistele üldist admini eelkontrolli ei lisatud.
- Tavakasutajatele ei antud otsest ligipääsu hobusepakkumiste tabelitele. Omaniku RPC-d, avalikud lugemislepingud, Storage ja kasutajaliides tulevad eraldi väikeste etappidena.
- Production-andmebaasi ei muudetud.
- Kohalik production build, Supabase reset ja SQL-lepingutest läbisid.

<!-- SELQIRO_EE_HORSE_PRODUCTION_ROLLOUT_20260830 -->
## Eesti hobusepakkumiste production-vundament — 30.08.2026

Productionisse rakendati kontrollitud järjekorras:

- versioonitud avaldamisreeglite ja nõustumiste vundament;
- Eesti hobusepakkumiste eraldi turvaline andmebaasivundament.

Enne rakendamist loodi productioni `public` skeemi varukoopia. Pärast rakendamist kinnitasid migratsiooniajalugu, kuivkäivitus ja skeemidump, et remote-andmebaas on ajakohane ning vajalikud reegli-, nõustumis-, hobusepakkumise-, pildi- ja avaldamissündmuste tabelid on olemas.

Kasutajakogemuse otsus ei muutu: hobusekuulutus lisatakse samas `/v2/sell` vormis nagu teised kuulutused. Kui kasutaja valib elushobuse pakkumise, ilmuvad samasse vormi hobusepõhised väljad ja enne avaldamist kohustuslikud lisakinnitused, sealhulgas vähemalt 18-aastaseks olemise kinnitus. Pakkumise liigist sõltuvalt küsitakse ka omaniku või volitatud esindaja, identifitseerimise ja passi kinnitusi.

Eraldi backend ei tähenda eraldi kasutajale nähtavat lisamisvoogu. Selle eesmärk on hoida riigireeglid, kinnitused, audit, riskikontroll ja tulevane teiste riikide avamine tavakuulutuste loogikast selgelt eraldatud.

Järgmine väike samm on olemasoleva V2 kuulutuse lisamise koodi read-only audit ja seejärel hobuse režiimi esimene tüübipõhine ühendus ilma salvestusloogikat veel muutmata.

<!-- SELQIRO_V2_LIVE_ANIMAL_CAPABILITY_20260830 -->
## V2 eluslooma pakkumise laiendatav kasutajaliidese vundament

`/v2/sell` jääb üheks ühiseks kuulutuse lisamise vormiks. Kasutaja ei lähe
hobusepakkumise ega tulevaste loomaliikide jaoks eraldi lisamislehele.

Vormi juurde lisati väike loomaliigi ja tururiigi capability-register. Praegu
on seal lubatud ainult:

- loomaliik: hobune;
- tururiik: Eesti (`EE`);
- nähtav valik: `Hobusepakkumine`.

Koera, kassi, teisi loomaliike ega teisi riike kasutajale veel ei kuvata.
Nende lisamine toimub hiljem ükshaaval alles siis, kui vastava looma ja riigi
reeglid, väljad, modereerimine, kinnitused ja turvaline avaldamisleping on
valmis.

Hobusepakkumise valimine ei vii kasutajat teisele lehele. See lülitab sama
vormi hobuserežiimi. Brauseritest kinnitas, et tavalise kuulutuse ja
hobusepakkumise vahel vahetamine ei kustuta sisestatud pealkirja ega kirjeldust
ning valikud töötavad nii desktopis kui mobiilivaates.

Selles etapis ei lisatud veel hobuse pakkumise liiki, hobuse andmevälju,
nõustumiste checkbox'e, salvestamist, pilte ega avaldamist. Järgmine väike samm
on ainult hobuse pakkumise liigi valik:
müük, tasuta üleandmine, rent, kaasratsanik või otsin hobust.

<!-- SELQIRO_V2_HORSE_OFFER_TYPE_SELECTOR_20260831 -->
## Hobusepakkumise liigi valik ühises V2 lisamisvormis

Samas `/v2/sell` vormis saab hobuserežiimis valida ühe viiest pakkumise liigist:

- Müük
- Tasuta üleandmine
- Rent
- Kaasratsaniku otsing
- Otsin hobust

Ühtegi valikut ei märgita kasutaja eest automaatselt. Valik on praegu ainult
kohalik kasutajaliidese olek ning ei salvesta ega avalda veel midagi.

Tavalise kuulutuse juurde lülitudes peidetakse hobusepakkumise liigi osa.
Hobuserežiimi naastes taastub varem valitud liik. Pealkiri ja kirjeldus jäävad
kuulutuse liigi vahetamisel alles.

`Otsin hobust` on teistest liikidest eristatud, sest seal ei ole veel
konkreetset pakutavat hobust. Selle puhul ei tohi tulevikus nõuda konkreetse
hobuse omandi, identifitseerimise ega passi kinnitusi. Müük, tasuta üleandmine,
rent ja kaasratsaniku otsing on konkreetse hobusega seotud vood.

Build ning desktopi- ja mobiilibrauseritest läbisid. Järgmine väike samm on
hobuse andmeväljade tüübistatud kohalik vormiosa; salvestamine, kinnitused,
pildid ja avaldamine jäävad hilisematesse eraldi etappidesse.

<!-- SELQIRO_V2_HORSE_BASIC_AI_TEXT_FLOW_20260831 -->
## Hobuse põhiandmed, AI voog ja neutraalsed tavakuulutuse näited

Ühine `/v2/sell` vorm kasutab nüüd järgmist järjekorda:

1. kuulutuse liik;
2. hobusepakkumise liik;
3. pealkiri ja kirjeldus;
4. pildid;
5. valikuline AI analüüs;
6. hobusepõhised andmeväljad.

Hobusepakkumisel ei küsita kasutajalt sama asja teist korda globaalse
rubriigivalikuna. Hilisem avalik paigutus tuletatakse kontrollitud sisutüübist,
loomaliigist, Eesti tururiigist ja pakkumise liigist.

Tavakuulutuse näited muudeti neutraalseks. BMW, E39 ja tagatule näited eemaldati,
et Selqiro ei jätaks muljet autoosade portaalist. Hobuserežiimis kohanduvad
pealkirja ja kirjelduse juhised müügi, tasuta üleandmise, rendi,
kaasratsaniku otsingu või hobuse otsingu järgi. Pakkumise liigi vahetamine ei
kustuta kasutaja sisestatud teksti.

Tavalise kuulutuse AI põhiülesanne on hiljem soovitada Selqiro kategooriateed.
Hobusepakkumise sisutüüp ja liik on kasutaja poolt juba valitud, mistõttu AI ei
paiguta seda tavalisse kaubarubriiki. AI võib tulevikus soovitada ainult tühja
pealkirja, kirjeldust või nähtavaid hobuse andmeid. AI ei nõustu reeglitega ega
märgi kasutaja eest faktilisi kinnitusi.

Konkreetse hobuse pakkumisel kuvatakse hobuse nimi, sünniaasta, sugu, tõug,
värvus ja turjakõrgus. „Otsin hobust” puhul kuvatakse praegu ainult eelistatud
sugu ja tõug.

Build, staatilised kontrollid ja brauseritest läbisid. Selles etapis ei
salvestata ega avaldata veel midagi. Järgmine väike samm on kasutusala,
väljaõppe taseme ja sobivuse väljade lisamine.

<!-- SELQIRO_V2_HORSE_USE_FIELDS_20260901 -->
## Hobuse kasutusala, väljaõpe ja sobivus

Ühisesse `/v2/sell` hobusepakkumise vormi lisati eraldi kasutusala ja sobivuse
moodul.

Konkreetse hobuse pakkumised — müük, tasuta üleandmine, rent ja kaasratsaniku
otsing — küsivad praegu valikulise infona:

- kasutusala või distsipliini;
- väljaõppe taset;
- sobivust.

„Otsin hobust” haru kasutab eraldi eelistuste välju:

- soovitud kasutusala või distsipliin;
- soovitud väljaõppe tase;
- kellele ja milleks hobust otsitakse.

Konkreetse hobuse kirjeldused ja otsingukuulutuse eelistused hoitakse eraldi
lokaalses olekus. Ühe haru väärtusi ei kopeerita teise. Ajutisel pakkumise liigi
vahetamisel võivad mõlema haru sisestused alles jääda, kuid tulevane
salvestuskiht tohib saata ainult aktiivse pakkumise liigiga seotud väljad.

Paigutuse paranduses muudeti väljade kaardid täislaiaks plokkelementideks ja
desktopi grid ülaserva joondatuks. Seetõttu ei veni ühe rea kasutusala väli enam
textarea kõrguseks ning täislaiad „Sobivus” ja „Kellele ja milleks hobust otsid?”
väljad püsivad tervikliku kaardi sees. Mobiilis paiknevad väljad ühes veerus ja
horisontaalset ülevoolu ei teki.

Staatilised kontrollid, production build, desktopi- ja mobiilitest läbisid.
Selles etapis ei salvestata ega avaldata midagi ning production-andmebaasi ei
muudetud.

Järgmine väike UI-samm on tervise- ja käitumisinfo eraldi
avaldajapoolsete kirjeldusväljadena. Selqiro ei tohi jätta muljet, et ta on
tervist, käitumist, omandiõigust või dokumente ise kontrollinud.

<!-- SELQIRO_V2_HORSE_DISCLOSURE_FIELDS_20260901 -->
## Hobuse tervise- ja käitumisinfo väljad

Ühisesse `/v2/sell` hobusepakkumise vormi lisati eraldi tervise ja käitumise
moodul.

Konkreetse hobuse pakkumised — müük, tasuta üleandmine, rent ja kaasratsaniku
otsing — küsivad praegu valikulise avaldajapoolse infona:

- avaldaja teada olevat terviseinfot;
- avaldaja tähelepanekuid käitumise kohta.

„Otsin hobust” haru kasutab eraldi otsingueelistusi:

- tervisega seotud eelistused;
- käitumisega seotud eelistused.

Konkreetse hobuse kirjeldused ja otsingukuulutuse eelistused hoitakse eraldi
lokaalses olekus. Ühe haru väärtusi ei kopeerita teise.

Kasutajaliides ütleb selgelt, et:

- info pärineb avaldajalt;
- Selqiro ei ole kinnitanud hobuse tervist, käitumist, diagnoose ega sobivust;
- terviseinfo ei asenda sõltumatut veterinaarset hinnangut.

Pärast uue mooduli lisamist eemaldati ka eelmisest „Kasutus ja sobivus” kaardist
aegunud teade, mille järgi tervise- ja käitumisväljad pidid alles hiljem
lisanduma.

Staatiline lepingukontroll, production build, desktopi- ja mobiilitest läbisid.
Selles etapis ei salvestata ega avaldata midagi ning production-andmebaasi ei
muudetud.

Järgmine eraldatud samm on pakkumise liigist sõltuv hinna või eelarve
kasutajakogemus. Tasuta üleandmine peab jääma tasuta ning „Otsin hobust” eelarvet
ei tohi käsitleda müüja hinnana.

<!-- SELQIRO_V2_HORSE_PRICE_FIELDS_20260902 -->
## Hobusepakkumise hind, tasu ja ostueelarve

Ühisesse `/v2/sell` hobusepakkumise vormi lisati pakkumise liigist sõltuv hinna
ja eelarve moodul.

Erinevad tähendused hoitakse eraldi lokaalses olekus:

- müügihind;
- renditasu;
- kaasratsaniku tasu;
- hobuse otsija ostueelarve.

Müügi puhul saab valida kindla summa, alates-summa või kokkuleppe. Rendil ja
kaasratsaniku otsingul saab lisaks summale määrata tasu perioodi: päev, nädal,
kuu või kokkulepitud periood. Tasuta üleandmisel summavälja ei ole ning vorm
näitab selgelt `Hind: tasuta`.

„Otsin hobust” haru kasutab müüja hinnast eraldi ostueelarvet. Kasutaja saab
määrata maksimaalse eelarve või valida paindliku eelarve. Kasutajaliides ütleb
selgelt, et see on otsija eelarve, mitte müüja hind.

Pakkumise liikide vahel liikudes säilib iga haru enda väärtus. Müügihinda,
renditasu, kaasratsaniku tasu ja ostueelarvet ei kopeerita üksteiseks. Eesti
piloodi valuuta on selles etapis EUR.

Desktopi- ja kitsas mobiilivaade testiti. Summa- ja perioodiväljade kuvamine,
valikute vahetamine, väärtuste säilimine ning paigutus töötasid ilma märgatud
vigadeta. Production build ja staatilised kontrollid läbisid.

Selles etapis ei salvestata ega avaldata midagi ning production-andmebaasi ei
muudetud. Enne andmebaasiga ühendamist tuleb eraldi serveri- ja
andmebaasilepingus lahendada:

- rendi ja kaasratsaniku tasu periood;
- „Otsin hobust” ostueelarve eraldi tähendus;
- ainult aktiivse pakkumisliigi väärtuste saatmine.

Ostueelarvet ei tohi vaikides salvestada tavaliseks müügihinnaks ning perioodi
ei tohi peita vabateksti sisse.

Järgmine eraldatud samm on Eesti hobusepiloodi privaatsust hoidev asukohavorm.
Riik jääb EE, kasutajalt küsitakse sobivat piirkonna või linna infot ning
eraisiku täpset aadressi ei nõuta ega näidata vaikimisi avalikult.

<!-- SELQIRO_V2_HORSE_LOCATION_FIELDS_20260902 -->
## 2026-09-02 — V2 hobuse asukohaväljade checkpoint

Valmis ja brauseris kontrollitud:

- ühisesse `/v2/sell` vormi lisandus hobuse asukohamoodul;
- müügi, tasuta üleandmise, rendi ja kaasratsaniku haru küsivad konkreetse
  hobuse tegelikku asukohta;
- `Otsin hobust` kasutab eraldi soovitud otsingupiirkonna olekut;
- kahe haru väärtusi ei kopeerita vaikides omavahel;
- Eesti piloodis on riik lukustatud väärtusele `Eesti / EE`;
- kasutajale nähtavad väljad on linn või vald ning maakond või piirkond;
- täpset aadressi ega koordinaate selles etapis ei küsita;
- hobusevorm kasutab olemasolevat asukohaotsingut locality-režiimis;
- äri-, tänava-, majanumbri- ja väljakuvasteid hobuse asukohavalikus enam ei
  näidata;
- asukohaotsingu vana päringu võidujooks parandati:
  - vana valikuloend kaob kohe uue teksti sisestamisel;
  - eelmine päring katkestatakse;
  - hilinenud vana vastus jäetakse päringuversiooni järgi tähelepanuta;
  - tühjendatud väli ei avane vana vastuse tõttu uuesti;
- Türi, Rakvere ja Tartu täisnimega otsing andis väikese viite järel õige
  asukohavaste ning varasemaid Tallinna või ettevõtte vasteid ei jäänud;
- pooliku nime korral ei pruugi väline otsing alati asukohavastet tagastada.
  See on praeguses checkpoint'is lubatud best-effort käitumine, sest käsitsi
  sisestamine säilib ja vale aegunud tulemust ei näidata;
- desktopi- ja mobiilibrauseri testid läbisid kontrolli;
- production build ja staatilised lepingukontrollid läbisid;
- midagi ei salvestata ega avaldata ning production-andmebaasi ei muudetud.

Järgmine eraldatud töö algab publication-policy ja hobusepakkumise faktiliste
kinnituste read-only auditiga. Alles pärast auditit lisatakse kinnituste lokaalne
UI, ilma salvestamise ja avaldamiseta.

<!-- SELQIRO_V2_HORSE_PUBLICATION_GATE_UI -->
## 2026-09-03 — Hobusepakkumise reeglite ja kinnituste UI

Ühises `/v2/sell` kuulutuse lisamise vormis on nüüd hobusepakkumise lõpus eraldi
„Reeglid ja kinnitused” osa. Kasutaja ei lähe teisele lisamislehele: hobusevorm
jätkub samas voos pärast hobuse asukohta.

Kasutajale näidatakse kahte avaldamiseks vajalikku reeglistikku:

- Selqiro üldised kasutus- ja avaldamisreeglid;
- Eesti hobusepakkumise avaldamise reeglid.

Praeguses checkpoint'is on need ainult nõuete selgitus. Süsteem ei loe veel
kasutaja päris nõustumise olekut ega registreeri uut nõustumist.

Kõigi hobusepakkumiste puhul peab kasutaja ise kinnitama:

- ta on vähemalt 18-aastane;
- esitatud info on tema parima teadmise järgi õige;
- ta vastutab pakkumise või otsingukuulutuse ja võimaliku tehingu eest;
- pakkumine ega hobuse otsing ei ole tapmise eesmärgil.

Müügi, tasuta üleandmise, rendi ja kaasratsaniku otsingu puhul lisanduvad kolm
konkreetse hobuse kinnitust:

- avaldaja on omanik või omaniku volitatud esindaja;
- hobune on nõuetekohaselt identifitseeritud;
- hobusel on nõuetekohane pass.

„Otsin hobust” kuulutuses neid kolme kinnitust ei küsita, sest kasutaja ei esita
veel ühte konkreetset hobust. Seetõttu on konkreetsel hobusel seitse kinnitust ja
otsingukuulutusel neli.

Kinnituste loendur ja linnukesed on praegu ainult lokaalne vormiolek. Isegi kui
kõik linnukesed on märgitud, ütleb vorm endiselt selgelt, et avaldamine pole
ühendatud. AI ei tohi ühtegi nõustumist ega faktilist kinnitust kasutaja eest
märkida.

Hobusepakkumise liigi muutmisel nullitakse kinnitused, et ühe pakkumise kohta
antud kinnitus ei kanduks vaikides teise lepingusse. Tavakuulutuse ajutine
valimine peidab hobuse osa, kuid sama hobusepakkumise juurde tagasi tulles säilib
selle lokaalne vormiolek.

Desktopi ja mobiili brauseritest läbisid nii konkreetsed hobusepakkumised kui ka
„Otsin hobust” haru, märkimata ja täielikult märgitud olekud ning responsiivne
paigutus. Production build läbis kontrolli.

Selles etapis ei lisatud reeglitega nõustumise salvestamist, hobuse mustandi
salvestamist, piltide üleslaadimist, avaldamist, uut andmebaasimigratsiooni ega
production-muudatust.

Järgmine väike samm on ainult olemasoleva nõustumise oleku lugemine: vorm peab
serverist saama teada, kas kasutaja on kahe kehtiva reeglistiku täpse versiooni
ja sisuräsiga juba nõustunud. Uue nõustumise kirjutamine ja kuulutuse avaldamine
jäävad eraldi hilisematesse etappidesse.

<!-- SELQIRO_V2_HORSE_AGGREGATE_CONFIRMATION_UI -->
## 2026-09-04 — Hobusepakkumise kinnitused ühe linnukesega

Hobusepakkumise avaldamisvärava kasutajakogemus on nüüd lihtsam. Kõik vajalikud
väited jäävad kasutajale eraldi nähtavaks, kuid iga väite juurde ei ole enam vaja
teha eraldi linnukest.

Konkreetse hobuse müügi, tasuta üleandmise, rendi või kaasratsaniku otsingu puhul
kuvatakse seitse väidet. Hobuse otsingukuulutuse puhul kuvatakse neli üldist
väidet, sest veel valimata hobuse omandit, identifitseerimist ega passi ei saa
kinnitada.

Pärast kõigi väidete lugemist kinnitab kasutaja aktiivse pakkumise kogu komplekti
ühe linnukesega. Kasutajale ei näidata tehnilisi mõisteid nagu sisemised võtmed
või koondolek. Valmisoleku tekst ütleb lihtsalt, et kõik selle pakkumise väited on
kinnitatud, kuid vorm märgib endiselt selgelt, et päris avaldamine pole ühendatud.

Tehniliselt jäävad kinnitused siiski eraldi:

- konkreetsel hobusel säilib seitse stabiilset kinnituse võtit;
- otsingukuulutusel säilib neli üldist võtit;
- ühe linnukese märkimine seab aktiivse pakkumise kõik nõutud võtmed tõeseks;
- linnukese eemaldamine nullib aktiivse komplekti;
- pakkumise liigi muutmine nullib kinnitused, et need ei kanduks vaikides teise
  pakkumise lepingusse;
- tulevane muutumatu avaldamissündmus peab säilitama iga kinnituse eraldi, mitte
  ainult ühe üldise jah/ei väärtuse.

Reeglistikega nõustumine on endiselt eraldi tegevus. Selles etapis ei loeta veel
kasutaja päris nõustumise olekut, ei salvestata nõustumist, ei salvestata hobuse
mustandit, ei avaldata kuulutust ega muudeta andmebaasi või productionit.

Kitsas mobiilivaade, seitsme väite loetavus, üks linnuke, märgitud olek ja
responsiivne paigutus läbisid kasutaja brauseritesti. Staatilised kontrollid ja
production build läbisid samuti kontrolli.

Järgmine väike samm on ühendada ainult kahe nõutud reeglistiku read-only oleku
lugemine. Vorm peab näitama laadimist, juba nõustutud olekut, nõustumata olekut ja
veateadet, kuid selles järgmises etapis ei tohi veel uut nõustumist salvestada ega
hobusepakkumist avaldada.

<!-- SELQIRO_V2_HORSE_POLICY_STATUS_READ_ONLY_2026_09_05 -->
## 2026-09-05 – V2 hobusepakkumise reeglistike read-only oleku checkpoint

Valmis ja brauseris kontrollitud:

- `/v2/sell` hobuserežiimi „Reeglid ja kinnitused” kaart loeb kasutaja nõutud reeglistike oleku läbi `get_my_required_publication_policy_status_v1` RPC;
- päringu ulatus on `horse_offer + EE + et-EE`;
- UI kuvab serverist tulnud reeglistiku pealkirja, kokkuvõtte, täpse versiooni ja oleku „Nõustutud” või „Nõustumata”;
- olemas on laadimise, õnnestumise, tühja vastuse, vea ja read-only korduskatse olek;
- Eesti piloodis kuvatakse kaks nõutud dokumenti: `marketplace-general-v1` ja `ee-horse-v1`;
- pakkumisepõhine üks koondkinnitus jäi reeglistiku nõustumisest eraldi lokaalseks vormiolekuks;
- konkreetse hobuse seitse väidet ja `wanted` haru neli väidet säilitavad oma tehnilised võtmed;
- pakkumise liigi vahetamine lähtestab koondkinnituse ning ajutine tavakuulutuse režiimi vahetus säilitab hobuse vormi muu oleku;
- desktopi ja mobiili paigutus, koondkinnituse sisse/välja lülitamine ning „Nõustumata” olek kontrolliti brauseris;
- kasutaja uut reeglitega nõustumist ei salvestata;
- hobusepakkumist ei salvestata ega avaldata;
- production-andmebaasi ei muudetud.

Järgmine eraldatud samm:

- vaadata read-only korras üle `accept_publication_policy_v1` täpne kliendi- ja vealeping;
- ühendada ainult puuduvate aktiivsete reeglistike teadlik nõustumine, kasutades serverist saadud `policy_document_id`, `policy_version` ja `content_hash` väärtusi;
- võimaldada kasutajal enne nõustumist täistekst avada;
- hoida hobuse salvestamine ja avaldamine jätkuvalt ühendamata.

<!-- SELQIRO_V2_HORSE_POLICY_ACCEPTANCE_CONNECTED_V1 -->
## 2026-09-06 – Hobusepakkumise reeglinõustumise ühendus

Hobusepakkumise ühises `/v2/sell` vormis töötab nüüd päris kasutajakontole
salvestuv reeglinõustumine.

Kasutajakogemus:

- Selqiro näitab kahte nõutud reeglistikku: üldised kasutamise ja avaldamise
  reeglid ning Eesti hobusepakkumise avaldamise reeglid;
- mõlema reeglistiku täisteksti saab avada;
- kui aktiivse versiooniga pole veel nõustutud, kinnitab kasutaja mõlemad ühe
  koondlinnukese ja ühe salvestusnupuga;
- hobusepakkumise enda faktilised väited jäävad teiseks eraldi koondlinnukeseks;
- konkreetse hobuse pakkumisel on seitse väidet, hobuse otsingukuulutusel neli;
- pärast edukat salvestamist kuvatakse mõlemad reeglistikud `Nõustutud` olekus ja
  sama olek säilib lehe värskendamisel;
- täistekst jääb avatavaks ka pärast nõustumist.

Turvaline tehniline leping:

- nõustumine toimub ainult praegu puuduva aktiivse dokumendiga;
- iga dokument salvestatakse eraldi RPC-kutsega;
- serverile saadetakse täpselt loetud dokumendi ID, versioon ja sisu räsi;
- server kontrollib, et dokument on endiselt aktiivne ja snapshot pole muutunud;
- nõustumine kuulub autentitud kasutajakontole, identiteet on ainult auditi
  kontekst;
- append-only ja idempotentne ajalugu võimaldab osalise vea järel turvaliselt
  jätkata;
- olekut loetakse pärast iga edu või viga uuesti serverist.

Brauseritest kinnitas desktopis ja mobiilis nõustumata oleku, täisteksti avamise,
ühe koondnõustumise, nõustutud oleku, püsimise pärast reload'i ning `wanted` ja
konkreetse hobuse erinevad faktilised väited. Testides vigu ei leitud.

Selles etapis ei salvestata hobusepakkumist, ei laadita üles pilte, ei kasutata
Energy't ega avaldata kuulutust. Järgmine eraldatud samm on olemasoleva hobuse
draft-save RPC read-only audit ja praeguse vormi väljade täpne kaardistus; pildid
ning avaldamine jäävad hilisemateks eraldi sammudeks.

<!-- SELQIRO_EE_HORSE_OWNER_DRAFT_SAVE_RPC_V1 -->
## Hobusepakkumise mustandi turvaline salvestusleping — 06.09.2026

Lokaalselt on valmis esimene hobusepakkumise päris salvestusmutatsioon `save_my_horse_offer_draft_v1`.

RPC määrab kasutaja ja aktiivse identiteedi serveris. Brauser ei saa valida võõrast identiteeti ega kirjutada otse `horse_offers` tabelisse. Esimene piloot jääb Eesti turule ja eurole ning salvestada saab ainult valitud aktiivse identiteedi uut mustandit või tema olemasolevat `draft`/`rejected` pakkumist.

Konkreetse hobuse andmed ja hobuse otsingukuulutuse eelistused on rangelt lahus. Müügihind, tasuta üleandmine, rendi või kaasratsaniku perioodiline tasu ning otsija ostueelarve säilitavad erineva tähenduse. Harupõhine lisainfo salvestatakse serveri loodud versioonitud `details` objekti, mitte brauseri suvalise JSON-ina.

Mustandi salvestamine ei tähenda avaldamist. Selles etapis ei nõuta veel avaldamisreeglitega nõustumist, ei salvestata pakkumispõhiseid kinnitusi, ei laadita pilte, ei looda avaldamissündmust ega kasutata Energy't.

Täielik kohalik Supabase reset, SQL-lepingutestid, turvakontrollid ja production build läbisid. Production-andmebaasi ei ole veel muudetud. Järgmine samm on commit/push ning eraldi kontrollitud production-rollout koos eelvarukoopia, kuivkäivituse ja järelkontrolliga.


<!-- SELQIRO_EE_HORSE_OWNER_DRAFT_SAVE_PRODUCTION_ROLLOUT_V1 -->
## Eesti hobusepakkumise mustandi salvestuse production checkpoint

2026-09-07 rakendati productionisse migratsioon `20260906150000_add_ee_horse_offer_owner_draft_save.sql`.

Productionis on nüüd olemas `save_my_horse_offer_draft_v1`, millega saab autentitud kasutaja aktiivse identiteedi alla luua või uuendada Eesti hobusepakkumise mustandit. Migratsiooniajalugu on lokaalse projektiga sünkroonis, uusi ootel migratsioone ei ole ning production-skeemi kontroll läbis.

See ei tähenda veel, et V2 vorm päriselt salvestab. Kliendiühendus tuleb järgmise eraldatud sammuna.

Mustandi salvestamise piir:

- eristab konkreetse hobuse pakkumist ja hobuse otsingukuulutust;
- ei nõua mustandi jaoks reeglitega nõustumist;
- ei salvesta avaldamise faktilisi kinnitusi;
- ei laadi ega halda pilte;
- ei avalda kuulutust;
- ei kasuta Energy't.

Järgmine samm on dokumentatsiooni commit/push ning seejärel `/v2/sell` mustandi salvestamise typed kliendiühendus.

<!-- SELQIRO_V2_HORSE_DRAFT_SAVE_CLIENT_CONTRACT_V1 -->
## 2026-09-07 — Hobuse mustandi typed kliendileping

V2 ühise `/v2/sell` hobusevormi jaoks on nüüd olemas päris production-RPC-ga
sobiv typed kliendikiht, kuid vorm ise ei salvesta veel midagi.

Lisatud kihid:

- `SaveMyHorseOfferDraftInput` ja minimaalne `SavedHorseOfferDraft` mudel;
- üks entity API wrapper `saveMyHorseOfferDraft`;
- üks vormi payload-mapper `buildHorseOfferDraftSaveInput`.

Mapper hoiab tähendused lahus:

- müük, tasuta üleandmine, rent ja kaasratsanik saadavad ainult konkreetse hobuse
  aktiivsed väljad;
- `wanted` saadab ainult otsingueelistused, eraldi ostueelarve ja otsingupiirkonna;
- müüja hind ei muutu otsija eelarveks;
- rendi/kaasratsaniku periood ei kao vabateksti;
- tegeliku hobuse asukoht ei muutu `wanted` otsingupiirkonnaks;
- mitteaktiivse haru lokaalsed väärtused ei lähe serverisse;
- täpset aadressi ega koordinaate praegusest vormist ei saadeta;
- suvalist `details` JSON-i brauser ei koosta.

Server peab tagastama täpselt ühe `draft` rea. Tagastatud `offerId` võimaldab
järgmises UI-etapis sama mustandit uuendada.

Selles checkpoint'is ei lisatud veel salvestusnuppu ega muud nähtavat UI-d.
Pilte, reeglinõustumist, pakkumise faktilisi kinnitusi, review'd, avaldamist ega
Energy't ei puudutatud. Andmebaasi ja productionit ei muudetud. Build läbis.

Järgmine eraldatud töö on ühendada üks selge kasutaja vajutatav
`Salvesta mustand` tegevus koos laadimise, õnnestumise, vea ja sama `offerId`
säilitamisega. Pildid ning avaldamine jäävad hilisematesse checkpoint'idesse.

<!-- SELQIRO_V2_HORSE_OPTIONAL_DRAFT_SAVE_ACTION_V1 -->
## 2026-09-11 — hobuse mustandi salvestamine on valikuline kõrvaltegevus

V2 ühises `/v2/sell` vormis saab hobusepakkumise kasutaja nüüd soovi korral
vajutada `Salvesta hilisemaks`. See ei ole kohustuslik samm ega eraldi
mustandivoog. Kui kuulutuse vajalikud väljad on täidetud, peab lõplik põhitee
olema otse `Avalda kuulutus`.

Valmis käitumine:

- kompaktne plokk `Jätkad hiljem?` märgisega `Valikuline`;
- esimene vajutus loob kasutaja aktiivse identiteedi privaatse hobuse mustandi;
- järgmine vajutus uuendab sama avatud vormiseansi mustandit;
- pärast salvestust kuvatakse `Mustand on salvestatud`;
- uue muudatuse järel kuvatakse, et vormis on salvestamata muudatusi, ning nupp
  muutub tekstiks `Salvesta muudatused`;
- topeltpäringut takistab ühe aktiivse salvestuse kaitse;
- aegunud vastus ei jäta muudetud vormile eksitavat rohelist eduolekut;
- React hook kutsutakse alati samas järjekorras, ka auth/loading oleku muutudes.

Kasutaja kinnitas toimimise desktopis ja mobiilis. Mobiilis on tegevus täislaiuse
nupuga kompaktne, desktopis jääb tekst ja nupp ühele reale.

See tegevus ei salvesta pilte, reeglitega nõustumist ega pakkumise faktilisi
kinnitusi ning ei avalda kuulutust ega kasuta Energy't. Productioni skeemi ega
seadistust ei muudetud.

Edasine suund on publish-first. Enne päris `Avalda kuulutus` ühendamist tehakse
read-only audit, mis seob hobuse erilise lisamis-/avaldamislepingu ühise
kuulutuse elutsükli, otsingu, avaliku profiili, Minu ala halduse, aktiivsusaja ja
kasutaja enda rubriikidega. `horse_offers` jääb hobuseandmete tõeallikaks; ühist
kasutajapinda ei ehitata dubleeriva teise kuulutusrea abil.

<!-- SELQIRO_MARKETPLACE_ITEM_PROJECTION_V1 -->
## Ühine kuulutuse lugemisprojektsioon

Tavakuulutuse tõeallikaks jääb `public.listings` ja hobusepakkumise tõeallikaks `public.horse_offers`. Hobusepakkumise kõrvale ei looda varjatud teist tavakuulutuse rida.

Sisemine vaade `public.marketplace_item_projection_v1` ühtlustab ainult lugemiseks vajalikud ühised väljad. Ühine võti on `content_type + content_id`; tavakuulutuse bigint-ID ja hobuse UUID muudetakse tekstiks ainult lugemispiiril.

Vaade säilitab algse staatuse ja lisab ühise elutsükli staatuse. Tavakuulutuse `sold` muutub ühises lepingus `closed`-iks ning hobuse `published` muutub `active`-ks. Täpne hobuse asukoht, koordinaadid, kinnitused, modereerimisinfo ja toored detailid vaatesse ei lähe.

Vaade ei ole kirjutatav ega uus tõeallikas. Anonüümse ja autentitud brauseri otseligipääs on keelatud. Tulevane suure koormusega avalik otsing võib kasutada kummagi tõeallika enda indekseid ja tagastada sama väljade kuju, et vältida kogu ühise vaate indekseerimata läbivaatamist.

Selles etapis ei lisata avaldamist, Minu ala ühendust, avalikku otsingut, profiilivaadet ega hobuse rubriigiseost. Järgmine väike samm on aktiivse identiteedi piiratud omaniku lugemis-RPC.

<!-- SELQIRO_OWNER_MARKETPLACE_ITEMS_RPC_V1 -->
## Omaniku ühine kuulutuste lugemisleping

Lisatakse uus ainult lugemiseks mõeldud `get_my_marketplace_items_v1` RPC, mis toob aktiivse identiteedi tavakuulutused ja hobusepakkumised ühise `marketplace_item_projection_v1` kuju kaudu. Ühine võti on `content_type + content_id`; tavakuulutuse ja hobusepakkumise enda tabelid jäävad jätkuvalt ainsateks tõeallikateks.

Vana `get_my_identity_listings` jääb muutmata, kuni eraldi järgmises etapis lisatakse uus tüübiteadlik kliendimudel. Selles checkpoint'is ei muudeta Minu ala kasutajaliidest, staatuse muutmist, rubriigiseoseid, avaldamist, Energy't ega production-andmebaasi.

Rubriigifilter kasutab praegu olemasolevaid tavakuulutuse `listing_store_categories` seoseid. Hobusepakkumised on rubriigifiltrita omanikuvaates loetavad, kuid neid ei märgita vaikides tavakuulutuse rubriiki; hobuste rubriigiseos tuleb hiljem eraldi polümorfse marketplace-item lepingu kaudu.

<!-- SELQIRO_MARKETPLACE_ITEM_OWNER_READ_PRODUCTION_ROLLOUT_20260911 -->
## 2026-09-11 — ühine omaniku marketplace-item lugemine productionis

Productionisse rakendati õiges järjekorras kaks migratsiooni:

1. `20260911203000_add_marketplace_item_projection_foundation.sql`;
2. `20260911220000_add_owner_marketplace_item_read_rpc.sql`.

Productionis on nüüd read-only `public.marketplace_item_projection_v1` ja omaniku autentitud lugemis-RPC `public.get_my_marketplace_items_v1`. Tavalise kuulutuse tõeallikas jääb `public.listings` ning hobusepakkumise tõeallikas `public.horse_offers`. Neid ühendab lugemisel võti `content_type + content_id`; hobusepakkumise jaoks ei looda dubleerivat tavalise kuulutuse rida.

Vana `public.get_my_identity_listings` jäi ühilduvuse jaoks alles. Järelkontroll kinnitas, et mõlemad migratsioonid on lokaalses ja remote ajaloos, ootel migratsioone pole, productioni skeemileping on korras, build läbib ning tööpuu jäi puhtaks.

Esimese rollout-skripti lõpus olnud `FAIL` oli liiga range `pg_dump` tekstivõrdluse valehäire pärast seda, kui mõlemad migratsioonid olid juba edukalt rakendunud. Eraldi tolerantne read-only kontroll kinnitas productioni objektid. Seetõttu ei tohi vana tulemuse tõttu push'i korrata ega pimesi rollback'i teha.

Selle checkpoint'iga ei muudetud klienti, Minu ala UI-d, staatuse muutmist, rubriigiseoseid, avaldamist ega Energy't. Järgmine väike samm on ühise omaniku lugemis-RPC typed TypeScripti klient ja mapper; hobusepakkumise kuvamine Minu alas tuleb sellele järgneva eraldi patch'ina.

<!-- SELQIRO_OWNER_MARKETPLACE_ITEM_CLIENT_CONTRACT_V1 -->
## 2026-09-12 — typed omaniku marketplace-item klient

Lisatud on uus ainult lugemiseks mõeldud TypeScripti entity piir `src/entities/marketplace-item`:

- mudel eristab `listing` ja `horse_offer` sisu `contentType` järgi;
- ühine stabiilne võti on `contentType + contentId`;
- `contentId` on string, sest tavakuulutuse bigint-ID ja hobusepakkumise UUID on erineva kujuga;
- mapper kontrollib RPC vastuse kohustuslikke välju ning teisendab snake_case väljad kliendimudelisse;
- `getMyMarketplaceItems` kutsub read-only `get_my_marketplace_items_v1` RPC-d ja toetab piiratud pagination'i, staatuse-, otsingu- ning rubriigifiltrit.

Selles checkpoint'is ei ühendatud uut API-t veel `useMyAreaListings` hook'iga ega muudetud Minu ala kasutajaliidest. Hobusepakkumisi veel ridades ei kuvata ning staatuse-, rubriigi-, avaldamise-, pildi- ja Energy mutatsioonid jäid muutmata. Andmebaasi ega productionit ei muudetud.

Järgmine väike töö algab olemasoleva hook'i ja UI-adapteri read-only auditiga. Seejärel ühendatakse ühine omaniku lugemisleping nii, et tavakuulutuste praegune kuvamine ja käitumine säilib; hobuse ridade kuvamine tuleb eraldi järgnevas patch'is.

<!-- SELQIRO_V2_MY_AREA_MARKETPLACE_ITEM_READ_CONNECTION_V1 -->

## 2026-09-12 — Minu ala ühise marketplace-item omanikuvaate lugemisühendus

Valmis ja brauseris kontrollitud:

- `useMyAreaListings` loeb omaniku sisu nüüd typed `getMyMarketplaceItems` kliendilepingu kaudu;
- vahekiht `getMyAreaOrdinaryListings` laseb esimeses etapis edasi ainult `contentType === "listing"` read;
- ühine lugemismudel teisendatakse täpselt olemasolevaks `MyIdentityListingCard` kaardilepinguks;
- tavakuulutuse staatuse kuvamine kasutab jätkuvalt `sourceStatus` välja;
- otsing, staatusefilter, omaniku rubriigifilter, viie rea eelvaade, staatuse muutmine, detailvaade ja muutmisvaade jäid samaks;
- hobusepakkumisi selles checkpoint'is veel ei kuvata;
- andmebaasi, productionit, avaldamist, rubriigiseoseid ega Energy't ei muudetud.

Teadaolev hilisem pisiparandus:

- kui kasutaja avab `Vaata kõiki` vaates nimekirja lõpust kuulutuse ja liigub brauseri Back-nupuga tagasi, taastub praegu viie rea eelvaade;
- hiljem tuleb eraldi return-context parandusega taastada laiendatud olek, aktiivsed filtrid ja kerimiskoht.

Järgmine eraldatud samm on content-type-teadlike Minu ala marsruutide ja tegevuste read-only audit enne hobusepakkumiste ridade kuvamist.

<!-- SELQIRO_V2_MY_AREA_MARKETPLACE_ITEM_ROW_ACTION_CONTRACT_V1 -->
## 2026-09-12 — Minu ala marketplace-item rea tegevusleping

Lisatud on kaks väikest feature-taseme moodulit:

- `myAreaMarketplaceItemRow.ts` määrab Minu ala ühise `listing | horse_offer` rea tüübi;
- `mapMyAreaMarketplaceItemRow.ts` teisendab ühise omaniku lugemismudeli puhtalt ja ammendavalt Minu ala reamudeliks.

Tavakuulutuse real on nüüd lepingus selgelt olemas:

- avaliku detaili marsruut;
- omaniku muutmisvaate marsruut;
- lubatud staatuse tegevused `active`, `paused`, `sold`.

Hobusepakkumise real on praegu teadlikult:

- detailimarsruut puudu (`null`);
- muutmismarsruut puudu (`null`);
- staatuse muutmine keelatud;
- lubatud staatuse tegevuste loend tühi.

See väldib olukorda, kus hobusepakkumisele kuvatakse töötavana tavakuulutuse nupp või kutsutakse valet mutatsiooni. Reamudel on ainult kuvamise ja võimekuste leping; serveripoolsed domeenimutatsioonid jäävad autoriteetseks.

Selles checkpoint'is ei ühendatud uut mudelit veel hook'i ega kasutajaliidesega. Hobuse ridu Minu alas veel ei kuvata ning andmebaasi, productionit, staatuse-, rubriigi-, avaldamise- ega Energy loogikat ei muudetud. Järgmine samm algab hook'i ja UI täpse read-only auditiga.

<!-- SELQIRO_V2_MY_AREA_CONTENT_TYPE_AWARE_ROWS_20260913 -->
## 2026-09-13 — Hobusepakkumised Minu ala kuulutuste loendis

Minu ala omanikuvaade loeb nüüd ühist `get_my_marketplace_items_v1` lepingut ning suudab samas kuulutuste loendis eristada tavakuulutusi ja hobusepakkumisi.

- Tavakuulutuse senine käitumine säilis: pilt ja tekst avavad detaili, „Muuda” avab muutmisvaate ning staatust saab hallata senise `active / paused / sold` tegevusega.
- Hobusepakkumine kuvatakse praegu kompaktse ainult-vaade reana. Sellele ei tekitata vale tavakuulutuse ID-d, detailimarsruuti, muutmismarsruuti ega tavakuulutuse staatusemuutust.
- Hobusereal on nähtavad pakkumise märk, pealkiri, pakkumise liik/asukoht, hind ja olek.
- Rea kõrgust ei suurendatud. Pildi või placeholder'i ala nihutati desktopis 8 px paremale, et see joonduks tavakuulutuste piltidega.
- Production build ja read-only brauseritest läbisid. Testi ajal ei muudetud staatust, rubriigiseoseid, avaldamist, Energy't, andmebaasi ega productionit.
- Varasem `Vaata kõiki` → detail → brauseri Back oleku taastamise pisiviga jääb eraldi hilisemaks paranduseks.

Järgmine samm algab read-only auditiga, mis määratleb hobusepakkumise omaniku detaili-, muutmis-, avaldamis- ja elutsükli tegevuslepingud enne esimese päris tegevuse lisamist.

<!-- SELQIRO_HORSE_OWNER_DETAIL_READ_V1 -->
## Turvaline hobusepakkumise omaniku detailvaate lugemisleping

Lisatud on `get_my_horse_offer_v1(uuid)`, mis loeb ühe hobusepakkumise ainult siis, kui see kuulub sisselogitud kasutaja aktiivsele identiteedile. Identiteeti ei anta brauserist kaasa, vaid see lahendatakse andmebaasis.

Omanikuvaade saab tulevase detaili- ja muutmisvormi jaoks kõik hobusepakkumise sisuväljad, omaniku privaatsema asukohainfo, elutsükli ajatemplid, `details` haruandmed ning järjestatud pildid. Brauserile ei tagastata Storage'i radu, üleslaadija ID-sid ega sisemist publication-event viidet.

See samm on ainult lugemisvundament. Minu ala hobuserida jääb praegu read-only kujule ning detailroute'i, muutmist, avaldamist, staatuse muutmist, rubriigiseost ega Energy tegevust ei lisata. Järgmine väike samm on typed kliendimudel, mapper ja RPC-wrapper.

<!-- SELQIRO_OWNER_HORSE_OFFER_DETAIL_READ_PRODUCTION_V1 -->
## 2026-09-13 hobusepakkumise omaniku detail-lugemise production checkpoint

Valmis ja productionis kontrollitud:

- lähtekoodi checkpoint `c866cde` (`Add owner horse offer detail read`) on GitHubis;
- migratsioon `20260913113000_add_owner_horse_offer_detail_read.sql` on linked productionis rakendatud;
- local ja remote migratsiooniajalugu on sünkroonis ning ootel migratsioone ei ole;
- productionis on read-only RPC `public.get_my_horse_offer_v1(uuid)`;
- kasutaja ja aktiivne identiteet lahendatakse serveris, klient annab ainult hobusepakkumise ID;
- hobusepakkumise tõeallikas jääb `public.horse_offers` ning hobuse jaoks ei looda varjatud dubleerivat tavakuulutuse rida;
- omanikuvaade saab järjestatud turvalise pildiinfo, kuid ei saa Storage'i radu, üleslaadija ID-d ega sisemist publication-event viidet;
- `PUBLIC` käivitusõigus on eemaldatud ja `anon` rollil puudub otsene käivitusgrant;
- värske production skeemidump, RPC leping, build ja puhas tööpuu läbisid järelkontrolli;
- järelkontroll oli read-only ning ei muutnud hobusepakkumisi, pilte, reeglitega nõustumisi, avaldamissündmusi, avaldamist, staatust, rubriike ega Energy't;
- kliendi route'i, detailvaadet ega muutmistoiminguid selles checkpoint'is ei lisatud.

Järgmine väike samm on typed omaniku detail-lugemise kliendileping: horse-offer entity tüüp, range mapper ja `get_my_horse_offer_v1` brauseri RPC-wrapper. UI, muutmine, avaldamine ja staatusetoimingud jäävad eraldi hilisematesse checkpoint'idesse.

<!-- SELQIRO_OWNER_HORSE_OFFER_DETAIL_CLIENT_CONTRACT_V1 -->

## 2026-09-13 — hobusepakkumise omaniku detaili typed kliendileping

Valmis sai hobusepakkumise omaniku detailvaate andmekihi esimene kliendipoolne checkpoint:

- lisati tüübid `OwnerHorseOfferDetail`, `OwnerHorseOfferImage` ja `OwnerHorseOfferStatus`;
- lisati range mapper, mis kontrollib serverist tulevat rida välja kaupa;
- lisati read-only `getMyHorseOffer(offerId)` wrapper productioni RPC-le `get_my_horse_offer_v1`;
- ühine identifikaator jääb `content_type + content_id`;
- puuduva või teisele identiteedile kuuluva pakkumise tühi tulemus muutub kliendis `null` väärtuseks;
- piltidest tuuakse kliendile ainult ohutu järjestatud metaandmestik;
- Storage'i sisemisi radu, üleslaadija ID-d ega publication-event'i sisemist viidet kliendimudelisse ei lisatud;
- mapperi käitumistest ja production build läbisid.

Selles etapis ei ühendatud veel hook'i, route'i ega kasutajaliidest ning ei lisatud ühtegi muutvat tegevust. Järgmine samm on omaniku hobusepakkumise detailroute'i ja hook'i read-only audit ning seejärel eraldi väike ühenduspatch.

<!-- SELQIRO_V2_OWNER_HORSE_OFFER_READ_ONLY_DETAIL_ROUTE_20260913 -->
## 2026-09-13 – hobusepakkumise omaniku read-only detailvaade

Valmis on hobusepakkumise omaniku eraldi detailvaade:

- route on `/v2/my-area/horse-offers/[id]`;
- detail loetakse typed `getMyHorseOffer` kliendilepingu kaudu;
- omaniku ja aktiivse identiteedi kontroll jääb `get_my_horse_offer_v1` RPC-sse;
- olemas on laadimise, vea, uuesti proovimise ja „ei leitud” olek;
- vaade näitab pealkirja, liiki, staatust, hinda, asukohta, pilte ja hobusepõhiseid andmeid;
- vaade on märgitud ainult omanikule nähtava lugemisvaatena;
- tavakuulutuse detail- ja muutmisroute jäid muutmata;
- teise aktiivse identiteedi pakkumist ei saa selle route'i kaudu avada.

Selles etapis ei lisatud muutmist, avaldamist, staatuse muutmist, rubriigiseoseid, pildihaldust, Energy kasutust ega andmebaasi- või productionimuudatust.

Build ja brauseritest läbisid. Minu ala hobuseread ei ava uut detailroute'i veel. Järgmine väike samm algab rea navigeerimise ja tagasipöördumise read-only auditiga ning ühendab seejärel ainult detaili avamise.

<!-- SELQIRO_MY_AREA_HORSE_OWNER_DETAIL_NAVIGATION_V1 -->
## 2026-09-13 – Minu ala hobuserea omaniku detailnavigeerimise checkpoint

Valmis ja brauseris kontrollitud:

- Minu ala `horse_offer` rida avab nüüd hobusepakkumise omaniku read-only detailvaate pildi või põhiteksti kaudu.
- Route on `/v2/my-area/horse-offers/[id]` ja identifikaator tuleb ühisest marketplace-item võtmeosast `item.contentId`; URL-is kasutatakse `encodeURIComponent` kaitset.
- Hind, staatus ja parempoolne ainult-vaate selgitus jäävad lingist välja, mistõttu rida säilitab kompaktse haldusloendi geomeetria.
- Hobusepakkumisele ei lisatud veel muutmist, avaldamist ega staatuse tegevusi.
- Tavakuulutuse detail-, edit- ja staatusehaldus jäid muutmata.
- Omaniku detailvaates kontrolliti sama pakkumise pealkirja, hinda, liiki, asukohta, pilte ning olemasolevaid hobusevälju; vaade jäi ainult lugemiseks.
- Desktopi ja kitsa vaate brauseritest läbis ning staged diff jäi testi ajal muutumatuks.
- Andmebaasi, productionit, rubriigiseoseid, pilte ega Energy't ei muudetud.

Teadlik hilisem parandus:

- Minu ala `Vaata kõiki` ja brauseri Back võivad taastada viie rea eelvaate, mitte sama avatud olekut ja scrollipositsiooni. See jääb eraldi return-context patch'iks.

Järgmine eraldatud töö:

- alustada read-only auditiga, mis määrab hobusepakkumise omaniku muutmise, avaldamise ja elutsükli mutatsioonide täpse järjekorra;
- mitte ühendada edit-, publication- ja status-mutatsioone üheks suureks patch'iks.


<!-- SELQIRO_V2_OWNER_HORSE_EDIT_READ_ONLY_CHECKPOINT_20260913 -->
## 2026-09-13 — Hobusepakkumise omaniku ainult lugemiseks mõeldud muutmisvorm

Omaniku hobusepakkumise detailvaatest saab nüüd avada sama pakkumise muutmisvormi:

`/v2/my-area/horse-offers/[id]/edit`

Vorm laadib olemasoleva pealkirja, kirjelduse, hobuseandmed, kasutuse/väljaõppe, tervise- ja käitumisinfo, hinna või otsija eelarve ning asukoha või otsingupiirkonna. Olemasolevad pildid kuvatakse tagastatud järjestuses. Konkreetse hobuse andmed ja `Otsin hobust` eelistused jäävad eraldi tähendusega väljadeks.

See etapp on endiselt ainult lugemiseks: väljad on lukustatud ning salvestamine, avaldamine, staatuse muutmine, reeglitega nõustumine, rubriigiseosed, pilditoimingud ja Energy tegevused ei ole ühendatud. Hobuseandmete tõeallikas jääb `horse_offers`; tavakuulutuse koopiat ei looda.

Algne kuuefailine muudatus läbis build'i ja kasutaja kinnitatud arvuti/kitsa vaate brauseritesti. Taastamiseks saadetud ZIP-is oli täpselt sama testitud muudatus ning stage'imata muudatusi ei olnud. ZIP-i kogumine ise ei olnud uus build ega brauseritest. `Otsin hobust` haru ei olnud brauseris kontrollitud, sest sobivat mustandit polnud. Dokumenteerimise ja commit/push'i skript nõuab enne commit'i värsket edukat build'i.

Järgmine terviklik funktsioon on olemasoleva mustandi muutmine ja salvestamine sama pakkumise ID-ga. Enne ühendamist tuleb võrrelda päris vormi- ja salvestuslepingut, et muutmata või vormis mittekuvatud andmeid ei kustutataks vaikimisi. Avaldamine, staatused ja pildihaldus jäävad eraldi töödeks.

Töötempot võib tõsta, ühendades sama väikese funktsiooni API, hook'i, kasutajaliidese, testid ja dokumentatsiooni üheks checkpoint'iks. Kvaliteedikontrollid jäävad alles; turvatundlikke andmebaasi-, avaldamis-, kustutamis- ning Energy/maksete muudatusi ei ühendata kiiruse nimel.

Kuulutuse lisamise põhitee jääb otse `Avalda kuulutus`; `Salvesta hilisemaks` on vabatahtlik. Minu ala `Vaata kõiki` ja tagasipöördumise kerimiskoha taastamine jääb eraldi hilisemaks paranduseks.


<!-- SELQIRO_OWNER_HORSE_DRAFT_UPDATE_CONTRACT_20260913 -->
## 2026-09-13 — Hobusemustandi turvalise uuendamise serverileping

Ainult-vaate muutmisvormi checkpoint `5f59250` on lõpetatud. Salvestuse lähteaudit
näitas, et vana loomisfunktsiooni otse kasutamine võiks kirjutada üle vormis
mittekuvatud andmeid ning ei kontrolliks vahepealseid muudatusi.

Uus eraldi serverileping uuendab ainult olemasolevat aktiivse identiteedi mustandit.
Vorm saab hiljem andmed koos andmeversiooniga; vananenud versiooniga salvestus
lükatakse tagasi. Muutmata väljad, privaatne asukohainfo ja kõrvalised detailid
säilivad. Hobuse pakkumise liik, avaldamine, olek, pildid ja Energy ei muutu.

Vana salvestusfunktsioon jäi selles etapis muutmata. Selle enda kirjutused ei ole
veel versioonikontrolliga; enne uue muutmisvormi avamist tuleb ka „Salvesta
hilisemaks” korduvsalvestus ohutult uue lepinguga ühendada ja vana uuendustee piirata.

Kohalikud uue lepingu ning vana salvestuse/lugemise regressioonitestid ja build
läbisid. Testiks lisatud skeem ja testandmed pöörati tagasi. Productionisse midagi
ei rakendatud ning kasutajaliides jäi ainult vaatamiseks. Järgmine samm on tulemuse
ülevaatus, lähtekoodi commit/push ja eraldi kontrollitud productioni etapp.


<!-- SELQIRO_HORSE_DRAFT_UPDATE_PRODUCTION_20260914 -->
## 2026-09-14 — Hobusemustandi uuendamisleping on productionis

Kell 20:08–20:11 käivitatud kontrollitud etapp rakendas migratsiooni
`20260913190000_add_owner_horse_offer_draft_update.sql` päris Supabase'i projekti.
Lähtekood jäi puhtale ja push'itud commit'ile `fae9914`. Kõik 18 migratsiooni olid
järelkontrollis kohaliku ja productioni ajaloo vahel kooskõlas; viimane kuivproov
näitas, et ootel migratsioone pole. Varasem „productionisse rakendamata” seis on
selle lepingu puhul nüüd ajalooline.

Andmebaasis on andmeversioon, seda kasvatav trigger ja neli uut funktsiooni.
Järelkontroll kinnitas kavandatud struktuuri, funktsioonide sisu ja otseseid õigusi
ning ülejäänud võrreldud public-skeemi säilimise. Varasem puuduvate tabelite teade
oli kontrollskripti tuvastamisviga, mitte kadunud tabelid.

See ei avanud veel muutmisvormi salvestamiseks. Vana „Salvesta hilisemaks”
korduvsalvestus ei kontrolli andmeversiooni ning tuleb enne uue muutmisvormi
lubamist turvaliselt uue lepinguga kooskõlla viia. Kuulutuse lisamise põhitee jääb
„Avalda kuulutus”; mustandi salvestamine on vabatahtlik.

Productioni etapis ei tehtud testkuulutuste kirjutusi ega korratud build'i,
SQL-teste või brauseriteste. Päris kohalik SQL-test ja build läbisid varem samal
hommikul; kohalik testmigratsioon pöörati tagasi. Productioni uute funktsioonide
kasutajapäringuid ega Verceli deploy'd see struktuurikontroll ei kinnita.
Skeemikoopiad jäid arvutisse ega ole kuulutuste andmekirjete varukoopiad.

Järgmise vestluse hetkeseis ja üks järgmine töö asuvad nüüd
`docs/99_V2_HANDOFF_NEXT_CHAT.md` alguses. Lõpetatud rakendamis-, eelkontrolli-,
parandus- ja commit-skripte ei korrata. Rakendatud migratsiooni ei muudeta.


<!-- SELQIRO_HORSE_DRAFT_REPEAT_SAVE_CLIENT_V1 -->
## Hobusemustandi korduvsalvestuse klient — 2026-09-14

„Salvesta hilisemaks” esimene salvestus loob mustandi. Järgmised salvestused
kasutavad sama ID-d, viimase kinnitatud vastuse andmeversiooni ja ainult muutunud
välju. Pealkirja parandamine ei saada privaatse asukoha asemele null-väärtusi.
Salvestatud pakkumise liiki selles vormis ei teisendata. Identiteedivahetusel jääb
sisestus alles, kuid vale identiteediga salvestamine blokeeritakse; konto vahetus
või väljalogimine eemaldab eelmise konto vormi. Teadmata tulemuse või konflikti
korral ei saadeta päringut automaatselt uuesti. Mustandit saab kontrollida eraldi
aknas. Pilte see tegevus endiselt ei salvesta.

Andmebaasi ega omaniku muutmisvaadet ei muudeta. Vana serveri uuendustee tuleb
pärast uue kliendi kontrollimist ja kasutuselevõttu eraldi sulgeda. Esmase loomise
täielik identiteedi- ja korduskatsekaitse vajab veel serverilepingut. Mustandi
salvestamine jääb vabatahtlikuks ning avaldamine põhitegevuseks.

Käivitaja lisab ainult kliendi, testid ja dokumendid, teeb automatiseeritud testid
ning build'i ja jätab muudatuse stage'ituks, mitte commit'ituks. Brauseritest ja
commit/push vajavad eraldi kinnitust; nende tegelik seis on tulemuste ZIP-is.


<!-- SELQIRO_REPEAT_SAVE_BROWSER_COPY_20260915 -->
## 2026-09-15 — Korduvsalvestuse brauserikontroll ja abitekstide täpsustus

Kasutaja kinnitas, et „Otsin hobust” muudatused säilivad pärast salvestamist ning
kitsas vaade on korras. Identiteeditestis oli B all salvestamine keelatud ja hoiatus
nähtav; A juurde naastes sai jätkata ning kasutaja sõnul säilis muudatus. Need on
kasutaja kinnitatud kontrollid, mitte eraldi serveripoolne ID- või loendusaudit.

Nelja jagatud hobuseväljade komponendi vananenud „ainult lokaalne / midagi ei
salvestata” abitekstid asendatakse väljade tähendust ja privaatsust selgitava tekstiga.
Salvestusloogikat ei muudeta. Salvestamise tagasiside jääb „Jätkad hiljem?” plokki.
Pilte mustandisalvestus endiselt ei salvesta ja Minu ala editor jääb ainult vaatamiseks.

Varasem päris build ja 53 Node-kontrolli läbisid paigaldamisel. Lõpetamisskript lisab
neli tekstikontrolli, kordab teste ja build'i ning küsib alles pärast lühikest
vaatekontrolli COMMIT PUSH kinnitust. Tegelik lõpptulemus tuleb uuest ZIP-ist.
Uusi andmebaasi-, avaldamis-, pildi- ega Energy toiminguid siin ei tehta.

Pärast kliendi commit/push'i on järgmine samm juurutuse kontroll; alles seejärel
vana serveri kaitseta uuendustee eraldi lõpetamine ja esmasalvestuse kaitsete töö.
Omaniku editori avamine ei kuulu sellesse checkpoint'i.


<!-- SELQIRO_HORSE_LEGACY_RETIREMENT_LOCAL_20260916 -->
## 2026-09-16 — Vana hobusemustandi uuendustee sulgemise kohalik kandidaat

Uus klient on commit'il `86e62d6` ning kasutaja kontrollis selle productioni kuvamist.
Järgmine kitsas serverikandidaat jätab esimese mustandiloomise tööle, kuid keeldub vana
funktsiooni kaudu olemasoleva ID uuendamisest. Korduvsalvestus kasutab senist uut
andmeversiooniga funktsiooni. Testkuulutusi, kontosid ega identiteete ei kustutata.

See dokument lisatakse pärast kohalike rollback-testide, 57 klienditesti ja build'i
läbimist. Täpne tulemus ja stage'imise seis on skripti ZIP-is. Testiks lisatud skeem
ja kirjed pööratakse tagasi; productionisse uut migratsiooni ei rakendata ja commit/push'i
selles käivitajas ei tehta. Olemasolev productioni migratsioon jääb puutumata.

Enne päris rakendamist on vaja eraldi kahe ühendusega üleminekukontrolli: vana juba
käivitatud päring ei kao lihtsalt funktsiooni definitsiooni vahetamisega. Omaniku
muutmisvorm jääb lukku. Esmase loomise identiteedi atomaarne kontroll ja kordusloomise
püsiv vältimine on endiselt eraldi tööd. Pildid, avaldamine ja Energy ei muutu.


<!-- SELQIRO_LEGACY_CUTOVER_LOCAL_PASS_20260916 -->
## 2026-09-16 — vana uuendustee päris mitme ühendusega katse läbis

Kasutaja 22:02 kohaliku PostgreSQL 17.6 katse tulemus on PASS. Katse toimus ühes
uues tühjas märgistatud testbaasis. Hobusefunktsioonid ja uus piirang olid täpsed
lähtefailid; autentimise, identiteedi ja reeglite sõltuvused olid sünteetilised.
Vana juba alanud väljakutse võis lõpetada pärast funktsiooni asendamist. Negatiivne
kontroll näitas hilist ülekirjutamist ainult sünteetilisel testkirjel. Ootevärav ei
lubanud jätkata enne vanade, sealhulgas jõude avatud tehingute lõppu. Ühtegi ühendust
ei tapetud. Kahe samaaegse sama revisjoniga uuenduse puhul läbis üks ja teine sai
versioonikonflikti; võitja sisu säilis ja revisjon suurenes ühe võrra.

Testbaas eemaldati; algse kohaliku baasi kontrollitud kataloog, ridade räsid ja
loendurid ning baaside nimekirja räsi jäid samaks. Jälgimine jäi sisse; õigusi ei
antud ega seadistusi muudetud. Kuus vigase vaatlusvastuse kontrolli olid sünteetilised,
mitte päris väljalülitatud jälgimise või kahefaasilise tehingu katsed. Kõik 51
manifestikirjet vastavad. ZIP-i SHA-256:
`4b3a73556c8330b6d1b4838397ea2e6601c8d647b4acc06c592065e04a049d51`.

Üheksa faili jäid katse ajal stage'ituks commit'i 86e62d6 peale. Varasemad päris
SQL-regressioon, 57 TAP Node-testi ja build on eraldi 20:37-20:38 tõend. Lõpetamise
skript täiendab ainult viit olemasolevat dokumenti, hoides SQL-i ja teste muutmata;
commit/push ja värske build kinnitatakse alles selle skripti tulemuses.
Productioni uus migratsioon 20260916200000 ei ole selle sammuga rakendatud.
Järgmine töö pärast kinnitatud commit'i on eraldi productioni kirjutuspausi,
vanade tehingute lõpuni ootamise ja eelkontrolli leping. Üksnes replace→drain ei
peata uusi kirjutusi ega taga ülekirjutuse puudumist ootamise ajal. Omaniku editor
jääb ainult lugemiseks. Esmase loomise identiteedi- ja püsiva kordusloomiskaitse,
avaldamise, piltide, Energy ning elutsükli tööd jäävad eraldi. Testkuulutusi, kontosid,
identiteete ega katse päevikut ei kustutata. Läbitud katseid ei korrata.


<!-- SELQIRO_HORSE_LEGACY_PRODUCTION_COMPLETE_20260919 -->
## 2026-09-19 — vana kaitseta hobusemustandi uuendustee on productionis suletud

See tulemus asendab varasemad selle töö „rakendamata”, „pausi ettevalmistamine” ja
„lõppkontroll pooleli” sissekanded. Lähtekoodi alus on commit `3e61c14`.

Migratsioon `20260916200000_retire_legacy_horse_draft_updates.sql` rakendati
17. septembril umbes kell 21:01 ühe tavalise Supabase CLI käsuga. Hobuseridade
ajutine kirjutuspaus eemaldati samas jooksus pärast kontrollitud tehingute lõppu.
Viimane skeemivõrdlus peatus siis käivitaja puuduse tõttu: võrdlus arvestas
funktsiooni koodi, kuid mitte sama migratsiooni kavandatud kirjeldava kommentaari
muutust. Salvestatud skeemide kontroll tõendas, et muid erinevusi ei olnud.

19. septembri kell 08:25–08:26 eraldi lõpetav lugemiskontroll kinnitas värskelt
õige funktsioonikeha ja tegeliku ajaloo, kõik 19 rakendatud migratsiooni, tühja
kuivproovi ning ajutise pausi puudumise. Uues skeemivõrdluses oli kummalgi poolel
1328 SQL-lauset ja pärast kahe täpselt lubatud muutuse eraldamist 0 jääkerinevust.
Operatsioonipäevikusse lisati üks kohalik COMPLETE-kirje; kümmet varasemat kirjet
ja kolme lõpetatud katsete päevikut ei muudetud.

Kontrollitud tõend:
`horse-cutover-verification-20260919-082523-_vqh681n.zip`
SHA-256: `e084a6e40cc4c1757c4a953dda66a901670aebcb4eba768114c6ea68aec9a954`.

Esimese mustandi loomine jääb võimalikuks. Olemasolevat mustandit vana funktsiooni
kaudu enam üle kirjutada ei saa; korduvsalvestus kasutab sama ID-d, täpset
andmeversiooni ja ainult muudetud välju. See ei lahenda veel esimese loomise
identiteedivahetuse ja vastuse kadumisest tekkiva kordusloomise kõiki riske.

Lõpetav kontroll productionisse ei kirjutanud ega korranud migratsiooni,
build'i, SQL-, Node- või brauseriteste. Selle jooksu ajal oli `main` puhas ja
GitHubiga sama. Skeemikoopiad jäävad Maci; need ei ole kuulutuste andmevarukoopiad.

Nüüd kinnistatakse tulemus neljas projektdokumendis. See dokumenteerimissamm ei
muuda rakendust ega andmebaasi; selle värske build'i, commit'i ja push'i tegelik
tulemus tuleb lugeda lõpetamisskripti raportist.

Pärast dokumenteerimise kinnitatud lõppu on järgmine töö olemasoleva mustandi
omanikupoolse muutmise lähteaudit ja täpne leping: andmed ning andmeversioon peavad
tulema ühest lugemisest, salvestus peab säilitama muutmata andmed ja konfliktis
kasutaja sisestuse. Minu ala muutmisvorm on praegu endiselt ainult lugemiseks.
Pilti, avaldamist, olekuid, rubriike ja Energy't sellesse sammu ei ühendata.
Kuulutusi ega kontosid ei kustutata; „Salvesta hilisemaks” jääb vabatahtlikuks.

Lõpetatud rakendus-, pausi-, taastumis- ja kontrollskripte enam ei käivitata.
Rakendatud migratsioone, operatsioonikausta ega katsete päevikuid ei muudeta.


<!-- SELQIRO_OWNER_HORSE_DRAFT_EDITOR_CLIENT_20260919 -->
## 2026-09-19 — Minu alast uuesti avatud hobusemustandi muutmine

Lähtepunkt on `8914dc1`. Vana kaitseta salvestustee sulgemine on productionis
lõpetatud ja dokumenteeritud. Seda andmebaasietappi ei korrata.

See kliendimuudatus ühendab olemasoleva mustandi muutmise: Minu ala hobuserea
pildilt või pealkirjalt avatakse pakkumise vaade ning sealt „Muuda mustandit”.
Andmed ja nende täpne andmeversioon loetakse koos. Salvestamine kasutab sama ID-d
ja muudab ainult kasutaja muudetud lubatud välju; uut kuulutuse koopiat ei looda.

„Otsin hobust” eelistused, eelarve ja otsingupiirkond jäävad müügihinnast ning
konkreetse hobuse asukohast eraldi. Salvestatud „pole teada” sugu ei muutu lihtsalt
vormi avamise tõttu eelistuse puudumiseks. Tundmatu andmekuju puhul kirjutusi ei
avata. Täpse privaatse asukohaga pakkumise linna/piirkonna muutmine on piiratud,
aga näiteks pealkirja või hinna parandamine säilitab privaatse asukoha.

Salvestamise ja värskete andmete laadimise ajal on väljad lukus. Kui kirjutus on
kinnitatud, kuid uus lugemine ebaõnnestub, pakutakse lugemise kordamist, mitte
teist kirjutust. Kahe sama algversiooniga avatud vormi konflikt ei kirjuta esimese
salvestaja tulemust üle. Teadmata tulemuse või konflikti korral säilib sisestus;
serveriandmetega asendamine on eraldi selgelt kinnitatav tegevus.

Sellel täpsel editorirajal ei tehta identiteedivahetusel enam täisvärskendust.
Vale aktiivse identiteedi all ei saa salvestada; algse identiteedi juurde naastes
jääb sama vorm ja andmeversioon alles. Konto vahetus või väljalogimine eemaldab
vana konto sisestuse. Muude Minu ala lehtede käitumine jääb endiseks.

See on ainult mustandi tekstide ja andmete muutmine. Pakkumise liik, staatus,
pildid, avaldamine, reeglinõustumised, rubriigid ja Energy ei muutu. Mitte-mustand
on endiselt ainult vaatamiseks. Esmase loomise tugevamad identiteedi- ja
kordusloomiskaitsed jäävad eraldi töödeks.

Paigaldaja kontrollib 129 Node-kontrolli ja teeb ühe päris kohaliku build'i.
Testides kasutatakse simuleeritud API-d; need ei asenda uut brauseritesti.
Enne commit/push'i tuleb kontrollida olemasoleva mustandi salvestuse püsimist,
otsingumustandit, kahe vahekaardi konflikti, uue editori identiteedivahetust ning
arvuti/kitsast vaadet ja tavakuulutuse regressiooni. Paigaldaja ise commit'i ei tee.
Salvestamata sisestus on ainult avatud vormi mälus, mitte brauseri püsisalvestuses.


<!-- SELQIRO_OWNER_HORSE_VIEW_CORRECTION_20260919 -->
## 19.09.2026 — Hobuse omanikuvaate andmed ja ühine päis

Kasutaja test kinnitas, et „Otsin hobust” pealkiri, eelarve ja otsingupiirkond
salvestuvad; viimane eelarve/asukoht oli editoris alles, kuid detail näitas müüja
hinna ja konkreetse hobuse asukoha välju. Samuti puudus detailis/editoris ühine päis.
Müügi hind/asukoht, kahe vormi vanema salvestuse tõrjumine ja kitsas vaade töötasid.
Identiteedikatse jäi puuduva päise tõttu tegemata, mitte kasutaja vea tõttu.

Parandus loeb detailis ostja eelarvet, otsingupiirkonda ja eelistusi õigetest
salvestatud väljadest ning ühendab mõlemad lehed olemasoleva ühise V2-päisega.
Ühe lehe kohta on üks päis ja üks põhisisu main-element. Salvestamise, õiguste ja
andmeversiooni loogika ei muutu. Vigase andmekuju puhul ei oletata hinda/asukohta.

Nimekirja praegune serveripäring neid otsija välju üldse ei tagasta. Seepärast on
seal ajutiselt aus viide „Eelarve detailvaates / Otsingupiirkond detailvaates”,
mitte eksitav „Hind kokkuleppel / Asukoht täpsustamata”. Numbriline eelarve ja
otsingupiirkonna väärtus NIMEKIRJAS vajavad veel eraldi väikest lugemislepingu
laiendust. Parandus ei kopeeri eelarvet müügihinnaks ega tee iga rea kohta lisapäringut.

Selles kliendiparanduses puuduvad andmebaasikäsud, migratsioonid ja commit/push.
Koos varasema paketiga on pärast edukat testi/build'i 29 faili stage'itud. Uus
37 kontrolli lisandub senisele 129-le; simuleeritud API/hook/JSX kontrollid ei
asenda brauserit. Järgmine on salvestatud wanted-detaili, nähtava päise, editori
A–B–A identiteedikaitse ja kitsa vaate sihitud katse. Enne commit'i vaatame tulemuse
üle; seejärel tuleb nimekirja andmeleping eraldi serverietapina.


<!-- SELQIRO_OWNER_HORSE_EDITOR_BROWSER_ACCEPTED_20260919 -->
## 2026-09-19 — Hobusemustandi muutmine ja omanikuvaade läbisid brauserikontrolli

Minu alast saab avada olemasoleva hobusemustandi, muuta lubatud välju ja salvestada
sama pakkumise ID-ga. Salvestus kasutab loetud andmeversiooni; muutmata andmeid ei
kirjutata vormi vaikimisi väärtustega üle. Avaldamist, pilte ega staatust see ei muuda.

Kasutaja kinnitas pärast kuvamisparandust: „Otsin hobust” detailis on salvestatud
5000-eurone ostueelarve ja Rapla maakond; identiteedi vahetamise test on korras;
kitsas vaade on korras. Päis on nüüd ka detailis ja editoris. Teise identiteedi all
peitub vorm ning algse juurde naastes säilib sisestus. Varem kinnitati ka müügihinna
ja asukoha säilimine ning vanema avatud vormi salvestuse tõrjumine.

Viimane paranduse jooks läbis 166 automatiseeritud kontrolli ja päris build'i.
Automaatkontrollide API/hook/JSX-vastused on sünteetilised, mitte brauseritestid.
Lõpetamissamm täiendab ainult nelja põhidokumenti, teeb värske build'i ja küsib
commit/push'i kinnitust. Tegelik uus commit ja puhas lõppseis tuleb võtta skripti
lõpptulemusest, mitte eeldada selle sissekande olemasolu põhjal.

Minu ala nimekirjas on otsingupakkumise summa ja piirkonna asemel veel selge viide
detailvaatele. Praegune serveri nimekirjapäring neid andmeid ei tagasta. Järgmine
eraldi töö on selle lugemislepingu väike laiendus; eelarvet ei muudeta müügihinnaks,
otsingupiirkonda hobuse pärisasukohaks ega lisata igale reale eraldi detailipäringut.
Vormi asukohakokkuvõttes võib võrdne linna ja maakonna tekst korduda; see väike
esitlusviimistlus ei tähenda salvestatud andmete kadumist.

Andmebaasi lõpetatud üleminekut ei korrata ja päevikuid ei muudeta. Hobuse avaldamine,
pildihaldus, staatused, rubriigid, Energy ning Minu ala tagasipöördumise kontekst
jäävad omaette järgmisteks töödeks. Portaali lisamisvoog jääb publish-first.


<!-- SELQIRO_WANTED_OWNER_READ_ISOLATED_ACCEPTED_20260922 -->
## 2026-09-22 — Ostusoovi nimekirja lugemisosa terviktest läbis

Viimane kindel lähtekoodi alus on `1ae842f`: hobuse mustandi muutmine ja parandatud
omanikuvaated on olemas. Minu ala nimekirjas ei näidata veel ostusoovi summat ega
otsingupiirkonda otse, sest kasutajaliides kasutab endiselt senist V1 päringut.
Uus V2 lugemisleping lisab ainult vajaliku kokkuvõtte. Ostueelarve ei ole müügihind
ja otsingupiirkond ei ole hobuse tegelik asukoht. Iga rea jaoks eraldi päringut ei tehta.

22. septembril kell 11:26–11:30 läbis muutmata wanted-SQL-test päris PostgreSQL-is
kõik 133 kontrollteadet ning mõlemad lõppmarkerid. Katse oli uues eraldatud
abikonteineris, kus kasutati kogutud päris tabeli-, funktsiooni- ja õigusekirjeldusi
ning ainult katse enda proovikirjeid. Tagasipööre säilitas kontrollitud skeemi ja
õigused, 13 tabelit jäid tühjaks ning ajutised funktsioonid kadusid. Abikonteiner
eemaldati. Algse Selqiro baasi kontrollvalim ja valitud skeem jäid muutmata.

Tõend: `wanted-selected-schema-test-20260922-112615-yvgblt0g.zip`,
SHA-256 `303fbefa07177fc88a936a2f18d0b078c9fe5d332d120d81f5d23cb5b0ee81fe`.
See ei olnud kogu Supabase'i, productioni ega brauseri test. Eelmise päeva algse
andmebaasikrahhi põhjus pole tõendatud; algset katkestatud jooksu ei nimetata edukaks.
Sama testi algse baasi peal uuesti ei käivitata.

Järgneb lähtekoodi seitsmefaililine checkpoint: neli põhidokumenti, lugemislepingu
dokument ja muutmata migratsiooni-/testifail. Lõpetaja teeb värske build'i ning
küsib COMMIT PUSH. Tegelik valmimine ja uus commit võetakse tulemuste ZIP-ist.
Andmebaasi selles sammus ei muudeta. Seejärel tuleb eraldi productioni ainult
lugemise eelkontroll, eraldi kinnitatud rakendamine ning alles siis nimekirja
ühendamine uue vastusega. Senine salvestamine, detailvaade, pildid ja Energy ei muutu.

Kinnitatud käivitamissiht: kasutaja saab pakkumise või soovi avaldada, otsida,
teenust lisada/leida ja ühendust võtta. Pooled võivad Selqiro sõnumites kokku
leppida, kuid portaal ei vahenda alguses nendevahelisi tehinguid ega paku keerulist
broneerimist. Selqiro enda Energy-ostud on sellest eraldi. „Müün”, „Soovin osta”,
„Annan rendile” ja „Soovin rentida” on ühise lihtsa vormi arendussuund; kinnisvaral
sobib üürimise sõnastus. Neid tavakuulutuste uusi valikuid see lugemispakett veel ei ava.


<!-- SELQIRO_WANTED_OWNER_READ_PRODUCTION_VERIFIED_20260923 -->
## 2026-09-23 — Ostusoovi kokkuvõtte lugemine on productionis valmis

23. septembri 09:56-09:58 jooks rakendas ühe kinnitatud migratsiooni
`20260920150000_add_owner_marketplace_wanted_summary.sql`. Rakendamiskäsk lõppes
edukalt. Kõik 20 migratsiooni on nüüd productioni ajaloos olemas; järelkuivproov
näitas, et ootel migratsioone ei ole. Uute funktsioonide lepingud ja õigused ning
ülejäänud public-skeemi säilimine kontrolliti kasutaja Macis. Lähtekood jäi puhtalt
commit'ile `53615de`, mille võrdsust GitHubi main-haruga jooksus kontrolliti.

Tõend: `wanted-owner-production-rollout-20260923-095611-ncu89gqs.zip`.
See ei ole uus brauseritest. Rollout ei muutnud kuulutuste sisu, salvestamist,
revisjone, pilte, reegleid, avaldamist ega Energy't. Varasem mustandi muutmine,
otsingukuulutuse detail ja identiteedivahetus jäävad tööle.

Uus lugemine annab omaniku nimekirja jaoks ainult ostueelarve ja otsingupiirkonna
vajaliku kokkuvõtte. Kogu privaatset details-sisu ei saadeta nimekirjale.
Ostueelarve ei muutu müügihinnaks ja otsingupiirkond ei muutu hobuse asukohaks.

Järgmine kasutajale nähtav töö on ühendada Minu ala nimekiri selle vastusega:
„Eelarve kuni 5 000 €” ja sobiv otsingupiirkond otse rea juures, ilma detaili
avamise või kuulutuse uuesti salvestamiseta. Praegune klient kasutab veel V1
lugemist; selle dokumenteerimisega kuva ei muutu. Kliendimuudatus saab oma
vormingu-, identiteedi- ja kitsa vaate kontrolli. Ühe rea jaoks eraldi päringuid
tegema ei hakata ning vigasest/puuduvast kokkuvõttest ei mõelda väärtusi välja.

Käesolev viie dokumendi lõpetaja teeb värske build'i ning küsib COMMIT PUSH.
Andmebaasi ja SQL-teste ei käivitata; uut commit'i näitab lõpetaja tulemus.
Rakendamise päevik on COMPLETE ja jääb muutmata. Vanu katseid ega APPLY-t ei korrata.
Portaali põhimõte jääb lihtsaks: avaldan, leian, võtan ühendust ja lepime kokku.


<!-- SELQIRO_WANTED_OWNER_LIST_CLIENT_20260923 -->
## 2026-09-23 — Ostusoovi eelarve ja piirkond otse Minu ala nimekirjas

Alus on puhas ja GitHubi saadetud `4f44a88`, mille dokumenteerimisjooks lõppes
23. septembril kell 10:30. Uus lugemisleping rakendati productionis juba kell 09:58.
Selles kliendietapis andmebaasi enam ei muudeta ega SQL-teste korrata.

Minu ala nimekiri ühendatakse uue vastusega. Olemasoleva „Otsin hobust” rea juures
saab näha näiteks „Eelarve kuni 5 000 €” ja „Rapla maakond”, ilma kuulutust uuesti
salvestamata. Paindlik eelarve jääb paindlikuks. Ostja eelarvet ei esitata müügihinnana
ning otsingupiirkonda ei käsitleta konkreetse hobuse tegeliku asukohana.

Puuduvatest või vigastest andmetest midagi välja ei mõelda: vastav tekst suunab
jätkuvalt detailvaatesse. Ühesugust linna ja maakonna teksti näidatakse ühe korra.
Kehtiv tühi piirkond kuvatakse lisamata piirkonnana. Kogu privaatset kuulutuse
lisainfot nimekirjale ei laadita; kasutatakse üht piiratud päringut.

Müügi- ja muud hobusepakkumised ning tavakuulutuste tegevused säilivad. Olemasolev
mustandi muutmine, salvestuskonflikti kaitse ja identiteedivahetus jäävad alles.
Avaldamist, pilte, staatuseid ega Energy loogikat selles etapis ei muudeta.

Paigaldaja teeb 245 kliendikontrolli ja päris projekti build'i ning stage'ib ainult
määratud failid. Tulemust kinnitab tema ZIP. Brauseritest, commit ja push on veel
järgmine samm. Brauseris kontrollida olemasolevat ostusoovi, müügikuulutust,
identiteedivahetust ja kitsast vaadet. Testiks pole uut kuulutust ega kuulutuse salvestust vaja.
Piirkonna/eelarve otsingufiltreid see ühendus ei lisa; senine otsing jääb samaks.


<!-- SELQIRO_WANTED_LIST_ACCEPTED_AND_KUULUTUSED_DECISION_20260924 -->
## 2026-09-24 — Ostusoovi nimekiri testitud; üldnimetuseks Kuulutused

Kasutaja kinnitas, et Minu ala ostusoovi nimekiri töötab: real ja detailis on
ühtlaselt „Eelarve kuni 5 000 €” ning „Rapla maakond”. Kinnitati ka müügi- ja
tavakuulutuste säilimine, identiteedi A -> B -> A vahetus ning kitsas vaade.
Ekraanipildid näitavad eelarve/piirkonna vastavust; muud tegevused põhinevad
kasutaja kinnitusel, mitte selle lõpetaja automaatsel brauseritestil.
24. septembri 09:53 jooksus läbisid 245 kliendikontrolli ja tegelik Next build.
17 faili on selle tõendi järgi stage'itud, commit/push veel tegemata.
Lõpetaja uuendab viit dokumenti, teeb build'i ja küsib COMMIT PUSH. Uut commit'i
ning puhast ja GitHubiga võrdset lõppseisu näitab tema tulemuste ZIP.

Kasutaja kinnitas üldnimetuse muutmise: „Tooted” asemel „Kuulutused”. Hobust ega
muud eluslooma ei nimetata tooteks. Järgmine eraldi sõnastusparandus hõlmab
menüüsid, avalehe ja kuulutuste vaate pealkirju, otsingut, esiletõstetud kuulutusi
ja sobivaid tagasilingi/tühja vaate tekste. Tarbetu „PRODUCT DISCOVERY” eemaldame.
Üldise lisamistegevuse nimetus on „Lisa kuulutus”, mobiilis lühidalt „Lisa”.

„Teenused” jääb eraldi ja päris ettevõtte „Tootenäidised” säilib. Veebiaadresse,
API- ja andmebaasinimesid, otsingut ega salvestus-/avaldamisloogikat ei muudeta.
Mobiili lisamisnupu siht jääb praeguseks /sell; nimemuutus ei ava uusi võimekusi.
Lõpetaja kogub järgmise paranduse vajalikku lähtekoodi ainult lugemiseks; ta ise
nimetusi veel ei asenda. Nii jääb testitud nimekirjaparandus eraldi commit'iks.

Productioni lugemisleping on varasemalt rakendatud ja kontrollitud. SQL-i ega
APPLY-t ei korrata; päevikuid ei muudeta. Veebijuurutust tuleb kontrollida eraldi.
Portaali käivitamise eesmärk on lihtne kuulutamine, leidmine ja kontakti võtmine,
mitte portaali vahendatud tehingud või keeruline broneerimine.


<!-- SELQIRO_KUULUTUSED_WORDING_UI_20260924 -->
## 24.09.2026 — Kuulutused, mitte Tooted

Testitud Minu ala nimekirjaparandus lõpetati commit'iga `869be7b`: build ja push
läbisid, tööpuu oli puhas. Selle tegelik lõppkontroll oli 24.09.2026 kell 11:03 (+03).
„Otsin hobust” nimekirjarea ostueelarve ja otsingupiirkond on nüüd kliendikoodis
ühendatud. Verceli juurutuse tulemust see tõend eraldi ei kinnita.

Järgmine, eraldi sõnastusparandus kasutab V2 üldnimetusena „Kuulutused”. Otsingus
on „Otsi kuulutusi…”, esiletõstetud osas „Esiletõstetud kuulutused” ning tagasilingil
„Tagasi kuulutuste juurde”. Üldine lisamistekst on „Lisa kuulutus”, mobiilis „Lisa”.
Teenused ja ettevõtete päris tootenäidised jäävad oma nimetustega alles.

See muudab ainult 10 mooduli nähtavat sõnastust ja eemaldab liigse ingliskeelse
Product Discovery sildi. Aadressid ja andmebaas jäävad samaks; hobuste avaldamist,
avalikku otsingut, makseid ega uusi ostu-/rendivooge selle sammuga ei lisata.
Paigaldaja jätab 16 faili stage'i ja ootab brauserikontrolli; commit/push tuleb
hiljem. Loe tegelikku testide/build'i tulemust paigaldaja raportist, mitte siit.


<!-- SELQIRO_KUULUTUSED_WORDING_ACCEPTED_20260925 -->
## 25.09.2026 — „Kuulutused” sõnastuse brauserikontroll läbis

Kasutaja kinnitas: „testides on korras”. Üldine menüü, vaheleht ja pealkiri on
„Kuulutused”, otsing „Otsi kuulutusi…”, esiletõstetud ja lähedal olevate tulemuste
pealkirjad kasutavad sama sõna. Mõlemad tagasilingid („Tagasi kuulutuste juurde”
ja „Tagasi profiilile”) säilivad õiges kontekstis. Mobiilinupp on „Lisa” ning
lisamisvormi pealkiri „Lisa kuulutus”. Teenused ja päris Tootenäidised säilisid.
Kitsas vaade ning navigeerimise toimimine on kasutaja kinnitatud, mitte uus
assistendi automaatne brauseritest.

25.09 kell 10:33 lõppenud paigaldaja tegi edukalt päris kohaliku build'i ning
39 moodulikontrolli. 16 faili olid stage'itud, commit/push veel tegemata.
Lõpetaja jätab testitud rakenduskoodi ja testifaili muutmata, lisab viide
dokumenti selle kinnituse ning teeb pärast build'i ja COMMIT PUSH kinnitust
ühe piiratud commit'i. Uus commit, puhas tööpuu ja kaugseis tulevad jooksu
tegelikust raportist. Verceli juurutuse kontroll jääb eraldi.

Veebiaadressid, salvestamine, identiteedid, omaniku mustandimuutmine, pildid,
avaldamine ja Energy ei muutu. Nimemuutus ei lisa ostu-/renditehinguid ega
hobuste avalikku otsingut. Arenduse abitekstide ja näidisplokkide eemaldamine
kasutajavaatelt on enne käivitamist eraldi töö, mitte selle lõpetamise lisaparandus.


<!-- SELQIRO_PUBLIC_LISTING_SEARCH_SOURCE_CANDIDATE_20260926 -->
## 26.09.2026 — Kuulutuste serveriotsingu esimene lähtekandidaat

Parandatud koguja lõpetas puhtal `2fd7145...` seisul: 152 lähtefaili, 304 skannitud
faili, teatatud impordilünki ega puuduvaid kandidaate ei ole. ZIP-i 170 faili ja
169 manifestikirjet ning kõik eksporditud lähtefailide räsid kontrolliti üle.
Koguja ei teinud uut kaugserveri, DB ega brauseri kontrolli. 25.09 õhtune Verceli
Ready/Production ja live „Kuulutused” kontroll jääb kasutaja varasemaks tõendiks.

Leid: praegune V2 laadib ainult esimese 30 kuulutuse lehe. V1 filtritega koostatud
päringut ei käivitata, tegelikult kutsutakse filtriteta funktsiooni. Seda käitumist
ei kanta V2 otsingusse. Uus lugemisfunktsioon filtreerib enne lehekülje võtmist.

Esimene leping toetab avaliku pealkirja/kirjelduse sõnu, globaalset rubriigiteed,
seisukorda ja linna/riigi teksti. Tagastatakse tegelik vastearv, kindel uuemate-esmalt
järjestus ja piiratud leheküljed. Mustandeid, suvalisi details-välju, täpset asukohta
ning konto ID-sid ei väljastata. Vanu funktsioone, tabeliõigusi ega andmeid ei muudeta.

Auto käigukast on vanas vormis vaba tekst; „Automaat” otsing vajab ühtset väärtuste
lepingut. Tavakuulutuse andmebaasis puudub selge valuutaveerg: hinnafiltrit ega eri
valuutade hinnajärjestust ei lisata oletuse põhjal. Algne hinnatekst säilib.

See kirje lisatakse ainult pärast uue isoleeritud helperi 66 SQL-kontrolli ja
rollback'i läbimist. Fikstuuris on viis baseline tabelit ning sünteetiline auth ja
piiravad katseõigused. See pole terve Supabase'i ega productioni test. Algset
kohalikku DB-d ja productionit ei ühendata. Build'i ja stagingu tegelik seis on
jooksu raportis; commit/push ning productioni rakendamine jäävad eraldi.

Telefoni otsingu siht: kompaktne püsiv otsinguriba ja Filtrid nupp, vaikimisi suletud
paneel; valikud rakenduvad ise; rist ja Vaata tulemusi sulgevad ega tühista valikuid.
Muutmata otsinguga jääb kerimiskoht alles. Muudetud otsinguga paneeli sulgedes
liigutakse tulemuste algusse. Detailist tagasi tulles taastuvad otsing ja asukoht
nimekirjas. Suurt otsingukasti ega konkureerivat hõljuvat nuppu ei lisata.

Rubriik, kuulutuse eesmärk ja profiili oma rubriigid on erinevad. Müün / Soovin osta /
Annan rendile / Soovin rentida; kinnisvaras üürile/üürida. Kasutajale avatakse ainult
päriselt töötavad riigi/kategooria valikud. Alguses kuuluta/leia/võta ühendust/lepi
kokku, mitte Selqiro vahendatud tehingud ega keerukas broneerimine. Käsitsi rubriigi
valimiseks pole AI-d vaja. Otsing ise ei kasuta Energy't.

Järgmine on tulemuse ülevaatus ja eraldi lähtekoodi checkpoint; seejärel serveri
productioni eelkontroll/rakendamine ning alles siis päris otsingupaneeli ühendamine.
Olemasolevad hobuse muutmine, wanted-vaated, pildid ja kasutajaliides jäävad puutumata.


<!-- SELQIRO_PUBLIC_SEARCH_SOURCE_ACCEPTED_MVP_20260926 -->
## 26.09.2026 — Otsingu testitud lähtealus ja lihtsa otsingu kinnitatud suund

26. septembri 16:19 lõppenud kohalik katse läbis kõik 66 SQL-kontrolli uues
võrguta PostgreSQL 17.6 abikonteineris. Tagasipööramine taastas kontrollitud
kataloogi ja õigused; viis katsetabelit jäid tühjaks. Eemaldati ainult selle
jooksu abikonteiner. Build läbis. Algset kohalikku Selqiro baasi ja productionit
ei ühendatud. Sünteetilise autentimisega test pole kogu Supabase'i, päris
kasutajate, HTTP ega suure koormuse kontroll.

Tõend: `public-listing-search-local-20260926-161832-ol_3bwuc.zip`;
SHA-256 `2b52361f6376f45fcfa0d7563bef76cbcf426edb23daf7de078d98b25ef8cbb2`.
Jooks jättis kaheksa faili stage'ituks commit'i `2fd7145` peale. Lõpetamisskript
säilitab testitud SQL-i ja katsefiksuuri muutmata, täiendab viit dokumenti ning
teeb pärast värsket edukat build'i ja kinnitust COMMIT PUSH eraldi lähtekoodi
commit'i. Tegeliku lõpetamise, push'i ja Git-seisu tõend on uus tulemus-ZIP.
Andmebaasi ei rakendata, kasutajaliidest ei muudeta; Git hook/CI võib käivituda.

Kasutaja kinnitas lihtsa käivitamissuuna: üks märksõnakast ja mõned üldfiltrid.
Praegused kategooriate eraldi vabatekstiväljad jäävad alles. Kõigi kategooriate
valikmenüüsid ja täppisfiltreid enne käivitamist ei ehitata. Tulevikus saab
vajalikke valikuid või arvulisi välju lisada valdkonna kaupa, vana infot kaotamata.

Praegune testitud otsing otsib AINULT pealkirja ja kirjelduse sõnu. Rubriik,
seisukord ja avaliku linna/riigi tekst on eraldi filtrid. Mark, mudel ja käigukast
pole eraldi lisaväljadest veel märksõnaotsingusse ühendatud. Järgmine piiritletud
arendus peab kaasama ainult läbivaadatud avalikud ja rubriigiga seotud väärtused.
Kogu details-andmestikku, privaatset aadressi, koordinaate või sisemärkmeid ei
muudeta otsitavaks. Ka vastete arv ei tohi peidetud infot paljastada.

Juhise „Kirjuta nimetus, mark, mudel või oluline omadus” saab avaldada alles siis,
kui vastavad väljad on päriselt otsitavad. Märksõna „110 kW” ei tähenda arvulist
vahemikku ja märksõnaotsing ei luba automaatselt kirjavigade ega sünonüümide mõistmist.
Vaste puudumisel soovitame vähem märksõnu või mõne filtri eemaldamist, mitte ei
muuda kasutaja tingimusi märkamatult.

Telefonis jääb kompaktne otsingu/filtri ligipääs kerimisel kasutatavaks. Paneel
avaneb ja sulgub; valikud mõjuvad automaatselt, rist ja „Vaata tulemusi” ainult
sulgevad. Muutmata otsing säilitab kerimiskoha, muudetud otsing algab tulemustest
ning detailist tagasi tulles taastatakse otsing ja koht. „Eemalda täpsustused”
säilitab märksõna ja rubriigi. Pikka püsivat filtrivormi ei ole vaja.

Kuulutuse eesmärk jääb rubriigist eraldi: müük, ostusoov, rendile andmine või
rendisoov, kinnisvaras sobiv üürisõnastus. Kuvame ainult päriselt toetatud valikuid.
Algne portaal ühendab kuulutaja ja otsija, mitte ei vahenda tehinguid ega keerukaid
broneeringuid. See ei muuda eraldi vabatahtlike Energy võimaluste suunda.
Hobuste reeglid, kinnitused ning hinna/eelarve ja asukoha/otsingupiirkonna eristus
säilivad; olemasolev omaniku mustandi muutmine töötab edasi.

Järgmine konkreetne töö pärast lõpetamise ülevaatust: avalike lisaväljade
märksõnaotsingu piiratud täiendus koos privaatsuskatsete ning indeksi/päringukulu
plaaniga. Varasemat installerit ega 66 testi ei korrata. Productioni eelkontroll,
rakendamine ja uue otsingupaneeli ühendamine jäävad eraldi kontrollitud sammudeks.


<!-- SELQIRO_PUBLIC_DETAIL_KEYWORDS_ET_20260926 -->
## 2026-09-26 — lihtsa otsingu avalike lisaväljade kandidaat

Lähtealus `4eb7333` on commit'itud ja push'itud; 17:51 lõpetamise ZIP-i build,
puhas tööpuu, kaugseis ning 252 allikat on üle vaadatud. Productioni otsingut ega
kasutajaliidest see varasem lähteetapp ei muutnud.

Uus eraldi migratsioon `20260926180000_add_public_listing_detail_keywords.sql`
lisab pealkirja ja kirjelduse kõrvale kategooria lubatud avalike lisaväljade
märksõnad. Kategooriate väljad jäävad vabatekstiks. Näiteks mark, mudel, käigukast,
materjal ja suurus saavad otsingus osaleda siis, kui vastav väli kuulub kuulutuse
tegeliku rubriigi lubatud loendisse. Kogu details JSON-i, privaatset asukohta,
AI toorandmeid ega tundmatuid võtmeid otsingusse ei viida. VIN, seeria-/registri-
numbrid ja mõned muud piiratud väljad jäävad selle esimese täienduse ulatusest välja.
Algseid kuulutusi ega sisestatud väärtusi ümber ei kirjutata.

Üks külmutatud loend katab 163 rubriigiteed ja 312 erinevat võtmenime, mitte 312
uut kasutajale nähtavat filtrit. Otsing kasutab sõnu, mitte automaatset tõlget,
kirjaveaparandust või arvuliste vahemike mõistmist. 110 kW ei tähenda vahemikku
100–150 kW. Sõnad automaat ja automatic ei ole veel automaatselt sama.

Lisandub GIN-indeks sama piiritletud otsingusisu jaoks. Indekseerimise piirid on
pealkirjal 4096, kirjeldusel 32768 ja igal lisaväljal 1024 märki; algtekst säilib
tervikuna. Indeks ei tõenda veel suure koormuse jõudlust. Päris mahu, päringuplaani,
loendamise ja lehekülgede kulu tuleb enne käivitamisvalmiduse väidet mõõta.

Uus 261 kontrolliga SQL-test töötab ainult uues võrguta abikonteineris, sama juba
olemasoleva kontrollitud image'iga. Algset kohalikku baasi, productionit, kasutajate
andmeid ega päris võtmeid ei kasutata. Vana 66 kontrolliga testi ei korrata.
Täpne testi, rollback'i, abikonteineri eemaldamise ja build'i tulemus on uues raportis.
Edu järel jääb kaheksa faili stage'ituks, mitte commit'ituks. Avaldamine, hobused,
omaniku toimiv muutmisvorm, pildid ja Energy jäävad muutmata.

Järgmine samm: üle vaadata uue testi tulemus ning eraldi lõpetada lähtecommit.
Alles kontrollitud productioni paigalduse järel ühendame kasutajaliidese: üks
märksõnakast, rubriik ning kerimisel kättesaadav avatav/suletav filtrite paneel.
Kõiki kategooriavalikuid ega kõiki täppisfiltreid praegu ei ehita.


<!-- SELQIRO_PUBLIC_DETAIL_KEYWORDS_SOURCE_ACCEPTED_20260926 -->
## 26.09.2026 — lisaväljade märksõnaotsingu päris kohalik test on üle vaadatud

Kasutaja 18:55–18:56 jooksus läbisid kõik 261 uut SQL-kontrolli, abibaasi
skeemi/õiguste ja viie tühja tabeli tagasipööramise kontroll, ainult loodud
abikonteineri eemaldamine ning Selqiro build. Test toimus päris PostgreSQL 17.6
mootoril UUES võrguta abikonteineris sünteetiliste andmetega. Algse kohaliku
andmebaasi ega productioniga ei ühendatud ning päris kasutajate andmeid ei kopeeritud.

Tõend: `public-listing-detail-keywords-local-20260926-185525-oeibgkr3.zip`.
SHA-256: `800495c6f3843da974b5269357c60e93a61fae25691191674ecc39ee5914a7ad`.
Ülevaatus kontrollis kõiki 65 manifestiräsi, 66 arhiivifaili, täpset käivitajat,
kaheksat kandidaati, lähteräse ja SQL-partiid ning rekonstrueeris stage'itud
muudatuse ajutise Git-indexiga. See ei olnud uus SQL- ega build'i jooks.
HEAD jäi `4eb7333`; kaheksa faili olid stage'itud, kuid commit ja push tegemata.
Värsket kaugserveri päringut see kohalik test ei teinud.

Kasutaja jaoks jäävad rubriigi lisaväljad praegu vabatekstiks. Otsing suudab testitud
lepingus leida sõnu ka lubatud avalikest margi-, mudeli-, käigukasti-, materjali-,
suuruse- ja muudest kategooriapõhistest väljadest. Näiteks `Audi A4 automaat` läbis
päris SQL-testi, ilma et kõiki sõnu oleks vaja kirjeldusse kopeerida. Kinnitatud
163 kategooriateed ei tähenda 163 uut filtrikasti. Tundmatut või privaatset JSON-sisu
ning AI toorvastuseid ei kaasata. Keeletõlget, sünonüüme, kirjavigade parandust ja
arvuvahemikke see esimene otsing ei tõlgenda.

Järgmine lõpetaja lisab tulemuse viiele dokumendile, jätab kolm SQL-/JSON-faili
muutmata, nõuab värsket build'i ning küsib enne commit'i ja push'i `COMMIT PUSH`.
Täpne uus commit ja kaugserveri seis selguvad selle tulemus-ZIP-ist.
Selles lähteetapis productionit ega kasutajaliidest ei muudeta. Vana 66 kontrolliga
SQL-testi ega äsjast 261 kontrolliga testi ei korrata.

Pärast lähtecommit'i ülevaatust tuleb kahe otsingumigratsiooni eraldi productioni
ainult lugemise eelkontroll. Enne hilisemat selgesõnaliselt lubatud rakendamist tuleb
hinnata tegelikku skeemi, õigusi, tabeli mahtu, lukkusid ja indeksi loomise mõju.
Indeks otsib pealkirja esimesest 4096, kirjelduse 32768 ja iga lubatud lisavälja
1024 märgist; salvestatud tekste ei muudeta. Pikkade tekstide ühilduvus vajab
kontrolli. Läbitud testid ei tõenda veel suurt koormust ega kogu productioni tööd.

Otsingupaneel ja uus otsing pole veel kasutajaliidesega ühendatud. Kavandatud
kompaktne „Täpsusta otsingut” avamine/sulgemine jääb järgmise kliendietapi osaks.
Töötavad hobusemustandi muutmine, otsingukuulutuste Minu ala nimekiri ja detail,
pildid, Energy ning avaldamispiirid säilivad. Vanad operatsioonipäevikud jäävad alles.


<!-- SELQIRO_PUBLIC_SEARCH_ROLLOUT_LIMITS_LOCAL_20260926 -->
## 2026-09-26 — otsingu rollikontroll ja indeksi paigaldamise ajalimiidid

Kell 21:18 tehtud ainult lugemise kontroll on üle vaadatud. Git oli puhas commit'il
`f3da6fa`; productionis oli 20 migratsiooni ja kaks otsingumigratsiooni olid endiselt
ootel. Uusi funktsioone ega indeksit veel ei olnud. Rollimärge puudutas ainult
sisseehitatud `pg_write_all_data` rolli: sellel ei olnud sisselogimisvõimalust, liikmeid,
mitte-superkasutaja rollile lülitumise võimalust ega rolli omanduses funktsioone.
Portaali kasutajarollide õigusi pole selle märke tõttu põhjust laiendada. See hinnang
kehtib loetud metaandmete ajal, mitte tulevaste õigusemuudatuste kohta.

Ainult veel rakendamata indeksimigratsiooni `20260926180000` algusesse lisatakse
sama andmebaasitehingu ajalimiidid: lukuootus 2 s, SQL-lause 15 s, tegevuseta avatud
tehing 10 s ja tehing kokku 30 s. Otsingu sisu, lubatud väljad, indeks ja õigused ei
muutu. Esimene otsingumigratsioon ning kõik varem rakendatud migratsioonid säilivad.
Ajalimiidid on katkestamise künnised, mitte absoluutne katkestuse kestuse garantii.
Need ei muuda portaali tavakasutajate ega kogu andmebaasi vaikeseadeid.

Kohalik käivitaja testib uues võrguta abikonteineris varasemaid 66+261 kontrolli,
kuut sama tehingu ajalimiidikontrolli ja eraldi päris ühendustega katkestusjuhtumeid.
Alles testi ja abikonteineri eemaldamise edu järel kirjutab seitse täpset faili,
käivitab build'i ning stage'ib need. Selle dokumendi olemasolu ei ole testi edutõend;
vaata käivitaja lõpptulemust. Algset kohalikku DB-d ega productionit ei ühendata.
Commit/push, juurutus, kasutajaliides, kuulutuste andmed ja Energy jäävad muutmata.

Järgmine tegevus: saata selle käivituse uus ZIP ülevaatuseks. Pärast rohelist tulemust
lõpetada eraldi lähteetapp; seejärel kontrollitud productioni rakendamine ja alles
pärast seda otsingu kasutajaliidese ühendamine. Vanu skripte ei korrata, kuulutusi ei
kustutata, õigusi ei laiendata ning operatsioonipäevikuid ei muudeta.


<!-- SELQIRO_PUBLIC_SEARCH_ROLLOUT_LIMITS_SOURCE_ACCEPTED_20260926 -->
## 2026-09-26 — Otsingumigratsiooni ajalimiiditest on üle vaadatud

Kasutaja 22:05–22:06 jooks: `public-search-rollout-limits-local-20260926-220522-6swmvrc3.zip`.
SHA-256: `bfd050371a81f3e73fd10f7923a6d1d62c3fd7f8dcb635762b8e480fc6a5000f`.
Läbisid 333 kontrolli (66 + 261 + 6), päris serveri neli aegumiskatset,
SET LOCAL väärtuste taastumine pärast commit'i/rollback'i, abibaasi
kataloogi/õiguste ja viie tühja tabeli kontroll ning Selqiro build.
Indeksi lukuootus katkes oodatud veaga; lukuhoidjat ei lõpetatud.
Katkestatud testitehingute muudatused ja lukud ei jäänud alles.
Eemaldati ainult selle jooksu uus võrguta abikonteiner.

Kontrolliti 390 arhiivifaili / 389 manifestiräsi, 256 lähtefaili ning täpset
seitsme faili patch'i. Otsinguloogika ja õigused ei muutunud: ainult veel
rakendamata indeksimigratsiooni algusesse lisati serveri ajalimiidid ja
nende kontroll. Algset kohalikku andmebaasi ega productionit ei ühendatud.
Tegu pole täieliku Supabase'i, HTTP ega koormuskatsega.

Lõpetamise skript säilitab testitud SQL-i ja testifaili, täiendab viit
dokumenti, teeb build'i ning küsib seitsme faili jaoks COMMIT PUSH kinnituse.
Uue commit'i, puhta tööpuu ja GitHubi sünkroonsuse tõend tuleb jooksu tulemusest.
See ei rakenda productionisse ühtegi migratsiooni ega ühenda veel otsingu UI-d.
Varasem productioni eelkontroll ei kinnita muudetud faili uut räsi.
Järgmine töö pärast lähteetapi ülevaatust on uue commit'i ja ajalimiitidega
migratsiooni sihitud ainult lugemise productioni eelkontroll.
Kasutajale jääb plaan lihtsaks: märksõnad ja üldfiltrid; kategooriate lisaväljad
jäävad esialgu vabatekstiks. Telefoni filtrid tulevad avatava/suletava paneelina.
Vanu teste/käivitajaid ei korrata, kuulutusi ega kontosid ei kustutata.


<!-- SELQIRO_LISTING_ACTIVITY_RENEWAL_SOURCE_CANDIDATE_20260928 -->
## 2026-09-28 — Tavakuulutuse selgesõnalise uuendamise alus

Kasutaja võttis ea4063b productioni kontota otsingu ja filtrid vastu. Eraldi leid:
Minu ala roheline active ei arvesta möödunud tähtaega, kuigi otsing peidab aegunud
kuulutuse õigesti. V2 staatuse ja sisu muutmine active_until väärtust ei pikenda.
17:48 koguja jättis ea4063b tööpuu puhtaks; uut võrgu-, andmebaasi- ega build'i
käsku ei tehtud. ZIP-i 168 faili, 167 räsi ja 155 allika kolmikud kontrolliti.
Kaasas olev skeem pärineb 27.09 kontrollist, mitte uuest production-vaatlusest.

Uus alus on ainult ühe olemasoleva tavakuulutuse tasuta uuendamise RPC.
Server kontrollib kasutajat, aktiivset identiteeti, sama kuulutuse omanikku,
active staatust ja eelmist tähtaega ning arvutab ise uue 90-päevase tähtaja.
Sama kuulutuse ID, loomisaeg, sisu, pildid, rubriigid ja järjestus säilivad.
Peatatud/müüdud kuulutust see toiming ei avalda. Varasem null-tähtaeg säilib;
pikemat kehtivust ei lühendata. Vana tähtajaga kordustaotlus ei pikenda uuesti.
Vana tabeliõiguste ja V1 kirjutuste täielikku sulgemist selles etapis ei tehta.

Uut migratsiooni ja 74 kontrolliga testi käivitatakse ainult UUES eraldatud
võrguta abibaasis. Algset kohalikku baasi ja productionit ei ühendata. Eduka
SQL-i, tagasipööramise ja abikonteineri koristuse järel kirjutatakse kaheksa
lähte-/testi-/dokumendifaili, käivitatakse build ja tehakse staging. Tegelikud
PASS-tulemused peavad tulema tagastatud ZIP-ist. Commit/push puudub.

Seejärel tuleb allika checkpoint ja eraldi kontrollitud production-rakendamine.
Alles sellele järgneb Minu ala `Aegunud` märgis ning `Uuenda kuulutust` nupp.
Kuulutus ei muutu uueks ega esiletõstetuks ja uuendamine ei tarbi Energy't.
Juba aegunud kuulutuse sisumuutus ei avalda seda vaikimisi uuesti.
Hobuste, teenuste ja tootenäidiste lepinguid selles paranduses ei muudeta.
Käivitamise põhifookus säilib; uusi tulevikumooduleid ei ehitata.

### Testi võrdluse parandus — 28.09.2026

18:32 v1 katse peatus pärast 48 edukat kontrolli säilivusvõrdluses. Test
võrdles eri ajavööndites JSON-iks teisendatud kuupäevi; seda ei tohi lugeda
kogu testi läbimiseks. Muudatused olid ainult eraldatud abibaasi tehingus;
tagasipööramine ja abikonteineri eemaldamine läbisid. Projekt jäi puhtaks
commit'il ea4063b: build'i, lähtefailide kirjutamist ega staging'ut ei toimunud.

V2 parandab ainult testi võrdluse: mõlemad hetktõmmised moodustatakse UTC-s.
Ühtegi kuupäeva- ega sisuvälja kontrollist ei eemaldata. Viis lisakontrolli
peavad näitama vana vormistusvea põhjuse ning kinnitama, et kuupäeva või
pealkirja tegelik muutus jääb tuvastatavaks. Nõutud on kõik 74 kontrolli.
Uuendamise migratsioon ja seitsme tabeli testialus jäävad täpselt samaks.
Parandatud katse tegelik läbimine peab tulema uuest tulemuse ZIP-ist;
productionit, algset kohalikku baasi ja kasutajaliidest selles etapis ei muudeta.
Vana v1 skripti ei korrata; kasutusel on selqiro-add-listing-renewal-local-corrected.py.


<!-- SELQIRO_LISTING_RENEWAL_SOURCE_ACCEPTED_20260928 -->
## 2026-09-28 — Kuulutuse uuendamise 74 kontrolli läbisid; lähtekoodi etapi lõpetamine

28. septembri parandatud katse lõppes kell 19:16:05 +03:00. Tõend on
`listing-renewal-local-20260928-191538-045yg193.zip`, SHA-256
`bf79b02f6285553dd472e4109d7e710132f64de3be920235699291acf415a700`.
Kontrollitud on 376 arhiivifaili / 375 manifestiräsi ja CRC, kõik 295 lähtefaili
ning täpselt kaheksa stage'itud faili muudatus. Ajutises päris Git-indexis
rekonstrueeritud patch vastas kõigile 295 valitud lõppfailile.

Kõik 74 PostgreSQL 17.6 kontrolli läbisid õiges järjekorras. Sealhulgas läbis
varem peatunud kõigi muutmata väljade säilimise võrdlus. Uus test kinnitas, et
UTC-normaliseerimine eemaldab ainult ajavööndi kirjapildi erinevuse; pealkirja
või loomiskuupäeva tegelik muutus jääb tuvastatavaks. Migratsiooni ja seitsme
tabeli testialuse sisu jäi esimese katsega bait-baidilt samaks.

Abibaasi kataloog, õigused, piirangud, triggerid ja seitsme tühja tabeli hetkeseis
taastusid täpselt. Selle käigu abikonteiner eemaldati ja puudumine kontrolliti.
Seejärel lisati kaheksa kandidaatfaili, Selqiro build läbis ning failid stage'iti.
Algset kohalikku andmebaasi ega productionit ei ühendatud. Uuendamisnuppu veel ei
lisatud ja olemasolevaid kuulutusi ei uuendatud. Katse ei olnud täieliku Supabase'i,
HTTP-õiguste, paralleelsete ühenduste, brauseri ega koormuse test.

Järgnev lõpetaja säilitab testitud SQL-i, fikstuuri ja rakenduskoodi muutmata,
lisab viide dokumenti tulemuse ning käivitab uue build'i. Ainult kinnituse
COMMIT PUSH järel luuakse täpne kaheksafaililine commit
`Add explicit owner listing activity renewal contract` ja pushitakse origin/main.
Tegelik uus commit ja õnnestumine loetakse lõpetaja tulemuse ZIP-ist.
SQL-i ega teste ei korrata, productionit ei rakendata. Git hook/CI võib käivituda.
Kohaliku testikäigu ajal värsket remote'i kontrolli ei toimunud.

Kasutajale kavandatud lahendus jääb lihtsaks: aegunud kuulutus kuvatakse Aegunud
ja selle juures saab hiljem vajutada Uuenda kuulutust ning kinnitada, et pakkumine
on alles. Server seab tasuta uue 90-päevase tähtaja samale kuulutusele. Ei looda
koopiat, muudeta sisu ega tõsteta loomiskuupäeva järgi kuulutust ettepoole.
Peatatud või müüdud staatus ei muutu selle toiminguga automaatselt aktiivseks.

Pärast lähtekoodi lõpetamise tulemuse ülevaatust tuleb eraldi ainult lugemisega
productioni eelkontroll. Alles eraldi kinnitatud rakendamise ja järelkontrolli
järel ühendatakse kasutajaliides. Seni jääb Minu ala aktiivse/aegunud näitamise
puudus lahendamata; otsingu korrektset aegumisfiltrit ei eemaldata.
Ära korda läbitud installereid, SQL-teste ega varasemaid productioni skripte.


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


## 09.12.2026 — V1 sulgemine vastu võetud; piltide ja profiili töökindluse parandus

88f5518 V1 sulgemise tegelik raport ja sama commit’i Ready / Production on
vastu võetud. Kasutaja kinnitas sisselogimise, profiilipildi, taustapildi
ning sõnumifoto saatmise/vastuvõtmise. Vana uuendajat ei korrata.

Uus kandidaat lahendab kinni jäävad meediapäringud, pildi ettevalmistuse ja
vestluse konto alglaadimise. Kindla sõnumifoto keeldumise järel saab pilti
uuesti valida; ebaselge kirjutuse taastamise võti säilib. Garaaz avaliku
profiili kuulutuste päring kasutab praegust avatari ja koostab kaardid alles
pärast lehekülje valikut. Vana päring kordas mahukaid inline-avatari baite.

See on ettevalmistatud parandus, mille Maci/SQL-i rakendumine ja uus
deployment vajavad uue jooksu raportit. Pakett:
selqiro-v2-piltide-ja-profiili-tookindlus-20261209. Üks käsk on
docs/continuity/HOSTED_PORTAL.md; jooksev tõeallikas CURRENT_STATE.json.

Tutvustus, piltidega teated ja Uudised on järgmise etapi ettepanek. Olemasolevad
tootenäidised on päris kirjed, näidisteated eraldi. Uudiste suund jääb
jälgitavate profiilide serveris piiratud lehekülgedega voog.


### 09.12.2026 — V2 piltide/profiili kandidaadi kontrollid

Sihitud rakenduse kogu 161/161 PASS ja täpne enne/pärast lähtekaart sama. Eraldi DOM 33/33 PASS, SQL 21+17+10 PASS ning uuendaja 76/76 PASS. Kaks aegunud DOM-rakist korrastati kehtivale V2/schema 3 lepingule; algsed vead ja korrastatud kogu kontrolliti ka muutmata 88f5518 rakendusel. Lõpliku värske build’i ja pakendi tegelik tõend säilitatakse üleantava paketi proof/ all. Uue tootmisversiooni kinnitust veel ei ole.


## 09.12.2026 — kell 14.17 peatunud paranduse kaitstud jätk

Meedia ja profiili paranduse Maci jooksu 161 testi, handoff ja build
õnnestusid; 46 faili paigaldati. Andmebaasi eelkontroll peatas jätkamise
HTTP 400 vastusega. SQL-i rakendamisi, stage/commit/push’i ja Storage’i
toiminguid oli 0. HEAD jäi 88f5518 ja index jäi muutmata. Raporti 58
sõltumatut kontrolli on vastu võetud; uut tootmisversiooni veel ei ole.

Paketi lähtelepingus leiti aegunud meedia abifunktsiooni räsi. Hilisem
juba vastu võetud media-load parandus oli funktsiooni täiendatud
määratluse kehtestanud. Viga korrati eraldatud PostgreSQL-is; tegeliku
HTTP 400 täpset põhjust raport ei avalda. Uus jätk kontrollib päris
kataloogi uuesti ning lubab ainult täpset üle vaadatud hilisemat määratlust.

Parandatud SQL-i kohalikes katsetes läbisid päring 22/22, ümbris 19/19
koos 67 keeldumiskontrolliga ning kviitung 10/10. Uue piiratud
veaklassifikaatori 14/14 testi läbisid samuti. Need ei ole live-rakenduse
kinnitus. Uus selqiro-v2-piltide-ja-profiili-jatk-20261209 pakett säilitab
vana päeviku ja õnnestunud rakenduse/build’i tõendi, kontrollib nende
vastavust värskelt ning teeb oma kaitstud SQL-i eel-/järelkontrolli.

Üks järgmine käsk on docs/continuity/HOSTED_PORTAL.md-s. Pärast jätkamist
on vaja uut JSON-i, sama commit’i Ready / Production ning Garaaz avaliku
profiili kuulutuste katset. Praegune tõeallikas on CURRENT_STATE.json;
täpsed piirid on docs/architecture/media-profile-reliability-recovery-20261209.md.
Uusi profiiliteateid, tutvustust ega Uudiseid selles jätkus ei arendata.


### 09.12.2026 — parandatud jätku lõplik kohaliku kontrolli checkpoint

Parandatud SQL-i 22+19+10 testi ja 67 keeldumiskontrolli tõend säilib.
Lõplik veaklassifikaator läbis 16/16 testi; selle sõltumatu ülevaatus
8 kontrollrühma / 677 juhtu. Varasema 14-testilise ettevalmistuse järel
parandati esimese vearea SQLSTATE-järelliite ebaselgus ja kõrvalväljast
vale kaitsetunnuse omistamine. Lõpliku mooduli SHA-256 on
9e2521fbdd0be88f17709531b4f0935bb586567862216f046afebd329bf75505.
Algset peatunud live-raportit ei täiendatud puuduva veatekstiga.

Jätkamise raamistik läbis 43/43 testi: 35 sihitud jätkamise ja 8 säilitatud
tehingujuhtu. Sidumata jätkamis-worker'i käsu regressioon kinnitab
keeldumist enne välispäringut; üks rakendamise kavatsus ja sõltumatu
järelkontroll säilivad. Tõend on preparation/framework-tests-result.json.
Algseid 161 rakenduse testi ja build'i ei esitata uue käivitusena:
jätk nõuab nende sisendite, logide ja artefaktide uut vastavuskontrolli.

Lõplik paketi baitide pitseerimine ning kasutaja uus Maci jooks, SQL-i
rakendumine, commit/push, matching Ready / Production ja Garaaz vaate
kontroll jäävad eraldi tõendada. Uusi profiilifunktsioone ei rakendatud.
