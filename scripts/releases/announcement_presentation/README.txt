Selqiro teadete vaade — 12.12.2026

1. Paki ZIP Downloads-kausta. Kaust: selqiro-teadete-kujundus-20261212.
2. Käivita Terminalis:

python3 -I -B "$HOME/Downloads/selqiro-teadete-kujundus-20261212/uuenda.py" --publish

Pakett kasutab olemasolevat projekti ~/selqiro ja main-haru. Ta kontrollib
muutmata lähteversiooni 3c92d96, võtab GitHubi tööharult täpselt pakki seotud
commit'i ning kontrollib selle eelkäijat ja kogu failipuud. Kohalik main liigub
sellele commit'ile enne sihitud teste, tööüleandmise kontrolli ja värsket build'i.
Pärast kontrolle saadetakse täpselt sama commit GitHubi main-harusse.

Andmebaasi, Storage'it, paroole, olemasolevaid keskkonnaseadeid ja sõltuvusi
see paigaldaja ei muuda. Varasemaid teadete pakke pole käivitamiseks vaja.

Kui kontroll peatub, jääb senine Production kasutusse. Kohalik kood võib siis
juba olla uuel commit'il; kasutaja faile ei nullita ega kustutata. Sama käsu
kordamine kasutab ainult selle täpse paketi päevikut. Läbitud testid ja build
säilivad, kui lähtekood, sõltuvused, keskkonnafailide metaandmed ja build'i
väljundid on samad. Ebaselget GitHubi saatmist ei korrata automaatselt.

Lõpus kuvatakse SAADA SEE FAIL: ja uue privaatse JSON-raporti täpne asukoht.
Finder märgib selle faili. Saada raport; kui seda ei loodud, saada STOP-rida.
Uue commit'i Ready / Production ning pisipiltide, galerii ja nuppude tegelik
käitumine kontrollitakse Verceli paigalduse järel.
