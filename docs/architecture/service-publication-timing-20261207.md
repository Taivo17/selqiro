# Teenuse avaldamise ajamõõtmine

## Eesmärk ja kinnitatud alus

07.12.2026 kinnitas kasutaja telefonis Garaaz profiiliga kümne pildiga teenuse
avaldamist ja järgmise vormi avanemist. Viimane vaadeldud ooteaeg oli umbes
90 sekundit pärast „Avalda” vajutamist. Mõõdetud etapiaegu pole veel saadud;
varasemast umbes kahe minuti hinnangust ei arvutata kiiruse paranemise protsenti.

Tegelik vastu võetud lähtecommit on `25b6859`. Käesolev rakenduse muudatus
valmistab ette mõõdetava järgmise katse. Uus Maci rakendus, commit/push,
matching Verceli Ready / Production ning telefoniraport on eraldi tõendid.

## Mida lähtekoodi audit kinnitas

Uue teenuse iga pildi tee on järjestikune: pildi üleslaadimise ettevalmistus,
üks kaitstud SOURCE PUT ning serveri kontroll, töötlus ja WEB-i salvestamine.
Kõigi piltide kinnitamise järel järgneb lõplik avaldamine. Uue teenuse
eduteade ei oota omanikuandmete uuesti laadimist ega vastusejärgset koristust.

Värske pildi tavapärase eduka haru staatiline loendus annab serveris 9
välisoperatsiooni ettevalmistuses ning 25 kontrollis: kokku 20 andmebaasi RPC-d,
4 Authi lugemist, 8 S3 toimingut ja 2 täielikku objektilugemist. Brauseri PUT
ja kaks rakendusserveri juhtpäringut on eraldi. See on lähtekoodi haru loendus,
mitte päris telefonilt mõõdetud päringute arv ega aeg. See ei tõenda, milline
etapp moodustab kasutaja 90 sekundist suurima osa.

Senine üldine brauseri mõõduajalugu ei säilita kümne pildi kõiki vaatlusi ning
jätab väljapoole seansi ootamise ja kohaliku taastesalvestuse. Ühe avaldamise
ajajaotust ei saa sellest usaldusväärselt kokku panna.

## Ühe tegevuse ajaraport

`ServicePublicationTiming` kuulub ainult aktiivsele, kasutaja ja profiiliga
seotud teenusekontrollerile. `start` mõõdab teadlikku salvestamist alates
käivitamisest, enne kohaliku mustandi kinnitamist. `resume` alustab eraldi
jätkamislõiku; varasemat katset ja lehelt eemal oldud aega ei liideta juurde.
Enne vajutamist tehtud piltide ettevalmistus ei kuulu vajutusjärgsesse aega.

Raport on kättesaadav alles tegevuslõigu lõppedes. Taustal tehtud seisulugemine
ei asenda lõpetatud salvestamise raportit. Järgmise vormi avamine, uus teadlik
katse või kontrolleri kehtetuks muutmine eemaldab vana mõõtmishetktõmmise.
Hilinenud vaatleja ei saa kirjutada järgmise lõigu raportisse.

Vorming `selqiro-service-publication-timing-v1` sisaldab ainult:

- fikseeritud tegevuse ja tulemuse nimetust;
- kogukestust millisekundites või `null`, kui kell ei olnud kasutatav;
- ettevalmistatud piltide ja saadetud üleslaadimiskatsete arvu ning baitide summasid;
- fikseeritud brauseri- ja serverietappide arvu, mõõdetud arvu, kestuste summat ja maksimumi;
- kasutatava serveri ajamõõtmisega ja ilma selleta päringute arvu ning piirangulippu.

`photos.uploaded` loeb PUT-i saatmiskatseid. See ei tõenda serverisse salvestatud
pilte. Taastatud baitidega jätkamislõigus võib `prepared` olla null ning
`uploaded` suurem kui null. HTTP-vastuse puudumine loetakse samuti kasutatava
serverimõõtmiseta päringuks. Puuduvad kestused on `null`, mitte väljamõeldud nullid.

Brauseri etapid: `draft_store`, `preparation`, `hash`, `photo_cache_read`,
`photo_cache_write`, `auth`, `prepare`, `image_prepare`, `upload`,
`image_verify`, `status`, `publish`, `gallery`. Kõik kümme vaatlust säilivad
agregaatides. Kestused piirduvad 600 000 ms-ga, loendurid 1024-ga ning
baitide kogused 1 GiB-ga. Brauseri agregaatides piiri ületamine märgitakse
raportis; serveri päise kestused on samuti piiratud ega tõenda suurema tegeliku
kestuse täpset väärtust.

## Server ja mõõtmiste tõlgendus

Server ja brauser kasutavad ühist puhast `publicationTimingContract.ts`
lepingut: 16 etapinime + `total`, kuni 512 märgi pikkune `Server-Timing`, ainult
fikseeritud nimed ning `dur=N.N`. Ühtegi päise kirjeldust, suvalist nime või
toorpäist raportisse ei kopeerita. Vigane või puuduv päis on puuduv vaatlus.

Olemasolevale serverimõõtmisele lisanduvad seni katmata teenuse pildiseose RPC
(`owner_rpc`), asukoha ettevalmistus (`location_prepare`) ja olemasoleva
mahupiiri taastamise katse (`capacity_cleanup`). Operatsioonide järjekord,
õiguskontroll ja serveri vastusekeha ei muutu.

**Mõõtmised kattuvad.** Räsimine ja seansi kontroll sisalduvad teistes
brauserietappides; serveri aeg sisaldub kliendipäringu ajas. Serveri `total`
sisaldab selle päringu serverietappe. Neid ridu ei liideta kogukestusele juurde
ega nimetata nende lihtsat vahet tõendatud võrguajaks. Üks aeglane
telefonikatse ei tõenda suure samaaegsuse jõudlust.

## Privaatsus ja kasutajaliides

Raportit ei kirjutata localStorage’i, IndexedDB-sse ega avaldamispäevikusse;
analüütikapäringut ega uut salvestuspunkti ei lisata. Raportis pole kasutaja,
profiili, kuulutuse, faili, päringu ega sessiooni identifikaatoreid, pealkirju,
kirjeldusi, asukohti, failinimesid, räsi, URL-e, autentimistõendeid, pilte ega
kellaaegu. Rangelt lubatud väljade parser töötab uuesti enne kuvamist ja eksporti.

Salvestamise juhtnuppude all on vaikimisi suletud **„Salvestamise ajad”**.
Sealt saab **„Laadi ajaraport alla”** abil kohaliku
`selqiro-teenuse-ajakulu.json` faili. Allalaadimine ei saada andmeid serverisse.
Lehe taaslaadimisel või järgmise teenuse alustamisel raport kaob; soovitud
raport laaditakse enne seda alla. Tegevuse katkine mõõtmine või kell ei tohi
muuta avaldamise tulemust, viga ega põhjustada operatsiooni kordamist.

Kuvamine kontrollib aktiivset profiili ja teenuse seost juba renderdamisel.
Allalaadimise klõps kontrollib lisaks sama kehtivat raportit ja tegutsemisõigust.
Kehtetuks muudetud kontrolleri vana raport ei jää allalaadimiseks kasutatavaks.

## Kitsas taastamisparandus

Päris võrgukihi sünteetiline katse leidis senise erinevuse: kadunud avaldamise
vastuse `PrivateUploadError.code=outcome_unknown` ei vastanud sessiooni
`Error.message` kontrollile. Sama teadaolev transpordiviga suunatakse nüüd juba
olemasolevasse ühekordsesse piiratud seisulugemisse. See kasutab sama muutumatut
taotlust; uut PUT-i, teist avaldamispäringut, uut võtit ega üldist korduskatset
ei lisata. Tundmatu seis jääb tundmatuks ja kasutaja saab jätkata sama katset.

## Piirid ja järgmine tõend

Tavalise eduka avaldamise päringute arv, piltide järjestikune töötlemine,
autentimine, serveri native-kontroll, byte/hash-kinnitused ja mahupiirid säilivad.
SQL, Storage’i struktuur, konfiguratsioon ja sõltuvused ei muutu. Olemasolevat
töökuulutuse SQL-parandust ei korrata. Senine suurem kontroller on enne
mõõtmise lisamist jagatud väiksemateks päeviku-, taastepildi- ja readback-mooduliteks.

Kohalikud sünteetilised kontrollid katavad kümme pilti, ettevalmistuse taaskasutust,
mustandit, sama katse taastamist, kaotatud võrgutulemust, puuduvaid ajamõõtmisi,
raporti privaatsust ja profiili/ järgmise vormi piire. Täpsed logid, lähteräsid ja
värske TypeScriptiga build on paketi `proof/validation/` all. Kohaliku või päris
telefoni brauseri käitamist need testid ei asenda.

Pärast uut Maci raportit ja sama commit’i Ready / Production kinnitust tehakse
telefonis Garaaz üks põhjendatud kümne pildi mõõtmine. Pärast eduteadet laaditakse
ajaraport alla enne „Lisa uus teenus” vajutamist. Alles selle ajajaotuse alusel
valitakse järgmine kiirendus; praegune muudatus ei luba kindlat ajavõitu.
