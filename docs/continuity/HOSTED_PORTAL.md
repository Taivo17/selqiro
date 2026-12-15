# Selqiro — pildihoolduse parandus vastu võetud, Uudised järgmine

Seis: 15.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`.

## Kinnitatud tulemus

Minu ala lühivaated ja kustutamine `6f10bd2` on paigaldatud ning kasutaja
poolt töölaual kinnitatud. Verceli sama commit on Ready / Production.

Pildihoolduse koondpäringu eraldi SQL-parandus lõpetati 14.12 kell 23:51
Tallinna aja järgi. Raport kinnitab ühe kirjutuse, sõltumatu järelkontrolli
ja kolme aktiivse profiili eduka koondarvutuse. Rakenduse lähtekood ning
main/Production jäid `6f10bd2` peale; uut deployment’i sellest ei järeldata.

Täpsed tõendid: `photo-cleanup-summary-accepted-20261214.json`.

## Praegu pole uut Terminali käsku

Lõpetatud parandust ega Minu ala ja teadete paigaldajaid ei korrata.
Väljastatud ZIP-id ja algsed päevikud säilivad. 15.12 kasutaja lubas paranduse
lähtekoodi ning minimeeritud vastuvõtu GitHubi salvestada. Ajutise töökausta
kadumise tõttu taastati sama väljastatud ZIP Library-st ning kontrolliti
selle räsid ja raporti seos uuesti kohalikult. Kadunud algseid testifaile
ei esitata taastatuna: uus taastamistõend on eraldi
`proofs/photo-cleanup-summary-20261214/recovery-20261215.json`.

## Alles olev koristusjärjekorra banner

Uuem HTTP 200 / no_work kuvatõmmis ja pending=3 / blocked=1 banner on eraldi
koondpäringu ajapiirist. Need on hallatud pildiobjektide/järjekorra arvud,
mitte tõend kolme vana aegunud kuulutuse kohta. Kasutaja kustutab vana
testisisu ise; vana sisu migratsiooni ega masskustutust ei tehta.
Piiratud järjekorra klassifikatsioon jääb avamiseelseks tööks:
`../architecture/photo-maintenance-backlog-20261214.md`.

## Järgmine tooteetapp

Päris **Uudised** ühendab aktiivse profiili enda avalikud kuulutused ja teated
ning tema jälgitavate profiilide avaliku sisu. Tavakuulutused ja hobusepakkumised
on esimeses ulatuses; teenuste ja töö sündmusleping lisandub eraldi.

Üks avaldaja saab ühe ploki, kuni neli kuulutuse eelvaadet ja eraldi teate.
„Vaata kõiki” peab avama sama perioodi ja avaldamispiiri sisu; detailist
naasmisel säilib koht. Mustandid, blokeeritud või peidetud sisu ei ilmu.
Uue koodi paigaldamiseks koostatakse uus kontrollitud pakk; enne seda
pole kasutajal vajalik ühtegi vana käsku uuesti käivitada.
