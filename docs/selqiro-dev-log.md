## 31.12.2026 — Ehitaja eelkontroll turvalüüsi mõõtmisharus

[Mõõtmisharu c2822e0](https://github.com/Taivo17/selqiro/commit/c2822e017f25d953fe416583cb6c3b2fdc19a1fa)
läbis [tööloata koondkontrolli](https://github.com/Taivo17/selqiro/actions/runs/53002895264/job/164114481511).
Tõend on failis `docs/continuity/proofs/gateway-measure-builder-20261231.json`.

GitHubi töövoog ja käivitusskript muutusid koos. Ainult `--layers-only`
on lubatud. Puuduv või vale argument ja päritud tööloatõend peatavad
skripti enne Dockeri kasutamist. Senised eraldiseisvad kontrollid säilisid.
Läbisid 191 Pythoni testi ja kolm Node’i kontrolli. Koondkontrolli katsetati
kohalikult eraldi 20 sisendiga.

Neljast masinast sobis 3. [Sobimatu masin](https://github.com/Taivo17/selqiro/actions/runs/53002895264/job/164113272141)
andis sama täieliku prooviräsi nagu varasemas 26 lisakirjega keskkonnas.
Native Overlay Diff oli sisse lülitatud. Proov valmis ilma välisvõrguta.
Sellel masinal Selqiro tõmmist ei ehitatud ja tulemust eduka ehitusena
ei arvestatud.

Igal sobival masinal tehti kaks vahemäluta ehitust. Kõigi 6 tõmmise
20 kihti ja 39 086 kirjet vastasid kinnitatud loendile. Tõmmiste
tunnused erinesid. Eraldi tagasilugemisel toimisid kõik 30 keelukontrolli.
Ühegi ehituse tulemus ei andnud tööluba. Puuduv, korduv või teise
tõmmisega seotud tõend peatab kontrolli. Kõigi nelja masina ajutine
ehituskaust eemaldati.

Kinnitatud loend, lüüsi ehitusretsept ja A2 tööloa kontroll jäid muutmata.
Lüüsi ega 44 põhikatset ei käivitatud. Neid saab uuesti katsetada pärast
kontrollitud tõmmise sidumist käivitusega. Production jäi versioonile
13b9032. Pilvekatset ei alustatud.

## 31.12.2026 — Dockeri salvestusviis ja tööloata kordusehitused

[Katseharu 7247f7c](https://github.com/Taivo17/selqiro/commit/7247f7ca86f9476ec991e0d38b7c7449f2fc875c)
läbis [koondkontrolli](https://github.com/Taivo17/selqiro/actions/runs/53001211667/job/164108788574).
Tõendid on failis `docs/continuity/proofs/gateway-builder-20261231.json`.

[Esimeses võrdluses](https://github.com/Taivo17/selqiro/actions/runs/52999983386) olid kõigil neljal masinal
sama lähtekood, alus, Docker 28.0.4, BuildKit v0.20.2 ja overlay2.
Kolmel masinal oli Native Overlay Diff välja lülitatud ja kõik 39 086
kirjet vastasid kinnitatud loendile. [Neljandal masinal](https://github.com/Taivo17/selqiro/actions/runs/52999983386/job/164103472645)
oli see sisse lülitatud. 39 112 kirje koondräsi kattus eelmise
katse omaga ja kontroll peatus taas 12. kihil. Kuues kihis lisandusid 6 faili ja 8 kataloogi kordust
ning 12 kataloogide peitmismärki. Nähtav sisu kattus.

Võrguta proovis kirjutasime kahte faili sama sisu samade õiguste ja
muutmisajaga. Kui Docker salvestas ülemise kihi otse, jõudsid mõlemad koopiad
arhiivi. Kataloogipuude võrdlemisel jäid need välja. Päriselt muudetud
fail ja kustutamised olid mõlemas arhiivis. Otsene Docker-arhiivi
eksport ei olnud selle ehitajaga toetatud. Ehitajat ei vahetatud.

[Vahekatse](https://github.com/Taivo17/selqiro/actions/runs/53000767147) peatus ühel masinal juba proovi
algkihi kontrollis. Täiendatud proov kontrollib eraldi kataloogi /etc
kirje räsi kõigis neljas kihis. Kordus on lubatud ainult keelu tõendina.
Kahe tühja kataloogi uuesti loomisel on erinevus näha ka peitmismärkides.
Parameeter redirect_dir oli peatatud masinal N ja sobivatel Y. Kerneli versioon ja
salvestusrežiim muutusid koos. Masinate seadeid ei muudetud.

[Lõppkatses](https://github.com/Taivo17/selqiro/actions/runs/53001211667) eristasime ehitusmasinad enne Selqiro
ehitamist. Sobivaid oli 3, peatatud masinaid 1. Igal sobival masinal
tehti kaks eraldi vahemäluta ehitust. Kõik 6 vastasid senise loendi
20 kihile. Iga tõmmise eraldi tagasilugemisel toimisid kõik viis keelukontrolli.
Kokku kontrolliti 30 keeldu. Koond nõuab nelja vastust ja vähemalt
kaht sobivat masinat. Kohalikult õnnestusid 45 testi ja 20 koondkontrolli juhtu.

Kõigi kuue ehituse kontrollitud kirjed kattusid. Arhiivide ajatemplid
võivad erineda ja tõmmiste tunnused olid erinevad. Kinnitatud kataloog, lüüsi ehitusretsept ning tööloa
kontroll jäid samaks. Lüüsi ei käivitatud. Mõõtmisharu jäi versioonile
de3c489 ja Production versioonile 13b9032.

## 31.12.2026 — Tööloata ehitus ja 26 lisakirje päritolu

[Võrdlusharu f518f98](https://github.com/Taivo17/selqiro/commit/f518f9861969899a18c8b5bec73a3a59404c62aa)
läbis [kolm ehitust](https://github.com/Taivo17/selqiro/actions/runs/52998536015).
[Erinev tõmmis](https://github.com/Taivo17/selqiro/actions/runs/52998536015/job/164098612623) jäi käivituskeelu alla.
Koond on failis `docs/continuity/proofs/gateway-layer-origin-20261231.json`.

Algse peatunud katse tõmmist ei olnud alles. Kordusehituses kattusid
kuue kihi kirje- ja kataloogiloendurid ning kõik 46 varasemast logist
võrreldavat lühendatud räsipaari. Allolev jaotus põhineb kordusehitusel.

| Kiht | Failikordusi | Kataloogikordusi | Uusi kustutusmärke |
| --- | ---: | ---: | ---: |
| 12 | 1 | 0 | 0 |
| 14 | 0 | 1 | 0 |
| 15 | 1 | 0 | 0 |
| 16 | 3 | 5 | 12 |
| 17 | 0 | 1 | 0 |
| 20 | 1 | 1 | 0 |
| Kokku | 6 | 8 | 12 |

Iga kordus vastas sama tee alumisele kirjele. Uute kataloogide 12 märki
ei varjanud ühtki varasemat kirjet. Lisaks erines 12 ühise kustutusmärgi
päis. Nende sihid kattusid. Kuue kihi 557 muud ühist kirjet olid samad.
Kustutamise mõju võrreldi mälus. Lüüsi käivitusi ja töölube oli null.

Esimeses kontrollis peatus lugeja arhiivi juurkataloogi juures.
Edasine võrdlus tuvastas kustutusmärkide päiseerinevused.
Kogusime kirjete räsid ja võrdlesime neid ka eraldi kinnitatud ehitustega.
Lõppkontrollis läbis iga ehitus 34 testi. Kaks tõmmist vastasid 39 086
kirjega loendile. 39 112 kirjega tõmmis sai enne ja pärast analüüsi
keelu 12. kihi juures. Kinnitatud loend ja tööloa kontroll säilisid.

Ehitaja või salvestusviisi täpne mõju on veel lahtine. Mõõtmisharu
jäi versioonile de3c489 ja Production versioonile 13b9032.

## 31.12.2026 — Pärandatud õiguste kontroll enne tööluba

[Katseversioon de3c489](https://github.com/Taivo17/selqiro/commit/de3c48995361762a6ad56132797ac4ba1824c8a5)
läbis [GitHubi konteinerikatse](https://github.com/Taivo17/selqiro/actions/runs/52994493184/job/164085085856).
Tõend on failis `docs/continuity/proofs/gateway-inheritance-20261231.json`.

Esimesel tööloata ehitusel peatas A2 võrdluse 12. kihi erinevuse tõttu.
Järgmise diagnostikaga ehituse 20 kihti vastasid varasemale loendile.
Uues pildis muutus 17. ja 20. kihis ainult vaatleja programm.
Kaks järgmist ehitust peatati. Ühel erines kuus kihti kokku 26 kirje võrra.
12. ja 15. kihis oli lisaks tühi lukufail. Teiste lisakirjete põhjust ei
õnnestunud tagantjärele kinnitada. Ühegi kihi nõuet ei leevendatud.
Eraldi võrdlusega lõppkatses ei olnud lisakirjeid ja kõik 20 kihti
vastasid kinnitatud loendile enne esimese katsekonteineri käivitamist.

Vaatleja kontrollis enne rolli loomist enda avatud faile ning enne iga
rolli ja selle alamprotsessi esimest jätkamist nende failitabeleid.
Võtme ja baasi failide avamine oli keelatud. Põhiprotsess proovis ühendust
kohaliku andmebaasiga ja alamprotsess kontrollis sokli kirjutusõigust.
Iga rolli kasutajaõigustes tuvastati ka võrdluseks päritud lisafail ja sokkel.

Kahes eraldi nelja rolliga katses eemaldati vahetult enne tööloa andmist
värske jälje koopiast üks alamprotsessi tõend või muudeti põhiprotsessi
tulemust. Mõlemad vead peatasid töö enne kinnitust. Lube, tööpakette,
ühendusi ja veebipäringuid oli null. Mõõtja eel- ja järelkontroll, logide
kontroll ning koristus õnnestusid. Üksustestides katsid 32 veajuhtu mõlemat loateed.

Õnnestusid 147 Pythoni testi ja 44 põhikatset. Vercel jättis katseharu
eelvaate ehitamata. Production jäi versioonile 13b9032. Pilvekatset ei alustatud.

## 31.12.2026 — IPv4 ja IPv6 võrgukontroll enne tööluba (A3)

[Katseversioon 7db4a67](https://github.com/Taivo17/selqiro/commit/7db4a67938228371b216be567326f7a63844616a)
läbis [GitHubi konteinerikatse](https://github.com/Taivo17/selqiro/actions/runs/52990256546/job/164070756834).
Tõend on failis `docs/continuity/proofs/gateway-a3-20261231.json`.

Esimese inventuuri lõpetamiskood oli edukas, kuid kontrollirida puudus.
Seda jooksu ei arvestatud. Kestaskript nõuab nüüd kõiki koondridu.
A2 avastas kompileerimisel 17. kihis ajutise kataloogi kirje. Kompilaatori
ajutised failid viidi mälukettale. Kõik 20 kihti jäid kinnitatud koosseisu.
Esimene täiskatse peatus mõõtja loomisel, sest käivitusvalikute muutuja
puudus. Taastasime ühise käivituse ja lisasime kõigi kolme konteineri
käivituspiirangute testi.

Tööloata inventuuris oli ainult kohalik liides. IPv4 edastus oli lubatud.
Lülitasime edastuse välja ja lisasime rollidele IPv6 keelureegli. Ajutine
seadistaja kontrollis filtritabeleid. Pärast tema eemaldamist ja uuesti enne
loa andmist luges eriõigusteta kontrollija aadresse, edastust, kõiki marsruute
ja reegleid. IPv4 puhul oli neli marsruuti ja seitse reeglit, IPv6 puhul
üks marsruut ja neli reeglit.

Igas veaproovis töötas neli rolli. Muutsime vahetult enne loa andmist
üht osa kontrollandmete koopiast.
Mõlema IP-versiooni välistee, lubamatu reegel ja puuduv reeglite lugem
peatasid töö enne luba. Tööpakette, ühendusi ja päringuid oli null.
Mõõtja alg- ja lõppkontroll, logide kontroll ning koristus õnnestusid.

Õnnestusid 141 Pythoni testi ja 44 põhikatset. Vercel jättis katseharu
eelvaate ehitamata. Production jäi versioonile 13b9032. Pilvemasina
õigusi ega teenusepakkuja võrgureegleid ei katsetatud.

## 31.12.2026 — katsetõmmise tarkvara, kihid ja õigused (A2)

[Katseversioon 27b1115](https://github.com/Taivo17/selqiro/commit/27b1115f9be2d0fd534077126ff4115c84419c5c)
läbis [GitHubi konteinerikatse](https://github.com/Taivo17/selqiro/actions/runs/52985633762/job/164055327763).
Tõend on failis `docs/continuity/proofs/gateway-a2-20261231.json`.

Kolm tööloata inventuuri peatusid läbivaatust vajavate vastete tõttu.
Kahes täielikus inventuuris kattusid kõik 20 kihi sisuräsid. Kinnitati
kahe alustõmmise GnuTLS-i teegifaili ja tühja npm-i seadistusfaili
täpne asukoht ja räsi.

Esimesed kaks täiskatset peatusid enne tööloa andmist. Täpsem kontroll
tuvastas 16. kihis kõigile kirjutatava /tmp kataloogi kirje. Paketipaigaldus
kasutab nüüd eraldi ajutist mäluketast. Tööloata kordusinventuur kinnitas
samu kihiräsisid. Uue ehituse 39 086 kihikirjet, 466 Debiani
paketti ja 15 testirakenduse npm-paketti vastasid kinnitatud loendile.

Puuduv, muudetud ja ootamatu fail, lubamatud õigused ning hilisema
kihiga kaetud erinevus peatasid kõik viis katset enne käivitamist.
Neis proovides muudeti kihikirjete koopiaid. Eraldi katses kontrolliti
nelja töötava põhiprotsessi õigusi ja eemaldati tõmmise kontrolltõend.
Lüüs ei saanud tööluba. Töö ajal oli null paketti, ühendust ja päringut.
Mõõtja alg- ja lõppkontroll ning koristus õnnestusid.

Läbisid 131 Pythoni testi ja 44 põhikatset. Vercel jättis katseharu
eelvaate ehitamata. Production jäi versioonile 13b9032. Tõmmise ehitus
vajas võrku. Pilvemasina tarkvara, õigusi ja võrgureegleid ei katsetatud.

## 31.12.2026 — haldusliikluse eristamine lüüsi liiklusest

[Katseversioon 2c19b4a](https://github.com/Taivo17/selqiro/commit/2c19b4ac1addb3b713b651ddf02b5838f4d00acb)
läbis [GitHubi konteinerikatse](https://github.com/Taivo17/selqiro/actions/runs/52980676048/job/164038791732).
Tõend on failis `docs/continuity/proofs/gateway-management-20261231.json`.

Veatus katses luges mõõtja samal kohalikul liidesel 20 lüüsipaketti ja
6 haldusühenduse paketti. Kokku oli 26 paketti. Tuuma ja liidese loendurid
kinnitasid sama koguarvu. Lüüs tegi ühe HTTPS-päringu. Eraldi juhtgrupis
töötanud haldusprotsess ei saatnud veebipäringut. Mõlemad ühendused olid
avatud, kui lüüs sai vastuse esimese osa. B6 katses andsid kuus seletamatut lisapaketti sama
koguarvu. Seal peatas mõõtja töö.

Kolmes katses muudeti privaatset lugemiskoopiat. Pakettide koguarv klappis
ka siis, kui üks pesakirje puudus või haldusprotsess oli ekslikult seotud
lüüsi juhtgrupiga. Mõlemal korral sai analüsaator null baiti. Kolmandas
katses vahetati kahe pesa tunnused pärast nelja rolli edukat väljumist.
Ka siis jäi tulemus kasutamata. Korduspäringuid ei tehtud.

Õnnestusid 110 Pythoni testi, 44 põhikatset ning neli lisakatset iga teema
kohta (B1, B2 ja haldusliiklus). Logi- ja koristuskontrollid õnnestusid.
Vercel jättis katseharu eelvaate ehitamata. Production jäi versioonile
13b9032. Päris pilvemasina haldusliiklust ei katsetatud.

## 31.12.2026 — kõigi võrguliideste arvestus B2

[Katseversioon 64d86c6](https://github.com/Taivo17/selqiro/commit/64d86c697272cc3d4bd67af961861441f1e96335)
läbis [GitHubi konteinerikatse](https://github.com/Taivo17/selqiro/actions/runs/52975220076/job/164020680705).
Tõend on failis `docs/continuity/proofs/gateway-b2-20261231.json`.

Veatu kontroll läbis kaheksa mõõtmist kummaski võrguruumis. Nelja rolli
konteineris jäi ainsaks liideseks lo. Teises konteineris mõõtis katsejuht
lisaks kaht aadressita ja väljalülitatud virtuaalliidest. Ta võrdles iga
liidese näite eraldi, et ühe liidese muutus ei varjaks teise oma.

Kolm viga tekitati pärast nelja rolli edukat väljumist. Eemaldati päris
liidesepaar, nulliti ühe liidese näitude koopia või lisati omaette katses
kohalik TCP-ühendus. Iga kord jäi sisemine tulemus kasutamata. Järelproov
peatamist ei tühistanud. Uut luba ega korduspäringut ei olnud. Tuuma näite
ei muudetud. Lugemiste vahel toimunud ajutine muutus võib jääda märkamata.

Õnnestusid 100 Pythoni testi, 44 põhikatset koos logi- ja koristuskontrolliga,
neli B1 ja neli B2 lisakatset. Katseharu töövoog laadib alusversiooni
kontrolliks senise 32 asemel 64 versiooni. Vercel jättis eelvaate ehitamata.
Production jäi versioonile 13b9032. Pilvekatse on ootel.

## 31.12.2026 — protsesside algusajad ja juhtgrupp B1

[Versioon 3eac28e](https://github.com/Taivo17/selqiro/commit/3eac28e6b3d0bbf64437ea6cd26ae013b86b768d)
läbis [GitHubi konteinerikatse](https://github.com/Taivo17/selqiro/actions/runs/52952223234/job/163944454739).
Tõend on failis `docs/continuity/proofs/gateway-b1-20261231.json`.

Tavakatses kontrolliti nelja põhiprotsessi, nelja alamprotsessi ja
23 lõime. Kõik 143 võrgu- ja pesasündmust olid seotud jälgitava protsessi
või lõime algusaja ja konteineri juhtgrupiga. Enne loa andmist luges
eraldi protsess üle nelja põhiprotsessi algusajad ja juhtgrupi liikmesuse.
Kõik rollid jagasid ühte privaatset juhtgruppi. Pakette mõõdeti eraldi.

Neljas lisakatses muudeti iga kord ühe sündmuse privaatset lugemiskoopiat.
Puuduv algusaeg või juhtgrupp peatas töö enne ühendusluba. Vastuoluline
algusaeg või juhtgrupp peatas töö pärast üht kohalikku päringut. Analüsaator
sai null baiti ja korduspäringuid ei tehtud. Katse ei muutnud tuuma andmeid.
Kõigi veakatsete ajutised konteinerid ja jäljed eemaldati.

Õnnestusid 90 Pythoni testi, 44 põhikatset koos logi- ja koristuskontrolliga,
järelkontrolli privaatsuskatse ja sundpeatuse kontroll. GitHubi töövoog
jäi muutmata. Vercel jättis katseharu eelvaate ehitamata. Production jäi
versioonile 13b9032. Pilvekatse on ootel.

## 31.12.2026 — järelkontrolli tõrke tuvastamine

[Katseversioon 823f97e](https://github.com/Taivo17/selqiro/commit/823f97e2904725c71528c77a50621abf82d78255)
läbis [GitHubi konteinerikatse](https://github.com/Taivo17/selqiro/actions/runs/52950109447/job/163937391933).
Tõend on failis `docs/continuity/proofs/gateway-review-diagnostics-20261231.json`.

Katsejuht eristab nüüd nelja järelkontrolli juhtumit ja 26
kontrollikoodi. Veateade koostatakse etteantud väärtustest. Varasema
kinnituse kontroll ja andmebaasi taastamine on eraldi. Varasema töö
163925057207 vea täpset põhjust ei saa tagantjärele tuvastada.

Eraldi välisvõrguta veakatses lisati pärast andmebaasi taaskäivitamist
õigele vastusele viis sünteetilist väärtust. Katse peatus enne kinnitamist.
Avalik väljund vastas baidi täpsusega reale
`LOG_STOP case=review_abort check=early report_withheld=1`.
Veaväljund oli tühi. GitHubi töölogi 1551 real ei leidunud otsitud näidisandmeid.
Koondis tähistab selle veakatse õnnestumist `REVIEW_PRIVACY_PASS`.

Õnnestusid 84 Pythoni testi, 44 põhikatset koos logi- ja koristuskontrolliga
ning eraldi sundpeatuse kontroll. GitHubi töövoog ja portaal jäid muutmata.
Vercel jättis katseharu eelvaate ehitamata. Production jäi versioonile
13b9032. Pilvekatse on ootel.

## 31.12.2026 — turvalüüsi automaatsed eelvaated

Selqiro Verceli projektis muutus ainult seade `Ignored Build Step`.
Projektisündmuse järgi oli varasem käsk määramata. Salvestatud käsk ja
harude loend on failis `docs/continuity/proofs/gateway-previews-20261231.json`.
Seade asub Vercelis ja koodi tagasipööramine seda ei muuda. Varasema
käitumise taastamiseks tuleb see käsk eemaldada, kui see vastab veel
tõendis olevale käsule.

Kontrollisin reeglit kohalikult kõigi 105 olemasoleva haruga. Reegel jättis
vahele 20 turvalüüsi katse- ja tõendiharu eelvaated ning lubas ülejäänud
85 eelvaadet. Kõigi 105 haru puhul jäi Productioni ehitus lubatuks. Lisaks läbis reegel 17
kontrolli, mis hõlmasid ka uusi harunimesid ja puuduvaid keskkonnamuutujaid.

[Katseharu versioon 5c1e083](https://github.com/Taivo17/selqiro/commit/5c1e083096c787f072a235cabfc3505507f3b7b2)
täpsustas ainult katsejuhendit. Vercel tühistas eelvaate reegli alusel
enne portaali ehitamist. Töövoog ja katse lubatud failide piirid säilisid.

[Esimene GitHubi töö](https://github.com/Taivo17/selqiro/actions/runs/52946433828/job/163925057207)
peatus failis `review_trial.py` real 99, kus kontrollitakse ühe järelkontrolli
alamprotsessi lõpptulemust. Koond jäi avaldamata. Logist ei selgu konkreetne
katse ega põhjus. Katsejuhend ei kuulu konteineri ehitussisendite hulka.

[Sama versiooni teine käivitus](https://github.com/Taivo17/selqiro/actions/runs/52946433828/job/163927657535)
õnnestus. Kõik 44 katset läbisid logi- ja koristuskontrolli ning eraldi
sundpeatuse kontroll õnnestus. Esimese tõrke põhjus vajab endiselt uurimist.
Järgmisena tuleb eristada tõrkeid etteantud koodidega, hoides alamprotsessi
väljundi privaatsena. Protsesside algusaja ja juhtgrupi kontroll on veel ees.

Main ja Production jäid versioonile 13b9032. Varasem portaali eelvaade oli
endiselt Ready. Uut portaali ehitust ei käivitatud. Vercel arvestab
tühistatud käivitusi kvoodis. Varasemad paigaldused jäid alles. Salvestusmahu
muutust ei mõõdetud. Pilvekatse on endiselt ootel.

## 31.12.2026 — reklaami kinnitamise õigused ja vastuse kadumine C5

[Versioon 6132163](https://github.com/Taivo17/selqiro/commit/6132163cc5ed7d2b7da9b2115cf0392bb29ec02f)
läbis [44 välisvõrguta lüüsikatset ja eraldi sundpeatuse katse](https://github.com/Taivo17/selqiro/actions/runs/52942497941/job/163911914743).
Tõend on failis `docs/continuity/proofs/gateway-c5-20261231.json`.

Kaks aktiivset halduriõiguseta kasutajat ei pääsenud ligi halduri järjekorrale,
reklaami täisvaatele, fotoviitele, AI ega lingikontrolli andmetele. Kummagi
kinnitamiskatse lõppes õiguste puudumise tõttu. Omanik nägi oma reklaami olekut.
Halduri positiivne kontroll õnnestus. Blokeeritud sihi kahes taastamiskatses
kontrolliti samuti juhtumi täisvaate õigusi.

Kummaski uues katses saadeti üks volitatud halduri otsus. Katkestus pärast
tehingu salvestust jättis alles ühe sama tunnusega otsuse. Enne salvestust
katkestatud tehing jättis reklaami ootele. Halduri detaililugemine võtab
realukud. Selle eel ja järel ning teise uue ühenduse kaudu kontrolliti seisu
kirjutuskaitstud tehingus. Kinnitust ei korratud. Mõõtja ning server kinnitasid,
et töö ajal ei tekkinud ühendusi ega veebipäringuid.

Kõik 42 varasemat lõpptulemust kattusid. Eemaldati 169 ajutist jäljefaili ja
133 konteinerit. Välisvõrku vajati tõmmise ehituseks. Main, Production ja Selqiro
andmebaas jäid muutmata. Pilvekatse eel tuleb veel kontrollida protsesside
algusaegu ja rühmi, liideste arvestust, õigusi ning võrgu piiranguid.

Verceli teade näitas tiimi Function Storage'i 10 GB mahust 75% kasutust.
28.–30. detsembril oli Selqiro turvalüüsi harudel 42 valmis eelvaadet.
Nende täpset osakaalu ei mõõdetud. Seadeid ja paketti ei muudetud.
Järgmisena tasub piirata üksnes katse- ja tõendiharude eelvaateid.

## 30.12.2026 — lõpplehe loendur ja teise reklaami kinnitus C4

[Versioon ad14adb](https://github.com/Taivo17/selqiro/commit/ad14adbc567f67b2464c5ee95fe3b220ca55a891)
läbis [42 välisvõrguta lüüsikatset ja eraldi sundpeatuse katse](https://github.com/Taivo17/selqiro/actions/runs/52712918990/job/163139334755).
Tõend on failis `docs/continuity/proofs/gateway-c4-20261230.json`.

Kummaski katses kontrollis eraldi klient enne lüüsi käivitamist lõpplehte.
Sama server jäi tööle kõigi nelja rolli ja nende järglaste lõpetamiseni.
Lõpplehe loendur muutus lubatud otsepäringuga ühelt kahele. Alglehe 301
vastuse korral jäi see ühele. Töölõigus jõudis lõpplehele vastavalt üks
ja null päringut. Mõõtja kinnitas kumbagi töölõiku eraldi. Suunamise järel
teist ühendust ei avatud ning analüsaator ei saanud lehe sisu.

Teise omaniku reklaam kasutas sama domeeni teist teed. Selle algne kinnitus,
mustand ja lingikontroll säilisid. Kontrollid hõlmasid seisu enne katset,
ajutist tõket ning lõplikku keeldu koos värske andmebaasiühendusega.
Esimese reklaami vana otsuse kordamine blokeeringut ei kõrvaldanud.

Varasemad 40 katset andsid samad lõpptulemused. Kontrolliti 42 logi ja
eemaldati 161 ajutist jäljefaili ning 127 konteinerit. Välisvõrku vajati
tõmmise ehituseks. Main, Production ja Selqiro andmebaas jäid muutmata.
Pilvekatset ei alustatud. Järgneb halduri õiguste ja kadunud kinnituse
järelkontroll C5.

## 30.12.2026 — turvalüüsi ühendusloa ühekordsus C3

[Versioon c69175f](https://github.com/Taivo17/selqiro/commit/c69175f7ba65706997061bd5b9d85d1d9e5b41d8)
läbis [40 välisvõrguta lüüsikatset ja eraldi sundpeatuse katse](https://github.com/Taivo17/selqiro/actions/runs/52709135343/job/163126769570).
Tõend on failis `docs/continuity/proofs/gateway-c3-20261230.json`.

[Esimeses jooksus](https://github.com/Taivo17/selqiro/actions/runs/52708195429/job/163123664269)
peatas aruandekontroll tulemuse väljastamise. Kaks kinnitust olid oodatud
vales järjekorras. Parandasin kontrolli ja lisasin katsejuhi toiminguid
kasutava testi. Lüüs ja mõõtja jäid samaks. Arvestatud on ainult uut jooksu.

PostgreSQL kinnitas kahel korral, et mõlemad taotlejad ootasid korraga
sama tööga seotud lukke. Ainult üks sai broneeringu. Järgmised kaks
seanssi kasutasid sama loa tunnust ja ainult üks sai töö käivitada.
Tulemuseks oli üks kasutuskirje, üks TCP-ühendus ja üks GET-päring.

Kahel korral kadus õigus enne ühenduse avamist. Esimeses katses eemaldati
omaniku käsuga ainult katsebroneering. Teises võeti katsehaldurilt õigus.
Algne kasutuskirje säilis ja mõlemas katses oli tööpakette null.

Esimese katkestuse ajal oli ühendus üle antud ja TLS veel alustamata.
Teisel korral oli server ühe päringu vastu võtnud ja hoidis vastust kinni.
Pärast rollide lõppu, salvestaja sundpeatust ja katsebaasi avariitaastet
kontrolliti vana luba kahe uue kliendiga. Uut luba ega korduspäringut
ei tekkinud. Server ja mõõtja töötasid taaste lõpuni.

Kõigi viie uue katse mõõtja alg- ja lõppkontrollid õnnestusid.
Läbisid 59 Pythoni testi, JavaScripti kontrollid, 640 võrdlusproovi ning
40 logi- ja koristuskontrolli. Koos eraldi sundpeatuse katsega eemaldati
121 konteinerit. Põhiharu, Mac, Production ja päris andmebaas jäid
muutmata. Pilveressursse ei loodud.

Järgmisena vajavad kontrolli lõpplehe päringuloendur ja teise
sihtaadressiga reklaami otsuse säilimine.

## 30.12.2026 — turvalüüsi käivituskaitsed ja TLS-i kontroll C2

[Versioon d229d84](https://github.com/Taivo17/selqiro/commit/d229d845148ebc400519018258e9da91e8135d2c)
läbis [35 välisvõrguta lüüsikatset ja eraldi sundpeatuse katse](https://github.com/Taivo17/selqiro/actions/runs/52705373104/job/163114436195).
Tõend on failis `docs/continuity/proofs/gateway-c2-20261230.json`.

Kaitsemooduli puudumine, vale ajavöönd ja enesekontrolli nurjumine
peatasid töö enne luba. Kolmandas katses muudeti pärast edukaid
keeluproove enesekontrolli vastus veaks. Kõigi kolme juhtumi serveri-
ja mõõtjatõend kinnitas null ühendust ja null tööpaketti.

Vale nimega sertifikaati usaldati väljastaja järgi. Õige nimega
sertifikaat oli allkirjastatud usaldamata võtmega. Kummalgi juhul
nägi mõõtja üht TCP-ühendust. Lüüs tuvastas täpse TLS-i vea enne päringu
kirjutamist ja serverisse jõudis null rakendusandmete baiti. Õige nime
ja sertifikaadiga võrdluskatses sai server ühe kehtiva päringu.

Kõigis viies katses kontrolliti nelja rolli ja nende järglaste lõppu ning
mõõtja tööd enne ja pärast katset. Uut päringut ei tehtud. Kogu jooksus
läbisid 52 Pythoni testi, JavaScripti kontrollid, 560 võrdlusproovi ning
35 logi- ja koristuskontrolli. Kokku eemaldati 106 konteinerit.

Järgmisena vajab kontrollimist sama loa kasutamine võistlevate taotluste,
tühistamise ja katkestatud üleandmise korral. Pilveressursse ei loodud.
Põhiharu, Mac, Production ja portaali andmebaas jäid muutmata.

## 30.12.2026 — turvalüüsi pilvekatse valmisolek

[Võrdlus üheksa tingimusega](continuity/gateway-readiness-20261230.md)
kasutas versiooni a368d99 [GitHubi logi](https://github.com/Taivo17/selqiro/actions/runs/52701678135/job/163102345941).
Kontrolliti 758 rea ja 63 lähtefaili räsisid. 30 lüüsikatset ning eraldi
sundpeatuse katse andsid oodatud tulemuse. Uusi katseid ei tehtud.

Mõõtja enesekontroll toimis kohalikus katses. 24 katses olid olemas mõlemad
kinnitused, kuues katkestuskatses jäi tulemus kasutamata. Enne masina
loomist on vaja kinnitada õigused, kulupiir, lõpptõmmised ja võrgureeglid
ning täiendada protsesside ja võrguliideste mõõtmist.

Pilvekatse jääb ootele. Soovitatud järgmine töö on nelja rolli
käivituskaitsete ja vigase TLS-i tõrkekatse C2 välisvõrguta konteineris.
Pilveressursse ei loodud. Põhiharu, Production ja päris andmebaas jäid muutmata.

## 30.12.2026 — turvalüüsi katsekeskkonna koristus

[Versioon a368d99](https://github.com/Taivo17/selqiro/commit/a368d99cf08bd1d896ab41ade5c3b98131bdf26c)
läbis [30 välisvõrguta lüüsikatset ja ühe salvestuskatse](https://github.com/Taivo17/selqiro/actions/runs/52701678135/job/163102345941).
Tõend on failis `docs/continuity/proofs/gateway-cleanup-20261230.json`.

Igas lüüsikatses tuli esmalt tõendada ajutise PostgreSQL-i, serverilogi,
privaatvõtme ja sertifikaatide olemasolu. Üheksal varasel väljumisel
eemaldatakse võtmed nüüd eraldi enne konteineri sulgemist. Pärast logi
kontrollimist peavad mõlemad mälukataloogid olema tühjad. Kuuel
avariitaastel säilis pooleli juhtum kuni taastumise kontrolli lõpuni.

Eraldi salvestuskatses peatati andmebaasi ja võtmega konteiner jõuga.
Väljumiskood oli 137 ja mälupuudus välistati. Sama konteiner käivitati
uuesti ilma vahepealse failikoristuseta. Nii `/tmp` kui ka `/dev/shm`
olid tühjad. Reklaami ega veebipäringut see lisakatse ei kasutanud.

Eemaldati kõik 91 konteinerit, 113 protsessijälge, 30 jäljekausta ja
nende ühine ajutine kaust. Katsekonteineritele andmeköiteid ei lisatud.
Loenduse toimimist tõendas eraldi tühja köite ilmumine ja eemaldamine.
Andmeköidete alg- ja lõppnimekiri ühtisid. Aruande avaldamine nõuab
kõigi katsete koristuskinnitusi ja sõltumatut lõppkontrolli.

Läbisid 47 Pythoni testi, JavaScripti kontrollid, 480 võrdlusproovi ja
30 logikontrolli. GitHubi jäi piiratud katsearuanne. Katse ei hõlmanud
jooksutaja ootamatut kadumist, füüsilist ülekirjutamist, ehitusvahemälu
ega teenusepakkuja arhiive. Põhiharu, Mac, Production ja portaali
andmebaas jäid muutmata. Pilveressursse ei loodud.

## 29.12.2026 — turvalüüsi katselogide privaatsus

[Versioon 0a3d52d](https://github.com/Taivo17/selqiro/commit/0a3d52db67cc4dee0193c9132dde16b20611749f)
läbis [30 välisvõrguta konteinerikatset](https://github.com/Taivo17/selqiro/actions/runs/52511411895/job/162457846342).
Tõend on failis `docs/continuity/proofs/gateway-log-privacy-20261229.json`.

17 reklaamiga katses kontrolliti salvestatud sihtaadressi, reklaamija
nime, pealkirja, kirjeldust, omanikku ja profiili. Viis sihilikult vigast
parameetrit tekitasid igas katses PostgreSQL-i vead. Kuuel korral
korrati proove pärast kirjutaja katkestust ja andmebaasi avariitaastet.
Kõik 115 veateadet sisaldasid kliendi mälus täpset prooviväärtust.
Serverilogist, avaldatud katsearuandest ja GitHubi töölogist ei leitud
kontrollitud sihtaadresse, reklaamisisu ega kasutajatunnuseid.

Mõlemal käivitamisel piirati päringute, parameetrite ja vigade logimist.
Ühenduste ja avariitaaste tõendid jäid alles. Pärast lõplikku seiskamist
kontrolliti enne kustutamist kõiki 30 serverilogi. Katsejuht kontrollis
ka 113 ajutist protsessijälge ning oodatud teadete järel lisaväljundi
puudumist. Kõigil 90 konteineril oli Dockeri väljundi logimine keelatud.

Katsejuhi aruanne peab enne väljastamist tervikuna vastama lubatud
vormingule. Tundmatu rida, ootamatu veaväljund või puuduv tõend peatab
aruande väljastamise. Toorlogisid ega veateadete tekste tõendisse ei lisata.
Katsed hõlmasid sünteetilisi tähiseid ja valitud kodeeringuid. Teenuste
siselogisid, tehingulogi sisu ja Productionit ei auditeeritud.

Kõik 90 konteinerit eemaldati. Järgmine kontroll käsitleb ajutiste
failide, võtmete ja andmeköidete kadumist eri lõpetamisviiside järel.
Maci, maini, Productionit ega portaali andmebaasi ei muudetud.

## 29.12.2026 — kaks kinnitatud reklaami sama sihtaadressiga

[Versioon 86c564c](https://github.com/Taivo17/selqiro/commit/86c564c01a56affa683e6eba91aedc798b1af982)
läbis [30 välisvõrguta konteinerikatset](https://github.com/Taivo17/selqiro/actions/runs/52508985804/job/162449615229).
Tõend on failis `docs/continuity/proofs/gateway-shared-url-20261229.json`.

Neljas järelkontrolli katses olid reklaamide A ja B omanikud erinevad,
sihtaadress ja haldur aga samad. B sai oma kinnituse ja kontrollitulemuse
enne A vaatlusloa andmist. Pärast A juhtumi katkestamist, PostgreSQL-i
avariitaastet ja ooteaja möödumist võrdlesime kahte SQL-tingimust.
Varasem tingimus lubas B-l esimese järelkontrolli algatada. Selle mõju
hinnati lugemisega. Uus tingimus seob juhtumi A algse töö ja broneeringu
räsiga ning kontrollib uuesti otsust, versiooni, mustandit ja aadressi.
Muudatus kehtib ainult mõõtmiskonteineri ajutises andmebaasis.
Ühises failis `tests/advertising-observation/gateway/independentCheck.sql`
säilis varasem tingimus. Ühest aadressist ei piisa juhtumi valimiseks.

B järelkontrollitaotlus sai keeldumise. B kinnituse ja tulemuse kordus
ei muutnud blokeeringu kirjet. B muutmata vastus oli A uue töö jaoks
liiga vana ka õigete tunnuste korral. Mõlema varasemad puhtad tulemused kaotasid kehtivuse.
Halduri kinnitus eeldas A värske töö jaoks loodud eraldi toimingut.
Kahe vastusekatkestuse järel ei kinnitanud kviitung ühtki kaheksast
valest seosest. Ainult A enda uus ohuleiuta kontroll koos salvestatud
kinnitusega eemaldas keelu. Uut võrguluba ei järgnenud.

Igas paariskatses oli üks kohalik GET ning nelja rolli ja järglaste
täielik jälg. Keelatud sihtidesse ei jõudnud töö ajal ühtki paketti.
Kõik 90 konteinerit eemaldati. Kontrolliteenuse vastused olid sünteetilised.
Maci, maini, Productionit ega portaali andmebaasi ei muudetud.
Järgmine kontroll käsitleb katselogide privaatsust.

## 29.12.2026 — sõltumatu järelkontroll ja halduri eraldi kinnitus

[Versioon 0f237f0](https://github.com/Taivo17/selqiro/commit/0f237f025594a3ebddff16fc5189f87582ea2c6b)
läbis [30 välisvõrguta konteinerikatset](https://github.com/Taivo17/selqiro/actions/runs/52504194365/job/162433500937).
Tõend on failis `docs/continuity/proofs/gateway-recheck-20261229.json`.

Neli uut katset algasid ohtliku 302 vastuse ja salvestaja katkestusega.
Pärast PostgreSQL-i avariitaastet ning päriselt möödunud üheminutilist
ooteaega oli algse sihtlingi blokeering endiselt jõus. Iga katse kasutas
üht uut kontrollitööd, mille vastus oli sünteetiline. Konto ja portaali
päringute arvestus klappis. Vana tõend, vale reklaamiversioon, õigusteta
kasutaja ega tulemuse salvestamise tehingus tehtud kinnitus ei sobinud.

Ohuleid ja kontrolliteenuse tõrge jätsid keelu jõusse. Ka puhas tulemus
jäi kuni halduri uue kinnituseni varjatuks. Ajutises andmebaasis salvestati
eraldi kinnituse kviitung samas tehingus blokeeringu eemaldamisega.
Kinnituse vastus jäi mõlemas katses saamata. Kumbki klient ei korranud
kirjutust. Katkestus enne tehingu kinnitamist jättis keelu alles.
Pärast kinnitamist katkenud vastuse puhul tõendas eraldi lugemine sama
toimingu jõustumist. Nähtavaks sai ainult uus lingikontroll.

Mõõtja luges igas uues katses 17 paketti ja näidisserver sai ühe algse
päringu. Ühtegi lisapäringut, võrguluba ega avaldamist ei järgnenud.
Kõigi katsete peale tehti 480 võrdlusproovi ja eemaldati 90 konteinerit.
Tõmmise ehitus kasutas võrku. Pilvekatset ei alustatud. Production ja
portaali andmebaas jäid muutmata. Järgmine kontroll käsitleb kahte
sama sihtaadressiga reklaami.

## 29.12.2026 — katkenud blokeering ja vana vaatlusluba

[Versioon 5ed5038](https://github.com/Taivo17/selqiro/commit/5ed5038d170a9fdcf3c99ead263fde8d2f58f13c)
läbis [26 välisvõrguta konteinerikatset](https://github.com/Taivo17/selqiro/actions/runs/52501850814/job/162425481586).
Tõend on failis `docs/continuity/proofs/gateway-interruption-20261229.json`.

Varem salvestas katsejuht blokeeringu alles pärast ohtliku suunamise
tuvastamist. Nüüd salvestab katsebaasi omanik enne võrguluba algsele
aadressile poolelioleva kontrolli märke. Lõpetamiseks vajalik ühekordne
tunnus on ainult kirjutaja mälus. Halduri sisukinnitus jääb ajalukku.

Kolm katset kasutasid sama kohalikku 302 vastust. Võrdluskatses tühistati
varasem lingitõend lõplikult. Esimeses tõrkekatses katkestati kirjutaja
enne lõpliku keelu tehingut. Teises oli ta tühistamise tehingu sees üle
kontrollinud, kuid tehing oli veel kinnitamata. Mõlemal korral taaskäivitati
PostgreSQL avariirežiimis sama andmekataloogiga. Mõõtja ja näidisserver
jäid taaste ajaks tööle.

Kaks uut protsessi kinnitasid kummaski katses, et vana vaatlusluba ei saa
kasutada. Varasem ohuleiuta tulemus ja selle algne reaversioon olid alles
ning broneeringu tähtaeg ei olnud möödas. Poolelioleva kontrolli märge
püsis. Uut luba, teist ühendust ega korduspäringut ei tekkinud. Mõlemas
katses mõõdeti üks ühendus ja 17 paketti. Server sai ühe GET-päringu.

Kogu jooksus tehti 416 võrdlusproovi ja eemaldati 78 ajutist konteinerit.
Tõmmise ehitus kasutas võrku. Kontrolliti PostgreSQL-i avariitaastet
samas konteineris. Pilvekatset ei alustatud. Production ja portaali
andmebaas jäid muutmata. Järgmine kontroll käsitleb juhtumi lahendamist
sõltumatu järelkontrolli ja halduri uue kinnitusega.

## 29.12.2026 — halduri varasem kinnitus pärast sihtkoha muutumist

[Versioon f15793f](https://github.com/Taivo17/selqiro/commit/f15793fc12baccf03d2d54965e955d2d447c39c5)
läbis [24 välisvõrguta konteinerikatset](https://github.com/Taivo17/selqiro/actions/runs/52493616486/job/162397698809).
Tõend on failis `docs/continuity/proofs/gateway-approvals-20261229.json`.

11 katses salvestati ajutises PostgreSQL-is halduri otsus ning loeti
enne töö algust edukalt sama ülevaatuse ja reklaamiversiooni vaatlusluba.
Kasutati Selqiro SQL-funktsioone ja vaatlusloa kandidaati. Kontod, reklaam
ja ohuleiuta Lookup-vastus olid sünteetilised.

Sama domeeni teise tee salvestamine muutis vana otsuse aegunuks.
Ka algse aadressi taastamine uue versioonina ei taastanud kinnitust.
Mõlemal juhul lõpetasid neli rolli ilma võrguloata. Mõõtja luges
null paketti ning näidisserver ei saanud ühtegi päringut.

Seitsme ohtliku suunamise puhul sai näidisserver ühe GET-päringu.
Lüüs keelas avamise ja avaldamise. Pärast rollide lõppu ja pakettide
võrdlust salvestas katsejuht algse sihtlingi blokeeringu katsebaasis.
Muutumatu sisu halduriotsus säilis. Varasem ohuleiuta tulemus aegus ning
vana vaatlusluba polnud enam loetav, kuigi selle tähtaeg polnud möödunud.
Sama saidi suhtelise suunamise korral jäi algne luba kehtima, järgmisele
lehele päringut ei saadetud. Otsese 200 vastuse korral soovitati
käsitsi ülevaatamist.

Kõigis 11 katses tagastas algse haldurikäsu kordamine sama toimingutunnusega
varasema otsuse. Uus andmebaasiühendus kinnitas lõppseisu. Alles jäi üks
otsus, üks lingikontroll ja üks broneering. Lisaluba ei väljastatud.
Nelja rolli ja nende järglaste jälg ning mõõtja eel- ja järelkontroll klappisid.

Kogu jooksus tehti 384 võrdlusproovi ja eemaldati 72 ajutist konteinerit.
Tõmmise ehitus kasutas võrku. Pilvekatset ei alustatud. Production ja
portaali andmebaas jäid muutmata. Järgmine katse käsitleb katkestust
ohu tuvastamise ja blokeeringu salvestamise vahel.

## 29.12.2026 — ohtlike ümbersuunamiste peatamine nelja rolliga

[Versioon 5320855](https://github.com/Taivo17/selqiro/commit/532085593a4fc26da078861f90a3a50ccb8567ae)
läbis [22 välisvõrguta konteinerikatset](https://github.com/Taivo17/selqiro/actions/runs/52489996250/job/162385458983).
Tõend on failis `docs/continuity/proofs/gateway-redirects-20261229.json`.

Kaheksas uues katses saatis kohalik HTTPS-server ümbersuunamise ning
täpselt sama 59-baidise sisu nagu tavakatses. Kontrolliti seitset ohtlikku
suunda ja sama saidi teist lehte ilma eraldi loata. Senise transpordi
keeldumisharus hinnati päriselt saadud olekut ja Location-päist Selqiro
funktsiooniga assessAdDestination. Kõigis kaheksas katses keelas otsus
nii avaldamise kui ka lingi avamise. Lookup-tulemus oli sünteetiline.

Iga katse andis ühe TCP-ühenduse, ühe TLS-seansi ja ühe GET-päringu.
Server kontrollis ka esimese ühenduse päringubaite. Analüsaator sai null
baiti ja vahendaja ei väljastanud hinnangut. Kõik protsessid ja järglased
lõpetasid. Mõõtja fikseeris ühe voo ning kontrollis näite mõlemas suunas.
Korduspäringuid, teisi ühendusi ega heakskiite ei olnud.

Kõigi katsete peale tehti 352 võrdlusproovi ja eemaldati 66 ajutist
konteinerit. Tõmmise ehitus kasutas võrku. Pilvekatset ei alustatud.
Production ja portaali andmebaas jäid muutmata. Järgmine kontroll käsitleb
varasema haldurikinnituse kehtivust sihtkoha muutumisel.

## 29.12.2026 — B6 lõppkontroll pärast kõigi nelja rolli sulgumist

[Versioon ef4096f](https://github.com/Taivo17/selqiro/commit/ef4096fc20d823b27773141e5cd499c1f1d4761d)
läbis 13 ühikutesti ja [14 konteinerikatset](https://github.com/Taivo17/selqiro/actions/runs/52488066189/job/162378981739).
Tõend koos katsete näitude ja failide räsidega on failis
`docs/continuity/proofs/gateway-ledger-20261229.json`.

Mõlemas uues katses oli üks luba ja üks kehtiv GET. Algne näit oli 20
paketti. Nelja rolli väljumiskoodid olid nullid. Kõik 31 jälgitud protsessi
ja lõime olid lõpetanud. Katsejuht kontrollis sama näitu uuesti ning hoidis
hinnangut seni enda käes.

- `reset` nullis töötava mõõtja paketisumma. Linuxi paketipesa ja liidese
  näidud jäid 20 peale. Mõõtja kinnitas vea `counter-reset`.
- `unattributed` lisas eraldi kontrolliprotsessiga ühe andmeteta kohaliku
  TCP-ühenduse. Kõik loendurid näitasid 26 paketti. Kuus lisapaketti
  ei kuulunud lubatud töö juurde. Mõõtja kinnitas vea `unattributed`.

Katsejuht tuvastas mõlemad vead enne järelkontrolli. Mõõtja lõpetas pärast
edukat järelkontrolli kummalgi korral koodiga 70. Väljastatud tulemusi ja
korduspäringuid oli null. Tavakatses ühtisid 20 paketi näidud ja väljastati
ainult soovitus käsitsi ülevaatuseks.

Tõmmise ehitus kasutas võrku. Kõigil katsetel oli ainult kohalik liides.
Kontrolliti 224 võrdlusproovi ja eemaldati 42 ajutist konteinerit.
Pilvekatset ei alustatud. Production ja portaali andmebaas jäid muutmata.
Järgmisena kontrollime ohtlikke ümbersuunamisi sama nelja rolli ja mõõtjaga.

## 29.12.2026 — nelja rolli, alamprotsesside ja lõimede jälgimine

Versioon 5641dc3 läbis kümme katset. [Versioon 0490b99](https://github.com/Taivo17/selqiro/commit/0490b99ee8e01d8b51c9ad0ea3832309c52387af)
lisas katsed puuduva sulgemiskirje ja puuduva lõppkinnitusega. Kõik
[12 katset](https://github.com/Taivo17/selqiro/actions/runs/52485734534/job/162371118824) andsid
oodatud tulemuse. Tõend on failis `docs/continuity/proofs/gateway-processes-20261229.json`.

Tavakatses sulgusid kõik neli rolli, neli kontroll-alamprotsessi ja 23 lõime.
Avaja andis ühenduse vahendajale, kes edastas selle lüüsile. Vahendaja ja
lüüs võrdlesid sama pesa tunnust. Näidisserver kinnitas üht GET-päringut.
Ühenduse tunnust, töötlemata protsessijälgi ega lehe sisu logisse ei kantud.

Üleliigne ühenduskatse peatus enne süsteemikõne täitmist. Puuduv alamprotsessi
kirje peatas töö enne luba. Puuduv ühenduse sulgemise kirje peatas töö enne
analüüsi. Puuduv lõppkinnitus jättis sisemise hinnangu kasutamata. Kõigis
kolmes puuduva kirjega katses kontrolliti 31 lõpetamist. Puuduvat tulemust
ei taastatud. Ükski tõrge ei käivitanud uut päringut.

Katsete ajal oli ainult kohalik liides. 192 võrdlusproovi läbisid kontrolli.
Keelatud sihtidesse mõõtmise ajal liiklust ei jõudnud. Kõik 36 ajutist
konteinerit eemaldati. Rolli jälgijal oli sama kasutajaõigus ja eraldi
konteineris mõõdeti liidese liiklust. Pilvekatset ei alustatud. Production
ja portaali andmebaas jäid muutmata. Järgmine kontroll käsitleb loenduri
lähtestumist ja omistamata liiklust.

## 28.12.2026 — turvalüüsi mõõtja alg- ja lõppkontroll B3

Versiooni 5b81cd5 katse 52289169984 kinnitas kohaliku ühenduse ja keelu
mõõtmist. Versioon [1a042d7](https://github.com/Taivo17/selqiro/commit/1a042d7d36aeefb8cda8c6c2f16e994462b0b84a)
lisab mõlemale etapile sünteetilise liidesekontrolli. Mõõtja töötleb
sama TCP-päist mälus kohaliku sisendina ning võõra liidese sisendi ja
väljundina. Ainult kohalik näidis suurendab eraldi prooviloendurit.
Katsejuht nõuab koos tegeliku kontrollühenduse tõendiga kõiki kolme näitu.
26 ühikukatse alamjuhtu hõlmavad nii kehtivaid kui ka puudulikke näite.

[GitHub Actionsi kaheksa katset](https://github.com/Taivo17/selqiro/actions/runs/52293697914/job/161723210751)
läbisid kontrolli. Seitsmes alg- ja kahes lõppkontrollis registreeriti
iga kord üks lubatud ühendus ja üks EACCES. Keelatud pakette oli null.
Ühes katses puudus algnäit ja töö ei alanud. Ühes puudus lõppnäit ja
ainsa GET-päringu tulemus jäi väljastamata. Neli korda seiskus mõõtja
tahtlikult ja lõppnäit jäi teadmata. Ühe loendamata paketi katses ei
taastanud õnnestunud lõppkontroll tööõigust. Ainult tavakatses väljastati
soovitus inimese ülevaatuseks. Kõik 24 konteinerit eemaldati.

Tõend on failis `docs/continuity/proofs/gateway-b3-20261228.json`.
Dokumentatsioon on eraldi harus, et mõõtmise käivitaja failipiirang
säiliks. Tegelik mõõtepesa jälgis vaid kohalikku liidest. Põhiharu ja
Production jäid muutmata. Pilvekatset ei alustatud. Järgmiseks tuleb
jälgida kõigi nelja rolli võrguühendusi algusest lõpuni.

## 24.12.2026 — sihtlehe vaatluslubade mahu- ja sageduspiirid

Tööharu `work/reklaami-vaatluspiirid-20261224` jätkab versiooni b18b799.
Reklaamija konto, sihtlingi host ja kogu portaal saavad eraldi lühiajalise
ning libiseva 24 tunni piiri. Esialgsed väärtused ja andmete säilimine on
kirjas failis `supabase/releases/advertising-observation-v1/README.md`.

35/35 kohaliku PostgreSQL-i testi ja testifailide ESLint läbisid. 12 eri
reklaamija samaaegsest taotlusest lubati 10. Ühe hosti neljast aadressist
lubati üks. Sama konto era- ja äriprofiil jagasid ühte kohta. Kustutamine
arvestust ei vähendanud. Puudulik kirjutus või loa aegumine enne lõppvastust
pööras tehingu tagasi. Täis hostipiir peatas töö enne DNS-päringut.

Kasutati ajutist andmebaasi, sünteetilisi tulemusi ja matkitud võrku.
Kasutajaliides ja Web Riski loendur jäid muutmata. 74b7117 on jätkuvalt
Productionis. Pilvebaasi, Maci ega paigalduspakke ei muudetud. Järgneb
kontrollija eraldatud käituskeskkonna kohalik katse.

## 24.12.2026 — aegunud sihtlink ja ühekordne sihtlehe kontrolliluba

Kasutaja kolmel kuvatõmmisel 12.59–13.01 on 22.12 sisu heakskiit alles,
sihtlink vajab uut kontrolli ja eelvaade on avaldamata. See lõpetab oodatud
aegumisteate visuaalse kontrolli. Piltidest ei järeldu klikke ega päringute
arvu. Päris Google’i korduspäringut polnud selleks vaja.

Reklaamimoodulite kohalik Next.js build läbis. Brauser ei saanud kohaliku
testilehega ühendust. Eraldi läbisid neli klienditesti, mis hõlmasid
lugemise ja kontrolli eristamist, aegumist ning kuvatavat teadet.

Tööharu `work/reklaami-kontrolliluba-20261224` jätkab kontrollijat 01a29a9.
Privaatne SQL ja TypeScripti moodul seovad ühe kuni 60-sekundilise loa
kehtiva ohuleiuta Web Riski töö, heakskiidetud sisukoopia ning halduriga.
12 samaaegsest taotlusest õnnestus üks. Kadunud kinnitus ei andnud uut luba.
Kontrollimata suunamine peatus enne uut ühendust. 72/72 sihitud testi,
TypeScript ja ESLint läbisid. Katseandmebaasi ja võrgu piirid on failis
`supabase/releases/advertising-observation-v1/README.md`.

74b7117 jääb Productionisse. Uuel tööl puudub ühendus pilvebaasi ja portaali
kasutusteega. Vaja on vaatluste mahu- ja sageduspiire ning võrgueraldust.
Paigalduspakki ega varasemaid tõendeid ei muudetud.

## 24.12.2026 — päevaloendur Productionis ja sihtlehe kontrollija eraldi katsed

Kinnitatud on 74b7117 täpne paigaldus. Macis läbisid 190/190 testi, üleandmine
ja Next.js 16.4.6 build. Pilvebaasi algseis, üks kirjutus ja eraldi tagasilugemine
vastasid paki räsidele. GitHubi main ja Verceli Ready / Production on sama
commitiga. Vastuvõtt on failis
`docs/continuity/proofs/advertising-lookup-budget-accepted-20261224.json`.
Varasema paki kordamist pole vaja. Uue versiooni nupu „Värskenda tulemust“
kasutuskatse on veel kinnitamata.

Tööharu `work/reklaami-sihtlehe-kontroll-20261224` sisaldab serverimoodulit
eraldi kontrollitööks. See kasutab igal sammul värsket õiguse kontrolli ja
mõlema IP-perekonna aadressikontrolli. HTTPS ei järgi suunamisi automaatselt.
Tõendita suunamine peatub enne uue aadressi DNS-päringut. Ka tavalisest HTML-ist
ei järeldata reklaami avaldamise õigust.

44/44 testi, TypeScript, ESLint ja kontrollija eraldi kompileerimine läbisid.
Katsed kasutasid sünteetilisi otsuseid ja kohalikku TLS-serverit. Väliseid
sihtlehti ei külastatud. Käivitajat, avalikku liidest, uut andmebaasimuudatust
ega paigalduspakki pole. Rakenduse ühendamise tingimused on failis
`docs/architecture/advertising-observation-20261224.md`.

## 24.12.2026 — Web Riski sõltumatu päevapiir ja reklaami sihtaadress

Kasutaja kinnitas päevase loenduri ja seejärel sihtlehtede ning suunamiste
turvatöö. Paigaldatud alus on 3370317. Tööharu
`work/reklaami-paevapiir-20261224` sisaldab ka 513719e üleandmist ja tõendeid.

Üks uus privaatne andmebaasirida loeb kuni 500 välispäringu broneeringut
UTC päeva kohta. Kustutamine kohta tagasi ei anna. Esmane arvestus katab
paigalduspäeva allesolevaid töid. Konto 20 piir ja vahemälu säilivad.
Täpne tööpõhimõte on failis
`supabase/releases/advertising-lookup-budget-v1/README.md`.

Otselingi reegel rakendub reklaamivormis, serveris ülevaatusele saatmisel,
Web Riski liideses ja vana ülevaatuse analüüsi eel. Suhteliste suunamiste,
päritolu, tsüklite, aegumise ja versioonisidumise testid kasutavad etteantud
vastuseid. Ühtegi sihtlehte ei avata. Vaata
`docs/architecture/advertising-destination-20261224.md`.

Läbisid 190 rakendustesti, 17 PostgreSQL 17.6 testi ning muudetud TypeScripti
kontrollid. Sama reklaamiversiooni 1000 taotlust ja 1000 lugemist kulutasid
ühe koha. Nelja reklaami-API ja testvormi kohalik Next.js build läbis.
Kohalik Chromium puudus ja eraldi brauser ei ulatunud testiserverini.
Päris vormi Reacti väljundit kontrolliti mõlemas keeles.
Maci kontrollid, pilvebaas, main, Production ja brauseris kasutamine vajavad
eraldi kinnitust. Varasemaid pakke ei muudeta.

## 24.12.2026 — Web Riski kasutuskatse ja korduspäringute piirid

22.12 kasutajapildid kinnitavad arvelduskonto sidumist ja edukat sihtlingi
kontrolli kell 22.09. Sisu kiideti heaks kell 22.11. Reklaam jäi avaldamata.
Paigaldatud versioon on 3370317. Omaniku varasema „Pilt ja tekst“ sobituse
tõend ja hilisema valmis reklaampildi eelvaated puudutavad eri versioone.

40 kliendi, protokolli ja teenuseliidese testi läbisid. Eraldatud PostgreSQLi
katses sai sama versiooni 1000 taotlusest välispäringu loa üks. Aegunud
tulemuse lugemine uut tööd ei alustanud. Päevapiirid toimisid ka võistlevate
päringutega. Ülevaatuse rea füüsiline kustutamine eemaldas seotud arvestuse.
Eraldi päevase koguarvu ettepanek ja katsete täpne ulatus on kirjas failis
`docs/continuity/proofs/advertising-link-safety-checked-20261224.md`.

Uuendati tööjärge, genereeritud üleandmist ja logi. Rakendus, põhiharu,
pilvebaas, teenuste seaded ja varasemad paigalduspakid jäid samaks.

## 14.12.2026 — Minu ala lühivaated ja kustutamine Productionis vastu võetud

Maci 14.12 kell 10:08:32 Tallinn lõpetatud raport (SHA-256
8d5a0336e362b8d5a47cdf4ffd39a54c3e3a8bd41a322471d8abf13f1f7ec021)
kinnitab `6f10bd2e1a4e6058451f693d84cb0c373069a8fb` paigalduse. Puu on
`d2469e758f14ca37bb2cfdd7d27e1461291f172f`, ainus vanem vastu võetud
a95f83b. Manifesti täielikust sisust arvutatud räsi kattub väljastatud
`a5e3fe2c78113a50f56888a521554375da7ce2b29cd7b3522cb1fd6065e55f5b`-ga.
Algset pakki, raportit ega varasemaid päevikuid ei muudeta.

Raportis läbisid 238/238 rakenduse testi, üleandmise kooskõla ja värske
Next.js 16.4.6 build. Ühele SQL-kirjutusele järgnes sõltumatu ainult lugemise
kinnitus ning alles seejärel üks kontrollitud main push. Kõik 333 juhitud
käsku lõpetasid kinnitatud protsesside ja väljundvoogude sulgemisega; signaale
ei saadetud. Offline-auditi 44 kontrolli läbisid. Raporti lõpuhetkel oli
Maci main tööpuu/index puhas; selle põhjal praegust Maci seisu ei oletata.

GitHubi main ja ühendatud PR #16 kinnitati eraldi. Kasutaja kuvatõmmisel on
sama commit Ready 56s / Production / main. Kasutaja kinnitas:
„Vaata kõiki, vaata vähem töötab, kustutamine toimib”. Nelja sisuliigi nimeline
kinnitus ja eemaldatud kirje järelvaade on töölaua kuvatõmmistel nähtavad.
Vastuvõtt: `continuity/my-area-management-accepted-20261214.json`.

Kuulutuste all oli juba enne kustutamist pildihoolduse algseisulugemise viga:
`service_unavailable`, `stage=unknown`, HTTP 503. See on eraldi uuritav tõrge;
kustutamise õnnestumine ei tõenda pildifailide füüsilist lõppkoristust.
Järgmine tegevus on selle põhjuse täpne ainult lugemise diagnostika.
Telefon, profiilivahetus, Loobu ja vana muutmisvormi tõke ei saanud selles
kasutuskinnituses eraldi uut kontrolli. Pärast 503 lahendamist jätkub
aktiivse profiili enda ning jälgitavate profiilide sisu ühine Uudiste vaade.

Vastuvõtt uuendab seisukirjet, sellest genereeritud üleandmist, kasutusjuhist
ja tööjärjekorda. Rakendusteste, build’i, paigaldajat ega andmebaasikirjutust
selle dokumenteerimisel ei korrata; kontrollitakse dokumentatsiooni kooskõla.

Eraldi diagnostikapakk `selqiro-pildihoolduse-kontroll-20261214.zip` on valmis.
See kasutab 6f10bd2 olemasolevat CLI-pinni ja protsessijärelevalvet muutmata
kujul. Üks READ ONLY päring kontrollib 16 funktsiooni ja kolme Storage’i
metadatavaate täpseid definitsioone ning loeb kuni kolme olemasoleva testkonto
aktiivse profiili piiratud sisemise koondpäringu tulemust. Täielikku actor’i
lukuga RPC-d, brauseri autentimist ega Verceli ühendust see ei jäljenda.
Kirjutusi, Storage’i toiminguid, koristust ega automaatset päringu kordust pole.
Privaatne päevik säilib; lõpus antakse täpne uus Downloads-raport.

Diagnostika läbis 38 native PostgreSQL 17.6 kontrolli ja kaheksa sihitud puuduva
funktsiooni kontrolli; Python-lugeja 29 kontrolli läbisid. Testid on lokaalsed
ning hosted-teenuse päringut selles tööetapis ei tehtud. ZIP on 40 750 baiti,
SHA-256 `451b3ce703ac584d5745c400b6a7c3a390a83b276338a9763b90fcb3a72baf8c`.
Tõend: `continuity/proofs/photo-maintenance-diagnostic-20261214/verification.json`.
Järgmine tegevus on valmis kontrolli Macis käivitamine ja selle raporti lugemine.

## 13.12.2026 — Minu ala lühivaated ja üksikkirje kustutamine ette valmistatud

Kasutaja kinnitas a95f83b loetavuse paranduse Ready / Production kuvatõmmisega
ja saatis lõpetatud Maci jätkuraporti (SHA-256
90a006a930c09a56c7adf997edbde3cba700ae225e1c512190bcd2ccc9a7b329).
Sama commit ja puu, üks uus build ning main push on kinnitatud; 78 varasemat
testi säilisid. Vana LOCAL_ERROR paigaldajat ei korrata. Vastuvõtt on failis
`continuity/announcement-readability-accepted-20261213.json`.

Uus soov: teenuste, tööde ja teadete lühivaade nagu kuulutustel ning lihtne
kustutamine otse Minu alast. Lahendus näitab alguses kuni viis kirjet,
„Vaata kõiki / Näita vähem” ja üht nimelist kustutamise kinnitust. Kustutamise
loogika on väikestes hook’ides ja adapterites; komponent esitab juhte.

Teated ja uuema avaldamissüsteemi tavakuulutused kasutavad senist eemaldamist.
Teenuse, töö ja hobuse jaoks lisandub privaatne muutumatu kviitung, piiratud
omanikulugemised ning vana muutmis-/pildikirjutuse tõkked. Pooleli pildikäsud
suletakse ja täpsed hallatud objektid antakse olemasolevasse koristusse.
Vanemad arvulised kuulutused saavad eraldi kanoonilise rea ja piltide SHA-256
versiooniga kustutamistee. Vestlused ja kirjutatud sõnumid säilivad; tundmatuid
Storage’i radu ei tuletata URL-idest. Katkenud vastus taastatakse lugemisega.

Kontrollid: 238 rakenduse testi, 43 native PostgreSQL 17.6 kontrollrühma,
26 paigaldaja/pakendi kontrolli, värske Next 16.4.6 build ja kuus kohaliku HTTP
serveri kontrolli. Brauseris sisselogitud kasutust ei tõendata: keskkonnas
puudub Chromiumi binaar. Lintis säilivad kaks varasemat kategooria-efekti viga
ja kaks varasemat img-hoiatust; uusi vigu pole. Täpne tõendipiir:
`continuity/proofs/my-area-management-20261213/verification.json`.

Uus iseseisev pakk seob täpse a95f83b baasi, kandidaadi, lähtepuu, 238 testi,
muutmata küpsed protsessijälgimise moodulid ja SQL-i räsid. Andmebaasi lähteseis
kontrollitakse enne üht kaitstud kirjutust; eraldi lugemine peab tulemuse
kinnitama enne main push’i. Paigaldaja ise sisu ei kustuta. Maci jooks, uus
Ready / Production ja kasutaja enda valitud testkirjete tegelik kustutamine
jäävad väljastuse järgmiseks kinnituseks.

## 10.12.2026 — mustandi fotovalik arvutis ja telefonis vastu võetud; avaliku järjestuse ajaaudit

Maci 15:20:55 Tallinn lõpetatud raport SHA-256
3e805481246deb107142a343ea1c4f12fe2a55b2245c91406c775ce349122461
kinnitab väljastatud fotovalikupaketi 26 faili, üheksat sihitud Node-testi,
üleandmise kontrolli, build’i ning puhast lõplikku puud/indexit ja push’i.
Main `87615f785f1766c541ef74e641913456343acf48`, tree
`8e74bd70b7dd504efea54f747ad2136f21665054` loeti Gitist eraldi üle.
Selle paigaldaja teenusepäringute loendurid on nullis.

Kasutaja 15:25:14 kuvatõmmisel on sama commit Ready 23s / Production.
Kasutaja kinnitas olemasoleva hobusemustandi fotode lisamist ja avaldamist
kahe fotoga arvutis ning telefonis. Avalikud põhipildid on kuvatõmmistel
nähtavad; kahe foto arv põhineb kasutaja kinnitusel. Selle kasutusulatuse
fotovaliku viga on lõpetatud. Vana käivituskäsk eemaldati praegusest juhisest.

Kasutaja küsis, kas lisamise kellaaeg jääb mustandi salvestamise ajaks.
Aktiivse asukohaotsingu koodiaudit kinnitas, et hobuste projection.sort_at
kasutab created_at aega. Tegelik published_at ja 90-päevane aktiivsus algavad
esimesest avaldamisest. Avalik kaart kellaaega ei kuva; omaniku Loodud näitab
mustandi loomist. Järgmine vajalik parandus puudutab avalikku järjestust ning
tuletatud otsinguridu. Aegade algandmeid ega kehtivust ei kirjutata ümber.
Järjestuse parandust selles vastuvõtus ei teostatud ega paigaldatud.

Tõendid: `continuity/draft-photos-accepted-20261210.json` ja
`architecture/horse-publication-order-audit-20261210.md`.
Rakendus- ja SQL-failid jäid samaks. Kontrolliti dokumentatsiooni kooskõla;
lõpetatud rakendusteste, build’i, diagnostikat ega teenusepäringuid ei korratud.

## 10.12.2026 — olemasoleva hobusemustandi fotovaliku parandus ette valmistatud

Kasutaja kinnitas pärast c3185be Productionit uute pildiga hobusekuulutuste
lisamist arvutis ja telefonis. Olemasoleva mustandi Muuda-vaates ei jõudnud
valitud foto galeriisse. Tegelike komponentide baseline kordas vea: failivalija
fookus käivitas owner-read’i, disabled fieldset põhjustas change-käsitleja
varase väljumise ja valmisoleku naasmisel jäi loendur nulli.

Nelja väikese rakendusfaili parandus hoiab lubatud avamise FileListi sama
omaniku kontrolli ajal mälus ning lisab selle samasse viimasesse galeriiseisu.
Konto/identiteedi/pakkumise/hetktõmmise või seansi muutus, reload ja native
cancel tühistavad loa. Sisend puhastatakse kohe; sama faili kordusvalik töötab.
Avaldamise ready-gate ja serveri õiguskontroll säilivad.

Uued kontrollid: Node 9/9; tegelikud komponendid Chromiumis 9/9; värske
Next 16.4.6 build ja TypeScript, 68 route-artifacti; sama build’i CSS-iga
lõplik browser-pass. Auth/DB lugemised ja väljuv HTTP on katses sünteetilised.
Varasema 7/7 direct-onChange/stub testi tõendipiir on dokumenteeritud.
Kood ja ainult lähtekoodi paigaldaja on sõltumatult üle vaadatud.

Eraldi selqiro-mustandi-fotovalik-20261210 väljastus lähtub täpsest c3185be
3492-failisest puust. Kaheksa isoleeritud paigaldajakontrolli katavad varukoopia,
kasutaja muudatuste säilitamise, vale sihi, jätkamise, raporti ja teenusekirjutuste
puudumise. Lõpppaketi kontrollitõend on eraldi väljastusaktis. Maci käivitus,
uus main commit/push, Ready / Production ja sama mustandi tegelik avaldamine
jäävad järgmise kasutuskatse tõenditeks. SQL-i ega vana paigaldajat ei korrata.

## 10.12.2026 — pildisaatmise parandus Productionis vastu võetud; mustandi fotovalik eraldi avatud

Maci 14:04:39 Tallinn lõpetatud raport SHA-256
4296b3ad4058d71afdfe3916b222a131eb0fd40e17641085d34c03fb7a534693
vastab väljastatud lõppmanifestile 9006afc734eadb0e111cbce4f06ab306e7339b6092cbc26a30a9706057b39457.
Üks SQL apply eemaldas kaks ettenähtud vana Storage-policy’t ning sõltumatu
readback kinnitas tulemuse. Maci 9 + 7 testi, handoff ja värske build läbisid;
67 faili muudatus, puhas lõplik tööpuu/index, commit ja push on omavahel seotud.
Main on c3185be59e7412f9a22fdc799690d419ee6bb77c, tree
06df3c126d50fd22163a07718a68e7faf4a28aff. Sama main loeti hoidlast üle.

Kasutaja 14:06 kuvatõmmis kinnitab Ready / Productioni. Kasutaja kinnitas
loomisvormist avaldamist arvutis ja telefonis; 14:16–14:19 piltidel on
õnnestumise teade ja avalikud fotodega kuulutused, sh Jaani Pood telefoni katse.
Need on paigaldusraportist eraldi kasutustee tõendid.

Olemasoleva hobusemustandi Muuda-vaates avaneb Lisa fotosid failivalija, kuid
valitud foto ei jõua galeriisse ja arv jääb nulli. Telefoni sama teed pole
kasutaja proovinud. Varasem existing-draft-edit test asendas galerii ning
owner-context’i ja kutsus parent onChange’i otse; 7/7 PASS ei tõendanud päris
FileList/change/focus sündmuste tööd. See piir on nüüd vastuvõtus selgelt kirjas.

Käsil on ainult selle fotovaliku kordus ja parandamine. Eelmise SQL-i, teenuste
ühendamise ega edukate uue kuulutuse katsete kordamist pole vaja.
Täpne audit: `continuity/source-repair-accepted-20261210.json`.
Kolm eelmist seisufaili säilivad bait-baidilt
`continuity/history/before-draft-photo-selection-20261210-c3185be/` all.

## 10.12.2026 — SOURCE 403 põhjuse kordus ja kahe vana Storage-policy parandus ette valmistatud

Kasutaja logide jätkuraport õnnestus: kaks hommikust SOURCE PUT-i said 403
AccessDenied. Mõlema Content-Length kattub ning allkirjaaken oli saatmisel
kehtiv. Edukat diagnostika DB-lugemist ei korratud. Täpne uus vastuvõtt on
`continuity/horse-source-logs-accepted-20261210.json`-s.

V1 sulgemine jättis Storage'isse kaks permissive sõnumipiltide reeglit, mis
viitavad õigusteta conversation_participants tabelile. Kõigi26 policy audit
ja21 PostgreSQL-regressioonijuhtu näitavad42501 ka SOURCE INSERT/UPSERT/SELECT
puhul; mõlema reegli eemaldamine kõrvaldab vea, V1 piirangud säilivad.
Varasem10policyaudit seda ajaloolist sõltuvust ei katnud. Õigusi tagasi ei anta.

Ette valmistatud guarded preflight/apply/verify eemaldab ainult need kaks
policy't ja säilitab kogu ülejäänud seotud kataloogi autoriteedi. TegelikeSQL-ide
18 kontrolli ning3 kviitungitesti läbisid. Lisatud on varem kontrollitud sama
UIkandidaat (6brauserijuhtu/104varasemat testi/build), mis väldib taastatud
hobusekatse kõrval teist tühja vormi. Uus taastamiskatse kinnitab olemasoleva
mustandi muutmisvaate tee pärast vana toimingu kinnitatud katkestamist.

Uus paigalduspakk kontrollib Maci lähtepuud, teeb sihitud testid/build'i ning
kinnitab SQL-i eraldi lugemisega enne commit/push'i. Maci paigaldust,
Productionit ega päris fotodega avaldamist pole selle ettevalmistusega
kinnitatud. Täpne ulatus: `architecture/source-storage-policy-repair-20261210.md`.

## 10.12.2026 — DB-diagnostika vastu võetud; logide jätk ja taastamisvaate kandidaat

Kasutaja 12:22 Tallinn diagnostikaraport (83101 baiti; SHA-256
6f81e3d281c057bcdd3bf36ba047ce4b5e0ca408b453bd425b1b374d5e2ae284)
kinnitab Maci main 46a5e53 ja muutumatu lähte/Git-seisu. DB HTTP201 täielik
28133-baidine READ ONLY vastus sobib lepinguga. Leiti kaks hommikust
hobusetoimingut, konto/identiteedi/käsu seosed sobivad; esimestel fotodel on
avatud provider'i seansid, kuid osi ja objekte vaatlushetkel 0. Teisel fotol
seanssi pole. Algsest PUT-i vastusest põhjust veel ei teata.

OSALINE tuli logide HTTP200/74-baidisest query_error vastusest. Vaba veateksti
vana validaator ei säilitanud. Vana scalar-WITH päring ebaõnnestub Logflare'i
avaliku lähtekoodi sqlparser 0.64.0 parseriga; uus SELECT/alamSELECT läbib parseri
ja roundtrip'i. 12 ClickHouse/lepingu testi läbisid. Hosted parseri versioon
ja algne veatekst jäävad teadmata. Edukat andmebaasipäringut ei korrata.

Uus eraldi selqiro-pildilogide-jatk-20261210.zip seob täpse vana privaatse
raporti ja selle kaks katset ühe logs-GET-iga. 0 DB-päringut, 0 üleslaadimist,
0 SQL/Git-kirjutust. Tegeliku entry/eraldi worker'i/raporti ahel läbis 8 testi
ja 10 stsenaariumi sünteetilise Mac/Git/Keychain/võrgu piiriga. Uus täpne
Downloads-koopia ning Finderi valimine säilivad. Lahtipakitud entry ja ZIP CRC
on kontrollitud; vana väljastatud ZIP jääb muutmata. Täpne paketi räsi ja
teostus: docs/continuity/horse-source-log-continuation-20261210.json.

Õiguste kitsas audit võrdles 14 funktsiooni ja 10 Storage-policy'd. Kohalik
PGlite gate/RLS-katse lubab SOURCE-i ka writer-helper EXEC=false korral:
postgres SECURITY DEFINER wrapper toimib. Sellest ei järeldu live-PUT-i
õnnestumine. GRANT-i ega RLS-i ei muudeta oletuse põhjal.

Taastamisvaate UI-parandus valmis ühe komponendi muudatusena. Värske ordinary
mustandi ja taastatud horse-journal'i vana brauserikatse leidis teise
avaldamisnupu; uus kood hoiab kogu tööala sama toimingu all ja säilitab eraldi
ordinary mustandi. 6 brauserijuhtu production-build'i CSS-iga, 104 varasemat
asjakohast testi ning build läbisid. Sõltumatu kitsas ülevaatus leidis 0 blokeerivat
viga. Kood on commit 2ceaede10230ca5cf192f6c7d33708566d07b9d9, draft PR #2;
Macis/main'is rakendamata ja Productionis kinnitamata. See ei paranda iseenesest
SOURCE-saatmise põhjust. Aktiivne järgmine samm on uue logiraporti lugemine.

Eelnev CURRENT_STATE, genereeritud üleandmine ja HOSTED_PORTAL säilivad
history/before-source-log-continuation-20261210/ all; aktiivne dokumendiharu
ja draft PR #1 jäävad tootmiskoodist eraldi.

## 10.12.2026 — hobuse avaldamine peatus; pildi saatmise kontrollpakett valmis

Kasutaja telefonis (Jaani pood) ja arvutis (Taivo Garaaz) nurjus hobuse
avaldamine. Arvuti kaks fotot olid ette valmistatud; esimene SOURCE PUT oli
viimane mõõdetud saatmisetapp. Jätk kontrollis olemasolevat katset ega saatnud
sama osa uuesti. „hobutest” säilis piltideta mustandina. HTTP-keeldumise põhjus
pole senisest üldteatest teada; RLS-i, allkirja või CORS-i põhjuseks ei nimetata.

Täiendavad pildid kinnitasid eraldi UI vea: taastatud hobusetoimingu Tarbja
andmete kõrval jäi avatuks uus tühi tavakuulutuse vorm Türi eeltäitega.
ListingCreateIdentityForm arvestab horseLocked'i uue vormi peitmisel ainult
horseMode korral; värske default-mustand on listing. Kitsa paranduse ja puuduva
fresh-mount regressioonitesti kavand on arhitektuurimärkmes. Rakendust pole muudetud.

Valmis eraldi ainult lugemise pakett selqiro-pildisaatmise-kontroll-20261210.zip.
See loeb täpse main/HEAD/tree/remote'i kontrolli järel ajavahemiku 09–11 Eesti aja
hobusekatsete SOURCE-olekut ja sama katsete hulga Storage-logisid. Raportisse
lähevad piiratud metaandmed, mitte võtmed, fotod, kuulutuse tekst ega täielikud
URL-id. Varasemad mustandid, paigaldajad ja päevikud säilivad. 77 sihitud kohalikku
kontrolli ning lahtipakitud ZIP-i tegeliku entry/manifesti kontroll läbisid.
Need ei kinnita veel Maci või pilve jooksu. Rakenduse build'i ei korratud.

Ainus järgmine käsk ja raporti üleandmine: docs/continuity/HOSTED_PORTAL.md.
Paketi räsid ja tõendi piirid: horse-source-upload-diagnostic-20261210.json.
Uus kood, SQL, main-push ega deployment pole selle sammuga tehtud. Dokumentatsioon
jääb work/asukohaotsing-vastuvott-20261209 harusse, draft PR #1. Eelnev seisukirje,
üleandmine ja käivitusjuhis säilivad history/before-source-upload-diagnostic-20261210/.
Allpool olevad vanad NEXT/käivituskäsud on ajalugu.

---

## 09.12.2026 — asukohaotsingu paigaldus ja avalik kasutustee vastu võetud

Maci lõpuraport kinnitab commit'i `46a5e53a4d56ce2026c765319263c3a54200f593`,
ühe SQL-rakenduse, sõltumatu kataloogi järelkontrolli ning commit/push'i.
150 muutumatu rakenduse testi ja 73 build-faili tõend kontrolliti uuesti
sisendite vastu; kuus SQL-jätkukontrolli ning handoff läbisid värskelt.
Sama commit on kasutaja 21:46:28 Ready / Production kuvatõmmisel ja
selle vestluse GitHubi main-lugemises.

Avalikus välja logitud brauseris kontrolliti Türi kohavalikut, kuulutuste
kaugusjärjestust, keskpunkti säilimist Kuulutused/Teenused/Töö vahel,
kuulutuse 221 detaililt tagasitulekut, Soome valimisel keskpunkti eemaldamist,
Valga/Eesti konteksti ning riigivaate lisalehte. 30 tulemusele lisandus kolm:
33 unikaalset pakkumislinki; esimese 30 järjekord säilis. Kaugtöö tühi vaade
selgitas kauguse puudumist ja kasutas uudsuse järjestust.

Tõend ja täpsed piirid on
`docs/continuity/discovery-location-accepted-20261209.json`.
Varasema raporti READY_NOT_CHECKED / NOT_CHECKED väärtusi ei kirjutata ümber;
uus vastuvõtt lisab eraldi hilisemad tõendid. Valga katse ei sisaldanud sobivat
Läti võrdluspakkumist. Telefoni uus hobuse avaldamine, profiili/mustandi mõju,
autenditud blokeeringud ja koormustaluvus ei ole selle brauserikatsega tõendatud.

Järgmine kasutustest: telefonis uus selgelt valitud Paide asukohaga
testhobusekuulutus → leidmine Türi lähedusotsingus → profiili asukoha säilimine
pärast otsinguriigi vahetust. Vana paigalduskäsku ei korrata. Arenduse
dokumentatsiooni vastuvõtt on eraldi work/asukohaotsing-vastuvott-20261209
harus; main-haru ja kasutaja Maci ei uuendata selle dokumentatsioonisammuga.

Eelnev CURRENT_STATE, genereeritud üleandmine ja HOSTED_PORTAL säilivad
history/before-discovery-location-acceptance-20261209/ all. Allpool olevad
kehtivaks nimetatud vanad käsud on ajaloolised; praegune juhis on
CURRENT_STATE.json ja HOSTED_PORTAL.md.

---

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

## 08.12.2026 — Pildipäiste vastuvõtt ja teenuse kinnitamise järgmine samm

cd5de70 on vastu võetud: tegelik Maci raport, kogu 3148-failine Git-puu,
66/66 sihitud testi, värske build, handoff ja commit/push. Sõltumatu
vastuvõtt läbis 23/23 kontrolli; sama commit'i Ready / Production on
kasutaja kuvatõmmisel. Vana uuendajat ega selle SQL-i ei korratud.

Viimane kümne pildiga teenuse ajaraport lõppes published 56,1598 s.
Varasem katse oli 90,1694 s. Täielik kohaliku päise aeg oli 38,4892→0,927 s;
sisendmaht ja valmis piltide arv erinesid, mistõttu kogu kiirenemist ei
omistata isoleeritult ühele muudatusele. Piltide kinnitamise allesjäänud
33,6519 s on järgmise paranduse lähtepunkt.

Kasutaja kinnitas järgmise töö. Uus piiritletud pakett ühendab olemasoleva
SOURCE kinnitamise ja WEB töötlemisõiguse üheks service_role tehinguks.
Päris salvestatud baitide lugemine, pikkus/räsi, olemasolevad allfunktsioonid,
korduvkatse piirid ja üks korraga töötav native-protsessor säilivad.
Üks DB HTTP-päring jääb pildi kohta ära; tulevast sekundites võitu ei lubata.

Lõpliku paketi väljastamine nõuab rakenduse ja SQL-i sihitud kontrolle,
eraldatud PostgreSQLi tehingukatseid ning täpse lõpliku lähtepuuga värsket
build'i. Productioni muutus toimub kasutaja Maci kaitstud jooksuga:
täpne eelkontroll, maksimaalselt üks apply, eraldi readback, commit/push.
Vana päevik, püsivad piirid ja kolm eelmist seisufaili on säilitatud.

## 08.12.2026 — Töökaartide vastuvõtt ja teenuse pildipäiste lugemine

Kasutaja kiitis töökaartide profiilipildid heaks ning palus jätkata teenuse
lisamise kiirusega. Tegelik Maci raport kinnitab 4b95886: 11/11 testi,
üleandmine, build ja commit/push; 14 payload-faili ja kogu 3140-failine
Git-puu vastavad suletud paketile. 575 käsukirjet ning 21 sõltumatut
vastuvõtukontrolli läbisid. SQL-i rakendusi oli null. Ekraanipilt näitab
töökaartide pärisvaadet; see ei ole Verceli Ready / Production tõend.

Teenuse saadetud v2 ajaraport: published 90,1694 s, 10 pilti. Alguses oli
valmis 3, töös 1 ja ootel 6. Päise lugemise etapis kulus pärast algust
27,9009 s; see sisaldub ettevalmistuses. Kood luges iga väikese päisevälja
eraldi faililõiguna. Uus piiratud ettelugemine taaskasutab lähestikku
olevaid baite ühe faili piires. Senised 1 MiB loogilise lugemise ja 8192
segmendi piirid säilivad; ettelugemise lisabaite on kokku kuni 64 KiB.

Muudatus puudutab jagatud lugejat, mida kasutavad ka listing/message/profile
pildid. Nullnihkega puhvritulemused, EXIF-i käsitlus, animatsiooni tuvastus,
vigaste pikkuste tõrjumine ning katkestamine kuuluvad sihitud kontrolli.
Pildi retsepti ja kvaliteeti, serveri avaldamist ega SQL-i ei muudeta.
Mõõdetud telefonikiiruse võitu veel ei väideta; selle annab järgmine
tegelik ajaraport. Piltide kinnitamise kulu jääb järgmiseks uurimiskohaks.

Sihitud kontroll läbis 66/66 testi ja raamistik 47/47. Viie tegeliku Blob-i
võrdluses säilisid tulemuse baidid; JPEG-i lugemisi oli 25 asemel 1.

Paketi väljastamine nõuab täpse lähtepuuga seotud teste, üleandmist ja
värsket build'i. Päris Maci uuendajat siin ei käivitata. Eelmised kolm
seisufaili on säilitatud history/before-service-photo-header-reads-20261208-
4b95886/ all ning kõik 22 püsivat piiri ja varasem päevik säilivad.

## 08.12.2026 — Töökaartide avaldajapilt ja 9ac2226 vastuvõtt

Kasutaja määras järgmise töö: avaldaja profiilipilt töökaartidele, seejärel
kaaluda väikest pilti tavakuulutustel ja teenustel. Teostus kasutab
olemasolevat employer.logo_url välja ja ProfileAvatar-it: 40-piksline ring,
logo tervikuna, esitähe asendus ning üks link töö detaili. Ainult töökaart
annab uued valikulised lazy/async vihjed. Avalikku API-t ega SQL-i ei muudeta.

Maci valmis paigaldus 9ac2226 on vastu võetud: 86/86 testi, üleandmine,
build ja commit/push; 3133 failiga Git-puu vastab eelmise suletud paketi
lõppseisule. 594 käsukirje lõpetamine ja 3 runtime-vaatlust on kontrollitud.
SQL-i rakendusi 0. Kasutaja ekraanipildil sama commit Ready 34s/Production/main.
Varasemat paigaldust või kontrolle ei korratud. Täpne vastuvõtt on failis
service-photo-readiness-accepted-20261208.json.

Saadetud ajaraporti tegelik v2 parser kinnitas: published 90,1694 s, 10 pilti,
alguses valmis 3 / töös 1 / ootel 6. Päise lugemise etapp pärast algust 27,9009 s
on edasise teenuse jõudlusuuringu lähtekoht. Kattuvaid aegu ei liideta ning
seadet ega kiirusevõitu ei tuletata. Teenuse kiirustööd siin ei muudeta.

Töökaartide lõplik sihitud kontroll läbis 11/11 testi; raamistik 47/47
offline-kontrolli. Esialgne 10/11 tulemus leidis vanas vormi testiseadistuses
puuduva needsLocationReselection meetodi; puhta vormi stub täiendati ilma
rakendust või väiteid muutmata. Algne tõend säilib. Paketi väljastamine
nõuab veel täpse lähtekaardiga seotud handoff'i ja värsket build'i;
tulemused on proof/validation/ all.
See ettevalmistus ei käivita päris Maci uuendajat ega tee pilvekirjutusi.
Eelnevad kolm seisufaili on säilitatud history/before-job-publisher-avatar-
20261208-9ac2226/ all. Kõik 22 püsivat piiri ja varasem päevik säilivad.

## 07.12.2026 — Teenuse piltide valmidus ja eelvaated

Kasutaja lubas järgmise teenuse sammu ning määras sellele järgnevaks tööks
tavakuulutuste lisamisaja. Töökaartide väike avaldaja profiilipilt või
ettevõtte logo nime kõrval on eraldi hilisem ettepanek.

Kinnitatud alus on e6e1c38. Uus service_photo_readiness pakett on SQL-ita:
vaadeldakse valitud kohalike fotode seis enne Avalda capture/retry tegevust,
loetakse tegelikud ettevalmistuse/dekodeerimise/kodeerimise kutsed ning
eristatakse alguspiiri eelne ja järgne aeg. V2 raport säilitab v1 lugemise,
senise kogukestuse ja privaatsete andmeteta valikulise allalaadimise.
Taastamine ei mõtle välja algse valiku valmidust. Hilised callback’id ei
muuda lõpetatud raportit. Kohalik eelvaade saab lazy/async vihjed; sama Blob,
kvaliteet, üks kodeerimine, järjestikune järjekord ja täpne taastamine säilivad.

Lõplik sihitud kontroll: 86/86 testi seitsmest failist, kõik läbitud,
vahelejätmisi ega katkestusi pole. Täielik lähtekaart jäi testi jooksul samaks.
TypeScript noEmit läbis. Esimese lõppkatse kaks vana valiku-testikeskkonna
lünka parandati ilma rakenduse käitumist muutmata; vana tõend säilib.
Uuendaja offline-raamistik läbis 47/47 testi. Suletud paketi koostamine nõuab
eraldi edukat handoff’i ja värsket build’i ning kontrollib nende täpset
lähtekaarti, 27 artefakti ja 22 marsruuti. Tegelikud build’i tulemused on
paketi proof/validation/ all ja salvestuvad pärast tegeliku jooksu lõppu.

Uut Maci paigaldust, commit/push’i, SQL-i ega Productionit siin ei tehta.
Järgmine tegevus on üks kaitstud Maci käsk, selle jooksu raport, sama commit’i
Ready / Production ja üks uus telefonikatse koos v2 ajaraportiga. Mõõdetud
kiirusevõitu sellest sammust veel ei väideta.

Vastu võetud kohalik dokumentatsioon säilib kaustas
`docs/continuity/history/before-service-photo-readiness-20261207-e6e1c38/`.
Täielik varasem päevik säilib järgnevalt bait-baidilt.

## 07.12.2026 — e6e1c38 vastu võetud; kolm teenuse avaldamise mõõtmist

Maci pildi ühise lõppkinnituse jooks lõpetas kell 21:47:58 Tallinn. 36
kavandatud muudatust, 38/38 testi neljast failist, üleandmine ja Next.js
16.4.6 build läbisid. Täpne commit e6e1c386f17c6c5202d3a2fec0a24fc26e0196f9,
vanem cf2f72ba279fab35997d5cc89e71485adc6e6efd ja 3119 failiga puu
5afdbdd1cc2ac498bba843f2b17bae0f2080945c on sõltumatult kontrollitud.
Sama commit on kasutaja pildil Ready / Production. SQL-i ahelas on algne
preflight, sama alusega preapply, üks apply ja eraldi kinnitav readback.
Sisu, vanu funktsioone, sõltuvusi ja teenusepakkuja seadistust ei muudetud.

Kümne pildi teenuse kuvatõmmised kinnitavad kolm edukat salvestust:
telefon Garaaz 21:55 86,7045 s, arvuti Taivo Garaaz 22:04 46,3843 s ning
telefon Garaaz 22:16 56,4538 s. Viimase eel tegi kasutaja enda sõnul restardi.
Ettevalmistuse jääk on vastavalt 39,1266 / 0,0681 / 9,24 s, muud aega
47,5779 / 46,3162 / 47,2138 s. Telefoni 30,2507 s koguerinevusest langeb
29,8866 s arvutuslikult ettevalmistuse reale. Serveri summa on kõigis kolmes
umbes 36–37 s ja sisaldub brauseripäringutes. Põhjuslikku restardi või
versiooni kiiruseprotsenti ei omistata; sisendid ja valimise-aeg pole seotud.

Lähtekoodis on varajane ühekaupa ettevalmistus ja sama Blob-iga tulemuse
taaskasutus olemas; tavaline vormimuutus ei asenda elusaid Blob-objekte.
Valmis piltide loendur ei ole uute kodeerimiste loendur. Kõik originaalide
eelvaated laaditakse praegu kohe; selle tegelik ajakulu on mõõtmata.
Järgmine piiritletud töö on järjekorra valmidus ja kodeerimisetappide tõend
telefonis, võimaliku ekraanist väljas eelvaadete edasilükkamisega. Uut
rakendusmuudatust või paigalduspaketti selles vastuvõtus ei loodud.

Vastuvõtus paigaldajat, rakendusteste, build’i ega SQL-i ei korratud ning uut
commit/push’i ei tehtud. Kolm senist seisufaili on muutmata säilitatud
history/before-atomic-web-acceptance-20261207-e6e1c38/ all. Kõik 22 püsivat
piiri ja vana päevik jäävad alles. Täpsed raporti- ja pildiräsid, mõõtmiste
piirid ning sõltumatud kontrollid on atomic-web-finalization-accepted-20261207.json-is.

---

## 07.12.2026 — teenuse pildi ühise lõppkinnituse ettevalmistus

- Alus: vastu võetud cf2f72b, tegelik Maci raport, sama Ready / Production ja
  edukad kümne pildiga teenusekatsed telefonis ning arvutis.
- Teenus valib serveris uue atomic-v1 tee. Täielik GET/räsi kontroll säilib;
  kaks senist andmebaasifunktsiooni kutsutakse ühe lisava SECURITY INVOKER
  funktsiooni sees. Teise sammu keeldumine pöörab selle kutse esimese uue
  kinnituse tagasi. Teiste avaldamisliikide vaikimisi tee säilib.
- Sama katse, võtme, pildikoha, versiooni ja kviitungi kontroll ning vana
  verified-but-not-ready taastamine on kaetud. Tundmatu vastus ei ava uut
  PUT-i ega lülita automaatselt vanale kinnitusteele.
- 38/38 sihitud rakendustesti neljast failist, 30/30 kohaliku PostgreSQL 17.6
  kontrolli ja 12/12 SQL-kviitungi kontrolli läbisid. SQL-fixture kasutab
  sünteetilist Auth/Storage'i ja andmeid; pilve ei kasutatud.
- Sõltumatu ülevaatus leidis paigaldaja eelkontrolli ja muutmise vahelise
  lepingumuutuse võimaluse. Algse metaandmete räsi kontroll lisati muutmise
  tehingu sisse; native katse kontrollib keeldumist enne funktsiooni loomist.
- Uue ZIP-i sulgemine nõuab sama lähtepuu värsket build'i, genereeritud
  üleandmist ja paigaldaja offline-kontrolle. Tegelikud tulemused on paketi
  proof-kaustas; Maci/SQL-i/commit/push'i/Productioni uut sammu ei tehta siin.
- Kümne eduka pildi kohta kümme RPC-ringkäiku vähem on teostuse omadus,
  sekundites ajavõit on mõõtmata. web_read/web_finalize sisemine piir nihkub;
  võrdluseks kasutatakse kogukestust ja piltide kinnitamise terviketappi.
- Uus pakett: selqiro-pildi-lopukinnitus-20261207. Järgmine tegevus on selle
  üks Maci käsk, siis uus raport ja sama commit'i Ready / Production.
  Kontod, sisu, mustandid ja päevikud säilivad.

## 07.12.2026 — cf2f72b ja tegelikud teenuse avaldamise ajad vastu võetud

Maci ajastuspaketi jooks lõpetas kell 20:14:41 Tallinn: 32 kavandatud faili,
185/185 testi kümnest failist, üleandmine ja Next.js 16.4.6 build läbisid.
Commit/push cf2f72b vastab täielikule 3090 failiga puule
7280474a4a1a54fea17575b6d25ba0b15e036118. Sama Ready / Production on kinnitatud.
SQL-i, Storage’i struktuuri, keskkonda ega sõltuvusi selle paketiga ei muudetud.

Kasutaja kinnitas eduka avaldamise telefonis ja arvutis. Teenuse kümne pildi
ajavaated: Garaaz telefonis 81,6541 s; Taivo Garaaz arvutis 62,2494 s.
Piltide kinnitamine kestis 32,9552 / 36,8788 s; ettevalmistuse lõpetamine
25,6709 / 0,0637 s; lõplik avaldamine 0,797 / 0,7456 s. Mõlemas katses on
10 ettevalmistatud pilti, 10 saatmiskatset ja 22/22 serveriajaga päringut.
Kattuvaid etappe ei liideta. JSON-i baitide kogused ja telefoni maksimumid
puuduvad; samade sisendite või kontrollitud kiiruseparanduse väidet ei tehta.

Järgmine arendussamm on kohalik tõestus, et töödeldud pildi baitide kontrolli tulemuse ja valmisoleku kaks järjestikust andmebaasikinnitust saab koondada üheks serveri tehinguks. Säilivad täisbaitide lugemine ja räsi kontroll, omanik, katse, õigused, poliitika, versioonid ning sama katse taastamine. See vähendaks ühe eduka pildi kohta ühe päringuringi; tegelikku ajavõitu veel ei lubata. Muudatus jõuab paketti alles pärast kohaliku lepingu ja tõrgete kontrolli. Vastu võetud avaldamiskatseid selle kavandi jaoks ei korrata.

Vastuvõtus paigaldajat, rakendusteste, build’i ega SQL-i ei korratud; uusi
tootmiskirjutusi ega commit/push’i ei tehtud. Ainult vastuvõtudokumendid on
ette valmistatud järgmise sisulise sammu juurde. Kolm senist seisufaili on
säilitatud muutmata history/before-service-timing-acceptance-20261207-cf2f72b/
all. Täpsed raporti- ja pildiräsid, mõõtmiste piirid ning sõltumatud kontrollid
on service-timing-accepted-20261207.json-is.

---

## 07.12.2026 — teenuse avaldamise kohalik ajaraport ette valmistatud

25b6859 ja kaks järjestikust telefoni Garaaz töökuulutust on vastu võetud.
Järgmisena uuriti kümne pildiga teenuse umbes 90-sekundilist aega pärast Avalda
vajutamist. Senine piiratud mõõduajalugu ei anna kogu kümne pildi ja kohaliku
salvestuse/seansi jaotust. Staatiline serveripäringute loendus on audit, mitte
mõõdetud telefonilatentsus.

Üks aktiivse profiiliga seotud kontroller mõõdab teadlikku start/resume lõiku,
hoiab kümne pildi koondandmed ja kasutab olemasolevaid Server-Timing mõõte.
Lisatud on puudunud teenuse pildiseose, asukoha ja mahupiiri taastamise ajad.
Salvestamise ajad on suletud lisateabe all, piiratud JSON on kohaliku teadliku
allalaadimisega. Sisu, identifikaatoreid, asukohti, pilte ega URL-e ei koguta;
raport ei lähe päevikusse, andmebaasi ega automaatsesse võrguväljastusse.

Kontrolleri päeviku-, taastepiltide ja readback-vastutus eraldati väikestesse
moodulitesse, säilitades baidikinnitused, sama katse ja ühe PUT-i reegli.
Päris transpordiga sünteetiline katse leidis, et PrivateUploadErrori kadunud
avaldamisvastus ei jõudnud olemasoleva ühe seisukontrollini. Kitsas tüübi/koodi
klassifitseerimine taastab selle kontrolli ilma teist avaldamist või üleslaadimist
lisamata. Ajaandmete viga ei või muuta operatsiooni tulemust.

Ühine lõppkontroll läbis 185/185 testi kümnest failist, ilma tõrgete või
vahelejätmisteta; kogu lähtekaart enne/pärast on sama. Testide, genereeritud
üleandmise ja värske TypeScriptiga build’i tõendid on paki proof/validation osas.
Paigaldaja 38/38 kontrolli ja sõltumatu raamistikukontroll on läbitud. Pakett
selqiro-teenuse-avaldamise-ajastus-20261207 on rakenduse/docs/testide muudatus;
SQL-i, Storage’i struktuuri, keskkonda ega sõltuvusi ei muudeta. Uue paketi
Maci rakendus, commit/push, Vercel ja päris telefoni ajaraport on veel ootel.
Kohalik interaktiivne brauserikäivitus on keskkonnapiirangu tõttu kinnitamata.
Arhitektuur: docs/architecture/service-publication-timing-20261207.md.

---

## 07.12.2026 — 25b6859 tootmises; kaks telefoni töökuulutust vastu võetud

Tegelik r2 paigaldusraport lõpetas kell 19:10:04 Tallinn: 31 pakifaili,
72/72 rakendustesti, handoff ja Next.js 16.4.6 build läbisid; üks SQL-apply
ning eraldi järel-lugemine kinnitasid uue lugemisfunktsiooni. Commit/push
25b6859 vastab 3072 failiga puule 2e1df9f6a8cbfc8f2852fd9b6fa597e9e5e287e7.
Kolm lõpu remote-main vaatlust ja sama Ready / Production on vastu võetud.

Kasutaja kinnitas telefonis Garaaz esimese töö avaldamist pärast riigi/linna
uuesti valikut, järgmise vormi asukoha eeltäidet ning teise töö avaldamist.
Avalikus loendis on Garaaz / Test töö 2 ja vaja garaaž puhtaks teha, Paide.
Töö avaldamise taastamine ja järjestikune lisamine on selles kasutuskäigus vastu
võetud. Täpsed raporti- ja pildiräsid on job-publication-accepted-20261207.json-is.

Vastuvõtus paigaldajat, teste, build’i ega SQL-i ei korratud. Uut Maci või pilve
kirjutust, commit’i ega deployment’i ei tehtud. Dokumentatsioon valmistati ette
eraldi töökaustas järgmise sisulise sammu juurde. Teenuse kümne pildi ligikaudu
90-sekundilise avaldamisaja etappide audit on järgmine põhjendatud töö; edukaid
kuulutuskatseid ei korrata ilma konkreetse uue mõõtmisvajaduseta.

---

## 07.12.2026 — hilisem telefonitõend kinnitab aegunud kohavaliku; lõplik r2

Garaaz profiili 18:42–18:43 kuvatõmmised näitavad sõnaselget kohavaliku
kinnituse aegumise teadet. Paide roheline valik, tekst ja nõusolek säilivad;
tavaline avaldamisnupp on vormi lõpus, teade vormi kohal. See kinnitab juba
taastatud ja testitud `selectionExpired` kasutusvea. Serverikviitungit ega
edukat avaldamist kuvatõmmisest ei järeldata.

Lõplik r2 täpsustab seisukirjet ja juhendit: „Vali asukoht uuesti” avab sama
koha otsingu, kasutaja valib Paide uuesti ning jätkab sama täidetud vormiga.
Rakenduse, SQL-i ja paigaldaja runtime’i kood ei muutu. Säilivad täpsed läbitud
72 rakendustesti, 49 PostgreSQL-katset, 12 kviitungikontrolli ja 55 paigaldaja
kontrolli; neid hilise pildi tõttu ei korrata. Uuendatud dokumentidega täielik
lähtepuu seotakse ühe uue build’i ja üleandmiskontrolliga. Varasem suletud ZIP
ja selle tõendid säilivad muutmata. Maci/SQL-i rakendus ning deployment on veel
ootel; järgmine käsk on HOSTED_PORTAL.md r2 käsk.

---

## 07.12.2026 — bfbdead vastu võetud; töövormi lugemislukk ja avaldamistagasiside

Vastu on võetud teenuse fotode ja töövormi paketi tegelik raport (SHA-256
`e83f681fc14a3ce696a40d3848906da329bdc2190ba65f7d13bc93270a4d4354`),
`bfbdead` 3052 failiga Git-puu ning matching Ready / Production. Raport kinnitab
184/184 testi, handoff’i, build’i ning commit/push’i. SQL-i ega Storage’i
selles jooksus ei muudetud.

Kasutaja uus telefonikatse Garaaz profiiliga kinnitab töövormi mustandi
säilimise pärast taaslaadimist. Vormiavamine andis poliitikate lugemisel
`lock_not_available / 500`; käsitsi kordus avas vormi. Avaldamise nupp tundus
reageerimatu ja lõpptulemus jäi ebaselgeks. Teenuse kümne pildi avaldamine
õnnestus umbes 1:30 jooksul pärast Avalda vajutamist; kontrollitud kiiruse
võrdlust ei väideta.

Ette on valmistatud üks kitsas uus poliitikate lugemise SQL-parandus ja
avalduse tagasiside paigutus nupu juurde. Kirjutamise kontrollid, olemasolevad
kviitungid, mustand ja sama katse taastamine säilivad. Täpne uus kontrolli- ning
paigaldusseis on CURRENT_STATE.json-is ja uue paketi tõendites. Maci/SQL-i
rakendust, uut commit/push’i ega deployment’i ettevalmistusest ei järeldata.

SQL-i lõplik 49/49 PostgreSQL-katse ja 12/12 kviitungikontroll läbisid.
Rakenduse lõppkontroll hõlmab 72 testi viiest failist. Vana valuutakatse
React-fixture kohandati juba laetud mustandi sõltuvuspiiriga; selle kontrollväiteid
ei eemaldatud. Väljastuse täpsed testid/build ja sõltumatu ülevaatus on seotud
uue paketi räsidega.

---

<!-- SELQIRO_SERVICE_PHOTOS_JOB_FORM_PREPARED_20261207 -->
## 07.12.2026 — cf059d4 vastu võetud; teenuse fotod ja töövormi lugemine

Tegelik jätkamisraport kinnitab varasemate 286 testi ja üleandmise tõendi
säilimise, ühe värske build’i ning puhta commit/push’i `cf059d4` peale.
3042 allikat, täpne 43 faili muudatus ja commit’i puu on sõltumatult võrreldud.
Kasutaja matching Ready / Production ning teenuse 10 pildi + järgmise vormi
ja töö avaldamise + järgmise vormi tulemus on vastu võetud.

Töö esimene avamine vajas „Proovi uuesti”. Teenuse umbes kaks minutit kulusid
kasutaja täpsustusel pärast „Avalda” vajutamist. Uus kitsas muudatus kasutab
teenuse fotode jaoks tavakuulutuse varajast piiratud ettevalmistusjärjekorda
ning lisab töö rubriikide ajutise lugemise taastumise, lõpliku ooteaja ja
suletud ohutu vealisateabe. Algse tõrke täpset põhjust ega uut telefoni
kogukiirust ei väideta. Originaalid, mustandid ja samade katsete taastamine
säilivad; SQL-i ja Storage’i õigusi ei muudeta.

Uue paketi testide/build’i täpne tõend on tarne `proof/validation` all.
Maci/commit-push/Production tulemus on selle uue paketi järel veel ootel.
Praegune üks käsk on `docs/continuity/HOSTED_PORTAL.md`-s; vanu lõpetatud
paigaldajaid, SQL-i ja tavakuulutuse vastuvõetud katset ei korrata.

---

<!-- SELQIRO_PUBLICATION_RECOVERY_PREPARED_20261206 -->
## 06.12.2026 — automaatse kontrolli paigaldus vastu võetud; telefoni takerdumise taastamine

`be6a964` on vastu võetud Maci raporti, täpse 2914-failise lähtepuu, 100 testi,
värske build’i ning sama commit’i Ready / Production kuvatõmmisega. Automaatne
kontroll käivitub, kuid telefonis Garaaz katse jäi tulemust kontrollima ega ilmu
loenditesse. Töölaual üks kuulutus avaldus vaatamata kinnituse/identiteedi
lugemise veale. Kasutaja pole telefoni katset katkestanud.

Kohalikult kinnitati SDK autentimise oote tõttu alles jääv avaldamislukk ja
kolme kindla ettevalmistuse mahu-/katsete keeldumise kadumine. Uus kandidaat
vabastab katkestatud lugemise luku, piirab käsitsi kontrolli, säilitab täpse
keeldumise põhjuse ja peatab keeldutud identiteedi käsud. Päis eristab
laadimisviga puuduvast valikust ning pakub ainult lugemise kordust. Täpne
avaldamise kviitung jääb tühistamise võidujooksus ülimuslikuks; vastuoluline
vastus ei ava päeviku tühjendamist.

Uus Tõrkeinfo sisaldab ainult piiratud koodi/etappi/HTTP-staatust. Vanast
päevikust ei leiutata puuduvat algset sisendit ja puuduva serveriseisu põhjal
katset automaatselt ei katkestata. Täpne telefoni põhjus on veel kinnitamata.
Sihitud katsed, värske build ja pakendi kontroll on kontrollaruandes.

Kehtiv juhis: `docs/continuity/HOSTED_PORTAL.md`. Uus pakett on
`selqiro-avaldamise-taastamise-parandus-20261206`; vana paigaldust ei korrata.
Eelmised kolm seisudokumenti säilivad täpselt
`before-publication-recovery-20261206-be6a964/` ajalookataloogis.

---

<!-- SELQIRO_PUBLICATION_RETURN_PREPARED_20261206 -->
## 06.12.2026 — valuuta paigaldus vastu võetud; avaldamise tulemuse automaatne taastamine

`9f6733af9dadef6391b93c86210e63f9cc799083` on vastu võetud viimase Maci raporti,
seotud 2906-failise lähtepuu, ühe nelja funktsiooni SQL-tehingu sõltumatu
järelkontrolli ning kasutaja sama commit’i Ready / Production kuvatõmmisega.
Müük → tasuta üleandmine → rent säilitas EUR-i. Kohe Lisa järgmine vajutamisel
avaneb puhas vorm ja see säilib ka lehelt lahkumisel.

Kasutaja teatas, et enne Lisa järgmine vajutamist avalikku loendisse minnes ja
vormile naastes nõudis juba avaldatud kuulutus käsitsi tulemuse kontrolli.
Senine hook tegi ühe automaatse inspect-lugemise; ajutine tõrge jättis selle
teekonna ebakindlaks. Täpset algset HTTP-tõrget pole saadetud tõendites.

Uus kandidaat lisab eraldi ainult lugemise taastamistee: kuni kaks katset
ühise ligikaudu 8-sekundilise piiri sees, ajutise tõrke järel 250 ms paus.
Konto, identiteedi, põlvkonna ja sama päeviku kontroll säilivad. Avatud katset
saab teadlikult jätkata; kinnitatud avaldamine näitab kuulutuse linki ja Lisa
järgmine nuppu. Automaatne taastamine ei avalda ega saada pilte uuesti.

Uus paigaldaja on ainult lähtekoodi jaoks. Sihitud katsete, tööüleandmise,
täieliku build’i ja pakendi kontrolli täpsed tulemused on kontrollaruandes.
Maci paigaldus ning selle uue commit’i tootmise kasutuskatse vajavad oma raportit.
Kehtiv juhis: `docs/continuity/HOSTED_PORTAL.md`. Eelmised kolm seisudokumenti
säilivad muutmata `before-publication-return-20261206-9f6733a/` ajalookataloogis.

---

<!-- SELQIRO_PUBLIC_MEDIA_LOADING_READY_20261204 -->
## 04.12.2026 — kümne fotoga teenus avaldatud; avaliku galerii laadimisparandus valmis paigaldamiseks

`7a716cfd3bb92404c3e5cd4c322a15fb9abed8e3` paigaldus on viimase Maci raporti ja Ready / Production kuvatõmmisega kinnitatud. Kasutaja kustutas poolelioleva vormi andmed ning avaldas Milline Vedu teenuse kümne fotoga. See on konkreetse avaldamise edu; anonüümseid vanu kontoridu ei seostata profiilinimedega ning vana ruumivabanemise täpset põhjust ei järeldata.

Avalikus brauseris kordus puuduvate pisipiltide viga: teine suur foto avanes, kuid selle pisipilt jäi numbriks. Lähtekoodis jäi pisipildi veaseis suure foto edust sõltumatuks ning pisipildid küsisid täissuurusega WEB-faile. Parandus lisab eraldi pisipildi oleku ja piiratud taastumise, fikseeritud 256/768 px variandid ning ühise kolme taustalaadimise piiri. Valitud suur pilt ja suurendus ei oota taustajärjekorda. Värske nähtavuse/seose kontroll ning no-store säilivad igal vastusel; SQL-i, sõltuvusi ja Storage-faile ei muudeta.

Eelmise vestluse pooleliolev töö taastati bait-baidilt. Säilitatud 22 galerii-, 7 kaardi- ja 13 serverikatset on läbitud, täielik Next 16.4.6 build samuti. Kõik 1087 build’i sisendräsi kontrolliti uues vestluses üle. Ka kõik 2775 alusfaili taastati GitHubi ja vastuvõetud inventuuriga kattuvate räsidena; puudunud 139 faili lisati olemasolevaid muutmata. Läbitud rakenduskatseid ega build’i ei korratud. Parandatud versiooni päris brauserikatse jäi keskkonnatõkke taha (puuduv kohalik brauseribinaar ja pilvebrauserile ligipääsmatu kohalik testserver); brauserijuhtumeid on 0, mitte PASS.

Uus paigalduskandidaat on `selqiro-avalikud-pildid-20261204.zip`. Maci paigaldus, uus commit/push ja deployment on veel tegemata. Järgmine tegevus on täpne paigalduskäsk `docs/continuity/HOSTED_PORTAL.md` järgi, seejärel olemasoleva teenuse kõigi kümne pisipildi, noolte ja suurenduse kontroll uuel Ready / Production versioonil. Tänane tööjärg on `CURRENT_STATE.json`-is; eelnevate failide vanad käsud säilivad arhiivis.

---

<!-- SELQIRO_PROFILE_LOCATION_PREPARED_20261127 -->
## 27.11.2026 — asukoha metaandmed vastu võetud; profiili kohavalik ette valmistatud

Tööotsingu `7c53643` on vastu võetud. ASUKOHT-1 metaandmete 13:38:52 raport
läbis 582 kooskõlakontrolli. Üks praegune töö on ühine riigi/kohavalik ja
aktiivse profiili põhiasukoha salvestamine. Lähimad-enne otsing järgneb hiljem.

Uus teostus kasutab kohalikku 249 riigi loendit, riigiga piiratud Geoapify
serveripäringut ning ühte olemasoleva profiilivormi salvestamist. Uus v2
ümbris kontrollib kontot, omanikku, aktiivset profiili ja revisjoni; tekst
ning kinnitatud asula/piirkonna punkt salvestuvad ühes andmebaasitehingus.
Vanu pakkumisi ei täideta ja PostGIS-i selles etapis ei paigaldata.

70 rakenduse testi, range TypeScript, värske build, 23 PostgreSQL native
juhtumit, 6 parserikontrolli ning 45 uuendaja sünteetilist kontrolli läbisid.
Päris brauserijuhtumeid 0: Chromiumi binaar puudus. Päris Geoapify vastused,
kasutaja Maci käik ning uue commiti tootmise tulemus on veel kontrollimata.

Kasutuselevõtt: serveri GEOAPIFY_API_KEY Vercelis, uus
selqiro-profiili-asukoht-20261127 uuendaja, uus JSON-raport ning sama commiti
Ready / Production ja profiili kasutuskatse. Üks kehtiv juhis on
`docs/continuity/HOSTED_PORTAL.md`; täpne teostus
`docs/architecture/profile-location-v1-20261127.md`.

Pärast ASUKOHT-1 vastuvõttu: ASUKOHT-2 uute pakkumiste koht ja eeltäide,
ASUKOHT-3 riigipiiriga kaugusjärjestus, ASUKOHT-4 ajutine teenusekoht.
Konto kustutamise tervik on pooleli ja pausil. Allpool säilivad varasemad
päevikukirjed ajaloona; nende NEXT/CURRENT käske ei korrata.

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

# 13.11.2026 — taastaja 14:16 raporti ülevaatus

Ülevaatus on eraldi failipakis, mitte Maci hoidlasse kantud muudatus.
Uus raport fe924a… seob e0b755… manifesti ja vana 4df… katse.
Kõik 122 preimage'i ning 1607 indexikirjet vastavad 955c935 alusele.
Apply lõpetas 80,614 sekundil exit 1; 180 s piir ei täitunud. Eraldi verify
õnnestus 18,934 sekundiga ja andis absent, 16/16 true ning muutmata invariandid.
Source/build/commit/push etapini ei jõutud. Kadunud 207 B stdout'i tõttu
puudub täpne veapõhjus; stderr-only SQLSTATE lugeja ei säilitanud stdout-viga.
Järgmine samm on olemasoleva Postgres-veakirje lugemine täpse ajavahemikuga.
Väljastatud pakke, allikaid, SQL-i ega kasutaja päevikuid ei muudetud.

## Varasem päevik säilib allpool bait-baidilt

<!-- SELQIRO_PROVIDER_CONTROLS_RECOVERY_PREPARED_20261113 -->
## 13.11.2026 — värske absent-tõend ja eraldi kontrollitud jätk

Taastaja sihitud kontrollid: 14 transpordi + 18 päeviku/olekumasina + 8 töövoo/katkestuse katset, kokku 40/40 PASS. Uuendaja lõpliku manifesti tarnevoo tõend väljastatakse paki kontrollid/ kaustas; Maci/pilve tulemust see ei asenda.

Maci teise raporti SHA256 on
4df69e2947e853371aaed548c70571c254e28b226552d9eb2d49e80139ad4a5a.
Vana päevik säilitas esimesed viis käsku ja lisas kaks repository_read'i
ning ühe eduka preflight'i: absent, kõik 16 kaitset olid tõesed, samad invariandid.
Peatumine SQL_PREVIOUS_ATTEMPT_NEEDS_REVIEW oli oodatud korduskatse tõke.
Portaali lähtefailid, build, staging, commit ja push ei alanud.

Uus eraldi jätkupakk kasutab oma format/release/päevikut ning täpset seost
selle vana raportiga. Algne journal/intent jääb baitide kaupa muutmata ja
selle olemasolevat lukku hoitakse kogu uue jooksu jooksul. Värske kontroll
lubab kuni ühe uue apply-katse; tundmatut tulemust automaatselt ei korrata.

Runtime, 24h leping, SQL, õigused ja testiallikad ei muutu. Muutmata SQL-i
luku all tehtav lugemine katab vahepeal valmis saanud vana katse. CLI väline
read/apply piir on eksplitsiitselt 90 s / 180 s; serveri 20 s / 45 s / luku 3 s jäävad.
Uus transport lisab kestuse, etapi ja ohutu veakoodi. See ei väida algpõhjuse
lõplikku tuvastamist. Sihitud uued kontrollid on paki kontrollid/ kaustas;
varasemaid lõppenud rakenduse/SQL-teste ei korrata.

Üks järgmine käsk on docs/continuity/HOSTED_PORTAL.md-s. Jätkupakk on siin
ette valmistatud; Maci käivitust, uut DB tulemust, commit/push'i ega uut
Verceli valmimist veel ei ole. Allolev algne ettevalmistus säilib ajaloona.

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

<!-- SELQIRO_SERVICE_CATEGORIES_PREPARED_20261111 -->
## 11.11.2026 — teenuste poe rubriigid ja sisuga avalikud filtrid ette valmistatud

Uus samm ühendab olemasoleva teenuse kanoonilise UUID enda poe rubriikidega.
Eraldi salvestus hoiab põhivormi ja fotode poolelioleva töö alles. Lisanduvad
omaniku RPC-d kontrollivad salvestatud aktiivset identiteeti ja kogu
rubriigikomplekti; otsetabeli kirjutust API rollidele ei avata.

Avaliku profiili teenuste ja tava-/hobusekuulutuste filtris on ainult vastava
vaatajale nähtava sisuga rubriigid ja vajalikud ülemrubriigid. Omanikule
säilivad kõik rubriigid. Teenuste päris leheküljed asendavad 80-kirje
tehnilise nähtavuspiiri; uut konto limiiti ei lisata. Tagasitee säilitab
rubriigi, avatud haru, lehekülje ja kerimiskoha. Ajutise omaniku lugimistõrke
ning teadmata salvestuse mustand säilib, konto/identiteedi vahetus sulgeb
vana ulatuse ja hilise vastuse.

Kontrollid: SQL runtime 28/28, paigaldus/drift/rollback 41/41, teenuse
ReactDOM/API 12/12, jagatud mooduli hobuseregressioon 11/11, tagasitee 12/12,
lõppbuild 48.235 s / 637 sisendit / drift 0, Chromium 153 pärast build’i
6/6 English/Eesti desktop/mobiil. Uuendaja aluse raport 9/9 ja SQL-adapter
13/13. Täpse lõppmanifesti tarnekäik on paki `kontrollid/final-flow.json`-is;
selle SQL/build on sünteetilised. Brauserifixtuuri varasemad ebaõnnestunud
eeldused ja logid säilivad; lõppbuild’i järel rakenduskood ei muutunud.

11.11 tooteotsused talletati eraldi: teenus üks aasta, töökuulutus üks kuu,
ettevõtte töökuulutus alguses avalikul profiilil/otseviitel; üldine tööotsing
avaneb hiljem. Ajutine 7-päevane vaatajapoolne pakkuja peitmine on soovitus
eraldi otsingueelistusena. Nende järgmiste etappide koodi see pakk ei lisa.

Viimane tegelik Maci alus on vastu võetud d5e77e9. Uue sammu Maci paigaldus,
pilve-SQL, commit/push, Vercel ja kasutajavastuvõtt on veel kinnitamata.
Pakk sisaldab ka eelmise hobuste vastuvõtu dokumentide kontrollitud delta.
Uuendaja näitab vea korral jooksu täpset `SAADA SEE FAIL` JSON-i ning valib
selle Finderis. Vanu pakke, raporteid ja kasutajasisu ei muudeta/kustutata.

Täpne jätk: `continuity/CURRENT_STATE.json` → sellest genereeritud üleandmine
→ `continuity/HOSTED_PORTAL.md`. Teostus ja tõendid:
`continuity/SERVICE_STORE_CATEGORIES_20261111.md`. Tulevased tooteotsused:
`architecture/public-discovery-controls-v1.md`.

---

<!-- SELQIRO_STORE_CATEGORY_ASSIGNMENT_ACCEPTED_20261110 -->
## 10.11.2026 — poerubriikide seostamine kasutaja poolt vastu võetud

Kasutaja kinnitas olemasolevate oma rubriikide valiku salvestamist ja tulemuse
nähtavust avaliku profiili rubriigifiltris. Valikute eemaldamise järel jäi
kuulutus alles. Viis kuvatõmmist toetavad selle kasutustee vastuvõttu.
Kustutamise kinnitus puudutab siin kuulutuse rubriigiseoseid; rubriigikirjete
endi kustutamist ega kogu rubriigihaldust sellest ei järeldata.

Selle teatega ei lisandunud uue commit'i räsi, terminali eduraportit ega Verceli
Ready/deployment'i identiteeti. Kasutaja nähtav vastuvõtt on kinnitatud.
Väljastatud pakki, selle kontrolltõendeid ja külmutatud lähtekoopiat ei muudeta.
Build'i, paigaldust, pilvetoiminguid ega vastu võetud katset ei korratud.

Uuendatud seisukiri ja sellest genereeritud üleandmine on eraldi dokumentide
koopia. Maci/GitHubi neid selle salvestusega ei rakendatud; delta tuleb kaasa
võtta järgmise sisulise tarnega. Olemasolevate rubriikide loomise, ümbernimetamise
ja eemaldamise haldus ning vana otsetabeli kirjutusõiguse piir jäävad eraldi
arenduseks. Järgmine soovitatud haldussamm pole käesolevaga alanud.

Allpool olevad varasemad ettevalmistuse märked ja käsud on ajalugu.
Praegune seis ja üks järgmine suund on CURRENT_STATE.json-is; vana paigaldaja
korduskäivitamist ei nõuta. Vastuvõtu täpne tõendipiir on eraldi ACCEPTANCE.json-is.

<!-- SELQIRO_STORE_CATEGORY_ASSIGNMENT_PREPARED_20261110 -->
## 2026-11-10 — poerubriikide valik praeguses kuulutuse muutmisvaates

Ette valmistatud on nelja väikese mooduliga, kasutaja/identiteedi/kuulutusega
seotud kaart. Olemasolev valija ja atomaarne `set_my_listing_store_categories_v2`
RPC jäävad kasutusse. Päringud kasutavad fikseeritud tokenit; täpne kviitung,
ühe tegevuse lukk ja vana konteksti tõkked kaitsevad salvestust. Ebaselge tulemuse
järel nõutakse uut lugemist. Rubriigiseos ei salvesta teksti, hinda ega fotosid.

Olemasolevaid rubriike saab valida; integreeritud Minu ala peidetud CRUD jääb
selles sammus avamata. Tühi seis ei suuna peidetud ankrule. Avalik alampuufilter
on olemas; hobuste ja teenuste rubriigiseost ei lisata. Vana otsetabeli RLS-i
laiemat piiri ei esitata parandatuna.

SQL-fixtuur 19/19 PASS (PGlite/WASM, sünteetiline Auth), API/ReactDOM 13/13 PASS,
värske Next webpack build PASS (600 muutumatut sisendit) ning Chromium 4/4 PASS
(English/Eesti, 390/1365 px). Rubriigi salvestamisel säilis sama teksti/hinna
mustand ja input-DOM; console.error/warning/pageerror/välisvõrgupäringuid 0.
Brauseri esmane rakise viga lahendati enne päris brauserijooksu. Uuendaja
esmane helperi proof on 10/10; täpselt väljastatud manifesti helperi ja päris
ajutise Giti tarne tõendid on pakis `kontrollid`. Täpsed failid ja piirid:
`continuity/STORE_CATEGORIES_20261110.md`. Uus tarne on ilma SQL/CLI/Storage'i
toiminguteta. Maci rakendus, uus commit/push, Ready ja rubriigi kasutuskatse on
eraldi kinnitamata. Varasem `429ace2`/`26e468e` Ready ja Tagasi vastuvõtt säilivad.

<!-- SELQIRO_SERVICE_NAVIGATION_ACCEPTED_20261109 -->
## 2026-11-09 — teenuste tagasitee tootmises vastu võetud

Kasutaja kinnitas: „korras nüüd läheb mõlemas kohas tagasi samasse kohta”.
Vastu on võetud teenuse detailist Browser Back nii avalikule profiilile kui
ka avalikku teenuseloendisse. 21:31:20 nimega Verceli kuvatõmmisel on
`429ace2` / `Restore service list on browser back` / `main` / Ready / Production.
Varasem foto/profiiliparandus `26e468e` on samuti Ready / Production nähtav.

Täielikku commit-räsi, Maci eduraportit ega värsket tööpuud/indexit ei antud;
neid ei oletata. Paigaldajat, build'i, teste ega deployd ei korratud.
Käesolev eraldi dokumentide üleandmine sisaldab uut seisukirjet ja sellest
loodud handoff'i; Maci/GitHubi dokumente pole selle salvestusega muudetud.
Väljastatud ZIP-id ja senised päevikud säilivad muutmata.

<!-- SELQIRO_SERVICE_NAVIGATION_ACCEPTANCE_20261109 -->
## 2026-11-09 — teenuste fotod/järjestus vastu võetud; tagasitee parandus valmis lähtekoodis

Kasutaja kinnitas teenuse piltide salvestamise ning uusima teenuse esimese koha
Minu alas ja avalikul profiilil. Hobuse profiililt ning tavakuulutuse avalikust
loendist tagasitee on samuti vastu võetud. Teenuse detailist naastes kadusid
aga profiili/loendi asukoht, laiendus ja otsinguseis; kaks viga korrati vanas
r2 allikas päris brauseris.

Valmis eraldi väike service-navigation moodul, ajalookirjega seotud lähtekoht,
URL-is filtrid, värskete tulemuste piiratud taastamine ja kaardi nähtava koha
joondamine. Sama lähtepunkt säilib korduva Back–Forward–Back puhul; nähtav
back-link arvestab profiilist tulekut. Loendi hiline kasv ja profiilis
teenuse/kuulutuse vahetamine on sihitult kaetud. Pikk kirjeldus jäi detailis
tervikuna loetavaks; kaartide kahe rea reeglit ei muudetud.

Värske Next tootmiskooste PASS (596 sisendit, drift 0), TypeScript PASS,
sihitud lint 0 viga, kontekst/filtrid 12/12 ja Chromiumi kasutusteed 13/13 PASS.
Uuendaja varasema r2 tõendi sidumine ning DB-ta veatee: 8/8 PASS. API/auth ja
Next Link/router piirid on brauserifixtuuris sünteetilised. Lõppmanifesti
päris ajutise Giti tarnekäigu tõend on välise paki kontrollid-kaustas.

Uus source-only pakett seob tegeliku r2 commit'i olemasoleva privaatraporti ja
Giti täieliku puuga; selle uut räsi ei oletata. SQL-i, Storage'i ega teenuste
uuesti ühendamist selles sammus ei ole. Olemasolevad päevikud ja väljastatud
r2 pakk säilivad. Maci kirjutus, commit/push, Verceli Ready ja kasutaja kaks
teenuse tagasiteekatset on veel kinnitamata.

Üks seis: CURRENT_STATE.json. Üks käsk: HOSTED_PORTAL.md. Detailne tõendipiir:
SERVICE_RETURN_NAVIGATION_20261109.md ja service-return-navigation-v1.md.

<!-- SELQIRO_SERVICE_PROFILE_RECONSTRUCTED_R2_20261109 -->
## 2026-11-09 — lugemisraport vastu võetud ja täpne r2 kontrollalus taastatud

- Kell 19:33:50–19:33:54 Europe/Tallinn lõpetatud diagnostika on vastu võetud.
  Kõik 1326 indexikirjet vastavad b05ed30 alusele; enne/pärast allikas muutumatu.
  Eelkontroll kattub esimese peatusega. Koguti kahe tabeli tehniline kirjeldus,
  portaali/andmebaasi/Storage’i ega Git-kirjutusi ei tehtud.
- Kogu metadata ainus struktuurierinevus oli nime CHECK-i pesastatud AND-kuju.
  Selle täpne allikas on vana BETWEEN deklaratsioon. Lisaks taastati fixture’is
  kaks algallikas säilinud PUBLIC EXECUTE õigust. Tootmise piiranguid/õigusi ei muudeta.
- Parandatud fixture annab tegeliku sõltuvusräsi d42b8615… täpselt. Eelmise
  tegeliku r2 invariantide sisenditega taastub kogu vana STOP-eelkontroll.
  Guard’e ei nõrgendata ega tundmatuid räsi ei lubata.
- Rakenduse 557 build’i sisendit ning kolm runtime-SQL-i lähtefaili on sama
  testitud parandusega bait-baidilt identsed. Varasemaid laiu kasutusjuhtude
  teste ei korratud. Täieliku algoleku taastamine PASS; 20 sihitud SQL-kaitse
  ja 10 raporti-veatee integratsioonikatset PASS, tõendid r2 pakis eraldi.
- Kasutaja soovitud raportivoog töötas diagnostikas: täpne Downloads-fail jõudis
  vestlusse, terminalis oli SAADA SEE FAIL ja Finderi valimise käsk. Uue r2
  uuendaja veatee kasutab sama privaatset unikaalset koopiat ning selget fallback’i.
- Üks CURRENT_STATE, sellest genereeritud üleandmine ja HOSTED_PORTAL on
  ajakohastatud. Vana pakett ning päevikud säilivad. Uus r2 Maci paigaldus,
  commit/push, Verceli Ready ja kitsas foto/profiili vastuvõtt on veel ees.
  Allpool olevad diagnostikat ootavad ja esimese paki NEXT-kirjed on ajalugu.

---

<!-- SELQIRO_PROFILE_STRUCTURE_DIAGNOSTIC_20261109 -->
## 2026-11-09 — tegelik peatuse raport ja automaatne raporti leidmine

- Tegelik STOP-raport kinnitas muutmata b05ed30 aluse, 1326 faili ning selle,
  et andmebaasimuudatused, lähtefailide kirjutused, build ja Git-kirjutused ei alanud.
- Ainult profiili sõltuvuskontroll erines. Fixture’i kaks ekslikku PUBLIC EXECUTE
  eemaldamist on algallikaga tõendatud. Kahe tabeli struktuuriräsi erinevus jääb
  tuvastamiseks; tundmatuid räsi ei lubatud ja tootmise õigusi ei muudeta.
- Valmis üks ainult lugev kataloogipäring ja piiratud diagnostika; see tagastab
  ainult vajalikud kaks tabelikirjeldust. Maci tulemus on veel ootel.
- Kasutaja soovil saab raport arusaadava nime Downloads-kaustas ja sama fail
  valitakse Finderis. Terminalis on SAADA SEE FAIL täpne tee. Helperi 11 katset
  läbisid; uue diagnostika 10 integratsioonikatset läbisid samuti. DB/Finder
  olid selles tarnekatses asendatud; päris Finder kinnitub Maci käigus.
- Püsiv tööreegel on docs/03_AI_RULES.md-s. Praegune üks käsk on
  continuity/HOSTED_PORTAL.md-s. Väljastatud vanu pakke ja päevikuid ei muudeta.

---

<!-- SELQIRO_SERVICE_PROFILE_PREFLIGHT_STOP_20261109 -->
## 2026-11-09 — teenuste fotoparanduse eelkontroll peatus Macis

Kasutaja kuvatõmmis näitab väljalaske `0cf78dad191f17bdc73876649470ce1d269e2631356f7090f45daa64d9a366ab`
peatust `DATABASE_PRECONDITIONS_NOT_MATCHED`. Täpne uuendaja kontrolliti üle:
see koht eelneb SQL-i rakendamisele ja portaali lähtefailide/build’i/Giti
muudatustele. Olemasolev report on salvestatud, kuid selle sisu pole veel
saadud. Põhjuseks olnud täpset kataloogi/õiguste/konteksti erinevust ei oletata.

Üks järgmine tegevus on olemasoleva result.json koopia saamine; juhis on
continuity/HOSTED_PORTAL.md-s. Uuendajat ega vanu teste ei korrata. Väljastatud
ZIP-i, manifesti, payload’i ja päevikuid ei muudeta. See märkus uuendab ainult
assistendi ettevalmistatud tööseisu dokumente; Maci kirjutust ei tehtud.

---

<!-- SELQIRO_SERVICE_PROFILE_POLISH_20261109 -->
## 2026-11-09 — teenuste r2 vastu võetud, fotovalik ja profiili loendid

- Kasutaja r2 eduraport kinnitab `b05ed3047a25bc1504403ec70e98ae0ff7757bec`,
  andmebaasi, build’i ja push’i. Täpne sama commit’i Ready jäi raportis kontrollimata.
  Teenuste teksti ja olekute kasutuskatse ning varasem hobuse vastuvõtt säilivad.
- Fotovaliku põhjus taastati: faili valimise akna järel pehme omaniku kontroll
  keelas ajutiselt vormi ja jättis valitud faili kõrvale. Uus parandus säilitab
  kohaliku valiku; päris identiteedimuutus ja salvestuse õiguskontroll säilivad.
- Teenused järjestuvad serveris loomise järgi enne lehekülge. Loendi kirjeldus
  on kuni kaks rida. Profiil saab ühe kanooniliste hobuse- ja tavakuulutuste
  loendi, ühise lehekülje ning korrektse detaili- ja tagasitee.
- Poerubriikide audit leidis praeguses hallatud fotodega muutmisvaates puuduva
  seostamise kaardi. Olemasolev tavakuulutuste avalik filter säilib; hobuste ja
  teenuste täielikku rubriigituge ei väideta.
- Värske build/TypeScript PASS; Reacti 7 + 13 ja SQL-i 44 + 16 kontrolli PASS.
  Chromiumi 14/14 ja uuendaja isoleeritud 15/15 kontrolli PASS. Tõendid ning
  kõik piirid on `continuity/SERVICE_PROFILE_POLISH_20261109.md` ja tarnepaki
  kontrollides; lõplik pakendi räsisidumine on seal eraldi.
- Uus lähteparandus on ette valmistatud. Maci rakendamine, uus commit/push,
  sama commit’i Ready ja kitsas fotode/profiili kasutuskatse on ootel.
  Praegune üks käsk: `continuity/HOSTED_PORTAL.md`. Allpool on ajalugu.

---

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

---

<!-- SELQIRO_UPLOAD_CAPACITY_PREFLIGHT_R2_20261108 -->
## 2026-11-08 — üleslaadimisruumi esimene peatus ja kontrollaluse r2

- Tagastatud `selqiro-uleslaadimise-ruum-20261108-result.json` räsi on
  `bd8a76d4e3c3d73763ef8acd669dec2ee9d13af89726962c371baba93e3588da`.
  Release `24c41b2440d0dec3f2fd2708b2b44afd843271f024d4419554834b47c451eb5d`
  peatus enne SQL-i rakendamist, lähtefailide muutmist, build'i, commit'i ja push'i.
  Täpne edukas hobuse r2 alus `6bb4385` / 1165 faili säilib.
- Viga oli kohalikus fixture'is: 17 varem väljastatud privaatset funktsiooni
  puudusid, kuigi uus sõltuvuskontroll need tootmises kaasa arvas. Säilitatud
  SQL-i täpsed määratlused, omanikud ja õigused taastavad tegeliku raporti
  funktsioonide räsi `93b95bd4…` ja sõltuvusräsi `bd0d02ea…`.
- R2 parandab kontrollalust ja selle genereeritud kaitseid. Viis runtime-faili
  ning kolm ruumiparanduse SQL-moodulit on muutumatud; kontrolli ulatust ega
  tootmise õigusi ei nõrgendata. Vana pakett ja peatunud päevik jäävad alles.
- Uus pakett on `selqiro-uleslaadimise-ruum-20261108-r2.zip`. Selle paigaldus,
  Ready ja kahe fotoga hobuse avalik tulemus on veel ootel. Praegune käsk ning
  sama toimingu jätkamine on `docs/continuity/HOSTED_PORTAL.md`-s.
- Pärast hobuse vastuvõttu järgnevad teenused sama Avalda / Minu ala
  Muuda–Salvesta loogikaga; töökuulutused hiljem. Kontol mitusada kuulutust on
  eesmärk, täpne püsiv piir pole otsustatud. Allpool säilib varasem ajalugu.

---

<!-- SELQIRO_UPLOAD_CAPACITY_20261108 -->
## 2026-11-08 — kahe hobusefoto ruumikeeld tuvastatud ja parandus valmistatud

- R2 edu on raportiga kinnitatud: `main` `6bb4385`, 1165 faili, SQL/build/push
  edukad. Ainult lugemise raporti ZIP-i SHA-256 on
  `2e50d5516d25c4f73bc77163d0cb03bce55489989e096c45c514312c1f0200d7`.
- Vana arvestus: 175 MiB avaldatud SOURCE + 84 MiB avaldatud WEB = 259 MiB;
  kasutaja kaks uut fotot lisavad 58 MiB ning kontroll sai 317 > 300 MiB.
  Uus ajutine arvestus saab 233 MiB enne koristamist. Püsivat kontokvooti
  ega mitmesaja kuulutuse täpset piirangut selle parandusega ei kehtestata.
- Lisatud ühine ajutise ruumi loendur ja sama algse kasutaja lubatud
  identiteetide piiratud SOURCE-lõpetamine. Värske Storage'i puudumine ning
  seotud püsiv kinnitus on nõutud; avaldatud WEB-i see võime ei kustuta.
  Ainult täpne ruumikeeld võib kinnitatud koristuse järel saada ühe identse korduse.
- 67 uut ja 198 varasemat runtime-katset, tsc ja viie muudetud runtime-faili
  ESLint läbisid. Sünteetilise seadistusega build läbis 28,29 s. SQL-i ja
  täpse tarne tõendid on eraldi; Maci parandus/Ready/vastuvõtt on veel ootel.
- Praegune käsk on `docs/continuity/HOSTED_PORTAL.md`-s. Pärast Ready jätkatakse
  sama hobusetoimingut samade kahe algfotoga ja kontrollitakse avalikku vaadet.
  Kolme avatud / 20 uue toimingu kaitsed ja terminalse koristuse järgmine töö
  on selgelt eristatud. Teenused järgnevad sama lihtsa kanoonilise UUID vooga.

Allpool säilivad varasemad sissekanded; vanad paigalduskäsud on ajalugu.

---

<!-- SELQIRO_HORSE_PUBLICATION_PREPARED_20261108 -->
## 2026-11-08 — kanooniline hobuse avaldamine ja kinnitatud muutmine

- Kasutaja näitas toimivat English/Eesti valikut; varasem foto 785c359 ja
  ühe lisamise 9 s vastuvõtt säilivad. Lähtealus on täpselt taastatud
  1106-failine keelepakett, mitte varasema foto paranduse puu.
- Kõik viis hobusetüüpi kasutavad üht Avalda-toimingut. Privaatne jätkatav
  prepare on sisemine taastemehhanism; kohustuslikku Salvesta mustand sammu
  ei ole. Hobune jääb horse_offers UUID kirjeks, listings koopiat ei teki.
- Minu ala avaldatud hobuse Muuda → Salvesta muudatused kasutab sama UUID-d
  ja eeldatud revisjoni. Vana avalik versioon säilib kuni sisu ja galerii
  atomaarse kinnitamiseni. Kadunud vastus lepitakse sama toiminguvõtmega;
  teadmata PUT-i ei saadeta pimesi uuesti.
- Ühendatud on täpsed poliitikad/kinnitused, hallatud pildid, järjestus ja
  põhipilt, tegelik avalik detail/otsing/profiil ning praegused ühised
  vestlused tüübiga hobusekaartidega. Privaatne täpne asukoht ei lähe avalikku
  projektsiooni. Uus UI/tagasiside on EN/ET, keel ei loo uut toimingut.
- Kohalik tõend: 35 kontrolleri/React SSR + 6 avaliku lugemise/profiili +
  9 meediatranspordi testi ning 8 SQL-integratsiooni + 9 SQL-tuuma +
  12 SQL-paigalduskaitse kontrolli läbisid. Uuendaja 17 ajutise Giti juhtu
  läbisid. TypeScript puhas. Natiivne brauser puudub; täit visuaalset
  brauserikatset ega tootmise Storage-katset ei väideta.
- Täielik npm run build -- --webpack läbis 28,69 s (exit 0) külmutatud
  runtime’i peal sünteetiliste seadetega. Lõplik paketi kontroll säilib
  eraldi tarnearuandes; kohalik build ei tõenda tootmise paigaldust.
- SQL-i 01–07 tarnitakse ühe kontrollitud tehinguna koos preflight/verify
  kaitsetega. Pakett selqiro-hobused-20261108 nõuab eelmise keelepaigalduse
  täpset edukat privaatset päevikut ja lähtepuud. Tootmist pole muudetud;
  Maci paigaldus, uus Ready ja kasutaja vastuvõtt on ootel.
- Draft/published on muudetavad; ülejäänud hobuseseisud on lugemiseks.
  Uusi archive/delete/renew toiminguid ei lisata. Teenused on järgmine
  kanooniline domeen sama Avalda/Muuda/Salvesta vooga, töökuulutused hiljem.
- Uuendatud hobuse arhitektuur, ühine alus, known-issues, üks CURRENT_STATE,
  HOSTED_PORTAL ja sellest genereeritud üleandmine. Varasem päevik säilib.

<!-- SELQIRO_V2_LANGUAGE_PREPARED_20261107 -->
## 2026-11-07 — üks V2 keele-eelistus ja ühise kuulutusaluse audit

- Kasutaja kinnitas foto kuvamise paranduse 785c359 Ready / Production;
  üks lisamine 9 s, foto avalikus vaates nähtav. Varasemat parandust ei korrata.
- V2 päis kasutab üht English/Eesti valikut ja olemasolevat profiles.language
  välja. Inglise keel on vaikimisi/fallback, aktiivne identiteet ei määra keelt.
  Värske autentimispõlvkond, 12 s tähtaeg ja kinnitatud tagasilugemine säilivad.
- Olemasolevad V2 navigeerimise, kuulutuste, profiili, vestluse, energia,
  hobuse, teenuse ja tootenäidise vaated on lokaliseeritud. Kataloogid
  tõlgivad ka nähtava oleku/vea keelevahetusel. Kasutajasisu jääb puutumata.
- 1687 + 174 + 99 + 62 sihitud testi läbisid. Chromiumis 10 provideri,
  üks tegeliku fototöövoo ja 12 päise/demo kuva juhtumit läbisid. Keelevahetus
  ei tekitanud teist üleslaadimist ega salvestamata vormi kadu.
- Ühine Next kooste läbis 27,96 s; kogu vaadatud runtime säilis. Paigaldaja
  6/6 kontrolli läbisid 1085-failise päris baaspuu ja kohaliku Giti kaudu.
  Tootmisteenuseid ei kutsutud; Mac/Ready/keele-eelistuse vastuvõtt on ootel.
- Kõik serveri/API/SQL-failid on algbaasiga identsed. Tingimuste et-EE
  originaaltekst/räsi ja ordinary publication et leping säilivad; inglise
  liides annab eestikeelse dokumendi kohta teate.
- Ühise aluse audit eristab tegelikke võimeid ja järgmisi ühendusi:
  kanoonilised listings, horse_offers ja services säilivad. Hobuste täielik
  avaldamine/fotod/avalik detail tuleb enne päris teenuste kataloogi.
  See keelepakett neid domeeniühendusi veel ei teosta.
- Uuendatud üks CURRENT_STATE, sellest genereeritav üleandmine,
  HOSTED_PORTAL, known-issues ja arhitektuur. Varem väljastatud arhiivi,
  lähtepuu ja käesoleva päeviku senised baidid säilivad.

<!-- SELQIRO_PHOTO_PICKER_PACKAGE_FIX_20261107_R2 -->
## 2026-11-07 — foto-valiku pakendamisviga ja eraldi r2

- Kasutaja ZIP oli lahti pakitud. Terminalipilt näitas uut peatust
  PACKAGE_EXTRA_FILE_REFUSED ning eelneva kiirenduse build/commit/push edu
  commit’iga 832c6a4c0e97c6b883a81f63ca1821ef3b192cb3. Ready-rida pole lisatud.
- Täpne väljastatud 32-failine ZIP kordab vea: assistent lisas pärast
  esialgset tarnekontrolli kaks .log faili, mida pakireeglid ei luba.
  Peatus on enne eelkäija lugejat, Journalit, Giti ja projektikirjutusi;
  seetõttu uut result.json-i ei tekkinud. See oli assistendi pakendamisviga.
- Uus r2-kaust tarnib samad tõendid lubatud .md nimedega. Vana väljastatud
  ZIP, lähtepuu ja päevikud säilivad. Uuendajat, räsikaitset, eelkäija profiili,
  kolme runtime-faili ja kahte rakenduse testi ei muudeta.
- Rakenduse varasemaid build’i/teste ei korrata; r2 tarne kontrollib tervet
  koostepakki ja enne väljastamist just lõplikust ZIP-ist lahti pakitud sisu.
  Käsitsi failide eemaldamist kasutajalt ei nõuta.
- Uuendatud CURRENT_STATE, genereeritud üleandmine, HOSTED_PORTAL ja
  foto-valiku ülevaade; lisatud PHOTO_PICKER_PACKAGE_FIX_20261107.md.
  R2 Maci rakendus, uus commit/push ja Production Ready on veel ootel.

<!-- SELQIRO_PHOTO_PICKER_PREPARED_20261107 -->
## 2026-11-07 — otsene foto valik, täpne piiranguteade ja keeleotsus

- Kasutaja stopperiajad on 17 ja 19 sekundit; varasem 27–31 oli ligikaudne.
  Failide ja võrgu samasus pole kinnitatud. Foto lisamise ja avaliku nähtavuse
  vastuvõtt säilib; tootmise peamine aeglane etapp on veel mõõtmata.
- Üks nähtav foto valimise nupp avab native valija. Sama kehtib järgmise foto
  kohta. Tühi valik ei reset’i toimingut ega päevikut; sobiva faili järel
  kasutatakse olemasolevat kontrollitud reset’i ja uuema kavatsuse kaitset.
  Valimine teeb eelvaate, üleslaadimine vajab eraldi kasutaja toimingut.
- Viie foto järel nähtud üldteade ei olnud galerii piir: koodis on kümme.
  Sama serveri kolme täpse konto piirangu põhjal lisati eraldi teated.
  Kvoote, SQL-i, õigusi, API lepingut, jätkamist ega päringujärjestust ei muudeta.
- Sihitud üks testijooks 58/58 PASS; täielik build PASS 27,72 sekundiga
  sünteetiliste seadetega. Chromiumi 7/7 juhtu läbisid tegeliku vaate ja
  native valijasündmusega; Auth/RPC/Storage olid sünteetilised. Üks klikk/Enter,
  tühi valik, järgmine valik, uuema kavatsuse kaitse, kolm piirangut ja kümne
  foto piir on kaetud. Kaks varasemat keskkonna käivitust ei jõudnud ühegi
  juhtumini; need tõendid säilisid. Uuendaja sihitud 19/19 kontrolli läbisid.
- Keelte read-only audit: V1 eelistus/tõlkemehhanism on olemas, V2 sisaldab
  eestikeelseid püsisõnesid. Kinnitatud English põhikeel ja Eesti teine keel
  dokumenteeriti; terviklik V2 keelekatvus jääb järgmise keeleetapi tööks.
- Uuendatud autoriteetne CURRENT_STATE, sellest genereeritav üleandmine,
  HOSTED_PORTAL, moodulileping, AI_MEMORY, handbook ja known issues. Lisatud
  kitsas vastuvõtu/paranduse märge ja kasutajaliidese keele leping.
- Uus source-only tarne kontrollib ainult vahetult eelnevat edukat raportit,
  mille commit/vanem/täpsed lähtepuud kontrollitakse sõltumatult. SQL-i,
  Supabase CLI-d ega Storage’i ei käivitata; vanad pakid ja päeviku baidid
  säilivad. Uue paketi Maci commit/Ready ja kasutuskatse jäävad ootele.

<!-- SELQIRO_PHOTO_SPEED_PREPARED_20261106 -->
## 2026-11-06 — ühine fotode ettevalmistus ja piiratud etapiajad

- Kasutaja lisas ühe foto edukalt ning hindas kuluks umbes 29 sekundit,
  võimaliku vahemikuga 27–31 sekundit. Stopperit ei kasutatud. See esialgne
  koguaeg ei määra veel aeglast serverietappi.
- Suurte JPEG/PNG/WebP-fotode üks ühine brauseriretsept: pikem serv kuni
  2048 px, WebP 0,9, üks orientatsioonipööre, alfa säilib, suurendamist ei ole.
  Väikseid kuni 2048 px / 512 KiB faile ei kodeerita uuesti; ebasoodne või
  puuduv kodeering jätab algsed baidid. Serveri pildikontroll säilib.
- Sama helper teenindab loomist ja hilisemat lisamist. Olemasoleva
  sõnumifoto päiselugeja/dekodeerija neutraalne osa on shared/media moodulis;
  sõnumi API, piirid ja veakäitumine säilivad õhukeste ümbristega.
- Jätkamiskirje valikuline versioonitud preparation seob algse faili ja
  tegelikult saadetavad baidid. Vana kirje jätkab toorfailiga. Koodeki muutus
  peatab täpsete baitide taastamise, mitte ei saada teist faili sama kavatsuse
  alla. Kadunud PUT-vastus kontrollib sama katset ühe saatmisega.
- Mõõtmised on brauseri piiratud performance.measure ja serveri fikseeritud
  Server-Timing. Failinimesid, sisu, tokeneid ega URL-e ei logita; uut
  telemeetriateenust, andmebaasitabelit või tehnilist paneeli ei ole.
- Kliendi 121 ettevalmistuse/loomise/lisamise testi, 11 sõnumiregressiooni,
  serveri 163 sihitud testi ja viis mõõtmise testi läbisid. TypeScript puhas.
  Täielik build läbis 28,84 sekundiga sünteetiliste keskkonnaseadetega.
- Viis päris Chromiumi muutmisvaate juhtu 1440/390 px läbisid tegeliku
  brauserikodeerija ja native serverisanitizeriga. Transport oli sünteetiline.
  Kaetud suur JPEG, pöördega JPEG, alfa PNG, väike WebP ning kadunud PUT-i
  taastumine pärast lehe laadimist ilma teise saatmiseta. Vanad fotod ja
  põhipilt säilisid; samal lehel säilis salvestamata tekst.
- Kohalik 7141825 B JPEG vähenes 993462 B-ni (86,1%), alfa PNG 12713958 B-st
  843810 B-ni (93,4%). Üksik native teisendusaeg ei näidanud JPEG-i puhul
  kiirenemist (632/668 ms); tõendatud kasu on väiksem võrgu-/SOURCE-maht.
  Tootmise koguaeg ja peamine kitsaskoht jäävad uue deployment'i võrdluseks.
- Uus eraldi source-only paigaldusmall läbis 19 Git/jätkamise kontrolli.
  Olemasolevad kaks raportit leiavad eelkäijad, tegelik puu/vanem/teema ja
  kõik failid kontrollitakse sõltumatult. Lõplik kokkupandud pakett saab oma
  käivitustõendi. SQL-i, Supabase CLI-d ega Storage'i ei käivitata.
- Uuendatud üks CURRENT_STATE ja sellest genereeritud üleandmine,
  HOSTED_PORTAL, jõudlusmärge, moodulileping, handbook ja known issues.
  Väljastatud varasemad pakid ja kogu senise päeviku baidid säilivad.
  Maci build/commit/push, uus Verceli Ready ning päris kiirusekatse on ootel.

<!-- SELQIRO_PHOTO_ADDITION_ACCEPTED_PERFORMANCE_20261106 -->
## 2026-11-06 — foto lisamise kasutuskatse vastu võetud; jõudlus vajab mõõtmist

- Kasutaja kinnitas: „pildi lisamine toimib ja on nähtav ka avalikus vaates”.
  See foto lisamise kasutuskatse on vastu võetud. Varem kinnitatud foto
  eemaldamist, põhipildi muutmist ja koristuspaneeli kadumist ei korrata.
- Kasutaja teatas V2 foto lisamise aeglusest V1-ga võrreldes. Tegelikku ühe
  faili suurust, kogukestust ega serverietappide aegu selles teates ei olnud;
  täpset peamist viivituse põhjust pole veel mõõdetud.
- Olemasoleva lähtekoodi võrdlus: V1 /sell ja /my-page vähendavad foto
  brauseris kuni 1600 px laiuseks JPEG-iks kvaliteediga 0,82 ja kasutavad
  mitme foto korral kuni kolme paralleelset töötlejat. V2 hallatud lisamine
  saadab algse kuni 25 MiB faili, valmistab serveris kuni 2048 px pikema
  servaga WebP-foto ning ootab mitut järjestikust kontrolli ja kinnitust.
- Järgmine soovitus on üks ühine jõudlusparandus: jämedad etappide ajad ja
  failimahud, selle põhjal brauseri ettevalmistus olemasoleva veebiväljundi
  järgi ning ainult tõendatult üleliigsete päringute ühendamine. Pildisisu,
  failinimesid, tokeneid ega allkirjastatud URL-e ei logita. Täpsete baitide,
  identiteedi, õiguste ja sama lisamise taastumise lepingud peavad säilima.
- Uus vastuvõtutäiend on eraldi 1066-failise lähtebaasi töökopias. Muudetud
  on ainult CURRENT_STATE, sellest genereeritud üleandmine, HOSTED_PORTAL,
  known issues ja päevik; lisatud on PHOTO_UPLOAD_PERFORMANCE_20261106.md.
  Kõik varasema päeviku baidid ning väljastatud ZIP/pakk säilivad.
- Uut Maci result.json-i, commit'i ega Verceli Ready-rida ei esitatud. Neid
  ei tuletata nähtavast vastuvõtust. Selle ülevaate käigus rakenduskoodi,
  SQL-i ega pilveteenuseid ei muudetud; build'i, teste ja lõpetatud
  paigaldajat ei korratud. Dokumentide kooskõla ja lähtefailide säilimine
  kontrollitakse eraldi.

<!-- SELQIRO_PUBLISHED_PHOTO_ADDITION_20261106 -->
## 2026-11-06 — ühe foto lisamine avaldatud kuulutusele ette valmistatud

- Kasutaja valis järgmise sammu pärast kuulutuse 201 eemaldatud foto koristuse
  nähtavat vastuvõttu. Lisandub üks foto korraga olemasolevale kuulutusele,
  kuni kümme aktiivset fotot. Senised fotod, URL-id, põhipilt ja pooleliolev
  teksti/hinnavorm säilivad; tühja galerii esimene foto saab põhipildiks.
- Senine ühe pildi privaatne SOURCE→WEB ülekanne eraldati ühiseks abiks ja
  kontrolliti enne uue võime lisamist: 51/51 teekonnajuhtu, build ja kaks
  päris loomiskomponendi brauserijuhtu PASS sünteetilise teenusega.
- Üks kaitstud seostabel seob uue ühe pildikohaga katse algse avaldamisega.
  Galerii jääb listing_images tabelisse. Kviitungi, mahabilansi, töövõtu ja
  koristuse olemasolevaid mehhanisme kasutatakse edasi. Algset avaldamist
  ei avata uuesti ning vana URL-i ei kasutata uue foto jaoks.
- Neli kitsast omaniku RPC-d: ettevalmistus, seis, kinnitatud lisamine ja
  katkestamine. Iga uus muutus kontrollib tegelikku tegutsejat/identiteeti,
  kuulutuse haldamise õigust ja galerii revisjoni. Kadunud vastus taastab sama
  päringu; juba saadetud faili ei saadeta automaatselt teist korda. Kviitung
  jääb loetavaks pärast hilisemat foto või kogu kuulutuse eemaldamist.
- Algsete galeriide ja koristuste vanad vastuseskeemid säilivad SQL-first
  paigalduse ajal. Uue foto eraldi päritolu kasutavad sama galerii, meedialugeja,
  põhipildi muutmine, eemaldamine ja kitsas ühe objekti koristus.
- Sihitud kliendi/galerii/avaldamise jooks 218/218 PASS; hilisem handleri,
  lisamissessiooni, mahupiiri transpordi ja lõpetamise jooks 194/194 PASS.
  Jooksud osaliselt kattuvad. Seotud koristustranspordi 73/73 ning lõppkviitungi
  neli loendurijuhtu läbisid; range päritolu regressioon on lõplikus jooksus.
- Lõplik täielik build PASS 20,95 s. Päris muutmisvaate kuus brauserijuhtu
  1440/390 px PASS: lisamine, uus põhipilt, kadunud vastuse taastumine ilma
  teise PUT-ita, tühja galerii esimene foto, kümne foto piir ja selge ajutise
  mahupiiri teade/katkestamine. Salvestamata pealkiri säilis ja sama identiteedi
  muutumissündmuse järel sai lisamist uuesti kasutada. Teenus oli sünteetiline.
- SQL-i 17/17 sihitud juhtu PASS külmutatud lähte ja fixture'iga: päris seniste
  SQL-RPC-de SOURCE/WEB-valmidus, kinnitamine, algne avaldamine, lisamine,
  äriliikme õigused, vanade URL-ide säilimine, eemaldamine, kviitungi kordus,
  tühistamine ja emakuulutuse eemaldamine. PostgreSQL 17.5/PGlite 0.3.14;
  teenuse metaandmed sünteetilised, päris võrguteenus/lukugraafik kinnitamata.
- SQL-i paigalduse 10/10 kontrolli PASS; 101 päritud funktsiooni õigused
  võrreldi säilitatud release’i ja paranduste kronoloogiaga. Tootmise tegelik
  kataloog kontrollitakse enne rakendamist, seda siin ei loetud.
- Uue uuendaja 12/12 sihitud kontrolli PASS kohaliku ajutise Gitiga. Eelmise
  paranduse päevik on ainult commit'i leidmise alus; kontrollitakse ka täpset
  Giti vanemat, puud, kõiki 1021 lähtefaili, tööpuud/indexit ja remote'i.
  SQL-i teadmata vastus ei põhjusta automaatset uuesti rakendamist.
- Uuendatud üks CURRENT_STATE, sellest genereeritud üleandmine, HOSTED_PORTAL,
  moodulileping, handbook ja known issues. Varem väljastatud paketid ning kogu
  varasem arenduspäevik säilivad. Selle sammu Mac/SQL/commit/push/Vercel ja päris
  foto lisamise kasutuskatse on pärast uue paketi käivitamist ootel.
- Automaatne lõpetamine ilma omaniku leheta, katkestatud/ebaõnnestunud failide
  lõppkoristus ja tehniliste paneelide eemaldamine tavavaatelt on endiselt
  avaliku avamise eelne töö. Käesolev lisamine ei väida neid lõpetatuks.

<!-- SELQIRO_CLEANUP_READBACK_ACCEPTED_20261106 -->
## 2026-11-06 — eemaldatud foto koristuse nähtav kasutuskatse vastu võetud

- Kasutaja teatas: „nüüd peaks olema korras, koristuspaneel kadus”. Kahel
  kuvatõmmisel on kuulutuse 201 sama muutmisvaade: varem üks ootel fail,
  hiljem paneel kadunud; Mercedes põhipildina ja BMW teise fotona säilivad.
- Kasutuskatse on vastu võetud. Selle kinnitusega ei kaasnenud uut täpset
  commit’i/Ready-rida ega SQL-lõppseisu; serveri nulli, deleted-kviitungit või
  4 MiB reservivabastust ei esitata eraldi mõõdetud faktina.
- Ettevalmistatud eraldi kuue dokumendi vastuvõtutäiend: CURRENT_STATE,
  sellest genereeritud99, HOSTED_PORTAL, diagnoosi ajalugu, teadaolevad
  probleemid ning see päevik. Maci/Giti dokumente selle sammuga ei muudeta.
- Väljastatud paranduse ZIP ja kõik rakenduse, SQL-i ning katsete failid
  säilivad. Varasemaid builde, kasutuskatseid, paigaldajat ega diagnostikat
  dokumenteerimise tõttu ei korrata; kontroll piirdub dokumentide vastavusega.
- Järgmine soovitus on foto lisamine olemasolevale avaldatud kuulutusele sama
  pilditöötluse ja avaldamise raja kaudu. Selle funktsiooni teostust siin ei alustata.
- Enne avalikku avamist jäävad vajalikuks avatud omanikuvaatest sõltumatu
  koristus ja tehniliste koristusnuppude/loendurite eemaldamine tavavaatelt.

<!-- SELQIRO_CLEANUP_FRESH_READBACK_20261106 -->
## 2026-11-06 — päris raporti põhjal koristuse kontrollpäringu väike parandus

- Saadud ja kontrollitud 18:30 lugemisraport: main/b482c02c675c9d6a5a575ece7edc806151df918e,
  kogu index 1019 ja 14 valitud faili stabiilsed. See ei ole uus täielik tööpuu
  inventuur. SQL read_only, võimekuseräsi ja 12 õiguserida sobivad.
- Kuulutus 201: kaks aktiivset fotot/üks põhipilt, SOURCE 0; üks eemaldatud WEB
  retry_wait/try2/last_error=response. Objekti/upload’i/osade kõik loendurid0,
  täpne lõpetatud kontrollitud sessioon sobib; deleted-kinnitus on puudu.
- Piiritletud viga: aktsepteeritud DELETE järel tagastas kontroll-GET veel sisu.
  Vahemälu on ametliku teenuselepinguga toetatud seletus; HTTP-päiseid ei kogutud.
  Varem oletatud alles olev multipart-osa ei vasta tegelikule raportile.
- Ainult cleanupOne.ts tootekoodile lisatud värske juhuslik cacheNonce pärast
  aktsepteeritud DELETE-i. Lease’i töövõtit URL-i ei panda. Sama ühe objekti,
  autentitud bounded read’i ja scoped SQL puudumistõendi leping säilib.
- SQL-i 6 piiratud kordust PASS: olemasolev recorder lõpetas juba puuduva
  objekti 1→0 ja vabastas 4 MiB; vana võti ning taastunud metaandmed keeldusid.
  Sünteetiline PGlite/PostgreSQL 17.5, mitte live teenusetulemus.
- Rakenduse build PASS 28,87 s; 122/122 sihitud Node-katset ning 2/2 brauserijuhtu
  päris omanikuvaate ja parandatud töötajaga (1440/390 px) läbisid sünteetilise
  teenusega. Paneel kadus serveri nulli järel; fotod/põhipilt/tekst säilisid.
  Uuendaja 6/6 tarnekatset läbisid päris ajutise Gitiga ja asendatud build’iga.
- Eraldi uus ainult rakenduskoodi puudutav uuendaja kasutab kinnitatud b482c02 baasi ja kogu
  lähte/indexi/remote’i kontrolli, varundust, build’i ning üht commit/push’i.
  SQL-i/Storage’i paigaldaja ei kutsu. Varasemad väljastatud pakid säilivad.
- Uuendatud CURRENT_STATE, genereeritud99, HOSTED_PORTAL, diagnoos, kaks
  moodulilepingut ja teadaolev tõrge. Uue paranduse Mac/deployment/live vastuvõtt
  on ootel; tehnilise paneeli avaliku avamise eel eemaldamise nõue säilib.

<!-- SELQIRO_RETIRED_WEB_DIAGNOSTIC_20261106 -->
## 2026-11-06 — Productionis peatunud eemaldatud foto koristuse diagnoos

- Uus kasutajatõend: b482c02 / main / Ready 46 s / Production; kuulutusel 201 jääb WEB-koristus korduvate vajutuste järel ühele. Kaks aktiivset fotot ja Mercedese põhipilt säilivad.
- Kinnitatud koodipiir: claim/record tõrge võib muutuda vaikseks pending-vastuseks. Sünteetilise alles oleva multipart-osa korral kordus pending1/try_count0; live põhjus on kinnitamata.
- Ette valmistatud üks ainult lugemise kontrollpakk kuulutusele 201, senise pinned CLI ja kinnitatud teenusega. Ühtki claim'i/record'it/Storage'i toimingut ei käivitata.
- Kaks uut SQL-diagnostikajuhtu ja kolm runtime'i veajuhukordust läbisid; vanu laiu kontrolle ega build'i ei korratud. Uue kontrollpaki failide/raporti katsed on eraldi tõendis.
- Uuendatud üks CURRENT_STATE, sellest genereeritud99 ning HOSTED_PORTAL. Tootmise algpõhjus, täis-HEAD, päris Storage'i puudumine ja reservi vabastamine jäävad järgmise lugemisraporti ootele.
- Runtime ja SQL-parandused ning varasemad väljastatud pakid jäid muutmata. Käesolevad uued dokumendid on ettevalmistatud koopias; Maci rakendus/commit puudub.

<!-- SELQIRO_RETIRED_WEB_CLEANUP_20261106 -->
## 2026-11-06 — Varem eemaldatud WEB-foto lõppkoristus ette valmistatud

- Lisatud üks kitsas hosted-koristuse tee juba kinnitatud
  published_image_removed objektile. Senine päevik, lease, kordusreeglid,
  transport ja loogiline arvestus säilivad. Uusi tabeleid/rolle/järjekordi pole.
- Kolm kitsast RPC-d, kaks privaatset helperit ning üks lisaharu senises
  puudumistõendis. Aktiivset fotot ei valita; õigust kontrollitakse senise
  actor-wrapperi ja galeriilepinguga. SQL ei kustuta Storage'i ridu.
- SOURCE claim on esimene; ainult literal null lubab eemaldatud WEB-i claim'i.
  Üks päring töötleb kuni ühe objekti. 4 MiB reserv vabaneb alles täpse
  lõpetatud sessiooni ja teenuseobjekti/upload'i/osade puudumise järel.
  Tundmatu vastus ei vabasta mahtu; hilisem kogu kuulutuse eemaldamine või
  kõrvaline SOURCE-diagnostika ei taasta juba vabastatud WEB-reservi.
- Vana owner-status ja SOURCE-kviitung säilivad. Eraldi autenditud diagnostika
  loeb samast päevikust; selle tõrge ei blokeeri põhitoimetajat. Lehe avamine,
  fookus ja värskendus ei käivita koristust. Testipaneeli nupp on
  „Korista järgmine fail”, sama omaniku toimingulukuga.
- 91/91 sihitud Node-katset PASS: säiliv SOURCE 31, uus töötaja/seis 45 ja
  autenditud lugemistee 15. HTTP on sünteetiline. SQL-i 22 käitumise ja 14
  paigalduse kontrollrühma PASS PostgreSQL 17.5/PGlite 0.3.14 WASM-is.
  Native paralleelseansse ega päris Storage'it ei kasutatud.
- Lõpliku runtime'i build PASS29,33 s. Pärast build'i 11/11 brauserijuhtumit
  PASS tegelike komponentide/hookide/kliendiga,1440/390 px. Olemasoleva 201
  kahe foto ja ühe eemaldatud foto seis läks 1 → 0/0; galerii/põhipilt ning
  salvestamata sisestus säilisid. Lisaks teadmata/vigased/hilised lugemid,
  SOURCE/WEB koosolu ja hilisem kuulutuse eemaldamine.0 leheviga/välispäringut/
  ootamatut toimingut. Teenusevastused on sünteetilised.
- Neli tarne liidesekatset PASS ja kokkupandud tarnekatse PASS, 4,604 s:
  995-failine väljastatud baas, 38 payloadi, 981 guardi, üks täpne commit ja
  tavaline kohalik push. SQL/build selles katses sünteetilised; kordus oli
  ainult lugemine. Lõplikud allikad/manifest kontrollitakse pakendamisel.
- Sõltumatu ülevaatus leidis kaks täpsustust: status-reservi täpne 4 MiB leping
  ning SOURCE-esimese nupu üldisem sõnastus. Need on lõplikus koodis sees.
  SQL-i esimene lugemisõiguse tõrge lahendati olemasoleva wrapperiga õigusi
  laiendamata; algne katse süntaks ning brauseri binaari/fondide lahtipakkimise
  tõrked säilivad katsete ajaloos. Rakenduse uus build polnud tööriistaparanduse
  tõttu vajalik; lõplikud runtime-räsid säilisid.
- Uuendatud CURRENT_STATE, sellest genereeritud üleandmine, HOSTED_PORTAL,
  moodulilepingud, feature README, engineering handbook ja teadaolevad piirid.
  05.11 vastuvõtu viis Maci rakendamata dokumenti on uues deltas, old-räsid
  võetakse muutmata 04.11 fotoeemalduse tarnest. Vanad pakid/päevikud säilivad.
- Uus paigaldaja kinnitab SQL-toe enne lähtefaile/build'i/commit-push'i;
  paigaldaja ise päris faili ei korista. Selle ettevalmistusega ei muudetud
  Maci, pilveandmebaasi, GitHubi ega Vercelit. Järgmine kitsas tee on uus
  uuendaja → sama commit Ready/Production → olemasoleva 201 üks koristussamm.
- Avaliku avamise eel jääb nõue: koristus peab lõppema nupuvajutuse/avatud
  omanikuvaateta, tehnilised loendurid/nupud kaovad tavavaatelt. Püsivat
  ajastajat see samm ei lisa; testimiseks võib diagnostika nähtav olla.

<!-- SELQIRO_PUBLISHED_PHOTO_REMOVAL_ACCEPTED_20261105 -->
## 2026-11-05 — Fotoeemaldus ja järgnev põhipilt veebis vastu võetud

- Kasutaja kinnitas, et kustutamine ja uue põhipildi määramine toimivad.
  Seitsmel kuvatõmmisel on eemaldamise kinnitus, kuulutuse 201 galerii 3 → 2,
  edukas teade, Mercedes uue põhipildina ja sama pilt otsingukaardil.
- Esimene terminaliviga oli Python [Errno 2]: ZIP polnud lahti pakitud ning
  uuenda.py ei leitud. Uuendaja ega SQL ei alanud. Järgnev jooks lõppes
  VALMIS-teatega; uut parandust või korduskäiku ei ole vaja.
- Fotoeemalduse täiscommit on 69ca43454857d3f742aea35faa57cfecf57b7cf1.
  Terminal kinnitab andmebaasitoe, build’i ja commit/push’i; Verceli pildil
  69ca434 / main / Ready 45s / sinine Production.
- Uus terminalipilt lisab ka algfotokoristuse varem puudunud täiscommit’i:
  203021cec14d103d4c2cd38230d33979e2baa02a; Vercelis 203021c / main /
  Ready 46s / Production. Eelmise päeva funktsionaalne vastuvõtt säilib.
- Tõend on kasutaja terminali/juhtpaneeli/veebivaadete põhine. Täit raportit,
  Maci indexit/tööpuud, DB-kataloogiräsi ja deployment-ID-d ei loetud.
  Pilte ei loeta füüsilise WEB-kustutuse ega mahu vabanemise tõendiks.
- Järgmine väike samm on eemaldatud WEB-foto lõppkoristus olemasoleva
  päeviku ja ühe objekti transpordiga. Reserv vabaneb alles tõendatud
  puudumisel. See vastuvõtt ei käivita päris kustutust.
- Uuendati uues üleandmiskoopias viis dokumenti: CURRENT_STATE, sellest
  genereeritud üleandmine, HOSTED_PORTAL, mooduli arhitektuur ja päevik.
  Neid pole eraldi Maci/Giti rakendatud. Vana paigaldaja ja väljastatud
  üleandmine säilivad muutmata; järgmise delta old-räsid tulevad vanast tarnest.
- Runtime, SQL, testid ja paigaldaja on muutmata. Uut build’i, katseid või
  teenuseühendusi ei korratud; kontrolliti dokumentide ulatust, genereerimist
  ning pakendi terviklust. Brauseripilte uude pakki ei lisatud.

<!-- SELQIRO_PUBLISHED_PHOTO_REMOVAL_20261104 -->
## 2026-11-04 — Ühe avaldatud lisafoto eemaldamine

- Ettevalmistatud üks väike fotode muutmise samm: omanik saab konkreetse
  kinnitusega eemaldada mittepõhipildi, kui vähemalt üks foto jääb alles ja
  valitud algfaili koristus on tõendatud. Praegune UI ootab SOURCE-loenduri nulli.
- Sama aktiivsete pildiridade tabel, esitusrevision ja cleanup-päevik jäävad
  kasutusse. Uut tabelit/järjekorda/rolli/mahubilanssi ei looda. Algsete fotode
  URL-id ja kviitungid säilivad; eemaldatud foto mõlemad veebiaadressid sulguvad.
- Üks uus authenticated-only RPC, neli piiratud funktsiooniasendust ja üks
  cleanup-põhjuse lisamine. WEB jääb privaatselt järjekorda ja reservi;
  Storage’i kustutust, valmisolekut või mahu vabastamist ei teeselda.
- Klient seob kinnituse identiteedi/kuulutuse/katse/revisioni/fotoga, kasutab
  senist omaniku toimingulukku ja nõuab värsket serveri lugemit. Ebaselget
  kirjutust ei korrata. Tekstitoimetaja ja salvestamata sisestus säilivad.
- Sõltumatu ülevaatus leidis ja parandas liigse seose: üldine omanikuvaate
  lugem ei tohi sõltuda täiesti korras galeriist. Vigase galeriirea korral
  keelatakse foto muutmine, kuid kuulutuse tekstihaldus ja kogu kuulutuse
  autoriseeritud eemaldamine jäävad võimalikuks. Selle kohta lisati SQL-katse.
- 225/225 sihitud kliendi/mudeli/HTTP/järjestuse katset PASS; lõpliku SQL-i
  20/20 käitumise ja 14/14 paigalduse kontrollrühma PASS (PGlite/PostgreSQL17.5
  WASM, sünteetilised andmed). Lõplik runtime’i build PASS 18,94 s.
- 12/12 brauserijuhtu PASS tegeliku omanikuvaate ja hookidega, 1440/390 px.
  HTTP-vastused olid sünteetilised; 0 leheviga, välispäringut või ootamatut
  toimingut. Esialgse Chromiumi protsessieluea tõrge lahendati ainult katses.
- Uue SQL-raporti parserisidumine ning neli uue tarne liidesekatset PASS.
  Git/index/kohalik remote olid ajutised päris tööriistad; SQL/build seal
  sünteetilised. Varasemate testide tõendid säilivad kuupäevaga, mitte uue
  sammu tootmistõendina. Detailid on üleandmise kontrollikataloogis.
- Kokkupandud tarnekatse PASS 6,737 s: täpne 34 faili delta ja 961 guardi,
  üks commit/kohalik push; kordus ainult luges SQL-kinnitust. Katseraami vana
  raportitee parandati, paigaldaja jäi muutmata. Lõpliku pakendi räsid ja
  allikate vastavus kontrolliti eraldi enne väljastamist.
- Lähtebaasiks on eelmise SOURCE-tarne 978 kontrollitud faili. Viis eraldi
  Maci rakendamata vastuvõtudokumenti kaasatakse uude deltasse. Tegelik HEAD,
  kogu index/tööpuu, lähtefailid ja remote loetakse uuendamisel värskelt;
  R3 räsi on ainult esivanema kontroll. Vanad väljastatud pakid säilivad.
- Uuendatud seisukirje, sellest genereeritud üleandmine, HOSTED_PORTAL,
  mooduli arhitektuur, feature README, engineering handbook ja teadaolevad
  avaliku avamise piirid. Testimiseks jääb koristuspaneel nähtavaks.
- Maci, pilveandmebaasi, GitHubi ega Vercelit selles ettevalmistuses ei
  muudetud; päris kasutaja fotot ei eemaldatud. Järgneb üks uus uuenduskäsk,
  selle commit’i Ready ning üks kitsas testkuulutuse kasutuskatse.

<!-- SELQIRO_HOSTED_SOURCE_WEB_ACCEPTED_20261104 -->
## 2026-11-04 — Algfotokoristuse veebikatse ja avaliku UI otsus

- Kasutaja piltidel väheneb kuulutuse 201 ootel arv 3 → 2 → 1, seejärel
  plokk kaob. Kolm fotot/põhipilt säilivad. Uuel ühe fotoga kuulutusel 202
  plokki pole. Otsingus on piltidega kaardid sisse logitud vaates.
- Nähtav kasutustee on vastu võetud. Uut commit'i, Maci raportit, Verceli
  deployment'i identiteeti, SQL-fingerprinti või mahuloendurit piltidel pole.
  Vanemat R3 räsi ei kanta uue tarne tõendiks.
- Kasutaja otsus: testimisel võib koristus nähtav olla; avalikus portaalis
  peab see olema töökindel taustatöö. Koristusnupp/loendur ja tehnilised
  lõpukinnitused eemaldatakse enne avamist. Kasutaja näeb tegelikku kuulutuse
  olekut ning talle olulist probleemi. Senine sisemine päevik säilib.
- Ainult paneeli peitmine ei täida nõuet: automaatne lõpuni viimine ei tohi
  sõltuda kasutaja nupuvajutusest ega avatud lehest. Praegu UI-d ei muudeta.
- Uuendati viis dokumenti uues üleandmiskoopias: CURRENT_STATE, genereeritud
  lühileht, HOSTED_PORTAL, olemasolev arhitektuurileping ja see päevik.
  Runtime/SQL/testid/paigaldaja säilivad; teste ega build'i ei korratud.
  Dokumente pole eraldi Maci või Giti rakendatud. Eraldi terminalikäsku ei anta.
- Järgmine koodisamm kasutab värskelt loetud tegelikku Git-baasi. Vanad
  väljastatud pakid ja päevikud säilivad; uut kirjutust tootmises ei tehtud.

<!-- SELQIRO_HOSTED_COMPLETED_SOURCE_20261104 -->
## 2026-11-04 — Ühe avaldatud algfoto koristus ja selgem vastutuspiir

- Kasutaja jätkamiskorraldus ja küsimus liigse keerukuse kohta viisid ühe
  konkreetse lihtsustuseni: Supabase'i hallatud teenuselt ei nõuta kättesaamatut
  kohaliku protsessi/privaatse ketta tõendit. Selqiro kinnitab täpse teenuseobjekti
  loogilise eemaldamise; peidetud ajutiste failide elutsükkel kuulub teenusele.
- Lisatud üks väike hosted SOURCE-adapter; olemasolev ühe objekti transport,
  cleanup-päevik, mahuarvestus ja omanikuvaade jäävad kasutusse. Runtime muutub
  kolmes failis; UI ja rakenduse sõltuvused jäävad samaks.
- Lisav SQL annab kaks kitsast service_role-only RPC-d ja privaatse tõendi.
  Üldised koristus-RPC-d ning readiness'i held-piir säilivad. Esimene kustutuse
  kinnitus nõuab lõpetatud/kontrollitud sessiooni ja autoriteetset puudumist;
  hilisem kuulutuse eemaldamine või diagnostika ei lae vabanenud SOURCE-i tagasi.
- 31/31 sihitud Node-katset, 19/19 SQL-käitumise ja 14/14 SQL-paigalduse rühma,
  tootmisbuild (exit 0, 31,49 s), neli brauserijuhtu 1440/390 px ning 14 erinevat
  paigaldaja-liidese katset on läbinud. SQL-keskkond oli PostgreSQL17.5/WASM,
  teenuseandmed sünteetilised; native paralleelseansse ega päris pilve ei katsetatud.
  Täpsed piirid ja eraldi tarne sidumine on üleandmise kontrollifailides.
- Lõplike SQL-raportite parseri sidumine ja üks tegeliku R3 baasiga kokkupandud
  ajutise paki katse läbisid; korduskäik ei korranud SQL-i ega build’i. Git ja
  kohalik remote olid päris, SQL-transport ja build selles tarnekatses sünteetilised.
- Uus uuenduspakk seotakse tegeliku vastu võetud R3 958 faili baasiga, mitte
  hilisema veel Maci rakendamata dokumentatsioonikoopiaga. Varasemad R3 ja
  vastuvõtu ZIP-id säilivad muutmata. Maci/SQL/commit/push/Ready/päris koristuse
  uus tulemus on endiselt ees; selle kohta ettevalmistus tõendit ei anna.
- SOURCE 25 MiB vabastamine jätab WEB-i 4 MiB arvesse. See on loogiline reserv,
  mitte lubadus teenusepakkuja ketta või arve hetkeseisu kohta. Pooleliolevad
  upload'id, WEB-koristus, fotode koosseisu muutmine ja scheduler jäävad eraldi.
- CURRENT_STATE, genereeritud üleandmine ja HOSTED_PORTAL on uuendatud.
  Püsiv otsus: docs/architecture/hosted-completed-source-cleanup-v1.md.
  Engineering handbook sai lühikese keerukuse piiramise reegli; ajaloolist
  AI_MEMORY olekukirjete massi ei kasvatatud uue dubleeriva seisukirjega.

<!-- SELQIRO_IDENTITY_ORDER_ACCEPTED_20261104 -->
## 2026-11-04 — R3 Production ja kasutajavastuvõtt kinnitatud

- Kasutaja terminalipilt: R3 kuulutusevormi/põhipildi parandus, build, commit ja
  push lõpetatud; commit `8be94cdff322bc051cd54f5143cd3ea12312493e`.
- Verceli kasutajapildil on sama `8be94cd`, `main`, `Ready`, sinine `Production`
  ja kestus 46 s. Täpset juurutamisaega suhtelisest „20h ago” tekstist ei tuletata.
- Kasutaja kinnitus „testides on nüüd korras” sulgeb selle paranduse vastuvõtu.
  Terminalis varem nähtud R1/R2 peatused ei ole enam praegune takistus.
- CURRENT_STATE, sellest genereeritud üleandmine, HOSTED_PORTAL ja paranduse
  detaildokument on uues üleandmiskoopia lähtepuus ajakohastatud. Eraldi Maci
  kirjutust, dokumentatsiooni-only commit’i/push’i ega deployment’i ei tehtud.
- Olemasoleva koodi lugemine kinnitas: hosted settle on teadlikult held-režiimis;
  üldine objektikoristaja, piiratud claim/retry päevik ja objektipõhine reserv
  on olemas. Järgmine kitsas töö on avaldatud katse SOURCE-algfoto hosted
  lõpetamistõend ja koristus, aktiivset WEB-i säilitades. Täpne piir:
  `docs/continuity/LISTING_PHOTO_LIFECYCLE_NEXT_20261104.md`.
- 25 MiB SOURCE ja 4 MiB WEB arvestatakse eraldi. SOURCE tulevane tõendatud
  lõppkoristus saab vabastada oma reservi; aktiivne WEB jääb arvesse. Praegune
  held-rada seda ei tee. Selles sammus ei kustutatud faile ega muudetud SQL-i.
- Varasemad rakenduse, brauseri, build’i, paigaldaja ja SQL-kontrollid säilivad
  ajalooliste tõenditena; neid ei korratud. Uut tulemusraportit ei küsitud.

<!-- SELQIRO_IDENTITY_ORDER_R3_OBSERVED_BASE_20261103 -->
## 2026-11-03 — R3 seotakse täielikult mõõdetud 950 faili baasiga

Kasutaja koondraport 14:50:55 Europe/Tallinn on vastu võetud: puhas main / HEAD 04d7081ce51c6da106f726b21dfbfc21e4576f2e, kõik 950 HEAD/index-faili kaetud, enne/pärast muutumatu, kõrvalisi Giti muudatusi ja lugemata faile pole. Kõik 22 kavandatud payloadi baasid sobivad. Erinevused olid 15 puuduvas arhiivifailis ja ühe ajaloodokumendi hilisemas arhiiviplokis; tegelik dokument jääb muutmata. Rakenduskoodis lahknevust pole.

R3 lähtekoopia taastati tegelikust 950 faili baasist; sama paranduse 8 uut faili annavad 958 faili. Paigaldaja Python-kood ning rakenduskood/testid jäid samaks. Manifest seob kõik 936 tegelikku kõrvalfaili ning 14 olemasolevat payloadi baasi ja 8 uut puuduvat rada. HOSTED_PORTAL valikuline puudumine eemaldati. Vanad puuduolevad arhiivifailid jäävad üleandmises ajalooks, neid Maci ei lisata. Väljastatud r1/r2 ja nende päevikud säilivad. Appi/buildi/SQL-i korduskatseid ei tehtud; r3 vajalikud manifesti- ja täpse baasiga paigalduskontrollid on eraldi tõend. Järgmine käsk on CURRENT_STATE-is; Maci rakendamine/commit/push/Ready on veel ees.

<!-- SELQIRO_IDENTITY_ORDER_R2_20261103 -->
## 2026-11-03 — R2 parandab paigalduspaki dokumentide lähte-eeldust

R1 peatus kasutaja Macis kell 13:25 alustatud käigus enne projektikirjutusi: auditidokument INBOX_V1_REVIEW_20261029.md puudus. Raport kinnitab sihi ~/selqiro ja HEAD-i 04d7081ce51c6da106f726b21dfbfc21e4576f2e; build/push ei käivitunud ja uut commit'i pole. Varasema põhipildi parandaja VALMIS-käik sama commit'iga on terminalipildilt vastu võetud.

Eraldi r2 hoiab rakenduskoodi ja paigaldaja täitmisloogika samana. 67 seni tõendamata muutmata Markdown-ajaloodokumenti ei ole enam selle kliendiparanduse olemasolutingimus; kõik ülejäänud 884 täpset lähtekontrolli, kogu tegeliku indexi kaitse ja 22 muudetava faili kontrollid säilivad. HOSTED_PORTAL.md võib tuntud baasi kõrval ka täiesti puududa; sel juhul luuakse juba kavandatud dokument, tundmatut olemasolevat sisu ei kirjutata üle. Vana pakk/päevik ja kasutaja muudatused säilivad. R2 kontrollide täpne piir on LISTING_IDENTITY_ORDER_20261103.md-s; järgmine käsk on CURRENT_STATE-is.

<!-- SELQIRO_LISTING_IDENTITY_ORDER_20261103 -->
## 2026-11-03 — Põhipildi järjekord ja identiteedipõhine kuulutusevorm

Taastatud 01.11 üleandmispakk ning 02.11 kasutaja põhipildi valiku vastuvõtt. Katkenud uus kandidaat polnud kättesaadav; koostatud uus kliendiparandus: valitud foto esimeseks, iga identiteedi avatud vorm eraldi, hobuse mustandi ID/versiooni säilitamine ning lõpetatud avaldamisest selge järgmise kuulutuse alustamine. Hilised vastused ja teise identiteedi sisestus on eraldatud.

119 seotud Node-kontrolli, 4 põhipildi kontrolli, 20 uue paigaldaja kontrolli, sihitud brauserikatsed ning praeguse lähtekoodi build läbisid assistendi eraldatud keskkonnas. Maci/commit/push/Ready ja päris kasutustee uuele parandusele veel puuduvad. Uus paigaldaja on ainult kliendilähtekoodile; andmebaasi ja Storage'it ei muudeta. Täpne tõend ja taastamise piir: `docs/continuity/LISTING_IDENTITY_ORDER_20261103.md`; üks järgmine samm on CURRENT_STATE-is.

<!-- SELQIRO_LISTING_PRIMARY_IMAGE_REPAIR_20261101 -->
## 2026-11-01 — Tegelik eelduste peatus ja kontrollaluse parandus

- Kasutaja `result(1).json` tõendab vana manifesti `55d3e168491cf62bf584fdac8f57a9704d308b901d8569e9d4656a0917864814` peatumist `baseline_verified` etapis teatega `DATABASE_PRECONDITIONS_NOT_MATCHED`. 01.11 12:13:23 UTC alanud käigus kontrollitud baas oli `b0a04fccbf354f0480a4b6eb8dd176b3c55383a8`.
- Ainult lugemiseks tehtud preflight-käsk lõppes exit 0-ga. Ebaõnnestusid täpselt `functions` ja `final_writer_policies`; DB kirjutamist/build'i/commit'i/push'i ei alustatud. Tõend säilib üleandmises `kontrollid/actual-preflight-stop-20261101.json`.
- Leiti kaks meie fixture'i viga: tegelike identiteedipõhiste poliitikate asemel `USING(true)` näidised ja `final_receipt` varasem 20-core määratlus hilisema 30-multipart asemel. Parandatud sõltuvusräsi kattub täpselt tegeliku raportiga. Parandatud PGlite 18 kontrollalusel läbisid 26 runtime- ja 19 paigalduskaitse katset: vana preflight taastoodab tegeliku kahe kaitse peatuse; uus võtab õige aluse vastu ning tõrjub vananenud receipt'i, piiranguteta poliitikad ja laiendatud rollid. Native PG17/paralleelseansside/live-rakendamise tulemust ei väideta.
- 843 muud lähtefaili, runtime UI, `changes.sql`, capability ning paigaldaja runtime säilivad. Varasemaid 85/78/50 katseid, brauserikäiku, build'i ja linti ei käivitatud uuesti. Vana 23 + 15 SQL-tulemus kirjeldab vigast fixture'i, mitte õige aluskoosseisu sobivust.
- Kaks uut paigaldaja regressioonikatset läbisid 0,592 s: tegelik kahe-kaitse peatus ilma apply-intent'ita ja uus manifest vana peatunud päeviku kõrval; üks rakendamine ning vana päevik bait-baidilt säilinud. Päris ajutine Git/kohalik bare-remote, sünteetilised SQL/build-vastused.
- Uus kandidaat on `selqiro-kuulutused-pohipilt-parandus-20261101.zip`, eraldi üleandmine säilitab nime `selqiro-uleandmine-20261101.zip`. Paranduse Maci rakendamist, uut commit/push'i ega Verceli Ready tulemust pole nähtud. Vanu päevikuid, pakette, testandmeid ega ajalugu ei kustutatud.
- Järjekord ja vastu võetud sõnumid säilivad. Uus checkpoint: `docs/continuity/LISTING_PRIMARY_IMAGE_REPAIR_20261101.md`; lühileht tekib `CURRENT_STATE.json` põhjal. Allpool on varasemate hetkede ajalugu.

---

<!-- SELQIRO_LISTING_PRIMARY_IMAGE_20261101 -->
## 2026-11-01 — Olemasoleva põhipildi valik ja merevaigutoon, kohalikult kontrollitud

- Lisatud on olemasoleva hallatud kuulutuspildi põhipildiks valimise mudel, klient, HTTP-tegevused ja omanikuvaate ühendus. Lisav SQL-kandidaat kasutab algset pildikohta ning eraldi esitlusversiooni; URL-e ja avaldamise pildifaile ümber ei nimetata.
- Ranged vastusekontrollid välistavad vale konto/identiteedi/kuulutuse/avaldamiskatse sidumise, arvuks ümardatud bigint-versiooni ning tõendamata salvestused. Teadmata tulemusega kirjutust ei korrata automaatselt.
- Avaliku otsingu ja Minu ala kuulutuste ümbrised kasutavad taas merevaigutooni ning valgeid sisukaarte. Otsingufiltrite, URL-ide ja kerimise lepinguid ei muudetud.
- Koristamise tekstid eristavad avaldatud veebipilte, üleslaaditud algfailide koristamist ja eemaldatud kuulutuse veel lõpetamata failikoristust. See ei kinnita hosted lõppkoristuse ega mahu vabastamise valmimist.
- 85 mudeli/kliendi ja 78 HTTP-piiri sihitud katset läbisid. HTTP-piiril parandati kontrolli käigus puuduvate/lisaväljade liigitus ning UUID lõpureavahetuse vastuvõtmine; juhtumid on kaetud.
- PGlite 18 mittesuperkasutajate 23 runtime- ja 15 paigalduskaitse katset läbisid. Native PG17, samaaegsete eraldi andmebaasiseansside ja päris pilve tulemust ei väideta.
- Paigaldaja 50 kohalikku katset läbisid 13,634 sekundiga: päris Git, kohalik bare-remote, päris timeout/Ctrl-C alamprotsessigrupid ning sünteetilised SQL/build-vastused. Need ei ole Maci ega välise GitHubi/pilve käivitused.
- Lõpliku lähte integreeritud muutmisvaate brauserikontroll läbis 1440/390/320 px juures sünteetilise Authi ja kinni püütud HTTP-ga. Kontrolliti topeltklõpsu ühte kirjutust, ühist hõivatud olekut, sisestuse säilimist, konfliktide/teadmata tulemuse blokeeringut, hiliseid vastuseid ning konto/identiteedi vahetust. A → B → A vahetus ei taasta vana kustutamiskinnitust. Välispäringuid ega lehevigu ei olnud.
- Lõpliku lähte build läbis exit 0 / 19,73 s (`review/run-build.py`, `npm run build -- --webpack`) sünteetiliste Supabase/OpenAI build-väärtustega. Kuue runtime-faili sihitud ESLint läbis hoiatusteta. Esimene katse peatus puuduvate build-väärtuste tõttu lehtede kogumisel; seda ei esitata õnnestunud buildina.
- Maci rakendamist, uut commit/push'i ega Verceli Ready tulemust ei ole nähtud. Vastu võetud sõnumifotode aluseks jääb kasutaja näidatud `b0a04fccbf354f0480a4b6eb8dd176b3c55383a8`; uut commit'i ei oletata.
- Etapi paranduspaki nimi on `selqiro-kuulutused-pohipilt-20261101.zip`; eraldi üleandmine on `selqiro-uleandmine-20261101.zip`. Üleandmine antakse suuremate kontrollitud etappide järel, konteksti vahetamisel ja kasutaja soovil.
- Järgmine töö jääb kuulutuspiltide kogu elutsüklile ja hobuste ühisele kuulutuste voole. Testkirjeid, vanu raporteid ega ajalugu ei kustutatud. Jooksev seis: `docs/continuity/LISTING_PRIMARY_IMAGE_20261101.md` ning `docs/continuity/CURRENT_STATE.json`.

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

# Selqiro development log

## 2026-10-30 — Tegeliku DB-eelkontrolli raport ja Supabase’i poliitikaõiguse parandus

- Üles laaditud `result.json` kinnitab jätku 599… baasi `cbd475757690db7bd1faf8784cd43359f45d5be9`, kõiki 75 lähteväärtust ning ainult lugemisega DB-eelkontrolli. Ainus väär guard on `storage_policy_authority`; kuus ülejäänut läbisid. DB/Storage/lähtepaigaldus/build/commit/push ei alanud.
- Omaniku rolli `USAGE` ei ole Supabase’i ainus poliikahalduse tee. Registreeritud Supautils `policy_grants` lubab täpsele rollile täpse tabeli poliitikate haldamist. Parandus kontrollib `pg_settings` registreeritud `sighup`/`string` seadet, rolli ja tabeli OID-d; suvaline custom-GUC ei piisa.
- Piirava Storage’i poliitika tegelik DDL, privaatsuse piirid ja tehinguline järelkontroll säilivad. Rolle, tabeliomanikke ega teenuse konfiguratsiooni ei muudeta.
- PostgreSQL 17/18 dubleeriv NOT NULL kataloogiesitus ühtlustatakse, säilitades veeru not-null nõude ja kontrollides PG18 kinnitamist, jõustamist, pärandumise puudumist ning üks-ühele katvust. Muud piirangud jäävad täpselt pinnituks.
- Eraldi uus jätk säilitab ja lukustab mõlemad vanad päevikud. Enne ühtki pilvekirjutust võrreldakse kõiki 11 varasemat invarianti ja kolme puuduvate objektide sõrmejälge. Vana `unknown` seis ei muutu vaikimisi usaldatud baasiks.
- Sihitud SQLi- ja jätkajatestide täpne tõend on uue paketi `review/verification.json`-is. Rakenduse ja sõltuvuste muutmata baite võrreldakse eelmise kandidaadiga, varasemaid UI/build-kontrolle ei esitata uuesti tehtuna.
- Praegune käsk on `selqiro-sonumid-oigused-20261030/uuenda.py --publish`. Selle Maci lõpp, Verceli Ready ja füüsilise telefoni kasutuskinnitus on ootel. Allolevad parandused on varasem ajalugu.


## 2026-10-30 — Sõnumipaketi lähteviite parandus ja kirjutuseelse peatuse jätk

- Kasutaja terminal kinnitab kaardijätku VALMIS ning commit’i `cbd475757690db7bd1faf8784cd43359f45d5be9` edukat push’i. Vana kaardipakett jääb lõpetatuks.
- Algne sõnumipakett `49bb16da858a518d478846868bd26133fd967c018a9818935e5d0c453baec1a5` peatus `SOURCE_GUARD_CHANGED` juures enne DB-d, Storage’it ja lähtefaile. Üldine veateade ei sisaldanud failinime.
- Tarnitud manifestide võrdlus leidis ühe vea 103 kaitse hulgas: cloud-only kontaktiparanduse `changes.sql` oli assistendi snapshotis, kuid selle `source_delta` ei paigaldunud Git-i. Kõik ülejäänud kaitsed ning 75 payload-faili lähtevariandid sobivad tarnitud ahelaga.
- Kohalik koostaja ja räsi kontroll kasutavad nüüd kaardijätkuga paigaldatud `tests/fixtures/accepted-contact-fix.sql` faili. Mõlema faili SHA on `aaed21297cb61c9e9d76d74e19b973bfd745d401ca431bfd31ec095c13d3bd7b`; valitud deklaratsioon ja koond-SQL ei muutu. Kaitset ei jäeta vahele.
- Eraldi jätkupakk loeb ja lukustab vana sõnumipäeviku, lubab ainult selle täpset kirjutuseelset peatust ning seob uue päeviku vana raporti räsiga. Vana raportit, lukufaili ega varasemaid paigaldajaid ei muudeta ega käivitata. Lähtevea raport lisab nüüd failitee, kontrolli liigi ja räsid.
- Kitsad jätkaja ja tarnitud baasist taastatud Git-regressioonid on paketi review-tõendis. Rakenduskood, sõltuvused ja sõnumite SQL jäävad eelmise kandidaadiga samaks; nende varasemaid katseid ei esitata uuesti tehtutena.
- Praegune käsk on `selqiro-sonumid-jatk-20261030/uuenda.py --publish`. Maci lõpptulemus, uus Verceli Ready ja päris telefoni kasutuskinnitus jäävad ootele.

## 2026-10-30 — V1 sõnumite kasutusloogika V2-s ja telefoni kirjutusriba

- Kasutaja viimased pildid kinnitavad toimivat kuulutusekaarti mõlema osalise vestluses. Varasem kaardipaigalduse peatuse töö on vastu võetud; vana paketti ei korrata.
- Uus kinnitatud teostus: Enter/Shift+Enter arvutis, telefonis kasvav koostaja ja üks saatmisnool, fotod koos kaardi või tekstiga, oma nimi/logo kirjutusriba juures, nähtav partner ja kuulutuse link.
- Sama vestluste ja sõnumite andmestik; pagineeritud ajalugu, nähtud ID järgi lugemata seis, tegevusjärjestus, oma postkastist peitmine ning konto blokeerimine ka V1 otsese INSERT-tee kaudu.
- Saatmine ja foto sidumine kasutavad muutumatuid kinnitusi. Privaatne fotohoidla on eraldi; piiratud koristus säilitab hilinenud kirjutuse tõkestamiseks tombstone-kirjed. Peitmine ei kustuta mõlema osalise sõnumeid ega vabasta fotode eelarvet.
- Tõendatud focus/token/storage identiteedivahetuse race on parandatud; aktiivse identiteedi RPC kasutab algse konto kinnitatud tokenit. Vana konto hiline tulemus ei muuda uue konto saatjat.
- Node 31/31, eraldi identiteedi brauserikatsed 12/12 ning telefoni/lauaarvuti komponentide katsed PASS. SQLi, updatri katkestuste, buildi ja kohaliku skeemi täpsed tõendid on tarne review/verification.json-is. Testides päris sõnumeid ega pilvekirjutusi ei tehtud.
- Üks uus Maci käsk: selqiro-sonumid-20261030/uuenda.py --publish. Selle kandidaadi Maci käivitamine, Verceli Ready ja füüsilise telefoni kasutuskinnitus on veel ootel. Üldine käivitamine ja kuulutuste varasem lõppkoristus ei muutu tehtuks.


## 2026-10-30 — Kuulutusekaardi SQL-paigalduse õigus ja kontrollitud jätk

- Kasutaja terminalipilt kinnitab `DATABASE_OUTCOME_NOT_VERIFIED` peatust enne lähtekoodi, buildi ja commit/push’i. Pilt ei näita `database_after` sisu; seda ei asendata oletusega.
- Täpne algne SQL kordab piiratud postgres-õigustega katses `42501 permission denied for schema public` viga: uuel funktsiooniomanikul puudus ALTER OWNER jaoks CREATE õigus. Varasem superkasutajaga fixture seda ei tuvastanud.
- Parandus kasutab olemasoleva V1 lähtekoodi grant/owner/revoke järjestust ühes tehingus ning kontrollib public-skeemi omaniku ja ACLi täpset säilimist. V2 lugeja sisu, rakenduskood ja sõltuvused on muutmata.
- SQL 40/40 ja jätkaja 30/30 kontrolli PASS; uus tootmisbuild PASS. Vana päevik on ainult loetav ja lukustatud; uus päevik eraldi. Fresh preflight peab säilitama algsed kuus sõrmejälge. Ebaselget katset või hiljem kadunud kinnitatud lugejat ei paigaldata automaatselt uuesti.
- Tarnitav jätk: `selqiro-postkasti-kaart-jatk-20261030/jatka.py --publish`. Maci tulemus, sama commit’i Verceli Ready ja päris uus kaart on veel ootel. Varasem edukas kontakt/tekstsõnum ja kuulutuse 197 avaldamine jäävad vastu võetuks.

## 2026-10-29 — V1 kuulutusekaart V2 vestluses

- Kuulutuse alt avatud vestlus kannab päritolu-ID koostajasse. Enne saatmist on eemaldatav pildi, pealkirja, täpse hinnateksti ja lingiga eelvaade; kinnitatud saatmise järel manus tühjeneb.
- Iga sõnum kuvab enda serveris salvestatud kaarti. Sama osaliste paari teine kuulutus ei sildista vana sõnumit ümber. Vanadele ilma manuseta tekstidele kaarte tagantjärele ei lisata.
- Uus range v2 lugemisleping jätab v1 lugeja ja kontrollitud saatja alles. Konto/identiteedi vahetus, kordussaatmise sama võti ning ajaloo lehitsemine säilivad.
- 23/23 Node kontrolli, 37/37 SQL kontrolli, tootmisbuild ja 16/16 paigaldaja kontrolli PASS. 14/14 sünteetilist brauseri kasutusolukorda PASS; mobiili- ja töölauavaade kontrollitud. Täielik tõendi piir on INBOX_CARDS_20261029.md-s.
- Üks jätkatav Maci uuenduspakk lisab andmebaasi lugeja, lähtefailid, build’i, commit’i ja push’i. Tegelik Maci käivitamine ning Verceli Ready ei ole ettevalmistuse põhjal kinnitatud.

## 2026-10-29 — Vestlus ja sõnum toimivad; V1 postkasti võrdlus

- Kasutaja kell 21:12–21:18 pildid kinnitavad vestluse 38 avanemist, ostja saadetud sõnumit ja selle lugemist müüja V2 postkastis/vestluses. Sama sõnum avaneb V1 vaates. Varasemat kontakti parandajat ei korrata.
- V1 lisas päritolukuulutuse kaardi konkreetsele sõnumile ja puhastas manuse pärast edu. V2 headeris on kuulutuse link, kuid saatmise UI annab listingId:null ning read-RPC/klient ei väljasta sõnumi manust.
- Olemasolev V2 send-RPC toetab juba serveris kontrollitud kuulutusemanust. Soovitatud järgmine teostus ühendab koostaja ja lugemislepingu selle võimekusega, säilitades per-message konteksti ka sama müüja mitme kuulutuse puhul.
- Audit oli lugemine; rakenduse, andmebaasi ega pilve muudatusi ei tehtud. Täpne võrdlus ja piir on INBOX_V1_REVIEW_20261029.md-s; jooksev üleandmine on uuendatud.

## 2026-10-29 — Vestluse RLS-ringi kitsas andmebaasiparandus

- Uus kasutaja pilt kinnitab LC-RPC-UNKNOWN-HTTP500 jõudmist nupu alla; diagnostikatarne kordamist pole vaja. Päris SQLSTATE ei ole veel otse loetud.
- Accepted funktsioonide ja PUBLIC poliitikatega kohalik katse kordab 42P17 business_members rekursiooni kontaktikirjutaja actor/peer/nime lugemises.
- Valmis on eraldi supabase/repairs parandus: privaatsed definer-helperid, avalike RPCde sama piiratud omanik, muutumatud actor-kontrollid/poliitikad/rollid/andmed.
- Täieliku guarded SQLi 35/35 kontrolli ja parandaja 17/17 kontrolli PASS; täpne tõendi piir CONTACT_REPAIR_20261029.md-s. Päris DB eelkontroll ja rakendamine on veel ootel.
- Üks Maci käsk kontrollib live-seisu, teeb ainult tuntud vea korral ühe SQL-tehingu ning loeb tulemuse üle. Git/source/deploy ei muutu. source_delta on säilitatav allikas, mitte Maci või GitHubi sünkroniseerimise tõend.
- Hosted koristuse/reservide sulgemine ja ülejäänud kokkulepitud V2 ulatus jäävad lahti.

## 2026-10-29 — Päris avaldamine vastu võetud; kontaktivea nähtavus

- 27.–28.10 kasutaja tõendid kinnitavad olemasoleva DB/Storage’i ja kolme konto ettevalmistuse, commit’i `8f25f65` push’i ning Production Ready tulemuse. Neid etappe ei korrata.
- Kuulutus 197 „Müüa BMW”, 4376 €, üks pilt on avaldatud. Detail, suur pilt ja omaniku aktiivne rida avanevad. Teise e-postiga sisselogitud Jaani Pood näeb kuulutust ja pilti, kuid kontakti POST tagastab 503. Selle täpset põhjust pole kinnitatud.
- Chrome Response ei saanud veakeha laadida. Senine kontaktitransport katkestas mitte-2xx keha lugemata. Kitsas kandidaat loeb kuni 4096 baiti, säilitab HTTP tulemuse ning kuvab nupu all ainult lubatud etapi/koodi/staatuse/SQLSTATE-PGRST koodi.
- Konto-, origini- ja readiness’i kontroll, RPC argumendid, idempotentsus ja range eduka vastuse parser säilivad. SQL-i, õigusi ega andmeid ei muudeta.
- 12 sihitud Node kontrolli läbisid sünteetiliste vastustega. Lõpliku build’i, brauserikontrolli ja uuendaja kontrolli seis on `docs/continuity/CONTACT_DIAGNOSTICS_20261029.md`-s. See kirje ei kinnita uue kandidaadi Maci paigaldust ega Productioni jõudmist.
- Jooksev seis ja sellest genereeritud üleandmine on ajakohastatud, et järgmine vestlus ei suunaks tagasi lõpetatud paigalduse juurde.

## 2026-10-27 — Jätkaja Giti autentimisabilise parandus

- Kasutaja 12:30 terminalipilt näitab `GIT_ENVIRONMENT_OVERRIDE_PRESENT`; peatumine toimus enne Git-käske, lähtefailide/indexi/päeviku muutmist ja pilve.
- Paketi r2 väline `jatka.py` lubab olemasoleva `GIT_ASKPASS` abilise. Kahe täitmislipu väärtus määratakse nulliks; muud Git-ülekirjutused keelatakse ja võimaliku keeldumise puhul kuvatakse ainult nimed. Pildil tegelikku muutuja nime pole, VS Code’i abiline on põhjendatud oletus.
- Kontrolliti üksnes uut keskkonnakontrolli mälus. Varasemaid Git-/SQL-/rakenduse teste ja buildi ei korratud. Portaali kood, kolme konto paigaldaja, SQL ja sõltuvused on muutmata; selle paranduse Maci edu on veel kinnitamata.

## 2026-10-27 — Olemasoleva portaali jätk ja kolm päris kontot

- 26.10 täielik veebiallikas on kasutaja 27.10 terminalipildi järgi eraldi `~/selqiro-veeb-20261026` tööpuus staged; commit/push ja uus deployment on veel tegemata.
- Kasutaja katkestas ühe konto paigaldaja enne e-posti sisestamist. 11:54 kuvatõmmis kinnitab `INTERRUPTED`; selle jooksu DB/Storage toimingud ei alanud. Varasemat tööpuu ettevalmistust ei korrata.
- Järgmine lähteparandus võimaldab uut avaldamis- ja kontaktivoogu Taivo kolmel olemasoleval kontol. See on funktsiooni ajutine kasutuselevõtu piirang; e-posti valik terminalis ei asenda brauseri parooliga sisselogimist.
- Parandus tuleb samasse olemasolevasse portaali/andmebaasi ja ettevalmistatud tööpuusse. Uut testportaali, pilvebaasi ega konto loomist pole vaja.
- `AI_BOOT` suunab nüüd ühele jooksvale seisukirjele; praegune sprint ja see päevik on ajakohastatud. Vana LocationCardi eraldamise NEXT oli aegunud: komponent ja hook on olemas.
- 26.10 rakenduse build'i, sihitud Node/SQL ja native kontrollide varasemad tõendid säilivad. Käesoleva paranduse 8 Python-, 4 Git- ja 5 aktiveerimismalli SQL-juhtumit läbisid; täpsed tõendipiirid on jätkupakis. SQL-kontroll kasutas PostgreSQL17.5 WASM-i sünteetiliste andmetega. Uut rakenduse build'i ega päris pilvekatset ei tehtud.
- Järgmine nähtav tulemus on pildiga kuulutus päris veebis ning eri kontode müüja/ostja kontakt. Hosted lõppkoristus ja ruumireservide vabastamine on endiselt lõpetamata.
- Energy ja maksete tuum ning piiratud AI abi jäävad kokkulepitud V2 käivitamise ulatusse; praegune kuulutuste etapp ei muuda neid automaatselt käivitamisjärgseteks lisadeks.


## 2026-06-26

### Premium / identity admin
- Added admin identities overview.
- Added admin identity detail page.
- Fixed dynamic route `/admin/identities/[identityId]`.
- Admin can set identity plan: `free`, `premium`, `business`.
- Plan is stored in `identity_profiles.plan`.
- Confirmed admin detail refresh keeps `premium`.

### My Page refactor
- `app/my-page/page.tsx` is currently very large, about 2559 lines.
- Decision: refactor My Page into smaller modules and components.
- First component: `app/my-page/components/MembershipCard.tsx`.
- Goal: make future maintenance easier and reduce risk when editing.

### Architecture decision
- Prefer smaller components and hooks.
- Avoid very large files.
- Future structure should move logic into hooks and UI into components.

### Engineering principles
- Adopted Selqiro official development style.
- Added ChatGPT-friendly architecture principle.
- Added development planning rule.
- Added 10-year architecture principle.
- Future development should prioritize modularity, maintainability, clear responsibilities, and easy debugging.


## 2026-10-30 — Telefoni vestluse klaviatuur ja fotovalik

Kasutaja telefoni pildid kinnitavad uuendatud sõnumivaate käivitumist ning näitavad
kaht viga: kuulutusekaart varjas kirjutusvälja ja galerii valik ei jõudnud
foto mustandisse. Parandatud nähtava vaate nihke/kõrguse käsitlemine ja fookuse
ajal kompaktne kaart. Foto valik seotakse enne galerii avamist saatjaga ning
säilib sama saatja korduskontrollini; valele identiteedile seda ei laadita.

Uus tarne on ainult kliendikoodi parandus koos varukoopia, build’i ja piiratud
commit/pushiga. Andmebaasi ega Storage’i ei paigaldata uuesti. Täpsed kontrollid
ja piirid: `docs/continuity/MESSAGING_MOBILE_FIX_20261030.md` ning tarne
`review/verification.json`. Viimase tootmis-commit’i räsi ei oletata pildi põhjal.


## 2026-11-07 — Foto lisamise eksitava eduteate ja reservi diagnoos

- Kasutaja uus teade: kuulutusel 201 täpne üleslaadimisreservi piirang; kuulutusel 202 eduteade ilma uue nähtava fotota. Uut Maci commit’i ega Verceli räsi ei oletata ekraanipildi põhjal.
- Tegeliku r2 komponendi ühes uues Chromiumi katses korrati focus-before-change viga. Omanikuvaate lugemine blokeerib valiku; uus File kaob ja vana lõpetatud journal/eduteade säilib ilma uue prepare/PUT/append’ita. Katse on sünteetilise Auth/RPC/Storage transpordiga, mitte kasutaja päris sündmusjälg.
- Koodi audit eristas kontoülese reservi galerii kümne foto piirist. Juurdelisamise SOURCE koristus jääb järjekorda; katkestatud/aegunud katsete hosted reservi lõpetamine on endiselt lahti. Konkreetse konto reservi põhjuste jaotus on lugemata.
- Valmistatud uus ainult lugemiseks koguja: tegeliku Git/1081 teadaoleva lähtefaili vaatlus ja üks piiratud READ ONLY päring 201/202 galerii, viimaste lisamiste ning ühise algse avaldaja konto reservi koondandmetele. Kasutab muutmata kontrollitud transporti; ei käivita rakendust ega kirjuta projektifaile, indexit, andmebaasi või Storage’it.
- Koguja 7/7 sihitud testi PASS. Uue SQL-i 3/3 PGlite kontrolli PASS täpsete praeguste lugemispredikaatidega; 36 tabeli andmed säilisid. Sama range parser aktsepteeris kõigi kolme tegeliku sünteetilise päringu väljundit. Reaalset konto tulemust sellest ei tuletata.
- Fotovaliku väike ühe komponendi parandus valmistatakse ette eraldi lähtekoopias. See ei kuulu diagnostikapaki paigaldatavasse sisusse. Maci rakendamiseks on vaja värsket tegeliku lähtepuu aruannet; senised räsikaitsega paketid säilivad muutmata.
- Uuendatud CURRENT_STATE, sellest genereeritud üleandmine, HOSTED_PORTAL ja käesolev append-only päevik; lisatud PHOTO_ADDITION_DIAGNOSTIC_20261107 ning known-issues. Need on kohalikud ettevalmistatud dokumendid, mitte Maci hoidlasse kirjutamise tõend. Üks järgmine tegevus on saata uue koguja aruande-ZIP.

- Sama töö prototüübi kontroll lõpetatud: ainult ManagedListingPhotoAdd muutus (108 rida; SHA-256 840a129529818fac815c9008731f103c79380751b09f03ec8474d5305a700618), build PASS 26,39 s ning viis sihitud brauserijuhtu PASS. Teine explicit lisamine andis galerii 3→4; konteksti- ja päevikupiirid säilisid. Esimese jooksu brauseriprotsessi sulgumise tõend säilib; päris Maci/telefoni OS-valija tagastust pole kontrollitud. Seda prototüüpi koguja ei paigalda.

- Diagnostika lõplik 24-failine ZIP läbis pärast kõigi failide pakkimist täpse arhiivi read_package/CRC/baidivõrdluse. SHA-256 d6eecd1ef79c2500ace6bee5427f64e40076d79c2118722f80c7750030d3e853, manifest f1599bfc062372a039c5e09728e620d567d0879f2c6fe7b96a02e998a0a7ea10. Kinnitatud tarne ja vanad väljastatud paketid jäävad muutmata; aruanne päris Macist on järgmine samm.


## 2026-11-07 — foto lisamise diagnostika ajatemplite ühilduvus

- Saabus raport `selqiro-foto-lisamise-raport-20261107-110102-ccc90d21.zip`.
  Enne-lugemist Maci main HEAD `a4b5b2d14e456e6e83d4412b839ef330259cd048`,
  1081/1081 r2 lähtefaili vastavad ja tracked tööpuu/index puhas. Sama commit'i
  build/commit/push on terminalipildiga teatatud; uut Verceli Ready tõendit pole.
- CLI lugemispäring exit 0, kuid koguja `DATABASE_REPORT_TIME_INVALID` tõttu
  konto vaatlus puudub. Toorvastust ega pärast-lugemist hetktõmmist ei säilitatud.
  Vana `database:not_read` on algväärtus, mitte tõend, et päringut ei toimunud.
- Uues eraldi r2 kontrollipakis parandati ainult sekundi murdosa parsimise
  ühilduvus ning vastuse saamise/Pythoniversiooni raportikirje. SQL ja transport
  säilivad bait-baidilt; rakendust, Maci, pilveandmeid ega vanu pakke ei muudetud.
- 10/10 sihitud regressioonikontrolli PASS. Muutmata SQL läbis kohaliku PGlite
  timestamptz katse ja 36 tabeli enne/pärast räsid vastasid. Testimiskeskkond oli
  Python 3.12.14 koos avaldatud Python 3.9 murdosa lugemisabiga; tegelikku 3.9
  protsessi ei käivitatud. Sõltumatu lähteülevaatus ei leidnud takistust.
- Vana portaali build'i ega laiu sarju ei korratud. Üks varane kohaliku fixture'i
  seadistusviga säilib eraldi tõendina; see ei puudutanud päris teenust.
- Uuendati CURRENT_STATE, sellest genereeritavat üleandmist, HOSTED_PORTAL-i,
  juhtumidokumenti ja known-issues'i. Need on ettevalmistatud lähtekoopias.
  Üks järgmine tegevus on uue r2 koguja lugemine ja uus aruande-ZIP.

- Lõplik r2 kontrollipakk: 21 faili / 138027 baiti. Täpsest ZIP-ist read_package, CRC ja baitide vastavus PASS. ZIP SHA-256 `62790e99d2c2b4c5879a729e5a177118d4febb36365bd96a72f4240d20ce93f1`, manifest `333b72b84e683068e6822cf3ded38c54b53cb933797b9433a979b69735879fd7`. Pärast külmutamist ZIP-i ei muudeta; käesolev lõpptõend lisati ainult ettevalmistatud lähtekoopiasse.


## 2026-11-07 — päris reservi vaatlus ja foto lisamise lõpetamine

- Uus r2 diagnostika lõpetas 11:29:48 UTC edukalt Maci Python 3.9.6 all. Enne/pärast main HEAD a4b5b2d14e456e6e83d4412b839ef330259cd048 ja 1081 lähtefaili vastavad; tracked index/tööpuu puhas. Eelmine ajatemplite ühilduvuse puudujääk on päris raportiga lahendatud.
- Päris read-only vaatlus: konto 277 MiB reservist 225 MiB on 9 avaldatud algfaili ning 52 MiB 13 aktiivse veebifoto reserv. Uue foto 29 MiB ei mahu 300 MiB piirile. Kuulutus 201 viis pilti/revision 6, 202 kolm/revision 2; pooleliolevad/aegunud katsed ja sessioonid olid null. Raport pole praeguse brauseri tegutseja ega Storage I/O vaatlus.
- Ühe kliendikomponendi parandus säilitab File-i omanikuvaate focus-lugemise ajal, peidab ootel uue valiku ajal vana eduteate ning jätab reset/journal/identiteedikaitse alles. Kohalikku valikut saab katkestada ka lugemisvea ajal. Native sisend on lubatud; nähtav nupp ja üleslaadimine säilitavad senised õiguskontrollid.
- Lisatud üks väike serveri SOURCE-lõpetamise moodul ja kaks sidumist: täpne kvoodikeeldumine → olemasolev sama emaseose koristaja → värske väiksem loendur → üks identne prepare. Püsiv append seob ühe piiratud töö tegeliku Next after()-iga. Tundmatut kirjutust ei korrata; olemasolev kviitung/ledger ja SQL jäävad autoriteetseks.
- 9/9 brauserijuhtu ja 31/31 serveripiiri juhtu PASS. Muutmata tegelik SQL kohalikus PGlite fixtures läbis 27 väidet:277→281→256 MiB, vana ja uus galerii ning kõik WEB-objektid säilisid. Tegelik Next after/AfterContext koos sünteetilise close/waitUntil elutsükliga läbis vastusejärgse ja request-abort'i sõltumatuse kontrolli. Päris pilve- ega OS-valijakatset ei tehtud.
- Üks kombineeritud production build PASS 26,42 s; neli rakendusfaili säilisid. Paigaldaja 4/4 sihitud kontrolli PASS reaalses ajutises Gitis/kohalikus remotes, sünteetilise build'iga. Sõltumatu lähteülevaatus ei leidnud takistust. Laiu vanu testisarju ei korratud.
- Üks uus app-only paranduspakett valmistatakse tegelikule 1081-failisele a4b5b2d lähtele; see ei käivita eelmisi paigaldajaid, ei vaja migratsiooni ega muuda limiite. Lõpliku ZIP-i kontroll tehakse pärast kogu sisu pakkimist ja säilitatakse väljaspool muutumatut arhiivi.
- Uuendatud on üks CURRENT_STATE ja sellest genereeritav üleandmine, praegune paigaldusjuhis, juhtumileping ja teadaolevad tööd. Engineering Standard täpsustus on põhjendatud: eksplitsiitse lisamise lõpetamine kasutab olemasolevat koristust, üksnes passiivne vaatamine/fookus seda ei käivita.
- Üks järgmine tegevus: Maci uuenda.py --publish, sama commit'i Verceli Ready, üks uus foto 201 kuulutusele ning galerii/avaliku vaate ja tegeliku aja kontroll. Täielik V2 keelekatvus ja üldine taustakoristus on endiselt eraldi lõpetamata tööd.


## 2026-11-07 — Frankfurdi tulemus ja foto kuvamise kattuv laadimine

- Kasutaja võttis f1745be foto valiku/reservi paranduse vastu: viis uut fotot,
  kümne foto piir ning nähtavus galeriis ja avalikus vaates on kinnitatud.
  Varasema viie mõõtmise 20,4 s keskmine on ajalooline võrdlus.
- Sama koodi Production redeploy pärast iad1 → fra1 seadistust on Ready.
  Päris image-verify Server-Timing total 7647,2 → 4345,2 ms; X-Vercel-Id
  arn1::iad1 → arn1::fra1. Üks uus lisamine võttis stopperiga 12 s.
  Eri katsete/failide mõõtudest ei tuletata kindlat püsivat keskmist.
- Serveriaudit ei leidnud põhjendatud vajadust muuta kontrollide lepingut.
  Uus väike kliendimuudatus alustab salvestuskviitungiga seotud WEB-foto
  kaitstud lugemist värske galerii lugemise ajal. Üks peidetud sama võtmega
  pildikomponent saab nähtavaks alles värske liikmesustõendi järel.
  Server, SQL, sõltuvused, limiidid, SOURCE-koristus ja päevik säilivad.
- Kontrolleri 50/50 ja tegeliku integreeritud Reacti Chromiumi 11/11 juhtu
  PASS. Peidetud foto ei anna edu/nuppe/loendurit; nähtavaks muutumine säilitab
  ühe päringu ning sama LI/IMG/Blob URL-i. Tühi galerii, lugemistõrge, uuem
  eemaldamine, identiteedi vahetus, unmount ja käsitsi kordus läbisid.
  Auth/RPC/Storage on katses sünteetilised; pilveteenuseid ei kutsutud.
- Kohalik 800 ms galerii + 1000 ms meedia viitekatse: 2116,5 → 1554,9 ms
  append-vastusest nähtava fotoni. See 561,6 ms ajavõit ei ole tootmise lubadus.
- Üks kogu portaali npm run build -- --webpack PASS 28,77 s; TypeScript ja
  27 staatilist lehte, neli kliendifaili/test/package/lock säilisid. Paigaldaja
  6/6 kontrolli PASS kõigi 1084 aktsepteeritud lähtefailiga, ajutise Giti,
  kohaliku bare-remote'i ja sünteetilise build'iga. Täpne lõplik ZIP kontrollitakse
  pärast pakkimist; selle hilisem tõend säilib muutumatu arhiivi kõrval.
- Uus eraldi selqiro-foto-kuvamine-20261107 pakk lahendab f1745be Macis
  täispikaks commit'iks ning kontrollib kogu lähtepuu/indexit enne kirjutust.
  Eelmisi pakke/päevikuid ei muudeta. CURRENT_STATE ja genereeritud üleandmine
  eristavad vastuvõetud tootmistulemust ning alles paigaldatavat uut parandust.
- Üks järgmine tegevus: uus uuenda.py --publish, selle commit'i Ready ning
  üks stopperiga lisamine testkuulutusele, kus on vaba fotokoht. Kuulutusel 201
  olevaid fotosid katse nimel ei kustutata. V2 täielik EN/ET ja üldine
  taustakoristus jäävad eraldi lõpetamata töödeks.


## 2026-11-08 — hobuse avaldamise r2 eelkontrolli parandus

- Esimese hobusepaketi kasutaja raport kinnitas `DATABASE_PRECONDITIONS_NOT_MATCHED`
  peatuse enne SQL-i, failide, build’i, commit’i ja push’i tegemist. Aluseks jäi
  keeleuuendus `92408b6ceb7a9fec3119d35a86c9bb47628acf22`, 1106 puhast faili.
- Ainult lugemise kataloogiraport lõpetas 10:42:37 UTC. ZIP-i manifest/CRC ja
  failiräsid kontrolliti, kõik 15 erinevusrida arvutati eraldi uuesti. 171
  funktsiooni kood/faktid, 5 struktuuri, 2 poliitika-autoriteeti ja 3 vaadet
  vastasid; erinevused olid viies ACL-is ja kahes automaatses rolliliikmesuses.
- Säilitatud baseline’i vaikeõigused ning kaks rolli loomise allikat selgitavad
  tootmise kuju. Kohalik testadapter kasutab PostgreSQLi enda rolli-DDL-i,
  eraldi supabase_admin bootstrap’i ja tavalist postgres paigaldajat. Kõik
  võrreldud kataloogifaktid kattuvad nüüd päris raportiga. Tootmise õigusi ei
  kirjutata vastavuse saamiseks ümber, kaitseid ei eemaldata.
- Seitse hobuse SQL-võimekusmoodulit ja kõik 499 rakenduse runtime-faili säilisid.
  Genereeritud SQL-is muutusid ainult sõltuvuste räsi ja täpne rollifaktide
  võrdlusväärtus. Muutmata ehitussisendite varasem build ja 162 Node-testi
  tõend säilivad; neid ei käitatud uuesti.
- Parandatud SQL-mudeliga läbis 9 tuuma- ja 8 avaliku/kontakti juhtu ning 21
  paigalduskaitse juhtu. Viimane koosneb 19 läbinud juhust ja kahest sihitud
  jätkukontrollist; ühe võimatu negatiivse testseadistuse algne peatus,
  parandus ja mõlema jooksu tõendid säilivad. Uuendaja 18/18 kontrolli läbisid,
  sh algse peatunud päeviku muutmatus ja eraldi uue väljalaske päevik.
- Uus pakett on `selqiro-hobused-20261108-r2`; vana ZIP ja päevikud jäävad alles.
  Täpne koostatud pakett ja lõplik ZIP kontrollitakse enne väljastamist;
  eraldi tarnearuandes säilivad täpsed baidid, testipiirid ja tulemus.
- Uuendatud on CURRENT_STATE, sellest genereeritav üleandmine, HOSTED_PORTAL,
  juhtumidokument, arhitektuur ja teadaolevad tööd. Järgmine on r2 paigaldus
  Macis, sama commit’i Ready / Production ja üks hobuse avaldamise/muutmise
  kasutuskatse. Teenused järgnevad ühe Avalda ning Minu ala Muuda/Salvesta vooga;
  töökuulutused hiljem.


## 2026-11-08 — hobuse halduse vastuvõtt ja muutmise viimistlus

- Kasutaja kinnitas ühise galerii, suurendamise, omaniku pisipildi, pildilingid,
  peatatud sisu muutmise ning eraldi 90-päevase uuendamise. Korduvat vastuvõttu
  nende punktide jaoks ei nõuta.
- Vana 3000-ms galerii käitumine tuuakse ühisesse komponenti. Hiire liikumine,
  puudutus ja navigeerimine kuvavad nooled; klaviatuurifookus jääb nähtavaks.
- Omaniku atomaarne lugemine tagastab olemasoleva faktilise kinnituse tõendi.
  Muutmisvorm saadab algse sündmuse viite, server kontrollib seda ettevalmistusel
  ja lõppkirjutusel. Algne sündmus/aeg säilib; uued tingimused vajavad eraldi
  nõusolekut. Uue kuulutuse esmast kinnitust ei asendata.
- Uus SQL-parandus ja paigalduspäevik on eraldi. Alus on eelmise halduse 1226
  faili ja receipt’idega kontrollitud tegelik Git-ahel. Uue paranduse paigaldus
  Macis ning Verceli Ready järgnevad; teenused on pärast viimistlust järgmised.
- Täpsed lõplike baitidega seotud kontrollid säilivad paketi kontrollraportis.


## 2026-11-08 — hobuse muutmisvaade avaneb kohe muutmiseks

- Kasutaja kinnitas noolte 3-sekundilise peitumise ja tagasituleku mõlemas
  galeriivaates ning varasema faktilise kinnituse kasutamise. Need eelmise
  viimistluse vastuvõtud on lõpetatud.
- Uus tähelepanek: vana lõpetatud salvestuse brauseripäevik taastas terminalse
  ekraani, jättes muutmisvormi lukku kuni all oleva „Muuda uuesti” vajutamiseni.
  Kasutaja soovib avada Muuda, kohe välju muuta ja vajutada Salvesta muudatused.
- Omaniku vorm võtab nüüd esmalt kasutusele kinnitatud sisu/galerii/revisjoni ja
  lõpetab täpselt selle terminalse toimingu automaatselt olemasoleva lukuga.
  Aktiivse operatsiooni lõpetaja oodatakse ära. Pärast edukat salvestamist saab
  edasi muuta; järgmine salvestus saab uue võtme ja kinnitatud revisjoni.
- Teise vahekaardi lõpetatud toiming ei kirjuta üle kohalikku salvestamata
  teksti ega omista sellele uuemat revisjoni. Kasutaja näeb laadimise teadet;
  serveri revisjonikaitse ja teadmata toimingu taastamine säilivad. Uus muudatus
  ei muuda esmast avaldamist, kinnitusi, SQL-i, galeriid ega tähtaja/staatusereeglit.
- Kolm sihitud kliendisarja 90/90 PASS, sealhulgas seitse editori/hooki/seansi
  elutsükli juhtu. Sõltumatu ülevaataja käivitas varasema 88-juhulise sarja ja
  vaatas üle kaks hiljem lisatud EN/ET renderdusjuhtu; rakenduskood ei muutunud.
  Sõltumatu ülevaatus ning kuus eraldi seansikatset läbisid.
  Next.js/TypeScript tootmiskooste PASS 28,983 s; 535 rakendusfaili räsi säilisid.
  Lint-võrdluses uusi vigu pole, kaks varasemat Reacti viga säilivad.
- Uuendaja 33/33 kontrolli läbisid päris ajutise Giti ja kohalike remote’idega.
  Uus source-only pakett kontrollib eelmise viimistluse 1252-failist puud ja
  privaatse raportiga leitud tegelikku commiti koos eelneva ahelaga. SQL-i ega
  Storage’i ühendust ei kasutata. Lõpliku paketi/ZIP-i kontroll säilib eraldi
  tarnearuandes; varasemad ZIP-id, SQL-failid ja paigalduspäevikud jäävad alles.
- Üks järgmine samm: uus selqiro-hobuse-muutmine-20261108 käsk, selle commit’i
  Ready/Production ning üks Muuda → kohe kirjuta → Salvesta → muuda uuesti
  kasutuskatse ilma eraldi avamisnuputa. Teenused järgnevad sama lihtsa vooga;
  töökuulutused hiljem. Maci rakendamist ega uut deployment’i veel ei väideta.


## 10.11.2026 — poerubriikide halduse jätkamine pärast katkestust

Kasutaja heakskiidetud sama töö jätkub. Taastati räsikontrolliga 1398-failine vastuvõetud baas ning kuus vastuvõtudokumendi deltat. Kadunud poolelioleva halduse baidid taastatakse eraldi kandidaadis; need saavad uued sihitud kontrollid. Varasemad väljastatud pakid säilivad. Maci, GitHubi, päris andmebaasi ega Verceli toimingut ei tehtud.


## 2026-11-10 — poe rubriikide haldus uues kandidaadis valmis

- Praeguse Minu alaga on ühendatud kinnitatud kasutaja/aktiivse identiteediga
  ülem- ja alamrubriigi loomine, nime muutmine ning lasteta rubriigi eraldi
  kinnitusega eemaldamine. Kuulutus, kirjeldus ja pildid säilivad.
- Uus väike kliendi/hooki/UI kiht ning eraldatud manage_my_store_category_v1
  RPC; õigused ja algne nimi/parent kontrollitakse serveris. Katkenud vastuse
  korral säilib sisestus ja kasutaja teeb lugemiskontrolli, automaatset uut
  kirjutust ei tehta. English/Eesti, mobiilipaigutus ja eraldi vahekaardi
  halduslink kuulutuse rubriigivalijas.
- Pärast katkestust taastatud täpne 1398-failine baas sai uue arenduskihi ja
  värsked tõendid: SQL runtime 17/17 ning install/drift 18/18, kliendi/hooki
  15/15, 13 muudetud runtime-faili lint, 610-sisendiline Next build 28,661 s
  ning Chromiumi neli English/Eesti kasutuskäiku PASS. Vanad etapi PASS-id
  ei asenda neid kontrolle. Täpne ulatus ja fixture'i piir on kuupäevakirjes.
- Uuendaja eelmise raporti 18/18 ja SQL-adapteri 13/13 sihitud kontrolli PASS.
  Lõplik manifesti tarnekatse ning inventar säilivad paketi kontrollid kaustas.
  Väljastatud varasemad pakid ja nende päevikud jäävad muutumatuks.
- Uuendatud on autoriteetne CURRENT_STATE, sellest genereeritud üleandmine,
  HOSTED_PORTAL, arhitektuur, teadaolevad piirid ja varasema kasutajavastuvõtu
  kuus dokumendimuudatust. Edul/peatumisel täpne privaatne Downloads-raport
  ja sama faili valimine Finderis jäävad iga uue uuendaja nõudeks.
- Järgmine on uus halduse pakett Macis, raporti sama commit'i Ready/Production
  ja üks ajutise rubriigi halduse tegelik kasutuskäik. Päris SQL-i, Maci,
  GitHubi, Storage'i ega Verceli muutust käesolevas ettevalmistuses ei tehtud.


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


Ülevaatus oli võrguühenduseta: manifesti, 51 algoleku ja 1398 algindexi kirje,
SQL-vastuste ning pilditõendite võrdlus. Rakenduse/SQL/build katseid,
paigaldajat ega pilvetoiminguid ei korratud. Algne ZIP säilib muutumatult.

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

Ettevalmistuse sõltumatu ülevaatus leidis, et esialgne taastelink üldisse
integreeritud muutmisvaatesse ei sobinud vana /sell loodud kuulutusele:
seal puudub uue avaldamistee kviitung. Seetõttu lisatakse väike eraldi
rubriigivaade olemasoleva kaitstud lugeja/valijaga. Esimese revisjoni testid ja
build jäävad oma revisjoni tõenditeks; parandatud taastetee saab eraldi kontrolli.

Lõpliku parandatud kliendi kontrollid: adapter/tegelikud handlerid 19/19,
renderdatud taastesihtkoht 10/10 ning pärast build'i Chromium 7/7 + 9/9 PASS.
Next build läbis 79.449 sekundiga, 616 sisendi räsi jäid muutumatuks.
Taastetee 1280/390 px vaated on loetavad. SQL runtime 18/18 ja install/drift
31/31; uuendaja aluse 9, SQL-adapteri 13, kliendimärgi 9 ning jätku/katkestuse
10 katset läbisid. Täpsed tõendid ja sünteetilised piirid on etapikirjes;
käesolev kohalik ettevalmistus ei kirjuta Maci või pilve.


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

Võrguühenduseta jätkuraporti ülevaatus läbis 26 kontrolli; täpne raporti SHA256 on 07854b1ad2faa249203729e812c0dd03a078ebf20043cd0ee2e58d7d414261b1. Raporti database_last_read/absent on rakenduseelne lugemine; lõppseis on database_after/applied ja database/verified. Uuendaja algne build/logi nimi, commit, push ja indexi räsid säilisid. Ülevaatusel ei käivitatud uut build’i, rakenduse/SQL/brauseri katseid, paigaldajat ega pilvetoiminguid. Dokumendid valmistati eraldi jätkupunkti; Maci lähtekoodi ega varem väljastatud pakki ei muudetud.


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



<!-- SELQIRO_HORSE_STORE_CATEGORIES_PREPARED_20261110 -->
## 2026-11-10 — hobuste poe rubriikide tervik ette valmistatud

Kasutaja volitatud järgmine samm ühendab olemasoleva hobuse muutmisvaate ja
avaliku profiili rubriigifiltri. Lisati väikesed UUID-lepingu/API/hook'i/kaardi
moodulid ning õhuke editori ühendus. Rubriigisalvestus säilitab pooleli oleva
teksti ja fotovaliku; ebaselge vastus nõuab lugemiskontrolli. Kinnitatud kogu
vormi reload loeb rubriigid uuesti; tühistamine säilitab töö.

Uus `horse_offer_store_categories` ja owner RPC-d kontrollivad serveris
salvestatud aktiivset identiteeti, omanikku või aktiivset äriliiget ning kogu
valikut. Category FK eemaldab ainult seoseid. Hobuse sisu/olek/tähtaeg/fotod
ja varasem haldus-RPC jäävad muutmata. Profiili uus v2 arvestab kanoonilisi
hobuseid; v1 leping/parser säilivad avatud vanade klientide jaoks.

SQL runtime 25/25 ning install/drift 34/34 PASS; API/ReactDOM 11/11 PASS.
Lõplik build 23.405 s / 626 sisendit PASS. Build'i järel Chromium 153 6/6 PASS,
101 runtime-sisendi räsid sobivad; English/Eesti ja desktop/390 px.
Auth/PostgREST/avalduse piirid on sünteetilised, välisvõrgupäringuid ja
konsoolihoiatusi/-vigu 0. Native SQL mitme sessiooni ajastust ei tõendatud.

Uuendaja kontrollib täpset adfa3ae/1475-failist alust ja eelmist lõpetatud
privaatraportit. SQL-first lisandus → eraldi verify → source/build → commit/push.
Alusraporti 11, SQL-adapteri 13 ja jätku 10 sihitud kontrolli PASS; lõpliku
manifesti päris kohaliku Giti/indexi/backup/commit/remote'i käigu tõend on pakis.
Peatumisel näidatakse unikaalset SAADA SEE FAIL raportit ja valitakse see Finderis.

CURRENT_STATE, genereeritud üleandmine, HOSTED_PORTAL, uus järjepidevuse kirje,
arhitektuur ning pikkade dokumentide uus ettevalmistuse päis on täiendatud.
Eelmise etapi vastuvõtu delta kantakse uue pakiga kaasa; vanad kirjed ja pakid
säilivad muutmata. Vana soovitusfail on tähistatud ajalooliseks kavandiks.

Maci rakendus, uus commit/push, SQL-i paigaldus, deployment ja kasutajavastuvõtt
on veel kinnitamata. Järgmine tegevus on uue paki üks käsk ja selle järel üks
olemasoleva avaliku hobuse salvestus/profiilifiltri katse. Teenuseid ega üldist
fotode taustakoristust selle sammuga lõpetatuks ei märgita.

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

Raporti algfail säilib: 229019 baiti, SHA256
`d4055d78a78aaee0a3f191bfa2c47cde3ad9ea46436b19df2e3605723b9b12c3`.
Üks SQL apply sai kinnitatud vastuse, eraldi verify kinnitas applied seisu,
10 kaitset ning 3 säilinud invarianti. Storage'i toiminguid ei tehtud.
Paigalduspaki, raporti ja uuendaja kontroll oli ainult lugemine/räsivõrdlus;
olemasolevat runtime'i, build'i, SQL-i, Git-push'i ega kasutuskatset ei korratud.
CURRENT_STATE ja sellest genereeritud üleandmine, HOSTED_PORTAL ning käesolev
päevik on uuendatud uues dokumentide jätkupakis. Varasemad pikad dokumendid,
päevik ja väljastatud ZIP säilivad bait-baidilt.


<!-- SELQIRO_PROVIDER_CONTROLS_READONLY_PROBE_PREPARED_20261113 -->
## 13.11.2026 — logi katkestussündmus ja eraldi ainult lugemise kontroll

Uus olemasoleva Supabase logi eksport `supabase_logs.json` on 251119 baiti,
SHA256 `51ada5cd565387c6ea73cd50366ee0cc70fd39a93da1d152b8075af4e6c9bbed`.
Kõik 11 rida vaadati läbi. PostgreSQL 57014 `canceling statement due to user request`
on 14:16:15.901 Europe/Tallinn, 0,143 s enne recovery CLI exit 1 lõpu ajatemplit.
Algatajat ega otsest sessiooni seost eksport ei sisalda; inimese tegevust sellest
ei järeldata. Kohalik 180 s piir ei täitunud. Kaks plan-päist säilitavad kestused,
kuid kolm pikka event_message välja on 80003 märki ning lõpevad kärpemärgiga.
Kogu nähtav SQL vastab muutmata apply algusele; tegelik plaan ja JIT-andmed puuduvad.

Recovery 14:16:35 raport fe924a… jääb viimaseks esitatud Maci tõendiks:
verify absent, kõik 16 kaitset tõesed, samad invariandid; selle uuendaja
source/build/commit/push etapid ei alanud. Algne 955c935 teenuste kehtivuse
vastuvõtt säilib. Uut peitmise/blokeerimise paigaldust ega veebikasutust ei väideta.

Ette on valmistatud eraldi `selqiro-pakkuja-peitmine-kontroll-20261113` pakk.
See teeb kolm READ ONLY päringut: praegune metaandmestik ja advisory-luku kokkuvõte,
muutmata kontrolli SELECT-i EXPLAIN ANALYZE FALSE plaan ning sama SELECT-i
lugemine SET LOCAL jit=off seadega. Kõik 16 kaitset, räsivalemid, invariandid ja
hosted-konteksti leping säilivad. SQL statement_timeout on 20 s, CLI piir 90 s;
globaalseid seadeid, paigaldusskeemi, portaali lähtekoodi ega Giti ei muudeta.
JIT-i mõju jääb hüpoteesiks, mida uus vaatlus aitab uurida.

Skript peab alles kontrollima mõlema varasema päeviku täpseid baite, räsi,
inode'i ja metaandmeid ning hoidma olemasolevad lukud ainult lugemiseks avatuna.
Maci järelmõõtmist pole veel tehtud. Iga jooks saab oma uue privaatse nonce-kausta,
aruande unikaalse Downloads-koopia ja täpse `SAADA SEE FAIL` rea/Finderi valiku.
Viimase salvestuse vea korral märgitakse säilinud raport võimaliku varasema etapina.

Sihitud kohalike kontrollide täpsed tulemused ja sisendräsid: vt checks.
Vanu rakenduse build'e, äriteste, paigaldajaid ega teenuseühendusi ei korratud.
See diagnostika ei muuda rakenduse lähtekoodi ega vaja uut rakenduse buildi.
Uut skripti pole Macis ega pilves käivitatud. Järgmine üks käsk on uues
`docs/continuity/HOSTED_PORTAL.md` failis; saadetakse täpselt selle jooksu raport.
Algset ega recovery `--publish` käsku praegu ei korrata ning vanu faile ei kustutata.

Need on uue eraldi kontrollpaki dokumendid, mitte Maci/Giti dokumentatsioonimuudatus.
CURRENT_STATE uuendati ja üleandmine genereeritakse üksnes sellest seisukirjest.
Kõik selle sissekande eelnevad 119426 päevikubaiti säilivad muutmata; senised
NEXT-, oote- ja avaldamisjuhised on ajalugu. Väljastatud varasemaid pakke ei muudeta.


<!-- SELQIRO_PROVIDER_CONTROLS_OPTIMIZED_PREPARED_20261113 -->
## 13.11.2026 — lugemiskontroll vastu võetud, kontrollpäringu parandus ette valmistatud

Maci 15:26:39 raport (29868 B, SHA256
`3415a99e13217300291e09bce19cdcc583f92f4f373601b8decc8e0bc8857f0f`)
lõppes complete_readonly olekus. Kõik kuus lugemiskutset õnnestusid.
Pilve seis on endiselt absent ja kõik 16 kaitset tõesed; vastus võrdub
varasemate raportite kontrolliga. Algse ja recovery-päeviku täielikud baidid,
räsid, inode ja metaandmed säilisid mõlema hoitud lugemisluku all. See on
Maci jooksu saadud tulemus, mitte enam üksnes paigaldaja koodi lubadus.

Maci main/HEAD on 955c935 ja git status puhas. Origin-konfiguratsioon vastab
kinnitatud sihile; probe ei teinud uut täielikku 1607 faili/indexi räsikontrolli
ega GitHubi remote-main võrdlust. DB/source/Storage kirjutusi, buildi,
commit/push’i, deployment’i ega paigalduse jätkamist ei toimunud.
Viimane vastu võetud veebiversioon on teenuste aastase kehtivuse 955c935.

Metadata, plaani ja kontrolllugemise CLI kestused olid 7,257 / 14,471 / 13,363 s.
JIT oli juba konfiguratsioonis off. ANALYZE FALSE plaanil oli 4355 sõlme,
733 initplan’i, 457 subplan’i ja planeerimisaeg 445,744 ms; päringut see ei
täitnud. 63 veeru struktuurikuju vastas fixture’ile, kuid kolme veeru ACL-i
olemasolu erines. Kogu skeemi/õiguste võrdsust ega JIT-ist tingitud varasemat
katkestust ei väideta. Varasema logi 57014 sündmus on recovery tõrkega ajaliselt
kooskõlas; katkestaja päritolu jäi ekspordis määramata.

Uus eraldi parandus kasutab sama 122 tee delta ja kõigi 12 SQL-runtime-mooduli
muutmata baite. Muutuvad kontrollpäringu koostamine (11 CTE materialiseerimine),
range ühe rea / true tulemust nõudev kolm tehinguväravat, tarne kaitsed ja
viis jooksvat dokumenti. Kataloogi faktid, räsivalemid, 16 kaitset ning
24 tunni peitmise ja eraldi blokeerimise tooteleping säilivad.
Uue SQL-i 11/11 sihitud kontrolli (14 range värava alajuhtu) on PASS; sama
disposable keskkonna plaan vähenes 4623 sõlmelt 1075-le. See ei ole tootmise
plaani uus mõõtmine ega täitmisaja võit. Täpsed kontrollid, sisendräsid ja piirid on
uue paki kontrollid/ kaustas; vanu rakenduse teste ega paigaldajaid ei korrata.

Uue väljaande oma päevik seob ühe uue katse kõigi kolme täpselt läbi vaadatud
raportiga. Kõiki kolme varasemat päevikut hoitakse kogu jooksu jooksul
O_RDONLY lukuga ning nende baite kontrollitakse uuesti. Täpse värske absent'i
ja oma varasema kirjutuseta seis lubab ühe apply-katse; oma intent'i ei
taasesitata. Applied nõuab eraldi verify'd. Alles verified-tulemusest võivad
alata source/build/commit/push; sama advisory-lukk ja värske täielik Git-kontroll
kaitsevad vahepeal muutunud seisu eest. Raport on privaatne unikaalne Downloads-
koopia, mille täpne tee kuvatakse SAADA SEE FAIL real ja valitakse Finderis.

See uus parandus on ette valmistatud, Macis/pilves käivitamata. Üks järgmine
käsk on uues HOSTED_PORTAL.md-s: parandus-paki uuenda.py --publish. Peatumisel
saadetakse selle jooksu täpne raport; vanu originaal-/recovery-käske ega
lõpetatud probe’i automaatselt ei korrata. Kontosid, sisu, fotosid, sõnumeid,
päevikuid, intente ja varasemaid raportikoopiaid ei kustutata.

CURRENT_STATE on uuendatud, üleandmine genereeritakse olemasoleva
render_current_handoff.py abil ainult sellest seisukirjest. Kõik selle
sissekande eelnevad 122339 väljastatud probe-paki päevikubaiti säilivad muutmata.
Väljastatud pakid ja raportid ning ajaloodokumentide baidid säilivad; nende
vanad ootel-, NEXT- ja käivitusjuhised ei ole praegune tööjärg.


<!-- SELQIRO_PROVIDER_CONTROLS_PROFILE_PLACEMENT_20261113 -->
## 13.11.2026 — 40ceac78 paigaldus vastu võetud ja profiilimenüü paigutus täpsustatud

Maci 16:05:27 raport dfefda11c1ff922c397647eaf24afb95968729a465c182d02a415f67753e433e
(262247 B) seob optimeeritud väljaande manifesti 1f85c82b5440ad8b4636ef53a08478370d69110bb0e45a4db605d60775b18ba2.
Database verified, build passed, commit/push
`40ceac78deb255d8006244ae232652956b92bea0` on kinnitatud. 16:07:49 pilt
näitab sama 40ceac7 Ready / Production seisu. Lähtepuu on
44f8042ccefbd78bd80a212398504cc5b4ef6c8a, 1696 faili. Uus paigaldus ei
jätnud allikaid vana 955c935 juurde: see on nüüd ajalooline parent.

Viis transpordikäsku sisaldasid kaht repository_read’i ning preflight/apply/verify
kutseid kestusega 7,453 / 7,207 / 7,272 s. Eraldi verify andis applied,
kõik 16 kaitset ning säilinud pilve invariandid. Need ei ole SQL-i benchmark.
122 preimage’i, täielik algindex ja lõplik lähte/indexi/commit’i/remote’i
kontroll on seotud täpse runneri baitidega. Kolm vana päevikut säilisid
lugemislukkude all; Storage’i toiminguid ei tehtud. Vanu pakke ei muudeta.

Kasutaja näitas kaartidel ning profiilil menüüd ja ütles, et pole toiminguid
veel katsetanud. Seetõttu on kinnitatud deployment ja nähtav UI, kuid
peitmise, Undo, blokeerimise, sõnumikeelu ja aegumise kasutusvastuvõtt ootab.
Kasutaja uus püsiv paigutusotsus: ühine 24h peitmise / eraldi blokeerimise
menüü ainult avalikul profiilil; eemaldada tava-, hobuse- ja teenusekaartidelt.
Vestluse senine blokk ning Minu ala tagasivõtmine/haldus säilivad. Vaatamiste
koguse lävendit või uut jälgimist ei lisata.

Uus UI-kandidaat kasutab sama olemasolevat profile-sihti, serveri õigusi,
24h tähtaega, otsingufiltrit ja revision’iga kaitstud toiminguid. SQL-i,
RPC-sid, andmebaasi ega Storage’it ei muudeta. Source-only runner kontrollib
värskelt 1696 faili alust ja viimast edukat privaatraportit, hoiab selle
lugemislukku ning teeb lähte/build/commit/push’i. Andmebaasi- ja Supabase
CLI-kutseid on 0; vana SQL-i paigaldajat ei korrata.

Uue kohaliku UI production build: PASS, 25,276 s, 675 sisendit, drift 0;
sünteetilised teenuseväärtused ja olemasolevad lukustatud sõltuvused.
Sihitud DOM-i ja tarne täpsed tulemused on paki kontrollid/ kaustas. Uut
Maci kirjutust, commit/push’i, Vercelit ega kasutuskäiku veel ei väideta.
Järgmine üks käsk on selqiro-peitmine-profiilile-20261113 paki uuenda.py --publish;
saadetakse selle jooksu täpne SAADA SEE FAIL raport.

Uuendatud on CURRENT_STATE, sellest olemasoleva generaatoriga handoff,
HOSTED_PORTAL, VIEWER-jätk, arhitektuuri UI-paigutuse lõik ja AI_MEMORY otsus.
Eelmised kolm jooksvat dokumenti säilivad history/provider-controls-accepted-20261113/
all koos preservation.json räsitõendiga. Käesoleva sissekande eelnevad
125991 päevikubaiti ja muud varasemad ajalookirjed säilivad muutmata.
Kontosid, sisu, fotosid, sõnumeid, päevikuid ega raportikoopiaid ei kustutata.

<!-- SELQIRO_PROVIDER_CONTROLS_CONSISTENCY_REVIEW_20261113 -->
## 13.11.2026 — 371f4f4 lähteuuendus vastu võetud, blokeerimiskäigu ajajärg täpsustamisel

Maci 19:07:30 raport (253706 B, SHA256
`668d0f1f7c59ae4e684045fce6905df8acbefe7b6b34bbcbe16886d58457de8f`)
seob profiilile koondamise väljaande manifesti
`2ca5d4a86150f261baed7ddd140b9e09a582e3195a95612e9756d9a745073e2f`.
Stage complete, build passed ja push verified; commit
`371f4f4cc1ff62ecadb14d19bf5c8004cff256ea`, ainus parent 40ceac78.
Lähtepuu `57dd09fecd9258c05bebc985394532f203449e99`, 1701 faili.
Täielik 1696 kirjega algindex, 23 preimage’i, 18 asendust/5 lisandust/0 kustutust
ja puu on kontrollitud. Maci lõppkontroll ja remote-main’i võrdsus on seotud
saadud raporti ning täpse runneriga; uut Maci/GitHubi lugemist audit ei teinud.

See lähteuuendus ei teinud andmebaasi-, Supabase CLI- ega Storage’i toiminguid.
Eelmise eduka optimized-päeviku täielikud baidid, räsi, inode ja metaandmed
säilisid läbi uue jooksu hoitud lugemisluku all. Kolme veel vanema päeviku
säilimine jääb eelmise raporti ajalooliseks tõendiks. SQL applied/16 kaitse
viimane tõend pärineb 40ceac78 paigaldusest, mitte uuest SQL-lugemisest.
Uue 371f4f4 commit’i Vercel Ready / Production on eraldi kontrollimata;
varasema 40ceac7 Ready pilt ei tõenda uut deployment’i.

Kasutaja kinnitas peitmise ja Näita uuesti õnnestumise. 19:10:45 profiili
õnnestumisteade ning 19:12 Minu ala, tagasivõtmise dialoogi ja taas nähtava
kuulutuse järjestus toetavad seda vastuvõttu. Tegelikku 24 tunni möödumist
pole vaadeldud. Kasutaja kirjeldas eraldi mitme seadme blokeerimiskäiku:
blokeerija ei saanud saata, teine telefon sai enne värskendamist saata,
kuulutused ilmusid avalehel tagasi ja uuesti blokeerimise/värskendamise
järel toimis. See ei määra iseenesest serveri mutatsioonide järjekorda.

19:17:40 pilt näitab avatud Eemaldada kasutaja blokeering? dialoogi ja tollast
aktiivse oma bloki teadet; kinnitamise klikki ega lõpetatud eemaldamist pole
pildil. 19:21:34 pildil on 19:21 saabunud sõnum. Üks järgmine samm on küsida,
kas eemaldamine kinnitati ning kas enne seda sõnumit oli uus blokeerimine
juba kinnitatud. Dialoogi avamine, hilisem lehe värskendamine ega nähtav
sõnum ei tõenda üksi aktiivsest serveriblokist möödumist. Pildifailide kellaajad
ei ole sõltumatult kontrollitud serverisündmuste ajatemplid.

19:24:03 pildil on profiili päis/menüü olemas, kuid kuulutuste osa kuvab
Kuulutusi ei saanud laadida. Tegelik rada kasutab marketplace V2 lugejat,
mitte vana kasutamata profiilihooki; konto/revision’i võtmed ja katkestamine
on allikas olemas. Üldteade ei erista transporti, RPC-tõrget ja range vastuse
parsija tõrget. Selle eraldi lugemisvea konkreetne põhjus on lahtine.

Piiratud allikaudit leidis V2 send’i blokeerimiskontrolli ning mõlemat suunda
kontrolliva messages BEFORE INSERT kaitse ka legacy insert’i jaoks.
Värskendus ei ole serveri lubade tõend. Samas puudub vanema vestluse/legacy
sõnaselgel unblock-kirjutajal oodatava block id/created_at versioonikontroll
(CAS): hilinenud eemaldamistaotlus võib puudutada vahepeal taas loodud oma
blokki. Uus profiili/halduse setter kontrollib konkreetset versiooni.
See on eraldi kinnitatud allikaleid, mitte juhtumi tõestatud põhjus.
Üle vaadatud lugemis-/saatmisteedel automaatset unblock’i ei leitud;
pilve hetkeõigusi ega konkreetse juhtumi mutatsioonide ajalugu ei loetud.

Uued tõendid asuvad eraldi töökausta
work/selqiro-provider-controls-consistency-20261113/checks/ all:
profile-result-review-20261113-190730.json (28 võrdlust PASS, 51 pinitud
sisendit, drift 0; SHA256
275aaed6c829a8791ea9a86a2b9c5703cf14ec7f51a7089da98834e81bd63606),
root-consistency-review.json, client-consistency-review.json ja
client-block-writer-addendum.json. Need eristavad paigalduse PASS-i
lahendamata kasutuskäigust. Uusi teste, buildi, paigaldajaid, sõnumi saatmist,
blokeerimist või pilvetoiminguid ei käivitatud.

Valmis on ainult eraldi continuity-overlay: uus CURRENT_STATE, sellest
olemasoleva render_current_handoff.py puhta render-funktsiooniga handoff
ning see append-only päevik. Macis neid dokumente ei rakendatud ega
commititud; runtime’i ja SQL-i ei muudetud. Kõik selle sissekande eelnevad
129008 päevikubaiti säilivad bait-baidilt. Külmutatud profile-kandidaat,
väljastatud pakid ja raportid jäävad muutmata. Eelmise HOSTED_PORTAL-i
profile-paigalduskäsk on juba lõpetatud ajalugu, mitte praegune järgmine töö.
Vanu publish-/SQL-/recovery-/probe-käske ei korrata; sisu, kontosid, pilte,
sõnumeid, päevikuid, intente ega raportikoopiaid ei kustutata.

<!-- SELQIRO_PROVIDER_CONTROLS_UNCERTAIN_HISTORY_20261113 -->
## 13.11.2026 — kasutaja täpsustus jätab vana blokeerimiskatse ajajärje lahtiseks

Kasutaja mäletab, et 19:17 eemaldamise dialoogis ei vajutanud kumbagi nuppu,
jättis toimingu pooleli ja avas postkasti, kuid ei saa seda kindlalt väita.
Sellest ei järeldata kinnitatud unblock'i, kasutaja eksimust ega serveri
blokeeringu läbimurret. Sama mälu täpsustust enam ei küsita.

Järgmine samm on üks kitsas kahe olemasoleva testkonto kasutuskatse, millel
on selge algseis ja kinnitatud tegevuste järjekord. Telefonivestlus avatakse
enne arvutis kinnitatud blokki. Arvutis kontrollitakse Minu ala värske
lugemisega bloki säilimist; telefonile käsitsi refresh'i ei tehta. Ühe
selgelt eristatava testsõnumi puhul eristatakse kirjutamisnuppu, saatmiskatset
ja tegelikku saaja postkasti saabumist. Ebaõnnestumise korral säilitatakse
seis ja ajajärg. See ei ole tööriista kaudu sõnumi saatmine ega uus paigaldus.

Peitmise/tagasivõtmise vastuvõtt, 371f4f4 build/push'i tõend, uue commit'i
Ready-tõendi piir, eraldi vanemate unblock-kirjutajate versioonikontrolli
puudus ning profiili kuulutuste laadimisviga säilivad eelmise kirjeldatuna.
Ajalooline katse jääb ebaselgeks ka siis, kui uus kitsas kasutuskatse õnnestub.
Muudeti ainult eraldi ettevalmistatud järjepidevusdokumendid; Maci lähtefaile,
runtime'i, SQL-i, pakke ja raporteid ei muudetud. Käesolev kontrollitud
kasutuskatse on ette valmistatud, mitte veel kasutaja poolt läbi tehtud.

<!-- SELQIRO_PROVIDER_CONTROLS_TWO_DEVICE_ACCEPTED_20261113 -->
## 13.11.2026 — avatud telefoniga blokeerimise ja taastamise kasutuskäik vastu võetud

Kasutaja korduskatse: Garaazi telefon oli Taivo Garaazi vestluses enne uue
blokeeringu seadmist. Teise poole blokeeringu ja selle eemaldamatuse teade
ilmus kasutaja sõnul kohe; kirjutada ei saanud kumbki pool. Blokeeringu
emaldamise järel taastus telefonis kirjutamisvõimalus. See üks kontrollitud
kasutuskäik on vastu võetud; varasemat 19:17–19:21 ajajärge ei rekonstrueerita
uue katse alusel. Peitmise ja tagasivõtmise varasem vastuvõtt säilib.

20:02:30 arvutipilt toetab enda seatud bloki teadet ja mitteaktiivset
sisestusala ning säilinud sõnumiajalugu. Nähtav 19:21 kirje on varasem ajalugu.
20:02:48 postkasti veateade kaob ja 20:03:01 loend on taas nähtav; Garaazi
real on endiselt saatmise keeld. Uus tõend:
work/selqiro-provider-controls-consistency-20261113/checks/
two-device-acceptance-20261113-2003.json (3876 B; SHA256
`a67304fbc3fdbdbaea86f3bdacef7ab49fa26fe7c57712c7e3ff1af8408d740e`).
Telefoniteade/taastumine tugineb kasutaja kirjeldusele, mitte telefoni
kuvatõmmisele. Uut otsest INSERT-, DELETE-, pilvekataloogi või Vercel
Ready kontrolli ei tehtud; sellist tõendit sellest katsest ei järeldata.

Postkasti piiratud allikalugemine leidis, et üldine värskendamisviga tekib
aktiivse load() tõrke korral. Nähtav esileht loeb iga 7 s järel uuesti,
edukas vastus kustutab teate; quiet retry ajal eelmine teade säilib.
See sobib piltidel taastuva loendiga, kuid ei tõenda võrgu/RPC/parsingu
algset põhjust ega anna alust tõrget lihtsalt peita. 19:24 profiili
kuulutuste laadimisviga jääb eraldi põhjusega lahtiseks.

Üks järgmine tehniline muudatus on varem tuvastatud vanemate vestluse/legacy
unblock-kirjutajate versioonikontrolli ühtlustamine: hilinenud eemaldamine
ei tohi kustutada hiljem taas loodud enda blokki. See lähtekoodileid pole
kummagi kasutuskatse tõendatud põhjus. Toimiva kahe seadme katse kordust ei
paluta. Uue kliendi/serveri üleminek vajab oma kitsast kontrolli.

Muudeti ainult eraldi ettevalmistatud CURRENT_STATE-i, sellest genereeritud
handoff'i ning append-only päevikut. Kõik selle lisandi eelsed päevikubaidid
säilivad. Macis pole dokumente rakendatud ega uut commit/push'i tehtud;
väljaantud pakid, allikad, varasemad raportid ja sisu säilivad.


<!-- SELQIRO_BLOCK_REMOVAL_CAS_PREPARED_20261113 -->
## 13.11.2026 — kõigi blokeeringu eemaldamiste täpne versioonikontroll, ettevalmistatud

Kasutaja „teeme järgmise” autoriseerib varem allikast leitud kirjutuspiiri
paranduse. Alus on Macis vastu võetud 371f4f4, 1701 faili; selle build/push on
raportis kinnitatud. Peitmine/tagasivõtmine ning juba avatud telefonivestluse
kahepoolne blokeerimine/taastumine jäävad vastu võetud kasutuskäikudeks.
Varasema ebaselge katse ja postkasti/profiili mööduvate lugemisvigade põhjust
see muudatus ei diagnoosi.

25 runtime-failis (18 asendust, 7 uut väikest moodulit) on V2/legacy vestluse,
poeprofiili ja halduse eemaldamine ühendatud olemasoleva provider CAS-iga.
Kinnitus seob nähtud bloki ID ja täpse mikrosekunditega ajatempliteksti.
Muutunud/kadunud rida ei suuna vana kinnitust automaatselt uuele blokile.
Üks kirjutuskatse; ebaselge vastuse järel ainult selgesõnaline lugemine.
Vestlus kasutab tegelikku salvestatud peer-kontot, profiil oma serveri resolverit.
Mustandi/saatmise/lugemise senine prefix ja 12 kaitstud runtime-moodulit säilivad.

Uus eraldi supabase/repairs/20261113_block_removal sulgeb vana boolean-false
kirjutaja, brauseri otse-DELETE/UPDATE/TRUNCATE ning ID/aja ja sequence UPDATE
muutmise. Paaripõhine INSERT/idempotentne blokeerimine säilib. CAS-setteri
ainus kustutus delegeerib piiratud NOLOGIN/NOINHERIT/NOBYPASSRLS helperile;
invoker-trigger takistab vana JWT-kontekstiga defineri DELETE-t. Ajutine
schema CREATE ja SET/INHERIT eemaldatakse; täpselt pinitud postgres creator
ADMIN-only kirje (set=false, inherit=false) võib jääda. Hoolduse DELETE erand
nõuab postgres/service_role'i ning tühje JSON/sub/role JWT seadeid. Usaldatud
service-role UPDATE/TRUNCATE/sequence hoolduse üldpiiri siin ei muudeta.
Paigaldus ei kirjuta kasutajate eelistusi ega sisu. Vanad SQL-allikad on muutmata.

Kliendi 10 sihtkatset, 5 ReactDOM-kasutusjuhtu ning TypeScript 5.9.3 läbisid.
Next 16.2.1 webpack build läbis 24.062 sekundiga (683 sisendit, drift=0).
SQL-i 12 runtime- ja 7 installation/tamper-katset läbisid. Vana defineri keha
kloon jõudis uue triggerini ja keeldus; päris paralleelseid sessioone ei testitud.
Uued 13 receipt/report- ja 12 marker-transpordi kontrolli läbisid. Lõpliku
manifesti ajutise Giti tarnevoo ning sõltumatu review PASS on väljaande lõppvärav;
täpsed tulemused tulevad paki kontrollid/ failidest, mitte selle kirje olemasolust.
Native-brauseri/CSS-i katset ega live-sõnumite/SQL/Storage/CLI toimingut siin ei olnud.

Tarne järjekord: värske täpne lähte/HEAD/index/remote kontroll ja viimase eduka
profile-päeviku hoitud lukk → ainult lugemise metadata preflight → uus klient,
build, commit/push → täpne avalik kliendimärk → värske kontroll → üks SQL-intent
ja üks tehingukatse → eraldi tulemuse lugemine. 55 s markeriootuse jätk ei korda
lõpetatud build'i/commit'i/push'i. Teadmata SQL-tulemus ei anna kordusluba.
Public marker ei ole Verceli Ready/deployment-ID tõend ega uuenda vanu vahelehti.
Raporti cleanup_mode held on säilitatud lepingu silt, mitte uus koristuse vaatlus.

Uuendatud CURRENT_STATE, sellest genereeritud handoff, HOSTED_PORTAL, arhitektuur
ja püsireegel. Kolm täpset varasemat continuity-faili säilivad uues history-kaustas;
kogu varasem dev-log ja lisatud kasutuskatse üleandmine säilivad muutmata prefix'ina.
Uus pakett selqiro-blokeeringu-kontroll-20261113 on ettevalmistatud. Selle Maci
rakendamine/build/commit/push, SQL closure ja Ready on veel kinnitamata.
Järgmine tegevus on HOSTED_PORTAL-i üks uus käsk, täpne jooksuraport ja sama
commit'i Ready, seejärel ainult uus hilinenud kinnituse kasutuskatse.


<!-- SELQIRO_BLOCK_REMOVAL_AUTH_REPAIR_PREPARED_20261114 -->
## 14.11.2026 — klient 29b2457 avaldatud; SQL-i õiguste põhjus kinnitatud; eraldi parandus

14.11 15:50 raport kinnitab uue täpse eemaldamise kliendi Maci build’i ja
commit/push’i 29b2457893d6fa9bab2756533319fdc13b841840. Selle commit’i
Ready / Production kuvatõmmis on vastu võetud. 16:12:12 ja 16:12:20
kaks HTTP 200 vaatlust sisaldasid täpset avalikku kliendimärki. Seega vana
kliendi ooteolek on lahendatud; sama build’i/commit’i/push’i kordust ei tehtud.

16:12 raport: 283347 B, SHA256
098ab6ba0a1b040a2c8774453500a020dd8aff700a479433f7a281bd08466704.
Kõik 15 varasemat käsukirjet ning 12 markerivaatlust säilivad prefiksitena.
Uues raportis on 23 käsku, sh täpselt üks SQL apply. Apply kestis 6.997 s,
exit 1, stdout 274 B, stderr 27 B; 180 s piiri ei saavutatud. Eraldi verify
näitas 16:12:33 algset absent-seisu, kõiki üheksat kaitset ning sama kolme
invarianti/dependency/capability räsi. Vana päevik säilib stopped_preserved,
database unconfirmed, outcome unknown ja oma püsiva SQL-intent’iga.

Kasutaja logi supabase_logs (1).json (75037 B, 24 kirjet; SHA256
a26e30134fbbce26bfd6d5aa61fdef8bcaa6fb9ef1e1153d15aa9801ea40f934)
seob täpse 63729-baidise apply.sql räsiga
be9875629c007fa0407ecca4452beccab601bff2b8e588f9588a5bad412ed4cc.
14:12:26.699 UTC hoiatused 01007 kinnitavad, et auth-skeemi ja uid-funktsiooni
õigusi ei antud. 14:12:26.771 UTC 55000
BLOCK_REMOVAL_INSTALLED_STATE_NOT_VERIFIED katkestas tehingu. See pole
kasutaja käsuviga ega tõend CLI timeout’ist. Hilisemad 14:41/14:43 lukuootused
on eraldi sündmused ning neid ei käsitleta selle tõrke põhjusena.

Eraldi paranduse selqiro-blokeeringu-parandus-20261114 SQL-alamkataloog
20261114_block_removal_auth jätab kogu vana 20261113 SQL-i muutmata.
Uus privaatne nullargumendiga postgres-omanikuga funktsioon kasutab olemasolevat
auth.uid() lahendust ning annab EXECUTE ainult kitsale CAS-kirjutajale ja
omanikule. RLS, helper ja trigger kasutavad sama silda. Auth ACL-i ega
require_actor’i lepingut ei muudeta, JWT-parsimist ei dubleerita ning
püsivat SET/INHERIT-õigust ei laiendata. Täpsed serveri paigalduse kontrollid säilivad.

Uue runneri piir: vana ebaõnnestunud päeviku muutmata hoitud lugemislukk,
värske 29b2457 Git/index/lähte/remote kontroll, algne DB absent samade
invariantidega ning olemasolev avalik kliendimärk; piiratud SQL-i ja
dokumentide rakendamine tööpuusse,
uus kontroll, üks kaitstud apply-intent ja katse, sõltumatu verify ning
piiratud Git-staging ja commit/push. Oma uue rakendunud SQL-i järel katkenud allikalõpetus
võib ainult kontrollida ja lõpetada, mitte SQL-i korrata. Kliendi build’i ega
läbitud klienditeste ei korrata. SQL/docs delta tõttu ei nõuta uut Ready-pilti.

Kohalikud uued kontrollid: PGlite PostgreSQL/WASM piiratud postgres-paigaldajal
13 runtime-juhtu ning 7 paigaldusjuhtu koos 11 rikkumiskatsega PASS.
Auth kasutusõigus on olemas, aga grant-option puudub. Täpne vana SQL
kordas mõlemad 01007 hoiatused, 55000 järelkaitse ning rollback’i algseisuni.
Auth owner/ACL/definitsioon, kontrollitud kasutajaread ja kolm enne/pärast
invarianti säilisid. SQL-tõendite sisendräside erinevusi ei olnud. Runneri
24 sihitud andmebaasi-, diagnostika- ja protsessijuhtu läbisid.
Täpsed SQL-tõendid on uue alamkataloogi result-failides; väljaande lõplik
manifesti/lähte/loaderi/Giti/päeviku kontrollseos ja integratsioonitulemus on
kontrollid/loplik-kontroll.json-is. Uus apply.sql SHA256 on
c006cb9c095dd2a02b58f93afae5ac42b27067d247796e307105b83348b918f5.
Uue applied-võimekuse pin on
38eb0ad0d95edc9b4425da9a615ea8b3305623cb7f7bb5da274c35603d24c854.
Delta: 33 teed (23 uut SQL-faili, 10 dokumenti), 5 asendust, 28 lisandust,
1732 muutmata alusfaili kaitset ning 1765-failine kandidaat.

Need on kohalikud sünteetilised tulemused; native PostgreSQL-i paralleelseansse,
päris Supabase’i rakendamist, uue paranduse Maci source-applied ega
commit/push’i need ei tõenda. Üks järgmine käsk on uues HOSTED_PORTAL-is:
selqiro-blokeeringu-parandus-20261114/uuenda.py --publish. Saadetakse selle
jooksu täpne SAADA SEE FAIL raport. Vana uuendajat ega intent’i ei korrata/nullita.

CURRENT_STATE on uuendatud; üleandmine genereeritakse olemasoleva pinitud
render_current_handoff.py puhta render() funktsiooniga. Kolm 29b2457
continuity-faili säilivad bait-baidilt history/block-removal-stopped-20261114/
all. Käesoleva lisandi eelnevad 141318 päevikubaiti säilivad muutmata.
SERVICE_ACCESS ja selle ajaloolised kuupäevad jäävad muutmata; praeguse seisu
allikas on CURRENT_STATE. Kontosid, sisu, fotosid, sõnumeid, kasutaja
päevikuid, raporteid ega väljastatud pakke ei kustutata.


<!-- SELQIRO_PROVIDER_STATE_FEEDBACK_PREPARED_20261115 -->
## 15.11.2026 — 3aaebc6 vastu võetud; varasema seisupildi kuvaparandus ette valmistatud

14.11 tegelik raport kinnitas SQL-i auth-paranduse ühe apply ja sõltumatu
verify, applied-seisu, üheksa kaitset ning kolme invariandi säilimise.
Commit/push 3aaebc6d663e6d11c02c49bed502b32ed4312852 ja sama commit’i Ready /
Production on vastu võetud. 15.11 kasutaja „kõik toimis sinu kirjelduse järgi”
ning viis pilti kinnitasid uue blokeeringu säilimise pärast vana kinnitust.
Unknown-teade säilib täpse erisusena; selle päringu HTTP/RPC põhjus ei ole teada.
Varem loetud paneeli tekst polnud värske lugemise tõend. Need lõpetatud
SQL-i ja blokeeringu kasutuskatse sammud asendavad vanemate päevikukirjete
ettevalmistamise ja ootel-oleku ainult praeguse seisu mõttes; algkirjed säilivad.

Kasutaja „jätkame” alusel on ette valmistatud väike kuvaparandus. Neli
runtime-faili tuletavad paneeli olemasolevast seansiseisust: ready/saadaval
näitab „Seis viimase kontrolli ajal”, muu varasem seis „Varem loetud seis”
koos selgitusega. Vana sihi puudumisel eelistuste paneel peidetakse, et
mitte väita uue blokeeringu puudumist. Seansimudel, RPC, SQL, CAS, konto-
ja vastusekaitsed ning automaatse korduse keeld on baiditäpselt muutmata.

7/7 uut sihttesti PASS; täielik Next 16.2.1 webpack build ja TypeScript PASS,
675 runtime-/seadistussisendit, drift 0, 28 staatilist lehte. Esimese build’i
keskkonnast puudus olemasoleva AI-marsruudi muutuja; sama lähtekoodiga teine
katse läbis inertsete kohalike build-väärtustega. Esimene tõend säilib.
Tegelik brauserikontroll jäi keskkonna piirangute tõttu tegemata. Kohalik Chromium peatus socket()-õiguse vea tõttu enne ühegi testijuhu käivitumist. Lubatud CDP-brauser ei pääsenud kohaliku HTTP-serverini ning selle file-URL katse keelas brauseri turvapoliitika. Edasised brauserikatsed lõpetati; käesolevat kasutajaliidese tulemust pärisbrauseris ei ole kinnitatud.
Uuendaja 14 sihitud kontrolli läbisid. Lõpliku loaderi, manifesti ja ajutise
Giti kontroll on väljaande kontrollid/loplik-kontroll.json-is koos piiridega.

Tarne: selqiro-salvestatud-seisu-teade-20261115, 19 teed, 8 asendust, 11 lisandust,
0 kustutust; 1757 muutmata alusfaili kaitset, kandidaat 1776 faili.
Uuendaja kontrollib 3aaebc6 alust ja edukat originaalpäevikut, rakendab
ainult payloadi, teeb uue sihttesti ja build’i ning täpse commit/push’i.
SQL-i, Storage’i, teenuste ühendamist ega sõltuvuste paigaldust ei tehta.
Lõpetatud etappe jätk ei korda; ebaselge protsessi tulemus peatab.

Uuendatud CURRENT_STATE, sellest genereeritud handoff, HOSTED_PORTAL ja
arhitektuuri lisand. Täpsed kolm baasdokumenti säilivad uues history-kaustas;
selle lisandi eelnevad 146075 päevikubaiti ning 17474 arhitektuuribaiti säilivad.
Uus Maci rakendamine, commit/push ja Ready / Production on veel kinnitamata.
Üks järgmine tegevus on HOSTED_PORTAL-i uus käsk ja selle täpne SAADA SEE FAIL
raport. Varasemat SQL-paigaldust ja vastu võetud blokeeringukatset ei korrata.


<!-- SELQIRO_JOBS_PUBLIC_PREPARED_20261116 -->
## 16.11.2026 — avalikud tööpakkumised, jagamine ja ühised värvid ette valmistatud

447d1a4 Maci commit/push, Ready / Production ning kasutaja uue seisukirjelduse
pilt on vastu võetud. Uus kandidaat tuletati selle täpsest 1776-failisest
inventuurist. Vana profiili/otseviite-põhise töö alguse plaani asendas kasutaja
otsus teha tööotsing kohe avalikuks; varasem väljastatud plaan säilib muutmata.

Üks kanooniline jobs domeen ühendab ettevõtte profiili, avaliku otsingu,
otseviite, Minu ala halduse ja olemasoleva sõnumikanali. Kasutaja avaldab ühe
tegevusega; serveri mustandi/avaldamise püsivad kviitungid ja revisjonikontroll
säilitavad katkestusest jätku. Tavaline osalemine ei vaja Energy ostu. Üks
UTC kalendrikuu ja teadlik pikendus säilitavad staatuse ning orgaanilise
avaldamiskuupäeva. Optional salary liigub täpse kümnendtekstina.

Ühine jagamine katab tavakuulutuse, hobusepakkumise, teenuse ja töö. Anonüümne
public-RPC metadata ning puhas kanooniline URL ei kasuta omaniku sessiooni.
Merevaigukollane/türkiis/sinine on ühises teemas lisamis-/avaldamisnupu ja
vestluse pakkumiskaardi jaoks. Saatja sõnumimullide eristus ning ajaloolised
kaardid säilivad. Praegune tööviide puhastatakse teise pakkumise valimisel.

40 kliendijuhtu (22 töö, 10 jagamine/meta, 8 sõnumikontekst), 17 SQL-i
sihtkontrolli ning täielik Next/TypeScript build läbisid. Build'i 729
sisendi drift on 0; 31 staatilist lehte. Esimene build väljus 0-ga, kuid
selle jooksu ajal muutusid kolm veateate moodulit; esimene tõend säilis ja
lõplik stabiilne build läbis. SQL kasutab mitte-superkasutajast paigaldajaga
päris PostgreSQL/WASM-i; Auth grant-option puudub. Fixture'i paranduste
FAIL-raportid ja põhjused säilivad test-history.json-is. Native paralleelseansse,
hosted andmebaasi, päris kasutajaid ega Storage'i ei kasutatud.

Brauserikatse jäi BLOCKED: CUA andis kohaliku /v2/jobs HTTP-avaja kohta
ERR_CONNECTION_REFUSED. Paigutust, native share'i ning tegelikku kasutusteed
ei märgita läbinuks. Uue Maci allika/SQL-i/commit-push'i/Productioni tulemused
on veel puudu. Need eristatakse kohalikust ettevalmistusest.

Uuendaja kasutab uut eraldi päevikut, täpset eelmist edukat originaalraportit
ja kogu aluspuu/indexi/lähte/remote'i kontrolli. Build/testid eelnevad ühele
SQL-tehingule; sõltumatu verify eelneb commit/push'ile. Kadunud vastus ei
põhjusta automaatset korduskirjutust. 14 protsessi/raporti/Giti ja 8 andmebaasi
jätkutee sihtkontrolli ning väljaande lõplik päris ajutise Giti tarnekatse
on paki kontrollid/ all koos sünteetiliste piiridega.

CURRENT_STATE, genereeritud üleandmine, HOSTED_PORTAL ja uus arhitektuur
on uuendatud. Kolm baasi continuity-faili säilivad history-kaustas täpselt;
selle lisandi eelnevad 149182 päevikubaiti säilivad. Üks järgmine käsk on
selqiro-too-ja-jagamine-20261116/uuenda.py --publish ning saadetakse selle
jooksu täpne SAADA SEE FAIL raport. Väljastatud pakke, kasutaja muudatusi,
kontosid, sisu, fotosid, sõnumeid ega päevikuid ei kustutata.


## 16.11.2026 — töö kasutuselevõtt ja aktiivse profiili tüübi parandus

Vastu võetud tegelik jobs-jooks lõpetas 12ff2bb111944c463a6c1797cc3cbf35046de6e1,
Maci sihtkontrolli/build’i, ühe SQL-tehingu eraldi verify-ga ning kinnitatud push’i.
Kasutaja pilt kinnitab sama commit’i Ready / Production; töö tühivaade ja
Minu ala värvinupud on nähtavad. Täpne raport SHA256
ed91af6c909b5e13e023219fe155f9f6bddf9c12c372e7108b88a08eafdf76c1.

Pildi Eraisik silt viis vana adapteri lähtekoodiveani: profiili RPC ei anna
tüüpi, kuid lugeja nimetas puuduva tüübi private-iks. Ette valmistatud
parandus kasutab sama aktiivse ID lubatud identiteedirea tegelikku tüüpi
ja kontrollib konto/ID seost üle päringute. 17 uue sihtkontrolli ja
täielik build PASS; brauseriseis BLOCKED. SQL-i ei muudeta ega korrata.

Paranduse Maci rakendus, uus commit/push ja deployment on veel kinnitamata.
Uus lähtekoodi uuendaja ning selle katsed on eraldi väljaandes; varasemad
pakid, algsed raportid ja ajaloolised dokumendibaidid säilivad. Üks järgmine
käsk on HOSTED_PORTAL.md-s; pärast avaldamist kontrollitakse töö lisamise vormi.


## 17.11.2026 — töö avaldamine vastu võetud; teenuste ja töö jaotiste kujundus

Vastu võetud tegelik identiteediparanduse jooks lõpetas 0e9197e250e19f260a6b92ab4dec96c89ca1a183,
Maci sihtkontrolli, build’i ning kinnitatud push’i. Raport 277904 B,
SHA256 91563403068f36e42046467672e471c52c3978fb14b01589bffd319490a31c13. Kasutaja
kuvatõmmis kinnitab sama commit’i Ready / Production. Kasutaja kinnitas
tööpakkumise lisamise ja nähtavuse töö rubriigis ning Minu alas; pildil on
ka avalik detail. Neid katseid selle kujunduse pärast ei korrata.

Kasutaja soovis teenustele ja tööle kuulutustega sarnast heledat raami ja
ülaserva. Ette valmistatud esitlusmuudatus kasutab ühist offerTheme
kogumiabilist: teenused rohekad, töö sinine, 6 px ülariba, valged sisekaardid.
Ulatus on otsing, Minu ala ja avaliku profiili kogumid; andme- ja
õiguskontrollid ei muutu. 10 runtime-faili ülevaatus ning täielik build
PASS; brauseriseis BLOCKED. Rakenduse sihtkatseid ei lisata ega korrata.

Kujunduspakk on eraldi ette valmistatud. Selle Maci rakendus, uus
commit/push ning deployment on veel kinnitamata. Uuendaja on build-only
ja lähtekoodipõhine; SQL-i, Supabase CLI-d ega Storage’it ei kasutata.
Varasemad pakid, aruanded ja kolme continuity-faili täpsed baidid säilivad.
Üks järgmine käsk on HOSTED_PORTAL.md-s.


## 17.11.2026 — teenuste ja töö kujunduse tegelik vastuvõtt

Vastu võetud tagastatud Maci raport: 279207 B, SHA256
13c5644cd5ceb14c86b19f6e8eb82690a1d35bd022aa85c20d73b3df85efc753.
Release a2d6d124cede61be38d06ac7dad419e5e0228732c58cb4a5136868cd221c0ea9,
commit 8c3c8e49a4dfe30799d125b4d45a61003ba5b911, parent 0e9197e.
Jooks 17.11.2026 kell 12:45:05–12:45:37 Europe/Tallinn: complete,
build passed, push verified, tests not_required_style_only,
database/storage not_performed. Eelmise paigalduse raport säilis.

Täielik alusindex, payload, eelkujutised ja muutumatute failide räsid
kattuvad väljastatud paketiga. Tuletatud lõpp-puu sisaldab 1874 faili ja on
7f6ea576188db59d16ee89811521c7a871814730. Väljastatud ZIP säilis muutmata.

Kuus kasutaja töölauapilti kinnitavad teenuste rohekat ja töö sinist
kogumikujundust avalikus otsingus ning Minu alas; tööpakkumine on nüüd
nähtavalt ka avalikul profiilil. Ülaribad ja valged sisekaardid on nähtavad,
kuulutuste kollane vorm säilib. Verceli Ready/Production on raportis
READY_NOT_CHECKED; kitsas ekraan, tegelik jagamine ja pakkumise kontakt
jäävad selle saadetise ulatusest välja. Varasemat BLOCKED kohalikku
brauserikatset ei kirjutata ümber.

Vastuvõtt ei käivitanud uut build’i, testi, paigaldust, sõnumit ega pilvekirjutust.
Järjepidevuse uuendus on eraldi kaasasolevas vastuvõtupakis; see ei kuulu
commit’i 8c3c8e4 ega ole kasutaja hoidlasse rakendatud. Kolm ettevalmistusseisu
faili ja kogu eelnev arenduslogi prefiks on säilitatud baiditäpselt.


## 18.11.2026 — selgemad sõnumimullid ja tervikuna avatav töökaart

Kasutaja kaheksa uut pilti kinnitavad töö jagamisakna avanemist ning tegelikku
kahepoolset vestlust töö ja tavakuulutuse kohta. Välise jagamise lõpuleviimist
ega anonüümset otseviidet need eraldi ei tõenda. Varasem 17.11 kujunduse
vastuvõtt on käesolevasse jooksva seisu dokumentatsiooni üle kantud; selle
algne kirje ning kogu eelnev päevik säilivad.

Ette valmistatud kolm UI-faili muudavad enda mulli #d4ebdc roheliseks ja
saabuva mulli #f1f3f5 helehalliks; tekst ja kellaaeg säilitavad hea kontrasti.
JobCard on nüüd tervikuna üks native Link nii otsingus kui avalikul profiilil.
Sõnumi pakkumiskaart oli juba terviklink, millel on nüüd nähtavam hiire- ja
klaviatuurifookus. Pakkumiste kollane/rohekas/sinine kontekst säilib.

Täpsete kolme lähtefaili ülevaatus ja üks täielik build PASS; 729 sisendi
drift 0. Brauseriseis BLOCKED; näidise ulatus ja tõendid on väljaande
kontrollid/browser-result.json-is. Väikese esitlusmuudatuse pärast ei
korrata vastuvõetud avaldamis-, identiteedi-, SQL-i ega sõnumitranspordi katseid.

Uus eraldi lähtekoodi uuendaja on selqiro-sonumite-ja-kaartide-parandus-20261118. Senine
8c3c8e4 lähtepuu ja eelmise eduka jooksu täpne originaalraport on aluseks.
Kolm alusdokumenti säilivad history/message-card-usability-base-8c3c8e4-20261118
all baiditäpselt. Maci rakendus, uus commit/push ja deployment on veel
kinnitamata. Üks järgmine käsk on HOSTED_PORTAL.md-s. SQL-i, Supabase CLI-d,
Storage’it ega kasutajaandmeid selles sammus ei muudeta.


## 18.11.2026 — 413e8fc vastu võetud; tumedam enda sõnumimull

- Tagastatud sõnumite/kaartide raport 279208 B, SHA256 da455ed3d14d6dc2fd6ea48043c50e20af153857479a28078144eba12edfeeb6: complete, build passed (11,071 s), tests not_required_presentation_only, push verified; commit 413e8fcb3b94fbd307e2d46645fed991306e9476, parent 8c3c8e4. Eelmise päeviku säilimine kinnitatud; DB/Storage not_performed.
- Sõltumatu kontroll sidus 1879-faililise puu b1430ad427acd1105ccc82e1e3a2b43d8457d529 raporti, väljastatud paketi ja säilinud allikaga. See ei ole uus live-Maci eksport. Kasutaja 11.54.52 Verceli pilt näitab sama 413e8fc Ready / Production olekut; 12.02.19 vestluspilt näitab heledat senist paletti. Terviklingi klõpsu või uut tumedat kujundust neist ei järeldata.
- Kasutaja soov: enda poolel hele kiri tumedamal taustal, vastaspool senise heleda tooniga. Üks runtime CSS-fail muudab enda mulli #176b4b taustale ja valge tekstiga; kellaaeg/laadimisteade #d7ebdf, foto kordusnupp ja fookus heledad. Pakkumiskaartide konteksti värvid, native-terviklingid ning vasak/parem paigutus säilivad.
- Kohalik ühe faili ülevaatus ja üks täielik Next.js/TypeScript build PASS; 729 sisendit, drift 0. Arvutatud enda teksti kontrast 6,48:1 ja kellaaja kontrast 5,20:1. Rakenduse vanu funktsionaalseid katseid ei korratud.
- Brauseri visuaalne kontroll BLOCKED: eelmise sammu käivituspiirang ja kohaliku file-URL-i turvakeeld on säilitatud tõend; uut katset ega ümbersõitu ei tehtud. Uut paletti brauseris kontrollituks ei nimetata.
- Kolm 413e8fc ettevalmistusdokumenti on baiditäpselt arhiivitud outgoing-message-contrast-base-413e8fc-20261118 alla; varasemad arhiivid ja päeviku prefiks säilivad. Uus outgoing-message-contrast-20261118 uuendaja teeb eraldi kontrollitud lähteparanduse. Uue kandidaadi Maci raport, uus Ready / Production ja tegelik välimus on järgmised kinnitused.


## 2026-11-20 — AI sulgemine avamiseks; profiili ja reklaami tööpiir

- Kasutaja kinnitas lihtsama konto/profiili ning ilma tasulise AI-ta avamise suuna.
  7c7bc11 sõnumimull on 19.11 raporti ja Productioni piltidega vastu võetud;
  varasemat paigaldust ei korratud.
- Uus isoleeritud kandidaat sulgeb mõlemad AI POST-teed enne kõiki sõltuvusi
  ning eemaldab vana /sell vormi AI-kutsed ja correction-write'i. Kuulutuse
  tavaline insert, fotod ja mustandi taastamine säilivad.
- Tegelike handlerite test 12/12 PASS, täielik Next.js/TypeScript build PASS
  (730 sisendit, drift 0), sõltumatu runtime-ülevaatus ilma blokeeriva leiuta.
  Uue Maci runneri simuleeritud tarnekontrollid on paketis eraldi.
- AI Energy ajaloolised reserveeringud on muutmata ja live-inventeerimata.
  Profiili õigused, avalike andmete piir ja sõltuvuste riskid jäävad järgmisteks
  avamiseelseteks töödeks; üldist turvalisuse kinnitust ei anta.
- Reklaamikavand kasutab üht sisselogimist ja valikulist avalikku profiili.
  Väline veebireklaam on senise Selqiro objekti esiletõstmise eraldi laiendus;
  esimene lihtne tee on päring koos käsitsi ülevaatusega. Reklaami/makseid
  käesolev pakett ei ava.
- Muudatus on kohalikult ette valmistatud. Maci rakendus, commit/push ja
  Verceli vastuvõtt on veel kinnitamata. DB, Storage ja kontoandmed muutmata.


## 20.11.2026 — 5312ea0 ja profiili lugemiskontroll vastu võetud; lugemisprivaatsuse parandus

- AI sulgemise Maci raport, commit 5312ea0 ja sama commit’i Ready / Production pilt vastu võetud; vanad failid ja päevikud säilivad.
- Kell 15:49 tehtud ühe metadata-päringuga koguja lõpetas edukalt, lähtepuu/indeks/remote muutmata. Kinnitatud avalike profiilitabelite liiga lai SELECT ning eraisiku täpse asukoha tagastamine avalikus RPC-s. Kasutajasisu ridu ei loetud.
- Uus eraldi ettevalmistatud parandus sulgeb liigse lugemisligipääsu ja kontrollib oma aktiivse profiili lugemise õigust. Kuulutuse müüjakaart, päise profiililink ja „Minu ala” paketiinfo kasutavad kitsaid RPC-sid. Olemasolevate liikmesusreeglite rekursioonist mõjutatud üleliigsed toortabelipäringud eemaldatakse. SQL rollikatsed, rakenduse sihitud test ja build ning uuendaja tõendid on paketis.
- Uue paranduse Maci rakendus, DB järelkontroll, commit/push ja uus deployment on veel ootel. Uut profiiliredaktorit ega pilditeed ei avata; kirjutusõiguste/versiooni, tasemeväljade kaitse ja kanonilise pildiallika töö järgneb.
- Kasutaja täpsustatud reklaamisuund: automaatne avalik riigipõhine hinnakiri ja iseteenindus on põhitee; ühine alghind ning erihinna valmidus. Varasem käsitsipäringu soovitus on asendatud. Täpne kavand on advertising-pricing-self-service-plan.md-s.


## 20.11.2026 — lugemisprivaatsuse uuendaja kontrollfaili asukoha parandus

- Esimese privaatsuspaketi release `09cc0246f5085b93e02728649f0ed9c8aceb47e33e0384ae678de3f80ea7053b` peatus kell 16:34 `started` etapis veaga `PREVIOUS_RELEASE_RECEIPT_REQUIRED`. Tagastatud 546-baidise raporti SHA256 on `cc2c7d34e4da055faf48b006bc4df3c830bd5b62a87c077b269ef7e1012ca3c9`; database `not_started`, test/build/push `not_run`, commit `null`, commands `[]`. Lähtekoodi, andmebaasi ega avaldamise muutusi ei tehtud.
- Põhjus leiti uuendaja ja koguja failipaigutuse erinevusest: koguja salvestas `FILE_MANIFEST.json`-i ainult ZIP-i, kuid uuendaja otsis seda kaustast. Vana kohalik kaustatest lõi ise ka selle faili ja ei tuvastanud viga. Algse eksportija taasesitus andis kasutaja tagastatud ZIP-iga baiditäpselt sama faili.
- Uus eraldi `selqiro-profiili-lugemisprivaatsus-jatk-20261120` jätkupakett kontrollib kaustas algseid result/catalog-faile ja loeb kolme kontrollitud ZIP-liikme sisu mälus. Puuduvat manifesti ei lisata kausta. Peatunud käigu täpne algne raport ja olemasolev lukk hoitakse ainult lugemiseks; varasema käigu muutumine peatab jätkamise.
- Algne väljastatud ZIP, runner, kõik raportid ja ajaloolised dokumendid säilivad muutmata. Rakenduse lugejate, rakendustesti ja SQL-i baidid jäävad samaks; uuendaja paranduse katsed ja dokumendimuudatused on eraldi. Jätkupaketi Maci rakendus, DB järelkontroll, commit/push ja uus Ready / Production on endiselt ootel. Portaali uut funktsionaalset ulatust ei lisata.


## 20.11.2026 — profiili kataloogikontrolli lokaadist sõltuva järjestuse parandus

- Kell 17:16 peatunud jätkukäigu originaalraport 284433 B, SHA256 `522fbb2910f4afc112a2bd444f9b76dbc5ec5ba93a31904adeeb2c6c4536b843`: `baseline_verified`, `DATABASE_PRECONDITIONS_NOT_MATCHED`. Üks edukas read-only preflight; DB `not_started`, test/build/push `not_run`, commit `null`. Varasem väljastus säilis; uut rakendust ei toimunud.
- Samade kinnitatud metadata väärtuste 11 massiivi lokaadipõhine järjestamine taastoodab täpselt saadud `0fee6aa5265d1213dd0e7be3b841135442affb2dc75fcbfcdc5b9802b50b8eb8` räsi. Ükski õigus, poliitika ega muu väärtus ei muutu. Viga on JSON-teksti vaikimisi kollatsiooni ja kohaliku C-järjestuse erinevus; JavaScripti en-US ning PostgreSQL-i unicode-katse kinnitavad seda sõltumatult.
- Uus eraldi `selqiro-profiili-kontrolli-parandus-20261120` määrab SQL-i kanoonilise tekstijärjestuse selgelt C-ks. Algne enne/pärast seisuleping, õiguste muutuse tõrjumine, rakenduskood ja sisuline privaatsusparandus säilivad. Tundmatut räsi ei muudeta lubatud seisuks.
- Väljastatud ZIP-id, originaalraportid, migratsioonid ja ajalooline lähteüleandmine säilivad; päevikule lisatakse ainult see lõik. Uue paketi Maci rakendus, DB järelkontroll, commit/push ja sama commit’i Verceli Ready / Production tulemus on veel ootel. Järgmine üks käsk ja oodatud `VALMIS`/`SAADA SEE FAIL` tulemus on HOSTED_PORTAL.md-s.


## 20.11.2026 — d654033 ja salvestamise kataloog vastu võetud; Minu profiil

- Lugemisprivaatsuse parandus on vastu võetud algse eduka Maci raporti ja sama d654033 commit’i Ready / Production ekraanipildi alusel. Vana raporti tootmiskontrolli välja ei muudeta. Kella 19:31 uus salvestamise metadata-koguja kinnitas sama 1900-faililise lähtepuu ja SQL-i järelseisu; üks lugemispäring, lähtekood/indeks/remote muutmata, kasutajasisu ekspordita.
- Uus eraldi kandidaat lisab ühtse „Minu profiili” teksti- ja asukohavormi. Avalik nimi, kirjeldus, veebileht, riik ja linn/piirkond on muudetavad; ettevõttel on eraldi vabatahtliku avaliku külastusaadressi valik. Eraisiku vorm ei küsi täpset aadressi. Profiili tüüp, omanik, tasemeväljad ja pildiaadressid ei kuulu salvestusobjekti.
- Iga lugemine ja salvestus seotakse värske kasutaja, aktiivse identiteedi, omanikuõiguse ja loetud profiiliversiooniga. Kaks avatud vormi ei kirjuta vahepeal salvestatud muudatust vaikides üle. Nimi uuendatakse profiili ja identiteedi allikas ühes tehingus. Hilise või ebaselge vastuse korral kontrollitakse tulemust uue lugemisega; automaatset kirjutuse kordamist pole.
- Vana /profile suunab uude vaatesse. Konkureeriv vana asukohavormi sidumine ja Premium-kutse kasutajateed eemaldatakse. SQL sulgeb laiad kliendikirjutused ja vanad laiad profiili/asukohakirjutajad. Uus registreerimine, kontotüübi muutmine, ettevõtte üleandmine ja tasulised paketid ei ole selle väljastuse töö.
- Vana avaliku kirjelduse varuallikas arvestatakse omaniku vormi alglaadimisel. Selgesõnaline tühjendamine jääb tühjaks ega too vana kontokirjeldust tagasi. Veebilehte kuvatakse eristatava välislingina; server ei laadi seda salvestamiseks alla.
- Tegelike rakendusmoodulite sihitud katsed 40/40 PASS; täielik Next.js/TypeScript build PASS, 901 sisendit, drift 0. Esimene kontroll peatus vanale asukohavormile toetuva aegunud testi tõttu; testi ootus parandati uue teekonna järgi ja algne ebaõnnestunud tõend säilib. SQL-i käitumise, täpse metadata-lepingu ja uuendaja kohalike katsete eraldi tulemused seotakse paketi kontrolltõendites kontrollsummadega.
- Kolm senist continuity-faili säilivad baiditäpselt profile-editor-base-d654033-20261120 all. Uue selqiro-minu-profiil-20261120 paketi Maci käik, SQL-i järelkontroll, commit/push ja Verceli vastuvõtt on veel ootel. Üks järgmine käsk on HOSTED_PORTAL.md-s.
- Järgmine töö pärast vastuvõttu on ühtne profiilipildi/logo lisamise, vähendamise, asendamise ja eemaldamise tee, seejärel sõnumite profiilipilt ja avalik profiililink. Praegune parandus ei muuda pildifaile ega pakkumiste/vestluste sisu. Reklaami automaatse hinnakirja ja riigipõhise erihinna suund säilib eraldi kavandis.


## 2026-11-20 — managed profile media (prepared release)

Accepted profile editor `ab5d1d8` and its matching Ready / Production screenshot. The later read-only Storage collection confirms the unchanged 1,917-file tree and actual identity-media policy boundary. Prepared a separate media revision, owner-authorized immutable image pipeline, canonical avatar projections, optional cover fitting and public conversation profile links. The new Mac execution and production deployment remain pending. See `docs/architecture/profile-media-20261120.md` and the current handoff; previous handoff bytes are preserved in `docs/continuity/history/profile-media-base-ab5d1d8-20261120`.

## 2026-11-21 — profile avatar framing and message visibility (prepared)

Accepted the completed 68c3996 media-load repair and the user's image saving/public display evidence. The user also confirmed the existing message-avatar public-profile navigation. Prepared a source-only enhancement: larger correspondent avatars, circular local framing with zoom/pan, explicit whole-image mode for logos, and separate fit/apply/save actions. Repeated framing uses the retained prepared original and cannot reuse an uploaded asset ID for changed bytes. The new package is pinned to the accepted 1,955-file tree and exact previous receipt; prior packages and historical continuity bytes remain preserved. No database operation or new paid/image dependency is introduced. New Mac/deployment acceptance remains pending; local evidence is included with the issued package and does not claim a real Safari run.

## 2026-11-21 — avatar-fit release accepted; own inbox avatar refinement prepared

Accepted the user's completed avatar-fit receipt: commit eb29922d6c47e3ff7bc5bbbd2bbdbaf62f59f22a, parent68c3996, 1964-file tree4e61ce1410982c77e835598f036813233cad409e. The receipt records17/17 focused tests, a successful build and verified push; raw command log bodies were not supplied. Matching Ready / Production and desktop screenshots show framing, saved circular avatar and larger counterpart images. The prior receipt remains immutable.

Prepared one CSS rule scoped to `.inbox .sender .avatar`: own Postkast avatar40px with16px fallback initial. Counterparts remain56px/48px; the opened conversation composer remains24px. No application logic, image pipeline, API, database, dependency or account change. The new source-only updater requires the exact accepted receipt and full source/index/remote guards, runs a current build, then performs its scoped commit/push. Previous application tests are not rerun for this reversible CSS adjustment. New Mac execution and deployment remain pending. The previous three current continuity documents are preserved byte-for-byte in `docs/continuity/history/inbox-avatar-base-eb29922-20261121`.

## 2026-11-21 — inbox avatar accepted; dependency security update prepared

Accepted fb36c3bd932501121fe3c67a667724bd47ea8244, tree bb5cdd87bf94ba2ada7fe97f45c54a734d538e07 (1968 files), from the exact successful Mac receipt and the user's matching Ready/Production and inbox screenshot. The receipt reports one successful webpack build and verified push. Raw Mac Git/build logs were not uploaded. Own inbox avatar40px, counterpart56px/48px and composer24px are accepted; do not replay this release.

Prepared Next/eslint-config-next16.4.6 and Sharp0.35.5, plus compatible lock-only ws8.23.0/source-map-js1.2.4/zod4.6.7. Other14direct dependency declarations and locked versions stay unchanged. Added real loaded-native and five-route NFT gates. The isolated final candidate passed clean install, actual Linux native loading, all 140 existing image tests, the default Turbopack/TypeScript build and all five real route traces (native-3/tests-3/build-3/traces-2). Real build findings required type-only Sharp imports in two codecs and the unchanged publication image include list on the horse/service routes. No image processing behavior was altered. Final npm audit: 10 affected development package names, 8 moderate and 2 high; follow-up tooling work remains. Mac execution repeats only this new version's necessary gates, with immutable stage evidence and exact source/index/remote/prior-receipt guards before scoped commit/push. No SQL, Auth, Storage policy, account or user-image mutations belong to this patch. Final audit residuals are documented; a complete portal security audit is not claimed. User execution/deployment are pending.

User explicitly requested email confirmation and continuation of the agreed order. Recorded next signup/email plan, including actual Auth setting/SMTP/redirect checks, real confirmation landing, resend/expiry behavior and existing-user transition. Official examples support private individual employers in Estonia, USA, Japan, Russia, Brazil, South Africa, India and Thailand; China's household service distinction shows why legal relationship must be separated from account type. Recommended one job flow for both profile types, with coherent owner/public/contact/block backend changes later. No business-only gate was removed in this dependency release. Previous current docs preserved under security-base-fb36c3b-20261121.

## 2026-11-21 — private individuals can offer jobs; email activation deferred

Accepted the exact cd35d18 security-release Mac receipt and matching Ready / Production screenshot; 1976-file accepted tree 9ad98df916b97fd253e1ffd5f0835a2227105140. No old security/image tests or completed runner were replayed during this feature preparation. The user confirmed all three accounts are theirs and nobody else is testing. Email confirmation/SMTP activation is intentionally deferred to selqiro.com setup before inviting outside users; the separate prepared email snapshot remains unapplied and must later be rebased as a scoped delta, never copied wholesale over this feature.

Prepared one jobs flow for private and business identities, with a specific-task choice (employmentType=task), total-task payment (salaryPeriod=task), real public publisher identity type, private-profile jobs, existing exact receipt/CAS semantics and real provider contact. All original 13 content keys remain. Existing employment values and old saved request bytes remain valid; old loaded strict UI needs a refresh after deployment to read new enum/public publisher fields. Existing country-policy fail-closed gate, membership/owner restrictions, expiry and blocking stay in force. Application/build and isolated SQL proof are recorded in the new package; actual Mac/hosted application and deployment remain pending until the user runs the new updater.

## 2026-11-21 - public job discovery and legacy profile images

Accepted deployed private-jobs release 512fe45 and its exact Mac receipt, matching Ready / Production screenshot and reconstructed 2000-file source tree. A new private task remains visible to its owner but public discovery fails; the old business job remains visible on its profile and in a filtered anonymous live search. Reproduced one oversized legacy ip.avatar_url poisoning the strict public job page parser. Prepared a narrow jobs_private.public_fields correction to read the existing profile_media_private.slot_url resolver instead. No user rows, images, permissions, job content fields, pagination or client validation change. Prior source and all issued repairs remain immutable. New application and deployment await the user's scoped repair command and receipt.

## 2026-11-22 — owner job read recovery and unavailable detail guidance

Accepted release 8c2ee5c and the user's search, profile, messaging and closure checks. The supplied screenshots show one initial My Area load failure followed by a successful manual retry. The exact transport/SQL cause is unknown; the audit does not claim an auth race. Added one bounded, abortable retry for recognized transient owner-list read failures, tied to the current verified actor. Permission, input, parsing and cancellation errors are not retried; mutation recovery is unchanged.

The existing public-detail null contract covers closed, paused, expired, absent and restricted jobs. Clarified this state in English and Estonian and added a fixed messages link without exposing hidden job fields or expanding database authority. Added focused API and real React DOM coverage; the new full locked Next16.4.6 build is preparation evidence. Mac execution and deployment remain pending. Prior current handoff files are preserved byte-for-byte under docs/continuity/history/job-load-base-8c2ee5c-20261122.

## 2026-11-22 — owner job read lock repair prepared from accepted 78aea6f

Accepted the exact successful 78aea6f Mac receipt (49 focused client tests, full build and verified push; no SQL change) and matching Ready / Production screenshot. The later Network Response now identifies PostgreSQL 55P03, canceling statement due to lock timeout. The actual blocking transaction remains unidentified. All 2030 accepted source files were reconstructed and verified against SHA-256, Git blob and mode inventory; the full reconstructed tree is 1331942ec5b3428c7a7d592837aeaf2ece217232.

Prepared one-function SQL replacement for public.get_my_jobs_v1: statement-snapshot STABLE reads enforce the existing account, active identity, private ownership, business membership and hosted gates without acquiring row write/share locks. The response/cursor query, function ACL/owner/configuration and shared write helpers remain unchanged. The existing client retry remains bounded to one additional read. Future changes to shared authority must review both read and write paths.

New isolated native PostgreSQL checks passed 44/44, including real two-connection old-lock reproduction, new read during the held lock, unchanged writer lock, READ COMMITTED READ ONLY, coherent concurrent-revocation snapshots, authority failures and exact pagination/response contracts. Guarded SQL installation and runner boundaries have separate sealed evidence. Fresh locked Next16.4.6/TypeScript build passed with inert compilation settings; prior accepted client tests were not replayed.

The guarded updater pins the complete accepted source and successful prior receipt, runs a fresh Mac build, records one SQL write intent before dispatch, independently verifies the after-state and only then commits/pushes its scoped payload. Known RPC/catalog facts are pinned; full actual authority metadata is compared unchanged inside the transaction without inventing a synthetic live baseline. No user data cleanup or content migration is included. The Mac run, hosted SQL result, new commit/push, deployment and real browser acceptance remain pending. Previous current continuity files are preserved byte-for-byte under docs/continuity/history/job-owner-read-base-78aea6f-20261122.

## 2026-11-22 — owner job read lock repair accepted as 034211d

Accepted the actual 19:12:07–19:13:13 Tallinn Mac receipt, SHA256 90c85b1426d40e96537af482e802b2cc49c18c618ef568ae9114b20728da8920.
It confirms a fresh Next16.4.6 build, exactly one acknowledged SQL apply, an independent
read-only after-state verification and verified push of 034211d2ee3dfadd4ba791977c98e310754e4d94, parent78aea6f.
All five commands exited zero with confirmed cleanup; prior receipt preserved.
44 preparation SQL cases and49 prior client tests are explicitly reused, not replayed.

The user's19:13:59 screenshot confirms the same commit Ready / Production. Their19:20–19:21
screenshots show loaded owner job lists and retained closed/active jobs; their text confirms
private and business profile use. Original receipt READY_NOT_CHECKED is preserved, with
later visual/user acceptance recorded separately. New2047-file tree 03768a7e12d1aeb4ff7402d3102800071920df0e is derived
from the exact accepted baseline and issued payload, not a fresh Mac Git dump.

Offline receipt/source review only; no new test, build, SQL, installer, remote or Mac action.
Raw command logs/index bytes are absent, so those execution claims remain receipt-based.
The actual original blocking transaction remains unidentified. This narrow repair is complete.
Acceptance documentation is prepared outside the user's Mac and should travel with the next
scoped source change; it is not an additional committed/deployed update. Next recommendation:
read-only account closure/restoration dependency audit and bounded server contract design.
No existing account/content deletion is authorized.


## 2026-11-22 — Account lifecycle source audit and preview contract

Accepted production base remains 034211d. Completed a read-only dependency
audit of account/private identity/business authority, public content, messaging,
media and Energy/receipt integrity. Source fingerprints match the accepted
inventory; historical FK definitions are explicitly not a fresh live catalog.

Findings include business-owner cascades, exact conversation membership,
irreversible profile-media retirement, side-effecting Energy/media reads and
immutable-ledger/FK interactions. A proposed account lifecycle overlay preserves
independent content/membership state. The first implementation slice is a pure
account/identity/business impact preview; other domains remain not_assessed.
Email confirmation stays deferred to domain launch before external users.

Added architecture audit, bounded server contract and targeted verification
plan. Next work prepares one metadata-only catalog diagnostic; no user rows or
personal aggregates belong in that report. No application code, SQL, Auth,
Storage, DNS, real account/content state, build, deployment or prior installer
was changed or run. Three specialist read-only design reviews passed after
clarifying that wallet tests belong to the later Energy adapter.

This documentation delta carries the previous 034211d acceptance forward and
is prepared outside the Mac. No new commit/push is claimed. Apply together
with the next scoped source change after fresh Git/source verification.


## 2026-11-22 — One chosen account profile; signup preparation recovered

User reaffirmed one account with one chosen private OR business profile at
launch. Company member/role/ownership-transfer UI and a general multi-identity
impact preview are outside that scope. All three accounts are the user's;
only one has two identities, preserved as existing compatibility data.

Recovered the exact 21Nov email/onboarding preparation (SHA256
7d54275c1b868e04f220ba0c8bbcc7ca75ce6093fea6de9b51e88bb116bd03bc).
Its 48 new paths remain absent from accepted 034211d, and the existing auth
page matches its before hash. Six shared dependency files still match.
Historical tests/build were inspected, not rerun; no new runtime acceptance.

Specified the common creation/closure boundary: verified Auth account,
idempotent chosen first profile, account controls for incomplete onboarding,
no closed-account rebootstrap, and restoration of the same account/profile.
Internal business authorization rows remain implementation details.

Auth/SMTP deployment stays deferred to the agreed domain stage. Next work
prepares only the narrow lifecycle/account-creation catalog observation.
Updated continuity, generated handoff, persistent memory and scope document;
preserved prior issued design/state bytes in history. Prepared docs only:
no Mac/Git writes, SQL, build, browser, service setting or account mutation.


## 2026-11-22 — Bounded account foundation catalog diagnostic prepared

Prepared a separate read-only Mac diagnostic against accepted 034211d.
The sealed runner verifies actual Git/HEAD/tree/index/source/remote plus the
existing five-file Supabase CLI pin and linked project before one READ ONLY
catalog query. It returns bounded validated metadata for six account/profile
relations, direct keys/grants/triggers and relevant routine fingerprints.
No application rows, expression literals, secrets, source installation,
account changes, build, commit/push or deployment operation is included.

Preparation passed 48 runner cases using temporary real Git/processes and
fake CLI, 11 native PostgreSQL 17.6 synthetic SQL cases and 27 parser cases.
The own test database was stopped. Mac/Finder/native Supabase/live schema
are not acceptance claims; the user's exact new report is the next evidence.

Carried forward the simple one chosen private/business profile decision,
deferred auth/SMTP installation and all preservation rules. Recorded the
user's requested follow-on order: completed account lifecycle, then existing
offer promotion and external advertising. Profile-optional advertiser access
uses the same account model; no separate role/team system is introduced.
Updated current state/generated handoff/hosted command, memory and architecture.
These cumulative docs remain prepared, not applied in the Mac repository.

## 22.11.2026 — konto aluse raport vastu võetud; Minu konto ette valmistatud

Kasutaja tegelik kataloogikäik 21:58:45–21:58:49 lõpetas complete/complete.
Raport SHA256 9bd1e79598711cf3f0e6af48239c81dc9d7080922aa184ad64763ae74da691e4:
üks ainult lugemise pilvepäring, puhas main 034211d, muutumatu puu/index.
Kõik 11 vajalikku funktsioonikeha/config'i seoti vastu võetud lähtekoodiga;
täiendavat diagnostikat polnud selle esimese mooduli jaoks vaja.

Uus /v2/my-area/account näitab oma konto olekut, e-posti ja teadaolevat algset
loomisaega. Andmejuurdepääs, parser, lugemise elutsükkel, vaade ja tõlked on
eraldi väikestes moodulites. Konto vahetus peidab vana isikliku info kohe;
puuduv olekurida ei muutu Active vaikimisi väärtuseks. Profiil pole eeltingimus.

Lisav SQL loob privaatse aktiivsete olekute tabeli, ühe Auth INSERT-triggeri
ja STABLE lugemise RPC. Olemasolevad Auth/profiili/sisu read säilivad.
ON DELETE RESTRICT tähendab, et otsene Auth kustutus vajab hiljem teadlikku
elutsükli teostust. Sulgemis-, taastamis- või kustutamismutatsiooni veel pole.

Kontrollid: 20/20 rakenduse testi, uus täielik Next 16.4.6/TypeScripti build
(765 muutumatut sisendit), 15/15 native PostgreSQL 17.6 juhtu, 23/23 SQL parseri
juhtu ja 47/47 uuendaja juhtu. Viimased kasutavad tegelikku ajutist Giti ja
sünteetilisi CLI/build/SQL vastuseid. Lõplik SQL/parser ja runner tõend on sama
baiditaseme sisendiga. Eraldatud SQL-server peatati. Brauserikäik jäi enne
lehe avamist keskkonnapiirangu tõttu tegemata; seda ei märgita läbituks.

Ettevalmistatud pakett selqiro-konto-olek-20261122 sisaldab testitud deltat,
üht lisavat SQL release'i, räsikaitsega uuendajat, täpseid tõendeid ja kumulatiivset
dokumentatsiooni. Maci rakendus, päris SQL, commit/push ja uus deployment on
ootel. Vana diagnostikapaketti ega teisi väljastatud arhiive ei muudetud.

## 23.11.2026 — kontooleku uuendaja peatumise vastuvõtt ja eraldi jätku ettevalmistus

Vastu võetud STOP-raport: selqiro-konto-olek-20261122-raport-20261123-143815-48e5c165fd6e.json,
SHA256 db041d83bf5163f9b3e5f0540d3a7bd190eda50fefc348839d9fb4332e5472d7.
Sõltumatu kontroll sidus 60 rakendatud rada, 20 testi ning 189 Giti käsu väljundihashid.
Viimane täielik kontroll 14:38:08.951 Europe/Tallinn: main 034211d, 2047 alusfaili indeksis,
staged diff tühi, 51 uut ja 9 muudetud faili ainult tööpuus.

Build'i käivitusprotsess väljus 0 (6.187s), stdout 2570 baiti ja mõlemad EOF, stderr tühi.
Üldine CLI_TERMINATION_NOT_CONFIRMED tuli lõppkoristusest; konkreetne alamoperatsioon/
errno/PID ei ole teada. Build-passed.log, parsed proof ja artefaktikinnitus ei
jõudnud loomisele. Andmebaasi käske, git add/commit/push'i ei olnud.
Varasemat Productionit see käik ei asendanud.

Valmis eraldi jätkupakk selqiro-konto-oleku-jatk-20261123 uue päeviku ja praeguse
protsessiseisu piiratud kontrolliga. Vana STOP ja kõik originaallogid säilivad.
Rakenduse 11 faili ning SQL release’i 9 faili ei muutu; 20 testi PASS võetakse
täpsest privaatsest logist uuesti kasutusele pärast allikate ja sõltuvuste
värsket kontrolli. Üks uus build on vajalik salvestamata tulemuse tõendamiseks.

Uue jätkukäivitaja 33/33 ja protsessimooduli 33/33 sihitud kontrolli läbisid.
Python 3.12.14 / Linux; päris ajutine Git-hoidla, kohalik bare-remote ja
lapsprotsessid; build/SQL ning Maci käsuvastused olid kontrollandmed.
Külmutatud sisendiräsid võrdsed enne/pärast kontrolli, vana v1 ZIP muutmata.
Logid, allikad ja sõltumatu ülevaatus on paketi proof-kaustas. Rakenduse/SQL-i
varasemaid teste ega päris build’i siin ei korratud. Maci jätk, uus tegelik build,
pilveseisu kontroll/muudatus, commit/push ja deployment on veel tegemata.

## 23.11.2026 — kontooleku jätk peatus enne kirjutusi; UID-parandus r2

Vastu võetud uus raport: selqiro-konto-oleku-jatk-20261123-raport-20261123-165417-33be329be2cf.json,
383150 baiti, SHA256 388d10eac2fdc1260ace24c399a56c842510e81d86aac9ffa9cd1b69e935f852.
Esimese jätku manifest 334f54bb10da6ec0f4dec0917128002e727b9bdb60be8597f6b838cbefa8b251.
27 Giti kontrollkäsku läbisid; v1 60 faili/2047 indeksikirjet, originaalraportid
ja sõltuvused kinnitatud. 20 testi oli reused_verified, executed_again=false.

Ps-proov exit0, stdout26496B, stderr0, mõlemad EOF ja cleanup confirmed;
CURRENT_RUNTIME_UID_SCOPE_FAILED tekkis enne lähte-/dokumendikirjutusi.
Build not_run, database not_started/apply0, commit null, push not_run.
See on käivitaja peatumise tõend, mitte praeguse pilveseisu uus vaatlus.

Apple'i ps -U real UID valik ja uid effective UID väljund olid vana kontrolli
poolt ekslikult võrdsustatud. R2 eristab neid ning säilitab olemasolevate
protsesside, vanade raportite ja indeksi kaitse. Sama rakendus/SQL/testilogid
säilivad; uue neljanda originaalraporti kontroll seob täpse viimase STOP-i.
R2 11/11 UID-regressiooni ja 13/13 raportisidumise/lukustuse/eelseisu kontrolli
läbisid Python 3.12.14 / Linuxis. Täpsed logid, sisendiräsid ning sõltumatu
ülevaatus on r2 proof-kaustas. Senine transport/cleanup ning rakenduse/SQL-i
baidid säilisid. Varasemaid 33+33 kontrolle, 20 rakendusetesti, SQL-kontrolle
ega päris build'i ei korratud. Uus Maci r2 käik, build, SQL ja avaldamine on ees.

## 23.11.2026 — konto oleku vundament vastu võetud (4b60782)

Vastu võetud raport: selqiro-konto-oleku-jatk-20261123-r2-raport-20261123-173202-f3cf50344df6.json;
1315892 baiti, SHA256 df77de0996451e7b8823262294d7edcb128761eaf7e3a0ecbdce4d3bc47e59e6.
Maci käik 17:31:10.507–17:32:02.867 Europe/Tallinn, stage complete.
Üks värske build; tests=reused_verified, executed_again=false (varasemad 20 testi).
SQL preflight/apply/verify 1+1+1, database verified. Kõigi kolme CLI vastuse
salvestatud baidipikkus ja räsi taastati täpselt ning muutmata parser läbis.
Uut pilvepäringut või paigaldust vastuvõtu käigus ei tehtud.

Commit 4b607828d0b153b84166ba963fdb4e77337e11f0; vanem 034211d2ee3dfadd4ba791977c98e310754e4d94.
Puu 8012909c809772c1fd905129cc3643f8614655a3, 2108 faili. Kõik 70 paketi rada commit’is;
r2 kirjutas 15 dokumenti ja säilitas 55 juba õiget faili. Lõppindeks/tööpuu puhtad.
Remote sama commit’i peal kinnitatud 17:32:02.839 Europe/Tallinn.
12 runtime-proovi läbisid; olemasolevaid protsesse ei lõpetatud.
Mõlemad varasemad STOP-id säilivad; vana teadmata cleanup’i ei muudeta PASS-iks.

Verceli kasutajapilt kinnitab 4b60782 Ready / Production. Minu konto pildid ning
kasutaja kinnitus näitavad Aktiivne olekut ja loomiskuupäeva 15. aprill 2026;
emaili väärtus, kõik kontod ja kitsas vaade on nende piltide tõendipiirist väljas.
Andmebaasi täpset kontode arvu ei eksporditud; kolm kontot on kasutaja kontekst.

Vastu võetud on active-only olek ja privaatne lugemine. Sulgemine/taastamine/
kustutamine, uus registreerimine ja SMTP pole selle sammuga kasutusele võetud.
Järgmise väikese töö allikad on olemas: konto aktiivsuse helper ning kanoonilise
avaliku profiili lõppfilter koos media delegatsiooni kontrolliga. See on kavand,
mitte juba tehtud koodimuudatus. Täpne järg account-public-profile-next-20261123.md.

CURRENT_STATE, genereeritud üleandmine, HOSTED_PORTAL, arhitektuur ning mälu/päeviku
lisad on valmis järgmise muudatuse jaoks. Selle vastuvõtu ajal Maci/Giti/pilve ei
kirjutatud; uusi teste ega build’i ei korratud. Väljastatud paketid säilivad.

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


## 27.11.2026 — tööotsingu jaotus vastu võetud; riigipiiriga asukoha tööjärg

- Vastu võetud commit 7c53643012545c7dfa99ba976e6f2613e3c3a201, puu 98444c7d31e7afac995f195d884700b60c82b6cf, 2443 faili. Kasutaja raport võrreldi muutmatu väljastatud paketi ja säilinud lähtekoodiga; 596 käsukirjet, üks kinnitatud SQL rakendamine ja eraldi järelkontroll. Tests/build/SQL/uuendajat vastuvõtul ei korratud.
- Kasutaja pilt näitab sama 7c53643 Ready / Production / main tulemust. UI piltidel on üld- ja töökohtade vaates haljastaja töökoht ning tööotsades aus tühi tulemus. Positiivset tööotsa- ega mobiilikatset sellest ei tuletata.
- Kasutaja uus otsus: valitud riik on range piir. Keskpunkt järjestab lähimast kaugemale ainult selle riigi piires. Eesti/Valga ei liigu Lätti; Soome/Helsingi otsib Soome piires. Ülemaailmne valik on hilisem töö.
- Riik ja asukoht peavad pakkuma trükkides vasteid. Profiili kord salvestatud põhiasukoht eeltäidab uue pakkumise, mille juures saab seda muuta. Profiili muutmine ei liiguta vanu pakkumisi.
- Ainult ettevõte võib teadlikult avaldada täpse koha. Eraisik võib teenust pakkuda ligikaudse asukohaga. Ajutine teenusekoht on käsitsi, ajaliselt piiratud ja hilisem eraldi etapp.
- Kasutaja lubas vanad kuulutused asukoha ümbertöötamisest välja jätta. Automaatne geokodeerimine/backfill ei kuulu esimesse teostusse.
- V1 profiili eeltäide leiti koodist. Praegune V2 profiil kasutab suletud võtmetega tekstilepingut ja vana V1 kirjutus on tühistatud. Autocomplete piirab kõvasti ainult EE-d ning ASCII-normaliseerimine ei sobi kõigile kohanimedele. Kitsas audit salvestati.
- Üks aktiivne töö: ASUKOHT-1 ühine riigi/kohavalik ja aktiivse profiili põhiasukoht. Järgnevad ASUKOHT-2 uute pakkumiste asukoht, ASUKOHT-3 riigipiiriga kaugusotsing, ASUKOHT-4 ajutine teenusekoht. Kontoelutsükkel, Uudised, esiletõstmine ja reklaamid on pausil; vanade logikirjete NEXT ei ole tänane tööjärg.
- Kehtiv leping: docs/architecture/location-country-20261127.md. Ainus seisukirje: docs/continuity/CURRENT_STATE.json, sellest genereeritud docs/99_V2_HANDOFF_NEXT_CHAT.md. Need dokumendimuudatused on ette valmistatud, mitte veel Maci/GitHubi kirjutatud. Uut paigalduskäsku ega asukoha SQL-i pole väljastatud.


## 2026-11-27 — ASUKOHT-1 ainult lugemise aluse kontrolli ettevalmistus

Kasutaja kinnitas kokkulepitud järjestuses jätkamise ning küsis konto
kustutamise valmisolekut. Allikapõhine vastus: kontooleku alus ja mitu
kaitset on vastu võetud; sulgemise, taastamise ja lõppkustutuse tervik
ning kõik selle eeltingimused ei ole valmis. Konto töö jääb pausile.

Valmistati ette kitsas metadata-kontrollpakett kehtiva 7c53643 aluse
profiili/omaniku/revisjoni/õiguste ja ruumivõimekuse kontrollimiseks.
Maci raportit veel ei ole; rakendust, tootmist ega vanu kuulutusi ei muudeta.
Kohaallika ettepanek Geoapify põhineb ametlikul dokumentatsioonil;
teenusekontot ega võtit ei loodud ja päris kohavalikut ei kontrollitud.
Ettevalmistatud dokumendid jäävad eraldi vastu võetud Git-puust.

Järgmine samm on sama ASUKOHT-1 kontrolli raport. Seejärel valmib ühine
kohavalik ja aktiivse profiili salvestusleping, sealhulgas vajalik
aktiivse konto kontroll. Ülejäänud asukohaetappe ega konto tööd paralleelselt
ei alustata. Täpne jätkamisjuhis on CURRENT_STATE.json-ist genereeritud.


## 29.11.2026 — GitHubi ühendus, avaliku kaardi vastuvõtt ja ettevõtte aadressipunkt

- GitHubi ühendus töötab. Värske hoidla lugemine ja kloon kinnitasid main-HEAD-i ae2f51c8528ffcd5642c19b90cbc43d3d246bce4, puu 423de219e15148d88f42ba88b2a08bd95c1d3828 ja 2529 lähtefaili. See ei asenda kasutaja Maci praeguse tööpuu kontrolli.
- ASUKOHT-1B kaart on vastu võetud: 28.11 raport kinnitab ühe SQL rakendamise, pärast-COMMIT kinnituse, eraldi verify ja commit/push-i; kasutaja lisas sama commiti Ready / Production pildi ning kinnitas „kaart on olemas”. Kõigi varasemate kontrollide läbimist sellest ei tuletata.
- Kasutaja järgmine konkreetne soov on ettevõtte täpne aadress avaliku profiili enda kaardil. Üks aktiivne töö on ASUKOHT-1C. Kinnitatud asula/piirkonna SelectedLocation jääb samaks; eraldi BusinessAddressPoint lubatakse ainult ettevõttele teadliku valikuna.
- Ettevõtte vorm: Leia aadress kaardil → vali tulemus → markeriga eelvaade → Kasuta seda punkti → senine profiili salvestus. Pakkuja vormindatud aadress ei asenda omaniku teksti. Eraisiku juhtnuppe ei lisata.
- Serveri riigi- ja kohafiltriga aadressiotsing kasutab senist Geoapify võtit ja ühist päringueelarvet. Tõend seob aktiivse konto/profiili, revisioni, kogu piirkonna ja aadressiteksti. V3 salvestus delegeerib V2/V1-le ühes tehingus ja ühe revisioniga; vana V2 liides säilib.
- Uus privaatne SQL-skeem hoiab punkti ning aeguvat valmistatud valikut. Vana kliendi aadressimuudatus või kogu piirkonnapunkti muutus eemaldab aegunud täpse punkti. Avalik v2 read säilitab kanoonilise profiili konto/blokeeringukontrollid ning väljastab täpse punkti ainult business/exact korral; peidetud asukoha koordinaadid ei välju.
- 145/145 sihitud rakenduskontrolli, 37/37 PostgreSQL 17.6 native kontrollrühma ning 6/6 range SQL-kinnituse parseri rühma läbisid. CAS/rollback/õigused/vanad kliendid on kontrollitud sünteetiliste kontodega eraldatud andmebaasis; server peatati. Sõltumatu ristkihtide lähtekoodi ülevaatus ei leidnud blokeerivaid lepinguvigu.
- Range TypeScript ja pärast lähtekoodi külmutamist tehtud värske Next 16.4.6 production-build läbisid; allikate enne/pärast räsid kattusid. Puhta keskkonna esimene katse peatus puuduva avaliku Supabase seadistuse tõttu, lõplik kontroll kasutas sünteetilist .invalid URL-i ja avalikku näidisvõtit. Rakenduse sõltuvusi/lukufaili ei muudetud.
- 9/9 päris Chromium 158.0.8127.0 kasutusjuhtu läbisid. Konto/RPC/HTTP olid sünteetilised; välised kaardipäringud katkestati, mistõttu päris Geoapify vaste ja kaardipaanid ei ole kohaliku kontrolliga kinnitatud. Töölaua/mobiili kuvatõmmised üle vaadatud; 390px juures puudub horisontaalne ülevool. Esimese katse testi-lokatori viga säilitati ning parandati ainult testis.
- Uue uuendaja 22/22 sihitud kontrolli läbisid. Säilivad täpse lähtealuse, tööpuu/indexi, sõltuvuste, remote'i, vana raportiahela ja SQL-kinnituse piirid. Neli lugemislukku säilitavad kaheksa varasemat raportikoopiat. Eelmise uuendaja 49 kontrolli on ajalooline tõend, mitte uuesti tehtud katse.
- Uus pakett: selqiro-ettevotte-aadressipunkt-20261129. Kavandatud commit: Show confirmed business address point on public profile map. Uus Maci raport, SQL rakendamine, commit/push, Vercel Ready / Production ja päris aadressi kasutuskontroll on veel ootel.
- Seisukirje, sellest genereeritud üleandmine, HOSTED_PORTAL ja uus täpne paigaldus-/vastuvõtujuhend on samas muudatuses. Vana ae2f51c üleandmise kolm faili säilivad bait-baidilt koos räsidega. Vanu väljastatud pakette ei muudeta ega korrata.
- Järgneb ASUKOHT-2 ainult selle sammu vastuvõtu järel. Vanu kuulutusi ei täideta; otsingukoht ei muuda profiili põhiasukohta ning käsitsi muudetud või taastatud mustand on eeltäitest ülimuslik. Konto kustutamise tervik ja muud pausil teemad säilivad.


## 30.11.2026 — aadressipunkt vastu võetud; valiku selgitus ette valmistatud ja kontrollitud

- Vastu võetud alus on 36a83f4f360c5dede2a436dbe3f88b7d8644d084, puu 9d95b80b7910b129e8c0182bb70cc551c4206f1b, 2572 lähtefaili. 29.11 Maci raport (1 504 820 baiti; SHA256 f05cf7a631b50bf17047256f62c585a06abf8c7107a5244c47fa13581fcced92) kinnitab 145/145 testi, värske build’i, ühe SQL rakendamise, pärast-COMMIT kinnituse, eraldi verify ja push-i. Raporti käsutõendid on kooskõlas; vastuvõtul teste ega paigaldajat ei korratud.
- Sama commiti Ready / Production kasutajapilt on vastu võetud. 30.11 viis kuvatõmmist kell 10.36–10.38 näitavad valitud, veel salvestamata punkti, salvestatud profiili olekut ning täpset markerit avalikul profiilil. Kasutaja kinnitas salvestamise toimimist. Peidetud asukoha tootmiskäiku sellest ei tuletata.
- Kasutaja leidis aadressi, kuid tulemuse rea vajutamise vajadus jäi ebaselgeks: rida paistis tavalise tekstina. Aktiivne väike ASUKOHT-1C parandus lisab aadressi kõrvale Näita kaardil nupu, tõstab eelvaates esile Kasuta seda punkti ning juhatab valitud punkti juurest lehe Salvesta muudatused nupuni.
- Rakenduse muudatus piirdub kahe UI failiga; kahes olemasolevas testifailis on kohandatud selektorid/tekstivõrdlus. Sessioon, API, andmebaasileping, üks profiilirevision ja täpse koha privaatsuspiirid säilivad. Sõltumatu muudatuse ülevaatus ei leidnud probleeme.
- Uue paranduse 11/11 olemasolevat sihitud kliendi/juhtnuppude testi läbisid, 0 viga/vahelejätmist/katkestust/todo. Värske npm run build koos TypeScriptiga läbis Next.js 16.4.6 peal eraldatud Linuxi kloonis sünteetilise .invalid Supabase seadistusega.
- 9/9 Chromium 158.0.8127.0 brauserijuhtu läbisid; 0 JS-viga, kontrolliviga ja allikate muutust. Töölaua ning 390px mobiili kuvatõmmised on visuaalselt üle vaadatud, mobiili scrollWidth 390. Konto/RPC/HTTP olid sünteetilised ning välised kaardipäringud katkestati. Päris Geoapify, kaardipaanid ega uus deployment pole selle katsega tõendatud.
- Kaks esialgset brauseri käivituskatset peatusid enne kasutusjuhte: Chromiumi tegelik binaar puudus ning seejärel ei laadinud absoluutne paketikataloogi require ESM-i sisenemispunkti. 0 juhtu tehti. Eraldatud testiruntime’i täpse build/index.js tee kasutamine võimaldas lõpliku eduka käigu; rakendust ega build’i nende katsete vahel ei muudetud ega korratud.
- Uue uuendaja 11/11 sihitud kontrolli läbisid, sealhulgas sulgemine/laadimine ja muudetud payloadi tagasilükkamine. 14 runtime-moodulist 7 säilivad baiditi ja 7 on kohandatud. Katsetati sünteetilist töövoogu ning tegelikke kohalikke faile; päris Maci/push-i/build’i/SQL-i/võrku uuendaja katses ei käivitatud. Lõpliku ZIP-i tervikluse tulemus seotakse väljastamise eraldi kontrolltõendiga.
- Pakett selqiro-aadressivaliku-selgitus-20261130 on kohalikult ette valmistatud ja kontrollitud. Maci käik kontrollib täpset lähtealust, tööpuud/indexit, remote’i, vastu võetud raportit ja üleandmise kooskõla ning teeb värske build’i ja commit/push-i. Ettevalmistuses läbitud rakendusteste ja brauserikatseid Macis ei korrata; SQL-i ei käivitata.
- Uus arenduskloon on 36a83f4 alusel, haru work/address-picker-clarity-20261130. See ei ole Maci praeguse tööpuu vaatlus. Uue paranduse Maci paigaldust, uut commit/push-i ega tootmise vastuvõttu pole tehtud.
- CURRENT_STATE, sellest genereeritud üleandmine, HOSTED_PORTAL ja uus ADDRESS_PICKER_CLARITY_20261130.et.md eristavad vastu võetud funktsiooni uuest selgituse parandusest. Vanu väljastatud juhiseid ega ajalugu ei muudeta. Pärast paranduse vastuvõttu jätkub ASUKOHT-2; konto kustutamise tervik jääb pausile.


## 30.11.2026 — aadressivaliku selgitus tootmises vastu võetud

- Vastu võetud tootmise commit on 9b338fa7bf1a8c72732a68cc91591872dd84a640, puu e250c191270a6a0ea8388928bf5e0bb56f6ea6c8. GitHubi main-i värske lugemine ja fetch kinnitavad sama commit’i. Kõik üheksa väljastatud payload-faili vastavad commit’ile bait-baidilt.
- Uus Maci raport selqiro-aadressivaliku-selgitus-20261130-raport-20261130-121457-cb0929c80d37.json on 1178630 baiti; SHA256 1bb499756e47cc7d47a0bbe938a0c465b0d7eec1f827aafdcf36e3c562bb05d6. Complete, handoff/build passed, push verified; käsuväljundite räsid, commit’i ulatus, kõik kümme varasemat raportikoopiat ja muutmata sõltuvused on üle kontrollitud.
- Macis tehti üks värske build; rakendusteste ei korratud (not_required_ui_only). Andmebaasi ei kasutatud (not_performed, apply_count 0). Vastuvõtul paigaldajat, build’i, rakendusteste ega SQL-i ei korratud.
- Kasutaja kuus pilti kell 12.15.36–12.19.53 kinnitavad sama commiti Ready / Production olekut, eraldi Näita kaardil nuppu, punkti eelvaadet, valitud/veel salvestamata olekut, salvestatud olekut ning uut aadressi koos markeriga avalikul profiilil. Kasutaja kinnitas: nüüd on arusaadav, proovisin uue aadressiga, sai salvestatud.
- ASUKOHT-1/1B/1C on vastu võetud. Järgmine aktiivne töö on ASUKOHT-2: uue kuulutuse, teenuse ja töö mustandi ühekordne eeltäide aktiivse profiili asula/piirkonna põhiasukohast, säilitades käsitsi valiku, taastatud mustandi ja poolelioleva avaldamiskäsu. Konto kustutamise tervik jääb pausile.
- CURRENT_STATE, sellest genereeritud üleandmine, HOSTED_PORTAL ja uus ADDRESS_PICKER_ACCEPTANCE_20261130.json on ette valmistatud eraldi 9b338fa alusel tööpuus. Need vastuvõtudokumendid ei ole veel uue commit’iga Maci/GitHubi paigaldatud; kaasatakse järgmise sisulise arenduspaketiga. Varasemat paketti ega juhist ei muudeta ning kasutajal pole uut terminalikäsku vaja.


## 30.11.2026 — ASUKOHT-2 ette valmistatud ja kontrollitud

- Vastu võetud alus 9b338fa; GitHubi main-i uus lugemine kell 14.36 Europe/Tallinn kinnitas sama commit’i ja puu. Uut Maci kirjutust, commit/push-i, hosted SQL-i ega deployment’i ei tehtud.
- Uus tavakuulutus, teenus ja töö/ülesanne võtavad aktiivse profiili kinnitatud linna/piirkonna ainult puutumata uue mustandi alguses. Käsitsi muutmine/tühjendamine, taastatud mustand ja pooleliolev avaldamiskäsk on ülimuslikud; hilisem profiili või otsinguriigi muutmine ei liiguta pakkumist. Täpne ettevõtte aadress ei kopeeru.
- Ühine pakkumisele/omanikule seotud HMAC-tõend ja olemasolev valikupilet, suletud privaatne muutumatu käsuseos ning kolme domeeni atomaarne kohaseos. Vanad avaldamise/sisu/pildi kviitungid säilivad. Hilisem vana asukohateksti/koordinaatide muutmine eemaldab ainult kehtetu praeguse punkti viite; vana käsuajalugu säilib.
- Tähtaja ületanud esimene salvestus säilitab sisu ja käsitsi valiku ning nõuab uut kinnitamist. Juba rakendatud käsk kordab oma muutumatut tulemust enne aegumiskontrolli. Ebaselget võrguvastust ei muudeta automaatselt uueks kirjutuseks.
- Parandati tegelikud StrictMode’i algväärtuse katkestamise ja kontekstitõrke käsitluse vead. Auth/profiili/õiguse muutus peatab redigeerimise ja nõuab selget konteksti uuesti kontrollimist; tavaline päringutõrge jätab käsitsi kohavaliku kasutatavaks.
- 555/555 sihitud rakendustesti 22 failis, range TypeScript 5.9.3 ja värske Next.js 16.4.6 production-build läbisid. Kõik 826 rakenduse sisendit ning valitud testisisendid jäid enne/pärast samaks. Sünteetiline avalik Supabase seadistus, sõltuvused/lukufail muutmata.
- 49/49 PostgreSQL 17.6 rühma: kuulutus11, teenus16, töö10, paigaldusümbris12; lisaks parser6/6. Uue kataloogi täpne pärast-räsi 16825b9eb0f05f843608979221646d4350eb2f839dcd91f315fbd217021efcc4. Kohaandmete tehingulisus, vanad lepingud, kordus, õigused, aegumine, rollback ja kadunud pärast-COMMIT kinnitus kontrollitud. Native katsed on järjestikused; paralleelset koormustesti ei väideta.
- 10/10 ühise valija/tavakuulutuse ja 7/7 töövormi/StrictMode’i Chromiumi juhtu läbisid. 390px mobiil ja klaviatuuriga valik kontrollitud. Kontod/HTTP/RPC olid sünteetilised; päris Geoapify ega tootmiskasutust ei väideta. Teenuse tegeliku konto kasutustee jääb paigalduse järel vastuvõtuks.
- Kaks esialgset koondkatset säilitati. Vanade testide suletud importide fixture’id kohandati uute moodulitega; hobuse juba 9b338fa-s puudunud AI/vanasäästu komponendi eeldus seoti säilinud avaldamisnupuga. Rakendust selleks ei muudetud. Muutmata üldise service-ui komplekti 8 aegunud fixture’i viga on eraldi tõendis koos baiditi HEAD-võrdlusega; see komplekt ei kuulu uue muudatuse sihitud paigaldusväravasse.
- Sõltumatud ühise serveri, nelja SQL mooduli, lukujärjekorra ja genereeritud paigaldusümbrise ülevaatused ei leidnud blokeerivat viga. Eelseis seob vastuvõetud profiili/aadressi/töö ning 53 säilinud kuulutuse/teenuse funktsiooni metaandmed. Praegust hosted eelseisu loeb uuendaja enne ühte SQL tehingut; kohalikku deklaratsioonide kompileerimist ei esitata värske hosted vaatlusena.
- Uus pakett selqiro-pakkumiste-asukoht-20261130; commit'i kavand Copy confirmed profile location into new offer drafts. Üks paigalduskäsk, räsiga suletud payload, kogu aluspuu kontroll, kuus varasemat käiku/12 raportikoopiat, sihitud testid ja build, üks SQL tehing + järelkinnitus ning alles seejärel commit/push. Uus täpne JSON-raport kopeeritakse privaatselt Downloads-kausta ja avatakse Finderis.
- CURRENT_STATE, sellest genereeritud üleandmine, HOSTED_PORTAL, uus paigaldusjuhend ja arhitektuur on samas paketis. Maci käik, uue commit’i Verceli Ready / Production ja kõigi kolme vormi tegelik vastuvõtt on ootel. ASUKOHT-3/4 ja konto kustutamise tervik jäävad senisesse järjekorda.


## 2026-12-01 — ASUKOHT-2 eelseisu võrdluse parandatud jätk ette valmistatud

- Kasutaja 11.22 STOP-raport kinnitas 114 faili paigaldamist ning 555 testi, üleandmise ja värske build’i läbimist. Andmebaasi kirjutusi, stage/commit/push-i ei olnud; CLI peatus eelseisu lugemisel. Raporti `stopped_at: build` ei tähendanud build’i ebaõnnestumist.
- Kasutaja 12.03 diagnostikaraport (SHA256 d8bbece0ef34a80306a456b03325887e1e2543ae81277b51b5a5935cdd61b2f6) kinnitas kogu säilinud paigalduse ja tõendid. Kaks ainult metaandmete lugemist läbisid; õigused, profiil, aadress ja töö sobivad, uus release puudub.
- Põhjus on algsesse oodatud kataloogi jäänud testbaasi kirjeldus: listings.id identity puudus, fixture_price_guard ei olnud päris päästiku nimi ning kolm päris päästikut olid välja jäänud. 53 funktsiooni, võtmed, rollid ja ülejäänud veerud/päästikud kattuvad. Paranduse erinevused seoti sama 9b338fa lähteversiooni deklaratsioonidega.
- Eraldi selqiro-pakkumiste-asukoha-jatk-20261201 pakett parandab ainult sama 114 faili ulatuses SQL-i võrdlus-/koostefailid ja dokumendid. Rakenduse, testide, 01–04 SQL-i, changes.sql-i ja uue kataloogi baidid säilivad. Jätk ei korda läbinud teste/build’i, kuid kontrollib nende tõendeid ja uut üleandmist.
- Jätk säilitab vanad paketid, Downloads-raportid ja päevikud. Uue käigu oma privaatne päevik piirab SQL-i üheks katseks ning nõuab päris pärast-COMMIT kinnitust ja sõltumatut järelkontrolli enne commit/push-i. Peatumisel sama käiku automaatselt ei korrata.
- Kasutaja kettaruumi küsimus: senine raport seda ei mõõtnud; sellest ei järeldu ruumipuudus. Uus jätk salvestab ainult ketta kogu- ja vaba ruumi arvud, faile ei loetle ega kustuta.
- Praegune tõendipiir: parandus ja jätk on ette valmistatud; Maci uus käik, SQL rakendamine, commit/push, Vercel ja päris kasutustee vastuvõtt on veel ootel. Aktiivseks jääb ASUKOHT-2.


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


<!-- SELQIRO_LISTING_SPEED_REPAIR_PREPARED_20261205 -->
## 05.12.2026 — tegelik inventuur vastu võetud; kuulutuste kitsas SQL-kiiruseparandus

- Kasutaja uus raport `selqiro-kiiruse-ja-v1-inventuur-20261205-raport-20261205-120938Z-f73bb020d14b.json` lõpetas complete. SHA-256 `87c0e45e3f61ebe301bc09ffb8c4cf06c2e1063dde88674bffaea597ada470e9`; seotud manifesti, SQL-malli ja nonce-päringu räsid valideeriti. Lugemine toimus ühe READ ONLY / REPEATABLE READ / ROLLBACK päringuna olemasoleva Keychaini ligipääsuga. Enne/pärast Maci snapshot on võrdne, pilve/sisu/Giti kirjutusi ei olnud.
- Tegelik Maci alus: `/Users/taivo/selqiro`, main, HEAD `0e1558ce003025d872554e450e2786b59164024d`, puu `4e738105dcf7c8684281e7268bd83b779eb079ff`, kinnitatud HTTPS-origin. Uue käivitaja alus arvutati vanast kinnitatud täisinventuurist ja muutmata galerii payloadist: 2790 tracked faili ning sama Git-puu. Untracked-faile lugeja ei skanninud; kirjutav paigaldaja kontrollib tegeliku seisu uuesti.
- Värsked neli pilvefunktsiooni vastavad kontrollitud kandidaadi lähtealusele. Viis seller_avatar_url väljundi avaldist eemaldavad data:-avatari vastusest nulliks; profiili originaal, muud väärtused, WHERE/õigused, allkirjad/defaultid/ACL/search_path säilivad. Uued failid lähevad `supabase/repairs/20261205_public_avatar_projection/` alla. Ajaloolisi rakendatud release-/migration-faile ei muudeta.
- Varasem piiratud otsinguvastus ületas 8 MiB ja kordas 3 090 951-baidist avatari; detail 205 oli 3 092 700 B, avatar 99,943%. Kandidaadi 82 native PostgreSQL kontrolli ja värske kataloogi sõltumatu võrdlus kinnitasid kitsa muutuse. Uue tehingu/jooksutaja täpsed ettevalmistuse tulemused on vastuvõtudokumendis ja välise paketi kontroll.json failis. Need pole tootmise ajavõit ega koormustest.
- 3 kontot / 4 identiteeti / 119 tavakuulutust: 10 hallatud V2 säilivad; 109 ilma V2 kviitungita on ülevaatamiseks, mitte automaatne V1 või kustutusvalik. Neil on 175 pildirida ja 501 URL-välja viidet, 7 sõnumi, 5 vestluse ja 1 raporti seos; 106 tähtajad möödunud, 3 tulevikus. 17 teenust, 6 hobusepakkumist ja 4 tööd jäid valikust välja. Täpne inimloetav ID-loend väljastati eraldi; Storage-võtmed/jagatud kasutus ja täielik sõltuvusgraaf vajavad järgmises koristusetapis kontrolli.
- Uus pakett `selqiro-kuulutuste-kiiruse-parandus-20261205` teeb värsked Maci/Giti/pilve kontrollid, lisab seotud lähtekoodi/dokumendid, teeb ühe build’i, salvestab püsiva SQL-kavatsuse, saadab ühe tehingu ning kinnitab COMMIT-i sõltumatu lugemisega enne kitsast commit/push-i. Ebaselget mutatsiooni ei korrata automaatselt. Iga raporti etapp ja täpne privaatne Downloads-koopia säilivad; `SAADA SEE FAIL` ja piiratud Finderi avamine näitavad sama jooksu faili.
- Käesolev dokumentatsioon koostati enne kasutaja uue paigaldaja käivitamist. Tegelik uus Maci build/SQL/commit-push, Verceli Ready / Production ja brauseri kiirusemuutus on uue raporti ning kasutustee tõendiga eraldi kinnitatavad. Kontosid, pakkumisi ega fotosid ei kustutatud. 300/60 s vahemälu, ost/müük/rent/tasuta ning 100 000 kasutaja suutlikkus jäävad oma järjekorda.
- CURRENT, olemasoleva generaatoriga loodud üleandmine, HOSTED, installi-/arhitektuuridokument ja püsivate otsuste AI_MEMORY lisandus on seotud uue paketiga. Kolm asendatavat 0e1558c sisenemisfaili on muutmata ajaloos; päeviku ja AI_MEMORY kogu varasem sisu säilib prefiksina. Vanad räsikaitsega paketid ja eraldi ettevalmistuskandidaadid jäävad muutmata.


<!-- SELQIRO_SCROLL_LOADING_PREPARED_20261205 -->
## 05.12.2026 — c6d79dc ja kiiruse paranemine vastu võetud; kerimise pildijärjekord

- Tegelik raport `selqiro-kuulutuste-kiiruse-parandus-20261205-raport-20261205-125352Z-d995a58f5d18.json` lõppes complete (SHA-256 `51e1b19854d4945ecde4ddaa5856986f100d1ed338c86d1a06ac9a26b553d691`). Sõltumatu vastuvõtt kontrollis kogu eelmise ZIP-i, 23 muudetud rada ja 2808-faililise tulemuspuu, kolm nonce-seotud SQL-päringut ning before/after kataloogiräsid. Üks mutatsioon sai sõltumatu lugemisega commit_verified kinnituse; handoff, build ja push läbisid. Vanu paigaldajaid ja SQL-teste ei korratud.
- Kinnitatud commit on `c6d79dc9648118d157c4a5c33d291929986c12fe`, puu `025d62c971be616c4e0a8414ddc10b4d04297da4`, vanem `0e1558ce003025d872554e450e2786b59164024d`. Värske GitHubi read kinnitas sama main-HEAD-i; kasutaja kuvatõmmisel on sama commit Ready / Production. Raporti Vercel/browser NOT_CHECKED väärtusi ei kirjutatud tagantjärele ümber.
- Kasutaja kinnitas esimesed kuulutused 2–3 s, üldiselt 2–4 s, teenused sarnase ajaga, tööd kohe. Kaks uut piiratud anonüümset lugemist tagastasid otsingus 14 tulemust / 10 386 B ja detailis 205 1751 B, ilma data:-avatarita; varasem loend ületas 8 MiB ja detail oli 3 092 700 B. Brauseri p95, kogu ajajaotus ja 100 000 samaaegne kasutus on mõõtmata.
- Tegelik anonüümne /v2/products vaatlus näitas kõiki 14 kaardi teksti, samal ajal kui alumised pildid ootasid; lõpuks avanesid kõik. Kolm vana otse-Storage-pilti olid tegelikult 1600/1600/4080 px laiad. Neid ei kustutatud ega muudetud. Tööriistakutsete vaheaegu ei esitatud brauseri laadimisaegadena.
- Täpse usePublicImage/publicImageDemand lähtekoodi katse taasesitas järjekorra probleemi: pärast esimest 250 px läheduse sündmust eemaldatud observer ei tühista eemale keritud kaardi veel alustamata nõuet; vanad FIFO nõuded võivad uute nähtavate ette jääda. Uus kitsas parandus jälgib lähedust kuni tulemuse saabumiseni, eemaldab üksnes veel alustamata nõude ja lubab taassisenemist. Aktiivne päring saab lõpetada, kolme aktiivse piir ja laaditud pilt säilivad. Galerii põhivaate kohene laadimine ei muutu.
- Uus `selqiro-kerimise-piltide-parandus-20261205` on source-only pakett: värske Maci/Giti/sõltuvuste kontroll, seotud pilditest, handoff, üks build ning täpne commit/push. See ei otsi Supabase’i haldusligipääsu ega sisalda SQL-i, Storage’i või sisu muutmise töövoogu. Selle uue sammu tegelik build/commit/push, Vercel ja kerimise ajavõit vajavad uue raporti ning kasutustee kinnitust.
- CURRENT_STATE, sellest genereeritud üleandmine, HOSTED, installi-/arhitektuuri-/vastuvõtudokument ja käesolev päevik on uue paketiga seotud. Kolm eelmist c6d79dc sisenemisfaili on muutmata ajaloos, kogu eelnev päevik säilib prefiksina. Eelmised väljastatud räsikaitsega paketid jäävad muutmata. Täpsed sihitud katsed ja sõltumatu ülevaatus on uue paketi kontroll.json failis.
- Esimese otsingu ajastus, järgmise andmelehe käivitaja, CDN 300/60 s, konto sulgemine, vana testsisu täpne valik/failid ning ost/müük/rent/tasuta on eraldi. Pildi nähtavus ei võrdu automaatselt otsingu konto-oleku filtriga; kõigi konto piirangute viieminutilist eemaldumist ei lubata. Midagi ei kustutatud.


<!-- SELQIRO_PUBLIC_MEDIA_CDN_PREPARED_20261205 -->
## 05.12.2026 — 56f8c78 vastu võetud; avalike piltide 300 s CDN-poliitika

- Tegelik raport `selqiro-kerimise-piltide-parandus-20261205-raport-20261205-133757Z-cc477cfb9d53.json` lõppes complete (SHA-256 `5bc2d314ae6e8f773af1a77f24c8a61198a7a8d98e7d66c91a8829ef8244b745`). Muutmata 77-liikmeline pakett ja 13 rada (6 muudetud/7 uut) annavad 2815 faili ja puu `95312102b413f89b2e47417bb67cd5562b626019`. Raporti täpne 29 testi, handoff’i ja build’i PASS on seotud üle vaadatud runner'iga; 518 käsu stdout rekonstrueeriti, Maci TAP-, build- ja Git commit’i tekst jäid kolme digest-only kirjena. SQL-i ega Storage'i toimingut polnud.
- Uus commit `56f8c786aab5e472207b821ae7c3b86cc585c138`, vanem c6d79dc, üks commit/push ja puhas lõppseis on kontrollitud; värske GitHub main-read näitab sama puud. Kasutaja kuvatõmmis kinnitab Ready / Production. Raporti Vercel/browser NOT_CHECKED väärtusi ei kirjutata ümber. Kasutaja ei kinnitanud kerimise üldist kiirusemuutust: teenuse esimene pilt umbes 7 s ühel korral, pisipildid hiljem, esimene ring varieeruv ja teine ring peaaegu kohe. Interneti süüd ega taandarengut ei järeldatud.
- Kuus anonüümset pildi GET-i olid kõik 200 / CDN MISS / private,no-store; põhifail 800 752 B ja pisipildid 10 842 / 4724 B. Serveri request-kestus 1424/660/627 ms esimesel lugemisel ja 341/329/377 ms kordusel; serveri byte/variant mälu tabas. Esimese tööriista TLS/proxy ettevalmistus 4,44 s ei ole kasutaja ajamõõtmine. Andmeid ei muudetud, automaatseid päringukordusi ei tehtud.
- 39 faili lähteaudit kinnitas avaliku pildiseose sisu/identiteedi/galerii/päritolu/cleanup piirid ning konto account_is_available puudumise selles ahelas. Konto UI on read-only, foundation active-only ja vana admin Hide/Restore ei sisalda handlerit. Otsene Auth-haldaja ban/deleted_at võib jätta pildiseose lubatuks. Konto sulgemise/ban'i eemaldumislubadus vajab hiljem kitsast SQL-gate'i, tegeliku kataloogi ja seotud testide tõendit.
- Uus kitsas parandus lisab ainult kontrollitud 200 WebP vastusele ilma Set-Cookie-ta brauseri max-age=0,must-revalidate ning Vercel-CDN max-age=300,must-revalidate. Omaniku/veavastused säilitavad no-store, kõik origin'i kontrollid jäävad alles; cache HIT neid uuesti ei tee. SWR/SIE/force-static/ISR-i, otsingu cache'i, SQL-i või Storage'i haldust ei lisata. Viie minuti piir kirjeldab praeguse pildiseose keeldu ja allesolevat cache'i aega koos poolelioleva päringu taluvusega, mitte kõiki kontooleku muudatusi.
- Uus source-only pakett `selqiro-avalike-piltide-vahemalu-20261205` nõuab värskeid Maci/Giti/sõltuvuste kontrolle, seotud testi, handoff'i, üht build'i ning täpset commit/push'i. Seniste guard'ide tõendit taaskasutatakse; uue lepingu kontroll ja sõltumatu ülevaatus on paketi kontroll.json failis. Uus Maci build/commit/push, CDN HIT ja päris ajavõit on veel deployment'i järel kinnitatavad. Kohalik Nextfixture ei tõenda Verceli aegumist ega kontrollitud 404/503 korral vana sisu andmisest keeldumist.
- CURRENT_STATE, genereeritud üleandmine, HOSTED, installi-/arhitektuuri-/vastuvõtudokument ja päeviku lisandus on seotud uue paketiga. Kolm asendatavat 56f8c78 sisenemisfaili on muutmata ajaloos, kogu eelnev päevik säilib prefiksina. Vanad väljastatud paketid jäävad muutmata. 60 s otsing, konto sulgemine, vana testsisu ja ost/müük/rent/tasuta jäävad eraldi. Sisu ei kustutatud, 100 000 kasutaja suutlikkust ei tõendatud.


<!-- SELQIRO_PUBLIC_MEDIA_CDN_ACCEPTED_20261205 -->
## 05.12.2026 — 3631bab rakendatud; teenuse pildid ja CDN vastu võetud

- Uus tegelik raport 20261205-143110Z-589576276407 lõppes complete: 18 sihitud testi, handoff, üks Next 16.4.6 build ja üks commit/push. Täpne 13 raja tulemuspuu on d8b0efa97bc9352f875a460b9a7b9d845ebd0fa7, 2822 faili; 6 muudetud ja 7 uut. 521 kviitungist 518 stdout rekonstrueeriti; kolm teksti jäid digest/parseri tõendiga. Andmebaasi, Storage’i või konto toiminguid ei olnud.
- GitHubi värske read-only lugemine kinnitas 3631bab ja vanema 56f8c78. Kasutaja eraldi kuvatõmmis näitab Ready / Production; originaalraporti Vercel/browser NOT_CHECKED väärtused säilitati.
- Kasutaja kinnitas kümne pildiga teenuse põhipildi ja pisipiltide nähtavale jõudmist umbes 1–2 sekundiga. Kolme sama teenuse pildi kuus GET-i näitasid MISS×3→HIT×3; HIT koguedastusajad olid umbes 0,370/0,240/0,197 s. Üle 320 s järel andsid kuus GET-i uue MISS×3→HIT×3 ja uued origin’i Date väärtused, kuid sisenemispiirkond muutus sfo1→cle1. See ei tõenda sama cache-kirje aegumist. Kõik failiräsid säilisid. Cache’i Server-Timing ei ole HIT-i töötlusaja mõõt.
- Tõend on piiratud kolme teenuse URL-i ja ühe tööriistakeskkonnaga. Täpset üldist 300 s ülemist piiri, eemaldatud sisu/503 käitumist, Auth-ban’i või 100 000 kasutaja suutlikkust ei tõendatud. Järgmine kitsas töö on account_is_available ühtlustamine kolmes avaliku pildi seoses; 60 s otsing, ost/müük/rent/tasuta ja vana V1 testsisu jäävad oma järjekorda.
- Jooksev seis, sellest genereeritud üleandmine, HOSTED ja päevikulisa on välises üleandmises ette valmistatud järgmise põhjendatud lähtekoodisammu jaoks. Uut Maci kirjutust, commit’i, deploy’d ega vana testi/paigaldaja kordust selle vastuvõtu ajal ei tehtud.


<!-- SELQIRO_PUBLIC_MEDIA_ACCOUNT_FENCE_PREPARED_20261205 -->
## 05.12.2026 — avaliku pildi konto saadavuse kitsas parandus ette valmistatud

- Kasutaja kinnitas soovitatud järgmise sammu pärast 3631bab CDN-i kasutustee vastuvõttu.
- Kolm SQL-funktsiooni lisavad avaliku haru olemasoleva account_is_available kontrolli. Eraisikul kasutatakse identities.user_id; ettevõttel business_accounts.owner_user_id. Üleslaadija ajalooline actor_user_id, omaniku harud, ACL-id, pildi päritolu ja 300 s CDN säilivad.
- Sihitud tegeliku PostgreSQL 17.6 katsed kasutavad sünteetilisi kontosid ja faile. Täpsed katsed, käivituslogid ja piirid on paketi tõendis. Kogu tootmisskeemi RLS-i, konto sulgemist ega suurt samaaegsust ei loeta tõendatuks.
- Uus räsikaitsega uuendaja on seotud 3631bab 2822 faili inventuuriga. Enne kirjutusi loeb see tegeliku pilve kataloogi; kolm sihti, 18 sõltuvust, projekti/instance’i, valmisolek ja omaniku/konto skeem peavad vastama. Build eelneb ühele SQL-katsele; iseseisev lugemine kinnitab COMMIT-i. Ebaselget kirjutust ei korrata automaatselt.
- Ettevalmistus ei teinud Maci/Giti/pilve/Storage’i kirjutusi. Uue paketi tegelik rakendamine, SQL COMMIT, commit/push, Vercel ja avalik kasutustee jäävad uue raporti järgi vastu võtta. Sama sammu dokumentidesse on liidetud eelmise CDN-i vastuvõtu seni väline üleandmine.


<!-- SELQIRO_PUBLIC_MEDIA_ACCOUNT_FENCE_R2_PREPARED_20261205 -->
## 05.12.2026 — kirjutuste eel peatunud konto-pildi pakett ja r2

- Tegelik 17:31:50 Tallinn raport: üks lugemispäring, kolm sihti exact before, scope_valid=false ja DATABASE_EXACT_BEFORE_REQUIRED. Lähtefailide muutmine, build, SQL-i rakendamine ja commit/push ei alanud; privaatsed jooksufailid säilisid. Viimane kinnitatud lähtealus on jätkuvalt 3631bab.
- Ettevalmistuse viga: require_actor oodatud ACL-ist puudus olemasolev contact_writer EXECUTE. Kinnitatud lähtefail ja tegelik 22.11 kataloog tõendavad õigust. R2 parandab ainult selle sõltuvuse acl/resolved_acl ootust; tootmisse GRANT-i ei lisata. Varasema ACL-ülevaatuse puudus on uues sõltumatus ülevaatuses sõnaselgelt parandatud.
- Kolm kandidaatfunktsiooni ja sihtide enne/pärast kataloogid on r1-ga identsed. R2 lisab verify detailse diagnostika, säilitades range värske lähteoleku, ühe SQL-katse, sõltumatu COMMIT-i lugemise ja 128 KiB transpordipiiri. Vana koondraport ei tõenda, et muid pilveerinevusi pole.
- Läbitud on 19 uut päris PostgreSQL-i juhtumit ning 19 uut käivitaja kontrolli. Varasemad 198 käitumisjuhtu ja 12/41 käivitajajuhud on taaskasutatud tõend, mitte uued jooksud. Uus ettevalmistus ei kasutanud kasutaja pilve/andmeid, Maci ega Storage’it.
- Uus r2 pakett on ette valmistatud. Tegelik rakendamine, build, SQL readback, uus commit/push ja Vercel ootavad sama r2 jooksu tõendit. R1 väljastatud pakett ja raportid on muutmata; vana käsku ei korrata.


<!-- SELQIRO_PUBLIC_MEDIA_ACCOUNT_FENCE_R2_ACCEPTED_20261205 -->
## 05.12.2026 — e8235d6 konto-pildi parandus vastu võetud

- Tegelik r2 raport lõpetas kell 18:03:27.039 Tallinn. Üks SQL-apply ning eraldi readback kinnitasid kolme funktsiooni täpse lõppoleku; 18 muutmata sõltuvust ja kõik 16 tingimust vastasid enne/pärast.
- Raportis handoff/build passed, commit/push verified. Täpne uus puu 7d10a381ad18431f71f52c101308ba95004f9df7 sisaldab 2836 faili; 19 lubatud muudatust, ainus vanem 3631bab. Eraldi GitHubi lugemine kinnitas sama commit’i ja main’i.
- Verceli kasutaja kuvatõmmis näitab e8235d6 Ready / Production; Verceli GitHubi staatus on success. Kasutaja kinnitas kiiret kümne pildiga esimest ringi ja kohest kordusringi. See ei ole mõõdetud koormus- ega CDN-aegumiskatse.
- Vastuvõtus ei korratud paigaldajat, build’i, teste, SQL-i ega pilveandmete kirjutusi. Build’i toorlogi pole saadetud raportis; selle maht, räsi, edukas protsess ja parseritõend on säilinud.
- Kontode, kuulutuste, fotode, sõnumite ja päevikute kustutamist ei tehtud. CDN 300 s ning lihtne kontomudel säilivad. Suure samaaegse koormuse, konto sulgemise ja V1 otse-URL-i piirid jäävad alles.
- See vastuvõtudokument on väliselt ette valmistatud järgmise sisulise sammu juurde; seda ei loeta eraldi Maci või Git-commit’i muudatuseks.


## 2026-12-05 — üldkuulutuse tehinguliigi audit ja lugemispakett

Kasutaja kinnitas järgmise sisulise töö: müük, ost, tasuta üleandmine ja sobivate kategooriate rent. Audit tehti e8235d6 täieliku räsikontrollitud lähtekoopia põhjal. Valitud on kategooriast eraldi liik, muutumatu lisand salvestuskatsele, hinna/liigi/ajaühiku ühine salvestus ning serveris enne lehekülje valikut rakenduv filter. Kuus lugemisala ja anonüümne jagamisadapter on kaardistatud. Vana teadmata liiki, hobuseid ja täpset rahamudelit säilitatakse.

Koostatud on uus piiratud ainult lugemise kataloogipakett selqiro-kuulutuse-tehinguliigi-eelkontroll-20261205. Selle 25 töövoo offline-kontrolli läbisid; SQL-i, parseri ja pakendi eraldi kontrolltõendid kuuluvad väljastatud materjali. Maci uut käivitust ega pilve lugemist pole veel tehtud. Rakenduskood, feature-SQL, build ja deployment on tegemata. Järgmine samm on selle jooksu täpne JSON-raport. Käesolevad dokumendid on väliselt ette valmistatud, mitte Macis/Gitis rakendatud.


## 05.12.2026 — tehinguliigi eelkontroll vastu võetud; V2 teostus

Kasutaja saadetud 19:14:56 Tallinna eelkontroll lõpetas terviklikult; raport SHA-256 ee3c366f07b3dd3cd6f7e03c7e1414896342af98778840b193d2a85a2f50fad7. 65 funktsiooni toorkeha vastas kinnitatud e8235d6 lähtefailile. See jooks ei muutnud andmeid ega lähtekoodi. Kordusdiagnostikat ei nõutud.

Kasutaja loobus V1 lehe toe nõudest. Ette valmistatud üks praegune V2 tehinguliigi leping: loomine/jätk, muutmise terms+price CAS, serveris filtreeritud otsing, detail/profiil/Minu ala ja uute sõnumikaartide hinnasõnastus. Vanu liike, avaldamise sisu, päevikuid ega sõnumikaarte automaatselt ei teisendata. Rent kasutab üht kategooriapoliitika JSON-allikat ja SQL-i kontrollitud koopiat. Täielik build läbis; sihitud/native kontrolli täpsed tulemused on paketi tõendites. Maci rakendus, SQL commit/readback, Git push, Vercel ja päris kasutustee on veel kinnitamata.

Laia listings/listing_images SELECT-õiguse kõrvaldamine jääb järgmiseks õiguste tööks pärast V2 poe-rubriigi otsepäringu asendamist. Sellest paketist ei tehta 100 000 samaaegse kasutaja valmisoleku järeldust. Brauser puudus; komponendi renderdus ei ole päris veebikatse.

Paigaldaja sõltumatu lõppülevaatus: 29 piiritletud kontrolli läbisid. Jätkamise
koondoleku viga parandati; läbitud teste ega nende tõendeid ei korrata. Need
on ettevalmistuse kontrollid, mitte uus Maci või pilve rakendustõend.


## 05.12.2026 — tehinguliigi vastuvõtt ja kuulutuse jätkamise parandus

- Raport `selqiro-kuulutuse-tehinguliik-20261205-raport-20261205-182503Z-838f481adffe.json` kinnitab 8cdde3f rakendumise, ühe SQL-i ning sõltumatu readback’i, sihitud kontrollid/build’i ja commit/push’i. Sama commit’i Ready / Production ning nelja tehinguliigi avalikud kuulutused on kasutaja kuvatõmmistel. Vana paigaldust ei korrata.
- Järgmise mustandi asukoha puudumise põhjus korrati: reset-callback loob uue põlvkonna enne editing-teadet, vana hook tarbis eeltäite published-olekus. Parandus lükkab eeltäite edasi ja tõkestab hilise vastuse esitatud või muudetud mustandisse.
- Ebaselge lõpliku avaldamisvastuse järel lisati üks seotud status-lugemine ligikaudu 8-sekundilise piiriga. Uuesti avaldamist, üleslaadimist ega päeviku kustutamist ei tehta. Kasutaja kinnitas, et vana müügi lõpptulemus ilmus käsitsi Kontrolli ja jätka järel; algse vea täpne etapp pole teada.
- Ebakindla oleku Kontrolli tulemust ei vaja uut reeglikinnitust. Lõppoleku teade on ülimuslik hilisele reeglite laadimise veale. Detailivaate ostja/avaldaja ja asukoha tekst ühtlustati.
- 51 uut sihitud juhtumit, 28 seotud olemasolevat regressiooni ning täielik build läbisid ettevalmistuses. Paigaldaja 21 piiritletud kontrolli läbisid; uue etapi npm-tõendi jätkamiskaitse parandati. Esimene build’i keskkonnatõrge (väljaspool juurt asuv node_modules link) säilitati logis ja lahendati samade sõltuvuste kohaliku koopiaga.
- Uus parandus on ette valmistatud eraldi pakina. Maci kirjutusi, SQL-i, Giti push’i ega deployment’i ei tehtud siin. Täpne järg: HOSTED_PORTAL.md üks uus käsk → sama jooksu raport → sama commit’i Ready / Production → ühe järgmise vormi asukoht ja avaldamise lõpptulemus.


## 2026-12-05 — valuuta üleminek ja kinnisvara seisukorrad (ettevalmistus)

- cc245b6 paigaldusraport, sama commit’i Ready / Production ja asukoha kasutustee vastu võetud.
- Sama mustandi tasuta→hinnaga üleminekul taastub valuuta; summa jääb uuesti sisestada.
- Kuus kinnisvara seisukorda, maa null ja kategooriapõhised vormi/muutmise/otsingu valikud.
- Vana avaldamissisend ja generic seisukord säilivad; ajalooliste kirjete teisendust ei tehta.
- 85 sihitud rakenduse juhtumit, PostgreSQL 17.6 sünteetiline läbiv kontroll ning täielik build läbisid ettevalmistuses.
- Uus pakett selqiro-kuulutuse-valuuta-ja-seisukorra-parandus-20261205; Maci/SQL-i tegelik rakendumine, push ja Vercel vajavad uut raportit.
- Täpne arhitektuur: docs/architecture/listing-currency-condition-20261205.md.


<!-- SELQIRO_LISTING_RELIABILITY_PREPARED_20261206 -->
## 06.12.2026 — caccfc8 vastuvõtt, mahu põhjus ja kuulutuse töökindluse ettevalmistus

- Tegelik `selqiro-avaldamise-taastamise-parandus-20261206-raport-20261206-114639Z-a95f443dcc43.json` kinnitab caccfc8, puu dad92a22a0f157060b5221dd83584c237f45ede1 ja 2925 faili. Raporti SHA-256 on 0ee0544f24b994ce7dc9743b8078fe90fa0bf112452cbbbc6e1922baa68ac153. 189 testi, handoff, värske build ning commit/push kinnitatud; andmebaasi ja Storage’i toiminguid 0. Kasutaja kuvatõmmis näitab sama commit’i Ready / Production. Vastuvõtus paigaldajat ega kontrolle uuesti ei käivitatud.
- Telefonis ilmnes `status/attempt_not_found`; hiljem õnnestus ühe fotoga kuulutus. Kümne fotoga katse andis `prepare/capacity_bytes`, ning lehe uuesti laadimisel kadus täitmisel olnud vorm. Puuduva staatuse ja hilisema mahu keeldumise põhjuseid ei samastata identiteedi kontrolli oletusega.
- 15:08:19 Tallinna ainult lugemise raport (SHA-256 d3a821e98af1d34b79f482e9459e0f141c2db3e16b1a534ab90f9ef81f9b95cb) näitab Garaaz kontol 216 MiB arvestatavat reserveeringut ja 84 MiB vaba. Kümne pildi praegune reserveering on 290 MiB ning konto piir 300 MiB. Sobivaid koristusobjekte 12; aktiivseid aegumata katseid 0. Valmis metainfo ei tõenda tegelikku koristust ega selgita varasemat provider/runtime tõrget. Kompaktne kviitung ei sisalda kontode UUID-sid ega objektiteid.
- Kasutaja kinnitas, et liides peab jääma lihtsaks: esmalt tavakuulutus, seejärel sama põhimõte teenustele ja tööle. Uus kandidaat salvestab ordinary vormiväljad ja algsed fotobaidid selles brauseris kasutaja/identiteedi/sisuversiooni järgi. Vana vahelehe kirjutus ja kinnitatud katse Lisa järgmine ei tohi uuemat mustandit kustutada. Kohalik piiratud salvestus pole serverimustand ega seadmeteülene varukoopia.
- Minu ala saab piiratud automaatse jätkamise läbi olemasoleva kaitstud worker’i. Uus autentitud route loeb kokkuvõtte, teeb ühe piiratud pass’i ja loeb tulemuse. Ühine claim/lease/proovide/kustutuse/puudumise tõendi/kinnituse leping ei muutu. Tõrke piiratud raport säilib ka mahu keeldumisel. Õnnestumine on vaikne; automaatika ei jää lõputusse ringi.
- Lõplikus 12 faili jooksus läbis 269/269 sihitud testi, 0 vahelejäetut. 28 muudetud rakenduse/testi faili lõplik ülevaatus ei jätnud kohustuslikke parandusi. Handoff ja värske Next.js 16.4.6 build läbisid; kood testimise ja build’i ajal ei muutunud. Algne välise node_modules lingi keskkonnatõrge säilitati ja lahendati samade sõltuvuste kohaliku koopiaga. Pakendaja 18/18 runtime-kontrolli ja eraldi üks prefiksikontroll läbisid; neid ei esitata ühe 19-testilise jooksuna. Lõplik paketi pitser on eraldi välises tõendis. Päris brauseri/IndexedDB ja telefoni katset siin ei tehtud.
- Ettevalmistus ei teinud Maci/Giti võrgu/pilveandmete/Storage’i toiminguid. Uus paigaldus, selle commit/push, matching Vercel ning päris telefoni säilimise ja kümne pildiga avaldamise kontroll on järgmised eraldi tõendid. Serverimustand, sõltumatu ajastatud koristaja ning teenuste/töö vormid sellesse sammu ei kuulu.
- Kolm eelmist seisufaili säilivad täpselt `docs/continuity/history/before-listing-reliability-20261206-caccfc8/` all. Uue sammu tehniline piir on `docs/architecture/listing-reliability-20261206.md`; üks uus käsk ja raporti tagastus on `docs/continuity/HOSTED_PORTAL.md` failis.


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


## 2026-12-08 — Bound job publication waits and preserve recovery

Accepted f1223b8 horse-form run, exact 3251-file source tree, 174 tests/build/handoff/push, matching Ready / Production and user location-default confirmation. User requested job reliability only, no timing instrumentation. Reproduced stalled RPC save/receipt and V2 location response readers despite signalled deadlines using actual SDK/API/JobSession with synthetic HTTP. Narrow client wait settlement preserves unknown outcome, exact pending key and explicit read/retry flow; no automatic mutation retries, SQL, dependencies or normal-flow requests added. Baseline 138 tests passed; two old jsdom-dependent files could not start because isolated jsdom is absent, logs retained. Final package requires focused regression/build/handoff proof; actual Mac/Production rollout remains separate. Current boundaries and one command live in docs/continuity/CURRENT_STATE.json and HOSTED_PORTAL.md.


## 2026-12-09 — Retire legacy V1 entry points and direct media access

Accepted d80f92e Mac run, exact 3258-file source tree, 162 tests/build/handoff/push,
matching Ready / Production and user confirmation of normal job creation.
User now authorizes ending V1 and waives retention of old test messages/images/listings.
Candidate physically replaces 13 legacy page implementations with validated V2
redirects or 404, retains shared sign-in/location APIs, and makes navigation V2-only.
A guarded database release removes direct browser access to messaging tables and
legacy message storage, and browser writes to shared managed image buckets, while
checking preservation of V2 server authority. No mass content/account deletion.
The final package requires focused application/SQL/framework tests, a fresh build
and loopback HTTP/browser proof. Live database execution and rollout are separate
Mac report/deployment evidence. Known V2 media wait-settlement issues from the prior
audit remain a separate following reliability fix, not claimed solved by retirement.


## 09.12.2026 — V1 vastuvõtt ning V2 meedia ja avaliku profiili töökindluse kandidaat

V1 sulgemise 88f5518 raport (SHA-256
78526f18a25d0b0b4a1b7807d37027ad8824f3da0e117dab8879e49df4da70af)
on vastu võetud: 99 kontrollpunkti, 3286-failine täpne puu, 90 raportis
nõutud testi, build/handoff, üks SQL-i rakendamine koos sõltumatu readback’iga
ja üks commit/push. messages-kaust oli juba privaatne; kaks lugemist ja
null Storage’i muutmist. Sama commit’i Ready / Production ning kasutaja
kinnitatud sisselogimine, avatari/taustapildi vahetus ja sõnumifoto saatmine
ning vastuvõtmine on eraldi vastu võetud. Vana uuendajat ei korratud.

Garaaz avalik kuulutuste RPC andis lugemisel HTTP 500 / SQLSTATE 57014.
Piiratud ühe kaardi vastuses oli ligi 3 MB vana inline-avatari välja;
Taivo Garaaz kaheksal kaardil kordus sama 117423-märgine vana avatar.
Uus üksiku RPC kandidaat võtab praeguse hallatud avatari ühe korra ja
valib lubatud kirjete lehekülje enne kaartide/piltide koostamist. Signatuur,
õigused, nähtavuse filtrid, koguarv ja järjekord säilivad. Tootmiskataloogi
täpsus jääb kaitstud eelkontrolli, rakendumine uue jooksu readback’i tõendada.

Meedia HTTP-fetch ja keha lugemine, pildi kohalik ettevalmistus ning vestluse
konto alglaadimine saavad lõppeva koguooteaja. Hiline pilt või vastus ei
kirjuta uut identiteeti üle; ressursid vabastatakse. Esimene kindel 400/409
lubab sõnumifoto eemaldamist; varasem ebaselgus ning 503 säilitavad sama
fotot ja võtit. Ebakindlat kirjutust ei korrata automaatselt. Uue kliendi
30 katset läbisid; sama kogu vanal alusel andis 5 PASS / 25 FAIL. Profiili
21 sünteetilist SQL-katset läbisid; need ei ole tootmise koormuskatse.

Uus pakett selqiro-v2-piltide-ja-profiili-tookindlus-20261209 on kandidaat.
Lõplik koondkontroll/build/pakend ning tegelik Maci/SQL-i rakendumine ja
matching deployment on eraldi tõendid. Uued tutvustused, piltidega teated
ja Uudised on edasine tooteettepanek, mitte selle paketi funktsioon.
Kolm eelmist seisufaili säilivad bait-baidilt
`docs/continuity/history/before-media-profile-reliability-20261209-88f5518/` all.
Täpne piir: `docs/architecture/media-profile-reliability-20261209.md`;
käsk: `docs/continuity/HOSTED_PORTAL.md`.


### 09.12.2026 — V2 piltide/profiili kandidaadi kontrollid

Sihitud rakenduse kogu 161/161 PASS ja täpne enne/pärast lähtekaart sama. Eraldi DOM 33/33 PASS, SQL 21+17+10 PASS ning uuendaja 76/76 PASS. Kaks aegunud DOM-rakist korrastati kehtivale V2/schema 3 lepingule; algsed vead ja korrastatud kogu kontrolliti ka muutmata 88f5518 rakendusel. Lõpliku värske build’i ja pakendi tegelik tõend säilitatakse üleantava paketi proof/ all. Uue tootmisversiooni kinnitust veel ei ole.


## 09.12.2026 — meedia/profiili tegeliku STOP-i vastuvõtt ja parandatud jätk

Kasutaja Maci 14.17 Tallinn lõpetatud raport SHA-256
ada5d43ae4677b1fd4563feb502ee8de6b9a261f1644294ad054f0b6c38e1b48
on 58 sõltumatu kontrolliga vastu võetud. Algse paketi 46 faili (18 olemasolevat
muudetud, 28 uut) olid paigaldatud; 161 nõutud testi, handoff ja build
läbisid, build tõendas 59 marsruuti ning 64 räsitud artefakti. 332 käsku
lõpetasid ja protsesside koristus oli kinnitatud. HEAD jäi 88f5518,
index alusega samaks, stage/commit/push’i ei tehtud.

Üks read-only andmebaasi eelkontroll tagastas HTTP 400 täieliku 210-baidise
kehaga. Sanitiseeritud klassifikaator andis unsupported_sqlstate;
SQLSTATE ja vea algtekst ei ole raportis. SQL-i rakendamisi ja Storage’i
toiminguid 0. Ei kinnitata uut SQL-i seisundit ega deployment’i.

Lähteülevaatus tuvastas, et algse profiilipäringu release’i kaitse ootas
slot_asset(uuid,text) esialgset määratlust, kuigi 68c3996 media-load parandus
oli hiljem vastu võetud. Täpne uus määratluse SHA-256 on
1854ad13b647f7ee040bff34bbdcda5f8ed5d7780a570c12229a541d1a17b29a.
Algne katserakis laadis vanema abifunktsiooni. Native-katses annab algne
pitseeritud eelkontroll hilisema funktsiooniga P0001/media_helper_drift;
ainult selle räsi parandamine lubab määratluse ning tundmatu muutus
jääb keelatuks. See tõendab paketi viga, mitte raportis puuduvat live-veateksti.

Parandatud kandidaat tehti eraldi lähtepuus; algne väljastatud puu ja pakett
säilivad. Muutub ainult üle vaadatud hilisema abifunktsiooni oodatud räsi,
sellest genereeritud kontrollid ja nende rakis/tõendid. RPC paranduse keha,
rakenduse meedia käitumine, õigused, kontod ja andmeread jäävad algse
kandidaadiga samaks. Kohalik parandatud SQL: 22/22 päring, 19/19 ümbris
koos 67 keeldumiskontrolliga, 10/10 kviitung; lähtega seotud koondtõendi
SHA-256 43d75aecf2945caf7ecf657a302e2969163a5c8cc6909317af0ab515cfc2b5cd.
Tootmispäringuid selles ettevalmistuses ei tehtud. Uue ainult 38 fikseeritud
kaitseteatega veaklassifikaatori 14/14 testi läbisid; algset raportit ei
klassifitseeritud tagantjärele ümber.

Uus selqiro-v2-piltide-ja-profiili-jatk-20261209 jätkab eraldi päevikuga.
Varasema rakenduse/build’i tõend jääb algsete sisenditega seotuks ning
vajab nende ja artefaktide värsket kontrolli; uus SQL-i ja jätkamise tõend
on eraldi. Üks kaitstud apply ja sõltumatu verify eelnevad commit/push’ile;
ebaselget kirjutust ei korrata pimesi. Jätkupaketi lõplik raamistiku- ja
pitseerimistõend ning kasutaja uus Maci/Productioni jooks on eraldi väravad.

Eelmised kolm seisufaili säilivad bait-baidilt
`docs/continuity/history/before-media-profile-recovery-20261209-121726Z/` all.
Vastuvõtt: `docs/continuity/media-profile-stopped-accepted-20261209.json`.
Praegune seis ja üks käsk: CURRENT_STATE.json ning HOSTED_PORTAL.md.
Ulatus: `docs/architecture/media-profile-reliability-recovery-20261209.md`.
Kasutaja palutud pooleliolev töö lõpetatakse enne uusi profiili funktsioone.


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

<!-- SELQIRO_PUBLICATION_ORDER_PREPARED_20261210 -->
## 10.12.2026 — esimese avaldamisaja järjestus ette valmistatud

Kasutaja võttis 87615f7 fotovaliku paranduse vastu: olemasoleva hobusemustandi
kahe fotoga avaldamine õnnestus arvutis ja telefonis. Järgmise tööna kinnitas
kasutaja avaliku „Uuemad enne” järjestuse parandamise. Auditi alusel oli
esimene `published_at` ja kehtivus õige, kuid hobuse otsinguprojektsioon kasutas
mustandi `created_at` aega.

Eraldi `20261210_discovery_publication_order` parandus muudab hobuse
projektsiooni ajaallika `coalesce(published_at, created_at)` väärtuseks ning
uuendab ainult olemasolevate hobuseridade erinevad `sort_at` väärtused.
Algallika ajatemplid, avaldamisajalugu, asukohad, teised pakkumised ja
ajalooline paigalduskviitung säilivad. Tavakuulutuse lõplik kirjutaja loob
avaliku rea ja muutumatu kviitungi sama serveriajaga; selle haru säilib.

Turuotsingu vana lehekülje kontekst aegub teadlikult. Teenuste/töö kontekst ja
avalik skeem jäävad samaks. `LocationResults` näitab kuvatud tulemuste juures
tekkinud lugemisvea korral olemasolevat „Näita algusest” tegevust.

Kontrollid: 11 sisulist SQL-katset, 19 täieliku SQL-malli juhtumit koos 31
oodatud keeldumisega, 9 Python-lepingukontrolli, 3 tegeliku komponendi/hook'i
jätkamistesti ning värske Next.js 16.4.6 build koos TypeScriptiga ja 68 teega
läbisid. SQL-katsed on PGlite 0.3.14 / PostgreSQL 17.5 sünteetilises keskkonnas;
need ei ole elava andmebaasi ega päris kontoga brauseri katsed. Täpsed sisendid
ja tõendid: `tests/discovery-publication-order/proofs/`.

Maci pakett kontrollib täpset main 87615f7 alust, uusi sihitud kontrolle ja
värsket build'i, teeb ühe kaitstud SQL-toimingu ning eraldi järelkontrolli.
Commit/push nõuavad kinnitatud tulemust. Uue paketi tegelik Maci raport,
SQL-i kinnitatud seis ja Ready / Production on väljastamisel veel ootel.
Üks kehtiv käsk on `docs/continuity/HOSTED_PORTAL.md` failis.


<!-- SELQIRO_PUBLICATION_ORDER_ACCEPTED_20261210 -->
## 10.12.2026 — avaldamisaja järjestus tootmises vastu võetud

Maci 16:54:48 Europe/Tallinn lõpetatud raport SHA-256
`89db3f0ca3aaadbabdb8bc7534c43c129ce38d75400c68964dcdb27fb2aaf2c0`
on kontrollitud suletud avaldamisaja paigaldaja vastu. Üheksa SQL-lepingu
kontrolli, kolm kasutajaliidese jätkamise testi, üleandmise kontroll ja
värske Next.js 16.4.6 build läbisid. Raport sisaldab 73 build'i artefakti,
sealhulgas 68 marsruuti.

Kolm järjestikust SQL-päringut on eelkontroll, üks parandustehing ning eraldi
järellugemine. Muudeti 12 hobuse tuletatud otsingurea `sort_at` väärtust;
kuulutuste algallika ajatemplid säilivad. Järellugemine kinnitas parandatud
seisu enne commit'i/push'i. Raport ja eraldi remote Git-lugemine kinnitavad
main `5bfe267543e269bf6ba9eb05d8eff7bb69c16cc3`, tree
`652c3142b2c0d9205f11ec48d8b94c654245f522`; see vastab suletud paketile.

Kasutaja kuvatõmmisel on sama 5bfe267 Ready / Production. Kasutaja kinnitas:
„nüüd on mustandist tehtud kuulutused kõige ees”. Avaliku vaate kuvatõmmisel
on telefonis ja arvutis mustandist avaldatud kuulutused vastavalt esimene ning
teine. See kinnitab nende asukohta tegelikus kasutusvoos; uus järjestus ei anna
mustanditele eraldi eelist, vaid kasutab esimest tegelikku avaldamisaega.

Praegune seis ja genereeritud üleandmine on uuendatud lõpetatud tööks.
Uut paigalduskäsku pole. Ettevalmistuse tõendid, suletud pakett ja algne raport
säilivad muutmata. Vastuvõtt ei teinud uusi andmebaasi-, Storage'i ega
brauseritoiminguid; toorraportit ja kuvatõmmiseid avalikku hoidlat ei lisata.
Täpne kokkuvõte: `docs/continuity/publication-order-accepted-20261210.json`.


<!-- SELQIRO_HOME_SEARCH_PREPARED_20261210 -->
## 10.12.2026 — telefoni asukohaotsing vastu võetud; otsingukeskne avaleht valmis

Kasutaja kinnitas telefonis asukoha järgi otsingu toimimist ja seda, et
otsingukoha vahetamine ei muutnud profiili asukohta. See võtab vastu need kaks
kasutusteed; ei väida kõigi riigipiiri või koormuse juhtumite uut kontrolli.
Järgmine lubatud töö 09.12 taastatud järjekorras on otsingukeskne avaleht.

Uus V2 avaleht kasutab olemasolevaid otsingu URL-i, keskpunkti ja asukohavalija
mooduleid. Kuulutused/Teenused/Töö, märksõna ning riik ja soovi korral
kinnitatud koht avavad vastava päris tulemuste vaate. Päise/logo/mobiilimenüü
lingid kannavad konteksti kaasa; brauseri Tagasi taastab avalehe valikud.
Näidiskuulutused, väljamõeldud hinnad/kaugused ning tegevuseta nupud eemaldati.
Pakkumise lisamise ja Minu ala lingid viivad olemasolevatesse vaadetesse.

Vigane või kinnitamata asukoht, märksõna viga, teksti koostamine ning asukoha
kinnitamise või navigeerimise ootel olek takistavad saatmist. Ainult avaleht
lubab kinnitatud koha väljal Enteriga otsida. Brauserikatse leidis senise
asukohavalija „Proovi uuesti” nupu kadumise fookuse liikumisel. Fookuse piiri
laiendamine kogu valijale säilitab taastamise nupu klaviatuuri ja hiire jaoks.
Valijast lahkumine sulgeb soovitused; riigivahetus tühistab varasema päringu.

Kontrollid: 40/40 Node-katset, lint, värske Next.js 16.4.6 build koos
TypeScriptiga ja 68 teega, 13/13 päriskomponentide brauserijuhtu ning 6/6
päris Nexti navigeerimise juhtumit läbisid. 320/390 px vaated ei ületanud
ekraani laiust. Teenusevastused olid sünteetilised või blokeeritud; päris
kasutaja, andmebaasi, telefoni ega Productioni uut kontrolli ei väideta.
Lähte ja tõendite räsid on `tests/home-search/proof/verification.json` failis.

Rakenduse alus jääb main 5bfe267; kuue vastuvõtudokumendi cb31e6c muudatused
on kaasatud. Ainult koodi Maci paigaldaja nõuab täpset alust, 13 uut sihitud
testi, üleandmist ja värsket build'i enne commit/push'i. SQL-i, Storage'i,
profiili asukohta, tulemuste lugejat ega sõltuvusi ei muudeta. Maci jooks ning
matching Ready / Production ja avalehe kasutajakatse on väljastamisel ootel.

Tööjärjekord on `docs/continuity/PRODUCT_WORK_QUEUE.md`; järgmine tooteetapp
pärast avalehe vastuvõttu on profiili tutvustus, jälgimine, piltidega teated
ja Uudised. Senised fotode, järjestuse ja telefoni asukoha vastuvõtud säilivad.


## 12.12.2026 — teadete paigaldus vastu võetud; kujunduse viimistlus

Maci jätkamisraport `aa2c5734…` kinnitab commit’i `3c92d96`, ühe SQL-i
paigalduse ja sõltumatu lugemise. GitHubi main-puu ning kasutaja
Ready 56s / Production kattuvad; teate lisamine on kasutaja kinnitatud.
Täpsed piirid on `docs/continuity/profile-announcements-accepted-20261212.json`.

Kasutaja järgmine soov on üks tervik: selged salvestusnupud, avalikul
teatel pisipildid ning oma tunnusvärv. Uus teostus kasutab rahulikku lillat,
ühist värvimoodulit ja senise galerii valikulist pisipildivaadet.
Nuppude senine valge/tumeda tausta klassikonflikt eemaldati.
Selle muudatuse kontrollid seotakse `proofs/announcement-presentation-20261212`
tõendiga; Productionisse jõudmine ja uus kasutuskatse on eraldi.

Järgmine suurem etapp säilib: aktiivse profiili enda ja tema jälgitavate
profiilide avaliku sisu Uudised. Andmebaasi paigaldust ei korrata.

Kujunduse kontrolltulemus: 43/43 sihitud testi, lint, TypeScript ja värske
Next.js build (72 teed) läbisid. 975 rakenduse ehitussisendit säilisid.
Päris brauseri/telefoni katset ei väideta; selle tulemus jääb eraldi.

Uus väike Git-põhine kasutajaliidese paigaldaja läbis 19/19 kontrolli.
Pakett seob pärast commit’i täpse lähtepuu, 43 rakenduse testi ja värske
buildi nõude. SQL-i ega varasemaid suuri paigalduspakke ei käivitata.


## 12.12.2026 — teadete kujunduse build-väljundite kontrolli jätk

Maci 15:01 UTC raport: kohalik main 3b8b444, 43 testi ja handoff läbitud,
build exit 0; järelkontroll peatus EXTERNAL_INPUT_SYMLINK_REFUSED juures enne
väljundiräside salvestamist ja push’i. Algne range .next piir tõrjub Next.js-i
suhtelisi pakilinke sama projekti kontrollitud node_modules-kausta.

Uus eraldi jätk lubab täpselt need kontrollitud sõltuvuslingid, säilitab
algse range sisendikontrolli ning varasemad 43 testi/handoff-tõendi. Üks uus
build seob seekord väljundiräsid. Algne päevik on ainult loetav; uuel jätkul
on eraldi päevik ja ühe-katse build/push piir. Rakenduse kood jääb 3b8b444;
Production/main on seni 3c92d96. Uudiste töö järgneb selle kujunduse vastuvõtule.


## 2026-12-13 — teadete galerii vastu võetud; loetavuse ja foto oleku täpsustus

- Vastu võetud `3b8b444`: 13.12 lõpetatud jätkamisraport (SHA-256 `40cfc54f1b3ad97b04caa357f2abdba9d666137027d556e04bf36a3d6c55a44b`), GitHubi main, sama Ready 33s / Production ning kasutaja teate/galerii kinnitus. Eelmise jooksu 43 testi ja handoff säilisid, üks uus build ning push kinnitatud; algne päevik säilis.
- Teadete ühine palett muutus soojaks roosakaks; töö sinine säilib. Pikk avalik teade näitab lühikest algust ja pakub „Näita kogu teksti” / „Näita vähem”. Avamine on eraldi kaardi olek, säilitab teksti ning ei tee võrgupäringut.
- Foto `unknown` märge enne await upload’i oli vajalik korduskirjutuse tõkkeks, kuid UI näitas seda liiga vara veana. Uus väike esitlusabiline eristab uploading/checking edenemist tegelikust uncertain hoiatusest. Seansi kirjutus- ja taastamisloogikat ei muudetud.
- 78/78 sihitud rakenduse kontrolli, kümne faili ESLint, TypeScript ja värske Next.js 16.4.6 build läbisid; 980 rakendussisendi räsi säilisid. Uue paigaldaja 23/23 kontrollrühma ja päris build’i lubatud sõltuvuslinkide järelkontroll läbisid.
- Brauserikatse ei käivitunud puuduva binaari tõttu; allalaadimine tagastas HTTP 403. Uut Safari/telefoni/Productioni kasutust ei väideta. Täpsed tõendid: `docs/continuity/proofs/announcement-readability-20261213/verification.json`.
- Uus iseseisev `selqiro-teadete-loetavus-20261213` paigaldaja kasutab eraldi päevikut ning seob kandidaadi otse paigaldatud `3b8b444` alusega. Varasema jätkamise `cc7780b` lähtekood tuuakse sellesse lähtepuusse säilitatud kujul; varasemaid ZIP-e ega päevikuid ei muudeta. SQL-i/Storage’i kirjutusi pole. Uue kandidaadi Maci paigaldus ning Ready / Production jäävad järgmisteks tõenditeks.


## 2026-12-13 — loetavuse Maci build’i kinnitamata tulemuse jätk

Maci 10:58 UTC raporti SHA-256 `75f5bec991c528fd68676ec02d296b0d01cbd201267c28cc31a99912da15d175` kinnitab kohaliku main a95f83b, 78 läbitud testi ja genereeritud handoff’i. Build’i käivituse kirje jäi running / cleanup pending olekusse; puuduvad exit-kood, väljundiräsid ja lõpetamistõend. `LOCAL_ERROR` ei anna algset erindit. Push ei alanud ning GitHubi main on eraldi lugemise järgi 3b8b444.

Uus eraldi jätk säilitab algse ZIP-i ja päeviku, loeb täpselt seotud checkpoint’i ning kasutab põhjalikumat olemasolevat protsessijälgijat. 136 lõpetatud käsku ja mõlemad läbitud kontrollid säilivad; vana teadmata build’i kirjet ei muudeta lõpetatuks. Praeguste seotud runtime’ide kontroll ei saada vana PID-i järgi signaale. Identsete sisendite ja praeguse seotud runtime’i puudumise korral tehakse üks uus build, mille lõpetamine ja väljundid peavad olema kinnitatud enne sama a95f83b push’i. Rakenduse koodi ei muudeta.

Jätku allikad on eraldi `work/teadete-loetavuse-jatk-20261213` harus; rakenduse PR #14 jääb a95f83b peale. Täpne käsk on HOSTED_PORTAL.md-s, tõendipiirid announcement-readability-stopped-20261213.json-is ning jätku kontrollid proofs/announcement-readability-continuation-20261213/verification.json-is. Uus Maci raport, Ready / Production ja päris kasutus on järgmised tõendid.

Jätku kontrollid: 44/44 rühma (18 protsessijälgimine, 15 töövoog, 11 pakend) ja Python 3.9 süntaks läbisid. Tegelik saadetud raport valideeriti eraldi. Päris alamprotsessi- ning Git-katsed jooksid Linuxis koos testipõhise ps-adapteriga; Maci cwd-vaatlused ja Next build olid katses simuleeritud. Vana ZIP taastati bait-baidilt ning viis mature runtime-faili säilisid. Uut rakenduse build’i ega teste arenduskeskkonnas ei korratud.


## 15.12.2026 — pildihoolduse paranduse taastamine ja GitHubi luba

- Kasutaja kinnitas GitHubi salvestamise ja töö jätkamise. Varasemast
  ajutisest töökaustast puudusid viimased kohalikud commit’id ja testifailid.
  Hoidla taastati GitHubi PR #17 head’ist `7480366`; väljastatud SQL-paranduse
  ZIP ja lõpetatud raport taastati Library-st eraldi privaatsesse töökausta.
- ZIP-i avaldamata muutmise asemel säilitatakse released-failid täpselt samade
  baitidega. Uus offline-taastamiskontroll seob manifesti, range päringukviitungi
  ning ühe apply/järelkontrolli; kadunud algseid testiallikaid ei fabritseerita.
- Raport kinnitab 14.12 kell 23:51 Tallinn lõpetatud SQL-koondparanduse,
  kolme profiili edukad sisemised koondpäringud ning puhta muutumatu main’i
  `6f10bd2`. Rakenduse/Storage kirjutusi ega uut deployment’i ei olnud.
- Uuem pending=3 / blocked=1 / no_work seis on eraldi järjekorra klassifikatsioon,
  mitte automaatne tõend vanade aegunud kuulutuste põhjustatud veast.
  Vana testisisu migratsiooni ega automaatset kustutamist ei tehta.
- Uudiste allika- ja kasutajaliidese audit jätkab tegelikku teostust:
  aktiivse profiili oma + jälgitavate sisu, avaldaja plokid ja sama perioodi
  avamine. Esimene ulatus on tavakuulutused, hobusepakkumised ja teated.


## 15.12.2026 — päris Uudiste kandidaat ja uus paigalduspakk

Pildihoolduse taastatud paranduse allikas/vastuvõtt salvestati GitHubi
`e02cd3cc95cc022d9d52bcf90db3eaccbe5a2ca6` ning draft-PR #17 uuendati.
Varem lõpetatud SQL-parandust ei korratud. Uudiste kandidaat lähtub otse
paigaldatud `6f10bd2` commit'ist ning sisaldab taastatud allikat ka enda puus.

Uudised kasutab aktiivse identiteedi enda ja tema praeguste jälgitavate
avalikku sisu. Esimeses ulatuses on tavakuulutused, hobusepakkumised ning
teated. Avaldaja plokis on kuni neli kuulutuse eelvaadet ja eraldi teade;
ühe perioodi laiendus, vanemad perioodid ning detailist tagasitee on seotud
sama avaldamispiiriga. Muutmine, pikendamine ja taasaktiveerimine ei loo uut
sündmust. Hiline COMMIT ei ilmu juba avatud vaatesse. Praegused õigused,
aegumine, peitmine, blokeering ja piltide avalik seos kontrollitakse lugemisel.

50 rakenduse kontrolli, TypeScript, sihitud ESLint ning värske Next.js 16.4.6
build läbisid. Build sisaldab 76 rakendusteed. Native PostgreSQL 17.6 katsed
katavad 14 käitumisrühma; kõik edukad päris SQL-vastused läbisid ka ühise
TypeScript-parsingu. Viis väljalaskerühma kontrollivad päris tehinguümbriseid,
kataloogi ja sõltumatut järelpäringut. Paigaldaja 29 offline-katset läbisid.
Sõltumatu audit leidis ja parandus sulges märgiga bigint-ID lehekülje piiri
ning SQL-räside lepingu erinevuse paigaldaja ja generaatori vahel.

Brauseri fixture kompileerus, kuid Chromiumi binaar puudub ja selle tavaline
allalaadimine peatus HTTP 403-ga; brauseri/telefoni News-katset ei väideta.
Täpsed lähtekoodi räsid, väljundid ja piirid on failis
`docs/continuity/proofs/profile-news-20261215/verification.json`.

Uus pakk kasutab seitset muutumatut Minu ala runtime-moodulit ning viit
muutumatut protsessijälgija moodulit. Puhas main 6f10bd2, täpne kandidaat,
50 testi, handoff ja värske build eelnevad ühele SQL-kirjutusele. Eraldi
lugemisega kinnitatud andmebaas eelneb sama commit'i main-push'ile.
Production/main on kuni kasutaja uue paigalduse lõpuni 6f10bd2.
Kasutajale antav üks käsk ja järgnevad kasutusteed on HOSTED_PORTAL.md-s.


## 15.12.2026 — Uudiste paigaldus ja kahe profiili töölauavaade vastu võetud

Maci raport `fa375264…` seob väljastatud ZIP-i, manifesti ja 4184 lähtefaili
commit’iga `cbf82d43a378e29ca8c94cd5f431bb838b2d01e6`, puuga
`9b8dcf42549e39c0cce4057de6f464665b3ed268` ning ainsa parent’iga `6f10bd2`.
15.12 kell 10:43 Tallinn lõpetatud jooksus läbisid 50 testi, handoff ja
üks värske Next.js 16.4.6 build. Kõik 333 käsu lõpetamised/vood on
kinnitatud; 28 lubatud tühja git_config lugemist lõppesid exit 1.

Ühele SQL-eelkontrollile järgnes üks paigaldus ning eraldi ainult lugemise
järelpäring. Kõigil on eri nonce ja täpne SQL-räsi. Paigaldatud kataloog
`3010f8e4…` kinnitati enne üht push’i. Raporti lõpus on puhas main cbf82d4.
Eraldi GitHubi lugemine kinnitab sama main’i, PR #18 closed/merged ja
Verceli success’i; kasutaja pilt näitab Ready 57s / Production.

Viis pilti kinnitavad Uudiste töölauavaadet Taivo Garaazi ja Milline Vedu
aktiivse profiiliga: oma märgistus, eraldi avaldajaplokid, kuulutuse pildid
ja hinnad ning teate lühendatud tekst/pisipildid. Staatilised pildid ei
tõenda veel avamise/tagasitee, vanema perioodi, värskendamise, jälgimise
muudatuse ega telefoni kasutust. Taivo autoripildi tähekujutis on kirjas
visuaalse tähelepanekuna; selle põhjust või andmeviga pole tõendatud.

Vastuvõtt: `docs/continuity/profile-news-accepted-20261215.json`. Toorraportit,
kuvatõmmiseid, kontoteid ega sisu-ID-sid avalikku hoidlasse ei lisata.
Vana paigaldajat, teste, build’i ega SQL-i ei korratud. Vastuvõtu tööharu
muudab ainult dokumente; väljastatud ZIP ja Productioni kood säilivad.
Järgmine on lühike telefoni ja Uudiste avamise/tagasitee kasutuskontroll,
seejärel kokkulepitud esiletõstmine.


## 15.12.2026 — ühine mobiilipäis, Uudiste kuulutusterida ja nelja rea teade

Kasutaja telefonipildid näitavad kahe rea kõrgust päist, mitmesse ritta
mähkuvaid ühe avaldaja kuulutusi ja pikka teate eelvaadet. Uus ühine päis
hoiab logo, aktiivse profiili ja valikute nupu ühel real, viib keele ning
väljalogimise menüüsse ja peitub/naaseb kerimissuunaga. Fookus ja menüüd
hoiavad juhtnupud nähtaval; sõnumiajalugu annab peidetud päise ruumi vestlusele.
Peidetud päis ei püüa sisule suunatud puudutusi ning lühike ajalugu ei tekita
kõrguse muutumisest korduvat peitumist/avanemist.

Uudiste ühe avaldaja kuni neli eelvaadet on telefonis brauseri enda
küljele keritavas reas, järgmise kaardi serv nähtav. Detailist tagasi tulles
muudetakse valitud kaart reas nähtavaks ja taastatakse senine püstiankur.
Ühine teatekomponent piirab eelvaate nelja tegeliku tekstireaga, säilitab
kogu teksti ja reavahetused ning mõõdab laiuse/fondi muutusi.

Läbisid 26/26 sihitud rakenduse testi, 16 muudetud TS/TSX faili ESLint ja
värske Next.js 16.4.6 build koos tüübikontrolliga. Sünteetiline ehituskeskkond
genereeris 35 staatilist lehte ja 76 app-teed; kõik üheksa vajalikku teed on
olemas. Esimene build peatus puuduva Supabase’i URL-i tõttu prerenderis;
selgelt sünteetiliste seadistustega uus build läbis. 10 olemasolevat
asukohaotsingu frontend-kontrolli läbisid. Brauserifixture kompileerus,
kuid tegelik Chromiumi binaar puudub ja käivitumine lõppes exit 127;
brauseri käitumiskatseid ega päris telefonikatset sellest ei väideta.

Uus UI-only Maci adapter nõuab cbf82d4 täpset ainust lapscommit’i ja
kasutab 11 muutumatut varasemat runtime-moodulit. Testid/handoff/üks värske
build eelnevad exact-commit main-push’ile. Ebaselget push’i ei korrata;
raporti üleandmise tõrge annab eraldi STOP-koodi ja säilitab lõpetatud
paigalduse. Adapteri 20/20 kontrolli ning sõltumatu ülevaatus läbisid.
SQL-i, Storage’i, sõltuvusi ega kasutaja sisu see väljalase ei muuda.

Vastuvõtuharu 21ebdf1 dokumendid liidetakse uue kandidaadi puusse;
algne haru ja ajalooline vastuvõtt säilivad. Production on kuni uue Maci
raporti ja matching-deployment’i kinnituseni cbf82d4. Täpne proof:
`docs/continuity/proofs/mobile-layout-20261215/verification.json`.


## 15.12.2026 — telefoni paigaldus vastu võetud; Uudiste rea kokkuvajumise parandus

Maci lõpetatud raport, väljastatud ZIP, manifest, 4205 lähtefaili ja puu
kinnitavad e5c45c8 paigaldust. Üks fetch/fast-forward, 26 testi, handoff,
üks build ja üks kontrollitud push läbisid; lõppseis oli puhas main.
Sama commit on ühendatud PR #20-s ja Ready 27s / Productionis.
Minimeeritud vastuvõtt on mobile-layout-installed-strip-regression-20261215.json.

Kasutaja leidis siiski telefonis paigutusvea: suurem kaartide arv surus
kõik kaardid järjest kitsamaks ning külgkerimist ei tekkinud. Väljastatud
minmax(0, min(82%,18rem)) grid-reegel lubas rajad kokku tõmmata. Uus scoped
CSS kasutab mittekahanevaid 82% kaarte ülempiiriga 18rem ning loomulikku
horisontaalset flex-rida; töölaua kaks/neli veergu säilivad. Jagatud väike
abifunktsioon toob kaardi nähtavale klaviatuurifookusega ja detailist tagasi
naastes, kogu lehe horisontaalset asukohta või fookust muutmata.

28/28 sihitud testi, kolme TS/TSX-faili lint ja lõplik värske Next.js 16.4.6
build koos tüübikontrolliga läbisid. Chromium 158 kordas vana vea ning
kinnitas paranduse 15 võrdluses: 2/3/4 kaarti laiustel 320/390/430/768/1280 px.
Värske build’i tegelike CSS-failide mõõtmised läbisid; lõpliku build’i CSS
on nende baitidega sama. Päris React/CSS brauserikomplekt läbis 13 kasutusjuhtu
ilma JS-vigade või väliste päringuteta, sealhulgas külgkerimine, fookus,
detailist ankrusse tagasitulek, päis, tekst ja vestlusala. Puuduvad fixture’i
UTF-8 päised ning ühe sündmusega üleskerimise katse korrastati; tegelikku
päise ega teate lähtekoodi ei muudetud. Varasemad ebaõnnestunud katsed säilivad.

Uus õhuke package.py seob täpse e5c45c8 lapscommit’i ja kasutab muutmata
varasemat pakendajat ning 15 runtime-allikat. Viis uut paketisidumise kontrolli
ja 20 varasemat runtime-kontrolli läbisid. Vana ZIP, runtime ja tõendid säilivad.
Uus käsk on HOSTED_PORTAL.md-s; Maci raport, sama commit’i Production ja
päris telefoni kasutus on järgmised eraldi kinnitused. SQL-i, sõltuvusi ega
kasutaja sisu ei muudeta. Seejärel jätkub kokkulepitud esiletõstmine.

Täpne tõend: docs/continuity/proofs/news-mobile-strip-20261215/verification.json.


## 15.12.2026 — külgkerimine vastu võetud; Uudiste sisuliikide värvid

475cc07 lõpetatud Maci raport kattub väljastatud ZIP-i, manifesti ja 4214
muutumatu Git-faili uuesti arvutatud lähtekooditõendiga. Macis läbisid 28
testi, handoff ja üks build; üks push ning selle readback on kinnitatud.
Eraldi loetud GitHubi main, ühendatud PR #21 ja Ready 27s / Production
kattuvad. Kasutaja kinnitas telefonis vasakule-paremale kerimise. Täpne
vastuvõtt: docs/continuity/news-mobile-strip-accepted-20261215.json.

Kasutaja järgmine soov on eristada Uudiste sisuliike tuttavate toonidega.
Kuulutuste rida ja laiendatud kogu kasutavad jagatud kollast sektsiooniteemat;
teade roosat. Avaldaja raam jääb neutraalseks ja tüübil on tekstisilt.
PublicAnnouncementCard sai valikulise sektsiooni esituse, mille valib ainult
Uudiste rühmavaade; tavapärane valge kaart säilib mujal. Teenuste türkiissinine
ja töö sinine on ühises paletis juba olemas, kuid neid sündmusi praegusesse
Uudiste andmelepingusse selle kujundusmuudatusega ei lisata.

28 olemasolevat rakenduse testi, nelja TS/TSX faili ESLint ning värske
Next.js 16.4.6 build koos tüübikontrolliga läbisid. Tegelik React/CSS
brauserikomplekt läbis 13 kasutusjuhtu. Värske tootmis-CSS-iga kuus
piiratud kontrolli kinnitasid kollase/roosa teema, nimetused, neutraalse
avaldaja ja valged sisukaardid; 320/390 px külgkerimine ning töölaua neli
veergu säilivad. 390 px kaardi laius on nii kahe kui nelja kirje puhul
umbes 238 px. Kohalik sünteetiline brauserikatse ei asenda uue väljalaske
Productioni kujunduse ülevaatust.

Õhuke news_colors pakendussidumine kasutab muutmata vastu võetud pakendajat
ja 15 käitusfaili; viis sidumise kontrolli läbisid. Uus kandidaat on 475cc07
üks laps. SQL-i, sõltuvusi ega kasutaja sisu ei muudeta, vanad ZIP-id ja
tõendid säilivad. Uue paki käsk on HOSTED_PORTAL.md-s; Maci paigaldus ja
Productioni värvimuudatus kinnitatakse eraldi. Edasi jätkub esiletõstmine.

Täpne tõend: docs/continuity/proofs/news-colors-20261215/verification.json.


## 20.12.2026 — reklaami privaatne mustand ja eelvaade

Zone’i domeenikonto ligipääsu selgitamise ajal valiti järgmiseks
katsetatavaks tervikuks reklaami koostamine. Rakendus jääb Vercelisse;
support@selqiro.com on kavandatav Zone’i postkast, mille loomist ega kirju
pole kinnitatud. Majutuse, domeeni ja e-posti rollid on nüüd eraldi kirjes.

Minu ala reklaamikaart ja külgmenüü avavad uue reklaamimustandi lehe.
Reklaamija nimi, tekst, HTTPS-sihtlink, riik/rubriik ja üks pilt/logo
moodustavad salvestatava mustandi. Eelvaatel on arvuti ja telefoni valik
ning selge reklaamimärgis. Ostetavat perioodi, hinda või aktiveerimist veel
pole. Sama brauseri ja veebiaadressi piirang on nähtav; mustandit ei lubata
teise seadmesse ega domeenile sünkroonida.

Mustand kasutab jagatud revisjoni/tombstone lepingut eraldi IndexedDB-s.
Teise akna konflikt, riknenud kirje, salvestustõrge ja hilinenud
pilditöötlus ei kinnita valet salvestust ega kirjuta teise omaniku sisu üle.
Ülevaatuse järel säilib pooleliolev töö sama konto Auth-uuendusel ning
salvestamata muudatus hoiatab ka päise lingist lahkumisel. Brauseri oma
SPA Back/Forward käitumist ei muudeta. Enne lahkumist tuleb salvestada.

93/93 testi, sihitud ESLint ja värske Next.js 16.4.6 build koos
tüübikontrolliga läbisid muutumatu rakendussisendiga. Reklaamil on 30,
hinnastusel 20 ja olemasolevatel mustanditel 43 sihitud juhtu.
Brauserifixture kompileerus, kuid Chromium puudus; 0 brauserijuhtu ja
0 kuvatõmmist ei ole visuaalne vastuvõtt. Päris Auth, native IndexedDB,
Maci paigaldus ja Verceli Production kinnitatakse eraldi.

Uus õhuke adapter kasutab kontrollitud paigaldusmehhanismi: 13 runtime-
moodulit muutmata, kahes neli edenemisteksti asendust; 9 sidumistesti
läbisid. Kandidaadi ainus vanem on paigaldatud a88ae1c ja täielik puu
sisaldab dac4347 hinnastuse/dokumentide alust ning seda reklaamietappi.
Varasem hinnastusharu säilib. SQL-i ega sõltuvusi ei lisata, Energy ega
raha ei liigu. Käsk ja järgmised kasutuskatsed on HOSTED_PORTAL.md-s.


## 20.12.2026 — reklaamimustand kontole ja kohalik sihtala

Järgmine kandidaat lisab ühe privaatse serverimustandi aktiivse omaniku
kohta. Tekst, sihtala ja üks privaatne pilt saab pärast teadlikku
salvestamist teises seadmes jätkata. Varasema IndexedDB mustandi
toomine vormi on eraldi tegevus; vana brauserikoopia jääb alles.
Näitamise leht on reklaami teemast sõltumatu. Ulatus on kogu riik või
sama riigi kinnitatud linna/asula keskpunkt ja 10/25/50 km, vaikimisi 25.

Server kinnitab Authi ning iga omaniku SQL-toimingu juures konto seisundi
ja aktiivse profiili. Revisjonivõrdlus väldib kahe seadme vaikset
ülekirjutamist. Hilinenud või kadunud vastuse järel loetakse konkreetset
tulemust; kirjutust ei korrata pimesi. Ristülevaatuses parandati stabiilne
mustandi-ID pildi järel ebaõnnestunud esmasalvestusel ning pildi reserveerimisel
tekkiva konflikti jõudmine olemasolevasse teadliku taaslaadimise voogu.

Pilt töödeldakse eraldatud serveriprotsessis ja talletatakse olemasoleva
privaatse bucketi uude kaitstud nimeruumi. Meedia loetakse tagasi ja
kinnitatakse enne sidumist. Uus privaatne SQL lisatakse ühe tehinguga;
algseisu, õigusi ja lõpptulemust kontrollitakse eraldi. Varasemad
Authi/asukoha funktsioonid ning provider CLI jäävad samaks. Koristus on
piiratud järeltöö pärast omaniku kirjutust, mitte uus ajastatud teenus.

133/133 rakenduse testi, 29/29 native PostgreSQL 17.6 katset ja 11/11
paigaldusadapteri kontrolli läbisid. Sihitud ESLint ning värske build koos
tüübikontrolliga läbisid; pilditöötlusfailid ja Sharp on uue route'i jäljes.
Lõpliku SQL-kommentaari järel kontrolliti SQL-i/adapterit uuesti ning
rakendussisend säilis. Päris brauserikatset Chromiumi puudumisel ei tehtud.
Maci paigaldus, sama commit'i Ready / Production ning arvuti/telefoni
tegelik kasutus kinnitatakse eraldi.

Uus haru work/reklaam-serverisse-20261220 põhineb ca488b7 otsesel vanemal
ja sisaldab da3ac229 plaaniotsuseid. Uus ZIP on
selqiro-reklaam-serverisse-20261220.zip; senised pakid säilivad. Avalikku
reklaami, Web Riski/AI-kontrolli, ajastatud vahetust ega Energy/maksevoogu
veel ei avata. Järgneb konkreetse sisuversiooni ülevaatus ja lingikontroll.
Tõend: docs/continuity/proofs/advertising-server-20261220/verification.json.


## 20.12.2026 — serverimustandi paigaldus ja töölaua salvestusteade vastu võetud

Maci raport seob täpse väljastatud ZIP-i, manifesti ja sisendid commit’iga
6f6c090b248cb5a0ddbee6ed61b1324a24f2a75b ning puuga
6dee831b98f83718cf40a4aa29665461b7614930. Jooks lõppes kell 18.13.23 Tallinn:
133/133 testi, handoff, värske Next.js 16.4.6 build ja kontrollitud push
läbisid; peatumist ei olnud. Ühele andmebaasi eelkontrollile järgnes üks
apply ja eraldi read-only kinnitus. Sõltuvusi ega meediat paigaldaja ei muutnud.

Sõltumatu GitHubi main lugemine kinnitab sama commit’i ja Verceli staatus
on success. Kasutaja eraldi pildil on 6f6c090 Ready 54s / Production.
Vormi piltidel on kohalik sihtala, 25 km, pildiga reklaam ning kontole
salvestamise kinnitus kell 18.36. Hiljem sisestatud link uuendab eelvaate
domeeni ja arvuti vormis avaneb telefoni eelvaade. Hilisema lingi salvestus,
mustandi taasavamine, päris telefon ning kahe seadme jätkamine ei ole nende
piltidega tõendatud. Samuti ei väideta impordi ega kahe akna konflikti päriskatset.

Minimeeritud vastuvõtt on advertising-server-installed-20261220.json.
Uus vastuvõtuharu muudab ainult dokumente. Väljalaskeharu, valmis ZIP,
varasemad tõendid ja Productioni kood säilivad; paigaldust, SQL-i, teste
ega build’i ei korrata. Järgmine arendus on sisuversiooniga seotud ülevaatus
ja lingikontroll; avalik reklaam, Web Risk/AI, vahetus ning Energy/maksevoog
jäävad veel suletuks. Mustandi taastumine teises seadmes kinnitatakse eraldi.


## 20.12.2026 — reklaamimustand päris telefonis kinnitatud; Minu teadete paigutus

Kasutaja kinnitas, et salvestatud reklaamimustand on telefonis olemas.
Tegeliku telefoni piltidel on tekst, pilt, sihtlink, riik, näitamise leht,
kohalik asulavalik ja 25 km raadius. Mõlemad eelvaaterežiimid on telefonis
nähtavad. Salvestusteade näitab 18:39 ja telefoni olekuriba 19:39; erinevuse
põhjust ega telefonis tehtud uut muutmis-/salvestamistoimingut sellest ei
järeldata. Kustutamise, konflikti, vana brauserimustandi impordi ja
meediakoristuse tegelikku kasutust need pildid ei kinnita.

Uus minimeeritud kirje advertising-phone-accepted-20261220.json seob kaheksa
pildi kontrollsummad üldistatud tähelepanekutega. Toorpilte, reklaami sisu,
kaamera failinime ega kasutajatunnuseid kirjes pole. Ajalooline
advertising-server-installed-20261220.json ning a8dd9d5 vastuvõtudokumendid
säilivad. Productioni lähteversioon on endiselt 6f6c090; telefonitõend ei
asenda ega muuda selle Maci paigalduse varasemat tõendit.

Samadel telefonipiltidel suruvad Minu teadete muutmis-/kustutamisnupud
teksti ja metaandmed väga kitsaks. Eraldi arvutipildil on paigutus korras.
Uus paranduskandidaat viib väikesel ekraanil toimingud sisu alla ning jätab
laiemas vaates teksti vasakule ja toimingud paremale. Kolm paigutusklasside
muudatust ei muuda API-t, omandiõigusi, muutmist ega kustutamist. Sõltumatu
staatiline ristülevaatus ei leidnud ulatust laiendavat muudatust.

21/21 olemasolevat teadete halduse ja teksti avamise testi, sihitud ESLint
ning värske Next.js 16.4.6 build läbisid. Build kestis 23,04 s, neli oodatud
route’i olid olemas ja 1090 lähtekoodisisendit jäid muutmata. Uue
UI-paigaldusadapteri 9/9 kontrolli läbisid eraldi. Töötav kohalik brauser
puudub; mõõdetud geomeetriat ega parandatud telefoni visuaalset vastuvõttu
ei väideta. Tõend:
docs/continuity/proofs/announcement-mobile-20261220/verification.json.

Uus haru work/teated-telefon-20261220 peab olema paigaldatud 6f6c090 otsene
laps. Uue paketi nimi on selqiro-teated-telefon-20261220.zip; käsk on
HOSTED_PORTAL.md-s. SQL-i, Storage’i ega sõltuvuste paigaldussammu ei lisata
ja vana serverimustandi pakki ei käivitata uuesti. Kandidaadi kohalikud
kontrollid, uus Maci raport, sama commit’i Production ja parandatud
telefonivaade on eraldi kinnitused. Seejärel jätkub reklaami sisuversiooniga
seotud ülevaatus ja lingikontroll; hinnad ning tasulise avamise piirid säilivad.


## 20.12.2026 — Minu teadete telefoniparandus paigaldatud ja nähtav vaade vastu võetud

Auditeeritud Maci raport on seotud väljastatud ZIP-i, manifesti ja
commit’iga 4c5795e21837bef8625925d10e3c0a448a5dfe37, puu
42b155eadf764802ff740824a85cd62de8cbed37. Ainus vahetu vanem on 6f6c090.
Jooks lõppes 20.12.2026 kell 20.16.09 Tallinn: complete, last_stop null,
21/21 testi, handoff, üks värske Next.js 16.4.6 build ja kontrollitud push.
Sõltuvusi ei paigaldatud. Seotud UI-käitusallikates ja käsuajaloos puuduvad
DB-/Storage-paigaldussammud; raporti olematuid olekuvälju ei tuletata.

Raporti Verceli/brauseri kontrollimata olek säilib. Eraldi remote main’i
lugemine kinnitas 4c5795e ja Verceli commit-staatus on success. Kasutaja
Verceli pildil on sama commit main-harul Ready 25s / Production. Uuel
tegeliku telefoni pildil on teate tekst ja metaandmed loetavad, muutmis- ja
kustutamisnupud paiknevad sisu all kaardi sees. Nähtav telefonipaigutus on
vastu võetud; muutmist/kustutamist, kõiki ekraanilaiusi ega uut
parandusejärgset arvutivaadet selle pildi põhjal ei väideta.

Minimeeritud vastuvõtt on announcement-mobile-installed-20261220.json.
Uus haru work/teated-telefon-vastuvott-20261220 lähtub 4c5795e-st ning muudab
ainult tõendit ja tööjärge. Väljalaskeharu work/teated-telefon-20261220,
valmis ZIP, päevikud ja ajaloolised reklaamitõendid säilivad. Lõpetatud
paigaldust, teste ega build’i vastuvõtuks ei korrata. Järgneb konkreetse
reklaamiversiooniga seotud ülevaatus ja sihtlingi kontroll; avalik reklaam,
Web Risk/AI, ajastatud vahetus ja Energy/maksevoog jäävad suletuks.


## 20.12.2026 — valmis reklaampildi bänner ja eraldi vaadete paigutus

Kasutaja soovis Auto24 näite põhjal madalamat laia reklaamiriba, valmis
kujunduse üleslaadimist ja profiilipildiga sarnast paigutamist. Uus kandidaat
lisab Valmis reklaampilt valiku; senine Pilt ja tekst säilib. Uued mustandid
alustavad bännerina, vanad V1/V2 mustandid taastuvad kaardina. Arvuti 5:1 ja
telefoni 2:1 pildialal on eraldi contain/cover, fookus ja suurendus. Vaikimisi
säilib kogu pilt. Lohistamine, klaviatuur, liugurid ning Rakenda/Loobu on
piiratud sobitamise vaatega. Pildi vahetamine lähtestab sobitused, sama pildi
salvestamise korduskatse säilitab need. Põhisõnumi tekst toetab telefoni ja
ekraanilugeja loetavust; valmis kujunduse peal pole uut kattuvat teksti.

V3 loetakse rangelt ühise kliendi/serveri lepinguga. Sama sisurevisjon seob
teksti, pildi ja mõlemad paigutused; CAS ja omaniku kontroll säilivad.
Uus advertising-banner-v1 muudab ainult olemasoleva valid_fields(text)
funktsiooni V2/V3 tuge. Kataloog enne/pärast ja üks tehinguline muudatus on
seotud uue paketiga. Ajaloolised SQL-väljalasked, tabelid, andmed, RPC
allkirjad, Storage’i reeglid ja sõltuvused säilivad.

78/78 valitud rakenduse, 9/9 native-PostgreSQL ning 11/11 offline-pakikontrolli
läbisid; sihitud ESLint ja üks värske build samuti. Build kestis 19,63 s,
1363 sisendit ei muutunud ning kuus oodatud route’i on olemas. Sõltumatu
ristülevaatuse järel loevad paigutuse rakendamine ja kujunduse vahetamine
värske sessioni, vältides vana pildi sobituse taastamist. Kohalikku toimivat
brauserit pole ja visuaalset/puutekatset ei väideta. Tõend:
docs/continuity/proofs/advertising-banner-20261220/verification.json.

work/reklaam-banner-20261220 ja selqiro-reklaam-banner-20261220.zip lähtuvad
paigaldatud 4c5795e-st ning säilitavad 264ccf9 vastuvõtudokumendid. Maci
raport, Verceli sama commit’i Production ja päris seadmete paigutuse
salvestamine/taastumine järgnevad. Eelvaade on jätkuvalt privaatne ja inertne.
Avaliku bänneri terviklink ning sisu/pildi/paigutuse/linkiga seotud kontroll
jäävad järgmiseks etapiks koos avaldamise, hinna, Energy ja maksetega.


## 20.12.2026 — bänneripaigaldus vastu võetud; valmis pildil lisatekst eemaldatud

8654bc3100a35c5ddd8a76e5c2cbc8eb0db160ae bänneripaigaldus on seotud
väljastatud ZIP-i ja auditeeritud complete-raportiga. 78/78 testi, handoff,
üks värske build, üks validaatori SQL-tehing koos eraldi readback’iga ja
üks täpne push lõppesid 21.19.13 Tallinn. Eraldi main/Verceli lugemine
ning kasutaja Ready 43s / Production pilt kinnitavad sama versiooni.
Toorraportit ega kasutaja pilte ei avaldata. Minimeeritud vastuvõtt on
advertising-banner-installed-20261220.json. Arvutis valitud telefoni
ettevaade ei tõenda päris telefoni kasutust ega uue sobituse taastumist.

Kasutaja täpsustas: valmis reklaampilt peab kandma kogu nähtavat sõnumit
kujunduse sees. Uus UI-kandidaat eemaldab telefoni bänneri alt pealkirja ja
kirjelduse; mõlemad vaated näitavad nüüd ainult pilti ning väikest
reklaami/avaldaja/domeeni rida. Lühike pildikirjeldus jääb ekraanilugejale.
Nähtav pealkiri ja kirjeldus kuuluvad Pilt ja tekst kujundusele. Kirjelduse
sisestusväli on bänneris peidetud, olemasolev väärtus säilib vahetamisel.
Kaardieeltöö, paigutuse loogika, V3, sessioon, server ja SQL ei muutu.

14/14 olemasolevat mustandi/kujunduse testi, 9/9 offline-pakikontrolli,
sihitud lint ja üks värske Next.js 16.4.6 build läbisid (22,21 s).
1332 sisendi inventuur koguti iga kord uuesti; muutusi pole, kaks route’i
olemas. Sõltumatu staatiline ülevaatus läbis. Tõend on
proofs/banner-text-20261220/verification.json. Brauseri või päris seadme
visuaalset testi ei väideta.

Uus haru work/reklaampilt-ilma-lisatekstita-20261220 lähtub otse 8654bc3-st.
selqiro-reklaampilt-ilma-lisatekstita-20261220.zip kasutab kontrollitud
UI-paigaldaja loogikat; DB-, Storage- ega sõltuvuste paigaldussammu pole.
Valmis varasemad paketid ja päevikud säilivad. Uue paranduse Maci raport,
sama commit’i Production ja mõlema kujunduse tegelik vaade kinnitatakse
hiljem. Avalik reklaam, lingikontroll ja tasulised võimalused on endiselt
suletud; järgmine etapp seob ülevaatuse konkreetse reklaamiversiooniga.


## 20.12.2026 — lisatekstita reklaampilt paigaldatud ja nähtavad eelvaated vastu võetud

Maci raport seob paranduse commit’iga deb7820e71bfc4ad396c8c454fd2848cb1753246,
puu 673f0b8fd4e558e88c196990f23e8512d9ab8717, vanem 8654bc3.
Jooks lõppes 22.19.02 Tallinn: complete, last_stop null, 14/14 testi,
handoff, üks värske Next.js 16.4.6 build ja üks kontrollitud push.
Sõltuvusi ei paigaldatud; seotud UI-paketis pole DB-/Storage-paigaldust.
Raporti enda Verceli/brauseri väljad jäävad kontrollimata; eraldi main’i
ning Verceli lugemine ja kasutaja Ready 39s / Production pilt kinnitavad
sama versiooni. Minimeeritud vastuvõtt on
advertising-banner-text-installed-20261220.json.

Kasutaja viiel arvutipildil on valmis bänneri arvuti- ja telefonieelvaates
lisatud pealkiri/kirjeldus kadunud. Pilt ja tekst näitab mõlemat kummaski
vaates. Nähtav parandustulemus on vastu võetud. Telefonirežiim on arvutis
valitud eelvaade, mitte tõend füüsilise telefoni kasutusest. Nähtav kontole
salvestatud kellaaeg22:01 eelneb uuele paigaldusele, seega uut salvestus-,
reload- või seadmetevahelist sobituse taastumise katset ei väideta.

work/reklaampilt-vastuvott-20261220 lähtub deb7820-st ja muudab ainult
minimeeritud tõendit ning tööjärge. Väljastatud ZIP-id, tööharud ja päevikud
säilivad; paigaldust, rakenduse teste ega build’i vastuvõtuks ei korratud.
Järgmine arendusetapp on konkreetse reklaamiversiooni ülevaatus ja sihtlingi
kontroll. Avalik reklaam, väliste kontrollide ühendused ning tasulised
võimalused jäävad järgmisteks etappideks.


## 20.12.2026 — käsitsi reklaamiülevaatuse kandidaat läbis kohaliku lõppvärava

Paigaldatud main jääb deb7820e71bfc4ad396c8c454fd2848cb1753246 juurde.
Uus work/reklaami-kontroll-20261220 lähtub sellest otse; täpne kandidaat
seotakse uue ZIP-i manifestis. Maci ja hosted DB paigaldus on veel
tegemata. Varasema banner-text vastuvõtu dokumentatsioon,
advertising-banner-text-installed-20261220.json, valmis paketid ja päevikud
säilivad. Ajaloolist 5573-realise handoff’i arhiivi ei muudeta.

Omanik saab tervikliku ja serveris kinnitatud salvestatud reklaamiversiooni
kontrolli saata. Olek ning halduri põhjendus on samas privaatses koostajas.
Salvestamata muudatused ei päri heakskiitu; uus salvestus muudab vana
ülevaatuse aegunuks. Teise seadme muutus tuleb esmalt uuesti laadida.
Kadunud vastuse järel kinnitatakse seis lugemisega, kirjutust ei korrata
automaatselt; omaniku vahetus eemaldab privaatsed andmed.

Päris haldurivaade on /v2/admin/advertising, senine näidisadmin ei ole
andmeallikas. Server kontrollib olemasolevat aktiivset administraatoriõigust.
Haldur loeb täpse versiooni andmeid ja autentitud privaatset pilti ning
annab põhjendusega sisuotsuse. Aegunud loomeandmeid ei tagastata; teist
pildi säilitavat koopiat ei looda. Uus advertising-review-v1 SQL-väljalase
jätab varasemad mustandi-, profiili- ja Storage’i reeglid muutmata.

Kohalik lõppvärav PASS: 116 valitud Node’i testi, 17 native PostgreSQL
testi, 11 offline-paigaldaja testi, fokuseeritud ESLint ja üks värske
npm run build (20,18 s). Kõik 8 nõutud route’i olid olemas, 1422 sisendfaili
inventuur püsis kontrolli käigus muutumatu. Tõend on
docs/continuity/proofs/advertising-review-20261220/verification.json;
arhitektuur docs/architecture/advertising-review-20261220.md.
Handoff uuendatakse ainult CURRENT_STATE.json-i generaatoriga.

Google Web Risk ja AI ei ole ühendatud. Sihtlehe päringuid, suunamiste
järgimist, avalikku reklaami, klikisuunamist ega Energy/makset pole.
Sisu heakskiit jätab linkCheck=not_configured ning publishable=false.
Uue etapi Maci/hosted DB paigaldust, Productionit ega päris konto,
brauseri või telefoni vastuvõttu kohalikust väravast ei järeldata.
Järgneb kontrollitud väljastamine ja nende eraldi kinnitamine.


## 21.12.2026 — sisuülevaatuse paigaldus kinnitatud; nuppude UI-parandus ettevalmistamisel

850fd29314faf02558bc3fcfb02a286f958e32b5 Maci paigaldus lõppes kell
12.57.38 Tallinn: complete, last_stop null, 116/116 testi, handoff ja üks
Next.js 16.4.6 build. Ühele DB apply’le järgnes eraldi ainult lugemisega
paigalduse/õiguste kinnitus; main-push kontrolliti tagasilugemisega.
Värske GitHubi main/puu/vanema lugemine ja Verceli success ning kasutaja
Ready 59s / Production pilt kinnitavad sama versiooni. Raporti Vercel- ja
brauseriväljad ei ole ise kontrollitõendid. Minimeeritud vastuvõtt on
`docs/continuity/advertising-review-installed-20261221.json`.

Päris telefonist kontrolli saatmine õnnestus; omaniku Kontrollimisel olek,
halduri järjekord ja privaatne pildieelvaade on nähtavad. Lõpetatud halduri
otsust ei ole vastu võetud. Saatmis-/heakskiidunupu valge tekst ja valge
taust on kuvamisviga. Tühi põhjendus lukustab mõlemad otsused, sest kehtiv
leping nõuab 10–1000 märki; heakskiit nõuab ka laetud pilti.

Uus `work/reklaami-kontrolli-nupud-20261221` lähtub otse 850fd29-st ning
parandab nupustiile ja põhjenduse juhist. SQL-i, Storage’i, serveri õigusi,
versiooniseost ega otsuse nõudeid ei muudeta. Uue UI-paranduse kohalikud
kontrollid on veel ettevalmistamisel ja lisatakse enne väljastamist
`docs/continuity/proofs/advertising-review-buttons-20261221/verification.json`-i.
Maci/Productioni paranduse vastuvõtt ning põhjendusega sisuotsus järgnevad.
Varasemad paketid ja päevikud, kõik piirid ja handoff’i 5573-realise arhiivi
baidid säilivad. Avalik reklaam, sihtlingi turvakontroll ja tasulised
võimalused jäävad eraldi järgmisteks etappideks.


## 21.12.2026 — kasutaja täpsustus: põhjendus ainult parandamiseks saatmisel

Kasutaja täpsustas sama parandustöö ajal otsusereeglit: positiivne
heakskiit ei vaja selgitust, parandamiseks saatmine vajab seda. See otsus
asendab eelmise sissekande ainult UI-paranduse plaani ja mõlemale otsusele
kohustusliku põhjenduse nõude. Paigaldatud 850fd29 tõend ja varasema
versiooni tühja põhjenduse leid jäävad ajalooliselt muutmata.

`work/reklaami-kontrolli-nupud-20261221` rakendab UI-s, protokollis,
seanssides ja andmebaasis ühtse reegli: uus heakskiit saadab/salvestab
põhjenduseks NULL; parandamisotsus vajab trimmitud 10–1000 märki. Varem
salvestatud kehtivad positiivsed märkused säilivad. Nupusildid peavad olema
loetavad nii aktiivses kui lukustatud olekus. Pildi laadimise, õiguste,
versiooniseose ja salvestatud sisu nõudeid ei nõrgendata.

Uus guarded `supabase/releases/advertising-review-decision-v1` muudab
ainult `reviews_check1` piirangut ja olemasolevat otsuse RPC-d. Uus
DB-teadlik paigalduspakk teeb ühe apply ning eraldi lugemisega kinnituse;
valmis vanu pakette ega SQL-väljalaskeid ei muudeta. Storage jääb samaks.
Rakenduse ulatus on kaheksa TS/TSX faili, README ja kolm Node’i testikomplekti.

Lõppvärav läbis: 60/60 Node’i testi, kaheksa TS/TSX faili lint, 19/19
native PostgreSQL 17.6 testi, 11/11 offline-paki ja 26/26 brauserikontrolli.
Värske Next.js 16.4.6 build läbis 91,185 sekundiga. Duplikeeritud kliendi
tüüp parandati ühise protokolli põhjal enne viimast build’i. Brauseris
kontrolliti päris komponente ja tootmis-CSS-i, sünteetilisi andmeid/transporti,
laiusi 320/390/1280 px ning nii positiivset kui parandamisotsust.
Kogu ülejäänud andmebaasikataloog ja ajaloolised väljalasked säilisid.
Koond on failis
`docs/continuity/proofs/advertising-review-buttons-20261221/verification.json`.
Uue paketi Maci/DB ja Productioni vastuvõtt ning päris põhjenduseta heakskiit
ja põhjendusega parandamisotsus järgnevad. Sihtlingi turvakontroll,
avalik näitamine ning Energy/makse jäävad eraldi etappideks.
