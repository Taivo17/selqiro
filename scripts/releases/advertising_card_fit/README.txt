Selqiro — pildi ja tekstiga reklaami pildi sobitamine, 22.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaami-pildi-sobitamine-20261222/uuenda.py" --publish

Reklaami koostamisel saab nüüd ka valikus „Pilt ja tekst” sobitada pilti
arvuti- ja telefonivaate jaoks eraldi. „Kogu pilt” näitab tervet pilti.
„Täida raam” täidab pildiala ning võimaldab nähtavat osa nihutada ja
suurendada. Kummagi vaate muudatus rakendatakse eraldi. Eelvaade näitab
valitud sobitamist nii reklaamijale kui ka ülevaatajale.

Kui lisad eraldi telefonipildi, sobitatakse telefonivaates seda pilti.
Muidu kasutatakse sama põhipilti. „Rakenda” võtab sobitamise mustandis
kasutusele; mustandi serverisse salvestamiseks kasuta salvestamisnuppu.
Pildi sobitamise muutmine on reklaami sisu muudatus ning vajab pärast
salvestamist uut ülevaatusele saatmist. Varasemat heakskiitu ei kanta
muudetud versioonile üle.

See on kasutajaliidese parandus olemasolevate salvestusväljadega. Pakis
ei ole andmebaasi ega Storage'i paigaldussammu ega sõltuvuste paigaldajat.
Varasema ülevaatuse paranduse pakki ei ole vaja uuesti käivitada.

Paigaldaja lähtub paigaldatud 11fb9cf versioonist. Ta nõuab puhast main-haru
ning selle uue pakiga seotud täpset GitHubi tööharu commit'i, mille ainus
vahetu eelkäija on 11fb9cf. Lähtekoodide ja indexi kontrolli järel tuuakse
sama commit kohalikku ~/selqiro projekti. Käivitatakse pildi sobitamise,
mustandi salvestamise ja ülevaatuse fikseeritud testid, tööüleandmise
kontroll ning üks värske build. Build'i väljundis kontrollitakse Minu ala,
reklaami koostamise ja reklaami ülevaatuse lehti. Alles kinnitatud
kontrollide järel saadetakse sama commit main'i ja kontrollitakse remote'i
tulemust.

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
