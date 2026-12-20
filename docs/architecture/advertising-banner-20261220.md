# Valmis reklaampilt ja paigutamine — 20.12.2026

## Kasutaja soov ja lahendus

Kasutaja tõi Auto24 päisereklaami näiteks ning soovis Selqiros madalamat laia
reklaamiriba. Ettevõte saab kasutada enda valmis kujundatud pilti, millel on
logo, tekst ja pakkumine. Pildi paigutamine peab meenutama profiili taustapildi
ja profiilipildi paigutamist. Avaliku reklaami kavandis viib kogu bänner
kontrollitud sihtlehele.

Reklaami koostamisel on kaks kujundust:

- **Valmis reklaampilt** — uue mustandi vaikevalik. Pilt saab kogu reklaamiala;
  Selqiro ei paiguta selle peale uut pealkirja ega suurt nuppu.
- **Pilt ja tekst** — senine kaart jääb kasutatavaks foto või logoga reklaamile.
  Vanad salvestatud mustandid avanevad selle kujundusega.

Mõlema juures jäävad nähtavale reklaami märgis, reklaamija nimi ja sihtdomeen.
Kasutaja täpsustas pärast esimest paigaldust: valmis reklaampildi all ei
näidata pealkirja ega lisakirjeldust ka telefonis. Reklaamija paigutab kogu
nähtava pakkumise teksti valmis kujundusse. Lühike pildikirjeldus säilib
ainult ekraanilugejale ning on mõlemas vaates visuaalselt peidetud.
Pealkirja ja lühikirjelduse nähtav esitus kuulub „Pilt ja tekst” kujundusele.
Selle kirjelduse vormiväli on bänneri puhul peidetud; väärtus jääb mustandisse
alles, et kujunduse tagasivahetamine seda ei kaotaks. Salvestusvorming V3
ning selle andmebaasivalidaator ei muutu.

## Mõõdud ja telefon

| Vaade | Bänneriala suhe | Soovituslik kujundus |
| --- | --- | --- |
| Arvuti | 5 : 1 | 1600 × 320 px |
| Telefon | 2 : 1 | 960 × 480 px |

Need on Selqiro kujundusvalikud, mitte teise portaali standard ega kohustuslik
üleslaadimismõõt. Arvuti bänner on madal riba. Telefoni puhul on suurem kõrgus
abiks reklaami sõnumi esitamisel.

Esimene versioon kasutab ühte pilti. Mõlemal vaatel on eraldi paigutus.
**Näita tervet pilti** on vaikimisi: ükski serv ei kao. Teistsuguse kuvasuhtega
pildil võib bänneriala servades jääda tühja ruumi. **Täida ala** on teadlik
valik ja võib osa pildist välja lõigata. Liigutamine ja suurendamine ei suuda
muuta pildile joonistatud teksti paigutust.

Laia kujunduse kogu teksti säilitamine ei taga, et väike tekst on telefonis
loetav. Reklaamija peab kontrollima telefonivaadet. Eraldi telefoni jaoks
kujundatud teine pilt jääb hilisemaks laienduseks, mis vajab päris teise
meediaobjekti omandi-, salvestus- ja koristuslepingut.

## Pildi paigutamine

Paigutamine kasutab olemasoleva profiilipildi tuttavat mustrit: tervikpilt või
ala täitmine, lohistamine, klaviatuuri nooled, suurenduse ning horisontaalse ja
vertikaalse paigutuse liugurid, lähtestamine, rakendamine ja tühistamine.
Geomeetria kasutab jagatud `coverFit` funktsioone. Tavaline eelvaade ei võta
telefoni püstkerimist üle; lohistamine on ainult paigutamise vaates.

Paigutus on algse normaliseeritud pildi suhtes mittedestruktiivne. Kohendatud
vaadet ei lõigata uuesti uueks üleslaaditavaks pildiks. Uus valitud pilt
lähtestab mõlema vaate paigutuse; sama pildi salvestamise teadlik korduskatse
säilitab paigutuse. Rakenda muudab kohalikku mustandit. Kontole kirjutab
endiselt ainult **Salvesta mustand**.

## Salvestusleping ja ühilduvus

Reklaami sisuvorming V3 on `{version: 3, fields, presentation}`. `fields` sisaldab
seniseid üheksat tekstivälja. `presentation` sisaldab kujundust `card|banner`
ning eraldi `desktop` ja `mobile` väärtusi:

```
{mode: "contain" | "cover", focus_x: 0..1000, focus_y: 0..1000, zoom: 1000..2000}
```

Arvud on täisarvud. UI kohendab kasutaja liigutusi lubatud vahemikku; loetav
või saabuv salvestatud leping peab olema täpselt kehtiv. Vigast salvestust ei
muudeta vaikimisi mõneks teiseks kujunduseks. V1 brauserimustand ja V2
serverimustand loetakse senise kaardi vaikepaigutusega; uus salvestus on V3.

Paigutus kuulub samasse sisurevisjoni kui tekst, sihtlink ja pildi viide.
Omaniku kontekst, CAS, ebaselge kirjutuse eraldi lugemine, privaatse pildi
õigused ja kustutatud mustandi kaitse säilivad. Paigutuse muutmine ei laadi
sama pilti uuesti üles.

Uus `advertising-banner-v1` väljalase asendab ainult olemasoleva
`advertising_drafts_private.valid_fields(text)` kontrolli, et see võtaks vastu
V2 ja V3. Tabeleid, kasutajaandmeid, Storage'i reegleid ega RPC allkirju ei
muudeta. Täpne lähteseis, üks tehinguline muudatus ja sõltumatu järelkontroll
kuuluvad paigaldusse. Ajalooline `advertising-drafts-v1` väljalase säilib.

## Eelvaate ja avaldamise piir

See muudatus arendab privaatset mustandit. Eelvaade kasutab omaniku kohalikku
`blob:` pilti ning ei ava sihtlinki, loe näitamisi ega avalda reklaami.
Avaliku reklaami kogu bänner on kavandatud ühe ligipääsetava lingina:
klaviatuurifookus peab olema nähtav ning link kuuluma kontrollitud
sisuversioonile. Teist kattuvat nuppu selle sisse ei lisata.

Järgmine avaldamise etapp peab siduma ülevaatusega ka kujunduse, mõlemad
paigutused ja pildi. Sisu, pildi või sihtlingi muutmine vajab värsket hinnangut.
Sihtlingi kontroll, inimülevaatus, hind, tellimus, Energy ning avalik
näitamine jätkuvad eraldi kinnitatud tööjärje järgi.
