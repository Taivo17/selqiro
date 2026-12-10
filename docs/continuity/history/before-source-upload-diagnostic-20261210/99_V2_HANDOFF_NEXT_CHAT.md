<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 09.12.2026 Europe/Tallinn — asukohaotsingu paigaldus, Production ja avalik kasutustee vastu võetud

## Praegune checkpoint

Commit 46a5e53a4d56ce2026c765319263c3a54200f593: kasutaja Maci raport kinnitab ühe SQL-rakenduse, sõltumatu järelkontrolli ning commit/push’i. Sama commit on kasutaja Ready / Production kuvatõmmisel ja GitHubi main-harus. Avalikus portaalis on kontrollitud kohavalik, kaugusjärjestus, kolme otsingusuuna ühine asukoht, riigivahetus, tagasitee ja lisaleht. Järgneb üks uue hobusekuulutuse asukohaga avaldamise kontroll kasutaja telefonis.

## Lähtekood ja tõendi piir

- **Vastu võetud lähtekood:** main 46a5e53a4d56ce2026c765319263c3a54200f593; Git-puu 49da3a5803a1bf5ed10477be743a90926369fdd8. GitHubi haru loeti selles vestluses.
- **Maci tõend:** Jooks lõpetatud 09.12.2026 kell 21:45:02 Europe/Tallinn; stage=complete, database=commit_verified, push=verified. Raporti lõpu tööpuu/indexi kontrollid läbisid; see ei ole hilisema Maci seisu uus lugemine.
- **Vastuvõtu tõend:** docs/continuity/discovery-location-accepted-20261209.json seob raporti räsi, kasutaja Production-kuvatõmmise ning selle vestluse avaliku brauserikatse ulatuse.
- **Tööjärje muudatus:** See dokumentatsiooni vastuvõtt valmistatakse eraldi work/asukohaotsing-vastuvott-20261209 harus. Productioni rakenduse alus on jätkuvalt ülal nimetatud 46a5e53; järgmise koodisammu eel kontrollitakse Maci tegelikku seisu.
- **Ajalugu:** Eelnev CURRENT_STATE, genereeritud üleandmine ja HOSTED_PORTAL säilivad history/before-discovery-location-acceptance-20261209/ all. Vanu paigaldajaid ega päevikuid ei muudeta.

## Tegelik kohalik katse

- Muutumatu rakenduse 150 testi ja 73 build-faili tõend kasutati Macis pärast värsket sisendikontrolli uuesti; build=reused_verified.
- Jätku kuus SQL-lepingu kontrolli ja genereeritud üleandmise kooskõla läbisid värskelt.
- Kaks ainult lugemise eelkontrolli kinnitasid algseisu; üks SQL-rakendus kinnitas COMMIT’i; eraldi ainult lugemise päring kinnitas sama järelseisu.
- Selles vestluses rakenduse lähtekoodi ei muudetud. Dokumentatsiooni üleandmine genereeritakse olemasoleva rendereriga ja kontrollitakse --check käsuga.

## Production / kasutajaliides

- Kasutaja 21:46:28 kuvatõmmis näitab 46a5e53 Ready / Production. Raporti READY_NOT_CHECKED jääb ajaloolise jooksu väljaks; kuvatõmmis on eraldi hilisem tõend.
- Avalik selqiro.vercel.app katse: Türi/Eesti säilis Kuulutused → Teenused → Töö → Kuulutused; kuulutuste kaugusjärjestus oli 0, 0, 2, ligikaudu 12 km ja edasi.
- Kuulutuse 221 detail avanes; Tagasi kuulutuste juurde taastas sama keskpunkti ja tulemused. Soome valik eemaldas Eesti keskpunkti ning tühi Soome vaade ei toonud Eesti pakkumisi.
- Valga/Eesti kohavalik ja riigikontekst töötasid; lähimad vaadeldud tulemused olid Tartu 78 km ja Tori 106 km. Sobiva Läti võrdluspakkumise puudumisel ei ole see eraldi piiriülese andmepaari katse.
- Eesti riigivaates lisandus nupuga järgmine leht: 30 → 33 unikaalset pakkumislinki, esimese 30 järjekord säilis. Riigivaates olid ka vanemad pakkumised, mis lähedusvaates ei ilmunud; kaugtöö tühi vaade kasutas uudsust ja selgitas, et kaugust ei kasutata.
- Brauserikatse oli välja logitud töölauavaates. Telefoni uus hobuse avaldamine, profiili/mustandi mõju, autentitud blokeeringud ja koormustaluvus ei ole selle katsega kinnitatud.

## Üks järgmine töö

Kasutaja telefonis: lisa üks uus testhobusekuulutus, vali asukoha soovitusest selgelt näiteks Paide, avalda ning kontrolli sama pakkumist Türi/Eesti lähedusotsingus. Seejärel kontrolli, et otsinguriigi ajutine muutmine ei muutnud profiili põhiasukohta. Saada tulemus ja vajadusel kuvatõmmis; vana paigalduskäsku ei korrata.

**Peatumisel:** Lõpetatud asukohaotsingu pakette, SQL-i ja diagnostikat ei korrata. Uue kasutusvea korral säilita täpne tegevus, nähtav teade, URL ja kuvatõmmis ning diagnoosi ainult seda teed. Enne järgmisi Maci kirjutusi kontrollitakse tegelikku haru, HEAD-i, tööpuud/indexit ja kinnitatud remote’i; dokumentatsiooniharu ei eeldata Macis rakendatuks.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks järgmine telefoni kasutuskontroll; käivitatavat paigalduskäsku pole.
- docs/continuity/discovery-location-accepted-20261209.json — uued paigalduse ja avaliku brauserikatse tõendid ning piirid.
- docs/architecture/discovery-location-20261209.md — otsingu ja hobuse kinnitatud asukoha leping; selle varasemad paigaldusseisu kirjeldused on ajalugu.
- docs/architecture/discovery-location-warn-recovery-20261209.md — lõpetatud käivitus- ja SQL-paranduse põhjendus.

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

- Maci viimane raportiga kontrollitud siht /Users/taivo/selqiro, main 46a5e53; värske GitHubi main vastab. Maci hilisemat tööpuud selles vestluses ei loetud.
- Olemasolev Production: https://selqiro.vercel.app. Verceli tõend pärineb kasutaja kuvatõmmisest; avalik kasutustee kontrolliti eraldi brauseris.
- Supabase vyjletlmwoiwxsnsunlm: raporti üks rakendus ja sõltumatu kataloogi järelkontroll kinnitatud. Selles vestluses uut SQL-i ega andmebaasi halduspäringut ei tehtud.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
