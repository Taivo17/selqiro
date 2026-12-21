Selqiro — reklaami vabatahtlik telefonipilt, 21.12.2026

Paki uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaami-telefonipilt-20261221/uuenda.py" --publish

MUUDATUS

Reklaami põhipildi juurde saab soovi korral lisada eraldi telefonipildi.
Ühe pildi kasutamine töötab endiselt. Telefonipildi eemaldamine taastab
telefonivaates põhipildi. Mõlemad pildid kuuluvad samale reklaamile ning
reklaamija, tekst, sihtlink ja näitamise valikud sisestatakse ühe korra.

Arvuti 5:1 ja telefoni 2:1 raam säilivad. Telefonipilt tuleb kujundada
selle raami jaoks; pildi sees olevat teksti ei paigutata automaatselt ümber.
Kummalgi vaatel on oma paigutus ja eelvaade. Põhipildi asendamine jätab
eraldi telefonipildi alles. Kujunduse „Valmis reklaampilt” ja „Pilt ja tekst”
vahetamine säilitab mõlemad pildid.

Mõlemad pildid salvestatakse privaatse mustandiga ja taastuvad samale
kontole sisse logides. Ülevaataja saab kontrollida mõlemat eelvaadet.
AI saab mõlemad algpildid ning valmis bänneri puhul ka mõlemad paigutatud
vaated. Kummagi pildi või paigutuse muutmine vajab uut
ülevaatust. Puuduvat telefonipilti asendab põhipilt; valitud telefonipildi
laadimisviga tuleb parandada, enne kui reklaami saab heaks kiita.

PAIGALDUS

Alus on paigaldatud 170733a versioon. Paigaldaja nõuab puhast main-haru
ning selle uue pakiga seotud täpset tööharu commit'i, mille ainus vahetu
eelkäija on 170733a. Kontrollitakse lähtekoodi, seotud teste, tööjärge
ja üht värsket build'i. Uusi sõltuvusi ei paigaldata.

Üks piiratud andmebaasitehing lisab teise privaatse pildi seose ning
täiendab salvestamise, meedia lugemise, koristuse ja ülevaatuse kontrolle.
Muudatus kinnitatakse eraldi ainult lugemise päringuga, enne kui sama
commit saadetakse main'i. Paigaldus ei muuda kasutajate pilte ega otsuseid
ning ei lisa õigusi. Varasemaid pakke ei käivitata uuesti.

Olemasolev AI ühendus kasutab seniseid seadeid. Võtmeid ega Verceli
keskkonnamuutujaid selle muudatuse jaoks lisada ei ole vaja.
Sisu heakskiit ei avalda reklaami ega alusta tasulist perioodi.

TULEMUS JA JÄTKAMINE

Väljastatud pakid ja päevikud säilivad. Ebaselge lähteseisu korral
paigaldaja peatub. Andmebaasi kirjutust ei korrata pimesi: ebaselge
tulemus kinnitatakse eraldi lugemisega. Lõpetatud käsu kordamine näitab
sama lõpetatud jooksu raportit ega alusta uut paigaldust.

Terminali lõpus on „SAADA SEE FAIL:” koos selle jooksu täpse raportiga;
sama fail valitakse Finderis. Saada raport vestlusse. Kui raportit ei teki,
saada STOP-rida. Pärast paigaldust kontrolli sama commit'i Ready / Production.

KASUTUSKATSE

1. Ava olemasolev ühe pildiga reklaam: arvuti- ja telefonivaade säilivad.
2. Lisa selgelt erinev telefonipilt. Vaheta eelvaateid ning salvesta mustand.
3. Ava sama mustand teises seadmes: mõlemad pildid ja paigutused taastuvad.
4. Saada versioon ülevaatusele. Kontrolli haldurina mõlemat eelvaadet.
5. Eemalda telefonipilt ja salvesta: telefon kasutab taas põhipilti ning
   muudetud versioon vajab uut ülevaatust.

Kohalikud automatiseeritud kontrollid kasutavad sünteetilisi pilte ja
teenuseasendusi. Maci paigalduse, Productioni ning päris seadmete tulemused
kinnitatakse eraldi paigaldusraporti ja tegeliku kasutuse põhjal.
