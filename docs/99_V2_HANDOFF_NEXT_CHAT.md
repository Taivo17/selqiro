<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 09.12.2026 Europe/Tallinn — d80f92e vastu võetud; V1 sulgemise kandidaat

## Praegune checkpoint

Töökuulutuse d80f92e tegelik Maci paigaldus, vastav Ready / Production ning kasutaja eduka lisamise kinnitus on vastu võetud. Kasutaja otsustas lõpetada esimese V1 versiooni toe ja loobus testisisu säilitamise nõudest. Uus kandidaat eemaldab vanad lehekehad, hoiab navigeerimise V2-s ning sulgeb valitud vanad brauseri sõnumi- ja pildisalvestuse otseteed. V2 jagatud õiguskontrollid jäävad alles.

## Lähtekood ja tõendi piir

- **Ajalugu:** docs/continuity/history/before-v1-retirement-20261209-d80f92e säilitab eelmised kolm seisufaili. Eelmist töökuulutuse uuendajat ei korrata.
- **Andmebaas:** Kaitstud tehing piirab kolme sõnumitabeli otsest brauserikasutust, vana messages-pildikausta ning listing-images/identity-media otsekirjutusi. Kaks ainult vanale sõnumiliidesele kuulunud abifunktsiooni kaotavad brauseri käivitusõiguse. Kataloogileping kontrollib V2 serverifunktsioonide, rollide ja jagatud salvestuse säilimist. SQL-i rakendamine nõuab värsket tuvastatud eelseisu ja sama muutumatut õiguste sõrmejälge.
- **Kinnitatud alus:** d80f92e7c698dc13eca9a5d7afe7e1577e2fbfa0; puu d6d4b82db515e26e4ff999f05fc02ce06ee02823; 3258 faili. Eelmise jooksu 162 testi, handoff, build, commit/push ning 577 käsutõendit kontrollitud. Värske GitHubi main vastas lähtealusele.
- **Lehed:** 13 varasemat V1 lehekeha on asendatud serveri ümbersuunamise või notFound-ga. Jagatud /auth jääb V2 sisselogimiseks; /profile senine V2 suunamine säilib. Vana päise andme- ja kirjutushaake ei laadita.
- **Lähtepakett:** selqiro-v1-sulgemine-20261209; legacy_v1_retirement. Täpne uus rakenduse/testide/dokumentide/SQL-i kandidaat. Rakenduse sõltuvused, Auth-seadistus, DNS ja kontoolek ei muutu.
- **Salvestus:** Vana messages-kausta privaatsus kinnitatakse toetatud Storage API kaudu pärast kohalikke kontrolle ning enne esimest SQL-eelseisu. Üks PUT saab kestva päevikumärke ja sõltumatu GET-järelkontrolli. Olemasolev sama projekti teenusevõti elab ainult piiratud tööprotsessi mälus. Kaheksa SQL-poliitikat kaitsevad ka messages/message-attachments-v2 kaustaseadeid brauseri muutmise eest; SQL ei muuda storage.buckets andmekirjeid.
- **Tõendi piir:** Kohalikud testid ja build kontrollivad kandidaati. Tegelik andmebaasi eelseis, üks tehing, sõltumatu järelkontroll ning Maci commit/push tõendatakse uuendaja jooksus. Kõigi vanade andmebaasifunktsioonide eemaldamist, vanade allalaaditud koopiate tühistamist ega kogu portaali veatust ei väideta.

## Tegelik kohalik katse

- Uued testid käivitavad tegelikke Nexti lehemooduleid ja Reacti renderdust sünteetilise kontoseisuga: kõik vanad sissepääsud, vigased identifikaatorid, ohtlikud tagasitee-URL-id ning V2 navigeerimine ka enne readiness-kinnitust.
- SQL-i õigusekatse toimub eraldi kohaliku PostgreSQL-mootoriga ja sünteetiliste andmetega. Kontrollitakse browser-keelde ka laia lubava poliitika kõrval ning V2 serverirollide säilimist. Päris Supabase kataloogile vastavus kontrollitakse alles Macis; kohalikku fixture’i ei esitata tootmisandmebaasina.
- Väljastamine nõuab lõpliku kandidaadi sihitud teste, värsket Next.js build’i, handoff-kooskõla, loopback-brauserikatset ning uuendaja tõendikontrolli. Täpsed arvud, lähtekaart ja logid on paketi proof-kaustas. Kogu ajaloolise portaali testikogu täielikku läbimist ei väideta.
- Varasem pildiaudit leidis eraldi kohaliku ootamise, vigase sõnumipildi tulemuse liigitamise ning seiskunud pilditöötluse/vestluse alglaadimise paranduskohad. Need ei kao V1 sulgemisega ja on dokumenteeritud järgmise V2 töökindluse tööna.

## Production / kasutajaliides

- d80f92e on Maci raporti, GitHubi lugemise ja vastava Ready / Production kuvatõmmisega vastu võetud. Kasutaja kinnitas ühe tööpakkumise eduka lisamise.
- Uus V1 sulgemine on ettevalmistatud kandidaat. Selle SQL-i tegelik järelkontroll, uus commit/push, matching Ready / Production ning V2 piltide ja vestluse kasutuskatsed on eraldi vajalikud järgmised tõendid.

## Üks järgmine töö

Käivitada uus V1 sulgemise pakett HOSTED_PORTAL-i käsuga. Saata selle jooksu JSON ja sama uue commit’i Ready / Production. Seejärel kontrollida V2 sisselogimist, profiili-/taustapildi vahetust, pildiga sõnumit ning vana /sell ja /messages aadressi V2-sse suunamist.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset d80f92e HEAD-i, kogu tööpuu/indexi/sõltuvuste vastavust ning kinnitatud remote’i. Storage PUT ja SQL apply saavad enne saatmist eraldi kestva päevikumärke; ebaselge tulemuse järel tehakse ainult järelkontroll, mitte teine pime kirjutus. Storage privaatsuse õnnestumine ja hilisem SQL-i keeld raporteeritakse osalise tulemusena, ilma commit/push-ita. Varasemaid lõpetatud uuendajaid ei korrata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi ainus Maci käsk.
- docs/architecture/legacy-v1-retirement-20261209.md — täpne sulgemisulatus, jagatud V2 sõltuvused ja kontrollide piir.
- docs/continuity/job-reliability-accepted-20261209.json — d80f92e tegeliku paigalduse vastuvõtt.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- 09.12.2026 kasutaja otsus: V1 esimese versiooni säilitamine pole vajalik. Kõik senised sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole enam nõue. See asendab varasema testisisu säilitamise ja kustutusele lisakinnituse nõude. V2 tööks vajalikud kontod, Auth, identiteedid ning jagatud teenused säilivad; see pakett sulgeb vana ligipääsu, mitte ei tühjenda andmebaasi. Konto sulgemise/taastamise iseteenindus jääb eraldi tööks.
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
- V1 kasutajaliidese teed suletakse 09.12.2026 kasutaja otsusel. V2 kasutuses olevaid jagatud API-sid ja andmebaasifunktsioone ei eemaldata nime v1 järgi. Vana UI sulgemine ja vana brauseri otsene andmebaasi/Storage ligipääs on eraldi kontrollid. Uut mitme liikme ettevõttekonto süsteemi ei lisata.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.

## Keskkond

- Viimane tegelik Maci seis raportist: 08.12.2026 kell 23.48.58 Europe/Tallinn, /Users/taivo/selqiro, puhas main, d80f92e. 09.12.2026 värske GitHubi main-lugemine kinnitas sama aluse; kasutaja Maci praegust tööpuud see ei tõenda.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja olemasolevad Maci teenuseühendused säilivad. Uuendaja ei paigalda sõltuvusi ega loo uut projekti. SQL-i päringud on täpselt seotud paketi, projekti ja muutumatu lähtekoodiga.
- V2 jagatud /auth, /api/location/search, /api/location/geocode ning vajalikud hallatud pildi- ja avaldamisfunktsioonid jäävad tööle. V1 vana halduse asenduseks ei esitata V2 näidishaldust.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
