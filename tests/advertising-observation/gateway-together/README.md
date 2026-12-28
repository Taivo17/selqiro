# Turvalüüsi nelja rolli koostöökatse

Üks katseluba peab andma ühe kohaliku HTTPS-päringu. Kõik neli protsessi
töötavad korraga samas välisvõrguta Linuxi konteineris. Tegemist on eraldi
katsega. Põhiharu, päris reklaame, Web Riski ja pilvevõrku ei kasutata.

## Kuidas ühendus liigub?

1. Docker määrab enne rolli käivitust eraldi kasutaja ja rühma.
   Vahendaja (12001), avaja (12002), lüüs (12003) ja analüsaator (12004)
   kontrollivad oma õigusi. Lisavolitusi ega päritud lisadeskriptoreid
   ei tohi olla. Oma tööfail on loetav, ülejäänud kolme rolli failid,
   näidisvõti, PostgreSQL-i andmed ja privaatne pesa on keelatud.
2. Enne filtreid moodustatakse kolm kohalikku Unix-ühendust. Mõlemad pooled
   kontrollivad teise protsessi UID-d ja GID-d. Kuulajad suletakse.
   Vahendaja ootab kõigi rollide kaitsete kinnitust ja üht katseluba.
3. Avaja loob ühe TCP-ühenduse fikseeritud kohaliku näidisserveriga ja
   annab selle olemasoleva protsessikanali kaudu vahendajale. Vahendaja
   annab sama ühenduse edasi lüüsile. Saaja kontrollib ühe deskriptori
   saabumist, ühenduse liiki, aadressi ja porti. Mõlemad saatjad
   loobuvad üleantud ühendusest. Avajal ega vahendajal pole TLS-i võtit.
4. Lüüs kontrollib seansi sertifikaati ja nime ning saadab ühe
   `GET /offer` päringu. Server loeb eraldi TCP-ühendusi, TLS-seansse,
   HTTP-päringuid ja nõuetele vastavaid päringuid. Ta kontrollib ka päiseid.
   Sertifikaat ja privaatvõti luuakse eraldi serverikasutajana (12010).
   Ainult avalik sertifikaat on teistele loetav.
5. Vastus peatatakse serveris. Katsejuht kontrollib sel ajal kõigi nelja
   rolli ligipääsukeeldu ja omanike ligipääsu. Ilma kinnitusteta vastust
   ei väljastata. Lüüs kontrollib vastust ja saadab analüsaatorile ainult
   ühe näidislehe HTML-i. Kasutatakse hoidla tegelikku `assessLandingPage`
   funktsiooni. Tulemus peab olema `manual_review_required`.
6. Enne lõpetamist kontrollivad kõik rollid õigusi veel kord. Katsejuht
   ootab kõigi protsesside lõpetamist, kontrollib ühendusloendureid ja
   eemaldab ajutised andmed ning konteineri. Puuduv tõend peatab kontrolli.

## Kontrollimise piir

Kasutame [käivituskatse](../gateway-startup/README.md) muutmata filtreid,
andmebaasi omanikku (1000) ja nelja süsteemikasutajat. Igal rollil on
eraldi katseprogramm. Iga roll tõendab lukustuse järel failide ja Unix-pesa
keeldu kolmel hetkel. Esimene kontroll eelneb katseloale, teine toimub
serveri vastuse ootel ja kolmas pärast lehe hindamist. Näidisvõtme ja
andmebaasi omanikud teevad kumbki kaheksa positiivset kontrolli.
PostgreSQL-i logis peab olema täpselt kaheksa omanikuühendust.

Ühekordne katseluba tuleb testijuhilt. See katse ei kontrolli päris
kasutaja õigusi ega loo SQL-broneeringut. Katsekanalid ja TLS-i andmevahetus
on mõeldud ainult ühele etteantud näidislehele. Avaja võrgukaitse piirab
porti. Aadressi fikseerib katsekood. Loendurid hõlmavad näidisserverit
ja katseandmebaasi. Ümbersuunamisi ja pilvekeskkonna liiklust ei katsetata.
Varasema [13 katse](../gateway-split/README.md) tulemused kehtivad sealses
keskkonnas.

Vahendaja ja lüüs valmistavad Node.js-i päritud väljundvood ette enne
filtrite rakendamist. Ka TLS-ühenduse sulgemisel jäävad failide avamise
keelud kehtima. Analüsaator lõpetab protokollivea korral kohe koodiga 78.
Katsejuht nõuab õnnestumiseks nii nullkoodi kui ka kogu vastust.

## Käivitamine ja tulemus

Käivita puhtas katseharus Linuxi x86-64 Dockeriga, millel on Landlocki
võrguõiguste ja seccomp-i tugi. Ehitamiseks on vaja võrku. Käivitatud
konteineris on ainult kohalik võrguliides, failisüsteem on kirjutuskaitstud
ja ajutine olek asub mälus.

```bash
bash tests/advertising-observation/gateway-together/container.sh
```

Kontrolli versiooni ja tõmmist, nelja eri kasutaja PRE-rida, ALL_LOCKED,
IN_FLIGHT, OBSERVED ja nelja rolli lõpptulemusi. ORIGIN_PASS peab kinnitama
ühte TCP-ühendust, ühte TLS-seanssi ja ühte kehtivat päringut.
TOGETHER_PASS nõuab nulli lisandunud andmebaasiühendust ja konteineri
eemaldamist. Ebaõnnestunud katset automaatselt ei korrata.
