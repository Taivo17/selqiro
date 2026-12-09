<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 09.12.2026 Europe/Tallinn — 21:26 käivitusvea põhjus tuvastatud; kitsas käivitusparandus ette valmistatud

## Praegune checkpoint

21:26 kuvatõmmisel peatub WARN-jätk kohe LOCAL_ERROR teatega ilma raportita. Külmutatud koodi kordus tuvastab vale diagnostika lukufailinime enne uue päeviku loomist. Uus kitsas käivitusparandus kasutab diagnostic.lock; varasem diagnostika ja SQL-i WARN-parandus säilivad. Paigaldus ja avaldamine pole veel kinnitatud.

## Lähtekood ja tõendi piir

- **Ajalugu:** Kolm eelmise lähtepuu seisufaili säilivad history/before-discovery-location-warn-recovery-20261209/. Kõik kolm varasemat jooksupäevikut jäävad muutmata.
- **Jätk:** Ainult selqiro-asukohaotsingu-kaivitus-20261209/jatka.py --publish; õige diagnostika lukk, varasemate tõendite värske kontroll, üks uus kavatsus ja sõltumatu järelkontroll enne commit/push’i.
- **Kinnitatud alus:** main 04bf9e0f686424bd7b20eeec42f9c969e831dc95; puu fa21d7b4c4f75187c73d9859b94cf81469d55b05; 3350 alusfaili.
- **Käivitusparandus:** Muutub üks abimoodul ning 8 juhise/seisudokumenti. Rakenduse, SQL-i ja testide failid on eelmise väljastatud paketiga samad. Varasem pakett ja selle tõendid säilivad eraldi muutmata.
- **Piiratud parandus:** Lubatud off või warn; warn nõuab cube kontrollfaili default_version=1.5. Väärtus seotakse paigalduskontekstiga. Omanike, kataloogi, õiguste ja lõppversiooni kontrollid säilivad.
- **Praegune kohalik seis:** Täpselt esimese jätku 120 faili; kokku 3425 lähtefaili. Uus diagnostika kinnitas sama lähtepuu, indexi ja remote’i enne ning pärast päringut. Commit/push puudub.
- **Uus tõend:** docs/continuity/discovery-configuration-accepted-20261209.json. 162 sõltumatut võrdlust läbisid. See on uus hetkevaatlus, mitte vana STOP-päeviku ümberkirjutus.

## Tegelik kohalik katse

- Algse Maci jooksu 155 kontrolli ja build läbisid; neist 150 muutumatu rakenduse kontrolli ning 73 build-faili räsi kasutatakse uuesti pärast värsket sisendite kinnitust.
- Esimese jätku kuus SQL-kontrolli tõendavad vana off-lepingut. Muudetud SQL-kontrollid ja üleandmine käivitatakse värskelt; rakenduse teste ega build’i ei korrata.
- Kohalikud paigaldus- ja jätkamiskatsed ei ole tõend uue SQL-i edukast rakendamisest Supabase’is. Paketi lõplik JSON ja sama commit’i Verceli tõend on veel vajalikud.
- Varasema fixture'i vale lukufailinimi varjas käivitusviga. Uus käivituskontroll kasutab kolme varasema paketi tegelikke Journal-loojaid ja kontrollib päris entry/main ahelat järgmise lähtekoodikontrollini. Kohalik fixture ei ole kasutaja Maci ega Supabase'i käivituse kinnitus.

## Production / kasutajaliides

- Viimane vastu võetud deployment on 04bf9e0. Asukohaotsingu commit/push ja uus Ready / Production ei ole veel kinnitatud.
- 21:05 diagnostika: üks HTTP201 lugemine; algne kataloog 1d7f986e…; cube ja mõlemad uued skeemid puuduvad. Diagnostika ei kirjutanud andmebaasi ega lähtekoodi.
- Supautils WARN eemaldab mitte-superkasutaja käsust VERSION-valiku enne kõrgendatud rollile üleminekut. Paigaldatav default_version ei olnud diagnostika väljas; uus eelkontroll peab selle värskelt kinnitama.

## Üks järgmine töö

Käivita HOSTED_PORTAL.md üks selqiro-asukohaotsingu-kaivitus-20261209/jatka.py --publish käsk. Saada selle SAADA SEE FAIL real nimetatud JSON; õnnestumisel sama commit’i Ready / Production. Vanu pakette ei korrata.

**Peatumisel:** Vanu uuendajaid ja diagnostikat ei korrata ning nende päevikuid ega markereid ei muudeta. Uuel paketil on eraldi ühekorraline kavatsus; tundmatu lähtepuu, seadistus, vaikimisi versioon, kataloog või tulemus peatab. Ebaselge uue rakenduse järel on lubatud vaid selle järelkontroll. Kohe peatunud a7bccb3c manifesti juures ei tohi olla päevikut; selle olemasolul peatub uus pakett seda muutmata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks kehtiv käsk.
- docs/architecture/discovery-location-warn-recovery-20261209.md — uus vaatlus, WARN-parandus ja tõendi piir.
- docs/continuity/discovery-configuration-accepted-20261209.json — vastu võetud diagnostika.
- supabase/releases/discovery-location-v1/ — kitsas SQL-parandus ja värsked kontrollid.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- 09.12.2026 kasutaja otsus: V1 esimese versiooni säilitamine pole vajalik. Kõik senised sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole enam nõue. See asendab varasema testisisu säilitamise ja kustutusele lisakinnituse nõude. V2 tööks vajalikud kontod, Auth, identiteedid ning jagatud teenused säilivad; vastu võetud V1 sulgemine ei tühjendanud andmebaasi. Konto sulgemise/taastamise iseteenindus jääb eraldi tööks.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. Testisisu säilitamise osas kehtib 09.12.2026 uus kasutaja otsus.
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
- V1 kasutajaliidese teede sulgemine on 88f5518 alusel vastu võetud. V2 kasutuses olevaid jagatud API-sid ja andmebaasifunktsioone ei eemaldata nime v1 järgi. Vana UI sulgemine ja vana brauseri otsene andmebaasi/Storage ligipääs on eraldi kontrollid. Uut mitme liikme ettevõttekonto süsteemi ei lisata.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.
- Kasutaja toetab valikulist püsivat tutvustust ja piltidega teateid, uusim ees ning vanemad piiratud lehekülgedena. Tootenäidiste ümberkorraldus, Uudised, reklaamid, tasuline esiletõstmine, konto sulgemine ja maksed on edasine töö; enne lõpetatakse töökindlus ja asukohaotsing.
- Kasutaja nõustus otsingukeskse avalehega ning valikutega Kuulutused/Teenused/Töö. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb ka üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi, ühe korra koos eristuva tausta/märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Avalehe ümberkujundus, Uudised, piltidega teated, tutvustus, esiletõstmine, reklaamid, maksed, konto sulgemine ja salvestatud otsing jäävad järgmisteks eraldi töödeks.

## Keskkond

- Siht /Users/taivo/selqiro, main 04bf9e0 koos täpse 120-failise kohaliku seisuga. Võõraid muudatusi ei asendata.
- Supabase vyjletlmwoiwxsnsunlm, PostgreSQL 17.6; registreeritud supautils WARN. Teenusepakkuja binaari versioon pole vaadeldud; värske paigalduskontekst ja lõppobjektid peavad siiski täpselt sobima.
- Kolm varasemat päevikut lukustatakse ainult lugemiseks. Supabase’i GUC-seadistust, haldusrolle, Auth/SMTP-t, Storage’it ega varasemaid vaikimisi õigusi ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
