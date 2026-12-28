# Turvalüüsi sõltumatu võrgumõõtja katse

Käivita Linuxi x86-64 Dockeriga hoidla juurest
`bash tests/advertising-observation/gateway-measure/container.sh`. Tõmmise
ehitus vajab võrku. Mõlema katse ajal on olemas ainult kohalik võrguliides.
Katse ei vaja päris andmeid, võtmeid ega välist veebilehte.

## Millist liiklust arvestatakse?

Katse kasutab [koostöökatse](../gateway-together/README.md) nelja kasutajat,
lukustusi, testbaasi ja kohalikku HTTPS-serverit. Ainult ajutises ehituskoopias
muutub TCP-keelu kontrolli ajastus. Avaja kontrollib porti 5432 täpselt üks
kord pärast luba ja enne lubatud ühendust. Failide ja Unix-pesa kontrollid
säilivad kõigis kolmes etapis. Varasema katse failid jäävad muutmata.

1. Porti 5432 kuulab eraldi näidisteenus. Katsejuht kontrollib selle tööd
   enne ja pärast mõõtmisakent. Need kaks eraldi TCP-ühendust ei saada
   HTTP-päringuid. PostgreSQL kasutab endiselt ainult privaatset Unix-pesa.
2. Avaja otsene vanemprotsess jälgib sama kasutajana ainult ühenduse loomise
   süsteemikõnesid. Ta peab nägema üht EACCES keeldu ja üht lubatud TCP-katset.
   Katserollid ei saa lisavolitusi. Ajutist jälge ei laadita üles.
3. Eraldi konteiner jagab ainult katsenimeruumi võrku. Ta avab
   NET_RAW õigusega mõõtepesa ja loobub seejärel aktiivsetest õigustest.
   Mõõtja loeb üksnes päise esimest 40 baiti. Sisu ei salvestata.
   Iga kohaliku paketi kohta arvestatakse üht saabuvat koopiat.
   Üks TCP-voog peab kattuma liidese saatmis- ja vastuvõtuloenduritega.
   Lubatud on ainult 127.0.0.1 ja näidisserveri port 18443. Mõõtja võrdleb
   mõõtepesa, liidese ja loetud pakettide arvu. Kadu või lisaliiklus peatab töö.
4. Näidisserver peab kinnitama ühe TCP-ühenduse, ühe TLS-seansi ja ühe
   nõuetele vastava GET-päringu. Pakettide arvust ei järeldata HTTP-päringute arvu.

## Katkestus ja tulemuse piirid

Esimeses värskes keskkonnas peatatakse mõõtja pärast kõigi rollide lukustamist.
Sama katsejuht peab järgmise kinnituse puudumisel peatuma enne loa andmist.
Puuduvat näitu ei asendata nulliga. Eraldi loetakse katsekonteineri liidese
loendureid ning kontrollitakse, et server ei saanud päringut. Keskkond
eemaldatakse. Teises keskkonnas tehakse üks lubatud päring. Ebaõnnestunud
katset ega päringut ei korrata automaatselt.

Nõua ridu METER_STOP, TRACE_PASS, METER_PASS, ORIGIN_PASS, ROLES_PASS, mõlema
keskkonna eemaldamist ja lõpus MEASURE_PASS. Kaotsi läinud või vale järjekorraga
kinnitus ei luba järgmist sammu. See on katse etappide vaheline kontroll.
See ei tõesta juba saadetud päringu tagasikutsumist ega katkestamist
suvalisel ajahetkel. Usaldame ajutist jooksutajat, Linuxi tuuma ja katsejuhti.
Katse ei tõenda pilvevõrgu ega päris sihtlehtede turvalisust.
