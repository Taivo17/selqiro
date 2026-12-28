# Turvalüüsi sõltumatu võrgumõõtja katse

Käivita Linuxi x86-64 Dockeriga hoidla juurest
`bash tests/advertising-observation/gateway-measure/container.sh`. Tõmmise
ehitus vajab võrku. Kõigi kolme katse ajal on olemas ainult kohalik võrguliides.
Katse ei vaja päris andmeid, võtmeid ega välist veebilehte.

## Millist liiklust arvestatakse?

Katse kasutab [koostöökatse](../gateway-together/README.md) nelja kasutajat,
lukustusi, testbaasi ja kohalikku HTTPS-serverit. Ainult ajutises ehituskoopias
muutub TCP-keelu kontrolli ajastus. Avaja kontrollib porti 5432 täpselt üks
kord pärast luba ja enne lubatud ühendust. Failide ja Unix-pesa kontrollid
säilivad kõigis kolmes etapis. Varasema katse failid jäävad muutmata.

1. Porti 5432 kuulab eraldi näidisteenus. Katsejuht kontrollib selle tööd
   enne mõõtmist ja õnnestunud tavakatses ka pärast mõõtmist.
   Kontrollühendused ei saada HTTP-päringuid. PostgreSQL kasutab endiselt ainult privaatset Unix-pesa.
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

Iga katse kasutab uut konteineripaari ja ühekordset katseluba. Katsejuht
küsib enne järgmist sammu mõõtjalt uut järjekorranumbriga kinnitust.
Mõõtmisvea järel jääb töö peatatud olekusse. Automaatset kordust ei ole.

- **before** peatab mõõtja kõigi nelja rolli lukustamise järel. Luba ei
  väljastata. Liidese loendurid ja server peavad kinnitama liikluse puudumist.
- **pending** ootab ära ühe kehtiva GET-päringu ja nelja rolli vastuseaegse
  kontrolli. Server kinnitab, et ühendus on avatud ja HTTP-vastust pole
  alustatud. Alles seejärel peatatakse töötav mõõtja. Vastuse vabastamise
  eel peab sama katsejuht tuvastama mõõtmisvea ja sulgema lüüsi. Selleks
  kasutab ta lüüsi enda kasutajaõigusi ning täpset konteinerisisest
  protsessitunnust. Ülejäänud rollid lõpetavad kanalite sulgumisel.
- **normal** kasutab sama katsejuhti töötava mõõtjaga. Vastuse vabastamisele
  peab järgnema üks hinnang ja täielik võrgumõõtmine. See on eraldi
  võrdluskatse oma näidisserveriga.

Fail waiting.mjs jälgib algse HTTPS-serveri päringut. Server jääb kuulama,
kuni kõik neli rolli on lõpetanud. Katkestuskatses on nõutud üks luba, üks
ühendus, üks TLS-seanss ja üks kehtiv päring. Vastuse päiseid ega sisu ei
tohi server väljastada. Analüsaator peab lõpetama tühja sisendi tõttu
koodiga 78. Ootamatu rolli väljund, vale väljumiskood, uus ühendus, teine
päring või puuduv tõend peatab kontrolli. Avaja süsteemikõnede jälge
kontrollitakse pärast selle protsessi lõppu.

Nõua ridu METER_STOP, HELD_PENDING, CANCEL_PASS, HELD_PASS, METER_PASS,
ORIGIN_PASS, ROLES_PASS, iga paari eemaldamist ja lõpus MEASURE_PASS.
Puuduvat mõõtetulemust ei asendata nulliga. Pärast mõõtja kadumist toetub
katse avaja, rollide ja serveri tõenditele. Kontroll hõlmab katkestust enne
vastuse vabastamist. Päringu tagasikutsumist ega juba saabuva HTTP-vastuse
katkestamist ei kontrollita. Usaldame ajutist jooksutajat, Linuxi tuuma ja
katsejuhti. Katse ei tõenda pilvevõrgu ega päris sihtlehtede turvalisust.
