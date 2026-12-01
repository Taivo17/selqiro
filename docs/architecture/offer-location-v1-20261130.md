# ASUKOHT-2 — pakkumise iseseisev kinnitatud asukoht

## Ulatus ja üks allikas

Uus tavakuulutus, teenus ning töö- või ülesandepakkumine saavad uue mustandi
alguses aktiivse profiili kinnitatud asula või piirkonna koopia. Koopia kuulub
sellele mustandile. Hilisem profiili, avaliku aadressi või otsinguriigi muutmine
ei muuda mustandit ega salvestatud pakkumist. Hobuste eraldi avaldamistee ja
selle Eesti piirangud jäävad käesolevast teostusest välja.

Ühine `SelectedLocation` leping on sama kümne väljaga riigi ja asula/piirkonna
leping, mida profiil juba kasutab. Ettevõtte täpne aadressipunkt ei kuulu sellesse
lepingusse. Seda ei küsita algväärtuse lugemisel ega kopeerita pakkumisele.
Vana vabateksti või vanu `*_lat`/`*_lng` välju ei muudeta kinnitatud asukohaks.
Puuduv kinnitatud koht on `null`; nullkoordinaadid on lubatud päris arvud.

## Mustandi elutsükkel

Iga vorm omab asukoha mustandit. Ühine valija kuvab ja muudab seda, kuid ei
loe ise profiili. Vorm teeb ühe algväärtuse päringu alles siis, kui varasema
mustandi või poolelioleva avaldamiskäsu taastamine on lõpetatud. Vastus saab
rakenduda ainult sama kasutaja, profiili ja muutmata uue mustandi juurde.

Ka asukoha käsitsi tühjendamine on teadlik valik. Hilinenud algväärtus, profiili
uuesti lugemine või vaate uuesti renderdamine ei kirjuta seda üle. Riigi või
kohateksti muutmine eemaldab varasema valiku tõendi. Uus tekst peab saama
soovituste loendist kinnitatud; taastatud vana vabatekst võib säilida muutmata.

Poolelioleva avaldamise püsiv käsk on taastamisel autoriteetne. Vanad käsud
jätkavad oma varasema protokolliga. Uued käsud säilitavad ka valitud koha.
Kui esimene salvestus lükatakse kindlasti tagasi aegunud tõendi tõttu, säilivad
vormi sisu ja inimese koht ning nõutakse uut kohavalikut. Ebaselge võrguvastus
jääb sama käsu tulemuse kontrollimiseks; selle põhjal uut salvestust ei käivitata.

## Kinnitatud valik serveris

`/api/v2/offer-location/initial` tagastab ainult aktiivse omaniku kinnitatud
põhiasukoha koos pakkumise liigile mõeldud allkirjastatud tõendiga. `suggest`
kasutab olemasolevat Geoapify adapterit ja ühist päringupiirangut. Mõlemad
kontrollivad kasutajat, aktiivset profiili ja konto lubatud seisundit.

Pakkumise tõend on seotud kasutaja, profiili, pakkumise liigi, projekti ja
rakenduse päritoluga. Selle kehtivus on 30 minutit. Tõendi kontrolli järel
registreerib server olemasoleva teenuserolli RPC kaudu lühiajalise valikupileti.
Autenditud salvestus saab pileti UUID; brauseri saadetud koordinaate ei usaldata.
Täpset aadressi või teise kasutaja valikut ei saa selle tee kaudu kinnitada.

Enne tõendi kehtivuse kontrolli küsib server sama muutumatu käsu olemasolevat
asukoha seost. Juba ette valmistatud või salvestatud käsu korduspäring kasutab
selle algset kohta ka pärast tõendi aegumist. Ta ei loe uuesti profiili ega
otsi sama teksti põhjal uut punkti. Sisu muutmise katse sama võtmega on konflikt.

## Andmebaasi seosed ja atomaarne salvestamine

Suletud `offer_location_private` skeemi `command_locations` salvestab kinnitatud
koha ühe muutumatu käsuseosena. Tabelis on kasutaja, profiil, pakkumise liik ja
päringuvõti. Iga pakkumise praeguse asukoha tabel viitab sellele seosele.
Tabelitel on RLS; rakenduse rollidel, ka `service_role`-il, puudub otseligipääs.
RPC-d annavad ainult kitsalt vajalikud omaniku vastused.

Tavakuulutus säilitab vana avaldamispayload'i, räsi ja pildiprotokolli. Uus
ettevalmistus seob katse asukohaga. Vana lõppkirjutaja avaldamiskirje lisamine
käivitab uue seose lisamise samas tehingus. Ka taastatud vana avaldamisnupu tee
paigaldab uue katse varem kinnitatud koha. Vana katse ei saa tagantjärele kohta.

Teenus säilitab vana sisuhetktõmmise ja avaldamissündmuse täpse kuju. Uus
ettevalmistus seob käsu kohaga; käsu avaldatuks muutmisel liigub seos teenusele
samas tehingus. Eraldi omaniku lugemisümbris sisaldab vana hetktõmmist ja
kinnitatud kohta. Nii jääb vana avaldamise lõplikkuse kontroll toimima.

Töö või ülesande V2 salvestus hoiab algset käsu sisu ja kohta ühes muutumatus
tulemuskirjes. Sisu ja/või koha muutmine kasvatab redaktsiooni ühe võrra. Sama
sisu ja sama koha salvestamine ei kasvata seda. V1 käsud, tulemused, avaldamine,
olekumuutused ja pikendamine säilitavad oma protokolli. Uus koha kirjutamine
kasutab käivitusetapi omaniku õigust; varasem V1 liikmeõigus jääb muutmata.

Vana kirjutaja riigi, linna või koordinaatide muutmine eemaldab pakkumise
praeguse kinnitatud koha seose. Muutumatu käsu ajalugu jääb alles. Profiili
muutmise päästikud pakkumiste asukohti ei muuda. Ühtegi vana pakkumist ei
geokodeerita ega täideta automaatselt.

## Paigaldus ja tõendipiir

Uus SQL on lisav teostus. Paigaldaja kontrollib vastuvõetud lähteversiooni,
praegust haru, tööpuud, indeksit, remote'i ja täpselt vajalikku andmebaasi
metaandmete lepingut. Vanad funktsioonid ja nende õigused säilivad. Ootamatu
eelseis peatab töö enne SQL-muudatust; seda ei parandata vaikimisi.

SQL-i rakendatakse ühe tehinguna, uue lepingu kontrolliga enne COMMIT-i.
Rakendamise kinnitus tekib alles pärast COMMIT-i ja sellele järgneb sõltumatu
lugemiskontroll. Kadunud kinnitus ei anna luba SQL-i automaatselt uuesti saata.

Kohalikud katsed kasutavad sünteetilisi kasutajaid, päris säilinud SQL-funktsioone
ja eraldi PostgreSQL 17.6 andmebaase. Brauserikatses on päris Reacti vormid ja
asukohavalija, kuid sünteetiline võrgu- ja kasutajapiir. Need ei tõenda tootmisse
paigaldamist, päris geokodeerimispäringut ega kasutaja tegeliku konto läbimist.
Paigalduse raport, Verceli sama commiti Ready/Production ja päris kasutuskäik
märgitakse praeguses seisukirjes eraldi.

ASUKOHT-3 lähedusotsing ja ASUKOHT-4 ajutine teenusekoht kasutavad seda alust
järgmistes etappides. Konto kustutamise töö ei kuulu sellesse paigaldusse.

## 01.12.2026 — tootmise võrdluskataloogi parandus

Maci esimene eelseisukontroll peatus enne muudatust. Järgnenud kaks piiratud
metaandmete lugemist tõendasid, et profiili, aadressi ja töö lepingud sobivad.
Kuulutuse/teenuse oodatav kataloog oli koostatud liiga väikesest testbaasist:
`public.listings.id` identity-omadus puudus, hinna päästikul oli fixture-nimi
ning kolm tegelikku päästikut jäid kirjeldusest välja. Kõik 53 funktsioonikirjet,
10 unikaalsuspiiri, rollid, ülejäänud 35 veergu ja 11 ühise nimega päästikut
kattusid. Viga on ettevalmistatud võrdlusaluses.

Parandus seob tegeliku kataloogivaatluse sama vastu võetud lähteversiooni
säilinud deklaratsioonidega. See nõuab nüüd täpset 15-päästikulist eelseisu,
mitte osalist või suvaliselt hetkeolukorrast omaks võetud kataloogi. Vana hinna
kontrolli, tühjendamise kaitseid ja otsingupäästikut ei kirjutata ümber. Nelja
uue SQL-osa ning `changes.sql` baidid ja uue kataloogi räsi säilivad.

Eraldi jätkamispakett kontrollib enne kirjutust algset 114-failist paigaldust ja
mõlemat muutmata käiguraportit. Parandatud failid kuuluvad samasse ulatusse.
Rakenduse läbinud testid/build jäävad algse käigu tõendiks, uus dokumentatsiooni
kontroll ja SQL-võrdluse paranduse kontrollid on eraldi. Selle paranduse
ettevalmistus ei tõenda uut SQL rakendamist, commit/push-i ega tootmise vastuvõttu.
