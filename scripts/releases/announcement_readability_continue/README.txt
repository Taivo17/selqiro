Selqiro teadete loetavuse jätkamine — 13.12.2026

See pakk jätkab LOCAL_ERROR juures peatunud loetavuse paigaldust.
Rakenduse commit jääb samaks: a95f83b. Läbitud 78 testi ja tööüleandmise
kontroll säilivad. Eelmise build'i lõpptulemus jäi raportisse salvestamata;
selle õnnestumist ega varasema protsessi lõpetamist ei eeldata.

1. Paki ZIP Downloads-kausta. Kaust: selqiro-teadete-loetavuse-jatk-20261213.
2. Käivita tavapärases Selqiro terminalis:

python3 -I -B "$HOME/Downloads/selqiro-teadete-loetavuse-jatk-20261213/jatka.py" --publish

Varasema paigalduspaki Downloads-kausta pole vaja. Selle täpsed muutmata
abifailid on jätkamispakis kaasas. Senine paigalduspäevik peab alles olema
Maci Library/Application Support/Selqiro all; seda loetakse ainult.

Jätk kontrollib peatunud käivituse täpset raportit, kohalikku main-haru
commit'il a95f83b, puhast tööpuud/indexit, kinnitatud GitHubi sihtkohta ning
samu lähtefaile, Node'i, sõltuvusi ja keskkonnafailide metaandmeid. Läbitud
78 testi kasutatakse ainult nende muutmata tõendite ja sisendite korral.

Enne build'i kontrollitakse, kas selles projektis töötab mõni Node'i või
muu JavaScripti protsess. Kontroll ei saada neile lõpetamiskäsku ning ei
kasuta vana raporti PID-i protsessi sulgemiseks. Kui projektis töötab
veel arendusserver või eelmine build, peatub käsk ja väljastab raporti.

Järgneb üks uus build. Selle käivitaja salvestab eraldi käsu tulemuse,
piiratud väljundite räsid, protsessi lõpetamise kontrolli ning vea korral
ohutu veakoodi/erindiklassi. Salajasi keskkonnaväärtusi, käsuridasid ega
tooreid väljundeid raportisse ei lisata. Build'i faililinkide kontroll
lubab ainult selle projekti kontrollitud node_modules-kausta sihtivaid
sõltuvuslinke. Ebaselget uut build'i ei korrata automaatselt.

Pärast kinnitatud build'i ja muutmata sisendite järelkontrolli saadetakse
täpselt sama rakenduse commit a95f83b GitHubi main-harusse. Enne saatmist
peab remote main olema lähteversioonil 3b8b444; juba tehtud saatmist saab
kinnitada sama jätku päeviku ja eraldi GitHubi lugemise järgi.

Uut lähtekoodi, sõltuvusi ega keskkonnaseadeid selle jätkuga ei paigaldata.
Andmebaasi, Storage'it ja teenuste seadistusi ei muudeta. Varem väljastatud
ZIP-e, päevikuid ega raportikoopiaid ei kirjutata ümber. Kasutaja faile
ei nullita ega kustutata. Jätkul on eraldi privaatne päevik.

Lõpus kuvatakse SAADA SEE FAIL: ja uue privaatse JSON-raporti täpne asukoht.
Finder märgib sama faili. Saada see raport; kui seda ei loodud, saada STOP-rida.
Seejärel kinnitatakse commit'i a95f83b Ready / Production ning eristuva
teadete tausta, kogu teksti avamise ja fotode edenemisteate tegelik kasutus.
