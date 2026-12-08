# Tavakuulutuse ajaraport ja kinnitatud pilditee

## Alus ja eesmärk

08.12.2026. Kinnitatud alus e2f5c4ac4cebefe1d2f916663708bcfb9a8e1457,
puu ab6dfb3105ffe75f70468c48fa1fb73c344626c8, 3188 faili. Kasutaja soovib
vaadata üle tavakuulutuse lisamise ajad ja kasutada teenuse parandusi,
säilitades töökindluse. Uusi ajavõidu lubadusi ei tehta enne tegelikku katset.

Tavakuulutus juba kasutab sama ühe tööga kohaliku ettevalmistuse järjekorda,
varasemat piltide ettevalmistamist ning optimeeritud pildipäiste lugemist.
Neid töid uuesti käivitavat paralleelset teed ei lisata. Server väljastab
juba piiratud Server-Timing päiseid; puudu oli ühe avaldamise brauseri
kogumine, valmisoleku hetktõmmis ning allalaaditav tulemus.

## Mõõtmise piir

Ajaraport algab teadlikust Avalda või Jätka vajutamisest enne valitud
failide jäädvustamist ja tingimuste kontrolli. Kohaliku mustandi salvestus
ja olemasolev tingimuste kontrolli/nõustumise ooteaeg kuuluvad kogukestusse.
Valmisolek kirjeldab sama vajutamise hetke, enne kui capture saab järjekorda
lisada või ebaõnnestunud kohalikku ettevalmistust uuesti proovida.

Raport loeb kestusi, katsete arve ja baitide mahtusid. Pildisisu, pealkiri,
kuulutuse tekst, kontod, identiteedid, URL-id, päringuvõtmed ja täpsed
kellaajad ei kuulu rapordi vormingusse. Raport on ühe kontrolleri mälus;
seda ei lisata mustandisse ega taastamispäevikusse, ei saadeta automaatselt.
Failinimi on selqiro-kuulutuse-ajakulu.json, vorming
selqiro-listing-publication-timing-v1. Arvulised ajad on millisekundites.

Tavakuulutuse õhuke adapter kasutab teenuse olemasolevat piiratud
koguja/parseri/ettevalmistuse jälje loogikat. Teenuse väline vorming jääb
samaks. Adapteri sisemine gallery-koht on tavakuulutuses ainult policy
ajastuse jaoks; gallery ei ole tavakuulutuse rapordi lubatud välisväärtus.
Raportit lugev parser kontrollib täpset skeemi, lõplikke etapinimesid ja
arvulisi ülempiire. Vigane või puuduv mõõtmine ei asenda salvestustulemust.

Tingimuste või sisendi tõttu enne serveri avaldamist lõppenud tegevus peab
andma oma lõpetatud tulemuse. Ebaselge avaldamine jääb ebaselgeks, kuni
senine täpse seosega kviitung seda kinnitab. Taustal tehtav staatuse lugemine
ei ole uus avaldamine. Hiline callback ei muuda lõpetatud raportit ega
uue kontrolleri mõõtmist. Konto vahetus, järgmise kuulutuse alustamine ja
lehe taaslaadimine järgivad senist andmete elutsüklit.

Brauseri ja serveri ajad kattuvad. Näiteks serveri pilditöötlus sisaldub
brauseri kinnitamispäringu ajas. Räsi arvutamine ja sessiooni kontroll
võivad sisalduda teistes etappides. Ridade summa ei ole kogukestus.
Enne Avalda vajutamist tehtud pilditöö on eraldi näidatud ja kogukestusest
väljas. Üleslaadimiskatsete arv ei kinnita salvestatud piltide arvu.

## Olemasolevate serverivalikute ülevõtmine

Hosted tavakuulutuse composition kasutab olemasolevaid valikuid:

- webFinalization: atomic-v1 — WEB lõpetamise tõend ja ready-seis
  kinnitatakse olemasoleva ühe andmebaasitehinguga.
- sourceClaim: atomic-v1 — kontrollitud SOURCE-tõend ja WEB-töö saamine
  ühendatakse olemasoleva kaitstud funktsiooniga.
- webPartReceipt: acknowledged-v1 — just selle serveri saatmise kontrollitud
  WEB-vastus väldib üht korduvat ListParts-päringut.

Need on samad üldise pildiprotsessori valikud, mida teenus juba kasutab.
SQL-funktsioonid säilitavad olemasoleva konto, identiteedi, katse, pildikoha,
reeglite, tööõiguse ja salvestuse seose kontrolli. Sisend ei saa serverivalikut
ega režiimi autoriteeti lisada. Sisu, skeemi või varasema katse lepingut ei
kirjutata ümber. Generaalse tehase vaikimisi käitumine ja hobuse enda
composition jäävad seniseks. Kohalik ühilduvustee säilitab oma vaikimised.

Tavakuulutuse üldist image-prepare/image-verify endpoint'i kasutab ka
omaniku olemasolevale kuulutusele piltide lisamine. See olemasolev ühine
serveritee saab samad optimeerimisvalikud; lisamise ja lõpliku append'i
seosed, revisjon ning poliitikakontroll säilivad. Muudatus ei kehtesta uut
domeenipiiri üldise endpoint'i ette; tegelik õigus tuleb olemasolevast
serveri ja andmebaasi lepingust.

## Töökindluse tingimused

SOURCE ja WEB salvestatud baitide täielik lugemine, pikkuse ja räsi
kontroll jäävad kohustuslikuks. Tegelik salvestuse Complete, värske
ühekordne lõpetamisõigus ja lõplik ready-tulemus peavad kinnituse saama.
Värske WEB-vastus seotakse täpselt sama sessiooni, objekti, versiooni,
osa ja baitidega. Taastatud või varem saadetud pilt kasutab senist loendit.
Puuduv, vigane või kaotatud vastus ei anna automaatse uue saatmise õigust.

Senised muutumatud failikoopiad, päevikud, konto sidumine, katkestused,
taastamine, staatuse lugemise tähtajad ja järjestikune töötlemine säilivad.
Mõõtmisvaatleja ei lisa päringuid, ei korda salvestust ega võta üle
avaldamise juhtimist. Kinnitatud avaldamistulemus ei muutu mõõtmisvea tõttu
tagasi ebaselgeks.

## Kontroll ja väljastamine

Pakett ei rakenda SQL-i. Enne lähtekoodi muutmist ja enne commit/push'i
tehakse üks fikseeritud ainult lugemisega kataloogikontroll, mis hõlmab
olemasolevaid atomic SOURCE/WEB funktsioone koos säilinud sõltuvuste
lepinguga ning receipt-kinnitusel kasutatavat funktsiooni ja Storage'i
metaandmeid. Tehingu ja luku ooteajad on piiratud; ebakõla peatab jooksu.

Sihitud katsed peavad katma vajutuse tegeliku piiri, varasema ettevalmistuse,
puuduva päise, tingimuste varase keeldumise, ebaselge või hilise vastuse,
konto vahetuse ning start/resume/reset elutsükli. Serveri katsed seovad
hosted tavakuulutuse tegeliku composition'i olemasoleva protsessoriga ja
kontrollivad nii uut saatmist kui taastamist. Eraldi ajutise andmebaasi
katsed ei kasuta Productioni ega tõenda tegeliku võrgu kiirust.

Lõplik lähtepuu peab läbima sihitud testid, genereeritud üleandmise
kontrolli ja värske Next build'i. Pakiraamistik kontrollitakse eraldi.
Kasutaja Maci raport, sama commit'i Ready / Production ning üks uus
telefonis ja arvutis tehtud tavakuulutuse ajaraport annavad järgmise
tegeliku võrdluse. Praegu tavakuulutuse avaldamisaega veel mõõdetud ei ole.
