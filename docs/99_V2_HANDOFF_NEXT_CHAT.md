<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 07.12.2026 Europe/Tallinn — bfbdead Production kinnitatud; hilisemad telefonipildid kinnitavad aegunud asukohavalikut; töövormi parandus r2 ette valmistatud

## Praegune checkpoint

bfbdead paigaldusraport, täpne 3052 failiga Git-puu ja sama commit’i Ready / Production on kontrollitud. Teenuse kümne pildiga avaldamine õnnestus kasutaja teatel umbes 1 minuti 30 sekundiga pärast Avalda vajutamist. Telefonis Garaaz töövormi esimene avamine ebaõnnestus: policies / lock_not_available / HTTP 500; Proovi uuesti avas vormi. Hilisemad 18:42–18:43 kuvatõmmised näitavad avaldamist takistavat aegunud kohavaliku kinnituse teadet. Paide jäi roheliselt valituks, teade asus pika vormi kohal ja avaldamisnupp näis reageerimatu. Mustand säilis taaslaadimisel. Ette valmistatud parandus katab selle kinnitatud juhtumi ning eraldi reeglite lugemise lukutõrke.

## Lähtekood ja tõendi piir

- **Vastu võetud lähtealus:** bfbdeadde71b2e0a4bcdf3ffd769b950c5097b32; puu 5dabbf999f95bd05db02f82526278e0aafd99a98; 3052 jälgitud faili; ainus vanem cf059d41c3c8dd013f00623074e744f7281f5832. Kõik failid vastavad väljastatud paketi 25 failiga muudatusele ning paigaldusraportile.
- **Paigaldustõend:** 07.12 kell 15:31:53.970 UTC lõppenud raporti SHA-256 e83f681fc14a3ce696a40d3848906da329bdc2190ba65f7d13bc93270a4d4354; stage complete, 184/184 sihitud testi, handoff ja build passed, commit bfbdead ning push verified. Selles jooksus puudusid SQL-i, Storage’i, sõltuvuste ja teenusepakkuja muudatused.
- **Tegelik kasutustee:** Telefonis Garaaz: policies / lock_not_available / HTTP 500 on tõendatud; kordus avas vormi ja mustand säilis taaslaadimisel. Hilisemad kuus kuvatõmmist kinnitavad selectionExpired teate, säilinud Paide valiku ning tavapärase avaldamisnupu. Avaldamise edu ega serverikviitungit neist ei järeldata.
- **Lukuprobleemi leping:** get_my_job_policies_v1 läbib kirjutamise autoriteedilukud, sealhulgas profiilirea FOR UPDATE. Uus eraldi SQL-parandus muudab ainult selle lugemise; kirjutamise õigused, lukud, kviitungid ja avaldamistingimuste serverikontroll säilivad. Konkreetset päris blokeerivat tehingut ei ole vaadeldud.
- **Avaldamise tagasiside:** Tegelik selectionExpired teade on nüüd kuvatõmmiselt kinnitatud. Vana JobActionFeedback paikneb pika vormi kohal; sama aegunud kohatõendiga vajutus ei alusta uut kirjutust, kuid põhjus jääb nupust kaugele. Parandus toob teate nupu juurde ning Vali asukoht uuesti avab sama koha otsingu, säilitades teksti ja poolelioleva käsu. Kasutaja valib värske koha loendist.
- **Teenuse aeg:** Umbes 90 sekundit pärast Avalda vajutamist on kasutaja uus vaatlus. Varasem umbes 120 sekundit ei ole sama sisendi ja võrgu kontrollitud võrdlus. Teenuse eduka avaldamise kordust ei nõuta; serveri ja võrgu aja täpne jaotus jääb mõõtmata.
- **Ajalugu:** history/before-job-publication-recovery-20261207-bfbdead/ säilitab kolm eelmist seisufaili täpselt. Lõpetatud selqiro-teenuse-fotod-ja-toovorm-20261207 paigaldajat ning vanu SQL-pakette ei korrata.
- **Lõpliku paketi täpsustus:** R2 lisab pärast esimese paki sulgemist saabunud kuvatõmmiste tõendi ja täpsustab juhendit. Rakenduse, testide, SQL-i ja paigaldaja runtime’i baidid on samad; 72 rakendustesti, 49 SQL-katset, 12 kviitungikontrolli ja 55 paigaldajakontrolli säilivad oma täpsete räsidega. Uuendatud dokumentide lähtekaardile tehakse uus build. Varasemat suletud paketti ei muudeta.

## Tegelik kohalik katse

- 72/72 sihitud rakendustesti viiest failist läbisid, vahelejäetuid ega ebaõnnestunuid 0. Täpne tulemus asub paketi proof/validation/tests-result.json ja tests.tap failides. Need hõlmavad tegelikku JobSession-i, vormi, aegunud asukohavalikut, sama taotluse taastamist, avaldamise kinnitust, järgmise vormi avamist ja valuutaeelistust. Hilisema telefonitõendi tõttu koodi ei muudetud; sama läbitud jooksu tõend säilib.
- Uue SQL-i 49/49 kohalikku PostgreSQL 17.6 katset läbisid. Vana policies lugemise 55P03 korrati päriselt hoitud profiilirea ja poliitikatabeli muutmise lukuga. Uus lugemine tagastas sama õige vastuse, säilitas keeldumised, snapshot’i ja kirjutamise kaitsed. Lisaks läbis 12/12 range SQL-kviitungi parsingu kontrolli. Katsed ei kasutanud tootmisandmeid ning eraldi kohalik klaster peatati.
- Varasema valuuta vormikatse simuleeritud React-keskkond ei toetanud hiljem lisatud mustandihooki. Ainult selle fixture’i sõltuvuspiir korrigeeriti juba laetud mustandiks; ükski valuuta-, konto- ega poolelioleva taotluse kontrollväide ei eemaldatud. Tegelik mustandi taastamine on eraldi seansi/hooki katsetes.
- Väljastamise tingimus on värske Next.js 16.4.6 build koos TypeScripti kontrolli ja genereeritud üleandmisega. Täpne build’i tulemus, route’ide artefaktid ja lähteräsid asuvad paketi proof/validation/ all. Uue paigaldaja kontrollid on seotud eraldi proof/framework-tests-result.json tõendiga.
- Brauseri kontrolli keskkonnapiir jääb nähtavaks. Sünteetiline hook-/komponendikatse ei asenda telefoni tegelikku avaldamiskäiku. Uue versiooni kasutustee kinnitatakse pärast vastavat paigaldusraportit ja Ready / Productionit.

## Production / kasutajaliides

- bfbdead matching Ready / Production kuvatõmmis on vastu võetud. Paigaldusraport ja immutable Git-puu vastavad samale commit’ile.
- Töövormi policies / lock_not_available / HTTP 500 ning hilisema salvestamise selectionExpired teade on kuvatõmmistel tõendatud. Täidetud mustand taastub samas telefoni brauseris Garaaz profiili all. Selle katse avaldamist ega järgmist tühja töövormi ei loeta õnnestunuks.
- Teenuse kümne pildi avaldamine õnnestus kasutaja teatel umbes 1:30 jooksul pärast Avalda vajutamist. See ei tõenda kindlat jõudluse protsenti.
- Uus töövormi SQL-i ja tagasiside parandus on ette valmistatud; Maci rakendamist, uue SQL-i järelseisu, commit/push’i ega deployment’i ei eeldata.

## Üks järgmine töö

Käivita HOSTED_PORTAL.md üks uus selqiro-too-avaldamise-parandus-20261207-r2 pakett. See kontrollib bfbdead täpset alust, rakenduse kontrolle ja build’i ning rakendab ühe kitsalt piiritletud töövormi reeglite lugemise SQL-paranduse. Vastu võtta tuleb selle jooksu JSON-raport ja sama commit’i Ready / Production; seejärel jätkata sama Garaaz töövormiga: Vali asukoht uuesti → Paide valik pakutud loendist → avaldamine → Lisa järgmine. Sisestust ega brauseriandmeid ei tühjendata.

**Peatumisel:** STOP korral säilita sama jooksu täpne STOP-rida, raport ja päevikud. Paigaldaja prindib SAADA SEE FAIL: ning avab Finderis just selle jooksu raporti. Tundmatu SQL-kirjutuse järel tehakse ainult lubatud järel-lugemine; sama kirjutust automaatselt ei korrata. Brauseriandmeid, mustandeid, kuulutusi, pilte ega päevikuid ei kustutata.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi üks juhis.
- docs/architecture/job-policy-read-and-submit-feedback-20261207.md — uue lugemise ja avaldamistagasiside leping.
- docs/continuity/service-photos-job-form-applied-20261207.json — bfbdead raporti, Git-puu ja telefonikatse vastuvõtt.
- docs/architecture/service-job-publication-reliability-20261206.md — säiliv mustandi, kinnitatud tulemuse ning järgmise vormi leping.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. V1 testsisu kõrvaldamine vajab täpset ID-de/ainuomaste failide loendit ning lõplikku kinnitust.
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
- V1 kasutajaliidese tugi lõpeb kasutaja otsusel. See ei anna sisu kustutamise luba ega luba lõhkuda V2 kasutuses olevaid jagatud funktsioone. Praegune muutus ei lisa uut mitme liikme ettevõttekonto süsteemi.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.

## Keskkond

- Maci kinnitatud hoidla on /Users/taivo/selqiro, Taivo17/selqiro, main ning origin https://github.com/Taivo17/selqiro.git; viimane raport kinnitab bfbdeadde71b2e0a4bcdf3ffd769b950c5097b32. Uus paigaldaja kontrollib tegelikku haru, HEAD-i, kogu lähtepuud/indexit ja kinnitatud remote’i enne kirjutusi. Vestluse ettevalmistus kasutab eraldi Git-worktree’d.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
