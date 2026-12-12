<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 12.12.2026 Europe/Tallinn — Storage’i õiguse kontrolli parandus ja seotud jätkamine

## Praegune checkpoint

Teadete Maci 82 testi ja build säilivad. 13.26 diagnostika kinnitas Storage’i omanikurolli kontrolli takistuse, täpse before-seisu ja apply=0. Parandus läbis 13 SQL- ning jätkamine 24 sihitud kontrolli. Järgneb üks seotud Maci jätkamiskäsk; Production on endiselt 22a9e04.

## Lähtekood ja tõendi piir

- **Paigaldatud alus:** main 22a9e04f7ce51d81cfaa0fe457c567945ac03148; tree 721043a84053fc0f846d70b8f876ae5e88da1b9c. Värske GitHubi lugemine kinnitas sama alust; järgnev Maci pakett nõuab seda täpselt.
- **Tööharu:** work/profiili-teated-20261212 ja draft PR #11: diagnostika salvestatud 997b6894, puu 78a392df; main eraldi kinnitatud endiselt 22a9e04. Täpne avaliku üleslaadimise luba on olemas. Parandatud SQL-i jätk lisatakse samale tööharule.
- **Tooteotsus:** docs/architecture/profile-announcements-and-own-news-20261212.md täpsustab oma sisu Uudistes. See asendab vanema ainult jälgitavate profiilide sõnastuse. Käesolev väljalase ei ava koondatud Uudiste voogu.
- **Kontrollid:** docs/continuity/proofs/profile-announcements-20261212/verification.json seob kohalikud testid, buildi, allikaräsid ja piirid. SQL/runneri tõendid on seal viidatud; need ei ole hosted Supabase katse.
- **Paigalduspakk:** Uus selqiro-profiili-teadete-jatk-20261212.zip seob täpselt algse peatunud jooksu, lõpetatud diagnostika, parandatud SQL-i ja eraldi jätkamispäeviku. Algseid pakke ega päevikuid ei muudeta. Lõplik ZIP-räsi, kandidaatpuu ja piiratud CSS-võrdlus on eraldi väljastustõendis.
- **Varasem vastuvõtt:** profile-following-accepted-20261212.json säilitab jälgimise Maci raporti, SQL-kinnituse ning arvuti/telefoni ja profiilivahetuse kasutajakinnituse. Jälgimise paigaldust ega vana diagnostikat ei korrata.
- **Peatunud jooks:** profile-announcements-preflight-accepted-20261212.json seob uue raporti 58de97ac2481…, täpse enne-seisu ja ainsa puuduva Storage-rolli pärimisõiguse. Algne ZIP ja päevik säilivad; uus jätk kasutab seniseid teste/buildi.

## Tegelik kohalik katse

- Rakenduse 82/82 testi läbisid, sh 21 serveri, 27 teadete kasutajaliidese ning ühise galerii, profiili privaatsuse ja jälgimise regressioonikontrollid. Täpsed käsud ja lähtefailide räsid on verification.json tõendis; kontrolliti ka päris eraldatud native-pilditöötlust.
- Native PostgreSQL17.6: 40/40 kontrollrühma non-superuser postgres all, sh CAS/paralleelsus, nähtavus, Storage õigused, kirjutuse ühekordsus, füüsiline koristus, 210 seotud ajaloolise foto järel uue lisamine ning täielik preflight/apply/verify ja tagasipööre kõrvalekalde korral. Sünteetiline kohalik fixture.
- Algse Maci runneri/paketi 28/28 kohalikku testi läbisid. Kasutaja uus Maci raport kinnitab 82/82 rakenduse testi, handoff’i ja Next.js16.4.6 buildi; 77 buildi faili on päevikus seotud. Neid kontrolle ei korrata diagnostika jaoks.
- Värske Next.js16.4.6 Turbopack build läbis, 72 route’i; 983 ehitussisendi räsi jäi samaks. TypeScript ja sihitud lint läbisid. Mõlema uue API-tee jälitusmanifest sisaldab native-pilditöötluse faile, Sharpi ja libvipsi.
- Automaatset GUI-/telefonikatset ei loeta tehtuks: kohalik Chromiumi käivitusfail puudub. Tegelik foto valimine, mustandist jätkamine ja avalik galerii kontrollitakse kasutaja portaalis pärast sama väljalaske Ready / Production kinnitust.
- Diagnostika 39, parandatud SQL-õiguse 13 PG17.6 kontrollrühma ning jätkamiskäsu 24 kontrolli läbisid. Jätkamise tõend: tests/profile-announcements-continue-v1/proof.json. Supautils-hook puudub kohalikult; 16 parserivarianti on sünteetilised, hosted SQL jõustab päris õigused. Teate kasutuskatse on ootel.

## Production / kasutajaliides

- Paigaldatud ja vastu võetud on V2 jälgimine main 22a9e04; Maci raport, sõltumatu SQL-järelkontroll, GitHubi puu ja kasutaja Ready 41s / Production kattuvad.
- Taivo Garaaz ja Milline Vedu jälgivad eraldi; arvuti alustamine/lõpetamine, tagasi vahetades säilinud valik ning telefoni mõlemad tegevused on kasutaja poolt kinnitatud.
- Piltidega teadete paigaldus peatus enne andmebaasi kirjutust ja commit/pushi. Draft PR #11 Preview ei ole Productioni ega tegeliku teate kasutuse kinnitus. Koondatud Uudiste voog on järgmine eraldi arendus.
- Varasemad tootenäidiste eemaldamise, tutvustuse, asukoha, fotode, mustandite ja avaldamisaja vastuvõtud säilivad oma tõendiulatuses.

## Üks järgmine töö

Käivita Maci projekti kaustas uus selqiro-profiili-teadete-jatk-20261212/jatka.py --publish; hoia mõlemad varasemad pakid alles. Jätk kontrollib säilinud teste/buildi ja lähtepuud, teeb värske handoff-kontrolli, SQL-eelkontrolli, ühe apply ning sõltumatu readback’i. Edasi sama commit’i Ready / Production ja teate kasutuskatse. Koondatud Uudised jääb järgmiseks.

**Peatumisel:** Säilita algne teadete paigalduspakk, päevik ja läbitud testid/build. Diagnostika näitas 42501 ning storage_owner_role_usage=false, kuid ei ole paigaldusluba ega apply-kviitung. Õigusi, rolle ega Storage’i seadistust ei laiendata. Kasuta täpset toetatud eelkontrolli ja lõpliku SQL-i õiguste jõustamist. Kasutaja täpne luba avalikule tööharule/PR #11-le saatmiseks on nüüd olemas. Main jääb guarded paigalduseni 22a9e04 peale.

## Loe ainult vajalikku

- docs/continuity/profile-announcements-authority-correction-20261212.json — praegune takistus, täpne SQL-parandus ja kontrollide piirid.
- docs/continuity/proofs/profile-announcements-preflight-20261212/verification.json — ühe päringuga diagnostika 39 kontrolli, faili räsid ja kohaliku katse piirid.
- docs/architecture/profile-announcements-and-own-news-20261212.md — kehtiv sisude ja oma Uudiste otsus.
- docs/continuity/proofs/profile-announcements-20261212/verification.json — kohalike katsete/buildi täpne tõend ja piirid.
- src/features/profile-announcements/README.md ning src/server/profile-announcements/README.md — koostamise, taastumise, piltide ja avalike lugemiste leping.
- scripts/releases/profile_announcements_continue/README.txt — säilinud tõenditega jätkamine; algsed kaustad jäävad alles.
- scripts/releases/profile_announcements/README.txt — uue paigaldaja käivitamine ja sama jooksu kontrollitud jätkamine.
- docs/continuity/HOSTED_PORTAL.md ning PRODUCT_WORK_QUEUE.md — paigaldatud alus, ettevalmistus ja järgnev järjekord.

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
- 11.12.2026 kasutaja otsus: püsiv tutvustus jääb tekstipõhiseks; värske info tuleb piltidega teadetesse; eraldi tootenäidiste avalikust plokist loobutakse. Teated on uusim ees ning vanemad piiratud lehekülgedena. Olemasolevaid näiteid automaatselt teadeteks ei teisendata. Jälgimine 22a9e04 on vastu võetud; uus teadete teostus on ettevalmistus, koondatud Uudised järgmine töö.
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Kohe kuulutustesse avanemine 00bdfb9, asukohavälja tühjendamine 972c021, tutvustus 9d893f0, tootenäidiste ploki eemaldamine 1dacd60 ning aktiivse profiili jälgimine 22a9e04 on vastu võetud. Edasi piltidega teated → päris Uudised → esiletõstmine → reklaamid → avamiseelne lõpetamine.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro; vastu võetud main 22a9e04f7ce51d81cfaa0fe457c567945ac03148 ja tree 721043a84053fc0f846d70b8f876ae5e88da1b9c.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post jäävad avamiseelsesse etappi.
- Maci paigaldaja 12.12 uus raport kinnitas värskeid teste/buildi; read-only eelkontroll ebaõnnestus enne kirjutust. Kohalikud diagnostikakatsed kasutavad eraldatud PostgreSQL17.6 fixture’t; hosted-andmebaasi uut päringut selles tööruumis ei tehtud.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
