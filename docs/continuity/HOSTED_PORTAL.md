# Selqiro — paigaldatud esiletõstetud rida ja Minu ala lisandus

Seis: 18.12.2026 Europe/Tallinn. Viimane vastu võetud Production ning eraldi
loetud remote main on **f60de21**. Uus tööharu on
`work/esiletostmine-minu-alas-20261218`.

## Tegelikult paigaldatud alus

Commit: `f60de21fc14d504c861c144edb7857a81dbe6174`.
Puu: `91c0d7300600d19e3d1080ee22629e5e4e9e183d`.

Kasutaja Maci jätkamise raport lõppes 18.12.2026 kell 19.33.37 Eesti aja järgi.
See kinnitab lõpetatud jooksu, 84/84 testi, üleandmiskontrolli, sama sisendiga
värsket Next.js 16.4.6 build'i, üht andmebaasikirjutust, eraldi tagasilugemist
ning sama commit'i kontrollitud main-pushi. Raporti faasid, päringute räsid ja
nonce'id võrreldi tegeliku väljastatud paki manifestiga. Algne päevik säilis.

Paigaldatud esiletõstmise kataloogi räsi:
`3bfb6d5329d898a6fa2b031f553d11dac5ef3efb24745d7b6a5ac482ada322b4`.
Kasutaja Verceli pildil on sama **f60de21 Ready / Production**. Raporti enda
Verceli/brauseri väljad on NOT_CHECKED; pilditõend on eraldi. Minimeeritud
vastuvõtt: `featured-discovery-accepted-20261218.json`.

Varasem `51cb64f` esimene paigaldus peatus standardse HMAC-ülekoormuse
puudumise tõttu lähtelepingus. See põhjus parandati täpselt, tundmatute
erinevuste keeldu lõdvendamata. Vana peatumise dokumendid ja jätkamispakk
säilivad ajaloona; nende käsku pole uue töö jaoks vaja korrata.

## Miks Esiletõsta-nuppu veel ei olnud

Paigaldatud versioon sisaldab Kuulutuste, Teenuste ja Töö esiletõstetud ridu,
kuid ainult privaatset administraatori TEST-toimingut. „Minu alasse”
esiletõstmise valikut selles etapis ei lisatud. Pakkumiste paigaldusjärgne
automaatne esiletõstmine puudub; sobivate õigusteta rida ei võta ruumi.

Kasutaja kinnitas järgmise töö: **esiletõstmine peab olema lihtne ja arusaadav**.
Uus lisandus seob pakkumise juures nupu **Esiletõsta**, teadliku tasuta
1/3/7-päevase perioodi valiku, täpse lõppaja, kinnituse ja lõpetamise.
Kasutajateekond ja katkestuste käsitlus: `docs/featured-management.md`.

## Uue lisanduse piirid

Esimene versioon kasutab olemasoleva aktiivse administraatori tasuta TEST-õigust
tema oma aktiivse profiili pakkumisel. Kasutaja tegelikku hosted-administraatori
liikmelisust pole siin kinnitatud. Konto, millel õigust pole, näeb selget
saadavuse teadet. Paigaldaja ei lisa administraatoriõigust, ei aktiveeri päris
pakkumisi, ei võta makset ega debiteeri Energiat.

Server kontrollib Bearer-kasutajat, aktiivset profiili, liikmelisust, konto
saadavust, administraatoriõigust ja pakkumise omanikku. Uus kitsas SQL-lisandus
kutsub senist TEST-granti/revoke'i. Vana õiguse tabelid ja funktsioonid säilivad.
Ebaselge kirjutusvastuse järel tehakse ainult sama operatsiooni lugemine.

## Üks järgmine paigaldus

Pakk: `selqiro-esiletostmine-minu-alas-20261218.zip`.
Koostaja: `scripts/releases/featured_management/package.py`.
Käivitamine: paki README `uuenda.py --publish` käsk kasutaja Macis.

Pakk on seotud ühe täpse uue commit'i ja teadaoleva `f60de21` lähtega. Kontrollid
toimuvad enne kõige rohkem üht SQL-kirjutust; tulemus loetakse eraldi tagasi.
Main'i läheb alles sama kontrollitud kandidaat. Pakki, käivituse päevikut,
toorraporte ega kasutaja faile ei kirjutata tagantjärele ümber.

Uue halduslisanduse Maci raport, sama commit'i Verceli Ready / Production ja
päris kasutaja tegevuskatse on eraldi vajalikud. Kohalik sünteetiline brauseri
või PostgreSQLi kontroll ei tõesta neid. Pärast paigaldust vali Minu alas üks
oma avaldatud pakkumine, kinnita tasuta TEST ning kontrolli rida, lõpuaega ja
lõpetamist arvutis ja telefonis.
