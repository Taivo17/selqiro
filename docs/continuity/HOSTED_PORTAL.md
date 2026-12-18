# Selqiro — kompaktne otsing esiletõstmise aluseks

Seis: 18.12.2026 Europe/Tallinn. Uudiste logode ja tööpakkumiste
versioon **46d5142** on vastu võetud. Käesolev töö teeb Kuulutuste,
Teenuste ja Töö lehe ülaosa kompaktsemaks.

## Viimane vastu võetud paigaldus

Main/Production: `46d5142395e1a57f60e72d4c713120ff0c5bd747`, puu
`f5c12ba92234ef7485cb3c6ba6ef42bfe7256de3`. Kasutaja kinnitas 17.12:
„logod on olemas ja töö on olemas”. Lõpetatud Maci raport seob sama
lähtekoodi 104/104 testi, build’i, ühe SQL-paigalduse ja eraldi readback’i
ning kontrollitud main-pushiga. Ready / Production ja nähtavad logod/töö
on kasutaja eraldi kuvatõmmiste tõendid. PR #25 on ühendatud.

Minimeeritud vastuvõtt: `news-jobs-logos-accepted-20261217.json`, võetud
muutmata kujul 17.12 dokumentatsioonikandidaadist `1e1273b` (PR #26).
Selle lõpetatud Uudiste sammu jaoks korduspaigaldust pole vaja.

## Käesolev kandidaat

Tööharu: `work/otsingu-ruum-20261218`, alus **46d5142**.

Märksõna, nupp Filtrid ja valitud riigi/piirkonna lühikokkuvõte jäävad
nähtavale. Täpsemad asukoha-, kategooria- ja töövalikud avanevad paneelis.
Pikk otsingujuhis ja suured valikukastid ei lükka tulemusi lehe algusest
kaugele. Teenuse ja töö lisamise nupud eemaldatakse otsingulehe päisest;
Minu ala ja telefoni alumine Lisa otsetee säilivad.

Esiletõstetud pakkumiste kokkulepitud paik on kompaktse otsingu järel enne
tavalisi tulemusi. Need peavad järgima sama riigi, päringu ja kategooria
piire; sama pakkumine jääb tavaloendis loomulikku järjekorda ühe korra.
Selles kandidaadis tasulist esiletõstmise ostu ega reklaamikampaaniat ei
aktiveerita. Hinda ja kestust pole numbriliselt kinnitatud. SQL, Energy,
Storage ja avaldamisõigused jäävad selle kujundussammu ulatusest välja.

## Kontrollide hetkeseis

Kandidaadi sihitud rakendustestid: **47/47 läbisid**, ebaõnnestunud ja
vahele jäetud teste pole. Kõigi 11 muudetud TS/TSX faili ESLint läbis.
Värske Next.js 16.4.6 build lõpetas koodiga 0 koos tüübikontrolli ja nõutud
teedega; build ID `vAsY_iTUX3oChGlnmFDVy`.

Brauseris läbisid **20/20 juhtu** laiustel 1280, 390 ja 320 px tegelike
komponentide ning tootmis-CSS-iga. Avalikud transpordid ja Nexti
navigeerimise/autentimise/keele piir olid sünteetilised kontrollitud
asendused. Lehevigu ega kontrolli ajal allikate muutumist ei olnud.
See tõendab kohalikku kasutajaliidest; päris telefon ja Production on
paigaldusjärgsed eraldi kontrollid.

Minimeeritud koond: `proofs/compact-discovery-20261218/verification.json`.
Toorraportid ja kuvatõmmised jäävad privaatseks. GitHubi maini värske
lugemine kinnitas endiselt 46d5142. Uut Maci jooksu ega Productioni
paigaldust ei ole tehtud.

## Uue paki kasutus

Paigalduspaki koostaja: `scripts/releases/compact_discovery/package.py`.
Väljastatava paki manifest seob täpse kandidaadi ja puu, mille ainus vanem
on 46d5142.
Käivituskäsu kasutamise eeldus on valmis kontrollitud ZIP-i väljastamine.
Pärast ZIP-i lahtipakkimist Downloads-kausta:

```bash
python3 -I -B "$HOME/Downloads/selqiro-otsingu-ruum-20261218/uuenda.py" --publish
```

Paigaldaja nõuab puhast kohalikku main-haru, täpset lähteversiooni ja sama
GitHubi kandidaati, kontrollib teste/üleandmist/build’i ning saadab alles
seejärel sama commit’i main’i. Andmebaasi paigaldamist siin pole. Raport
salvestatakse unikaalse nimega Downloads-kausta ja valitakse Finderis.

Saada käsu `SAADA SEE FAIL:` real nimetatud raport; kui seda ei teki, saada
STOP-rida. Uus Maci raport, sama commit’i Ready / Production ning
arvuti/telefoni otsingu tegelik kasutus kinnitatakse eraldi.

Tööjärg jätkub kompaktse otsingu järel esiletõstmise, siis reklaamide ning
avamiseelse lõpetamisega. `PRODUCT_WORK_QUEUE.md` säilitab varasema pikema
tööjärje ja ajaloo; selle 15.12 etapi staatust täpsustab käesolev 18.12 seis. Varasemate
dokumentide paigalduskäske ei käsitleta tänase järgmise tegevusena.
