<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — eraldi avalehe tõlgendus parandatakse: portaal avaneb kohe kuulutustes

## Praegune checkpoint

8d4e143 paigaldus ja Ready / Production on tehniliselt kinnitatud. Kasutaja varasem väljavõte kinnitab kohe kuulutustesse avanemist; eraldi otsinguavalehe tõlgendus on parandatud. 44 sihitud kontrolli, lint, värske ehitus ning 9 komponendi- ja 7 päris Nexti brauserikatset läbisid. Uue paranduse Maci väljalase ja kasutaja vastuvõtt on ootel. Automaatne kinnituskontroll peatas GitHubi üleslaadimise; selle konkreetse paranduse välisesse hoidlasse avaldamise luba on ootel.

## Lähtekood ja tõendi piir

- **Paigaldatud lähtekoht:** main 8d4e14354eca88bce8c29b2e6ccda7cd7ded5fa1, tree 0970d583589ec125607333dcd574045b63f2c58a. Täpne uus alus on raporti ja origin/main lugemisega kinnitatud.
- **Piir:** Sama tulemuste lugeja ja asukohaotsing; uusi SQL-i, Storage’i, profiilikirjutuse, sõltuvuste, maksete, AI või uudiste muudatusi ei lisata. Vana avalehe moodulid jäävad kasutamata ja nende tõendid ajalooks.
- **Sissepääsu leping:** Üldaadress ja /v2 suunavad /v2/products lehele. Üks varasem tab=services/jobs säilitab otselingi sihi. Kõik muud päringu väärtused ja kordused säilivad sihtlehe kontrollideni; logo/Leia viivad kuulutustesse.
- **Tööharu:** work/otse-kuulutustesse-20261210, algus paigaldatud main 8d4e143 pealt. Varasem home-search ettevalmistuse tõend säilib oma algses ulatuses.
- **Väljalaske luba:** Selle paranduse GitHubi create_tree lükkas automaatne kinnituskontroll tagasi välise lähtekoodi/metaandmete avaldamise loa puudumise tõttu. Ebaõnnestunud toimingut ei korratud; uut GitHubi puud, haru ega PR-i pole loodud. Kohalik ülevaadatav paranduspakk valmib enne loa küsimist.

## Tegelik kohalik katse

- 44/44 Node-kontrolli: otsene sissepääs 10, ühine navigeerimine 7 ja senise asukohaotsingu frontend/hook kontrollid 27; null ebaõnnestumist või vahelejätmist. Seitsme muudetud rakenduse faili lint läbis.
- Värske Next.js 16.4.6 build koos TypeScriptiga ja 68 teega läbis. Build ID mxlvyybQ91sv9WXSRsS8l; Productioni võtmeid ei kasutatud.
- 9/9 tegelike komponentide brauserikatset ja 7/7 päris Nexti brauserikatset läbisid; viimane sisaldab 9 HTTP-ümbersuunamist. 390/320 px vaated mahuvad laiusesse, koodi/ehituse räsid ei muutunud ning brauserivigu polnud.
- Tõend: tests/direct-discovery/proof/verification.json. Vastused on kohalikud sünteetilised andmed või tõrked; Productioni andmeid, kontosid ega päris telefoni ei kinnitata. Mobiili tulemused laaditakse automaatselt, kuid asukohaväljad võivad need esimesest ekraanist allapoole viia.

## Production / kasutajaliides

- 8d4e143 tehniline paigaldus: kasutaja raporti täpne paketi-, puu- ja push-seos on kontrollitud; Verceli kuvatõmmis näitab sama commit’i Ready / Production. See ei ole eraldi avalehe tootetõlgenduse vastuvõtt.
- Kahe fotoga mustandist avaldamine arvutis ja telefonis, avaldamisaja järjestus ning telefonis asukohaotsing ja profiili koha säilimine on varasemalt kasutaja kinnitatud. Neid katseid ei korrata.
- Praeguse otsese sissepääsu paranduse Maci paigaldus, Ready / Production ja kasutaja päris kasutustee on veel ootel.

## Üks järgmine töö

Valmis paranduspakett selqiro-otse-kuulutustesse-20261210.zip esitatakse kasutajale ülevaatamiseks. Automaatne kinnituskontroll keeldus GitHubi create_tree toimingust: lähtekoodi, testide ja tehniliste tõendite saatmiseks Taivo17/selqiro hoidlasse on nõutud selle paranduse selge luba. Kuni luba on ootel, ära avalda teise kanali kaudu ega käivita --publish. Pärast luba jätka sama valmis paketiga main 8d4e143 pealt; 44 testi, üleandmine ja värske ehitus peavad läbima enne commit/push’i. Seejärel kontrolli raportit, Ready / Production ja otsest algvaadet; järgmine tooteetapp on tutvustus, jälgimine, piltidega teated ja Uudised.

**Peatumisel:** Säilita main 8d4e143 tehnilise paigalduse ja varasemate vastuvõttude tõendid. Uus paigaldaja muudab ainult seotud lähtefaile; SQL-i, võtmeid, Storage’i ega profiile ei kirjuta. Ootamatu kohaliku või origin/main seisu korral säilita sama jooksu raport ja peatu; lõpetatud paigaldajaid ega päevikuid ei lähtestata.

## Loe ainult vajalikku

- docs/continuity/PRODUCT_WORK_QUEUE.md — taastatud järjekord; etapp 2 tähendab kohe kuulutusi.
- docs/architecture/direct-discovery-entry-20261210.md — sisenemine, menüüd, otselinkide ja vigaste päringute säilimine.
- docs/continuity/direct-discovery-prepared-20261210.json ja tests/direct-discovery/proof/verification.json — uus kohalik tõend; Maci/Productioni vastuvõtt on ootel.
- docs/continuity/home-search-installation-20261210.json — eelmise paigalduse tehniline tõend ning kasutaja parandatud tootetõlgendus.
- docs/continuity/HOSTED_PORTAL.md — käesoleva paranduse üks paigalduskäsk ja väljalaske piir.
- docs/continuity/discovery-phone-accepted-20261210.json ja publication-order-accepted-20261210.json — varasemad vastuvõtud säilivad.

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
- Kasutaja kinnitatud sissepääs: üldaadress ja logo avavad kohe kuulutuste tulemused, ka tühja märksõnaga; Teenused/Töö on ühe valiku kaugusel. Eraldi otsingu saatmise avaleht jääb ära. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi ühe korra, eristuva märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Praegu parandatakse sisenemine vastavalt kasutaja saadetud varasemale kokkuleppele: kohe kuulutused, arvutis üks rubriikide menüü ja telefonis ühendatud Leia. Uudised, piltidega teated, tutvustus, esiletõstmine, reklaamid, maksed, konto sulgemine ja salvestatud otsing jäävad järgmisteks eraldi töödeks.

## Keskkond

- Kasutaja Mac /Users/taivo/selqiro; tehniliselt kinnitatud main 8d4e14354eca88bce8c29b2e6ccda7cd7ded5fa1. Teenuse autentimine ja sätted jäävad olemasolevaks.
- Production https://selqiro.vercel.app. Põhidomeen selqiro.com ning e-post on hilisem avamiseelne töö.
- Parandus on isoleeritud tööharus work/otse-kuulutustesse-20261210. Kohalik ehitus kasutab sünteetilisi teenuseseadeid.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
