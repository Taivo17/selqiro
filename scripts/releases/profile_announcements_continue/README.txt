SELQIRO — PROFIILITEADETE PAIGALDUSE JÄTK, 12.12.2026

See jätkamispakk kuulub 12.12.2026 kell 13.02 peatunud paigalduse ja kell
13.26 lõpetatud eelkontrolli juurde. Algse paigalduse 82 rakenduse testi ja
build läbisid; andmebaasi muutmist ei alustatud. Diagnostika näitas, et vana
eelkontroll nõuab päritud Storage'i omanikurolli. Parandatud kontroll tunneb
ära ka Supabase'i seadistatud õiguse selle tabeli poliitikaid hallata.

1. Paki ZIP lahti Downloads-kausta. Hoia alles ka varasemad kaustad:
   selqiro-profiili-teated-20261212
   selqiro-profiili-teadete-eelkontroll-20261212
2. Käivita Terminalis üks käsk:

python3 -I -B "$HOME/Downloads/selqiro-profiili-teadete-jatk-20261212/jatka.py" --publish

3. Saada lõpus reale SAADA SEE FAIL: märgitud uus JSON-raport.
   Käsk valib selle faili Finderis. Kui raportit ei teki, saada STOP-rida.

Jätk kontrollib algset pakki, mõlemat päevikut, lähtefaile, sõltuvusi ning
säilinud rakenduse testide ja build'i tõendeid. Parandatud õigusekontroll ja
selle lähtefailid on seotud konkreetsete räsidega. Tööüleandmise kooskõla
kontrollitakse värskelt.

Seejärel kontrollib käsk andmebaasi lähteolukorda, paigaldab kokkulepitud
profiiliteated ning kinnitab tulemuse eraldi ainult lugemise päringuga.
Alles kinnitatud tulemuse järel tehakse commit ja push. Verceli Ready /
Production ning tegelik teate lisamine kontrollitakse selle commit'i järel.

Jätk kasutab eraldi päevikut. Algne paigalduspakk ja varasemad päevikud
säilivad. Rolli liikmesust, omanikuõigust ega Supabase'i seadistust ei muudeta.
Tegelik andmebaas jõustab vajalikud õigused ka paigalduspäringu täitmisel.

Andmebaasi paigaldavat päringut proovitakse selle jätku sees kõige rohkem
üks kord. Ebaselge tulemuse järel kontrollib korduskäivitus salvestatud seisu
ainult lugemisega; paigaldavat päringut pimesi ei korrata. Hoia STOP-i korral
kõik failid alles ning saada uus raport või kuvatud STOP-rida.
