> **Praegune seis 04.12.2026:** `d1ac589` paigaldus ja edukas mahupäring on vastu võetud.
> Aktiivne parandus on **TEENUS-MAHT-KORISTUS-20261204**.
> Praegune juhis: [TERMINAL_UPLOAD_CLEANUP_INSTALL_20261204.et.md](TERMINAL_UPLOAD_CLEANUP_INSTALL_20261204.et.md).
> Varasemad juhised ja käsud säilivad allpool ajaloona.

---

> **Praegune seis 03.12.2026:** TEENUS-TAAS-1 on commitis `6675479` vastu võetud.
> Järgmine töö on **TEENUS-OLEK-1**. Praegune juhis on
> [SERVICE_FORM_STATE_INSTALL_20261203.et.md](SERVICE_FORM_STATE_INSTALL_20261203.et.md)
> ja selle faili lõpu 03.12.2026 sissekanne. Allolevad vanad paigaldusjuhised
> säilivad ajaloona; nende paigalduskäske ei korrata.

---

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


## 01.12.2026 — praegune parandus PAKKUMISED-UX-1

ASUKOHT-2 eduka jätku raport (2 049 800 baiti, SHA256
`8f428058f606f3ef4dbb5d38a0212a9a0df9a5299ef34a8b2f4961eab069f8ba`)
kinnitab commit’i `8ff620783c73a57d48eb9631282a2d00c140b605`, ühte SQL
rakendamist koos pärast-COMMIT kinnituse ja sõltumatu järelkontrolliga ning
push-i. Sama versiooni Ready / Production on kasutaja ekraanipildil.
Rakendusteste/build’i jätk ei korranud: nende säilinud tõendid kontrolliti.

Kolme vormi kasutuskontroll on osaline. Uus parandus lisab meelde jäetava
valuuta, 30/25 kerimislaadimise kolmes avalikus otsingus, kuulutuse lisaväljade
ja asukoha muutmisosa ning selgema teenuse/töö laadimise ja taastamise.
Järgmise uue mustandi algkoht on endiselt aktiivse profiili linn/piirkond;
eelmise pakkumise eraldi asukoht profiili ei muuda.

Ettevalmistuse kontrollid läbinud uus pakett on
`selqiro-pakkumiste-parandused-20261201.zip`. Selle üks käsk on:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pakkumiste-parandused-20261201/uuenda.py" --publish
```

Seda uut parandust ei ole veel Maci ega tootmisse paigaldatud. Ettevalmistuses
läbisid 802 rakendustesti, 12 + 12 PostgreSQL-katset, 33 uuendaja kontrolli
ja värske Next.js 16.4.6 build. Uus brauseri
kasutuskontroll on keskkonna puuduva Chromiumi tõttu BLOCKED, 0 juhtu;
browser PASS-i ei väideta.

Uuendaja kontrollib uut täpset allikat, tööpuud/indexit, sõltuvusi ja
raportiahelat. Uue SQL-i ühe rakendamise järel on enne commit/push-i vajalikud
nii pärast-COMMIT kinnitus kui ka sõltumatu järelkontroll. Peatumisel saada
selle käigu real **SAADA SEE FAIL** näidatud uus JSON-raport; kui raportit
pole, saada **PEATATUD**-rida. Säilita olemasolevad failid ja päevikud.

Sama uue commit’i Ready / Production järel järgi kuut vastuvõtusammu uues
[paigaldusjuhises](OFFER_FORMS_INSTALL_20261201.et.md). Kinnitatud teenuse
salvestusele järgnev lugemisviga vajab salvestatud tulemuse kontrolli,
mitte sama teenuse uut avaldamist. ASUKOHT-3/4 ja konto kustutamine jäävad
järjekorda. Autoriteetne seis on jätkuvalt `CURRENT_STATE.json`.


## 02.12.2026 — praegune parandus TEENUS-TAAS-1

PAKKUMISED-UX-1 täpne Maci raport (1 821 426 baiti, SHA256
`eba442615488b0617aa54a9fdea5cd8de17b40812e498c75da0fe76b7dcd55fd`)
kinnitab commit'i `332becf785c27886ad3cca061a2b5eefd37a0e97`, 802 läbinud
testi, värsket build'i, üht kontrollitud SQL-i rakendamist ning commit/push-i.
Sama versiooni Ready / Production on kasutaja ekraanipildil. Mersu lisaväljad,
nende muutmine, kuulutuse valuutamälu ning tööpakkumise lisamine on kasutaja
poolt vastu võetud. Üle 30 pakkumise tootmise kerimiskatse on veel ootel.

Teenuse loomise lukustumine tuleb kinnitatud avaldamise ja sellele järgnenud
muutmisandmete lugemise sidumisest. Uues voos piisab loomise lõpetamiseks
samale käsule seotud serveri avaldamiskinnitusest. Järgneb teenuse kokkuvõte
ning „Vaata teenust”, „Muuda teenust” ja „Lisa uus teenus”. Muutmisandmed
loetakse alles muutmisvaate avamisel. Tootmise lugemisvea täpset põhjust
selle paranduse ega eraldatud katsetega ei tõendata.

Poolelioleva teenuse senised andmed kuvatakse vormis. „Jätka muutmist” ja
„Tühjenda väljad” sulgevad esmalt sama avaldamiskatse ning peavad saama
kinnituse. Kadunud vastus, teine vaheleht või vahepeal lõppenud avaldamine
ei tohi kustutada teise käsu andmeid ega tekitada sama teenuse koopiat.
Teenuste ja tööpakkumiste viimane valitud valuuta säilib sama brauseri
kasutaja, profiili ja pakkumise tüübi piires. Taastatud või salvestatud
pakkumise enda väärtused jäävad ülimuslikuks.

Uus pakett on `selqiro-teenuse-vormi-taastamine-20261202.zip`. Üks käsk:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-vormi-taastamine-20261202/uuenda.py" --publish
```

Uuendaja kontrollib täpset 332becf lähtealust, senist raportiahelat, tööpuud,
sõltuvusi ning värskeid teste ja build'i. Uut SQL-i ei käivitata. Kontosid
ja profiile ei ühendata. Arvuti võib sulgeda pärast lõplikku avaldamise
kinnitust; „Kinnitan avaldamist” või „Avaldamine on pooleli” ajal ei lubata
brauserist sõltumatut lõpetamist. Vastuseta jäänud päringu tulemus selgitatakse
sama katse järgi järgmisel avamisel.

Ettevalmistuse lõplikud kontrolliarvud ja tõendi piirid on failis
`CURRENT_STATE.json`, logid paketi `proof/` ning `evidence/runner/` all.
Töötavat Chromiumi ei olnud: Reacti brauserikatse kompileeriti, brauseris
käivitatud juhte on 0. Uut Maci käiku ega tootmise vastuvõttu ei väideta.

Saada uue käigu real **SAADA SEE FAIL:** näidatud uus JSON-raport. Sama uue
commit'i Ready / Production järel kontrolli mõlema senise profiili lukust
vabanemist, järgmist teenust, poolelioleva vormi taastamist/tühjendamist ja
teenuste/tööde valuutavalikut. Kui eraldi muutmisvaate lugemine veel ei
õnnestu, uuritakse seda järgmise konkreetse tõendi alusel. Konto kustutamise
tervik ning ASUKOHT-3/4 jäävad oma senisesse tööjärjekorda.


## 03.12.2026 — praegune parandus TEENUS-OLEK-1

TEENUS-TAAS-1 täpne Maci raport (1 440 304 baiti, SHA256
`9f6da64bc03bb962bf2ce65b3c64689dbfc8bdba5903a5a37098d40d6ab4d7d5`)
kinnitab commit'i `66754795db9bd780272c301c07c62e9a50db583b`, 319 läbinud
testi, värsket build'i ja kontrollitud push-i. SQL-i ega sõltuvuste paigaldamist
ei tehtud. Kasutaja pilt kinnitab sama Ready / Production versiooni. Mõlema
senise profiiliga õnnestus teenuse lisamine ja valuuta säilib.

Uus parandus puudutab kahte järele jäänud vormiviga. Profiili automaatne
asukohavalik loeti ekslikult kasutaja salvestamata muudatuseks, mistõttu
puhas vorm pakkus ikka ja jälle tühjendamist. Asukoha salvestuskäsk säilib,
kuid eeltäide ei tekita enam muudatuse hoiatust. Teiseks jääb edenemisteade
salvestamise ajal nähtavale ka vormilõppu, kus asus avaldamisnupp. Ebakindla
tulemuse korral on samas link olemasolevate taastamistegevusteni.

Uus pakett on `selqiro-teenuse-vormi-olek-20261203.zip`. Üks käsk:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-vormi-olek-20261203/uuenda.py" --publish
```

Uuendaja kontrollib täpset 6675479 lähtealust ja viimast lõpetatud raportit.
Uut SQL-i ei käivitata, kontosid ei ühendata. Poolelioleva avaldamise päris
andmed ning senine kontrollitud tühjendamine säilivad. Valuuta ja profiili
asukoht jäävad järgmise puhta vormi algväärtusteks.

Ettevalmistuses läbisid 166 sihitud testi, nelja muudetud lähtefaili lint ning
värske Next.js 16.4.6 build. Töötavat Chromiumi ei olnud; tegelik Reacti
brauserikatse kompileeriti, kuid seda ei käivitatud brauseris. Täpsed tõendid
ja kontrollide piirid on failis `CURRENT_STATE.json` ning paketi `proof/` ja
`evidence/runner/` all. Uut Maci käiku ega tootmise vastuvõttu ei väideta.

Saada uue käigu real **SAADA SEE FAIL:** näidatud JSON-raport. Sama uue
commit'i Ready / Production järel järgi uut paigaldusjuhist: mõlema profiili
puhas vorm, üks tühjendamine pärast päris muudatust, nähtav edenemine ja
„Lisa uus teenus”. Enne lõplikku serveri kinnitust hoia leht avatuna.


## 04.12.2026 — praegune parandus TEENUS-FOTO-1

TEENUS-OLEK-1 on vastu võetud commitis
`db0871d8bbaf937296378a2d83f55722e3e5b0b1`. Täpne uus Maci raport kinnitab
166/166 testi, värsket build'i ja kontrollitud push-i; kasutaja pilt sama
Ready / Production versiooni. Vana ettevalmistuse NEXT-käsk on nüüd ajalugu.

Kasutaja uus kümne fotoga teenuse tõrge eristatakse kolmest probleemist:
puuduvate brauserifailide taastamine, väiksema fotovaliku kinnitamine ning
serveri mahupiir. TEENUS-FOTO-1 lisab piiratud IndexedDB fototalletuse, täpselt
sama päringu hash-kontrolliga taastamise ja avaldamisnupu juures nähtava
fotode arvu. Kadunud algfaile tagasi ei lubata; kohaliku talletuse tõrge
on nähtav. Täpne serverikinnitus jääb avaldamise edukuse piiriks.

Avalikus teenusevaates kordusid anonüümses brauseris uuemate piltide tõrked.
Uus kood vähendab korduva pildilugemise ja samaaegse lepingu kontrolli tööd,
laeb kaardipildid vaatevälja lähedal ning pakub pildiveal uuesti laadimist.
Värsked nähtavuse kontrollid säilivad. Esimese külma pildipäringu tõrke
põhjus ja tootmise kiirendus pole veel tõendatud; uus piiratud diagnostika
eristab päringu etappe.

Praegune pakett on `selqiro-teenuse-fotod-ja-laadimine-20261204.zip`.
Üks uus käsk ja kontroll on failis
`SERVICE_PHOTOS_LOADING_INSTALL_20261204.et.md`. Uuendaja võib sama raporti
jaoks teha ühe fikseeritud ainult lugemise koondpäringu. SQL-i paigaldamist,
andmete muutmist ega Storage koristust selles paketis ei ole.
Terminalsete üleslaadimiste mahureserveeringu vabastamine vajab tegelikku
tulemust ja eraldi ohutut provider-finality lahendust.

Ettevalmistuse täpsed testid, build ja räsid on paketi `proof/` all. Kohaliku
Chromiumi wrapper'i tegelik binaar puudub; natiivset IndexedDB brauserikatset
ei ole läbinuna märgitud. Uut Maci paigaldust ega tootmise vastuvõttu ei
väideta enne kasutaja uut raportit ja sama commit'i Ready / Production kontrolli.


## 04.12.2026 — lõpetatud üleslaadimiste mahu taastamine

TEENUS-FOTO-1 paigaldus `d1ac589` on täpse jätkuraporti ja sama versiooni
Ready / Production pildi alusel vastu võetud. Uus mahupäring lõppes 16.57.12
Tallinna aja järgi HTTP 201 täieliku vastusega. Päring ei muutnud andmeid.

Kontol 1 on diagnoositud 150 MiB avaldatud SOURCE-reserveeringuid ja 116 MiB
kustutatud tavakuulutuste lõpetatud SOURCE/WEB üleslaadimisi. Ainult esimese
rühma koristamisest ei piisa kümne foto 290 MiB reserveeringu jaoks 300 MiB
piiri korral. Uus kitsas leping lisab teise rühma automaatsesse taastamisteesse.

Paigaldaja kontrollib täpset allikat ja läbib uued kontrollid, paigaldab ühe
eelseisu/järelseisu kontrolliga SQL-tehingu ning avaldab kontrollitud koodi.
Paigaldus ei kustuta Storage faile. Järgnev rakenduse töö peab iga objekti
kustutamise ja värske puudumise kinnitama enne mahuarvestuse vabastamist.

107 rakendustesti, 24 käivitaja katset ja värske Next.js build läbisid.
Sünteetilised PostgreSQL rolli-/tehingukatsed on paketi proof/sql tõendites.
Uus Maci raport, Ready / Production ja päris kümne foto kasutuskatse on ootel.
Avaliku pildi esialgse veavastuse põhjust see mahukoristus veel ei tõenda.


## 04.12.2026 — taastamisteate ja failihoidla vastuse parandus

88ad336 paigaldus on täpse 17.47.39 Maci raporti ja Ready / Production pildi
alusel kinnitatud. Kasutaja järgnev kümne foto katse jäi siiski serveri
ajutise fotomahu piirangu taha. Paigaldus ja kasutuse õnnestumine on eraldi.

Tühjendamise järel alles jääva taastamisteate põhjus on korratud: algolekust
puudus recoveryDraft:false. Teine kitsas parandus lisab listing-piltide
lugejale sama täpse kolme väljaga puudumisvastuse toe, mis profile-media
koristuses juba olemas oli. Nelja väljaga NoSuchKey vastus ja kõik senised
piirid säilivad. HTTP puudumisvastus ei vabasta mahtu ilma SQL-kviitungita.
Tootmise tegelikku vastusekuju ei ole täheldatud.

49 sihitud rakendustesti ning üks ühine värske build läbisid. Täpne kogu
praegune mahuarvestus vajab uut ühekordset lugemist. Uus lugemispakett on
selqiro-teenuse-mahu-seis-20261204; see ei kirjuta andmeid. Rakenduse eraldi
paranduspakett ja käsud on SERVICE_RETRY_INSTALL_20261204.et.md failis.

Uut Maci paigaldust, kümne foto edu ega avaliku meedia kiiruse lahendatust
ei väideta. Vanad kontrolli- ja paigalduskäsud on ajalugu, mitte uus samm.


## 04.12.2026 — konto fotopuhastuse käivituse piirid

7d9d97a on vastu võetud. Kasutaja kinnitas, et ebaõnnestunud kümne fotoga
teenus loodi Milline Vedu alt. Uus 20.27 lugemine kinnitas kahe valitud
tavakuulutuse SOURCE-faili sobivust ja vajalikku kataloogiõigust. See ei
käivitanud koristust ega seo anonüümseid kontonumbreid profiilinimedega.

Kohalik kood lükkas konto koristuse claim-vastuse tagasi, kui 60 sekundi
lease-ajast oli alles kuni 55 sekundit. Parandus lisab selle konto tee jaoks
sobivad piiratud tööajad ja üle 30 sekundi jäägi nõude, säilitades üldise
puhastuse 55 sekundi nõude ning täpse kustutuse/puudumise/kviitungi kontrollid.
Teenuse salvestustõrke sama päringu raport on edaspidi vormist allalaaditav.

Uus rakenduse pakett on ette valmistatud ja selle uued sihitud kontrollid
läbitud. Esimene kohalik build peatus puuduva sünteetilise avaliku Supabase’i
seadistuse tõttu leheandmete kogumisel. Sama rakenduse lähtekoodi järgmine
build koos vajaliku sünteetilise seadistusega läbis lõpuni; mõlema katse
tõendid säilivad. Maci paigalduse, tootmises tegeliku koristuse ning kümne foto
avaldamise edu vajavad veel kinnitamist. Järgmised käsud ja vastuvõtt on
SERVICE_CLEANUP_RUNTIME_INSTALL_20261204.et.md failis. Varasemaid
diagnostikapäringuid ega vanu paigalduskäske ei korrata.
