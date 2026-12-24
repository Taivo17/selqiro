# Web Riski päevane päringupiir

Alus on 3370317 ja paigaldatud `advertising-review-hardening-v1` kataloog.
Selle lisanduse valmistab ette `build_release.py`. See kontrollib algse
kataloogipäringu, õiguste eelduse, CLI-valiku ja muudatuste kontrollsummasid.
Paigaldamiseks kasutatakse ainult selle versiooni pakki. Üksikut SQL-faili
ei käivitata käsitsi.

## Mida loetakse

Portaali kõigi reklaamide peale kokku saab ühe UTC kalendripäeva jooksul
kinnitada kuni 500 uut `lookup`-tööd. Arvestus käib enne välispäringut.
Loendur sisaldab päeva ja broneeringute arvu, lisaks ühe rea piirangut.
Kasutaja, ülevaatuse, reklaami või URL-i tunnuseid seal pole. Tabelil ei ole
kustutamisega seotud välisvõtmeid. RLS on sees ja otseõigused eemaldatud.

- Ainult uue `lookup`-rea lisamine kasutab koha. Tabeli päästik arvestab
  ka paigalduslukku oodanud varasema funktsiooni kirjutuse.
- Töö ja loenduri muutus kinnitatakse koos. Tagasi pööratud tehing ei maksa
  kohta. Hilisem kustutamine, võrgutõrge või pooleli jäänud töö kohta ei taasta.
- Korduva käsu tagastus, tulemuse lugemine ja vahemälust saadud vastus ei
  kasvata loendurit. Aegumine üksi ei algata uut kontrolli.
- Tegutseva konto senine 20 broneeringu piir sõltub allesolevatest töödest.
  Selle konto kohta eraldi püsivat ajalugu ei looda. Sama aadressi ooteaeg,
  teenuse ühine tõrkejärgne paus ja varasemad õiguskontrollid jäävad alles.
- Loendur ei mõõda Google’i arvet, päringute võrku jõudmise kellaaega ega
  teisi sama võtme või arvelduskonto kasutajaid.

## Üleminek ja taastumine

Paigaldustehing võtab tööde tabelile kirjutusluku. Algseisuks saab tänase
UTC päeva allesolevate broneeringute arv. Enne uuendust lõplikult kustutatud
töid ei saa tagantjärele lugeda. Esimene järgmise UTC päeva broneering alustab
uut arvestust. Kella tagasi keeramine ega üle südaöö oodanud vana kirjutus
ei saa eelmise päeva mahtu uuesti avada.

Lukkude järjekord on teenuse ühine olek ja seejärel päeva loendur. Kui
loendur puudub, jääb senistest töödest väiksemaks või ei kasva töö lisamisel,
ei tagasta funktsioon välispäringu luba. Tundmatu andmebaasiseis peatab
paigalduse. Automaatset parandamist ega nullimist ei ole.

Paigaldaja nõuab täpset kataloogi, õigusi ja toimivat algseisu. Kõige rohkem
ühele kirjutusele järgneb eraldi kontroll. Paigaldushetkel peab loendur
olema täpselt võrdne vastava päeva tööde arvuga. Hiljem võib loendur olla
kustutamise tõttu suurem. Kontrolli väljund ei sisalda reklaame ega võtmeid.

## Kohalik kontroll

`node --test --test-concurrency=1 tests/advertising-lookup-budget/sql/*.test.mjs`

Isoleeritud PostgreSQL 17.6 kasutab varasema reklaamimooduli tegelikke
funktsioone ja sünteetilisi andmeid. Testid sisaldavad muu hulgas viimase
koha võistlust, UTC päevavahetust, uut ja paigalduse taha jäänud kirjutust,
kustutamisi, tehingu tagasipööret, täpset algseisu, katkenud kontrolli,
vigast päästikut ja sõltumatut tagasilugemist. Kataloogi tervikräsi ja
SQL-failide räsid on failis `expected-contract.json`.
