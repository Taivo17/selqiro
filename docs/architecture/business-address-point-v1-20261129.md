# ASUKOHT-1C — ettevõtte kinnitatud aadressipunkt

29.11.2026. Käesolev muudatus täiendab olemasolevat profiilivormi ja
avaliku profiili kaarti. Põhiasukoha asula/piirkonna leping säilib.
Täpne tööseis ja järgmine tegevus on `docs/continuity/CURRENT_STATE.json`-is.

## Vastu võetud lähtealus

- Hoidla: `https://github.com/Taivo17/selqiro.git`, `main`.
- Commit: `ae2f51c8528ffcd5642c19b90cbc43d3d246bce4`.
- Puu: `423de219e15148d88f42ba88b2a08bd95c1d3828`.
- Pealkiri: `Show privacy-aware public profile location map`.
- 28.11 Maci raport: 1 420 116 baiti; SHA-256
  `45cd2f685c15f2b09a160810f104d77fbdd304e6a6e14e9df59a33faa7f2dd80`.
  Raport kinnitab ühe SQL rakendamise, pärast-COMMIT kinnituse, eraldi
  järelkontrolli ning kontrollitud commit/push-i.
- Kasutaja 29.11 lisatud Verceli pilt näitab sama commiti Ready / Production
  ning kasutaja kinnitas: „kaart on olemas”. See kinnitab kasutaja täheldatud
  kaardi toimimist; sellest ei tuletata kõigi varasemate vastuvõtujuhtude läbimist.
- 29.11 ühendatud GitHubi lugemine ja värske Git-kloon kinnitasid sama `main`-i.
  See ei tõenda kasutaja Maci praeguse tööpuu või tootmise andmebaasi hetkeseisu.

Varasem `CURRENT_STATE.json`, sellest genereeritud üleandmine ja
`HOSTED_PORTAL.md` säilivad muutmata kataloogis
`docs/continuity/history/public-profile-map-accepted-base-ae2f51c-20261129/`.
Seal olevad käivitamisjuhised on ajalugu.

## Omaniku kasutustee

1. Ettevõte valib profiilis kinnitatud linna või piirkonna ning täpse
   aadressi avaldamise. Olemasolev aadressitekst jääb omaniku kontrollida.
2. „Leia aadress kaardil” otsib ainult valitud riigis ja valitud koha piires.
   Päringut ei saadeta iga klahvivajutuse järel.
3. Omanik valib tulemuse, vaatab kaarditähist ja kinnitab „Kasuta seda punkti”.
   Otsing ega eelvaade üksi profiili ei salvesta.
4. Senine profiili salvestusnupp salvestab teksti, põhiasukoha ja punkti
   ühe revisioni ning ühe andmebaasitehinguga.
5. Avalik profiil näitab kinnitatud punkti. Suurema kaardi ja Google Mapsi
   link avavad sama punkti. Kinnitamata aadressi korral jääb piirkonnakaart
   ning senine aadressiotsingu link.

Pakkuja vormindatud aadress on valiku selgitus, mitte uus profiiliaadressi
autoriteet. Omaniku teksti ei asendata otsingutulemusega. Punkti saab eraldi
eemaldada, jättes avaliku aadressiteksti alles.

Tühi või ebatäpne otsingutulemus ei muutu hoonepunktiks. Omanik saab aadressi
täpsustada või säilitada piirkonnakaardi. Uus lahendus ei luba hoone täpsust
pelgalt selle põhjal, et vanas tekstiväljas on tänav ja majanumber.

## Avaldamine ja privaatsus

`SelectedLocation` jääb täpselt seniseks: asula või piirkond, Geoapify
`city/county/state`. Ettevõtte uus `BusinessAddressPoint` on eraldi tüüp;
eraisiku asukohavalidaatorit ei laiendata.

Täpset punkti saab valmistada ja valida ainult ettevõtte omanik. Uus
salvestatud valik nõuab `location_visibility=exact`. Eraisiku piir kehtib
serveris ja andmebaasis ka siis, kui klient proovib saata omatehtud päringut.

Nähtavuse muutmine peidetuks või linnaks võib säilitada omaniku varem kinnitatud
punkti, et hiljem poleks sama aadressi uuesti otsida vaja. Avalik RPC tagastab
sellisel juhul `address_point=null`; peidetud asukohal on ka `location=null`.
Avalik komponent teeb omakorda nähtavuse ja andmete kooskõla kontrolli.

Avalik lugemine kasutab sama kanoonilist `get_store_by_slug` õigusteed:
konto kättesaadavus, aktiivne identiteet/ettevõte ja mõlemasuunalised
blokeeringud säilivad. Puuduv kanooniline profiil ei avane vana slug'i varutee kaudu.

Avalik punkti projektsioon sisaldab ainult riigikoodi, omaniku aadressiteksti,
pakkuja vormindatud aadressi ja kahte koordinaati. Pakkuja ID, valiku ID,
tõend ja vanad profiilitabeli `lat/lng` väljad jäävad välja.

Kaardipaanid tulevad OpenStreetMapist; iframe saab koordinaadid alles siis,
kui kasutusvaates on selle punkti kuvamine lubatud. Geokodeerimise API võti
ega kasutaja autentimistõend ei lähe kaardi URL-i. Kaardi teenusevea korral
jääb alles suurema kaardi link; väline kaarditeenus ei ole Selqiro salvestuse osa.

## Üks salvestus ja ühilduvus

Uued omaniku RPC-d on `get_my_profile_editor_v3` ja `save_my_profile_editor_v3`.
Mõlema tulemuse täpne kuju on `{profile, location, address_point}`.
V3 kirjutus kutsub senist V2 salvestust täpselt üks kord. V2 kasutab senist
V1 tekstivalideerijat ja revisionit; aadressipunktil ei ole teist revisionit.

Vana V2 vastuse kuju ei muudeta, sest juba avatud brauser võib kasutada
kaheväljalist ranget parserit. Senised serveri `/suggest` ja `/save` rajad
ning avalik `get_public_profile_location_v1` säilivad. Uus klient kasutab
`/address-suggest`, `/save-v3` ja avalikku `get_public_profile_location_v2`.

Uus privaatne skeem `profile_address_private` sisaldab ainult punkti ja
lühiajalisi valmistatud valikuid. Tabelite RLS on lubatud ning `anon`,
`authenticated` ja `service_role` ei saa tabeleid otse lugeda ega kirjutada.
Teenuse roll saab kasutada ainult piiratud valikuvalmistamise RPC-d;
omaniku salvestus toimub kasutaja tokeniga.

Punkt on seotud kogu kinnitatud piirkonnaväärtuse ja salvestatud aadressitekstiga.
Andmebaasi invalidatsioonid katavad ka vanad kliendid:

| Muutus | Kinnitatud punkti käitumine |
| --- | --- |
| Aadressiteksti muutus | Vana punkt eemaldatakse |
| Kogu piirkonnaväärtuse muutus, ka sama linnanimega | Vana punkt eemaldatakse |
| Piirkonna või profiilirea eemaldamine | Punkt kaob viite kaudu |
| Nimi, kirjeldus või veebiaadress muutub | Punkt säilib |
| Nähtavus muutub peidetuks/linnaks | Punkt võib omanikule säilida; avalik punkt kaob |
| Uus tekst, piirkond ja uus punkt samas V3 salvestuses | Vana punkt asendub pärast V2 delegatsiooni atomaarse uue valikuga |

Puuduva või vastuolulise punkti asemel ei kasutata `(0,0)`, vana koordinaati
ega profiili piirkonnakeset hoone tähisena. Tegelik nullkoordinaat on lubatud,
kui see pärineb kehtivast kinnitatud tulemusest.

## Otsingu- ja valikutõend

Server kasutab olemasolevat `GEOAPIFY_API_KEY` seadistust ning Geoapify
aadressiotsingut. Korraga rakendatakse riigi- ja valitud `place_id` filtrit;
IP-põhine riigieelistus on välja lülitatud. Tühi tulemus ei laienda otsingut
teise riiki või piirkonda. Kuni viis tulemust, piiratud vastusemaht ja tähtaeg.

Uus pakkuja normaliseerija nõuab `building` või `amenity` tulemust koos
tänava, majanumbri, riigi, koordinaatide ja pakkuja ID-ga. Üksnes `street`
või `city` tulemus ei sobi. Omaniku visuaalne kinnitus jääb vajalikuks:
geokodeerija vaste ei tõenda iseseisvalt ettevõtte tegevuskohta.

Eraldi HMAC-tõend seob kasutaja, aktiivse identiteedi, oodatud profiilirevisioni,
kogu piirkonnaväärtuse, algse normaliseeritud aadressiteksti ja kandidaadi.
See on seotud ka projekti ja rakenduse päritoluga ning kehtib 30 minutit.
Salvestuse ettevalmistatud DB-valik kehtib kuni 15 minutit, on sama revisioni
ja omanikuga seotud ning tarbitakse ainult eduka tehingu sees.

Asula- ja aadressiotsing kasutavad ühist olemasolevat päringueelarvet.
Uuel valmistatud aadressivaliku tabelil on oma 20 ootel valiku piir kasutaja
kohta. See ei ole koos vana asulavalikute tabeliga ühine 20-valiku piir.

Kliendi muutmatu ootel salvestus sisaldab ka aadressipunkti. Kadunud vastus
ei põhjusta automaatset korduskirjutust: kontrollitakse tegelikku tulemust.
Sama aadressitekst ilma sama punktita ei kinnita salvestust. Identiteedi,
revisioni, aadressi või piirkonna muutus sulgeb vana aadressiotsingu tulemused.

## Valideerimine ja paigaldus

SQL-i native-katse kasutab eraldatud PostgreSQL 17.6 andmebaasi, sünteetilisi
kontosid ja tegelikke rakendusrolle. Kontrollitakse CAS-konkurentsi eraldi
ühendustega, valikute õigusi/aegumist, ühe revisioni salvestust, rollback'i,
vana kliendi invalidatsioone ja avaliku lugemise privaatsust. Tootmise
andmeid nende testide jaoks ei loeta ega muudeta.

Uuendaja kontrollib enne Maci kirjutusi lähtecommiti, kogu Giti puud/indexit,
tööpuud, kinnitatud remote'i, olemasolevaid sõltuvusi ja vastu võetud raporteid.
Värske fookustestide jooks ning production-build eelnevad SQL-ile. Värske
piiratud SQL-i eelkontroll peab vastama lubatud metadata seisule. Järgneb kuni
üks rakendamine, pärast-COMMIT kinnitus, eraldi verify ning commit/push.
Kinnitamata kirjutust ei korrata automaatselt.

Uus GitHubi ühendus annab praegusele arendustööle hoidla lugemise; sellest
ei järeldu automaatselt Supabase'i kirjutusõigust, Verceli deployment'i ega
kasutaja Maci muudatusi. Käesoleva ettevalmistuse täpsed testiarvud ja piirid
on tööseisukirjes ning paketi tõendifailides.

## Ulatusest välja jääv töö

Vanade pakkumiste geokodeerimist ega automaatset ümberkirjutamist ei tehta.
Profiili aadressipunkt ei muuda uue pakkumise eeltäitmise reeglit ega hakka
automaatselt asendama iga pakkumise enda asukohta. ASUKOHT-2, riigipiiriga
lähedusotsing ja ajutine teenusekoht järgnevad selle täienduse vastuvõtule.
Konto sulgemine, taastamine ja lõppkustutus jäävad eraldi pooleliolevaks tööks.

## Pakkuja tehnilise lepingu allikas

[Geoapify Geocoding API](https://apidocs.geoapify.com/docs/geocoding/) kirjeldab
riigi- ja koha filtreid, tulemuse tüüpe ning IP-eelistuse eemaldamist.
[Geoapify tingimused](https://www.geoapify.com/terms-and-conditions/) on
pakkuja kasutuse ja omistamise allikas. Kaardi- ja otsingu kasutajaliideses
säilivad vastavad Geoapify/OpenStreetMapi viited.
