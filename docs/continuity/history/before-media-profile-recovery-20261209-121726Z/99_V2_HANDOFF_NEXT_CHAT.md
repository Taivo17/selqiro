<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 09.12.2026 Europe/Tallinn — 88f5518 vastu võetud; V2 piltide ja avaliku profiili töökindluse kandidaat

## Praegune checkpoint

V1 sulgemise 88f5518 tegelik Maci paigaldus, üks SQL-i rakendamine koos sõltumatu järelkontrolliga ning sama commit’i Ready / Production on vastu võetud. Kasutaja kinnitas sisselogimise, profiili-/taustapildi vahetuse ning sõnumifoto saatmise ja vastuvõtmise. Uus kandidaat lõpetab meedia kinni jäävad ootamised ja parandab Garaaz avaliku profiili kuulutuste laadimist. Uue kandidaadi Maci/SQL-i rakendumine ja deployment on veel tõendamata.

## Lähtekood ja tõendi piir

- **Ajalugu:** docs/continuity/history/before-media-profile-reliability-20261209-88f5518 säilitab eelmised kolm seisufaili bait-baidilt. Lõpetatud V1 sulgemise uuendajat ei korrata.
- **Kinnitatud alus:** 88f551859c8fc9d10247c48c0d520478202e2ec5; puu 3f95317dd8874e8eba2686fb3f54efe7eeae1d28; 3286 faili. Vastuvõtukirje on docs/continuity/v1-retirement-accepted-20261209.json; raporti SHA-256 78526f18a25d0b0b4a1b7807d37027ad8824f3da0e117dab8879e49df4da70af.
- **Lähtepakett:** selqiro-v2-piltide-ja-profiili-tookindlus-20261209; commit’i kavandatud pealkiri Bound media operations and repair public profile listings. Täpne uus rakenduse/testide/dokumentide ja ühe piiratud SQL-lugeja kandidaat; uus commit’i räsi selgub tegelikus jooksus.
- **Meedia:** Päringu ja vastusevoo ühine lõppev ooteaeg; kohaliku pildi ettevalmistuse 60 s kogupiir; bitmap’i ja WebP kodeerimise 20 s piir; vestluse konto/profiili alglaadimise 20 s kogupiir. Hiliseid tulemusi ei omaks võeta. Esimene kindel 400/409 lubab sõnumifoto eemaldamist; varasem ebaselge tulemus säilitab sama võtme ja taastamise.
- **Profiili lugeja:** supabase/releases/public-profile-marketplace-reliability-v1 asendab ainult get_public_profile_marketplace_v2(text,uuid,integer,integer) keha. Praegune hallatud avatar leitakse üks kord; lubatud kirjete lehekülg valitakse enne kaartide ja piltide koostamist. Signatuur, nähtavus, omaniku/blokeeringu kontroll, koguarv ja õigused säilivad; andmeridu ega Storage’it ei muudeta.
- **Tõendi piir:** Garaaz avalik lugemine andis SQLSTATE 57014; piiratud ühe kaardi vastuses oli vana inline-avatar ligi 3 MB. Kandidaat on lähtekoodis ja sihitud katsetes, mitte veel kasutaja Macis ega pilves. Uut profiili tutvustust, piltidega teateid ega Uudiseid selles paketis ei rakendata.

## Tegelik kohalik katse

- V1 vastuvõtt: 99 sõltumatut kontrollpunkti; raportis 90 nõutud testi, handoff ja Next.js 16.4.6 build, üks commit/push ning 971 lõpetatud käsku. Algset uuendajat ega selle SQL-i ei käivitatud vastuvõtus uuesti.
- Uue meediakliendi 30 veasüstimise katset läbisid; täpselt sama kogu 88f5518 alusel andis 5 PASS / 25 FAIL. Kontrollid hõlmavad katkestamist eiravat fetch/body’t, hiliseid pilte, lõppevat kontolaadimist ja kindla keeldumise eristamist ebaselgest kirjutusest.
- Profiili vana ja uue täpse päringu eraldatud PostgreSQL/PGlite katsed kinnitavad piiratud vastuse ja lehekülje valiku enne kaartide koostamist. Konto- ja hobusekõlblikkuse adapterid on sünteetilised; see ei ole kogu tootmise õiguste graafi ega suure samaaegsuse tõend.
- Lõplik sihitud Node-kogu: 161/161 PASS, 0 skip, täielik lähtekaart enne/pärast sama. Lisaks parandatud ajalooliste testirakistega DOM 33/33 PASS ka muutmata 88f5518 rakendusel; PostgreSQL päring 21/21 + tehinguümbris 17/17 (62 keeldumiskontrolli) + Python-kviitung 10/10; uue uuendaja 76/76 võrgu ja alamprotsessideta testi. Värske build, selle täpne lähtekaart ja ehitusfailid on kohustuslikud pitseerimisväravad; lõpliku paketi tegelikud tulemused on proof/validation/build-result.json ja proof/package-input-verification.json. Need ei ole tootmise rakendumise tõend.

## Production / kasutajaliides

- 88f5518 on kasutaja raporti, Git-objektide/GitHubi vastavuse ja sama commit’i Ready / Production kuvatõmmisega vastu võetud. Kasutaja kinnitatud viis tavakasutuse sammu on V1 vastuvõtukirjes; neid ei esitata kõigi katkestusjuhtude turvasertifikaadina.
- 09.12.2026 avalike ainult lugemise päringute vaatlus: Garaaz kuulutuste RPC HTTP 500 / SQLSTATE 57014; Milline Vedu 15 ja Taivo Garaaz 8 kuulutusega vastus õnnestus. Vana avatari kordamine paisutas vastuseid. Tootmiskataloogi täpne vastavus kontrollitakse uue paketi eelkontrollis.
- Meedia töökindluse ja profiili päringu uus parandus on ettevalmistatud. Selle tegelik SQL-i rakendamine/readback, Maci commit/push, matching Ready / Production ja Garaaz parandatud avalik vaade vajavad uue jooksu tõendit.

## Üks järgmine töö

Paigaldada ainult selqiro-v2-piltide-ja-profiili-tookindlus-20261209 pakett HOSTED_PORTAL-i käsuga. Saata selle jooksu JSON ja sama uue commit’i Ready / Production; seejärel kontrollida Garaaz kuulutusi ning profiili-/taustapildi ja sõnumifoto kasutusteed. Uute profiiliteadete tooteotsus järgneb sellele vastuvõtule.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset 88f5518 HEAD-i, kogu tööpuu/indexi/sõltuvuste vastavust ja kinnitatud remote’i. Ühe SQL-keha asendamine vajab värsket sobivat eelseisu ja kestvat saatmiskavatsust; ebaselge tulemuse järel tehakse ainult järelkontroll, mitte pime kordus. Ära käivita käsitsi apply.sql-i ega lõpetatud V1 uuendajat.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva uue paketi ainus Maci käsk ja tagastatav tõend.
- docs/architecture/media-profile-reliability-20261209.md — paranduste ulatus, diagnoos, testipiirid ja järgmise tooteotsuse staatus.
- docs/continuity/v1-retirement-accepted-20261209.json — 88f5518 täpse teostusraporti vastuvõtt.
- supabase/releases/public-profile-marketplace-reliability-v1/contract.json — ühe profiili RPC ja muutmata meedia abifunktsioonide leping.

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
- 09.12.2026 profiili tooteettepanek on arutelu, mitte rakendatud funktsioon: valikuline tutvustus ja piltidega teated, uusim ees ning vanemad piiratud lehekülgedena. Olemasolevad tootenäidised on päris kirjed; kiirteate ja viimaste teadete näidistekst on eraldi. Uudised jääb jälgitavate profiilide serveris piiratud vooks. Esmalt lõpetatakse käesolev töökindluse parandus.

## Keskkond

- Viimane tegelik Maci seis raportist: 09.12.2026 kell 12.46.20 Europe/Tallinn, /Users/taivo/selqiro, main, 88f5518 ja kontrollitud push. Vastuvõtt seob terve 3286-failise puu Git-objektide ning GitHubi commit’iga; see ei ole Maci praeguse tööpuu uus vaatlus.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja olemasolevad Maci teenuseühendused säilivad. Uuendaja ei paigalda sõltuvusi ega loo uut projekti; SQL-i värske eelkontroll ja järelkontroll seotakse täpse muutumatu kandidaadiga.
- V1 sulgemise käigus oli vana messages-kaust juba privaatne: kaks kinnitavat lugemist, null Storage’i muutmispäringut. Konto/Auth, identiteedid, V2 jagatud asukoha-API-d ja vajalikud hallatud pildifunktsioonid säilivad.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
