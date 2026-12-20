Selqiro — reklaamimustand ja privaatne eelvaade, 20.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaami-mustand-20261220/uuenda.py" --publish

Minu alasse lisandub reklaamimustand. Sisestada saab reklaamija nime,
pealkirja, kirjelduse, HTTPS-sihtlingi, riigi ja soovitud portaali osa.
Lisada saab ühe pildi ning vaadata arvuti ja telefoni eelvaadet.
Salvesta mustand salvestab sisu ainult samasse brauserisse. Teise seadmesse
mustand ei sünkroniseeru. Konto ja aktiivse profiili kontekstid on eraldatud.

See etapp ei avalda reklaami külastajatele ega käivita kampaaniat.
Esiletõstmise hinnastuse varasem lähtekood tuleb versiooniga kaasa, kuid
tootmise müügivärav jääb suletuks. Energia ostu, makset ega arvet ei teki.
Paigaldaja ei kirjuta andmebaasi ega paigalda uusi sõltuvusi.

Paigaldaja lähtub paigaldatud a88ae1c versioonist. Ta nõuab puhast main-haru
ja selle uue pakiga seotud täpset GitHubi tööharu commit'i, mille ainus
vahetu eelkäija on a88ae1c. Lähtekoodide ja indexi kontrolli järel tuuakse
sama commit kohalikku ~/selqiro projekti. Käivitatakse reklaamimustandi,
omanikuvahetuse, salvestuse, olemasolevate mustandite ja suletud hinnastuse
testid, tööüleandmise kontroll ning üks värske build. Uus reklaamimustandi
leht kuulub build'i väljundi kontrolli. Alles nende kinnitamise järel
saadetakse sama commit main'i.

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

Verceli sama commit'i Ready / Production ning reklaamimustandi,
brauserisse salvestuse, konto eraldatuse ja eelvaate tegelik kasutus
arvutis ja telefonis kinnitatakse pärast raporti kontrollimist.
Paketi kontroll ei tähenda reklaami avaldamist ega tasulise müügi avamist.
