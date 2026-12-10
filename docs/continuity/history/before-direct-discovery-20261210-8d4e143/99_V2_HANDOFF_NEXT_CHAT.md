<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — telefoni asukohaotsing vastu võetud; otsingukeskne avaleht kontrollitud ja paigaldamiseks valmis

## Praegune checkpoint

Telefonis asukohaotsing ja profiili asukoha säilimine on kasutaja poolt vastu võetud. Järgmine lubatud töö — otsingukeskne avaleht — on valmis ja kohalikult kontrollitud. Kuulutused/Teenused/Töö, märksõna, riik ja kinnitatud koht avavad olemasolevad tulemuste vaated. Uue avalehe Maci paigaldus ja Ready / Production vastuvõtt on veel ootel.

## Lähtekood ja tõendi piir

- **Avalehe leping:** Avaleht kasutab olemasolevaid useDiscoveryUrl, useDiscoveryCenter ja DiscoveryLocationPicker mooduleid. Otsing viib samadesse piiratud lehekülgedega tulemusevaadetesse. URL säilitab märksõna, riigi, kinnitatud keskpunkti ja avalehel otsinguliigi.
- **Kinnitatud rakendus:** main 5bfe267543e269bf6ba9eb05d8eff7bb69c16cc3, tree 652c3142b2c0d9205f11ec48d8b94c654245f522. Värske origin/main kontroll 10.12.2026 on sama. Avaldamisaja ja fotode vastuvõtt säilib.
- **Piir:** Uut andmebaasi, SQL-i, salvestusõigust, profiilikirjutust, tulemuste lugejat ega makse-/AI-/uudiste funktsiooni ei lisata. Näidiskuulutused eemaldatakse avalehelt ning seni avalehele viinud Uudiste näidislink peidetakse päris uudiste etapini.
- **Tööharu:** work/otsingukeskne-avaleht-20261210, algus cb31e6c9981606dbae2f5e4f14010a8db79b80b8 dokumentide vastuvõtust. Maci paigalduse alus jääb main 5bfe267; kuue vastuvõtudokumendi muudatused tulevad kaasa.

## Tegelik kohalik katse

- 40/40 Node-kontrolli: avalehe navigeerimine 7, saatmise/IME/asukoha tõkked 6 ja senised otsingu frontend/hook kontrollid 27. Muudetud rakenduse lint läbis.
- Värske Next.js 16.4.6 build koos TypeScriptiga ja 68 teega läbis. Build ID ZBJyUuhtpnBlyEqQ9QX-U. Sünteetiline ehituse seade ei kasuta Productioni võtmeid.
- Tegelike komponentide ja ehitatud CSS-iga brauserikatse 13/13, sh 320/390 px, klaviatuur, uuesti proovimine ja hilise vastuse tühistamine. Eraldi päris Nexti tootmisserveri navigeerimiskatse 6/6. Need on kohalikud kontrollid, mitte kasutaja telefoni või päris tulemuste uus vastuvõtt.
- Täpne sisendite/räsitud tõendite koond on tests/home-search/proof/verification.json. Üleandmise kontroll on nõutud enne väljastamist ja Maci commit/push’i.

## Production / kasutajaliides

- Kinnitatud Productioni lähtekoht on 5bfe267. Kahe fotoga mustandist avaldamine arvutis ja telefonis ning esimese tegeliku avaldamisaja järjestus on kasutaja poolt vastu võetud; neid katseid ei korrata.
- Kasutaja 10.12.2026: telefonis asukoha järgi otsing toimib; otsingukoha vahetamine ei vahetanud profiilis asukohta. See sulgeb nende kahe kasutustee senise lahtise kontrolli, mitte kõik koormuse, riigipiiri või kontode juhtumid.
- Uue avalehe Maci paigaldus, Verceli Ready / Production ning kasutaja päris avalehe katse ei ole veel kinnitatud.

## Üks järgmine töö

Väljasta kontrollitud ainult koodi pakett selqiro-avalehe-otsing-20261210.zip. Kasutaja käivitab HOSTED_PORTAL.md ühe käsu main 5bfe267 pealt; paigaldaja nõuab täpset alust, 13 sihitud testi, üleandmist ja värsket build’i enne commit/push’i. Seejärel kontrolli sama jooksu raportit, uue commit’i Ready / Production ja avalehe päris otsingut. Pärast vastuvõttu jätka PRODUCT_WORK_QUEUE.md järgmist etappi. Vanade asukoha või fotode paigaldajaid ei käivitata.

**Peatumisel:** Säilita vastu võetud main 5bfe267 ja ajaloolised tõendid. Uus avalehe paigaldaja muudab ainult täpselt seotud lähtefaile; SQL-i, võtmeid, Storage’i ega profiile ei kirjuta. Ootamatu kohaliku või origin/main seisu korral säilita sama jooksu raport ning peatu; lõpetatud paigaldajaid ega päevikuid ei lähtestata.

## Loe ainult vajalikku

- docs/continuity/PRODUCT_WORK_QUEUE.md — taastatud ja kasutaja kinnitatud tööjärjekord; aktiivne avalehe etapp.
- docs/architecture/home-search-20261210.md — avalehe ulatus, ühine otsing, tagasiliikumine ja kontrollide piir.
- docs/continuity/home-search-prepared-20261210.json ja tests/home-search/proof/verification.json — uue avalehe kontrollitud ulatus ja tõendite piir.
- docs/continuity/HOSTED_PORTAL.md — käesoleva avalehe väljalaske seis ja paigaldus.
- docs/continuity/discovery-phone-accepted-20261210.json ja publication-order-accepted-20261210.json — kasutaja vastuvõtud, mida ei korrata.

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
- Praegu tehakse kasutaja lubatud otsingukeskset avalehte. Uudised, piltidega teated, tutvustus, esiletõstmine, reklaamid, maksed, konto sulgemine ja salvestatud otsing jäävad järgmisteks eraldi töödeks.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro; kinnitatud main 5bfe267543e269bf6ba9eb05d8eff7bb69c16cc3. Teenuse autentimine ja sätted jäävad olemasolevaks.
- Olemasolev Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post on hilisem avamiseelne töö.
- Avalehe kandidaat on isoleeritud tööharus. Sünteetiline ehituse ja brauseri seadistus ei kasuta tegelikke kontosid ega muuda teenust.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
