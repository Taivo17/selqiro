Selqiro — reklaami kontrolli saatmine ja ülevaatus, 20.12.2026

Paki uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaami-kontroll-20261220/uuenda.py" --publish

See uuendus seob reklaami ülevaatuse konto alla salvestatud konkreetse
versiooniga. Reklaamija saab valmis mustandi kontrolli saata ja näeb selle
olekut koos ülevaataja põhjendusega. Administraator saab reklaami vaadata
ning kinnitada või parandamiseks tagasi saata. Muudetud reklaam vajab uut
kontrolli. Säilivad senine privaatne salvestamine, bänneri ja kaardi valik
ning arvuti ja telefoni pildi eraldi paigutus.

Ülevaatuse kinnitamine ei avalda reklaami ega käivita tasulist kampaaniat.
Google Web Risk ja AI ei ole selle etapiga automaatselt ühendatud.
Sihtlingi vormingu kontroll ei kinnita veebilehe ohutust. Avaliku reklaami
näitamine, maksed ja automaatsete kontrollide ühendamine järgnevad eraldi.

Paigaldaja lähtub paigaldatud deb7820 versioonist. Ta nõuab puhast
main-haru ja selle uue pakiga seotud täpset GitHubi tööharu commit'i,
mille ainus vahetu eelkäija on deb7820. Senised paigalduse vastuvõtu
tõendid ja arenduspõhimõtted säilivad. Käivitatakse sihitud Node'i
testid, tööüleandmise kontroll ning üks värske build. Uusi sõltuvusi
ei paigaldata.

Seejärel kinnitatakse seotud Supabase'i projekti olemasolev privaatsete
reklaamimustandite kataloog. Ühe tehinguga lisatakse privaatne ülevaatuse skeem, tabelid ja ainult
serverile lubatud toimingud. Ülevaatus seotakse salvestatud reklaami
versiooniga; ülevaataja õigused piiratakse olemasolevate aktiivsete
administraatoritega. Seniseid mustandi ja meedia funktsioone ning Storage
reegleid ei muudeta. Kasutajate faile ega sisu paigaldaja ei kustuta. Muudatus kinnitatakse alati eraldi ainult
lugemise päringuga; alles seejärel saadetakse sama commit main'i.

Pakett taaskasutab kontrollitud andmebaasiväljalaske käivitusmooduleid.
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

Verceli sama commit'i Ready / Production ning kontrolli saatmine ja
ülevaatamine kinnitatakse päris portaalis pärast paigaldusraporti
kontrollimist. Paki automaatsed kontrollid ei asenda Maci paigalduse ja
portaali tõendeid.
