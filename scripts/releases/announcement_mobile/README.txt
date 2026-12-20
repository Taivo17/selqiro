Selqiro — Minu teadete telefonivaate parandus, 20.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-teated-telefon-20261220/uuenda.py" --publish

Minu ala teadete paigutus kohandatakse telefoniekraanile. Teate sisu ja
toimingud saavad väikesel ekraanil oma ruumi ning arvutivaade säilib.
Teate salvestamise, muutmise, kustutamise ja profiili õiguste loogika säilib.

See on kasutajaliidese parandus. Pakis ei ole andmebaasi ega Storage'i
paigaldussammu. Paigaldaja ei paigalda uusi sõltuvusi. Varasema reklaami
serverimustandi pakki ei ole selle paranduse jaoks vaja uuesti käivitada.

Paigaldaja lähtub paigaldatud 6f6c090 versioonist. Ta nõuab puhast main-haru
ning selle uue pakiga seotud täpset GitHubi tööharu commit'i, mille ainus
vahetu eelkäija on 6f6c090. Lähtekoodide ja indexi kontrolli järel tuuakse
sama commit kohalikku ~/selqiro projekti. Käivitatakse olemasolevad
teadete halduse ja teksti avamise testid, tööüleandmise kontroll ning üks
värske build. Build'i väljundis kontrollitakse Minu ala, teate lisamise
ja muutmise ning avaliku profiili lehti. Alles kinnitatud kontrollide järel
saadetakse sama commit main'i ja kontrollitakse remote'i tulemust.

Pakk kasutab varasema kontrollitud kasutajaliidese paketi kaitsemehhanisme.
Kolmteist käivitusmoodulit on muutmata; kahe mooduli väljundis on ainult
neli täpselt kontrollitud edenemisteksti asendust. Laaditavad moodulid ja
juhend on manifestis räsiga seotud; käivitaja kontrollib manifesti enne
moodulite laadimist. Uus manifestitunnus eraldab selle jooksu päeviku
varasematest väljalasetest.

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

Verceli sama commit'i Ready / Production ning Minu teadete teksti ja
nuppude paigutus päris telefonis kinnitatakse pärast raporti kontrollimist.
Automaatkontrollid ei tõenda iseenesest tegeliku telefoni paigutust.
