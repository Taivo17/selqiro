<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 09.12.2026 Europe/Tallinn — kell 18.41 peatunud õigusteparanduse raport vastu võetud; säilitav jätk ette valmistatud

## Praegune checkpoint

Õigusteparanduse Maci jooks läbis 26 testi Node-ümbrises, handoff’i ja build’i, kuid peatus esimeses SQL-eelkontrollis: HTTP 400 / P0001, table_privilege_repair_context_unrecognized. Rakendamisi 0, uut commit/push’i pole. Jätk taastab varasema API-käivitamisviisi; SQL ja kõik õiguste kaitsed säilivad.

## Lähtekood ja tõendi piir

- **Ajalugu:** Kolm eelmist seisufaili säilivad bait-baidilt history/before-table-privilege-recovery-20261209-164114Z/ all. Algne pakett, päevik, logid ja SQL säilivad. Vana uuenda.py käsku ei korrata.
- **Alus:** daca1d1c7282481e0cb4ea0e508758500395f776; 3320 lähtefaili. Raportis paigaldatud 7 muudetud ja 24 uut faili olid kontrollitud enne päringut. Pärast ebaõnnestunud vastust allika/indexi kontrolli ei tehtud; jätk kontrollib need värskelt.
- **Jätkupakett:** selqiro-oiguste-jatk-20261209/jatka.py --publish; eraldi päevik. Rakenduse/SQL-i/testide baidid säilivad, dokumendid uuenevad. Varasem test/build vajab uut sisendite ja artefaktide kontrolli; handoff kontrollitakse värskelt. Commit: Limit public table administration privileges.
- **Paranduse põhjus:** Uus HTTP read_only=true erineb varasema eduka API-päringu kehast. Jätk saadab taas ainult query. SQL nõuab endiselt postgres-rolli, postgres-andmebaasi, PG17 ning eel- ja järelkontrollis BEGIN READ ONLY. Tegelik nurjunud päringu roll ei ole raportis.
- **Säiliv ulatus:** Ainult anon/authenticated TRUNCATE/TRIGGER/REFERENCES/MAINTAIN eemaldamine listings, listing_images, user_blocks tabelitelt ja postgres/public vaikeõigustest. Säilivad DML, veeruõigused, writer/service_role, RLS, funktsioonid, read ja Storage; supabase_admin vaikeõigusi ei muudeta.
- **Vastuvõtt:** Peatunud raporti SHA-256 93a473f2c1858df1480949a6068d7cfe19dcb679a46cafeae8fed606542b6ebe. Täpne piir: table-privilege-stopped-accepted-20261209.json. Varasem daca1d1 ja asukoha metaandmete vastuvõtt säilivad.

## Tegelik kohalik katse

- Tegelik 09.12 kell 18.40–18.41 Maci jooks: üks Node-ümbris käivitas 26 Python-testi; testid, handoff ja build PASS, 59 marsruuti / 64 ehitusartefakti. Kõik 332 käsukirjet lõpetatud, koristus kinnitatud. See pole SQL-i rakendumise tõend.
- Algse SQL-i ettevalmistuse 23 PostgreSQL-juhtu / 51 keeldumist ning 26 kviitungikatset säilivad muutmata lähtefailidega. Jätku sihitud katsed peavad kinnitama taastatud HTTP-keha, vana tõendi säilimise ja ühe rakendamise piiri.
- Varem kasutaja kinnitatud sisselogimine, profiili-/taustapildi vahetus, sõnumifoto mõlemad suunad ja Garaaz avalikud kuulutused jäävad vastu võetuks. Need ei tõenda kõiki võrgu- ega koormusjuhtumeid.

## Production / kasutajaliides

- Vastu võetud tootmisversioon on daca1d1. Sama main-alus kinnitati uue GitHubi lugemisega; eelmine matching Ready / Production ja Garaaz kasutuskatse säilivad.
- Peatunud õigustejooks: ainult üks eelkontroll, null rakendust, commit puudub ja push not_run. Jätku SQL-tulemus, commit/push ning sama commit’i Ready / Production on eraldi kinnitatavad.
- Asukoha algne ja täpsustav raport olid lugemised. PostGIS, kaugusotsing ja õiguste paranduse tegelik rakendumine pole nendega tõendatud.

## Üks järgmine töö

Käivitada ainult selqiro-oiguste-jatk-20261209/jatka.py --publish HOSTED_PORTAL-i käsuga. Saata SAADA SEE FAIL real nimetatud uus JSON ning sama commit’i Ready / Production. Pärast õiguste paranduse vastuvõttu jätkata kokkulepitud riigisisese lähedusotsinguga.

**Peatumisel:** Säilitada mõlemad paketid, raportid ja päevikud. Jätk peab tõendama täpse vana peatunud seisu ning praeguse lähtepuu, indexi, sõltuvused ja build’i. Tundmatu kontekst või kataloog peatab. Enne ühte apply-saatmist salvestatakse kavatsus; ebaselge tulemuse järel ainult järelkontroll. SQL-kaitseid ei leevendata, rolle ei vahetata ja käsitsi apply.sql-i ei käivitata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks jätkamiskäsk ja tagastatav tõend.
- docs/architecture/table-privilege-recovery-20261209.md — peatunud jooks, taastatud transport ja säilitamise leping.
- docs/continuity/table-privilege-stopped-accepted-20261209.json — peatunud jooksu vastuvõtt ja tõendi piir.
- docs/architecture/table-privilege-hardening-20261209.md — SQL-i muutmata täpne ulatus.
- docs/continuity/location-search-metadata-accepted-20261209.json — järgmise otsinguetapi lähteandmed.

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

- Maci siht /Users/taivo/selqiro. Jätk lukustab algse päeviku lugemiseks ja kasutab uut päevikut. Vana tõendi säilimist kontrollitakse ka pärast väliseid samme.
- Supabase vyjletlmwoiwxsnsunlm; senine Maci ühendus ja muutmata native-credential moodul. Sõltuvusi ei paigaldata; Auth/SMTP, DNS-i ega Storage’it ei muudeta.
- Varasem metaandmeraport: PostgreSQL 17.6; PostGIS puudub. Tegelik SQL-eelkontroll peab värskelt kinnitama täpse konteksti ja õigused.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
