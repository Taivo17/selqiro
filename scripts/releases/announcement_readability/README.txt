Selqiro teadete loetavus — 13.12.2026

1. Paki ZIP Downloads-kausta. Kaust: selqiro-teadete-loetavus-20261213.
2. Käivita tavapärases Selqiro terminalis:

python3 -I -B "$HOME/Downloads/selqiro-teadete-loetavus-20261213/uuenda.py" --publish

Pakett kasutab olemasolevat projekti ~/selqiro ja main-haru. Ta kontrollib
muutmata lähteversiooni 3b8b444, võtab GitHubi tööharult täpselt pakki seotud
commit'i ning kontrollib selle eelkäijat ja kogu failipuud. Kohalik main liigub
sellele commit'ile enne sihitud teste, tööüleandmise kontrolli ja värsket build'i.
Pärast kontrolle saadetakse täpselt sama commit GitHubi main-harusse.

Teated saavad töö sinisest eristuva roosaka tunnusvärvi. Pikk teade avaneb
valikuga „Näita kogu teksti”; lühike teade on kohe nähtav. Pildi lisamise ajal
näidatakse käimasolevat toimingut. Päriselt kinnitamata vastuse kontroll säilib.

Build'i väljundikontroll tunneb ära Next.js-i suhtelised sõltuvuslingid
.next/node_modules all. Lubatud on ainult viited sama projekti räsiga kontrollitud
node_modules-kausta; teisi väliseid linke ei järgita ega lubata.

Andmebaasi, Storage'it, paroole, olemasolevaid keskkonnaseadeid ja sõltuvusi
see paigaldaja ei muuda. Varasemaid teadete pakke pole käivitamiseks vaja.

Kui kontroll peatub, jääb senine Production kasutusse. Kohalik kood võib siis
juba olla uuel commit'il; kasutaja faile ei nullita ega kustutata. Sama käsu
kordamine kasutab ainult selle täpse paketi päevikut. Läbitud testid ja build
säilivad, kui lähtekood, sõltuvused, keskkonnafailide metaandmed ja build'i
väljundid on samad. Ebaselget build'i ega GitHubi saatmist ei korrata automaatselt.

Lõpus kuvatakse SAADA SEE FAIL: ja uue privaatse JSON-raporti täpne asukoht.
Finder märgib selle faili. Saada raport; kui seda ei loodud, saada STOP-rida.
Uue commit'i Ready / Production ning teate teksti ja piltide tegelik käitumine
kontrollitakse Verceli paigalduse järel. Seda tööharu PR-i enne eraldi ei ühendata.
