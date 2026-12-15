# Selqiro — telefoni nähtava ala parandamine

## Kasutaja soov ja valik

15.12.2026 telefonipildid näitavad Uudiste avaldajate kuulutusi kahes reas,
kahe rea kõrgust püsivat päist ning kitsal ekraanil liiga pikka teate eelvaadet.
Kasutaja soovib küljele keritavat kuulutuste rida, rohkem nähtavat sisu ning
2–4 esimese tekstirea järel avamist. GitHubi salvestamise luba kehtib.

Valik on üks madal päiserida, mis alla kerides peitub ja üles kerides naaseb.
Logo, aktiivne profiil ja valikute nupp jäävad samale reale. Keelevalik ja
väljalogimine on valikute menüüs; profiili vahetab senine profiilinupp.
Alumine mobiilinavigatsioon säilib. Sama päis on kõigis V2 vaadetes.

## Ühise päise käitumine

- Muudatus rakendub alla 768 CSS-piksli laiuse korral. Töölaua navigeerimine
  ja nähtav keelevalik säilivad.
- Väikesed kerimise võnkumised ei peida/ava päist. Üles liikumisel tuleb päis
  tagasi väiksema läve järel kui alla liikumisel peitumine.
- Tavaline dokument säilitab päise koha lehe alguses, et sisu kõrgus ei
  muutuks. Peidetud läbipaistev päise ala ei püüa sisule mõeldud puudutusi.
- Avatud menüü, klaviatuurifookus ja vestluse sisestamine hoiavad vajalikud
  juhtnupud nähtaval. Suletud nupu puudutusfookus ei lukusta päist nähtavale.
- Kuulutuste kleepuv otsinguriba kasutab päise tegelikku nähtavat kõrgust.
- Vestluses juhib päist ainult märgitud sõnumiajaloo kerimine. Tekstikasti,
  galerii või menüü sisemine kerimine seda ei juhi. Vestluse olemasolev
  nähtava kõrguse mõõtmine saab peidetud päise ruumi juurde; lühikest ajalugu
  ei laiendata viisil, mis tekitaks peitmise/avanemise võnkumise.
- Vähendatud liikumise eelistus eemaldab päise animatsiooni.

## Uudiste kuulutuste rida

Ühe avaldaja kuni neli eelvaadet on telefonis üks brauseri enda horisontaalselt
keritav loend. Kaart kasutab 82% rea laiusest, kuni 18rem; järgmise kaardi
serv annab kerimisest märku. Püstkerimine jääb vabaks. Klaviatuuriga saab
samuti iga kaardini jõuda. Töölaua ruudustik ja kogu perioodi kuulutuste
vaade säilivad.

Detailist naastes tehakse olemasoleva kaardiankru järgi valitud kaart rea
sees nähtavaks ja seejärel taastatakse senine vertikaalne ankur. Täpset
horisontaalset pikslinihet eraldi ei salvestata. Uusi päringuid, sisu
brauserisse salvestamist ega lehekülje/sisu lepingu muudatust ei lisata.

## Teate eelvaade

Ühine teatekomponent näitab alguses kuni nelja tegelikku tekstirida.
Täistekst ja reavahetused säilivad. Kui tekst mahub, avamisnuppu pole.
Kui see ei mahu, avab „Näita kogu teksti” sama kaardi täieliku teksti ning
„Näita vähem” taastab eelvaate. Muutuv laius ja fondi laadimine mõõdetakse
uuesti. Sama komponent parandab Uudiste ja avaliku profiili teateid.

## Väljalase ja tõendipiir

Muudatus on kasutajaliidese väljalase olemasoleva `cbf82d4` paigalduse peale.
Andmebaasi, Storage’it, sõltuvusi ega kasutaja sisu ei muudeta. Uus Maci
paigaldaja kasutab muutumatut varasemat kontrollitud protsesside/Giti
runtime’i, kontrollib täpset kandidaati, teeb sihitud testid, handoff’i ja
värske build’i ning saadab alles seejärel sama commit’i main-harusse.

Kontrollid ja sisendiräsid: `../continuity/proofs/mobile-layout-20261215/verification.json`.
Brauserikatse kasutab päris React-komponente ja CSS-i koos sünteetiliste
konto-/andmevastustega. See ei tõenda päris telefoni klaviatuuri,
puutežestide, serveri õiguste või Productioni paigalduse tulemust.
Fixture kompileerus, kuid käivitamine peatus tegeliku Chromiumi binaari
puudumise tõttu. Ühtegi brauseri käitumiskontrolli ei käivitatud.
Maci raport ja hilisem kasutaja telefonikontroll kinnitatakse eraldi.
