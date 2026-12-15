# Selqiro — Uudiste värvide paigaldamine

Seis: 15.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`.

## Paigaldatud ja kasutaja kinnitatud alus

**475cc07** on paigaldatud ning **Ready 27s / Production**. Lõpetatud Maci
raport, eraldi loetud GitHubi main ja ühendatud PR #21 kattuvad. Macis
läbisid 28 testi, üleandmise kontroll ning üks build; üks push ja selle
järelkontroll on kinnitatud. Kasutaja kinnitas telefonis vasakule-paremale
kerimise. Seda paigaldust ega sama telefoni kinnitust ei korrata.

Täpne vastuvõtt: `news-mobile-strip-accepted-20261215.json`.

## Mis muutub

Uudistes eristuvad sisuliigid Selqiro olemasolevate toonidega:
kuulutuste osa ja laiendatud kogu on heledal kollasel taustal, teated
roosal. Värviline ülaserv ja selge tüübinimetus aitavad sisu eristada.
Ühe avaldaja ühine raam jääb neutraalseks ning kuulutuse sisukaardid valgeks.

Telefonis säilib üks küljele keritav kuulutusterida, loetavad kaardid ja
järgmise kaardi serv. Teadete nelja rea eelvaade ning ühine mobiilipäis
säilivad. Praegune Uudiste voog sisaldab kuulutusi ja teateid. Teenuste
ning töö ühised toonid on juba olemas, nende lisamine voogu on eraldi töö.

## Üks uus paigalduskäsk

Laadi **selqiro-uudiste-varvid-20261215.zip** alla ja paki Downloads-kausta.
Tavapärases Terminalis käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-uudiste-varvid-20261215/uuenda.py" --publish
```

Pakett seob ühe uue commit’i täpse puu ja ainsa parent’iga `475cc07`.
Paigaldaja nõuab puhast canonical `~/selqiro` main-haru ja senist kontrollitud
GitHubi origin’i. Ta paigaldab täpse kandidaadi, käivitab **28 sihitud testi**,
genereeritud üleandmise kontrolli ning ühe värske build’i. Alles kinnitatud
sisendite ja väljundite järel saadetakse sama commit main’i. Eelvaate PR-i
enne selle jooksu lõppu ei ühendata. SQL-i ega sõltuvuste paigaldamist ei ole.

Saada lõpus `SAADA SEE FAIL:` real nimetatud JSON-fail, mille Finder valib.
Kui raportit ei teki, saada kuvatud `STOP:` rida. Raporti üleandmise tõrge
võib tekkida juba lõpetatud paigalduse järel; päevik säilib. Lõpetatud jooksu
kordamine ei korda installi, build’i ega push’i. Ebaselget push’i kontrollitakse
ainult remote’i lugemisega. Vanu raporteid ja väljastatud pakke ei kirjutata üle.

## Kontrollitud enne väljastamist

28 olemasolevat rakenduse testi, nelja muudetud TS/TSX faili ESLint ning
värske Next.js 16.4.6 build koos tüübikontrolliga läbisid. Build kasutas
ainult sünteetilisi avalikke Supabase’i seadeid; hosted-päringuid sellest ei
järeldata. Tegelik React/CSS brauserikomplekt läbis 13 kasutusjuhtu, sealhulgas
külgkerimise, klaviatuurifookuse, detailist tagasitee, päise/menüüd, teate
avamine/sulgemine ja vestlusala. Kasutusandmed olid kohalikud sünteetilised.

Õhukese paketisidumise viis kontrolli läbisid. Vastu võetud pakendaja ja
15 varasemat käitusfaili on muutmata; vana ZIP ja tõendid säilivad. Värvide
ning värske tootmis-CSS-iga paigutuse tõend on
`proofs/news-colors-20261215/verification.json` failis.

## Pärast sama commit’i Ready / Production seisundit

Vaata Uudistes kollast kuulutuste osa ja roosat teadet. Ka „Vaata kõiki”
vaade kasutab sama tüübi tooni. Telefonis jäävad kuulutused üheks
küljele keritavaks reaks. Piisab selle uue kujunduse tavapärasest ülevaatusest;
varasemaid edukaid paigaldusi ei korrata.

Minu ala ja pildihoolduse SQL-koondparanduse varasemad vastuvõtud säilivad.
`pending=3 / blocked=1 / no_work` järjekorra klassifikatsioon ning päris
telefoni sõnumivälja/klaviatuuri ülejäänud kontrollid on eraldi piiratud tööd.
Edasi jätkub kokkulepitud esiletõstmise etapp.
