# Tavakuulutuse töökindlus — 06.12.2026

## Seis ja eesmärk

Lähtealus on tegelik `caccfc872a8cb30172523f4fee95c51c19ca3243`, puu
`dad92a22a0f157060b5221dd83584c237f45ede1` ja 2925 faili. Selle paigaldus ning
sama commit’i Ready / Production on vastu võetud. Käesolev uus parandus on
ette valmistatud: 269/269 sihitud kontrolli, lõpliku koodi ülevaatus ja värske
Next.js 16.4.6 build on läbinud. Maci paigaldus ja telefoni kasutustee vajavad
veel tegeliku uue versiooni tõendit.

Kasutaja peab saama tavakuulutust täita, lisada fotosid ning avaldada. Ajutine
tõrge või sama brauseri lehe uuesti laadimine ei tohi nähtamatult kustutada juba
salvestatud mustandit. Minu ala ei pea tavakasutajale näitama tehnilist
koristusaruannet siis, kui kõik edeneb. Tõrke korral peab olema üks arusaadav
teade ja vajadusel kompaktne kopeeritav tõrkeinfo.

## Mida tegelik lugemistõend kinnitas

06.12.2026 kell 15:08:19 Tallinn tehtud piiratud ainult lugemise raport kinnitas
Garaaz konto kohta 216 MiB arvestatavat reserveeringut ning 84 MiB vaba mahtu.
Praegune konto piir on 300 MiB. Ühe uue pildi jaoks reserveeritakse kuni 25 MiB
algsele failile ja 4 MiB veebiversioonile, seega kümne pildiga katsele 290 MiB.
Need on arvestuse reserveeringud, mitte valitud fotode tegelik mõõdetud maht.
Seetõttu mahtus selles hetkes üks pilt, kuid kümme ei mahtunud.

Raportis olid 12 koristuseks sobivat objekti: avaldatud tavakuulutuste neli
algfaili kokku 100 MiB, kustutatud tavakuulutuste neli algfaili kokku 100 MiB
ja neli veebipilti kokku 16 MiB. Katsete päritolu oli üle 24 tunni vana, kõik
12 olid sobivad ning valmis, aktiivseid aegumata avaldamiskatseid polnud.
Raport ei käivitanud koristamist ega määranud varasema katkestuse täpset põhjust.

Kasutaja hilisem 256 MiB Minu ala näit ja 15:08 aruande 216 MiB arvestatav maht
on eri näidud. Aruandes oli lisaks 40 MiB avaldatud veebipilte, mida kehtiv
mahuarvestus enam ei nõua. Erihetkede kuvatõmmist ja lugemist ei käsitleta ühe
ja sama live-mõõtmisena. Täpne andmeteta lühitõend asub
`docs/continuity/publication-capacity-accepted-20261206.json` failis.

## Muudetav mustand ja esitatud avaldamine

Muudetav vorm salvestatakse selles seadmes ja brauseris. Salvestus sisaldab
vormivälju, fotode järjekorda ning algsete File-objektide baite. Selle võtme
moodustavad sisselogitud kasutaja ja aktiivne identiteet; sisuversioon eristab
sama mustandi muudatusi. Mustand ei liigu teise identiteedi alla.

Kohalik hoidla on IndexedDB. Iga mustand salvestatakse tervikuna,
mitte väljad ja pildid eraldi poolikuteks versioonideks. Piir on kümme fotot,
kuni 25 MiB foto kohta ja kuni 100 MiB ühe mustandi kohta; brauseris kuni
kaheksa kirjet (sh lähtestamise versioonikirjed) ja kokku 200 MiB. Piiri ületamine ei tohi kustutada teise
identiteedi mustandit. Käesolev etapp ei lisa automaatset aegumistähtaega.

Tekstimuudatus salvestatakse lühikese, 300 ms oote järel; fotode valik käivitab
salvestamise kohe. Lehe peitmisel ja avaldamise alustamisel püütakse pooleli
olev salvestus piiratud ajaga lõpetada. Brauseri järsk sulgemine ei anna alust
lubada veel salvestamata viimase muudatuse püsimist.

Taastamine lõpetatakse enne uue vormi eeltäiteid. Nii ei kirjuta profiili
asukoht ega valuuta kasutaja salvestatud valikut üle. Vana vahelehe hiline
salvestus peab läbima sama versiooni kontrolli; uuem sisu on ülimuslik.

Salvestamise ebaõnnestumisel jäävad vormis olev tekst ja fotod kasutatavaks ning
kasutajale öeldakse, et leht tuleb avatuna hoida. Eduka teate tähendus on
„salvestatud selle seadme brauserisse”. See ei ole serverivaru ega
seadmeteülese jätkamise lubadus. Brauseri andmete kustutamine, andmeruumi
vabastamine brauseri poolt või seadme kaotus võivad kohaliku mustandi eemaldada.

Juba esitatud avaldamiskäsk säilitab oma senise muutumatu sisendi ja päeviku.
Muudetava mustandi taastamine ei asenda poolelioleva katse sisendit ega tekita
uut päringuvõtit. Puuduv serveriseis ei ole avaldamise õnnestumise tõend.

Kinnitatud lõppoleku järel **Lisa järgmine kuulutus** lõpetab ainult selle
katsega seotud kohaliku sisuversiooni. Hiljem tehtud muudatust ei tohi vana
kinnituse järgi kustutada. Tühja versioonikirje ja väikese lõpetamismärgise
abil välditakse seda, et hiline salvestus tooks avaldatud mustandi uuesti tagasi.

## Koristuse jätkamine olemasoleva kaitstud töö kaudu

Uus `POST /api/v2/publication/owner-cleanup-continue` võtab täpselt
actor/identity konteksti. Enne tööd loetakse autentitud ja valideeritud
kokkuvõte, käivitatakse üks senine piiratud koristuspass ning loetakse uus
kokkuvõte. Üks serveripass on piiratud 25 sekundiga ja kuni 20 kinnitatud
objektiga; kokkuvõttelugemised on samuti ajaliselt piiratud.

Senine ühine worker, claim, tööõiguse kehtivus, prooviloendur, täpne kustutuse
siht, värske puudumise tõend ja sama `work_key` järgi tulemuse kinnitamine
säilivad. Parandus ei muuda SQL-i, mahtu, reserveerimispoliitikat ega
objektide kustutuskõlblikkuse tingimusi. Ebaselge tulemus peatab selle töö ja
mahtu ei märgita tõendita vabanenuks.

Minu ala käivitab jätkamise automaatselt kuni kolmel ringil ühe avamise jooksul
ning kasutajaliidese koguajapiir on 90 sekundit. Uus automaatne ring eeldab
kinnitatud edenemist ja selget eelmise ringi lõppu. Peidetud leht, võrgu
kadumine või identiteedivahetus peatab kasutajaliidese jätkamise.
Õnnestumine on vaikne. Ajapiiri, edenemise puudumise või tõrke järel jääb
lõplik peatatud seis koos arusaadava jätkamisvõimalusega. Kontot või
identiteeti vahetades ei tohi vana vastus uue konteksti seisu üle kirjutada.
See on avatud Minu ala kaudu algav jätkamine, mitte serveris sõltumatult
ajastatud taustatöö.

Eduvastus sisaldab valideeritud kokkuvõtet ja piiratud koristusaruannet.
Tõrgete `cleanupReport` kasutab ranget `selqiro-upload-cleanup-report-v1`
vormingut, release `20261204-runtime-v1`. Raport ei väljasta failiteid, kontode
või objektide ID-sid, tokeneid ega teenusepakkuja toorteateid. Ka
`capacity_bytes` vastus saab lubatud tõrkeinfo säilitada; kasutaja ei jää
üksnes sama üldteate kordamise juurde.

## Mis jääb järgmiseks

Serveris püsiv mustand, seadmeteülene jätkamine, serveris sõltumatult ajastatud
koristus ning teenuste ja töö vormide üleviimine on järgmised eraldi etapid.
Tavakuulutuse päris kasutustee tuleb enne vastu võtta. Selle allikapõhise
paketi paigaldaja ei käivita pilveandmete lugemist, SQL-i ega Storage’i
kustutust; portaali runtime kasutab ainult senist kaitstud tööõigust.

## Kontroll ja vastuvõtt

Lõplikud testide nimed, arvud, lähtebaidid, handoff ja build on seotud
`docs/continuity/listing-reliability-prepared-20261206.json` kirjega.
12 failis läbis 269/269 sihitud testi ilma vahelejätmisteta; 28 muudetud
rakenduse/testi faili läbis lõpliku ülevaatuse. Värske Next.js 16.4.6 build
lõppes edukalt muutumatu lähtekoodiga. Esialgne välise sõltuvuslingi
keskkonnatõrge säilitati ning lahendati samade sõltuvuste kohaliku koopiaga.
Kasutatud on tegelikke rakendusmooduleid ja deterministlikke HTTP/Auth/Storage,
hook’i ning IndexedDB tehingute testipiire. Päris brauseri või telefoni
kontrolli siin ei tehtud. Lõpliku paketi pitseri tõend on payload’ist eraldi.
Paigaldaja eraldatud 18/18 runtime-kontrolli ja eraldi üks uue testikäskude
prefiksi kontroll on läbinud. Need on kaks eri jooksu ega asenda rakenduse
või telefoni katset.

Pärast Maci sama jooksu raporti ja uue commit’i Ready / Production vastuvõttu
kontrollitakse telefonis sama brauseri mustandi taastumist, kümne fotoga
avaldamist, õiget tulemust avalikus ja Minu ala loendis ning uue kuulutuse
avamist. Tõrke korral säilib olemasolev sisu ning võetakse vastu piiratud
Tõrkeinfo. Üks edukas juht ei tõenda suuri koormusi ega brauseri andmeruumi
piiramatut säilimist.
