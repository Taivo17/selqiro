<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 09.12.2026 Europe/Tallinn — asukohaotsingu 20:02 STOP vastu võetud; piiratud jätk ette valmistatud

## Praegune checkpoint

Asukohaotsingu 111 faili paigaldati Macis; 155 kontrolli, üleandmine ja build läbisid. Üks SQL-rakendus sai target_inventory_changed ning järelkontroll partial_installation vea. Raport ei kinnita andmebaasi lõppseisu. Commit/push jäi tegemata. Jätk peab esmalt tõendama täpse algse andmebaasiseisu ja sihtobjektide puudumise.

## Lähtekood ja tõendi piir

- **Ajalugu:** Kolm peatunud väljalaske seisufaili säilivad bait-baidilt history/before-discovery-location-recovery-20261209/ all.
- **Jätk:** selqiro-asukohaotsingu-jatk-20261209/jatka.py --publish; uue SQL-kavatsuse eel peab värske lugemine kinnitama algse seisu taastumise.
- **Kinnitatud alus:** main 04bf9e0f686424bd7b20eeec42f9c969e831dc95; puu fa21d7b4c4f75187c73d9859b94cf81469d55b05; 3350 faili.
- **Peatunud jooks:** Algne pakett 232f6796…; 111 lähtefaili paigaldatud, 45 asendust ja 66 uut faili. Algne Git index säilis; commit/push puudub.
- **Piiratud parandus:** Laiendi looja tuletatakse kontrollitud supautils-seadistusest. Muutuvad paigaldusleping, selle testid ja dokumentatsioon; otsingu rakenduskood jääb samaks.
- **Tõend:** docs/continuity/discovery-location-stop-accepted-20261209.json; vana raport ja päevik jäävad muutmata.

## Tegelik kohalik katse

- Maci 09.12 jooks: 155/155 TAP, üleandmiskontroll ja Next 16.4.6 build PASS. Need on algse paketi tõendid, mitte uue andmebaasilepingu läbimine.
- Jätk kontrollib uuesti täpseid rakendussisendeid, vanu logisid ja 73 build-faili räsi. 150 muutumatu rakenduse kontrolli ja build säilivad; muudetud SQL-kontrollid ning üleandmine käivitatakse värskelt.
- Kohalikud laiendi paigalduskonteksti ja jätkamise katsed kasutavad piiratud sünteetilisi juhtumeid. Tegelik supautils-seadistus selgub ainult uue värske lugemisega.

## Production / kasutajaliides

- Viimane vastu võetud lähtekoodi/deployment-versioon on 04bf9e0. Uus asukohaotsing ei ole commit/push’i ega Verceli tõendiga vastu võetud.
- Andmebaasi täpne lõppseis on vana raporti järgi teadmata. partial_installation järelkontrolli viga võib tähendada ka puuduvat paigaldustabelit pärast tehingu tagasipööramist; see ei tõenda osalist püsivat paigaldust.
- Uus jätk kontrollib algset kataloogi ja sihtobjektide puudumist. Ainult kinnitatud algseis lubab ühe uue parandatud rakenduse; teadmata või erinev seis peatab.

## Üks järgmine töö

Käivita ainult HOSTED_PORTAL.md uus selqiro-asukohaotsingu-jatk-20261209/jatka.py --publish. Saada selle jooksu SAADA SEE FAIL real nimetatud JSON; õnnestumisel sama commit’i Ready / Production.

**Peatumisel:** Vana ühe korra kasutatud rakenduskavatsust ei korrata, kustutata ega muudeta. Jätku uus kavatsus on eraldi ja samuti ühekordne. Enne seda on kohustuslik värske täpne algseis; teadmata seadistus, kataloog, fail, index, sõltuvus või tulemus peatab. STOP korral säilita seis ja saada uus raport.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks jätkamiskäsk.
- docs/architecture/discovery-location-recovery-20261209.md — peatumise tähendus, täpne parandus ja tõendite taaskasutus.
- docs/continuity/discovery-location-stop-accepted-20261209.json — vastu võetud STOP.
- supabase/releases/discovery-location-v1/ — kitsas SQL-parandus ja värsked kontrollid.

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

- Siht /Users/taivo/selqiro, main 04bf9e0 koos täpselt peatunud paketi kohalike failidega. Võõraid muudatusi ei kirjutata üle.
- Supabase vyjletlmwoiwxsnsunlm, PostgreSQL 17. Laiendi cube 1.5 paigaldusviis ja üks eeldatav omanik seotakse värske kontrollitud seadistusega.
- Rakendus-, sõltuvus- ja build-sisendid säilivad. Vana päevik, püsiv rakendusmarker, Auth/SMTP, Storage ja teenusepakkuja õigused jäävad muutmata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
