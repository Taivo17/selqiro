Selqiro teadete kujunduse jätkamine — 12.12.2026

See pakk jätkab EXTERNAL_INPUT_SYMLINK_REFUSED juures peatunud kujunduse
paigaldust. Rakenduse commit jääb samaks: 3b8b444. Pakk ei muuda varem
väljastatud paigalduspaki faile ega selle päevikut.

1. Paki ZIP Downloads-kausta. Kaust: selqiro-teadete-kujunduse-jatk-20261212.
2. Käivita Terminalis:

python3 -I -B "$HOME/Downloads/selqiro-teadete-kujunduse-jatk-20261212/jatka.py" --publish

Varasema paigalduspaki Downloads-kausta pole vaja. Selle täpsed muutmata
abifailid on jätkamispakis kaasas. Senine paigalduspäevik peab alles olema
Maci Library/Application Support/Selqiro all; seda loetakse ainult.

Jätk kontrollib peatunud käivituse täpset raportit, kohalikku main-haru
commit'il 3b8b444 ning samu lähtefaile, sõltuvusi ja keskkonnafailide
metaandmeid. 43 läbitud testi ja tööüleandmise kontroll säilivad ainult
siis, kui need tõendid ja kontrollitud sisendid kattuvad.

Värske build käivitatakse üks kord uuesti, sest eelmise eduka build'i
väljundite räside salvestamine jäi pooleli. Parandatud järelkontroll
arvestab Next.js-i faililinke ainult sama projekti kontrollitud
node_modules-kausta. Muid väliseid linke ei lubata.

Pärast kontrollide lõppu saadetakse täpselt sama rakenduse commit 3b8b444
GitHubi main-harusse. Enne saatmist peab remote main olema lähteversioonil
3c92d96; juba tehtud saatmist saab kinnitada ainult sama jätku päeviku järgi.
Uut lähtekoodi, sõltuvusi ega keskkonnaseadeid selle jätkuga ei paigaldata.
Andmebaasi, Storage'it ja teenuste seadistusi ei muudeta.

Jätkul on eraldi privaatne päevik. Kordus kasutab juba kontrollitud build'i
ainult muutmata sisendite ja väljundite korral; ebaselget push'i ei korrata
automaatselt. Kasutaja faile ei nullita ega kustutata.

Lõpus kuvatakse SAADA SEE FAIL: ja uue privaatse JSON-raporti täpne asukoht.
Finder märgib sama faili. Saada see raport; kui seda ei loodud, saada STOP-rida.
Seejärel kinnitatakse commit'i 3b8b444 Ready / Production ning pisipiltide,
galerii ja salvestusnuppude tegelik kasutus.
