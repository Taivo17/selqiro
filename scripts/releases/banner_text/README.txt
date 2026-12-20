Selqiro — valmis reklaampilt ilma lisatekstita, 20.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaampilt-ilma-lisatekstita-20261220/uuenda.py" --publish

Valiku „Valmis reklaampilt” all kuvatakse sinu kujundatud pilti ning selle
all reklaami märgistust, avaldajat ja sihtlehe domeeni. Eraldi pealkirja ega
kirjeldust pildi all ei kuvata arvuti- ega telefonivaates. Lühike pildikirjeldus
jääb ekraanilugejale. Valikus „Pilt ja tekst” on pealkiri ja kirjeldus nähtavad.
Varem sisestatud tekstid säilivad ka kujunduste vahel vahetades.

See on kasutajaliidese parandus. Pakis ei ole andmebaasi ega Storage'i
paigaldussammu. Paigaldaja ei paigalda uusi sõltuvusi. Varasema reklaami
serverimustandi ega bänneri pakki ei ole selle paranduse jaoks vaja uuesti käivitada.

Paigaldaja lähtub paigaldatud 8654bc3 versioonist. Ta nõuab puhast main-haru
ning selle uue pakiga seotud täpset GitHubi tööharu commit'i, mille ainus
vahetu eelkäija on 8654bc3. Lähtekoodide ja indexi kontrolli järel tuuakse
sama commit kohalikku ~/selqiro projekti. Käivitatakse olemasolevad
reklaami kujunduse ja esituse testid, tööüleandmise kontroll ning üks värske
build. Build'i väljundis kontrollitakse Minu ala ja reklaami koostamise lehti.
Alles kinnitatud kontrollide järel saadetakse sama commit main'i ja
kontrollitakse remote'i tulemust.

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

Verceli sama commit'i Ready / Production ning mõlema reklaamikujunduse
arvuti- ja telefonivaade kinnitatakse pärast raporti kontrollimist.
Automaatkontrollid ei tõenda iseenesest tegeliku seadme vaadet.
