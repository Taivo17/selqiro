# Selqiro — avaldamise seisu lugemise parandus

**752e7dd** tegelik paigaldusraport ja sama commit’i **Ready / Production** on vastu võetud. Viimane logilugemine õnnestus. Praegune töö parandab olukorda, kus Garaaz konto uue kuulutuse avamisel jääb ette varasema avaldamise „Kontrolli tulemust”.

## Üks uus käsk

Laadi alla ja paki Downloads-kausta lahti **selqiro-avaldamise-seisu-parandus-20261206.zip**. Käivita Maci terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avaldamise-seisu-parandus-20261206/uuenda.py" --publish
```

See pakett sisaldab rakenduse ja andmebaasi seisu lugemise parandust. Käivitaja kontrollib kõigepealt täpset 752e7dd lähtealust, indeksit, main-haru, origin’i ja olemasolevaid sõltuvusi. Seejärel paigaldab ta üle vaadatud failid, käivitab sihitud katsed ja tööüleandmise kontrolli ning teeb ühe värske tootmisbuild’i. Pärast nende õnnestumist rakendab ta ühe kontrollitud SQL-tehingu, kontrollib selle tulemust ning teeb commit’i ja tavalise push’i.

SQL-tehing muudab kahe olemasoleva funktsiooni seisu lugemise teostust ning lisab ühe privaatse abifunktsiooni. Kuulutuste andmeid, kontosid, pilte, kvoote ja brauseri mustandeid ei kirjutata selle tehinguga ümber. Olemasolevat ühendust kasutatakse edasi; uut sisselogimist ega teenuse seadistamist ei ole selle sammu jaoks ette nähtud.

Saada terminali **SAADA SEE FAIL** real näidatud JSON-raport. See kinnitab tegeliku SQL-tulemuse, testid, build’i ning loodud commit’i ja push’i. Seejärel tuleb kontrollida just selle uue commit’i **Ready / Production** seisu.

## Kui käsk peatub

Saada sama jooksu raport või raporti puudumisel STOP-rida. Uut SQL-katset automaatselt ei tehta. Kui päringu vastus jääb teadmata, saab sama paketi eraldi `--verify-only` tee lugeda ainult ette määratud andmebaasifunktsioonide seisu. See ei muuda lähtekoodi, ei tee build’i ega commit/push’i. Selle käsu vajadus otsustatakse raporti järgi; seda ei ole vaja tavapärase paigalduse järel käivitada.

## Esimene telefoni kontroll pärast juurutust

1. Ava samas Chrome’is Garaaz konto kuulutuse lisamine.
2. Oota automaatse kontrolli vastus ära. Kui eelmine avaldamine on kinnitatud, peab avanema selle kinnitus koos nupuga **Lisa järgmine kuulutus**.
3. Vajuta **Lisa järgmine kuulutus** ja kontrolli, et saad uue kuulutuse vormi avada.

Selle ummiku kontrollimiseks ei ole vaja uut kuulutust avaldada ega kümmet fotot uuesti lisada. Kui tõrge jääb alles, saada selle vaade või kopeeritud tõrkeinfo. Mustandit ega brauseri andmeid selleks ei kustutata.

Järgmise tavapärase kasutuse käigus kontrollitakse mustandi taastumist, piltide saatmist ja avaldamise kinnitust. Teenuste ning töö voogude ühtlustamine järgneb tavakuulutuse vastuvõtule. Uus pakett ei ole enne tegelikku paigaldusraportit ja telefoni järelkontrolli tootmises kinnitatud parandus.

Põhjused, kontrollid ja nende piirid on kirjas failis `docs/architecture/publication-status-read-20261206.md`.
