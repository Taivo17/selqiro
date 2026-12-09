<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 09.12.2026 Europe/Tallinn — daca1d1 ja asukoha täpsustus vastu võetud; järgmine piiratud õiguste parandus ette valmistatud

## Praegune checkpoint

Meedia/profiili daca1d1 on raporti, matching Ready / Production ja Garaaz kasutuskatsega vastu võetud. Asukoha algse raporti puudunud ACL-kirje on täpsustusega kinnitatud. Järgmine ettevalmistatud pakett eemaldab ainult liigsed tabeli haldusõigused; seda uut parandust ei ole siin tootmises rakendatud.

## Lähtekood ja tõendi piir

- **Ajalugu:** Eelmised kolm seisufaili säilivad bait-baidilt history/before-table-privilege-hardening-20261209-daca1d1/ all. Lõpetatud uuendajaid ja kogureid ei korrata.
- **Asukoha tõend:** Algne piiranguga raport säilib; täpsustus SUPPLEMENT_CONFIRMED ja comparison=matched, differences=[]. Puudunud listings ACL on kontaktikirjutaja UPDATE ja see säilib. Vastuvõtt: location-search-metadata-accepted-20261209.json.
- **Kinnitatud alus:** daca1d1c7282481e0cb4ea0e508758500395f776; puu 32d5d9fe9d57567b680accb300ea700e0f82dc28; 3320 faili. GitHubi täielik puu ja kõik failide Git/SHA-256 räsid vastavad vastu võetud jätku lõppseisule.
- **Uue muudatuse ulatus:** Ainult anon/authenticated TRUNCATE/TRIGGER/REFERENCES/MAINTAIN eemaldamine listings, listing_images, user_blocks tabelitelt ja postgres/public tabeli vaikeõigustest. Säilivad DML, veeruõigused, writer/service_role, RLS, funktsioonid, read ja Storage. supabase_admin vaikeõigusi ei muudeta.
- **Uus pakett:** selqiro-oiguste-parandus-20261209/uuenda.py --publish; eraldi päevik, üks rakendamise kavatsus ja sõltumatu järelkontroll enne commit/push. Kavandatud commit: Limit public table administration privileges.
- **Vastuvõetud meediaparandus:** Üks SQL-rakendus, sõltumatu järelkontroll, commit/push ning eraldi kasutaja deployment/kasutuskatse on kinnitatud. Varasem test/build taaskasutati värske vastavuskontrolliga. Vastuvõtt: media-profile-completed-accepted-20261209.json.

## Tegelik kohalik katse

- Vastu võetud varasemad kasutusteed: sisselogimine, profiili-/taustapildi vahetus, sõnumifoto saatmine/vastuvõtmine ja Garaaz avalikud kuulutused. Need ei tõenda kõiki võrgu- ega koormusjuhtumeid.
- Kitsas sõltuvusülevaatus kinnitab vajalikud blokeerimise INSERT-veeruõigused ning avaldamise, hinna, kontakti ja blokeeringu eemaldamise writer-õigused. Administraatori nelja õiguse eemaldamiseks ei leitud rakenduse sõltuvust.
- Uue ettevalmistuse tõend: PostgreSQL 17/PGlite 23 juhtu ja 51 kaitsega keeldumist; kviitungi 26 unittest-katset; uuendaja 63 katkestus-/allika-/transpordikatset PASS. Macis käivitatakse sama 26 katsega kogu ühe Node-ümbrise kaudu, handoff ja värske build. Lokaalne tõend ei kinnita live-rakendust.

## Production / kasutajaliides

- Praegu vastu võetud tootmisversioon on daca1d1. Raport kinnitas 1 SQL-rakenduse ja 4 päringut, commit/push; kasutaja andis eraldi sama commit’i Ready / Production ning Garaaz kuulutuste nähtavuse kinnituse.
- Asukoha algne ja täpsustav päring olid ainult lugemiseks. Kaugusotsing, PostGIS ja uus tabeliõiguste parandus ei ole nende raportitega rakendatud.
- Käesolev pakett on ette valmistatud. Uus SQL-i tulemus, commit/push ja matching Ready / Production kinnitatakse alles kasutaja uue jooksu järel.

## Üks järgmine töö

Käivitada ainult selqiro-oiguste-parandus-20261209/uuenda.py --publish HOSTED_PORTAL-i käsuga. Saata SAADA SEE FAIL real nimetatud uus JSON ning sama commit’i Ready / Production. Pärast õiguste paranduse vastuvõttu jätkata riigipiiriga lähedusotsingu andmemudeli ja päringutega; vana kogurit ei korrata.

**Peatumisel:** STOP korral säilitada uus pakett, raport ja päevik. Tundmatu lähtepuu, kataloog, päritud õigus või veeruõiguse muutus peatab. Enne ühte apply-saatmist salvestatakse kavatsus; ebaselge tulemuse järel ainult sõltumatu lugemine, mitte pime kordus. supabase_admin õigusi/rolli ei taotleta. Käsitsi apply.sql-i ei käivitata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks uus Maci käsk ja tagastatav tõend.
- docs/architecture/table-privilege-hardening-20261209.md — täpne muudatus, säilitatavad õigused ja piirid.
- docs/continuity/location-search-metadata-accepted-20261209.json — kahe raporti tõendi piir.
- docs/continuity/media-profile-completed-accepted-20261209.json — daca1d1 vastuvõtt.
- supabase/releases/table-privilege-repair-v1/ — rakendamise täpsed eel- ja järeltingimused.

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

## Keskkond

- Täpsustava raporti tegelik vaatlus 09.12.2026 kell 18.08 Tallinn: /Users/taivo/selqiro, puhas main, HEAD daca1d1, sama index enne/pärast. Uus pakett kontrollib Maci lähte- ja indexiseisu uuesti enne muudatust.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm. Pakett kasutab senist Maci ühendust; ei paigalda sõltuvusi ega muuda Auth/SMTP, DNS-i ega Storage’it.
- Raportis PostgreSQL 17.6; PostGIS pole paigaldatud, saadaolev vaikeversioon 3.3.7. Käesolev pakett ei aktiveeri laiendust ega väida ülemaailmset asukohaandmete katvust.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
