Selqiro — reklaami kontrolli nupud ja otsus, 21.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaami-kontrolli-nupud-20261221/uuenda.py" --publish

Parandus teeb reklaami kontrolli saatmise ja sisu heakskiitmise nuppude teksti
nähtavaks ka siis, kui nupp on ajutiselt mitteaktiivne. Korras reklaami saab
heaks kiita ilma põhjenduseta. Parandamiseks saatmisel peab ülevaataja
kirjutama, mida reklaamija peaks muutma. See 10–1000 tähemärgi pikkune
põhjendus on reklaamijale nähtav. Heakskiit nõuab, et kontrolli saadetud
versiooni pilt oleks laaditud ja reklaami sisu üle vaadatud.

Kui reklaami olek on juba „Kontrollimisel”, on kontrolli saatmine õnnestunud.
Seda reklaami ei ole vaja uuesti saata. Ava haldurina reklaam ülevaatuseks,
vaata salvestatud sisu üle ja vali sobiv otsus. Korras sisu puhul vajuta
„Kiida sisu heaks”. Kui midagi vajab muutmist, kirjuta põhjendus ning vali
„Saada parandamiseks”. Sisu heakskiit ei avalda reklaami ega alusta tasulist
reklaamiperioodi. Varasemad salvestatud otsused ja põhjendused säilivad.

Paigaldaja lähtub paigaldatud 850fd29 versioonist. Ta nõuab puhast main-haru
ning selle uue pakiga seotud täpset GitHubi tööharu commit'i, mille ainus
vahetu eelkäija on 850fd29. Lähtekoodide ja indexi kontrolli järel tuuakse
sama commit kohalikku ~/selqiro projekti. Käivitatakse olemasolevad
reklaami ülevaatuse, kujunduse ja esituse testid, tööüleandmise kontroll
ning üks värske build. Uusi sõltuvusi ei paigaldata.

Seejärel kontrollitakse seotud Supabase'i projekti paigaldatud reklaami
ülevaatuse kataloogi. Ühe tehinguga muudetakse olemasoleva otsuse funktsiooni
ja üht ülevaatuse tabeli kontrolltingimust nii, et heakskiit ei vajaks
põhjendust. Parandamiseks saatmisel jääb põhjendus kohustuslikuks.
Mustandi versiooni, ülevaataja õiguste ja korduspäringute kontrollid säilivad.
Uusi tabeleid, kasutajaid ega administraatoreid ei lisata. Seniseid mustandi
ja meedia funktsioone ning Storage'i reegleid ei muudeta. Kasutajate faile
ega sisu paigaldaja ei kustuta ega kirjuta ümber.

Andmebaasimuudatus kinnitatakse alati eraldi ainult lugemise päringuga;
alles seejärel saadetakse sama commit main'i. Varasemat reklaami kontrolli
paigalduspakki ega selle andmebaasiosa ei ole vaja uuesti käivitada.

Pakk taaskasutab kontrollitud andmebaasiväljalaske käivitusmooduleid.
Viisteist moodulit on muutmata, kolme mooduli puhul asendatakse seitse
täpselt seotud edenemisteksti. Protokolli ajalooline news_verified väli
tähendab selles paketis reklaami ülevaatuse kataloogi ja õiguste kinnitust.
Valideerimise, protsessi-, päeviku- ja kirjutuskaitsed säilivad. Kõik
pakifailid ning SQL-failid on manifesti ja lepinguga räsipõhiselt seotud.

Olemasolevad failid, paketid ja päevikud säilivad. Lähteversiooni,
tööpuu, sõltuvuste, protsessi või andmebaasi ebaselge seisu korral
paigaldaja peatub. Andmebaasi kirjutust tehakse maksimaalselt üks kord;
ebaselge vastuse järel saab seis kinnituse ainult eraldi lugemisega.
Uut build'i ega ebaselge tulemusega push'i ei korrata automaatselt.

Lõpetatud käsu kordamine tagastab sama lõpetatud jooksu raporti; uut
paigaldust, build'i, andmebaasi kirjutust ega push'i siis ei käivitata.
Käsu lõpus näidatakse täpselt SAADA SEE FAIL: real nimetatud uut
JSON-faili ja valitakse see Finderis. Saada raport vestlusse.
Kui raportit ei teki, saada kuvatud STOP-rida. Raportitõrke korral
säilib senine päevik; võimalik varasem seis märgitakse raporti juures.

Verceli sama commit'i Ready / Production ning nuppude tegelik kuvamine
arvutis ja telefonis kinnitatakse pärast raporti kontrollimist. Ülevaatuse
otsuse salvestamine ja reklaamijale jõudmine tuleb samuti päriselt kontrollida.
Automaatkontrollid ei tõenda iseenesest tegeliku seadme vaadet.
