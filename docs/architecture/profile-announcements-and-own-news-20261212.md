# Piltidega teated ja oma sisu Uudistes

12.12.2026 Europe/Tallinn. See otsus täpsustab kasutaja soovi:
„teeme järgmise” ning küsimust, kas Uudistes näeb ka enda lisatud kuulutusi
ja teateid. Teadete teostus järgneb vastu võetud V2 jälgimisele `22a9e04`.

## Sisude jaotus

Püsiv **Tutvustus** jääb tekstipõhiseks. **Teade** on aktiivse profiili
värske info: tekst ning soovi korral fotod. **Kuulutused, teenused ja
tööpakkumised** säilitavad oma olemasoleva avaldamis- ja haldusvoo.
Tootenäidiste avalikku plokki ei taastata ning vanu näiteid automaatselt
teadeteks ei teisendata.

## Uudised sisaldab ka aktiivse profiili enda avaldatud sisu

Uudiste autorite valik on **aktiivne profiil koos tema jälgitavate
profiilidega**. See asendab varasemate kavade kitsama „ainult jälgitavate
profiilide” sõnastuse. Varasemate auditite tulemusi tagantjärele ei muudeta.

- Taivo Garaazi vaates on Taivo Garaazi enda avalik sisu ja tema jälgitav
  sisu. Milline Vedu vaates on selle profiili enda ja selle jälgitav sisu.
- Sama konto teisi profiile ei koondata vaikimisi üheks autoriks.
- Enda profiili jälgimise rida ei looda. Ühendatud autorite ja sisukirjete
  hulgas välditakse duplikaate serveris stabiilsete ID-de järgi.
- Mustandid, eemaldatud või avalikkusele sobimatud kirjed ei kuulu voogu.
  Omaniku privaatne haldusvaade on Minu alas.
- Oma sisu kasutab sama avalikku kaarti nagu teised vaatajad. Autori
  haldustoimingud on eraldi; privaatseid mustandivälju kaarti ei lisata.
- Ühesugune kaart ei tähenda kõigile ühesugust voogu või järjestust.
  Teiste vaatajate sisu sõltub nende aktiivsest profiilist ja jälgimistest.
- Kui kasutaja ei jälgi veel kedagi, võib ta voos ikkagi näha oma
  avaldatud sisu. Üldiseid soovitusi ei lisata selle asemel automaatselt.

Uue sisu sündmus lähtub esimesest avaldamisest. Muutmine, hinna muutmine,
kehtivuse pikendamine, peitmine/taasnäitamine ja esiletõstmine ei muutu
automaatselt uueks avaldamissündmuseks. Jälgimisnimekirja ega kogu
ajalugu ei laadita brauserisse: autorite ühendamine, sobivuse kontroll,
järjestus ja piiratud leheküljed kuuluvad serverisse.

**Käesolev väljalase ehitab päris teated ja nende ühise avaliku kaardi.**
Uudiste voog koos kuulutuste ja teadetega on järgmine eraldi töö. See
dokument ei väida, et tulevane koondvoog oleks juba kasutusel.

## Teadete esimene teostus

Minu alasse lisandub Teated ja „Lisa teade”. Koostamine sisaldab teksti
(kuni 2000 märki), kuni kümmet fotot, mustandina salvestamist ning
avaldamist. Omanik saab teadet muuta ja eemaldada. Fotode järjekord
säilib; lisamise, eemaldamise ja järjekorra muutmise vaated töötavad
aktiivse profiili piires.

Avalikul profiilil järgneb tekstipõhisele tutvustusele kuni kolm päris
teadet. Vanemaid saab vaadata piiratud lehekülgedena. Tühjale profiilile
ei lisata näidisteateid. Avaliku kaardi galeriis kasutatakse väiksemaid
kaardi- ja pisipildivariante; suur pilt avaneb eraldi.

Teate ID ja revisjon seovad ühe salvestamise. Ebaselge salvestusvastus
lahendatakse sama teate kontrolllugemisega. Esmakordne avaldamisaeg
säilib muutmisel. Sama profiili fookusejärgne õiguste kontroll säilitab
koostamise ja valitud failid; tegelik konto/profiili vahetus lõpetab
vana seansi ning tõrjub selle hilinenud vastused.

## Fotod ja ligipääs

Algfoto võib olla kuni 25 MiB, JPEG/PNG/WebP. Brauser valmistab saatmiseks
väiksema pildi; üks üleslaadimine on piiratud kahe MiB-ga. Server kontrollib
pilti uuesti olemasoleva eraldatud native-worker'iga, korrigeerib suuna,
eemaldab metaandmed ning koostab kuni 2048-pikslise WebP.

Uued fotod kasutavad olemasolevat privaatset bucket'it eraldi
`announcements-v1/<identity>/<asset>.webp` võtmetega. Teate foto ei ole
kuulutuse avaldamiskatse ega vana avaliku tootenäidise URL. Eraldi
andmebaasileping kontrollib iga reservatsiooni, muutmatu kirjutuse ja
avaldamise omanikku.

Enne Storage-kirjutust salvestatakse muutmatu faili kirjeldus ja üks
kirjutusõigus. Puuduv vastus ei luba sama võtme pimedat ülekirjutamist.
Salvestatud baidid loetakse sõltumatult tagasi ja kontrollitakse enne
valmis foto kinnitamist. Alles lõplik avaldamine seob valmis fotod
avaliku teatega.

Avalikud pildipäringud kontrollivad kehtivat avalikku seost ka siis,
kui muutmatud baidid tulevad serveri väikesest vahemälust. Omaniku
mustandipildid nõuavad autentitud päringut. Uue teate pilditeel on
`private, no-store`; teiste sisuliikide senist CDN-lepingut ei muudeta.
Anonüümselt avalik pilt jääb olemuselt avalikuks; teadaoleva vaataja
blokeeringut arvestatakse autentitud lugemisel ja avaliku kaardi päringus.

Eemaldatud/seostamata failide koristus kasutab püsivat järjekorda,
vähemalt 24 tunni ooteaega ja poolelioleva kirjutuse lõppemise varuaega.
Üks järelkäik töötleb kuni kaks faili ning kinnitab kustutuse ainult
sõltumatu puudumise lugemise järel. Hilisem edukas salvestamine või foto
saatmine/kontroll käivitab järgmise piiratud käigu; lugemine ja eelvaate
avamine koristust ei käivita. See pole lubadus täpselt kellastatud kustutuseks.
Konto/profiili ajutine peitmine või blokeering ei kustuta seotud teateid.

## Paigaldus ja tõendi piir

Alus on kasutaja poolt vastu võetud main `22a9e04` ja selle täpne puu.
Uus väljalase kontrollib olemasolevat omanikulepingut, privaatse bucket'i
seisu ja uute objektide puudumist või sama väljalaske täpset järelseisu.
Üks SQL-kirjutuskatse ja sõltumatu järelpäring on eraldi sammud.
Uut bucket'it, võtmeid ega teenusepakkuja seadistust ei looda.

Kohalikud sünteetilised testid, Maci paigalduse kinnitus, Verceli
Ready/Production ja kasutaja tegelik portaali katse on eraldi tõendid.
Kohalik teostus üksi ei tähenda, et teated oleksid Productionis avatud.
