Selqiro — valmis reklaampildi bänner ja pildi paigutamine, 20.12.2026

Paki uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaam-banner-20261220/uuenda.py" --publish

Reklaami koostamisel saab valida valmis reklaampildi bänneri. Ettevõtte
enda kujundatud pilt võtab kogu reklaamiala laiuse; reklaamija nimi ja
sihtdomeen jäävad pildist eraldi. Senine pildi ja tekstiga vaade säilib.
Olemasolevad mustandid taastuvad senise vorminguga. Uue mustandi
valikuks on bänner. Arvuti ja telefoni pildi paigutust saab muuta eraldi.

Algvalik näitab tervet pilti. Ala täitmisel saab pilti nihutada ja
suurendada, paigutuse kinnitada või sellest loobuda. Pildi vahetamine
alustab paigutamist uuesti. Paigutus salvestub koos mustandiga kontole;
teises seadmes jätkamiseks vajuta Salvesta mustand. Üks lai reklaampilt
võib telefonis vajada vaba ruumi, et kogu kujundus alles jääks. Kontrolli
enne salvestamist mõlemat eelvaadet ja pildile kirjutatud teksti loetavust.

See etapp koostab privaatse mustandi. Reklaami avaldamine, avaliku
bänneri klikkimine, lingi ohutuskontroll ja reklaamide ajaline vahetamine
järgnevad eraldi. Salvestamine ei käivita kampaaniat ega kuluta Energyt.

Paigaldaja lähtub paigaldatud 4c5795e versioonist. Ta nõuab puhast
main-haru ja selle uue pakiga seotud täpset GitHubi tööharu commit'i,
mille ainus vahetu eelkäija on 4c5795e. Senised paigalduse vastuvõtu
tõendid ja arenduspõhimõtted säilivad. Käivitatakse sihitud Node'i
testid, tööüleandmise kontroll ning üks värske build. Uusi sõltuvusi
ei paigaldata.

Seejärel kinnitatakse seotud Supabase'i projekti olemasolev privaatse
reklaamimustandi kataloog. Ühe tehinguga uuendatakse ainult mustandi
vormingut kontrollivat valid_fields(text) funktsiooni. Tabeleid,
kasutajate andmeid, faile ega Storage'i reegleid ei muudeta. Vanem
mustandivorming jääb toetatuks. Muudatus kinnitatakse alati eraldi
ainult lugemise päringuga; alles seejärel saadetakse sama commit main'i.

Pakett taaskasutab kontrollitud andmebaasiväljalaske käivitusmooduleid.
Viisteist moodulit on muutmata, kolme mooduli puhul asendatakse seitse
täpselt seotud edenemisteksti. Protokolli ajalooline news_verified väli
tähendab selles paketis reklaamimustandi vormingu kataloogi ja õiguste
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

Verceli sama commit'i Ready / Production ning bänneri paigutamine,
kontole salvestamine ja teisest seadmest avamine kinnitatakse päris
portaalis pärast paigaldusraporti kontrollimist. Paki automaatsed
kontrollid ei asenda Maci paigalduse ja portaali tõendeid.
