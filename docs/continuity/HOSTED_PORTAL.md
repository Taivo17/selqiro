# Selqiro — telefoni vaate paigaldamine

Seis: 15.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`.

## Paigaldatud alus ja uus töö

Viimane kinnitatud main ja **Ready 57s / Production** on Uudiste
`cbf82d43a378e29ca8c94cd5f431bb838b2d01e6`. Selle Maci paigalduse 50 testi,
build, SQL-järelkontroll ja kahe profiili töölauavaade on vastu võetud failis
`profile-news-accepted-20261215.json`. Lõpetatud Uudiste paigaldajat ega SQL-i
uuesti ei käivitata.

Kasutaja hilisemad telefonipildid kinnitavad Uudiste kuvamist ning näitavad
kõrget päist, kaheks reaks jagunevaid kuulutusi ja pikka teate eelvaadet.
Uus tööharu `work/telefoni-vaade-20261215` muudab neid kolme kasutuskohta:

- Üks madal ühine päis: logo, aktiivne profiil ja valikute nupp. Keel ning
  väljalogimine on menüüs; alla kerides päis peitub, üles kerides naaseb.
- Ühe avaldaja kuni neli kuulutuse eelvaadet on telefonis üks küljele keritav
  rida. Detailist naastes tuuakse valitud kaart rea sees nähtavale.
- Teate eelvaade näitab kuni nelja tegelikku tekstirida; pikem tekst avaneb
  samas kaardis. Sama komponent on Uudistes ja avalikul profiilil.

Ühine päis katab ka kuulutused, teenused, töö, sõnumid ja Minu ala.
Andmebaasi, Storage’i, sõltuvusi ega kasutaja sisu see väljalase ei muuda.

## Üks uus paigalduskäsk

Laadi uus `selqiro-telefoni-vaade-20261215.zip` alla ja paki Downloads-kausta.
Tavapärases Terminalis käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-telefoni-vaade-20261215/uuenda.py" --publish
```

Pakett seob ühe uue commit’i täpse puu ja ainsa parent’iga `cbf82d4`.
Paigaldaja nõuab puhast canonical `~/selqiro` main-haru ja senist kontrollitud
GitHubi origin’i. Ta kontrollib ja paigaldab täpse kandidaadi, käivitab
26 sihitud testi, genereeritud üleandmise kontrolli ning ühe värske build’i.
Alles kinnitatud sisendite/väljundite järel saadetakse sama commit main’i.
Eelvaate PR-i enne selle jooksu lõppu ei ühendata.

Saada lõpus `SAADA SEE FAIL:` real nimetatud JSON-fail, mille Finder valib.
Kui raportit ei teki, saada kuvatud `STOP:` rida. Raporti üleandmise tõrge
võib tekkida juba lõpetatud paigalduse järel; päevik säilib ning uus käivitus
ei korda lõpetatud installi, build’i ega push’i. Ebaselget push’i kontrollitakse
ainult remote’i lugemisega. Vanu raporteid ja väljastatud pakke ei kirjutata üle.

## Kontrollitud ja veel kinnitatav

26 rakenduse testi, 16 muudetud TS/TSX faili ESLint ning värske Next.js 16.4.6
build läbisid. Build kasutas ainult sünteetilisi avalikke Supabase’i seadeid,
kontrollis tüüpe, genereeris 35 staatilist lehte ja 76 app-teed; kõik üheksa
nõutud V2 teed on olemas. Uue paigaldaja 20 kontrolli ja sõltumatu ülevaatus
läbisid; 11 vana runtime-mooduli baidid säilivad. Täpne tõend:
`proofs/mobile-layout-20261215/verification.json`.

Päris React/CSS brauserifixture kompileerus, kuid Chromiumi tegelik binaar
puudub. Ühtegi brauseri käitumiskontrolli ei käivitatud. Maci paigaldust,
Productionit ega päris telefoni selle kohaliku build’i põhjal ei kinnitata.

Pärast raportit ja sama commit’i **Ready / Production** seisundit kontrolli
telefonis kolme rühma:

1. Uudistes külgkerimine, viimase kaardi avamine ja tagasi tulles sama kaardi
   nähtavus. Teate neli esimest rida, „Näita kogu teksti” ja „Näita vähem”.
2. Alla kerides päis kaob, üles liikudes naaseb; aktiivne profiil ja
   keelemenüü on kasutatavad. Vaata sama käitumist ka teistes V2 vaadetes.
3. Vestluse ajalugu kerib; avatud klaviatuuriga jääb kirjutusväli nähtavale.
   Menüüd ja klaviatuurifookus ei tohi jääda peidetud päise taha.

Säilivad Uudiste galerii, perioodi avamise/tagasitee, vanemate 7 päeva ning
järgmise päris postituse teadliku värskendamise kasutuskontrollid. Staatilised
pildid ei kinnita nende nuppude klõpsamist. Seejärel jätkub kokkulepitud
esiletõstmise etapp.

## Säilivad piirid

Uudistes on aktiivse profiili enda ja praeguste jälgitavate avalikud
tavakuulutused, hobusepakkumised ning teated. Teenused ja töö lisanduvad
hiljem eraldi sündmuslepinguga. Nelja eelvaate piir, eraldi teade ja
serveris piiratud leheküljed säilivad.

Varem paigaldatud pildihoolduse SQL-koondparanduse vastuvõtt säilib.
`pending=3 / blocked=1 / no_work` on eraldi järjekorra seis; vana testisisu
kustutab kasutaja ise. Selle klassifikatsioon jääb avamiseelseks tööks:
`../architecture/photo-maintenance-backlog-20261214.md`.
