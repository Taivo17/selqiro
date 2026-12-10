<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — hobuse avaldamise tõrge; ainult lugemise kontroll valmis

## Praegune checkpoint

Asukohaotsingu 46a5e53 paigaldus ja avalik kasutustee on varasema tõendi ulatuses vastu võetud. Uus hobuse avaldamine nurjus telefonis ja arvutis; mustand säilis, piltide kinnitamine ei jõudnud lõpuni. Katkekoht on esimese SOURCE-pildi saatmine, täpne HTTP põhjus on veel teadmata. Kahe samaaegse vormi taastamisviga on lähtekoodist tuvastatud. Valmis on eraldi ainult lugemise diagnostika, mitte rakenduse parandus.

## Lähtekood ja tõendi piir

- **Rakenduse alus:** GitHubi main 46a5e53a4d56ce2026c765319263c3a54200f593, puu 49da3a5803a1bf5ed10477be743a90926369fdd8; 10.12 loetud haru vastab. Rakenduse lähtekoodi ei muudetud.
- **Maci tõendi piir:** Viimane terminaliraport on 09.12 edukas paigaldus. 10.12 brauseripildid kinnitavad avaldamistõrget, mitte värsket Maci Giti seisu. Uus diagnostika kontrollib haru, HEAD-i, tööpuud/indexit, remote’i ja lähtefaile enne lugemisi.
- **Uus väljastatud pakett:** selqiro-pildisaatmise-kontroll-20261210.zip; SHA-256 f8419de9dc811541c62a22a288ac341148bbcccdf964912d64e5a72649060b4e. Täpne koopia, manifest ja kohalikud kontrollid: horse-source-upload-diagnostic-20261210.json.
- **Dokumentatsioon:** See tööjärg salvestatakse eraldi work/asukohaotsing-vastuvott-20261209 harus ja draft PR-is #1. Seda ei eeldata Macis ega Productionis rakendatuks. Eelnev seis säilib history/before-source-upload-diagnostic-20261210/ all.

## Tegelik kohalik katse

- Uue diagnostika 77 sihitud kontrolli läbisid: 21 käivitus-/HTTP-/raportirada, 22 DB-vastuselepingut, 15 logilepingut, 11 SQL-katset ja 8 ClickHouse-katset. ZIP-i lahtipakitud tegelik käivitus laadis kõik 16 kinnitatud moodulit.
- SQL-katsed olid PGlite 0.3.14 / PostgreSQL 17.5 sünteetilisel skeemil; current_database() kohandati ainult lokaalses testikoopias pärast muutumatu päringu kontekstikeelu kontrolli. Maci/API vastus vajab päris jooksu.
- Käivitusahela katsed kasutasid sünteetilist võrku, võtmeallikat ja Maci Giti seisu; päris päevik, lukk, nonce, validaatorid ja raporti väljastamine olid ahelas. Puuduv schema-valik eristub tühjast edukast valikust.
- Rakenduse build’i ega varasemaid laiu rakendusteste ei korratud: rakenduse kood ei muutunud. Taastamisvaate uus regressioonitest ja tegelik UI-parandus on tegemata.

## Production / kasutajaliides

- 46a5e53 Ready / Production ning varasema asukohaotsingu avaliku brauserikatse ulatus säilivad dokumendis discovery-location-accepted-20261209.json. Uut deployment’i ei tehtud.
- 10.12 kasutaja: telefonis Jaani pood, arvutis Taivo Garaaz; hobuse avaldamine ning Jätka/Kontrolli salvestatud tulemust ei jõudnud eduni. Arvuti hobutest jäi Minu alas piltideta mustandiks.
- Arvuti esimese katse kuvatõmmis: 2 ettevalmistatud fotot, 1 saatmiskatse, kogukestus 4,434 s ja saatmine 0,5344 s. Pildi verify/WEB/publish etappi seal ei ole. Telefoni jätk oli 0,7716 s, ilma uue saatmiseta.
- Taastatud hobusetoiming (hobutest, Tarbja, 2 foto kirjeldust) ja uus tühi tavakuulutuse vorm (profiilist Türi) ilmusid korraga. Lähtekood kinnitab tööala lukustuse viga; Tarbja asukoha ülekirjutamist need pildid ei tõenda.
- Vaata toimingu andmeid näitab sisestatud sisu, mitte veakoodi. SOURCE-i keeldumise põhjus, andmebaasi praegune seis ja logide olemasolu vajavad diagnostika tulemust. Fotode kirjelduste arv ei tõenda üleslaadimist.

## Üks järgmine töö

Paki selqiro-pildisaatmise-kontroll-20261210.zip Downloads-kaustas lahti ja käivita üks kord: python3 -I -B "$HOME/Downloads/selqiro-pildisaatmise-kontroll-20261210/loe_seis.py". Saada selle jooksu SAADA SEE FAIL real näidatud JSON. See on lugemiskontroll; uut kuulutust ei looda ega fotot korrata. Tulemuse järel tehakse tõendatud saatmisparandus ja taastamisvaate kitsas parandus koos vajalike kontrollidega.

**Peatumisel:** Säilita praegune mustand, brauseri taastamisandmed ja varasemad päevikud. Alumist tühja vormi ei kasutata pooleli hobusekuulutuse jätkamiseks. Vanu asukoha paigaldajaid ega edukat SQL-i ei korrata. Osalise diagnostika korral saada sama jooksu raport; kui seda ei loodud, saada STOP-rida. Ilma teenuse tõendita ei nimetata 403, RLS-i, CORS-i ega allkirja vea põhjuseks ega laiendata õigusi.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks uus ainult lugemise käsk ja raporti üleandmine.
- docs/continuity/horse-source-upload-diagnostic-20261210.json — külmutatud pakett, testitõendid ja nähtud katkekoht.
- docs/architecture/horse-source-upload-diagnostic-20261210.md — tegelik saatmisahel, taastamisvaate põhjus ja vajaliku paranduse piir.
- docs/continuity/discovery-location-accepted-20261209.json — säiliv asukoha paigalduse/Productioni/public-katse tõend.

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

- Kinnitatud siht /Users/taivo/selqiro, main 46a5e53. Diagnostika kasutab Maci olemasolevat kontrollitud Keychaini lugemist; uut võtit ei küsita. Ainult diagnostika enda privaatne päevik/raport kirjutatakse.
- Production https://selqiro.vercel.app. Uues veauuringus pilve haldusliideseid ei käivitatud; kasutaja autentitud brauseritoiminguid näitavad tema kuvatõmmised.
- Supabase vyjletlmwoiwxsnsunlm. Pakett loeb ühe READ ONLY / ROLLBACK DB-päringu ja võimalusel ühe leitud katsetega piiratud Storage-logide GET-päringu. Ajavahemik 10.12 kell 09–11 Eesti aja; kuni 20 samas vahemikus loodud mitteavaldatud hobusekatset.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
