# Hobusekuulutuse avaldamise ajamõõtmine

## Alus ja ulatus

08.12.2026. Kinnitatud alus b1194b8ff83aa495e7cc000721924a7aaf5b63f3,
puu 7d2c7b5fd841de38631f3279e180cdb97ff23526, 3206 faili. Kasutaja soovib
mõõta hobusekuulutuse lisamist ja säilitada töökindluse. See on mõõtmise
muudatus. Hobuse senist pilditee režiimi, järjestust, SQL-i ja sõltuvusi
ei muudeta. Kümne fotoga hobuse avaldamisaeg on veel mõõtmata.

Tavakuulutuse uus mõõtmine on vastu võetud: telefon 55,1799 s ja arvuti
50,0839 s, mõlemal kümme fotot klõpsuhetkel valmis. Fail selqiro-kuulutuse-
ajakulu.json on kasutaja sõnul telefonist; arvuti numbrid loeti tema
kuvatõmmistelt. Erinevaid katseid ei esitata kontrollitud võrdluskatsena.

## Tegelik algus ja lõpp

Hobuse loomise Avalda tegevuse ajastus algab enne vormi salvestussisendi
koostamist ja muutumatu saatmiskäsu jäädvustamist. Mõõtja ei loo uut
salvestust. Senine vormi andmete ja identiteedi sobivus ning eraldi
tingimuste nõustumise värav jäävad avaldamise eelduseks.

Hobuse vormil puudub tavakuulutusega samasugune enne vajutust töötav
piltide ettevalmistusjärjekord. Senine kohalik fotode ettevalmistus
toimub avaldamise ajal ning kajastub kogukestuses. Valitud foto algseisu
ei märgita valmis olevaks, kui selle kohta puudub mõõtmise tõend. Tegelik
pildipäiste lugemine, dekodeerimine ja kodeerimine näidatakse eraldi.

Tingimuste lugemine ja nõustumine toimub hobuse senises vormis enne
Avalda nupu lubamist. Seda ei korrata ajamõõtmise pärast ning väljamõeldud
policy-etappi ei lisata. Vormi varasem täitmine ja taustal mustandi
salvestamine jäävad kogukestusest välja. Avaldamise enda muutumatu
taastamispäeviku kirjutamine on journal_store-etapp.

Hobuse kinnitatud tulemus nõuab endiselt avaldamise kviitungit ja owner-read
tagasilugemist. Sama revisjoni korral peavad salvestatud sisu ning järjestatud
pildid sobima algse käsuga; hilisem revisjon järgib olemasolevat käitumist.
owner_read on eraldi mõõdetav etapp. Kaotatud või mittevastav tagasilugemine
jääb ebaselgeks ja ei muutu mõõtja tõttu edukaks. Kogukestuse lõpp järgib
sama kinnitatud tulemust, mida kasutajaliides juba nõuab.

## Raport ja privaatsus

Vorming selqiro-horse-publication-timing-v1, failinimi
selqiro-hobuse-ajakulu.json. Arvulised ajad on millisekundites.
Lubatud kliendietapid on journal_store, preparation, hash, auth, prepare,
image_prepare, upload, image_verify, status, publish ja owner_read.
Õhuke adapter kasutab olemasolevat teenuse piiratud mõõtjat ja ranget
parserit; sisemised draft_store ja gallery kohad teisendatakse hobuse
välisvormingus journal_store ja owner_read väärtuseks. Teenuse ega
tavakuulutuse välisvorming ei muutu. Tundmatud väljad lükatakse tagasi.

Raport sisaldab kestusi, katsete arve ja baitide koguseid. See ei sisalda
kontode või kuulutuse identifikaatoreid, kuulutuse sisu, failinimesid,
pilte, URL-e, räsisid ega täpseid kellaaegu. Raport on kontrolleri mälus,
ei lisandu mustandisse ega taastamispäevikusse ega lähe automaatselt võrku.
Looja vaade saab lõpetatud raporti käsitsi alla laadida. Omaniku muutmise
vaate esitlust selle tööga ei laiendata.

Kasutaja, identiteedi, pakkumise või aktiivsuse vahetus peab ajaraporti
nähtavuse ja varem loodud allalaadimisnupu õiguse tühistama kohe uuel
renderdusel. Hilinenud mõõtmine ei tohi sattuda uude ega lõpetatud raportisse.
Taustal staatuse lugemine ei alusta iseseisvalt uut avaldamisraportit.
Jätkamine mõõdab selle teadliku tegevuse aega ega kirjuta varasemat tulemust
ümber. Raport tuleb alla laadida enne lehe lahkumist või järgmist lisamist.

Üleslaadimiskatsete arv tekib saatmise alguses. See ei ole eraldi kinnitus,
et kõik baidid salvestati. Brauseri ja serveri ajad kattuvad: räsi arvutamine
sisaldub ettevalmistuses ning serveri töö vastava päringu ajas. Ridade
aegu ei liideta kogukestuseks. Mõõtmine ei ole sõltumatu serveri audit.

## Serveri etapid

Hobuse server juba väljastab piiratud Server-Timing päise ning jagatud
pildiprotsessor juba mõõdab pildietappe. Olemasolev prepare, status ja
publish põhitoiming saab täpsema prepare_rpc, status_rpc ja publish_rpc
sildi. Pildi seose kontroll ja lõplik omaniku tagasilugemine kasutavad
owner_rpc silti. Olemasolev võimsuspiiri koristuse väljakutse on vajadusel
capacity_cleanup. Eraldi location_prepare-etappi ei leiutata: hobuse
asukoha töö toimub olemasoleva prepare RPC sees.

Kõik päringud, argumendid, järjekord, tõrked, tähtajad, piirangud ja
kordusreeglid jäävad seniseks. Uusi päringuid, salvestuskatseid, teenuse
atomic/receipt režiimi valikuid ega andmebaasifunktsioone juurde ei lisata.
Autentimise värav jääb enne mõõtmisandmete väljastamist. Sisu ega privaatne
veateade ei muutu Server-Timing päise väärtuseks.

## Töökindlus ja kontroll

Mõõtmisvaatleja viga ei tohi muuta salvestuse tulemust, teha lisapäringut
ega põhjustada uue saatmise katset. Topeltvajutused peavad jääma sama
operatsiooni juurde. Mõõtmise lisatud asünkroonsete piiride järel säilivad
vajalikud aktiivse konteksti kontrollid. Ebakindlat PUT-i ei saadeta uuesti;
katkestusest taastamine seotakse sama muutumatu käsu, foto ja baitidega.

Sihitud katsed kontrollivad tegelikku klõpsupiiri, ettevalmistuse etappe,
taastamispäeviku tõrkeid, puuduvaid ja hiliseid päiseid, lõplikku
tagasilugemist, kadunud vastuseid, kasutaja/konto vahetust, piiratud
privaatsusskeemi ning muutmata saatmisjärjestust. Olemasolevad hobuse
sessiooni ja transpordi katsed ning teenuse/tavakuulutuse ajastuse
regressioonid peavad läbima. Lõplik lähtepuu peab läbima ka üleandmise
kontrolli ja värske Next build'i.

Kolme varasema hobusetesti seadistus on ajakohastatud: nende isoleeritud
faililaadijad tunnevad nüüd JSON-importe ning omaniku vormi eraldi
poerubriikide lugemine on asendatud tühja testvastusega. Salvestatud
kinnituse test järgib ka vormi olemasolevate olekuväljade järjekorda.
Senised kontrollväited ja pärisvõrgu kasutamise keelud jäävad alles.

Selle lähtekoodi paketi uuendaja ei ühendu SQL-iga ega rakenda andmebaasi
muudatusi. Kontrollitakse täpset kinnitatud alust, kogu lähtepuud/indexit,
sõltuvusi, töökataloogi ja remote'i. Sihitud testid, üleandmine ning värske
build eelnevad kontrollitud commit/push'ile. Väljastamise tõend asub
paketi proof/ all. Tegelik Maci jooks, sama uue commit'i Ready / Production
ja telefonis/arvutis tehtud hobuse ajaraport on järgmine kontrollitav tulemus.
