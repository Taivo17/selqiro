# Teenuse piltide valmidus ja kohalike eelvaadete laadimine

Kuupäev: 07.12.2026 Europe/Tallinn. Kinnitatud lähtealus: `e6e1c38`.
Rakendamise seis on `docs/continuity/CURRENT_STATE.json`-is. See dokument
kirjeldab valmis lähtekoodisammu. Uus Production-vastuvõtt vajab eraldi Maci raportit.

## Mõõtmise põhjus

Kasutaja edukate kümne pildiga teenusekatsete kogukestused olid telefonis
86,7045 s, arvutis 46,3843 s ning telefonis pärast kasutaja kirjeldatud
restarti 56,4538 s. Pärast Avalda vajutust järele jäänud ettevalmistus oli
vastavalt 39,1266 s, 0,0681 s ja 9,24 s. Muudest etappidest jääv koguaeg oli
47,5779 / 46,3162 / 47,2138 s. Lähteandmed on säilitatud failis
`docs/continuity/atomic-web-finalization-accepted-20261207.json`.

Need on kolme katse vaatlused. Samade pildibaitide, seadme seisundi, võrgu
ega valimise ja avaldamise vahelist aega ei kinnitatud. Restart ei ole nende
andmete alusel tõendatud põhjus ega toote nõue. Senine loendur „10 ette
valmistatud fotot” loeb avaldamisega seotud tulemusi, mitte kümmet uut
kodeerimiskutset. Varajane ettevalmistus ja sama tulemuse taaskasutus olid
rakenduses juba olemas.

## Sünkroonne alguspiir

Teenuse explicit start säilitab senise nupuvajutusest kinnitatud tulemuseni
kogukestuse. Valitud kohalike piltide seis vaadeldakse sünkroonselt enne seda,
kui sama alguskutse pildid järjekorda võtab või ebaõnnestunud tööd uuesti alustab.
Valmidus eristab valitud kohtade hulgas valmis, töös, järjekorras, ebaõnnestunud
ja jälgimata pilte. Juba salvestatud serveripilt ei ole uus kohalik pilt.

Vaatlus ei muuda nupu kasutatavust ega lisa kohustuslikku ootamist enne
vajutust. Piltide ettevalmistuse järjekord jääb ühekaupa töötavaks. Valitud
originaali muutumatu koopia, foto järjekord, räsid ja avaldamiskavatsuse
taastamise tõend säilivad.

## Tegelik töö enne ja pärast algust

Ainult teenuse vaadeldud ettevalmistustöödele luuakse piiratud mahuga
mälusisene jälg. Jagatud ettevalmistaja ja dekodeerija võtavad valikulise
vaatleja. Selle puudumisel teised avaldamisliigid uut jälge ei loo.

Raport eristab ettevalmistuskutse, päise lugemise, createImageBitmap-katse,
varudekodeerija ja kodeerija kutseid. Pildi väiksuse tõttu vahele jäetud
kodeerimise asemele ei tekitata näilist kodeerimiskutset. Juba enne vajutust
alanud ja pärast seda lõppenud kutse jääb üheks kutseks; selle vaadeldud
kestus jagatakse alguspiiri juures kaheks.

Kutsearv, enne/pärast algust alanud kutsete arv, alguses pooleli olnud töö
ja lõpetatud töö on eraldi tõendid. Puuduv või tagasi liikunud kell ei
muutu nullkestuse näidiseks. Piirmäära täitumine on märgitud. Lõpetamisel
fikseeritud raportisse ei saa hilinenud callback ega järgmine konto/seanss
tagantjärele andmeid lisada.

Need mõõtmised sisaldavad üksteist: kogu ettevalmistuse sees võivad olla
päise, avamise ja kodeerimise ajad. Samuti sisaldub serveriaeg brauseri
päringuajas. Ridude aegu ei liideta kogukestuse saamiseks. Enne algust
tehtud töö kuvatakse eraldi ning selle kõrvalejätmist ei nimetata kiirenduseks.

Taastamise raport ei teeskle, et mäletab algse valiku valmisolekut. Algse
vajutuse valmidus on seal puuduv; jälgitakse ainult selle taastamiskutse
käigus tegelikult tehtud tööd. Muutmatu algfaili ja retsepti taastamise
kontroll jääb samaks.

## Raport ja privaatsus

Uus raportiversioon lisab ettevalmistuse tõendi olemasolevale valikulisele
ajavaatele. Vana v1 raporti lugemine säilib. Mõlemad versioonid läbivad
täpsete lubatud väljade, etappide, arvude ja kestuste kontrolli enne
kuvamist ning allalaadimist. Uus valmiduse kokkuvõte peab olema telefonis
loetav ilma horisontaalse tabelikerimiseta.

Raport sisaldab loendureid, kestusi ja olemasolevaid baitide koguseid.
Originaalide nimesid, pilte, sisuteksti, asukohti, kontotunnuseid, URL-e
ega mälusisese kella absoluutseid näite uude tõendisse ei lisata. Raportit
ei saadeta automaatselt. Vaade jääb olemasoleva „Salvestamise ajad” alla.

## Kohalikud eelvaated

ServiceGalleryEditor kohaliku algpildi img saab `loading="lazy"` ja
`decoding="async"`. Brauser võib ekraanist kaugemal oleva pildi laadimist
edasi lükata ning kuvada pildi asünkroonselt. Edasilükkamise kaugus ja
ajastus on brauseri otsustada, mistõttu kindlat ajavõitu ei lubata.

Sama Blob-URL, alt-tekst, 4:3 kuvasuhe, object-cover ja olemasolev URL-i
vabastamine säilivad. Kõigile valitud piltidele luuakse endiselt URL-i
viited. Uut pisipildi kodeerimist, formaadi- või kvaliteedimuutust ega uut
IntersectionObserver-i ei lisata. Serveris salvestatud omaniku eelvaate
olemasolev nähtavuse loogika säilib.

## Kontroll ja üleandmine

Sihitud 86/86 läbitud katset katavad tegeliku ettevalmistaja/dekodeerija valikulise
vaatluse, varajase töö, järjekorra ja korduskatse piirid, sama katse taastamise,
puuduva kella, lõpetatud raporti muutumatuse, v1/v2 täpse parsimise ning
teenuse eelvaadete Blob-URL-i elutsükli. Sünteetiline brauser ei ole kasutaja
telefoni jõudluskatse. Täpne läbitud testide loend ja build’i tõend seotakse
väljastatava paketi täieliku lähtekaardiga.

See on SQL-ita lähtekoodipakett. Macis kontrollitakse enne kirjutust
tegelikku main-haru, e6e1c38 HEAD-i, täielikku tööpuud/indexit, kinnitatud
remote’i ja olemasolevaid sõltuvusi. Eelmise paketi üks SQL-rakendus on
ainult ajaloolise aluse tõend ning seda ei korrata.

Uue commit’i Ready / Production järel üks tavapärane kümne pildiga teenuse
avaldamine telefonis annab uue valmiduse/etappide aruande. Piltide olemasolu
ja järjekord kontrollitakse sama tulemusega. Alles see saab näidata selle
versiooni tegelikku ootamist; kohalikud funktsionaalsed katsed ajavõitu ei tõenda.

## Kasutaja kinnitatud tööjärjekord

Kõigepealt lõpetame teenuse avaldamise. Seejärel uurime tavakuulutuste
lisamisaega. Töökaartidel soovitatud avaldaja väike ümar profiilipilt või
ettevõtte logo nime kõrval on eraldi hilisem töö. Olemasolev avalik
employer.logo_url võimaldab seda ilma kaardipõhise profiilipäringuta;
puuduva pildi korral sobib neutraalne asendus. Selle paketiga töökaarte
ega avaliku profiilipildi lepingut ei muudeta.

## Brauserivihjete esmane dokumentatsioon

HTML standardi lazy-loading-atribuut jätab laadimise ajastamise brauserile:
https://html.spec.whatwg.org/multipage/urls-and-fetching.html#lazy-loading-attributes

Asünkroonse dekodeerimise vihje kirjeldus:
https://html.spec.whatwg.org/multipage/images.html#decoding-images

Need on eelvaate kavandatud käitumise allikad, mitte kasutaja telefoni
mõõdetud kiiruse tõend.
