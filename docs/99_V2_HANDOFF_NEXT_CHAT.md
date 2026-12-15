<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 15.12.2026 Europe/Tallinn — telefoni vaade ette valmistatud; Production on cbf82d4

## Praegune checkpoint

Uudiste cbf82d4 paigaldus ja töölauavaade on vastu võetud. Kasutaja telefonipildid kinnitavad kuvamist ning näitavad kõrget päist, kahte kuulutusterida ja pikka teate eelvaadet. Valmis on ühine madal peituv/naasev päis, Uudiste küljele keritav kuulutusterida ja nelja tegeliku rea teate eelvaade. Läbisid 26 rakenduse testi, lint, värske build ning 20 uue paigaldaja kontrolli. Brauser ei käivitunud puuduva binaari tõttu; uus Maci paigaldus ja päris telefonikontroll on ootel.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** cbf82d43a378e29ca8c94cd5f431bb838b2d01e6, puu 9b8dcf42549e39c0cce4057de6f464665b3ed268; PR #18 ja Ready 57s / Production. Vastuvõtt: docs/continuity/profile-news-accepted-20261215.json.
- **Telefoni tööharu:** work/telefoni-vaade-20261215. Väljastatav kandidaat on cbf82d4 ainus laps; selle täpne SHA/puu on paketis. See sisaldab ka varasema vastuvõtuharu 21ebdf1 dokumente; algne haru ja tõendid säilivad.
- **Uus kasutajaliidese pakk:** scripts/releases/mobile_layout/package.py koostab selqiro-telefoni-vaade-20261215.zip täpsest committed puust. Kuus varasemat release-moodulit ja viis protsessijälgija moodulit on aluscommit’iga bait-baidilt samad. SQL-i ega sõltuvuste paigaldamist pole.
- **Kontrollid:** docs/continuity/proofs/mobile-layout-20261215/verification.json ja tests/mobile-layout/runner-proof.json. Päris Maci raport ning Verceli sama commit’i Production on eraldi kinnitatavad.
- **GitHubi luba:** Kasutaja 15.12: „jätkame tööd. Luban githubi salvestada”. Lähtekoodi, testide ja minimeeritud tööjärje salvestamise luba ei küsita uuesti.

## Tegelik kohalik katse

- 26/26 sihitud rakenduse testi, 16 muudetud TS/TSX faili ESLint ning värske Next.js 16.4.6 build läbisid. Build kontrollis tüüpe, genereeris 35 staatilist lehte ning 76 app-teed; kõik üheksa nõutud V2 teed on olemas. Build kasutas selgelt sünteetilisi Supabase’i avalikke seadeid; hosted-päringuid sellest ei järeldata.
- Päise kõrvalmuudatuse 10 olemasolevat asukohaotsingu frontend-testi läbisid. Uue paigaldaja 20/20 kontrolli ja sõltumatu ülevaatus läbisid; 11 vana runtime-mooduli baidid säilivad. Paigaldaja testid kasutavad sünteetilisi käske/remote-readback’i, mitte päris Maci või deployment’i.
- Päris React/CSS brauserifixture kompileerus, kuid Chromiumi käivitus lõppes exit 127: käivitusümbris olemas, tegelik binaar puudub. Ühtegi brauseri käitumiskontrolli ei käivitatud. Hilisem abistaja süntaksikontroll läbis; telefoni puutežestid ja klaviatuur jäävad päris seadmesse.

## Production / kasutajaliides

- Viimane kinnitatud Production ja eraldi loetud GitHubi main on cbf82d4. Uut telefoni muudatust ei loeta paigaldatuks tööharu või Preview build’i põhjal.
- 15.12 kasutaja uued telefonipildid näitavad Uudiseid, aktiivset profiili, avaldajate kuulutusi ning teate teksti/pisipilte. Need kinnitavad vana mobiilivaate kuvamist, mitte uue päise, keritava rea või nelja rea toimimist.
- Minu ala lühivaadete ja nelja sisuliigi kustutamise vastuvõtt säilib. Pildihoolduse SQL-koondparandus on varem vastu võetud; pending=3 / blocked=1 / no_work järjekorra klassifikatsioon jääb avamiseelseks eraldi tööks.

## Üks järgmine töö

Käivita ainult uus selqiro-telefoni-vaade-20261215/uuenda.py --publish HOSTED_PORTAL.md järgi. Kontrolli selle raportit ja täpse commit’i Ready / Production seisundit; siis telefonis ühe rea külgkerimine ning detailist tagasitulek, päise peitumine/naasmine ja keelemenüü, nelja rea teksti avamine/sulgemine ning sõnumivälja nähtavus avatud klaviatuuriga. Säilivad Uudiste perioodi/galerii/värskendamise kasutuskontrollid. Vana Uudiste paigaldajat ega SQL-i ei korrata. Seejärel jätkub esiletõstmine.

**Peatumisel:** Säilita valmis ZIP-id, kasutaja muudatused ja päevikud. Ebaselget SQL-kirjutust ega push’i ei korrata; uus käsk kasutab kinnitamiseks eraldi lugemist. Kui raport tekib, saada selle täpne fail; muidu STOP-rida. Uus kandidaat, Maci paigaldus ning tegelik deployment/kasutus on eraldi tõendid. Vanade testide või paigaldajate kordamine vajab uut konkreetset põhjust.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks uus telefoni paigalduskäsk ja järelkontroll.
- docs/architecture/mobile-layout-20261215.md — ühise päise, keritava rea ja nelja rea käitumine.
- docs/continuity/proofs/mobile-layout-20261215/verification.json — kontrollid ja nende tegelik piir.
- docs/continuity/profile-news-accepted-20261215.json — aluspaigalduse vastuvõtt; vana käsku ei korrata.
- docs/continuity/PRODUCT_WORK_QUEUE.md — telefoni viimistluse järel esiletõstmine; fotohoolduse järjekord on eraldi.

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

- Uudiste lõpetatud Maci raportis oli puhas main cbf82d4 ning kontrollitud remote https://github.com/Taivo17/selqiro.git. Vastuvõtt ei ole praeguse Maci tööpuu uus lugemine; tulevase kirjutuse eel tuleb tegelik seis uuesti kontrollida.
- Olemasolev Supabase projekt ja CLI 2.117.0 pin säilivad. Raportisse ei kopeerita salajaste keskkonnafailide sisu; uusi teenuseid, kontosüsteemi ega pilvebaasi ei looda.
- Toorraport ja kasutaja kuvatõmmised jäävad privaatseteks tõenditeks. Avalikus vastuvõtus on räsid, minimeeritud tulemused ja piirid; kontoteid, sisu-ID-sid ega autentimist ei lisata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
