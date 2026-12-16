# Selqiro — Uudiste logod ja tööpakkumised

Seis: 16.12.2026. Kasutaja kinnitas teenuste nähtavust Uudistes. Järgmine
töö on parandada avaldajate logo allikas ning lisada Uudistesse avaldatud
tööpakkumised ja tööotsad.

## Viimane vastu võetud paigaldus

**6fa50f8** on vastu võetud teenustega Uudiste versioon. Paigaldusraport
seob sama lähtekoodiga 92/92 testi, ehituse, ühe andmebaasipaigalduse,
eraldi lugemisega kinnitatud tulemuse ning täpse main-versiooni saatmise.
Kasutaja kuvatõmmis näitas sama versiooni Ready / Production / main ja
kasutaja kinnitas teenuse olemasolu Uudistes. Need kasutaja tõendid on
eraldi paigaldaja kontrollidest; paigaldaja ise brauserit ega Vercelit ei
kontrollinud. Minimeeritud vastuvõtt: `news-services-accepted-20261216.json`.

## Käesolev töö

Tööharu: `work/uudiste-logod-too-20261216`, lähteversioon
`6fa50f80dd0f6ecb6221c08d3cc081eca3c189fc`.

Uudiste avaldaja ja teate autori logo tuleb nüüd samast profiilipildi
allikast nagu päises. Pildi vahetamine kajastub järgmisel lugemisel;
eemaldatud pildi asemel ei taastata vana logo. Muudatus ei nõua piltide
uuesti üleslaadimist ega kirjuta profiilipilte ümber.

Tööpakkumised ja tööotsad saavad avaldaja all sinise jaotise. See hõlmab
ka kaugtööd ja hübriidtööd. Telefonis kasutatakse olemasolevat külgkeritavat
rida, mille kaardid ei kahane pakkumiste arvu kasvamisel. Eelvaates on kuni
neli pakkumist; täielik nimekiri avaneb samas ajavahemikus ja töö detailist
saab tagasi samasse Uudiste vaatesse.

Uudis kasutab töö algset salvestatud avaldamisaega. Sobiv olemasolev ajalugu
lisatakse õigesse nädalasse, muutmine ega pikendamine ei loo uut uudist.
Lugeja kontrollib töö hetkeolekut; mustandid, eemaldatud, suletud ja aegunud
pakkumised ei ilmu avalikku Uudiste loendisse.

Tehniline kirjeldus: `../architecture/news-jobs-and-logos-20261216.md`.
Andmebaasiosa: `supabase/releases/profile-news-jobs-v1/`.
Paigalduspaki koostaja: `scripts/releases/news_jobs/package.py`.
Kohalike kontrollide täpne ulatus: `tests/news/jobs-integration-proof.json`.

## Avaldamise piir

GitHubi tööharu ja eelvaade ei kinnita veel andmebaasi ega Productioni
paigaldust. Maci paigaldaja kontrollib täpset lähteversiooni, rakenduse teste
ja ehitust, rakendab andmebaasiosa ühe katsega ning kinnitab tulemuse eraldi
lugemisega. Seejärel saadab ta kontrollitud versiooni main'i. Raport
salvestatakse unikaalse nimega Downloads-kausta ja avatakse Finderis.

Kuni selle sammu raport ja sama versiooni Production pole kinnitatud,
jääb viimane vastu võetud paigaldus **6fa50f8**-ks. Värvide, külgkerimise ega
teenuste sammu ei ole vaja uuesti paigaldada. Varasem genereeritud
tööüleandmine kirjeldab värvide sammu; käesolev dokument annab hilisema
kasutajajuhise ja töö ulatuse. Pildifailide vana hooldusteade ja pakkumiste
esiletõstmine ei kuulu käesolevasse parandusse.
