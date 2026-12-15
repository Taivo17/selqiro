# Selqiro — teenused Uudistesse

Seis: 15.12.2026. Kasutaja uus tööjuhis on, et lisatud tooted ja teenused
peavad olema Uudistes nähtavad. See samm eelneb pakkumiste esiletõstmisele.

## Viimane vastu võetud paigaldus

**c6655fe** on vastu võetud Uudiste värvide versioon. Kasutaja kinnitas
värvide olemasolu arvutis ja telefonis ning kuvatõmmis näitas sama versiooni
Ready / Production / main. Paigaldusraporti 28/28 testi, ehitus ja täpse
versiooni avaldamine on kontrollitud. Minimeeritud vastuvõtt on failis
`news-colors-accepted-20261215.json`. Telefoni külgkerimise vastuvõtt säilib.

## Käesolev töö

Tööharu: `work/uudiste-teenused-20261215`, lähteversioon
`c6655fe4ccf96cac27112f325fb371d27a79e22d`.

Kuulutused ja teated olid juba Uudiste andmevoos. Uus versioon lisab teenused
aktiivse profiili ja jälgitavate profiilide avaldatud sisu hulka. Ühe avaldaja
tooted jäävad kollasesse ning teenused tulevad türkiissinisesse ossa.
Telefonis kasutavad mõlemad sama külgkeritavat, mittekahanevate kaartidega
rida. Teenuste täielik nimekiri avaneb samas ajavahemikus ja teenuse lehelt
saab tagasi samasse Uudiste vaatesse.

Teenuse sündmuse aeg on algne salvestatud avaldamisaeg. Juba avaldatud
teenused lisatakse oma õigesse ajavahemikku; neid ei esitata paigaldamise
päeval uute teenustena. Muutmine, pikendamine ja taasaktiveerimine ei loo
uut avaldamissündmust. Avalikud lugejad kontrollivad teenuse hetkeolekut.

Tehniline kirjeldus: `../architecture/news-services-20261215.md`.
Uus andmebaasiosa: `supabase/releases/profile-news-services-v1/`.
Paigalduspaki koostaja: `scripts/releases/news_services/package.py`.

Kohalikud kontrollid läbisid: 92 rakendustesti, 17 brauseristsenaariumi,
telefonirea tegelik ehitatud CSS, ehitus ja tüübikontroll, 14 andmebaasi
käitumiskontrolli, 6 andmebaasiväljalaske kontrolli ning 9 paigaldaja testi.
Koondtõend: `tests/news/services-integration-proof.json`. Need kasutavad
sünteetilisi andmeid; tegelik portaal kinnitatakse alltoodud paigalduspiiril.

## Avaldamise piir

See töö vajab uut andmebaasiosa ja rakenduse versiooni. GitHubi tööharu või
eelvaate valmimine ei kinnita veel hosted-paigaldust. Ühe käsuga Maci
paigaldaja kontrollib täpset lähteversiooni, rakenduse teste ja ehitust,
paigaldab andmebaasiosa ühe katsega ning kinnitab selle eraldi lugemisega.
Alles seejärel saadab ta kontrollitud versiooni main'i.

Kuni selle sammu raport ja sama versiooni Production pole kinnitatud,
jääb viimane vastu võetud paigaldus c6655fe-ks. Värvide sammu korduspaigaldust
ei ole vaja. Varasem genereeritud tööüleandmine kirjeldab värvide sammu;
käesolev dokument annab selle järel tulnud kasutajajuhise ja töö ulatuse.
