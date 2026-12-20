Selqiro — reklaamimustand kontole ja kohalik sihtala, 20.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaam-serverisse-20261220/uuenda.py" --publish

Minu ala reklaamimustand saab kontole salvestamise ja teisest seadmest
avamise aluse. Reklaami näitamise lehe valik ei piira reklaami teemat.
Üleriigilise sihtala kõrval saab valida linna või asula ning 10, 25 või
50 km raadiuse. Valitud riik jääb sihtala piiriks. Pilt ja mustandi sisu
on privaatsed. Server kontrollib konto, aktiivse profiili ja salvestatava
versiooni vastavust; teises aknas muudetud mustandit ei kirjutata üle.

Olemasolev selles brauseris salvestatud mustand säilib. Portaali juhiste
järgi saab jätkata selle muutmist ja salvestada selle kontole. Erinev
serveris olev versioon nõuab teadlikku valikut; automaatset ülekirjutust
ei toimu. Enne akna või seadme vahetamist salvesta tehtud muudatused.

See etapp ei avalda reklaami külastajatele ega käivita kampaaniat.
Google Web Risk, sisemine AI-kontroll, reklaamide ajaline vahetamine,
tellimuse ostmine ja maksed on edasised etapid. Energia ostu ega kulu
ei teki. Olemasolev esiletõstetud rida jääb käsitsi keritavaks.

Paigaldaja lähtub paigaldatud ca488b7 versioonist. Ta nõuab puhast
main-haru ja selle uue pakiga seotud täpset GitHubi tööharu commit'i,
mille ainus vahetu eelkäija on ca488b7. Kaasas on senised kinnitatud
reklaami arenduspõhimõtted. Lähtekoodide, indexi ja protsesside kontrolli
järgneb sama commit'i toomine kohalikku ~/selqiro projekti. Käivitatakse
sihtotstarbelised Node'i testid, tööüleandmise kontroll ning üks värske
build. Uusi sõltuvusi ei paigaldata.

Seejärel kontrollitakse olemasoleva seotud Supabase'i projekti
andmebaasi lähteolukorda. Uus privaatne reklaamimustandi osa lisatakse
ühe tehinguga. Andmebaasi muudatus ei loo ega avalda reklaame ning
ei kirjuta kasutajate olemasolevat sisu ümber. Salvestatud muudatus
kinnitatakse alati eraldi ainult lugemise päringuga. Alles kontrollide,
värske build'i ja andmebaasi kinnituse järel saadetakse sama commit main'i.

Pakett taaskasutab kontrollitud andmebaasiväljalaske käivitusmooduleid.
Viisteist moodulit on muutmata, kolme mooduli puhul asendatakse seitse
täpselt seotud edenemisteksti. Protokolli ajalooline news_verified väli
tähendab selles paketis uue reklaamimustandi kataloogi ja õiguste
kinnitust. Valideerimise, protsessi-, päeviku- ja kirjutuskaitsed säilivad.
Kõik pakifailid ning SQL-failid on manifesti ja lepinguga räsipõhiselt seotud.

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

Verceli sama commit'i Ready / Production ning kontole salvestamine,
teises seadmes avamine, omanikueraldus, kohalik sihtala ja privaatsed
pildid kinnitatakse päris portaalis pärast paigaldusraporti kontrollimist.
Paki automaatsed kontrollid ei asenda Maci paigalduse ja portaali tõendeid.
