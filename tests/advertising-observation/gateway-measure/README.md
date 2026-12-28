# Turvalüüsi sõltumatu võrgumõõtja katse

Käivita Linuxi x86-64 Dockeriga hoidla juurest
`bash tests/advertising-observation/gateway-measure/container.sh`. Tõmmise
ehitus vajab võrku. Kõigi nelja katse ajal on olemas ainult kohalik võrguliides.
Katse ei vaja päris andmeid, võtmeid ega välist veebilehte.

## Millist liiklust arvestatakse?

Katse kasutab [koostöökatse](../gateway-together/README.md) nelja kasutajat,
lukustusi, testbaasi ja kohalikku HTTPS-serverit. Skript `instrument.py` kontrollib nelja katsefaili räsi ja muudab
ainult nende ajutisi ehituskoopiaid. Avaja kontrollib porti 5432 täpselt üks kord pärast luba ja enne lubatud ühendust. Failide ja Unix-pesa kontrollid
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
- **partial** laseb serveril saata päised ja 32 baiti 59-baidise näidislehe
  sisust. Lüüs kontrollib pärast TLS-i lahtivõtmist olekukoodi, päiseid,
  deklareeritud pikkust ja täpset algust. Kontroll ei sõltu TLS-i kirjete
  piiridest. Enne mõõtja seiskamist nõutakse lüüsi vastuvõtukinnitust,
  serveri kinnitust poolelioleva vastuse kohta ja mõõtja viimast elusolekuteadet.
  Ülejäänud 27 baiti peavad jääma saatmata.
- **normal** kasutab sama kaheosalist vastust omaette konteineripaaris.
  Pärast sama 32 baidi vastuvõttu ja mõõtja kinnitust vabastatakse lõpuosa.
  Tervikliku lehe järel peab saabuma üks käsitsi ülevaatamise soovitus.
  Katsejuht tagastab selle alles pärast rollide lõpetamist ja võrgumõõtmise
  kontrollimist. See on võrdluskatse eraldi loaga.

Mõlemas vastuse katkestamise katses jälgib `waiting.mjs` ühenduse sulgemist.
Serveri kirjutatud baitide arv ei tohi pärast kinnitust muutuda. Server
jääb kuulama, kuni kõik kliendirollid on lõpetanud. Nõutud on üks luba,
üks ühendus, üks TLS-seanss ja üks kehtiv päring. Avaja süsteemikõnede
jälge kontrollitakse pärast selle protsessi lõppu.

Analüsaatori kood 79 tähistab sisendi lõppu esimese dokumendibaidi ootel.
Selleks hetkeks on rollide vahekontroll tehtud. Isegi ühe baidi lugemisele
järgnev katkestus annab muu koodi ja katse ebaõnnestub. Lehe hindamist
kutsutakse alles pärast kõigi 59 baidi lugemist. Katkestuse järel peavad
lüüsi ja vahendaja väljundid olema tühjad. Seega ei väljastata ka tulemust,
mida saaks turvakinnitusena kasutada. Katse ei väljasta kunagi avaldamis-
ega navigeerimisluba ning päris turvakinnituste salvestamist ei käivita.

Kontrolli kummagi katkestuse ridu CANCEL_PASS ja HELD_PASS. Osalise ja
tervikliku vastuse katses peab olema PREFIX_RECEIVED. Ainult tervikliku
vastuse puhul oota METER_PASS ja SPLIT_PASS. Kõigi nelja paari eemaldamise
järel peab lõpus olema MEASURE_PASS. Puuduvat mõõtetulemust ei asendata
nulliga. Pärast mõõtja kadumist toetub katse avaja, rollide ja serveri
tõenditele. Usaldame ajutist jooksutajat, Linuxi tuuma ja katsejuhti.
Katkestus toimub kontrollitud pausil enne viimaste baitide saatmist.
Pilvevõrku ega päris sihtlehti katse ei kontrolli.
