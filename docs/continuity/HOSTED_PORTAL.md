# Selqiro — paigaldatud esiletõstmine ja kaartide kujundus

Seis: 18.12.2026 Europe/Tallinn. Paigaldatud Production ning värskelt loetud
remote main on **5f94056**. Uus tööharu on
`work/esiletostetud-kujundus-20261218`.

## Tegelikult paigaldatud alus

Commit: `5f940563d2bb66b98994ce0d608fcb1152060c31`.
Puu: `4633ead21441a8682aa9299c8ffbf60af72f8de6`.

Kasutaja Maci raport lõppes 18.12.2026 kell 20.52.24 Eesti aja järgi. See kinnitab
129/129 testi, üleandmiskontrolli, sama sisendiga värsket Next.js 16.4.6 build'i,
üht andmebaasikirjutust, eraldi ainult lugemisega kinnitust ning sama commit'i
kontrollitud main-pushi. Raport ja manifest võrreldi väljastatud pakiga.

Kasutaja Verceli pildil on sama **5f94056 Ready / Production**. Arvutipildid
näitavad kuulutuse ja teenuse tasuta TEST-esiletõstmise õnnestumist ning kõigi
kolme pakkumisliigi esiletõstetud ridu. Minu alas on nähtav lõpuaeg ja lõpetamise
nupp. Lõpetamistehingut ega telefoni haldusvoogu ei omistata nendele piltidele.
Minimeeritud vastuvõtt: `featured-management-accepted-20261218.json`.

Raporti enda Verceli/brauseri väljad on NOT_CHECKED; pilditõend on eraldi.
Varasemad f60de21, kompaktse otsingu ning uudiste vastuvõtud säilivad oma
ajaloolistes tõendifailides. Varasemaid paigaldus- ega jätkamiskäske ei korrata.

## Heaks kiidetud järgmine muudatus

Kasutaja kinnitas esiletõstmise visuaalse täpsustuse: keritavale reale tugevam
hele rubriigitoon, esiletõstetud kaartidele õrn toon ja selgem peen piirjoon ning
pika kaarditeksti asemele väike kuldne tärn paremas ülanurgas. Rea pealkiri jääb
tekstiks, selle ette lisandub sama tärn. Kaardimärk säilitab lokaliseeritud
ligipääsetava nimetuse. Täpne kujundusleping: `docs/featured-visuals.md`.

Olemasolev serveris kontrollitud esiletõstmise õigus, sobivus, järjestus,
kehtivusaeg, native-kerimine ja Minu ala tekstiga tegevused säilivad. Uus
kujundus ei lisa hinnastamist, Energy kasutust, administraatoreid ega aktiveeri
pakkumisi. Vaba TEST-juhtimise õigus jääb senisele olemasolevale aktiivsele
administraatorile tema enda aktiivse profiili pakkumise juures.

## Uus paigaldus

Pakk: `selqiro-esiletostetud-kujundus-20261218.zip`.
Koostaja: `scripts/releases/featured_visual/package.py`.
Käivitamine: paki README `uuenda.py --publish` käsk kasutaja Macis.

See on täpselt seotud koodiuuendus paigaldatud 5f94056 lähte pealt. Senine
paigaldaja kontrollib puhast lähtekoodi, manifesti, testide/üleandmise/build'i
sisendite samasust ja täpset push'i. Andmebaasipäringuid selles pakis pole.
Algne päevik säilib ning uus privaatne raport kopeeritakse unikaalse nimega
Downloads kausta ja tuuakse Finderis esile.

Uue kujunduse kohalikud testid, build ja tegelike komponentidega sünteetiline
brauserikatse seotakse eraldi lähtekoodiräsidega. Uus Maci raport, sama commit'i
Verceli Ready / Production ning kasutaja arvuti/telefoni vaade kinnitavad alles
selle uue versiooni tegeliku paigalduse. Vana 5f94056 pilditõend seda ei asenda.
