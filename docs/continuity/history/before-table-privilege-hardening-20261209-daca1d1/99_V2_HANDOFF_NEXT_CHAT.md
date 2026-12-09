<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 09.12.2026 Europe/Tallinn — kell 14.17 peatunud V2 meedia/profiili jooks vastu võetud; parandatud jätku kohalikud kontrollid läbitud, lõplik pitseerimine ootel

## Praegune checkpoint

V1 sulgemise 88f5518 ja kasutaja viis tavakasutuse kinnitust jäävad vastu võetuks. Uus meedia/profiili pakett paigaldas Macis 46 faili ning läbis 161 testi, handoff’i ja build’i, kuid peatus andmebaasi eelkontrollis: täielik HTTP 400, SQLSTATE ei talletunud. SQL-i rakendamisi 0, index muutmata, stage/commit/push puuduvad. Parandatud jätk säilitab selle töö ja tõendi; uut tootmisversiooni pole veel kinnitatud.

## Lähtekood ja tõendi piir

- **Ajalugu:** Kolm eelmist seisufaili säilivad bait-baidilt docs/continuity/history/before-media-profile-recovery-20261209-121726Z/ all. Vana väljastatud pakett ja selle päevik säilivad; V1 uuendajat ega vana nurjunud eelkontrolli ei korrata.
- **Jätkupakett:** selqiro-v2-piltide-ja-profiili-jatk-20261209 kasutab eraldi jätkamispäevikut. Varasema rakenduse/build’i tõendi kasutamine nõuab selle sisendite ja artefaktide värsket vastavuskontrolli; uus SQL-i ja jätkamise tõend on eraldi. Kavandatud commit: Bound media operations and repair public profile listings.
- **Kinnitatud alus:** 88f551859c8fc9d10247c48c0d520478202e2ec5; puu 3f95317dd8874e8eba2686fb3f54efe7eeae1d28; 3286 faili. V1 vastuvõtt on docs/continuity/v1-retirement-accepted-20261209.json.
- **Muudatuse ulatus:** Rakenduse meedia tähtaegade, hiliste tulemuste ning kindla keeldumise/ebaselge kirjutuse eristus jääb algse kandidaadiga samaks. SQL muudab ainult get_public_profile_marketplace_v2(text,uuid,integer,integer) keha: praegune avatar ja lehekülg enne kaartide koostamist. Andmeridu, õigusi ega Storage’it ei muudeta.
- **Parandatud kaitse:** Vana pakett ootas slot_asset(uuid,text) algset määratlust. Hilisem vastu võetud 68c3996 media-load parandus määrab praeguse abifunktsiooni SHA-256 1854ad13b647f7ee040bff34bbdcda5f8ed5d7780a570c12229a541d1a17b29a. Jätk lubab ainult seda täpset üle vaadatud määratlust ja seniseid atribuute/õigusi; abifunktsiooni ennast ei muudeta.
- **Peatunud jooks:** Raporti SHA-256 ada5d43ae4677b1fd4563feb502ee8de6b9a261f1644294ad054f0b6c38e1b48; 58 kontrolli PASS. Täpne vastuvõtt on docs/continuity/media-profile-stopped-accepted-20261209.json. Paigaldatud 18 muudetud ja 28 uut faili jäid 88f5518 tööpuusse, mitte uude commit’i.
- **Tõendi piir:** Vana kaitse viga on täpse hilisema lähtefunktsiooniga lokaalselt korratud. Maci HTTP 400 raport ei sisalda vea teksti ega SQLSTATE’i; konkreetset live-kaitse viga ei ole nähtud. Tundmatu muu kataloogiseis peatab ka jätkupaketi. Uut tutvustust, piltidega teateid ega Uudiseid ei rakendata.

## Tegelik kohalik katse

- V1 vastuvõtt: 99 kontrollpunkti, 90 raportis nõutud testi, build/handoff ning üks SQL-i rakendamine ja kontrollitud commit/push. Lõpetatud uuendajat vastuvõtus ei korratud.
- Tegelik 09.12 kell 14.17 Maci jooks: 161/161 nõutud testi PASS, handoff PASS, build PASS, 59 marsruuti ja 64 räsitud ehitusartefakti; 332 käsu lõpp ning protsesside koristus kinnitatud. 58-kontrolliline vastuvõtt seob tulemused algse pitseeritud pakiga; see ei loo uut build’i ega SQL-i edu tõendit.
- Algse rakenduse lokaalsed veasüstimise katsed: uue kliendi 30 PASS, sama kogu 88f5518 alusel 5 PASS / 25 FAIL; korrastatud ajalooline DOM-kogu 33 PASS nii kandidaadil kui muutmata alusel. Need tulemused säilivad algse lähtepuu tõendina.
- SQL-kaitse diagnoosi 6 kontrolli PASS. Parandatud päring 22/22, ümbris 19/19 koos 67 keeldumiskontrolliga ja kviitung 10/10 PASS. Lõplik veaklassifikaator 16/16 ning sõltumatu ülevaatus 8 rühma / 677 juhtu PASS; jätkamise raamistik 43/43 (35 sihitud + 8 säilitatud tehingujuhtu) PASS. Paigaldajat ega tootmispäringuid ei käivitatud. Lõplik baitide pitseerimine ja tegelik Maci/SQL-i rakendumine jäävad eraldi kinnitada.

## Production / kasutajaliides

- 88f5518 Ready / Production ning kasutaja kinnitatud sisselogimine, profiili-/taustapildi vahetus ja sõnumifoto saatmine/vastuvõtmine on vastu võetud. Need ei tõenda kõiki katkestusjuhtumeid ega uut jätkupaketti.
- Garaaz avaliku kuulutuste RPC varasem ainult lugemise katse andis HTTP 500 / SQLSTATE 57014; Milline Vedu 15 ja Taivo Garaaz 8 kuulutusega vastus õnnestus. Vana inline-avatari kordamine paisutas vastuseid. Selle paranduse tootmises rakendumine on endiselt ootel.
- 14.17 peatunud jooksus oli ainult üks read-only eelkontroll: HTTP 400, täielik 210-baidine keha, klassifikaator unsupported_sqlstate. SQL-i rakendamisi ja Storage’i toiminguid 0; uut commit/push’i, matching Ready / Production ega Garaaz parandatud vaadet pole kinnitatud.

## Üks järgmine töö

Käivitada ainult selqiro-v2-piltide-ja-profiili-jatk-20261209/jatka.py --publish HOSTED_PORTAL-i täpse käsuga. Jätk kontrollib vana jooksu ja parandatud SQL-i värskelt, rakendab ühe lubatud muudatuse ning kontrollib selle sõltumatult enne commit/push’i. Saata uus JSON ja sama commit’i Ready / Production; seejärel kontrollida Garaaz kuulutusi. Uued profiiliteated jäävad järgmisse etappi.

**Peatumisel:** STOP korral säilitada nii algne kui jätkamise pakett, raportid ja päevikud; mitte nullida vana käiguseisu. Jätk nõuab täpset 88f5518 main-alust, raporteeritud poolelioleva tööpuu/indexi/sõltuvuste ja vana tõendi vastavust ning kinnitatud remote’i. Tundmatu SQL-määratlus peatab. Enne ühte apply-saatmist salvestatakse kavatsus; ebaselge tulemuse järel ainult järelkontroll, mitte pime kordus. Käsitsi apply.sql-i ei käivitata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — ainult uue jätkupaketi Maci käsk ja tagastatav tõend.
- docs/architecture/media-profile-reliability-recovery-20261209.md — tegelik STOP, parandatud kaitse, jätkamise ja tõendi piirid.
- docs/continuity/media-profile-stopped-accepted-20261209.json — algse peatunud jooksu 58-kontrolliline vastuvõtt.
- docs/architecture/media-profile-reliability-20261209.md — muutmata rakenduse paranduste algne ulatus.
- supabase/releases/public-profile-marketplace-reliability-v1/contract.json — ühe RPC ja täpsete muutmata abifunktsioonide parandatud leping.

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
- 09.12.2026 profiili tooteettepanek on arutelu, mitte rakendatud funktsioon: valikuline tutvustus ja piltidega teated, uusim ees ning vanemad piiratud lehekülgedena. Olemasolevad tootenäidised on päris kirjed; kiirteate ja viimaste teadete näidistekst on eraldi. Uudised jääb jälgitavate profiilide serveris piiratud vooks. Esmalt lõpetatakse käesolev töökindluse parandus.

## Keskkond

- Viimane tegelik Maci seis raportist: 09.12.2026 kell 14.17 Europe/Tallinn, /Users/taivo/selqiro, main, HEAD 88f5518; 46 faili paigaldatud, index alusega sama, stage/commit/push puuduvad. See kirjeldab raporteeritud peatust, mitte Maci hilisema tööpuu uut vaatlust.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja Maci teenuseühendused säilivad. Jätk ei paigalda sõltuvusi ega loo uut projekti; kasutab eraldi päevikut ja värsket parandatud SQL-i eel-/järelkontrolli.
- V1 sulgemise käigus oli vana messages-kaust juba privaatne: kaks kinnitavat lugemist, null Storage’i muutmispäringut. Konto/Auth, identiteedid, V2 jagatud asukoha-API-d ja vajalikud hallatud pildifunktsioonid säilivad.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
