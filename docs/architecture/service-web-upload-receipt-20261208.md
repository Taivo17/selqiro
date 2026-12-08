# Teenuse värske WEB-üleslaadimisvastuse taaskasutus

## Eesmärk ja alus

08.12.2026; kinnitatud alus 1b51bb6b68e6ccab7e2306fae53e70a47cc32fdb.
Kasutaja nõue: kiirendamine peab säilitama töökindluse. Senine server loeb
kohe eduka WEB UploadPart vastuse järel sama osa ETag-i uuesti ListParts-iga.
Uus tee kasutab selle ühe värske serveri saatmise kontrollitud vastust.
Kümne värske eduka pildi puhul jääb ära kümme salvestusteenuse loendipäringut.
Sekundites ajavõit ei ole ette mõõdetud ega garanteeritud.

## Täpne rakenduspiir

`createBoundS3Transport.putWebPart` jäädvustab enne esimest ootamist oma
sessiooniseose ja saadetavate baitide koopia. HTTP 200 ja nõuetekohane
ETag annavad muutumatu serverisisese kviitungi. ETag-i jutumärke ega
tähesuurust ei muudeta. Kviitung seob sessiooni, objekti, katse, fotokoha,
request key, bucket/path, upload ID, storage version, part key/sign epoch,
osa numbri 1 ning eeldatud baitide pikkuse ja räsi.

Valik `webPartReceipt: acknowledged-v1` seatakse ainult teenuse serveri
koostes. Vaikimisi `list-v1` säilitab teiste kutsujate senise käitumise.
Valik jäädvustatakse transpordi loomisel; brauser ei saa seda sisse lülitada.
Kviitung elab ainult selle dispatch'i kohalikus väärtuses. Seda ei salvestata
taastamise autoriteediks ega asendata kliendilt saadud ETag-iga.

Värske tee seob vastuse nii esialgse WEB-sessiooni kui lõpetamisõiguse
vastuses tagastatud sessiooniga. Puuduv, vigane või vale seosega vastus
peatab selle katse; seda ei kinnitata avaldamiseks valmis tulemuseks.
Pärast katkestust, varem ettevalmistatud pilti või puuduvat uut saatmisõigust
kasutatakse senist tegeliku oleku ListParts-kontrolli.

## Nõutavad kontrollid

1. SOURCE kogu salvestatud sisu loetakse ning kontrollitakse pikkus ja räsi.
2. Olemasolev andmebaasi lõpetamisfunktsioon kontrollib värskelt omanikku,
   katset, fotokohta ja sessiooni. Salvestuse primaarandmetest võetakse
   sama upload ID, objekti, versiooni ja osa 1 uusim ETag; erinev osa
   või ETag ei anna lõpetamisõigust. Õigus jääb ühekordseks.
3. Tegelik CompleteMultipartUpload ja selle vastuse range kontroll säilivad.
   Tundmatu lõpetamistulemus ei muutu automaatselt kinnitatud tulemuseks.
4. WEB kogu salvestatud sisu loetakse ning kontrollitakse pikkus ja räsi.
   Alles seejärel lubab olemasolev range ready-vastus fotot kinnitatuks lugeda.
5. Teenuse lõplik avaldamine nõuab jätkuvalt kõiki vajalikke kinnitatud pilte.
   Piltide järjestikune töö, protsessi töötlemispiir, mustand ja taastamine
   ning kasutuskonteksti kontrollid säilivad.

## Ühilduvus ja tõendid

Pakett kontrollib olemasoleva lõpetamisfunktsiooni täpset keha, omadusi ja
õigusi ning kasutatava osade metaandmevaate lepingut ainult lugemisega enne
rakenduse kirjutust ja enne commit/push'i. Paketis puudub SQL-i rakendamise
tee. SQL-lähtefailid ja sõltuvused ei muutu.

Supabase Storage v1.83.5 lähtekood on täiendav protokolli võrdlusallikas:
UploadPart kirjutab osa metaandmed enne sama ETag-i vastamist; ListParts
valib osa numbri kohta uusima kirje. Selle allika järgi ei väideta, et
Production käitab just seda versiooni. Tegelik lõpetamisõigus tugineb
üle kontrollitud olemasolevale andmebaasilepingule. Provideri erinevus või
puuduv/vigane vastus peab andma kinnitamata tulemuse, mitte leebema kontrolli.

Sihitud katsed kontrollivad päris paigaldatud AWS SDK vastuseparsimist,
ETag-i täpsust, ühe korduva päringu ärajäämist, vaikimisi ja taastamisteed,
vigaseid või kaotatud vastuseid, sessiooniseose muutumist, katkestamist ning
SOURCE/WEB täielike kontrollide säilimist. Uus build kasutab sama lõplikku
lähtepuud. Paketi proof/validation sisaldab käske, logisid ja enne/pärast
failiräsisid. Sünteetiline katse ei ole tegeliku võrgu kiiruse mõõtmine.

## Ajavõrdlus ja järgmine samm

Viimane vastu võetud JSON-katse: 10 pilti, published 55,3817 s, piltide
kinnitamine 30,6036 s, WEB lõpetamine 4,7269 s koondina. Seade ei ole
JSON-is kirjas. Arvuti kuvatõmmisel: 50,976 s ja kõik 10 pilti enne Avalda
valmis. Etappide ajad kattuvad; WEB lõpetamise kogu kulu ei ole ühe
ListParts-päringu kulu. Sekundeid ei lahutata oletuslikult kogukestusest.

Pärast Maci raportit ja sama uue commit'i Ready / Production tõendit teha
üks võrdlus võimaluse korral samade kümne fotoga. Võrrelda kogukestust,
piltide kinnitamist, WEB lõpetamist, mahtusid ning valmisolekut Avalda
hetkel. Tavakuulutuste lisamisaja ülevaatus järgneb teenuse etapile.
