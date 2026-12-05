# Selqiro — kerimisel nähtavate piltide laadimise parandus

Seis: 05.12.2026 Europe/Tallinn. Eelmine kuulutuste kiiruseparandus on vastu võetud: `c6d79dc` on kasutaja kuvatõmmisel Ready / Production ning esimesed kaardid avanevad tema hinnangul 2–3 sekundiga. Seda varasemat paigaldajat ei korrata.

## Üks uus käsk

Laadi alla `selqiro-kerimise-piltide-parandus-20261205.zip`, paki see Downloads-kaustas lahti ja käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kerimise-piltide-parandus-20261205/uuenda.py" --publish
```

Uuendaja kasutab projekti `/Users/taivo/selqiro`. Enne kirjutusi kontrollib see tegelikku haru, HEAD-i, tööpuud, indeksit, kinnitatud remote’i, lähtefaile ja olemasolevaid sõltuvusi. Seejärel rakendab seotud kliendiparanduse ja dokumentatsiooni, käivitab piltide sihitud kontrolli, üleandmise kooskõlakontrolli ning ühe värske build’i, teeb täpselt selle muudatuse commit’i ja push’i. Uuendaja ei otsi Supabase’i haldusligipääsu ega sisalda SQL-i või Storage’i haldustoiminguid. Rakenduse build kasutab olemasolevaid seadistusi nagu tavaliselt.

## Saada sama käivituse raport

Lõpus prinditakse `SAADA SEE FAIL: <täpne absoluutne tee>` ja see uus privaatne JSON-fail valitakse Finderis. Saada just see fail ka siis, kui käivitus peatub. Algne päevik ja kõik varasemad koopiad säilivad. Koopia tõrke korral näidatakse kontrollitud originaali, Finderi tõrke korral prinditakse täpne asukoht. Kui raportit ei tekkinud, saada `STOP`-rida. Pärast kirjutustõrget võib viimane säilinud raport olla aegunud; uuendaja märgib selle eraldi.

Ära kustuta jätkamise päevikut ega korda vana kiiruse- või galeriiuuendajat. Sama uue paketi jätkamine lähtub selle täpsest etapist ja kontrollib olemasoleva tulemuse enne järgmist sammu.

## Pärast uue commit’i Ready / Production olekut

1. Ava värske leht, vali „Kuulutused” ja keri kohe esimeste kaartide juurest allapoole. Vaata, kas parajasti nähtavad pildid saavad laadima hakata ilma kaugele keritud kaartide ootel järjekorrata.
2. Keri tagasi üles: juba avanenud pildid peavad alles olema. Proovi sama „Teenused” vaates.
3. Ava kümne pildiga teenus, proovi järgmist pilti ja pisipilte. Galerii põhivaade peab toimima seniselt.

Teata ligikaudne tulemus sama seadme ja ühendusega. Build’i edu ei mõõda brauseri kiirust; uue paranduse tegelik mõju selgub pärast deployment’i.

## Ettevalmistuse kontrolli piir

29 sihitud klienditesti läbisid, neist 7 katavad uut kerimiskäitumist. Uue uuendaja 31 sihitud juhtumit läbisid samuti. Klienditestid kasutavad kontrollitud sündmustega hook-host’i; need ei ole päris brauseri ajamõõtmine. Brauseri proovileht koostati, kuid siinne brauser ei saanud kohalikku prooviserverit avada, seega brauseri edu ei väideta. Uue lähtekoodi täielik build tehakse Macis enne commit/push’i ning päris leht kontrollitakse pärast deployment’i.

## Mida parandus teeb

Veel alustamata pildinõue eemaldatakse järjekorrast, kui kaart lahkub ekraani lähedalt. Kaardi juurde naastes saab see uuesti laadimist taotleda. Juba alanud laadimine saab lõpetada, korraga aktiivsete laadimiste piir jääb kolmeks ning valmis pilt säilib. Parandus kasutab sama jagatud pildimoodulit kuulutuste ja teenuste kaartidel.

See pakett ei kehtesta viieminutilist CDN-vahemälu, ei muuda konto nähtavust ega kustuta vana testsisu. Esimese otsingu ajastus, järgmise tulemuselehe laadimise käivitaja ning vanade otse-Storage-piltide suurus jäävad eraldi töödeks. 100 000 samaaegse kasutaja suutlikkust ei ole selle kontrolliga tõendatud.
