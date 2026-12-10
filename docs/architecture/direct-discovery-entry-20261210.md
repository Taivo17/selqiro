# Selqiro avaneb kohe kuulutuste vaates

## Kasutaja kokkulepe

10.12.2026 saatis kasutaja varasema vestluse väljavõtte ja täpsustas, et eraldi
avaleht jääb ära. Üldaadress ja logo peavad avama kuulutused; teenused ja töö on
ühe valiku kaugusel. Päris pakkumised peavad avanema ka tühja märksõnaga.

Eelmine `8d4e143` paigaldus ja Ready / Production on tehniliselt kinnitatud,
kuid selle eraldi otsinguvormiga avaleht ei vastanud kokkuleppele. See töö
parandab tõlgenduse. Senised fotode, mustandite, avaldamisaja ja telefoni
asukohaotsingu vastuvõtud säilivad. Raporti ja täpsustuse tõendipiirid on
`docs/continuity/home-search-installation-20261210.json` failis.

## Sisenemine ja navigeerimine

- `/` ja `/v2` suunavad otse olemasolevale `/v2/products` lehele. Omaette
  tervitus- või otsingu saatmise vaadet nende vahel ei ole.
- Varasema jagatud `/v2?tab=services` või `tab=jobs` lingi üks kehtiv liik
  avab vastava tulemuste lehe. Tundmatu või korduv `tab` avab kuulutused.
- Ümbersuunamine säilitab kõik ülejäänud päringu väärtused, sealhulgas kordused,
  märksõna, riigi, keskpunkti ja valdkonna filtrid. Need lähevad olemasoleva
  sihtlehe kontrollidesse. Vigast riiki või riigita keskpunkti ei parandata
  vaikimisi laiemaks Eesti otsinguks.
- Logo ja „Leia” viivad otse kuulutustesse. Rubriikide vahel säilivad
  märksõna, riik ja avalik kinnitatud keskpunkt; valdkonna enda filtreid ega
  leheküljeviiteid teise rubriiki ei kanta.
- Arvuti päises on üks valikurida: Kuulutused / Teenused / Töö. Aktiivne
  rubriik on tähistatud. Sama rida ei kordu lehe sisus.
- Telefonis on rubriigid tulemuste kohal ning alumises menüüs Leia / Lisa /
  Sõnumid / Minu ala. „Lisa” säilitab rubriigi olemasoleva lisamistee.
  Päris Uudised lisandub järgmises tooteetapis.

## Olemasolev otsing jääb aluseks

Tulemusi loeb sama `ListingSearchPage` ja `useLocationResults`, mis töötas
juba `/v2/products` aadressil. Märksõna ega linna valimine pole tulemuste
esimese lugemise eeltingimus. Uus külastus kasutab nähtavat Eesti riigivaadet
ja senist uuemate avaldamiste järjestust. Kinnitatud keskpunkt kasutab sama
riigi kaugusjärjestust. Riigi piir, nähtavuse reeglid ja serveri piiratud
leheküljed ei muutu.

Kanoonilised tulemuste aadressid säilitavad detailivaate tagasitee ja senise
klõpsatud lehe/kerimiskoha taastamise. Otselinki ei asenda salvestatud
profiilikoht. Otsingukoha muutmine ei kirjuta profiili.

`discoveryEntryHref` on mõlema serverilehe ühine väike ümbersuunamise moodul.
Nexti lubatud `searchParams` Promise oodatakse enne sihi koostamist ära.
Vana avalehe komponendid jäävad selles piiratud paranduses kasutamata;
ükski avalik leht neid enam ei ava. Nende varasemad tõendifailid on ajalugu,
mitte uue algvaate vastuvõtt.

## Kontroll ja väljalase

Sihitud kontrollid katavad mõlema päris serverilehe ümbersuunamise, korduvad
ja vigased lingiparameetrid, ühise otsingu säilimise ning senise asukoha- ja
lehekülje loogika. Brauseris kasutatakse tegelikke tulemuste komponente koos
kontrollitud sünteetiliste vastustega; eraldi päris Nexti tootmisserver
kontrollib marsruute ja navigeerimist. Need ei ole uus Productioni ega
kasutaja telefoni katse. Täpsed läbimised ja räsid on
`tests/direct-discovery/proof/verification.json` failis.

Uus ainult lähtekoodi paigaldaja lähtub täpsest `main 8d4e143` puust ja teeb
Macis kontrollid ning värske ehituse enne commit'i/push'i. Andmebaasi,
Storage'i, sõltuvuste ega teenuse seadistuse muudatusi pole. Väljalaske
praegune seis ja üks käsk on `docs/continuity/HOSTED_PORTAL.md` failis.

Järgmine etapp pärast selle algvaate vastuvõttu on profiili tutvustus,
jälgimine, piltidega teated ja päris Uudised. Esiletõstmised, reklaamid,
maksevood ja konto sulgemine järgivad taastatud tööjärjekorda.
