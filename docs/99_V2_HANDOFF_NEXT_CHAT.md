<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — avaldamisaja järjestuse parandus ette valmistatud; Maci/SQL/Production kinnitus ootel

## Praegune checkpoint

87615f7 fotoparandus on Ready / Production ning olemasolevate hobusemustandite kahe fotoga avaldamine arvutis ja telefonis on vastu võetud. Uus avaliku järjestuse parandus on ette valmistatud: hobusekuulutuse sort_at kasutab esimest published_at aega; olemasolevad tuletatud otsinguread uuendatakse samadest salvestatud aegadest. Algne created_at ja kehtivus säilivad. Uue paketi tegelik Maci paigaldus ja SQL-i järelkontroll on ootel.

## Lähtekood ja tõendi piir

- **Vastu võetud alus:** Maci main 87615f7, tree 8e74bd70b7dd504efea54f747ad2136f21665054; 3511 lähtefaili. Fotoparanduse raporti SHA-256 3e805481246deb107142a343ea1c4f12fe2a55b2245c91406c775ce349122461. Vana pakett, raportid ja sündmused säilivad.
- **Uus järjestus:** Eraldi supabase/repairs/20261210_discovery_publication_order muudab kaks funktsiooni ja ainult olemasolevate hobuseprojektsiooni ridade sort_at väärtuse. Ajaloolist discovery-location-v1 väljastust ega paigalduskviitungit ei kirjutata ümber. Algne created_at, esimene published_at ja active_until jäävad samaks.
- **Tavakuulutus ja jätkamine:** Tavakuulutuse lõplik kirjutaja loob avaliku rea alles avaldamisel ning created_at võrdub muutumatu kviitungi published_at ajaga; haru jääb samaks. Teenused/töö jäävad samaks. Vana turuotsingu kursor aegub; kuvatud tulemuste lugemisvea juures saab valida Näita algusest.
- **Tõendi piir:** SQL-katsed kasutavad täpseid deklaratsioone ning sünteetilist lõplikkuse/teenuseseadete tunnistajat. Uut elavat andmebaasi, Storage’i ega kasutajakontot ettevalmistuses ei kasutatud. Arhitektuur, lähteviited ja kontrollid: docs/architecture/horse-publication-order-audit-20261210.md.

## Tegelik kohalik katse

- Täpne SQL-muutus läbis 11 sisulist juhtumit (12 Node-testi): vana viga kordus, esimese avaldamise järjestus paranes, hilisemad muudatused ei tõsta kuulutust ette, riigi/nähtavuse/lehekülgede piirid säilivad. 5001 sünteetilisest reast luges esimene lehekülg indeksist 31; see pole samaaegsuse mõõtmine.
- Täielikud genereeritud SQL-mallid läbisid 19 juhtumit (20 Node-testi, 31 oodatud keeldumist). Eraldi sünteetiline poole tehingu viga tõestas tagasipööramist. Kohalik PGlite 0.3.14 / PostgreSQL 17.5, ilma päris teenuseta.
- Kolm tegeliku komponendi/hook’i/lehekülgede juhtimise testi kinnitasid vana kursori vea järel teadliku algusest alustamise. See pole päris brauseri katse. Üheksa Python-kontrolli kinnitasid SQL-vastuse ja lähtefailide lepingut.
- Värske Next.js 16.4.6 build koos TypeScriptiga läbis, 68 teed, build ID LgMmiKZ16hgp48g0zwDKF; sünteetiline .invalid Supabase seadistus. Tõendid ja allikaräsid: tests/discovery-publication-order/proofs/. Vana fotoparanduse edukaid kasutajakatseid ei korratud.

## Production / kasutajaliides

- Kasutaja 10.12.2026 15:25:14 Tallinn kuvatõmmis kinnitas main 87615f7 Ready / Production. Raport, Git ja kasutajakatse on eraldi tõendid: docs/continuity/draft-photos-accepted-20261210.json.
- Olemasoleva „hobutest mustandi lisamine 2 pildiga” avaldamine arvutis ja „Hobutest telefonis mustandist 2 pildiga” avaldamine telefonis on kasutaja poolt kinnitatud. Fotovaliku töö on selles kasutusulatuses lõpetatud.
- Uue avaldamisaja järjestuse Maci raport, elava SQL-i järelkontroll ja uus Production kinnitus puuduvad. Kohalikud ettevalmistuskatsed ei asenda neid. Praegune Production jääb viimase kinnitatud 87615f7 juurde kuni uue tõendini.

## Üks järgmine töö

Käivita Downloadsis lahti pakitud uus selqiro-avaldamisaja-jarjestus-20261210/uuenda.py käsuga --publish vastavalt HOSTED_PORTAL.md juhisele. Pakett kontrollib lähtepuud, teeb sihitud kontrollid ja värske build’i, rakendab ühe kaitstud SQL-paranduse, kinnitab tulemuse eraldi lugemisega ning alles siis teeb commit’i/push’i. Saada SAADA SEE FAIL real nimetatud selle jooksu JSON-raport ja uue commit’i Ready / Production kinnitus; seejärel kontrollitakse olemasolevate mustandist avaldatud kuulutuste järjestust.

**Peatumisel:** Ootamatu kohaliku/remote lähtepuu, andmebaasi lepingu või ebaselge SQL-vastuse korral commit’i/push’i ei tehta. Saada sama jooksu JSON-raport. Ühe paigalduse püsivat märget ei lähtestata; ebakindla apply järel saab jätkamine ainult seisu lugeda. Vanu asukoha-, Storage- ega fotovaliku pakette ei korrata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks uus Maci käsk ja oodatud raport.
- docs/continuity/publication-order-prepared-20261210.json — ettevalmistuse tõendid ning täpsed sisendräsid.
- supabase/repairs/20261210_discovery_publication_order/README.md — muutuse, tehingu ja kontrollide piir.
- docs/architecture/horse-publication-order-audit-20261210.md — ajaväljade tähendus ja tavakuulutuse audit.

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

- Viimane kinnitatud Maci /Users/taivo/selqiro seis: puhas main 87615f785f1766c541ef74e641913456343acf48; tree 8e74bd70b7dd504efea54f747ad2136f21665054. Uus paigaldaja nõuab seda täpset kohalikku ja origin/main alust.
- Production https://selqiro.vercel.app. Kasutatakse olemasolevat projekti, ühendust ja sõltuvusi. Uus pakett teeb ühe piiratud SQL-paranduse ning eraldi lugemise; Storage-objekte ja teenusepakkuja seadeid ei muudeta.
- Ettevalmistus on harus work/avaldamisaja-jarjestus-20261210. Aluseks on 87615f7 rakendus ning docs-only vastuvõtt 7863f06. Haru või Preview olemasolu ei kinnita Maci/SQL/Production paigaldust.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
