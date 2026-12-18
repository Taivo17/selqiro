Selqiro — esiletõstetud pakkumiste kujundus, 18.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-esiletostetud-kujundus-20261218/uuenda.py" --publish

Esiletõstetud rida saab pakkumise liigile vastava selgema tausta:
Kuulutused kollase, Teenused türkiissinise ja Töö sinise. Esiletõstetud
kaardid saavad õrna liigitooni ning pika tekstimärgise asemel ühe väikese
kuldse tähe nurgas. Sama täht eristab esiletõstetud pakkumist tavaloendis.
Esiletõstmise tähendus jääb abitehnoloogiale loetavaks.

Paigaldaja lähtub juba paigaldatud 5f94056 versioonist. Ta nõuab puhast
main-haru ja selle uue pakiga seotud täpset GitHubi tööharu commit'i.
Lähtekoodide ja indexi kontrolli järel tuuakse sama commit kohalikku
~/selqiro projekti. Käivitatakse olemasolevad esiletõstmise ja tagasituleku
testid, tööüleandmise kontroll ning üks värske build. Pärast nende
kinnitamist saadetakse sama commit main'i.

Muudatus puudutab ainult kujundust. Paigaldaja ei kirjuta andmebaasi,
ei muuda API-sid ega õigusi ja ei lisa sõltuvusi. Esiletõstmise
tasuta TEST-juhtimine, valitud perioodid, päringud, filtrid, järjekord
ning kerimine jätkavad olemasolevat toimimist.

Pakk kasutab varasema kontrollitud kasutajaliidese paketi kaitsemehhanisme.
Kolmteist käivitusmoodulit on muutmata; kahe mooduli väljundis on ainult
neli täpselt kontrollitud edenemisteksti asendust. Laaditavad moodulid ja
juhend on manifestis räsiga seotud; käivitaja kontrollib manifesti enne
moodulite laadimist.
Uus manifestitunnus eraldab selle jooksu päeviku varasematest väljalasetest.

Olemasolevad failid ja päevikud säilivad. Lähteversiooni, tööpuu,
sõltuvuste või protsessi ebaselge seisu korral paigaldaja peatub.
Kontrollid ja build seotakse samade lähtekoodide, indexi, Node'i,
sõltuvuste ja keskkonnafailide metaandmetega. Valmis build'i väljundit
kontrollitakse uuesti enne main'i saatmist. Uut build'i ega ebaselge
tulemusega push'i ei korrata automaatselt.

Lõpetatud käsu kordamine tagastab sama lõpetatud jooksu raporti; uut
paigaldust, build'i ega push'i siis ei käivitata. Käsu lõpus näidatakse
täpselt SAADA SEE FAIL: real nimetatud uut JSON-faili ja valitakse see
Finderis. Saada raport vestlusse. Kui raportit ei teki, saada kuvatud
STOP-rida. Raportitõrke korral säilib senine päevik.

Verceli sama commit'i Ready / Production ning uute toonide, kuldse tähe,
kerimise ja detailist tagasituleku tegelik toimimine arvutis ja telefonis
kinnitatakse pärast raporti kontrollimist.
