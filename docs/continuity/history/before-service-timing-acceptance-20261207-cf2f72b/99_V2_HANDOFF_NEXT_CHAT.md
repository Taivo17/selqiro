<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 07.12.2026 Europe/Tallinn — 25b6859 vastu võetud; teenuse avaldamise ajaraporti rakendus ette valmistatud

## Praegune checkpoint

Telefonis Garaaz on 25b6859 tööparandus vastu võetud: asukoha uuesti valiku järel esimene töö ning järgmise eeltäidetud vormi teine töö avaldusid. Teenuse kümne pildi umbes 90-sekundilise ooteaja audit tuvastas puuduliku ajamõõtmise. Uus pakett lisab ühe teadliku salvestamise või jätkamise piiratud kohaliku ajaraporti ning parandab päris võrgukihi kadunud avaldamisvastuse äratundmist olemasoleva ühe seisulugemise jaoks. Kiiruse põhjuse ja ajavõidu kohta päris telefonilt etapiaegu veel pole.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** 25b6859ac6ae5f231fda5707d85cc8dbe8d191b9; ainus vanem bfbdeadde71b2e0a4bcdf3ffd769b950c5097b32; puu 2e1df9f6a8cbfc8f2852fd9b6fa597e9e5e287e7; 3072 faili; täpne r2 paketi 31 faili muudatus.
- **Maci paigaldusraport:** selqiro-too-avaldamise-parandus-20261207-raport-20261207-171004Z-99b502a4621d.json; SHA-256 d3fb1c649d2db8a6e8393840052a0a3fd3ac6222cf4df64767a02f4afaa92922; stage complete; commit/push verified. Vastuvõtt ei käivitanud paigaldajat, teste, build’i ega SQL-i uuesti.
- **Andmebaas:** Kaks täpset eellugemist, üks get_my_job_policies_v1 parandus ning eraldi järel-lugemine kinnitavad after-seisu. Autoriteedi sõrmejälg säilis. Muutus on tegelikult rakendatud; vana apply-käsku ei korrata.
- **Production:** Kasutaja 19:11:08 kuvatõmmis näitab 25b6859 / main / Ready / Production, kestus 26s. Eraldi Verceli API päringut ei tehtud.
- **Telefonis Garaaz:** Riigi ja linna uuesti valimise järel esimene töö avaldus. Järgmine vorm avanes eeltäidetud asukohaga ja teine töö avaldus. 19:16:33 avaliku loendi pildil on Garaaz / Test töö 2 ning Garaaz / vaja garaaž puhtaks teha, mõlemal Paide linn, Eesti. Töölaua vaataja Taivo Garaaz ei muuda telefoni Garaaz profiili omistust.
- **Teenuse avaldamise aeg:** Kasutaja viimane vaatlus: umbes 90 sekundit pärast Avalda vajutamist. Piltide tee on järjestikune ning uue teenuse lõpp ei oota omaniku uuesti laadimist ega koristust. Staatiline päringute loendus ei tõenda ajajaotust. Uus raport mõõdab kohalikku mustandit, allesjäänud ettevalmistust, räsimist, taastepiltide hoidmist, seanssi, üleslaadimist, serveri kontrolli ja lõplikku avaldamist.
- **Dokumentatsiooni piir:** Käesolev seisukirje, genereeritud üleandmine, arhitektuur, vastuvõtukirje ja päevikulisa kuuluvad uude ettevalmistatud paketti. Käesolevas keskkonnas Maci või pilve kirjutusi, commit/push’i ega deployment’i ei tehta. Tegelik viimane vastu võetud Production on 25b6859.
- **Ajalugu:** Enne vastuvõttu kehtinud kolm seisufaili säilivad bait-baidilt history/before-job-publication-acceptance-20261207-25b6859/ all. Kõik suletud paketid ja päevikud säilivad.
- **Ettevalmistatud pakett:** selqiro-teenuse-avaldamise-ajastus-20261207; täpne alus 25b6859ac6ae5f231fda5707d85cc8dbe8d191b9. Rakenduse/docs/testide pakett: SQL-i, Storage’i struktuuri, keskkonda ega sõltuvusi ei rakendata. Pakki saab sulgeda ainult muutumatute lähtefailidega läbitud testide, värske build’i ja üleandmise tõendi järel.
- **Mõõtmise piir:** Raport on ühe aktiivse brauserikontrolleri mälus, ainult fikseeritud nimetused, kestused, loendurid ja baitide kogused. Identifikaatoreid, sisu, asukohti, räsisid, URL-e ega pilte ei ekspordita. Jätkamine on eraldi osalõik; kattuvaid etappe ei liideta. Allalaadimine on kasutaja teadlik tegevus; automaatset saatmist pole.
- **Taastamise täpsustus:** Päris PrivateUploadError outcome_unknown klassifitseeritakse ka olemasolevas ühekordses avaldamisjärgses seisulugemises. Säilib sama muutumatu katse; uut avaldamist, PUT-i või võtit see ei tekita.

## Tegelik kohalik katse

- Ühine lõppkontroll läbis 185/185 testi kümnest failist; fail/cancelled/skipped/todo kõik 0 ja täielik lähtekaart enne/pärast sama. Kontroll hõlmab päris klienti, kontrollerit, HTTP-kihti ja Reacti kuvamist sünteetiliste vastustega: kümme pilti, kadunud avaldamisvastus, sama katse jätkamine, kinnitatud tulemuse säilimine, mustand, allalaadimise privaatsus, vana profiili/ järgmise vormi raporti eemaldamine.
- Täpsed testinimed, arvud, logid ja testi eelne/järgne lähtekaart asuvad suletava paketi proof/validation/tests-result.json ja tests.tap failides. Fail/cancelled/skipped/todo peavad kõik olema 0; lähtefailid testi ajal ei muutu.
- Värske Next.js 16.4.6 build koos TypeScriptiga ja nõutud marsruutide artefaktidega seotakse kogu lõpliku lähtepuuga. Üleandmine peab olema sellest seisukirjest genereeritud. Pakki ei väljastata enne proof/validation/build-result.json ja handoff-result.json kinnitamist.
- Uuendaja raamistik läbis 38/38 eraldi sihitud kontrolli ja sõltumatu ülevaatuse. Täpne 25b6859 alus, kogu tööpuu/index, kaitstud commit/push, üks privaatne jooksu raport ja piiratud Finderi avamine säilivad. SQL-i käivitajat selles paketis pole.
- Kohaliku interaktiivse brauseri käitamist ei ole tõendatud: varasema brauserikäivituse keskkonnapiirang jääb kehtima. Sünteetilised renderdus- ja kontrolleritestid ei asenda telefoni tegelikku ajaraportit.
- 25b6859 eelmise paigalduse 72/72 testi, build, SQL ja kasutustee on varasemalt vastu võetud; paigaldajat ega SQL-i selle sammu tõttu ei korrata.

## Production / kasutajaliides

- 25b6859 on raporti, immutable Git-commit’i ja matching Ready / Production kuvatõmmisega vastu võetud.
- Töövormi lugemise kitsas SQL-parandus on ühe apply ning eraldi after-seisu lugemisega kinnitatud.
- Telefonis Garaaz: aegunud koha uuesti valik → avaldamine → järgmine asukohaga eeltäidetud vorm → teine avaldamine on kasutaja kinnitatud.
- Teenuse kümne pildi avaldamine ja järgmine vorm on varasemalt vastu võetud. Ligikaudu 90-sekundilise avaldamise ajajaotus jääb uurida.
- Uus ajaraporti lähtekood on ette valmistatud. Selle Maci paigaldus, uus commit/push, matching Ready / Production ning telefonilt saadud etapiaegade raport on veel kinnitamata.

## Üks järgmine töö

Laadi alla selqiro-teenuse-avaldamise-ajastus-20261207.zip, paki Downloads-kausta ja käivita HOSTED_PORTAL.md üks uus uuenda.py --publish käsk. Saada selle jooksu täpne JSON-raport ning uue commit’i Ready / Production kuvatõmmis. Seejärel tehakse telefonis Garaaz üks kümne pildi mõõtmine ja laaditakse Salvestamise ajad alt ajaraport alla enne järgmise teenuse alustamist. Selle jaotuse alusel valitakse järgmine kiirendus.

**Peatumisel:** Uus uuendaja peatub enne kirjutusi, kui tegelik Maci haru/HEAD/tööpuu/index/remote või failid ei vasta kinnitatud alusele. Saada siis selle jooksu raport; ära käivita vanu pakette ega SQL-i uuesti. Säilita kontod, kuulutused, pildid, mustandid ja päevikud. Mõõtmisviga ei tohi käivitada teist avaldamist ega varjata ebakindlat tulemust.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva uue ajastuspaketi ainus Maci käsk ja tõendite järjekord.
- docs/architecture/service-publication-timing-20261207.md — ajaraporti sisu, piirid, taastamisparandus ja järgnev mõõtmine.
- docs/continuity/job-publication-accepted-20261207.json — tegelik 25b6859 Maci/SQL-i/Giti/Productioni/telefoni alus.
- docs/architecture/service-photos-job-form-20261207.md — säiliv varajane piltide ettevalmistus.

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

- Maci raporti lõppseis: /Users/taivo/selqiro, main, HEAD 25b6859ac6ae5f231fda5707d85cc8dbe8d191b9, puhas tööpuu ja kinnitatud origin https://github.com/Taivo17/selqiro.git. Kolm lõpu remote-main vaatlust vastavad. See on raporti aja tõend; järgmine kirjutus vajab uut tegeliku seisu kontrolli.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.
- Viimane tegelikult õnnestunud SQL-rakendus kasutas r2 paketi fikseeritud Supabase Management API rada olemasoleva projektiga. SERVICE_ACCESS.json vanad CLI-kuupäevad on ajalooline tõend, mitte uue login/repair/apply käsk.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
