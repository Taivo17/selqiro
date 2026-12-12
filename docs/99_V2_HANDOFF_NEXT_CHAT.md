<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 12.12.2026 Europe/Tallinn — V2 jälgimine paigaldatud ja kasutaja poolt vastu võetud

## Praegune checkpoint

V2 jälgimine on vastu võetud: main 22a9e04, täpne lähtepuu, lõpetatud Maci raport, sõltumatu SQL-järelkontroll ning Ready 41s / Production kattuvad. Taivo Garaazi ja Milline Vedu jälgimisvalikud püsivad eraldi; kasutaja kinnitas telefonis jälgimise alustamist ja lõpetamist. Selle jälgimistee vana V1 ligipääs on suletud. Järgmine töö on piltidega teated.

## Lähtekood ja tõendi piir

- **Kasutaja kinnitus:** Jälgimine toimib; Taivo Garaaz jälgib Jaani Poodi, Milline Vedu ei jälgi. Profiile vahetades jäävad valikud eraldi. Telefonis saab jälgida ja jälgimise lõpetada. Neli profiilivaate ja üks Verceli kuvatõmmis toetavad vastuvõttu.
- **Paigaldatud alus:** main 22a9e04f7ce51d81cfaa0fe457c567945ac03148; tree 721043a84053fc0f846d70b8f876ae5e88da1b9c; parent 1dacd60d804ad59947a2abb4ccc723617a03bd96. Värske GitHubi lugemine kinnitab sama puud ja Verceli success-seisu.
- **Maci vastuvõtt:** Raport 20261212-094149Z-0a56522e8717: complete, 106/106 testi, üleandmine/build passed, database verified, üks apply, eraldi read-only verify enne commit/pushi, push verified. Täpne fail ja räsid: profile-following-accepted-20261212.json.
- **V1 piir:** Kümme kasutuseta V1 rakendusfaili ja üks vana test eemaldatud. Neli vana jälgimis-RPC-d ning store_follows tabeli/veergude API õigused suletud; pärandread ja vajalikud halduslugejad säilivad. Kogu andmebaasi V1-jäänuste puudumist sellest ei järeldata.
- **Tõendi piir:** SQL-i kontroll on Maci raporti täpselt seotud paigaldus ja sõltumatu järelpäring. Ready / Production on kasutaja kuvatõmmisel; GitHub kinnitab Verceli õnnestumist. Telefon on kasutaja kinnitus. Uut automaatset brauseri-, koormus-, väljalogimise ega blokeeringu katset siin ei tehtud.
- **Tööharu:** work/v1-jalgimise-korrastus-20261212, kasutaja loaga mustand-PR #10 https://github.com/Taivo17/selqiro/pull/10. Teostuse remote 5aa5bd9 ja paigaldatud main 22a9e04 puud on samad; käesolev jätk lisab ainult vastuvõtu dokumentatsiooni.
- **Varasem seis:** Valmis väljalaske ettevalmistus, pakett ja algsed tõendid säilivad Git-ajaloos ning kontrollfailides. Nende ootel-Maci kirjeid ei käsitleta enam praeguse tööna.

## Tegelik kohalik katse

- 106/106 rakenduse testi läbisid, sh 18 kliendi/sessiooni/transport/UI ning 5 tegeliku hooki ja sessiooni integratsioonikatset. Need kontrollivad ebaselget kirjutusvastust, profiili/tokeni/blokeeringu muutust ja hilinenud vastuseid.
- Native PostgreSQL17.6: 43/43 katset läbisid non-superuser postgres all, sh täielik preflight/apply/verify, rollback vale järelkataloogi korral, API õigused, CAS/tombstone/replay, konto/aktiivne profiil/omand/mõlemapoolsed blokeeringud, paralleelsed päris ühendused ja pärandandmete säilimine. See on sünteetiline kohalik fixture, mitte live Supabase.
- Maci runner: 20/20 katkestuse/jätkamise/raporti katset ning 6/6 paketi tervikluse katset läbisid. SQL kirjutuskatse päevikustatakse enne käivitust; ebaselge tulemus lubab ainult eraldi lugemist.
- Värske Next.js build läbis 68 teega, build ID KVftxRqqJhLipwyf-qjmD. 948 sisendfaili räsi jäid buildi ajal samaks. Lint ja brauserifixture bundle koostamine läbisid.
- Ettevalmistuse Chromiumi käivitus lõppes enne lehe loomist puuduva binaari tõttu: 0 brauserijuhtu jooksis. See ajalooline piir säilib. Hilisem kasutaja arvuti/telefoni põhivoo kinnitus on eraldi Production-vastuvõtt, mitte automaatse testi tagantjärele õnnestumine.
- Täpsed käsud, failiräsid, tulemused ja piirid: docs/continuity/proofs/profile-following-v2-20261212/verification.json. Varasemad profiili, V1 lähtekorrastuse ja kataloogi vastuvõtud säilivad eraldi.

## Production / kasutajaliides

- V2 jälgimine 22a9e04 on paigaldatud ja vastu võetud. Maci raporti lähtepuu kattub GitHubi main-puuga; Verceli commit-status success ja kasutaja Ready 41s / Production kuvatõmmis kinnitavad sama väljalaset.
- Preflight → üks apply → eraldi read-only verify kinnitavad uue jälgimislepingu ja vana jälgimisligipääsu sulgemise enne commit/pushi. Olemasolevat paigaldajat, SQL-i ega kataloogidiagnostikat ei käivitata selleks uuesti.
- Taivo Garaaz → Jaani Pood: jälgimise alustamine/lõpetamine nähtaval. Milline Vedu jääb jälgimata; Taivo Garaazi valik säilib tagasi vahetades. Telefonis mõlemad tegevused õnnestusid kasutaja sõnaselge kinnituse järgi.
- Varasemad 1dacd60 tootenäidiste ploki eemaldamine, 9d893f0 tutvustus, 972c021 asukoha tühjendamine, 00bdfb9 kohe kuulutustesse avanemine ning fotode/mustandite/järjestuse vastuvõtud säilivad oma tõendiulatuses.

## Üks järgmine töö

Alusta piltidega teadete terviklikku V2 teostust: kontrolli olemasoleva teate- ja pilditee sobivust, seejärel aktiivse profiili omaniku teksti/fotode koostamine ja avaldamine ning avalikul profiilil uusim-ees piiratud leheküljed. Kasuta toimivaid pildilepinguid ja omanikukontrolli. Seejärel päris Uudised ainult valitud jälgitavate profiilide sisust. Jälgimise vastuvõttu ega vana diagnostikat ei korrata.

**Peatumisel:** Säilita vastu võetud paigaldus, paketid ja päevikud. Kasutaja luba tööharule/PR-ile ning kokkulepitud jätkamisele kehtib; seda ei küsita uuesti. Jälgimise Maci pakett ja SQL on lõpetatud, neid ei korrata. Uue töö avaldamisel kontrolli konkreetset lähtepuud ja tulemust; tundmatu kirjutuse vastus lahendatakse lugemisega. Vana pime toggle ei asenda V2 lepingut.

## Loe ainult vajalikku

- docs/continuity/profile-following-accepted-20261212.json — paigaldus, SQL-järelkontroll, täpne main-puu ja kasutaja arvuti/telefoni kinnitus.
- docs/architecture/profile-content-decision-20261211.md ning docs/continuity/PRODUCT_WORK_QUEUE.md — järgmise piltidega teadete töö sisu ja järjekord.
- docs/architecture/profile-following-v2-20261212.md — paigaldatud jälgimise leping ja pärandi piirid.
- docs/continuity/proofs/profile-following-v2-20261212/verification.json — muutmata kohalikud kontrollid ja nende piirid.
- docs/continuity/HOSTED_PORTAL.md — vastu võetud Production 22a9e04 ja järgmine töö.
- supabase/releases/profile-following-v1/README.md ning expected-contract.json — lõpetatud SQL väljalaske protokoll; käsud on ajaloolised, neid ei korrata.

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
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Selle kuvamuudatusega olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine 22a9e04 on vastu võetud; teated ja päris Uudised on järgmised tööd.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0, tootenäidiste ploki eemaldamine 1dacd60 ning aktiivse profiili jälgimine 22a9e04 on vastu võetud. Edasi piltidega teated → päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro; vastu võetud main 22a9e04f7ce51d81cfaa0fe457c567945ac03148 ja tree 721043a84053fc0f846d70b8f876ae5e88da1b9c.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post jäävad avamiseelsesse etappi.
- Varasem kohalik kontroll: Node v24.24.0, Next.js16.4.6; synthetic Supabase URL/key ja PostgreSQL17.6 eraldatud sünteetiline klaster. Kasutaja Macis tehti värsked testid/build ning üks live-SQL tehing ja eraldi järelkontroll; need tõendid on eraldi.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
