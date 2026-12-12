<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 12.12.2026 Europe/Tallinn — teadete paigaldus vastu võetud; pisipiltide ja nuppude viimistlus

## Praegune checkpoint

Piltidega teated on main 3c92d96 / Ready 56s / Production. Maci jätkamisraport kinnitab ühe SQL-paigalduse ja sõltumatu järelkontrolli; kasutaja kinnitas teate lisamist. Uus eraldi kujundusparandus lisab pisipildist avaneva galerii, selged salvestusnupud ja lilla teadete tunnusvärvi. 43 sihitud kontrolli, lint ja värske 72-teeline Next.js build läbisid; uue paigalduse ja päris kasutuskatse kinnitus on veel eraldi.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** main 3c92d96da20f8f2a8963a6368a3402dcf8049e1a; tree 1cb171a37371343b9bfee2c6eb19388b1da1ae6c. Maci raport, värske GitHubi main-lugemine ja kasutaja sama commit’i Ready / Production kuvatõmmis kattuvad.
- **Vastuvõtt:** profile-announcements-accepted-20261212.json säilitab raporti räsi, SQL-i järelkinnituse, taaskasutatud 82 testi ja 77 buildifaili ning eraldi Verceli/kasutaja kinnituse. Algseid väljastatud pakke, SQL-i ega diagnostikat ei korrata.
- **Praegune tööharu:** work/teadete-vaade-20261212 algab täpselt paigaldatud 3c92d96 commit’ist. Muutus puudutab teadete kujundust ja ühise galerii valikulist pisipildivaadet. Algne PR #11 säilib varasema teostuse ülevaatena; seda ei ühendata eraldi.
- **Kasutaja soov:** Teate all pisipildid, vajutades vastava foto galerii; selgelt nähtav salvestamine; teadetele eraldi värvus nagu toodetel, teenustel ja tööl. Valitud toon on lilla.
- **Järgmine tooteetapp:** Päris Uudised aktiivse profiili enda avaldatud avalikust sisust ja tema jälgitavate profiilide sisust. Selle kujundusparandusega koondvoogu veel ei avata.

## Tegelik kohalik katse

- 43/43 sihitud galerii, avaliku teadekaardi ja pildilaadimise kontrolli läbisid; null ebaõnnestumist ja null vahelejäetud testi. Ühise galerii senine vaikimisi vaade, pisipildi otseavamine, ühe foto juht, fookuse tagastus ning pildilaadimise järjekord/taastumine on kontrollitud sünteetilisel DOM-piiril.
- Sihitud ESLint ja värske Next.js16.4.6 build koos TypeScriptiga läbisid. 72 route’i; 975 ehitussisendi räsi jäi samaks. Vajalikud lilla kujunduse klassid on koostatud CSS-is.
- Päris brauserikatse ei lõpetanud: kohalik Chromiumi binaar puudub ja pilvebrauser ei pääsenud kohaliku serverini (ERR_CONNECTION_REFUSED). Sünteetiline DOM-katse ei tõenda füüsilist telefoni ega brauseri küljendust. Uue Productioni kasutuskatse jääb eraldi.
- Täpsed käsud, logid, lähteräsid ja piirid: proofs/announcement-presentation-20261212/verification.json. Uut SQL-kontrolli ega varasemat paigaldust selle UI-muudatuse jaoks ei korrata.
- Uue kasutajaliidese paigaldaja 19/19 kontrolli läbisid eraldatud päris Git-hoidlatega, sh muutmata kasutajafailide säilitamine, ebaselge push’i kontrolllugemine, lõpetatud kontrollide taaskasutus ja muutunud buildi tõrjumine. Täpne tõend: tests/announcement-presentation-runner-proof.json; see ei ole Maci käivitus.

## Production / kasutajaliides

- Piltidega teated main 3c92d96 on paigaldatud: raport complete, push verified, üks apply ja eraldi read-only verify; sama commit on kasutaja kuvatõmmisel Ready 56s / Production.
- Kasutaja kinnitas teate lisamist ning palus parandada nupu ja fotode kujundust. Mustandi taasavamise, profiilivahetuse ja telefoni teadete kasutuskatset sellest lühikinnitusest ei järeldata.
- Jälgimise 22a9e04 arvuti/telefoni ja profiilide eraldatuse varasem vastuvõtt säilib. Kõik muud varasemad vastuvõtud säilivad oma tõendiulatuses.
- Uus pisipiltide ja lilla teadete kujundus on kohalikult kontrollitud; uus commit/Production ning kasutaja tegelik kujunduskatse on eraldi järgmine samm.

## Üks järgmine töö

Käivita uus selqiro-teadete-kujundus-20261212/uuenda.py --publish Maci tavapärases projekti terminalis pärast paki väljastamist. See kontrollib main 3c92d96 alust, hangib täpse kontrollitud tööharu commit’i, teeb sihitud testid ja värske build’i ning saadab sama commit’i main-harusse. Edasi sama commit’i Ready / Production ja pisipiltide/salvestusnupu kasutuskatse. Seejärel päris Uudised.

**Peatumisel:** Säilita kasutaja muudatused ja varasemad paketid/päevikud. Uus kasutajaliidese paigaldaja nõuab täpset main-alust või oma tõendatud jätkuseisu; lahknevust ei parandata force-push’i, reset’i ega puhastusega. See ei tee SQL-i, Storage’i ega teenuse seadistuse muudatusi. Ebaselge push kontrollitakse lugemisega; sama kirjutust pimesi ei korrata.

## Loe ainult vajalikku

- docs/continuity/profile-announcements-accepted-20261212.json — paigaldatud 3c92d96 ja tegeliku kasutajakinnituse piir.
- docs/architecture/profile-announcement-presentation-20261212.md — pisipiltide ja tunnusvärvi leping.
- docs/continuity/proofs/announcement-presentation-20261212/verification.json — uue kujunduse sihitud kontrollid ja build.
- scripts/releases/announcement_presentation/README.txt ning docs/continuity/HOSTED_PORTAL.md — üks kehtiv käivituskäsk.
- docs/architecture/profile-announcements-and-own-news-20261212.md ning PRODUCT_WORK_QUEUE.md — järgnev Uudiste ulatus.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- 09.12.2026 kasutaja otsus: V1 esimese versiooni säilitamine pole vajalik. Kõik senised sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole enam nõue. See asendab varasema testisisu säilitamise ja kustutusele lisakinnituse nõude. V2 tööks vajalikud kontod, Auth, identiteedid ning jagatud teenused säilivad; vastu võetud V1 sulgemine ei tühjendanud andmebaasi. Konto sulgemise/taastamise iseteenindus jääb eraldi tööks.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. Testisisu säilitamise osas kehtib 09.12.2026 uus kasutaja otsus.
- 12.12.2026 kasutaja täpsustus: Uudised koondab aktiivse profiili enda avaldatud avaliku sisu ja tema jälgitavate profiilide sisu. Teisi sama konto profiile vaikimisi ei liideta, enda jälgimist ei looda ning sama kaart esineb ühe korra. Mustandid jäävad Minu alasse. Uus kuulutus, muutmine/pikendamine ja eraldi teade ei ole automaatselt sama uus sündmus.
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
- 300 s avalike piltide CDN-poliitika säilib. e8235d6 konto kontroll on origin’i kolmes hallatud pildiseoses rakendatud ja SQL readback’iga kinnitatud. Varem lubatud CDN-vastus võib püsida oma järelejäänud värskusaja; sama kirje aegumine, tegelik piiratud konto HTTP-katse, vana V1 otse-URL ja allalaaditud koopiad jäävad eraldi piirideks. 60 s otsingupoliitika peab arvestama vaataja blokeeringutega. Uue profiiliteate pilditee kasutab eraldi private, no-store vastust ja kontrollib avalikku seost ka serveri baidivahemälu korral.
- Tehinguliigi puudumine vanal V1/V2 kirjel jääb teadmata liigiks kuni omaniku selge valikuni. Olemasolevat avaldamise sisendit, päevikuid ega sõnumi ajaloolisi kaarte ei kirjutata ümber.
- Ostueelarve ei ole müügihind. Fikseeritud renditasu vajab tunni/päeva/nädala/kuu/aasta ühikut. Praegused täpsed valuutareeglid ja hobuste eraldi liigid säilivad.
- V1 kasutajaliidese teede sulgemine on 88f5518 alusel vastu võetud. V2 kasutuses olevaid jagatud API-sid ja andmebaasifunktsioone ei eemaldata nime v1 järgi. Vana UI sulgemine ja vana brauseri otsene andmebaasi/Storage ligipääs on eraldi kontrollid. Uut mitme liikme ettevõttekonto süsteemi ei lisata.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine 22a9e04 ja teadete paigaldus 3c92d96 on vastu võetud oma tõendiulatuses; teadete kujundusviimistlus eelneb koondatud Uudistele.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0, tootenäidiste ploki eemaldamine 1dacd60 ning aktiivse profiili jälgimine 22a9e04 on vastu võetud. Piltidega teated 3c92d96 on paigaldatud. Edasi teadete kujundus → päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac: olemasolev selqiro projekt; paigaldatud main 3c92d96da20f8f2a8963a6368a3402dcf8049e1a ja puu 1cb171a37371343b9bfee2c6eb19388b1da1ae6c.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post jäävad avamiseelsesse etappi.
- Selles tööetapis muudetakse ja kontrollitakse kasutajaliidest. Hosted-andmebaasi, Storage’i, võtmeid ega teenuse seadistusi ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
