<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 08.12.2026 Europe/Tallinn — 1b51bb6 vastu võetud; teenuse WEB-vastuse taaskasutus

## Praegune checkpoint

1b51bb6 tegelik Maci paigaldus, täielik puu ja sama commit’i Ready / Production on vastu võetud. Kasutaja lubas väikese kiirenduse töökindluse säilitamise tingimusel. Uus teenuse tee jätab ainult värske kontrollitud WEB-saatmise järel ühe korduva loendipäringu ära. Väljastamine on seotud lõpliku lähtepuu testide, build’i ja paketi tõenditega; uue Productioni tulemus ning ajavõit ootavad Maci jooksu.

## Lähtekood ja tõendi piir

- **Ajalugu:** docs/continuity/history/before-service-web-receipt-20261208-1b51bb6/ säilitab kolm eelmist seisufaili. Varasem päevik ja kolm põhidokumenti säilivad uue dateeritud lõigu järel muutmata.
- **Kinnitatud alus:** 1b51bb6b68e6ccab7e2306fae53e70a47cc32fdb; puu 176e5b384985c989263cdc5c1252bc0da8b7fefd; 3179 kontrollitud faili. Maci 27/27 testi, build, üleandmine, üks SQL-apply koos eraldi lugemisega ning commit/push vastu võetud; sõltumatu vastuvõtt 29/29.
- **Lähtepakett:** selqiro-teenuse-pildikviitung-20261208; scope service_web_receipt; SQL-kirjutusi 0, täpse olemasoleva lepingu lugemine enne failimuutust ja enne commit/push’i.
- **Mõõtmine:** Viimane JSON 55,3817 s (seade kirjas ei ole); arvuti pilt 50,976 s. Mõlemad kümne fotoga. Ühe loendipäringu eraldi aega ega uue koodi võitu pole mõõdetud; kattuvaid ridu ei liideta.
- **Parandus:** Ainult teenuse värske serveri WEB UploadPart vastuse ETag taaskasutatakse muutumatu täpse seosega. Taastatud või varem saadetud pilt kasutab senist ListParts-teed.
- **Töökindlus:** Täielikud SOURCE/WEB baitide pikkuse ja räsi kontrollid, värske lõpetamisõigus, päris Complete, lõplik ready, järjestikune töö ning mustandi/katkestuse taastamine säilivad.

## Tegelik kohalik katse

- Väljastatav pakett nõuab sama lõpliku lähtepuu sihitud rakenduse ja päris SDK transpordikatseid, üleandmise kontrolli ning värsket Next build’i. Käsud, tulemused ja enne/pärast räsid asuvad proof/validation/ all; raamistik kontrollitakse eraldi. Päris võrgu kiirust ei tuletata sünteetilistest katsetest.
- Eelmise 1b51bb6 vastuvõtuks varasemat uuendajat ega selle SQL-i ei korratud. Uus puhas kandidaat rekonstrueeriti täpsest Git-objektist ja kontrollitud failidest; värske main-lugemine vastas alusele.

## Production / kasutajaliides

- 1b51bb6 main on kasutaja kuvatõmmisel Ready 58s / Production. 58 s on deployment, mitte teenuse avaldamisaeg. Kasutaja kinnitas avaldamise nii telefonis kui arvutis.
- WEB-vastuse taaskasutus on uus ettevalmistatud muudatus. Selle Maci kontrollid, commit/push, matching Ready / Production ja tegelik ajavõrdlus on ootel.

## Üks järgmine töö

Käivitada suletud teenuse pildikviitungi pakett HOSTED_PORTAL-i käsuga. Saata jooksu JSON-raport ja sama commit’i Ready / Production; seejärel üks uus teenuse JSON-ajaraport samade kümne fotoga ning seadme märge. Teenuse järel vaadata tavakuulutuste lisamisaega.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset 1b51bb6 HEAD-i, kogu tööpuu/indexi ja sõltuvuste vastavust, kinnitatud remote’i ning ainult lugemisega kontrollitud olemasolevat SQL-lepingut. Ebaselget või peatunud jooksu ei korrata pimesi. Eelmiste pakettide SQL-i ei taasesitata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi ainus Maci käsk.
- docs/architecture/service-web-upload-receipt-20261208.md — täpne seos ja taastamise piirid.
- docs/continuity/service-web-receipt-prepared-20261208.json — väljastamise leping.
- docs/continuity/service-source-claim-accepted-20261208.json — 1b51bb6 tegelik vastuvõtt.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. V1 testsisu kõrvaldamine vajab täpset ID-de/ainuomaste failide loendit ning lõplikku kinnitust.
- Uudised koondab ainult kasutaja valitud jälgitavate poodide/profiilide sisu. Eraisiku ja ettevõtte tavapärane osalemine säilib. Uue kuulutuse avaldamist, olemasoleva muutmist/pikendamist ja eraldi teadet ei käsitleta automaatselt ühe ja sama uue sündmusena.
- Uudiste lahendus peab olema serveris piiratud ja indekseeritud lehekülgedega. Kogu jälgimisnimekirja või kogu voo brauserisse laadimine ei ole uue V2 lahenduse alus. Suurt samaaegsust ei loeta tõendatuks väikese kasutustee ega ühe kliendi sünteetilise katse põhjal.
- Uudiste 4 eelvaadet ja pakutud 7 päeva algvaade on teostusettepanekud. Vanemad perioodid jäävad kättesaadavaks. Nelja eelvaate nägemine ei märgi kõiki teisi kuulutusi loetuks; suur lisamiskogus ei tõrju poe eraldi teadet välja. Näidiskujunduses olevad poed, hinnad ja kogused on kujuteldavad.
- Fotobaitide välissalvestus ja andmebaasi tehing ei ole ühine tehing. Olemasolev koristustee nõuab täpset sihti, kehtivat tööõigust ja värsket puudumise tõendit; ebaselget tulemust ei kinnitata lõplikuks. Uus jätkamistee kasutab sama kaitstud worker’it, ei laienda kustutusõigust ega luba vana avaliku URL-i kohest kadumist. Konto lõppkustutus jääb eraldi.
- Pakkumislink lisatakse ühe teadliku kontaktiavamise kohta järgmisele sõnumile, mitte ainult üks kord kogu vestluse ajal. Sama pakkumise hilisem uus avamine võib selle uuesti lisada. Kaardi automaatne lisamine igale sõnumile ja eraldi Lisa link uuesti tegevus ei kuulu kokkulepitud lahendusse. Kasutaja võib enne saatmist ootel kaardi eemaldada. Vestluse päises on viimati tegelikult jagatud pakkumise nimi ja klõpsatav link; saatmata või eemaldatud kaart päist ei muuda. Sama käitumine kehtib tavakuulutusele, hobusekuulutusele, teenusele ja tööle.
- Töökuulutuse konto kontroll ei aktiveeri sulgemist. Tulevane sulgemine teeb Auth/konto-oleku ülemineku ja COMMIT enne profiili/sisu lukkude võtmist eraldi tehingus; vastupidist lukujärjekorda ei lisata.
- Valitud riik on range otsingupiir; keskpunkt peab kuuluma samasse riiki. Kõik sobivuse/nähtavuse filtrid rakenduvad enne serveri kaugusjärjestust ja lehekülge. Tühi tulemus ei laienda otsingut naaberriiki. Ülemaailmne režiim on hilisem töö.
- Eraisiku avalik koht ja kaugus lähtuvad asula/piirkonna punktist. Täpne koht on ainult ettevõttele teadlikul valikul. Teenindusala, teenuse ajutine koht, tegelik töökoht ja kauba kättesaamise koht on eraldi tähendused; puuduvat punkti ei asendata salaja profiili või (0,0) punktiga.
- Vanade pakkumiste asukohti ei geokodeerita, täideta ega teisendata automaatselt. Need säilivad detailis ja senistes vaadetes; uude lähedusotsingusse ei anta neile väljamõeldud kaugust. Profiili uus põhiasukoht ei liiguta olemasolevaid pakkumisi.
- Otsingukoht ei muuda profiili põhiasukohta. Eeltäide on ainult aktiivse profiili puutumata uue mustandi ühekordne koopia; käsitsi valik, taastatud mustand ja pooleliolev avaldamiskäsk on ülimuslikud. Hobuste senine turupiirang säilib.
- Ajutine teenusekoht on hilisem eraldi etapp: üks käsitsi asukoht, algus/lõpp, aegumine ja tühistamine. See ei ole GPS-jälgimine, saadavuse garantii ega teenuse avaldamise pikendamine. Vana sisuhetktõmmise kviitungeid ei muudeta.
- 300 s avalike piltide CDN-poliitika säilib. e8235d6 konto kontroll on origin’i kolmes hallatud pildiseoses rakendatud ja SQL readback’iga kinnitatud. Varem lubatud CDN-vastus võib püsida oma järelejäänud värskusaja; sama kirje aegumine, tegelik piiratud konto HTTP-katse, vana V1 otse-URL ja allalaaditud koopiad jäävad eraldi piirideks. 60 s otsingupoliitika peab arvestama vaataja blokeeringutega.
- Tehinguliigi puudumine vanal V1/V2 kirjel jääb teadmata liigiks kuni omaniku selge valikuni. Olemasolevat avaldamise sisendit, päevikuid ega sõnumi ajaloolisi kaarte ei kirjutata ümber.
- Ostueelarve ei ole müügihind. Fikseeritud renditasu vajab tunni/päeva/nädala/kuu/aasta ühikut. Praegused täpsed valuutareeglid ja hobuste eraldi liigid säilivad.
- V1 kasutajaliidese tugi lõpeb kasutaja otsusel. See ei anna sisu kustutamise luba ega luba lõhkuda V2 kasutuses olevaid jagatud funktsioone. Praegune muutus ei lisa uut mitme liikme ettevõttekonto süsteemi.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.

## Keskkond

- Maci viimane kinnitatud seis: /Users/taivo/selqiro, main, HEAD 1b51bb6b68e6ccab7e2306fae53e70a47cc32fdb, origin https://github.com/Taivo17/selqiro.git. Uus pakett kontrollib tegelikku seisu enne kirjutust. Kohalik kandidaat ei ole Mac ega Production.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2; senine kontrollitud ühendus.
- See samm ei rakenda Productioni SQL-i. Maci pakett loeb täpset olemasolevat lepingut enne muutust ja enne commit/push’i. Viimane kinnitatud SQL-muutus on 1b51bb6 SOURCE/WEB-claim ühendus koos eraldi readback’iga.
- Sõltuvused, SQL-lähtefailid ja salvestusteenuse seadistus jäävad samaks. Kohalik sünteetiline katse ei ole kasutaja teenuse tegelik avaldamine.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
