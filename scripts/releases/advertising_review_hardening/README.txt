Selqiro — reklaami aegunud ülevaatuse parandus, 22.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaami-ulevaatuse-parandus-20261222/uuenda.py" --publish

MUUDATUS

Reklaami pilte ja teksti saab pärast kontrolli saatmist edasi muuta.
Muudatuse salvestamine muudab varasema ülevaatuse aegunuks. See kehtib ka
arvuti- või telefonipildi asendamise, eemaldamise ning mustandi kustutamise
kohta. Muutunud reklaami peab omanik soovi korral uuesti kontrolli saatma.
Varasem heakskiit ei kandu uuele sisule üle.

Aegunud pildi vastus lõpetab nüüd vana ülevaate kasutamise. Vana pildi
korduva laadimise asemel saab ülevaataja selge teate ning peab ülevaate
värskendama. Samal ajal lõpeb mõlema pildi kasutamine ning aegunud sisu
ei saa heaks kiita. Hilinenud vastus ei too vana pilti vaatesse tagasi.
Ülevaataja õiguste kadumisel eemaldatakse privaatne sisu vaatest.

Andmebaasis muudetakse reklaami tahtlikud versioonikonfliktid veakoodilt
40001 koodile PT409. Sellega antakse serverile teada, et aegunud päring
tuleb lõpetada. Supabase on kirjeldanud viga, kus 40001 võib panna ühe
API-päringu tehingut automaatselt kordama. Versiooni ja õiguste kontrollid
säilivad; vana pilti ega otsust nende kontrollide kaudu lubatavaks ei muudeta.

PAIGALDUS

Alus on paigaldatud fb7d78a9ca809661063f0ed7e4cf33693ad234c9 versioon.
Paigaldaja nõuab puhast main-haru ja selle uue pakiga seotud täpset tööharu
commit'i, mille ainus vahetu eelkäija on see alus. Kontrollitakse lähtekoodi,
pakis määratud reklaamiteste, tööüleandmist ning üht värsket build'i ja
seitset seotud lehte või API-teekonda. Uusi sõltuvusi ei paigaldata.

Paigaldaja kasutab Macis juba olemasolevat Git-autentimist ning täpselt
seotud Supabase CLI-d ja selle olemasolevat autentimist. See ei logi sisse,
ei paigalda CLI-d ega muuda CLI versiooni. Puuduv CLI, pinni metaandmed või
ebaselge projekti lähteolukord peatavad paigalduse. Säilita STOP-rida ja
jooksu raport; autentimisandmeid ega võtmeid vestlusse saata ei ole vaja.

Üks piiratud andmebaasitehing muudab kontrollitud reklaamifunktsioonide
konfliktide veakoodid. Muudatus kinnitatakse eraldi ainult lugemise
päringuga, enne kui sama commit saadetakse main'i. Paigaldus ei muuda
kasutajate reklaame, pilte, seniseid otsuseid ega Storage'i õigusi. See
ei kutsu Google Web Risk API-t, ei muuda Verceli keskkonnamuutujaid ega
kustuta võtmeid. Varasemaid paigalduspakke ei käivitata uuesti.

Pakk taaskasutab kontrollitud andmebaasiväljalaske käivitusmooduleid.
Viisteist moodulit on muutmata, kolme mooduli puhul asendatakse seitse
täpselt seotud edenemisteksti. Protokolli ajalooline news_verified väli
tähendab selles paketis reklaami parandatud kataloogi ja õiguste kinnitust.
Kõik pakifailid ning SQL-failid on manifesti ja lepinguga räsipõhiselt seotud.

TULEMUS JA JÄTKAMINE

Väljastatud pakid, päevikud ja raportid säilivad. Andmebaasi kirjutust
tehakse maksimaalselt üks kord; ebaselge vastuse järel kinnitatakse tulemus
eraldi lugemisega. Uut build'i ega ebaselge tulemusega push'i ei korrata
automaatselt. Lõpetatud käsu kordamine näitab sama lõpetatud jooksu
raportit ega alusta uut tööd.

Terminali lõpus on „SAADA SEE FAIL:” koos selle jooksu täpse raportiga;
sama fail valitakse Finderis. Saada raport vestlusse. Kui raportit ei teki,
saada STOP-rida. Raportitõrke korral säilib senine päevik ning võimalik
varasem seis märgitakse raporti juures.

Pärast paigaldust kinnita sama commit'i Ready / Production ja värskenda
avatud Selqiro lehed. Pakki ette valmistades kasutati kohalikes testides
sünteetilisi andmeid. Tegelik kasutajaliidese käitumine ja Supabase'i
koormuse püsimine madalana kinnitatakse pärast pärispaigaldust.

Paigaldaja ei lõpeta andmebaasi ühendusi ega taaskäivita projekti.
Juba enne parandust serverisse jäänud korduvat päringut tuleb vajaduse
korral eraldi tuvastada. Kui koormus jääb kõrgeks või samad vead jätkuvad,
saada värske koormusgraafik ja logi; paranduse käivitamine uuesti ei anna
automaatselt luba andmebaasi ühendusi lõpetada.

KASUTUSKATSE

1. Saada salvestatud reklaam kontrolli ja ava selle ülevaatus haldurina.
2. Muuda omanikuna arvutipilti ja salvesta. Vana ülevaatuse avamine või
   pildi laadimine peab lõppema aegumise teatega ning otsus peab olema
   blokeeritud. Uut versiooni ei saadeta automaatselt kontrolli.
3. Korda telefonipildi asendamise või eemaldamisega. Mõlema pildi puhul
   kehtib sama reklaamiversiooni kontroll.
4. Kustuta testmustand ja ava selle vana ülevaatus. Privaatset pilti ega
   vana heakskiitmise võimalust ei tohi nähtavale jääda.
5. Salvesta kehtiv reklaam ning saada see teadlikult uuesti kontrolli.
   Vaata mõlemad pildid üle. Otsus peab käima selle uue salvestatud sisu
   kohta. Sisu heakskiit ega sihtlingi kontroll ei avalda reklaami.

Ametlik veakoodi selgitus:
https://supabase.com/kb/troubleshooting/high-cpu-and-infinite-transaction-retries-when-using-custom-error-codes-in-rpc-functions-77326b
https://docs.postgrest.org/en/stable/references/errors.html
