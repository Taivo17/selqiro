<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 12.12.2026 Europe/Tallinn — V2 jälgimise terviklik väljalase kohalikult kontrollitud, ootel Maci paigaldus

## Praegune checkpoint

V2 Jälgi / Lõpeta jälgimine on terviklikult valmis koos nelja vana RPC ja store_follows API-õiguste sulgemisega. 106 rakenduse testi, 43 päris kohaliku PostgreSQL17.6 kontrolli ja värske 68-teeline build läbisid. Muudatus kuulub tööharu mustand-PR-i #10 ning täpselt main 1dacd60 alusele koostatud Maci paigalduspaketti. Live SQL-i ega uut Production-paigaldust pole siin tehtud.

## Lähtekood ja tõendi piir

- **Kasutaja suunis:** V1 jälgimine oli olemas. V2 töökindluse jaoks tuleb vana teostuse jäänused ja serverilepingu piirid läbi vaadata; uus V2 jälgimine ei tohi tugineda pimedale ümberlülitusele ega kogu jälgimisnimekirja brauserisse laadimisele.
- **Live-kataloog:** READ_ONLY_CATALOG_CAPTURED, complete=true; 25 funktsiooni, 10 tabelit, 5 skeemi, 12 rolli, 20 liikmesust, 1 trigger ja 172 otsest sõltuvust. Neli vana SECURITY DEFINER jälgimise RPC-d ja konto-ID-põhised tabeliõigused vajavad V2 üleminekul sulgemist. Uut diagnostikakäiku selle ulatuse jaoks ei vajata.
- **Paigaldatud alus:** main 1dacd60d804ad59947a2abb4ccc723617a03bd96, tree a05568e846962d3d1e970433738017285cd1f577, 3629 faili. Profiili lihtsustamise vastuvõtt: docs/continuity/profile-simplification-accepted-20261212.json.
- **Praegune muudatus:** Avaliku profiili V2 jälgimisnupp ja aktiivse identiteediga seotud kliendiseanss; kaks autentitud RPC-d ja eraldi privaatne paaritabel; nelja vana RPC ja vana tabeli/veergude API õiguste sulgemine samas tehingus. Pakett sisaldab ka 10 kasutuseta V1 lähtefaili ja ühe vana testifaili eemaldamist.
- **Tõendi piir:** Rakenduse, runneri ja päris kohaliku PostgreSQL17.6 kontrollid on lõpetatud. Live-kataloogi 12.12 vastuvõtt on migratsiooni võrdlusalus. Uus live-SQL, Maci käivitus, Vercel Ready / Production ja päris brauseri funktsionaalne vastuvõtt on veel ootel; vana tööharu preview ei tõenda uut Production-seisu.
- **Tööharu:** work/v1-jalgimise-korrastus-20261212, olemasolev kasutaja loaga mustand-PR #10 https://github.com/Taivo17/selqiro/pull/10. Varasem vastu võetud kataloogipunkt oli remote 1ad93fe3f187cd00bca5fe88dd52a0c060eefcff, tree 5267ea58ef34bf5e7ddb19c0b2eb2bd07198aa79. Käesolev täielik lähtepuu on uue commit’i sisu; täpne paigaldatav puu seotakse paketi manifestis ja runtime-päevikus, et vältida commit’i eneseviidet.
- **Varasem seis:** Eelmise väljalaske ettevalmistuse dokumendid säilivad main 1dacd60 Git-ajaloos. Ajaloolisi vastuvõtte, tõendeid, väljastatud pakette ja päevikuid ei kirjutata ümber.

## Tegelik kohalik katse

- 106/106 rakenduse testi läbisid, sh 18 kliendi/sessiooni/transport/UI ning 5 tegeliku hooki ja sessiooni integratsioonikatset. Need kontrollivad ebaselget kirjutusvastust, profiili/tokeni/blokeeringu muutust ja hilinenud vastuseid.
- Native PostgreSQL17.6: 43/43 katset läbisid non-superuser postgres all, sh täielik preflight/apply/verify, rollback vale järelkataloogi korral, API õigused, CAS/tombstone/replay, konto/aktiivne profiil/omand/mõlemapoolsed blokeeringud, paralleelsed päris ühendused ja pärandandmete säilimine. See on sünteetiline kohalik fixture, mitte live Supabase.
- Maci runner: 20/20 katkestuse/jätkamise/raporti katset ning 6/6 paketi tervikluse katset läbisid. SQL kirjutuskatse päevikustatakse enne käivitust; ebaselge tulemus lubab ainult eraldi lugemist.
- Värske Next.js build läbis 68 teega, build ID KVftxRqqJhLipwyf-qjmD. 948 sisendfaili räsi jäid buildi ajal samaks. Lint ja brauserifixture bundle koostamine läbisid.
- Tegelik Chromiumi käivitus lõppes enne lehe loomist: /usr/lib/chromium/chromium puudub. Uut GUI-, mobiili- ega hydration-tõendit ei ole; 0 brauserijuhtu jooksis. Lühike tegeliku portaali katse tehakse pärast paigaldust.
- Täpsed käsud, failiräsid, tulemused ja piirid: docs/continuity/proofs/profile-following-v2-20261212/verification.json. Varasemad profiili, V1 lähtekorrastuse ja kataloogi vastuvõtud säilivad eraldi.

## Production / kasutajaliides

- Paigaldatud ja vastu võetud: 1dacd60 tootenäidiste avaliku ploki eemaldamine; 9d893f0 tutvustuse nähtavus; 972c021 asukohavälja tühjendamine; 00bdfb9 kohe kuulutustesse avanemine. Fotode, mustandite, järjestuse ja telefoni asukoha varasemad vastuvõtud säilivad.
- 1dacd60 Maci raport, GitHubi main-puu ja kasutaja Ready 24s / Production kuvatõmmis kattuvad. Töölaua profiili kuvatõmmis kinnitab tekstipõhise Tutvustuse järel teenuseid ja tootenäidiste puudumist. Uut mobiili, ettevõtteprofiili ega salvestamise katset ei väideta.
- V2 jälgimine ja vana serveriligipääsu sulgemine on valmis lähtekoodis ning kaitstud Maci väljalaskes. Neid ei loeta paigaldatuks enne uut Maci JSON-raportit ja matching Verceli/portaali vastuvõttu. Paigaldatud alus on endiselt 1dacd60.

## Üks järgmine töö

Käivita valmis selqiro-v2-jalgimine-20261212/uuenda.py --publish kasutaja Macis. Paigaldaja kontrollib kogu aluspuud, säilitab failivarukoopiad, teeb värsked rakendusetestid ja buildi, täpse SQL-eelkontrolli, ühe tehingu ning sõltumatu SQL-järelkontrolli enne main commit/pushi. Võta vastu sama jooksu JSON, matching Vercel Ready / Production ning lühike Jälgi/Lõpeta jälgimine, identiteedi vahetuse ja telefoni katse. Seejärel piltidega teated → päris Uudised. Varasemat kataloogikäsku ei korrata.

**Peatumisel:** Säilita eelmine paigaldus, paketid ja päevikud. Kasutaja luba tööharule/PR-ile ning konkreetsele jätkamisele kehtib; seda ei küsita uuesti. Kaitstud pakett lubab maksimaalselt ühe SQL-kirjutuskatse ja nõuab sõltumatut järelkontrolli. Tundmatu apply/push tulemus lahendatakse lugemisega. Puuduv uus kinnitus ei ole edu. Vana kataloogidiagnostikat ei korrata ning vana pime toggle ei asenda uut lepingut.

## Loe ainult vajalikku

- docs/architecture/profile-following-v2-20261212.md — valmis funktsiooni leping, pärandi piirid ja lühike portaali vastuvõtt.
- docs/continuity/proofs/profile-following-v2-20261212/verification.json — värsked kohalikud kontrollid ja nende piirid.
- scripts/releases/profile_following/README.txt — konkreetse Maci paigalduse käsk, ühe SQL-katse jätkamine ja raport.
- supabase/releases/profile-following-v1/README.md ning expected-contract.json — SQL protokoll ja exact catalog pins.
- docs/continuity/HOSTED_PORTAL.md — paigaldatud 1dacd60 ning uue väljalaske vastuvõtu ootus.
- docs/architecture/legacy-following-catalog-accepted-20261212.md — varasema kirjutusvaba kataloogi vastu võetud alus.
- docs/architecture/profile-content-decision-20261211.md ja docs/continuity/PRODUCT_WORK_QUEUE.md — sisude jaotus ning järgmine piltidega teadete töö.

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
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Selle kuvamuudatusega olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine, teated ja päris Uudised on edasine töö.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0 ning tootenäidiste avaliku ploki eemaldamine 1dacd60 on vastu võetud. V2 jälgimine ja vana jälgimisligipääsu sulgemine on tervikliku väljalaskena valmis ja kohalikult kontrollitud; Maci/Production-vastuvõtt järgneb. Siis piltidega teated → päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro, vastu võetud main 1dacd60d804ad59947a2abb4ccc723617a03bd96 ja tree a05568e846962d3d1e970433738017285cd1f577.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post jäävad avamiseelsesse etappi.
- Kohalik kontroll: Node v24.24.0, Next.js16.4.6; synthetic Supabase URL/key. PostgreSQL17.6 eraldatud sünteetiline klaster mitme ühendusega; teenuse võtmeid ega live-ridu ei kasutatud. Maci pakett nõuab varasema vastu võetud paigalduse täpseid sõltuvusi.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
