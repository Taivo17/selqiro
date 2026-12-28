# Turvalüüsi sõltumatu võrgumõõtja katse

Käivita Linuxi x86-64 Dockeriga hoidla juurest
`bash tests/advertising-observation/gateway-measure/container.sh`. Tõmmise
ehitus vajab võrku. Kõigi viie katse ajal on olemas ainult kohalik võrguliides.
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

## Pordi 5432 näidisteenuse eraldatus

Võrdlusteenus käivitub kohe oma kasutaja ja rühmaga 12011. Tal pole
sisselogimiskesta, kodukataloogi, teiste rühmade õigusi ega lisavolitusi.
Kõik neli katserolli, HTTPS-server (12010) ja katsebaasi omanik (1000)
jäävad seniste õigustega. Port 5432 on üksnes kontrollkuulaja.
PostgreSQL võtab ühendusi vastu ainult oma privaatsel Unix-pesal.

Kuulaja ise kontrollib enne pordi avamist ja iga proovi ajal kasutaja- ja
rühmatunnuseid, õiguste tõstmise keeldu ja Linuxi lisavolituste puudumist.
Sama töötav protsess proovib avada näidisserveri privaatvõtit, andmebaasi
andmekataloogi ja selle versioonifaili ning ühenduda PostgreSQL-i Unix-pesaga.
Igal toimingul peab tulema EACCES. Failide sisu ei loeta. Õnnestumine,
puuduv vastus või muu viga peatab katse.

Esimene omanike kontroll eelneb kuulaja käivitamisele. Iga järgneva
kontrolli eel peab kuulaja kinnitama järgmise järjestikuse keeluvooru.
Seejärel kasutab võtme omanik võtit ja baasi omanik teeb päringu ning
kontrollib tegelike ühenduste arvu. Proovid lõpevad enne andmete kustutamist.
Keeldude kontroll ei saada TCP-pakette.

Iga katse nõuab üht rida CANARY_ISOLATED. Enne luba katkestamisel peab
olema 2 keeluvooru, kolmes vastuse ajal katkestatud katses igaühes 5 ja
tavakatses 7. Need arvud ei sisalda pordi toimimise kontrollühendusi.
Katse hõlmab ainult ajutisi näidisandmeid selles konteineris.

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
- **late** kontrollib sama ühenduse hilinenud lõpuosa allkirjeldatud korras.
- **normal** kasutab sama kaheosalist vastust omaette konteineripaaris.
  Töötav mõõtja lubab edastada tervikliku lehe hindamiseks. Ainult selles
  katses võib katsejuht tagastada käsitsi ülevaatamise soovituse ning seda
  alles pärast rollide lõpetamist ja võrgumõõtmise kontrollimist.

## Kui viimased baidid on juba saadetud

Katsetes `late` ja `normal` on sama kooditee, kuni katsejuht peatab esimeses
neist mõõtja. Ajutine ehituskoopia lisab kaks ühekordset ootekohta lüüsi
olemasolevale standardsisendile. Faili- ja võrgupiirangud jäävad muutmata.

1. Lüüs kinnitab 32 baidi vastuvõtu ja ootab enne järgmist võrgulugemist.
   Katsejuht kontrollib, et sama kliendi TCP-vastuvõtupuhver on tühi.
2. Näidisserver lõpetab vastuse ülejäänud 27 baidiga. Katsejuht ootab
   serveri kirjutamise lõppu ja sama ühenduse olekut CLOSE_WAIT koos
   lugemata andmetega. Ühendust kontrollitakse pordi ja pesa inode'i järgi.
   Krüpteeritud järjekorra mahust ei tuletata HTML-i pikkust.
3. Ainult katses `late` peatatakse nüüd toimiv mõõtja ja oodatakse ära
   selle väljumine. Mõlemas katses peab järjekord olema endiselt sama.
   Märk D lubab lüüsil lugeda juba saadetud vastuse lõpuni. See matkib
   olukorda, kus mõõtja seiskumine pole veel katsejuhini jõudnud.
4. Lüüs kontrollib TLS-i, HTTP-päiseid ja kõiki 59 näidislehe baiti. Enne
   lehe analüsaatorile edastamist ootab ta eraldi märki C. Katsejuht
   nõuab selleks mõõtjalt uut järjekorranumbriga kinnitust. Varasem
   kinnitus ei kehti. Mõõtja puudumisel sulgeb katsejuht lüüsi, ootab
   ära kõigi rollide lõpu ja kontrollib ühtainsat päringut.
5. Võrdluskatses annab uus kinnitus loa ainult ühe tervikliku lehe
   analüüsiks. Tulemust ei tohi kasutada turvakinnitusena.

## Kuidas tulemust hinnata

Kahes veel saatmata või pooleli jäänud vastuse katses jälgib `waiting.mjs`
ühenduse sulgemist. Nendes katsetes ei tohi serveri kirjutatud baitide arv
pärast kinnitust muutuda. Kõigis väljastatud loaga katsetes jääb server
kuulama, kuni kõik kliendirollid on lõpetanud. Nõutud on üks luba, üks
ühendus, üks TLS-seanss ja üks kehtiv päring. Avaja süsteemikõnede jälge
kontrollitakse pärast selle protsessi lõppu.

Analüsaatori kood 79 tähistab sisendi lõppu esimese dokumendibaidi ootel.
Ka ühe baidi lugemisele järgnev katkestus annab muu koodi ja katse
ebaõnnestub. Pärast viimast kontrollteadet peavad lüüsi ja vahendaja
väljundid katkestuskatses olema tühjad. Päris turvakinnituste salvestamist
ei käivitata. Katse ei väljasta avaldamis- ega navigeerimisluba.

Katses `late` kontrolli järjekorras ridu TAIL_QUEUED, TAIL_METER_STOP,
TAIL_RECEIVED, TRACE_PASS, CANCEL_PASS ja LATE_PASS. Ainult katses
`normal` oota METER_PASS ja SPLIT_PASS. Kõigi viie paari eemaldamise
järel peab lõpus olema MEASURE_PASS. Puuduvat mõõtetulemust ei asendata
nulliga. Pärast mõõtja kadumist toetub katse avaja, rollide ja serveri
tõenditele. Usaldame ajutist jooksutajat, Linuxi tuuma ja katsejuhti.
Katse hõlmab lugemata andmeid kohalikus TCP-puhvris. Pilvevõrku ega
päris sihtlehti katse ei kontrolli.
