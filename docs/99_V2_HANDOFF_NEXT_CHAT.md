<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 15.12.2026 Europe/Tallinn — e5c45c8 paigaldatud; Uudiste telefonirea laiuse parandus ette valmistatud

## Praegune checkpoint

Telefoni väljalase e5c45c8 on lõpetatud Maci raporti ning sama commit’i Ready / Production kuvatõmmise järgi paigaldatud. Kasutaja leidis Uudiste rea puuduse: kaardid tõmbuvad kokku ja külgkerimist ei teki. Parandus hoiab kaardi laiuse arvust sõltumatuna. 28 testi, lint, värske build ning 15 päris Chromiumi võrdlust värske tootmis-CSS-iga läbisid; uue paranduse Maci paigaldus ja telefonikinnitus on ootel.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** e5c45c870483dd6808df5437da87c56cdcce1d7c, puu 0da0aa2564da9bf28b2cc139e0bcee3f1b395cfa. PR #20 ja Ready 27s / Production. Vastuvõtt: docs/continuity/mobile-layout-installed-strip-regression-20261215.json.
- **Paranduse tööharu:** work/uudiste-kerimine-20261215. Väljastatav kandidaat on e5c45c8 ainus laps; selle täpne SHA ja puu on uue paki manifestis. Vana tööharu, runtime, ZIP ning ajaloolised tõendid säilivad.
- **Uus paranduspakk:** scripts/releases/news_mobile_strip/package.py koostab selqiro-uudiste-kerimine-20261215.zip täpsest committed puust. Kasutusel on muutmata vastu võetud pakendaja ja 15 varasemat runtime-allikat; uut täitmisloogikat ei lisata. SQL-i ega sõltuvuste paigaldamist pole.
- **Kontrollid:** docs/continuity/proofs/news-mobile-strip-20261215/verification.json. Uue Maci raport ning Verceli sama commit’i Production ja telefoni kasutustulemus kinnitatakse eraldi.
- **GitHubi luba:** Kasutaja 15.12: „jätkame tööd. Luban githubi salvestada”. Lähtekoodi, testide ja minimeeritud tööjärje salvestamise luba ei küsita uuesti.

## Tegelik kohalik katse

- 28/28 sihitud rakenduse testi ja kolme muudetud TS/TSX faili ESLint läbisid. Kaks uut regressioonikontrolli parsivad kompileeritud CSS-i ning kontrollivad kaardi laiust, kahanemise keeldu ja töölaua veerge.
- Värske Next.js 16.4.6 build koos tüübikontrolliga läbis; 35 staatilist lehte, 76 app-teed ning kõik üheksa nõutud V2 teed on olemas. Kasutusel olid ainult sünteetilised avalikud Supabase’i seaded; hosted-funktsioone see ei katseta.
- Chromium 158.0.8127.0 kordas vana vea ning kinnitas paranduse 15 võrdluses: 2/3/4 kaarti ja 320/390/430/768/1280 px. Värske tootmis-CSS-iga säilib mobiilikaardi laius, rida kerib küljele ja leht ei lähe laiemaks; töölaua 2/4 veergu säilivad. Päris telefoni puutežestid vajavad kasutajakinnitust.
- Tegelik React/CSS brauserikomplekt läbis 13/13 kasutusjuhtu: külgkerimine, klaviatuurifookus, detailist ankrusse tagasitee, perioodid, profiilivahetus, päis/menüüd, teksti avamine ja vestlusala. Sünteetiline kohalik katse ei kinnita päris telefoni klaviatuuri ega hosted-andmeid.
- Uue õhukese paketisidumise viis kontrolli ning muutmata runtime’i 20 kontrolli läbisid. 15 varasemat runtime-allikat ja vana väljastatud pakk säilivad; uue Maci jooksu edukust sellest ei järeldata.

## Production / kasutajaliides

- Viimane kinnitatud Production ja eraldi loetud GitHubi main on e5c45c870483dd6808df5437da87c56cdcce1d7c, Ready 27s. Macis läbisid 26 testi, handoff ja üks build; üks push ning selle readback on kinnitatud. PR #20 on sama commit’iga ühendatud.
- Kasutaja uued telefonipildid ja selge tagasiside kinnitavad Uudiste rea viga: rohkem kaarte teeb iga kaardi kitsamaks. Nelja rea teate eelvaade ja peidetud päise seis on nähtavad; kõiki kerimise/klaviatuuri tegevusi neist ei järeldata. Uus parandus vajab eraldi paigaldust.
- Minu ala lühivaadete ja nelja sisuliigi kustutamise vastuvõtt säilib. Pildihoolduse SQL-koondparandus on varem vastu võetud; pending=3 / blocked=1 / no_work järjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.

## Üks järgmine töö

Käivita ainult uus selqiro-uudiste-kerimine-20261215/uuenda.py --publish HOSTED_PORTAL.md järgi. Kontrolli raportit ja sama commit’i Ready / Production seisundit; siis telefonis 2/3/4 kaardiga avaldajate loetavat külgkerimist ning viimase kaardi avamist ja tagasitulekut. e5c45c8 lõpetatud paigaldust ega SQL-i ei korrata. Säilivad päise suuna/menüü, teate teksti ja sõnumivälja telefoni järelkontrollid. Seejärel jätkub esiletõstmine.

**Peatumisel:** Säilita valmis ZIP-id, kasutaja muudatused ja päevikud. Ebaselget SQL-kirjutust ega push’i ei korrata; uus käsk kasutab kinnitamiseks eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Uus kandidaat, Maci paigaldus ning tegelik deployment/kasutus on eraldi tõendid. Vanade testide või paigaldajate kordamine vajab uut konkreetset põhjust.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks uus Uudiste telefonirea paranduse paigalduskäsk.
- docs/continuity/mobile-layout-installed-strip-regression-20261215.json — e5c45c8 paigaldus vastu võetud, rea kasutustulemus ebaõnnestus.
- docs/architecture/news-mobile-strip-20261215.md — laiuse vea põhjus ja piiratud parandus.
- docs/continuity/proofs/news-mobile-strip-20261215/verification.json — rakenduse, tegeliku tootmis-CSS-i brauseri ning paketi kontrollid ja piirid.
- docs/continuity/PRODUCT_WORK_QUEUE.md — telefonirea paranduse järel esiletõstmine; fotohoolduse järjekord on eraldi.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- 09.12.2026 kasutaja otsus: V1 esimese versiooni säilitamine pole vajalik. Kõik senised sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole enam nõue. See asendab varasema testisisu säilitamise ja kustutusele lisakinnituse nõude. V2 tööks vajalikud kontod, Auth, identiteedid ning jagatud teenused säilivad; vastu võetud V1 sulgemine ei tühjendanud andmebaasi. Konto sulgemise/taastamise iseteenindus jääb eraldi tööks.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Varasemad galerii, konto-pildi, asukoha, valuuta/seisukorra ning avaldamise tööd jäävad oma vastuvõtufailide tõendiulatuses kinnitatuks. Vana testisisu säilitamise osas kehtib 09.12.2026 kasutaja otsus.
- 12.12.2026 kasutaja täpsustus: Uudised koondab aktiivse profiili enda avaldatud avaliku sisu ja tema jälgitavate profiilide sisu. Teisi sama konto profiile vaikimisi ei liideta, enda jälgimist ei looda ning sama kaart esineb ühe korra. Mustandid jäävad Minu alasse. Uus kuulutus, muutmine/pikendamine ja eraldi teade ei ole automaatselt sama uus sündmus.
- Uudiste lahendus peab olema serveris piiratud ja indekseeritud lehekülgedega. Kogu jälgimisnimekirja või kogu voo brauserisse laadimine ei ole uue V2 lahenduse alus. Suurt samaaegsust ei loeta tõendatuks väikese kasutustee ega ühe kliendi sünteetilise katse põhjal.
- 15.12 Uudiste teostusvalik: neli kuulutuse eelvaadet ja eraldi teade avaldaja kohta; alguses fikseeritud 168 tundi, vanemad perioodid sama alguspiiri järgi. See ei lisa loetuks märkimist ega lase suurel kuulutuste hulgal teadet välja tõrjuda.
- Fotobaitide välissalvestus ja andmebaasi tehing ei ole ühine tehing. Olemasolev koristustee nõuab täpset sihti, kehtivat tööõigust ja värsket puudumise tõendit; ebaselget tulemust ei kinnitata lõplikuks. Uus jätkamistee kasutab sama kaitstud worker’it, ei laienda kustutusõigust ega luba vana avaliku URL-i kohest kadumist. Konto lõppkustutus jääb eraldi.
- Pakkumislink lisatakse ühe teadliku kontaktiavamise kohta järgmisele sõnumile, mitte ainult üks kord kogu vestluse ajal. Sama pakkumise hilisem uus avamine võib selle uuesti lisada. Kaardi automaatne lisamine igale sõnumile ja eraldi Lisa link uuesti tegevus ei kuulu kokkulepitud lahendusse. Kasutaja võib enne saatmist ootel kaardi eemaldada. Vestluse päises on viimati tegelikult jagatud pakkumise nimi ja klõpsatav link; saatmata või eemaldatud kaart päist ei muuda. Sama käitumine kehtib tavakuulutusele, hobusekuulutusele, teenusele ja tööle.
- Töökuulutuse konto kontroll ei aktiveeri sulgemist. Tulevane sulgemine teeb Auth/konto-oleku ülemineku ja COMMIT enne profiili/sisu lukkude võtmist eraldi tehingus; vastupidist lukujärjekorda ei lisata.
- Valitud riik on range otsingupiir; keskpunkt peab kuuluma samasse riiki. Kõik sobivuse/nähtavuse filtrid rakenduvad enne serveri kaugusjärjestust ja lehekülge. Tühi tulemus ei laienda otsingut naaberriiki. Ülemaailmne režiim on hilisem töö.
- Eraisiku avalik koht ja kaugus lähtuvad asula/piirkonna punktist. Täpne koht on ainult ettevõttele teadlikul valikul. Teenindusala, teenuse ajutine koht, tegelik töökoht ja kauba kättesaamise koht on eraldi tähendused; puuduvat punkti ei asendata salaja profiili või (0,0) punktiga.
- Vanade pakkumiste asukohti ei geokodeerita, täideta ega teisendata automaatselt. Need säilivad detailis ja senistes vaadetes; uude lähedusotsingusse ei anta neile väljamõeldud kaugust. Profiili uus põhiasukoht ei liiguta olemasolevaid pakkumisi.
- Otsingukoht ei muuda profiili põhiasukohta. Eeltäide on ainult aktiivse profiili puutumata uue mustandi ühekordne koopia; käsitsi valik, taastatud mustand ja pooleliolev avaldamiskäsk on ülimuslikud. Hobuste senine turupiirang säilib.
- Ajutine teenusekoht on hilisem eraldi etapp: üks käsitsi asukoht, algus/lõpp, aegumine ja tühistamine. See ei ole GPS-jälgimine, saadavuse garantii ega teenuse avaldamise pikendamine. Vana sisuhetktõmmise kviitungeid ei muudeta.
- 300 s avalike piltide CDN-poliitika säilib. e8235d6 konto kontroll on origin’i kolmes hallatud pildiseoses rakendatud ja SQL readback’iga kinnitatud. Varem lubatud CDN-vastus võib püsida oma järelejäänud värskusaja; sama kirje aegumine, tegelik piiratud konto HTTP-katse, vana V1 otse-URL ja allalaaditud koopiad jäävad eraldi piirideks. 60 s otsingupoliitika peab arvestama vaataja blokeeringutega. Uue profiiliteate pilditee kasutab eraldi private, no-store vastust ja kontrollib avalikku seost ka serveri baidivahemälu korral.
- Tehinguliigi puudumine vanal V1/V2 kirjel jääb teadmata liigiks kuni omaniku selge valikuni. Olemasolevat avaldamise sisendit, päevikuid ega sõnumi ajaloolisi kaarte ei kirjutata ümber.
- Ostueelarve ei ole müügihind. Fikseeritud renditasu vajab tunni/päeva/nädala/kuu/aasta ühikut. Praegused täpsed valuutareeglid ja hobuste eraldi liigid säilivad.
- V1 kasutajaliidese teede sulgemine on 88f5518 alusel vastu võetud. V2 kasutuses olevaid jagatud API-sid ja andmebaasifunktsioone ei eemaldata nime v1 järgi. Vana UI sulgemine ja vana brauseri otsene andmebaasi/Storage ligipääs on eraldi kontrollid. Uut mitme liikme ettevõttekonto süsteemi ei lisata.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.
- 11.12.2026 kasutaja otsus: püsiv tutvustus on tekstipõhine; värske info tuleb piltidega teadetesse; tootenäidiste avalikust plokist loobuti. Teated on uusim ees ja vanemad piiratud lehekülgedena. Vanu näiteid automaatselt teadeteks ei teisendata. Jälgimise, teadete, galerii, loetavuse, Minu ala ja Uudiste vastuvõtud säilivad oma tõendifailides. 15.12 telefoni viimistlus jätkab sama kasutusvoogu.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kinnitatud tootejärjekord: päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine, sealhulgas eraldi pildihoolduse järjekorra klassifikatsioon. Täpne järjekord on PRODUCT_WORK_QUEUE.md-s.
- 13.12 kasutaja soov: Minu ala näitab alguses kuni viis kirjet ja lubab iga sisu kustutada haldusreast. Teenuse, töö ja hobuse kustutamine on eraldi pöördumatu seis, mitte Peatatud/Müüdud/Suletud ümbernimetus. Kustutamise valib ja kinnitab kasutaja; paigaldaja ise sisu ei kustuta.
- 15.12 telefoni valik: üks madal ühine päis, keelevalik/väljalogimine menüüs; alla kerides peitu, üles tagasi. Aktiivne profiil jääb nähtavasse päisesse. Uudistes üks avaldaja kuulutusterida küljele; teatel kuni neli tegelikku rida ja avamine. Andmepäringute, õiguste, sisu, SQL-i ja Storage’i lepingud säilivad.

## Keskkond

- Telefoni lõpetatud Maci raport kinnitab puhast main e5c45c8 ning kontrollitud GitHubi origin’i. PR #20 on sama commit’iga ühendatud; eraldi GitHubi lugemine ja kasutaja Ready 27s / Production kattuvad. See ei ole praeguse Maci tööpuu uus lugemine; uue kirjutuse eel kontrollib paigaldaja tegelikku seisu.
- Olemasolev Supabase projekt ja CLI 2.117.0 pin säilivad. Raportisse ei kopeerita salajaste keskkonnafailide sisu; uusi teenuseid, kontosüsteemi ega pilvebaasi ei looda.
- Toorraport ja kasutaja kuvatõmmised jäävad privaatseteks tõenditeks. Avalikus vastuvõtus on räsid, minimeeritud tulemused ja piirid; kontoteid, sisu-ID-sid ega autentimist ei lisata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
