# Pildipäiste lugemine väiksema päringute arvuga — 08.12.2026

## Mõõtmine ja otsus

Kasutaja võttis töökaartide profiilipildid vastu ning küsis teenuse lisamise
edasist kiirendamist. Alus on tegeliku Maci raporti ja Git-puuga kontrollitud
4b95886. Saadetud teenuse v2 ajaraporti kogukestus on 90,1694 s;
ettevalmistuse lõpetamine 35,9119 s ning selle sees päise lugemise etapp
pärast avaldamise käivitamist 27,9009 s. Alguses oli valmis kolm pilti,
üks oli töös ja kuus ootel. Kattuvaid aegu ei liideta.

Olemasolev JPEG/PNG/WebP parser luges iga väikese markeri, pikkuse ja
andmevälja eraldi Blob.slice().arrayBuffer() kaudu. Uus lugemisaken hangib
lähestikku asuvad baidid ühe lugemisega. Parseri struktuuri, kontrollitavaid
välju, formaate, metaandmete eemaldamist ja serveri kontrolli ei muudeta.

## Piiratud lugemisaken

Igal readSelectedImageInfo kutsel on oma ajutine puhver. Parseri küsitud
baitide senine 1 MiB piir ja 8192 segmendi piir kehtivad ka puhvritabamustel.
Ühe faili kohta võib ette lugeda kokku kuni 64 KiB lisabaite; see eelarve
ei täitu vahepeal uuesti. Tegelikult küsitud failibaitide ülemine piir on
seega 1 MiB + 64 KiB. See on teadlikult eristatud senisest loogilisest
päisebaidi piirist. Tervet mitme megabaidi suurust fotot päise jaoks ei loeta.

Hajusate PNG/WebP plokkide korral liigub parser endiselt nende tegelikele
asukohtadele. Kui ettelugemise eelarve on kasutatud, loetakse ainult täpselt
küsitud lõike. Nii ei teki iga ploki kohta uut piiramatut suurt ettelugemist
ning suur, kuid senise päise-eelarve sisse mahtuv EXIF jääb loetavaks.

Puhvrist tagastatakse täpse pikkusega koopia. See säilitab olemasolevate
DataView-kutsete nullnihkega ArrayBuffer-lepingu ja hoiab WebP RIFF-päise
muutmise teistest loetud baitidest eraldi. Katkestust kontrollitakse iga
loogilise lugemise ja tegeliku asünkroonse lugemise järel.

## Mõju teistele pildivoogudele

Teenused kasutavad juba sama ettevalmistajat nagu tavakuulutused. Päise
lugejat kasutavad ka sõnumi- ja profiilipildid. Seetõttu kontrollitakse
jagatud lugeja JPEG/PNG/WebP tulemusi, EXIF-pöörangut ja eemaldatud
metaandmetega allika baite ning olemasolevaid listing/service/profile
ettevalmistuse juhtumeid. Sõnumite oma mõõdu- ja mahupiirid säilivad.

Pildiretsept, mõõtmete piirid, kvaliteet, valitud originaal, räside leping,
avalikuks kinnitamine ning taastamise päevik jäävad senise käitumisega.
Kõrvalise teenuse, serveripäringu ega kasutaja jälgimist ei lisata.

## Kontroll ja mõõtmise piir

Sihitud kontroll läbis 66/66 testi ning pakiraamistik 47/47 kontrolli.
Viie varasema testipildi võrdluses olid parseri väljad ja tulemuse baidid
identsed. Näiteks EXIF-JPEG-i lugemised vähenesid 25-lt ühele, EXIF-PNG
9-lt ühele ja EXIF-WebP 7-lt ühele. Ettelugemise tõttu võib loetud baitide
arv kasvada; paranduse eesmärk on vähendada faililugemise kordusi.

Sihitud katsed kontrollivad tegelike Blob-lugemiste arvu, hõredaid plokke,
EXIF-i piiri, animatsiooni tuvastust, vigaseid pikkusi, eelarveid ning
katkestamist ka puhvritabamuse korral. Võrdlus käivitab sama kohaliku
testipildi vana ja uue parseriga ning võrdleb tulemuse täpseid baite.
Väiksem lugemiste arv ei ole mõõdetud telefoni kiirusevõit.

Paketi väljastamine nõuab kogu lähtepuuga seotud sihitud teste, üleandmise
kontrolli ja värsket Next.js build'i. Maci pakett kontrollib enne kirjutust
täpset 4b95886 alust, main-haru, kogu indexit/lähtepuud, olemasolevaid
sõltuvusi ja kinnitatud remote'i. SQL-i ega sõltuvuste paigaldamist ei ole.

Pärast uut avaldamist võrreldakse teenuse ajaraportis eriti päise etappi,
ettevalmistuse lõpetamist ja kogu avaldamise kestust. Võrdluses märgitakse
ka valmis piltide arv nupule vajutamise hetkel. Fotode, valmiduse, võrgu
või seadme erinevust ei tõlgendata üksinda koodimuudatuse võiduna.

Piltide kinnitamise ligikaudu 30-sekundiline kulu jääb eraldi järgmiseks
uurimiskohaks. Alles teenuse töö järel vaadatakse tavakuulutuste lisamisaega.
Väikeste avaldajapiltide mõte teistel kaartidel jääb kujunduse jätkutööks.

## API alus

Blob.slice annab küsitud baidivahemikust uue Blob-i; arrayBuffer loeb selle
baidid. API leping ei luba järeldada konkreetse telefoni lugemisviivitust.
Viide: https://w3c.github.io/FileAPI/#slice-method-algo ja
https://w3c.github.io/FileAPI/#dom-blob-arraybuffer .
