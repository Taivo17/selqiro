<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 07.12.2026 Europe/Tallinn — e6e1c38 Maci/SQL-i/Productioni paigaldus vastu võetud; kolm edukat kümne pildiga teenusekatset

## Praegune checkpoint

Teenuse pildi ühise lõppkinnituse Maci jooks lõpetas 07.12 kell 21:47:58 Tallinn. 38/38 testi, handoff ja build läbisid; üks SQL-rakendus ning eraldi järel-lugemine, commit/push e6e1c38 ja sama Ready / Production on kontrollitud. Arvuti avaldamine kestis 46,3843 s; telefonis enne kasutaja kirjeldatud restarti 86,7045 s ja pärast 56,4538 s. Telefoni koguerinevusest 30,2507 s langeb arvutuslikult 29,8866 s ettevalmistuse jäägile. See on kolme õnnestunud katse vaatlus, mitte tõend restardi või paranduse eraldi põhjuslikust mõjust.

## Lähtekood ja tõendi piir

- **Vastu võetud alus:** e6e1c386f17c6c5202d3a2fec0a24fc26e0196f9; ainus vanem cf2f72ba279fab35997d5cc89e71485adc6e6efd; puu 5afdbdd1cc2ac498bba843f2b17bae0f2080945c; 3119 lähtefaili ja täpne 36 failiga muudatus. Suletud pakett ja tegelik Git-puu kattuvad.
- **Maci raport:** selqiro-pildi-lopukinnitus-20261207-raport-20261207-194758Z-74d5ec08fe7a.json; SHA-256 3d781344e17386ec21d2e294d0de174934412d2d5ddfa92f34e135c3f72aaae5. Complete; commit/push verified ja puhas lõppseis. Raporti protsessi-, indexi- ja lähtekontrollid on kooskõlalised.
- **Andmebaas:** Üks uus record_listing_multipart_web_ready_v1; preflight, preapply, üks apply ja eraldi readback. Algne õiguste/funktsioonide alus säilis. Commit/push järgnes kinnitatud after-seisule. Vastuvõtus SQL-i ei korratud.
- **Rakendus:** Teenus valib atomic-v1; tavakuulutus ja hobune säilitavad separate-v1. Pildi baitide kontroll ja valmisolek kinnitatakse ühe tehinguga. Täisbaitide lugemine, räsid ja sama katse taastamine säilivad.
- **Kolm teenusekatset:** Telefon Garaaz 21:55: 86,7045 s, ettevalmistus 39,1266 s. Arvuti Taivo Garaaz 22:04: 46,3843 s, ettevalmistus 0,0681 s. Telefon Garaaz 22:16: 56,4538 s, ettevalmistus 9,24 s. Kõigil kinnitatud salvestus, 10 fotot ja 22/22 serveriajaga päringut.
- **Allesjäänud ootus:** Koguaeg miinus ettevalmistus on 47,5779 / 46,3162 / 47,2138 s. Serveri ajad 37,1722 / 37,3013 / 36,221 s sisalduvad päringuajas. Ridu ei liideta. Piltide kinnitamine on 29,963 / 30,8498 / 27,4366 s.
- **Mõõtmise piir:** Ajad pärinevad kuvatõmmistelt; toorajaraporti JSON-i, samu pildibaite ega valimise ja Avalda vahet ei kinnitatud. 10 ettevalmistatud pilti ei tähenda 10 uut kodeerimist. Varajane järjekord taaskasutab tulemust juba praegu.
- **Tõend ja ajalugu:** atomic-web-finalization-accepted-20261207.json koondab paigalduse ja mõõtmised. Kolm eelmist seisufaili on säilitatud history/before-atomic-web-acceptance-20261207-e6e1c38/ all. Vastuvõtudokumendid pole eraldi Macile paigaldatud ega pushitud.

## Tegelik kohalik katse

- Tegelikus Maci jooksus 38/38 testi neljast failist; fail/cancelled/skipped/todo kõik 0. Test, handoff ja build käivitati igaüks ühe korra.
- Maci Next.js 16.4.6 build läbis; raportis on 27 nõutavat artefakti ja 22 marsruuti. Täielike logide räsid ning parsitud tõendid on kontrollitud; Maci logibaite ega build-artefakte eraldi ei saadetud.
- Vastuvõtus kontrolliti 98 pakendifaili, 36 muudatust ja 3119 lähtefailiga Git-puud. Kõigi nelja SQL-kutse nonce ja räsi taastati suletud mallidest; algne alus püsis ning üks apply sai eraldi kinnituse.
- 13 originaalkuvatõmmist ning kolme katse loendurid ja ajad on eraldi kontrollitud. 18 asjakohast lähtefaili kinnitavad varajast ühekaupa ettevalmistust ja sama tulemuse taaskasutust.
- Vastuvõtus paigaldajat, rakendusteste, build’i ega SQL-i ei korratud. Kontrollitakse üksnes dokumentide muudatuse piiri, ajaloo säilimist ja genereeritud üleandmist.

## Production / kasutajaliides

- e6e1c38 / main / Ready 44s / sinine Production on kasutaja kuvatõmmisel. Täpne commit vastab Maci raportile ja eraldi kontrollitud Git-puule.
- Kõik kolm kümne pildiga teenuse salvestust on kuvatõmmistel kinnitatud. Restardi eelnevus on kasutaja kirjeldus; selle põhjuslikku mõju ei saa eraldada fotodest, ettevalmistuse valmidusest ega seadme seisundist.
- Täisgalerii järjekorda ja järgmist tühja vormi ei tõendata uute ajavaadete põhjal eraldi. Varasemad õnnestunud töökatsetused säilivad; kogu seeriat uuesti ei nõuta.

## Üks järgmine töö

Järgmine piiritletud töö on teenuse fotode ettevalmistuse valmidus telefonis: eristada Avalda vajutamisel valmis, pooleli ja järjekorras pilte ning tegelikke avamise/kodeerimise etappe. Koodis on varajane ettevalmistus ja sama tulemuse taaskasutus olemas. Konkreetne optimeerimiskandidaat on ekraanist väljas algpiltide eelvaadete laadimise edasilükkamine; selle mõju on veel mõõtmata. Säilitada avaldamisnupust kinnituseni mõõtmine ja eristada varem tehtud töö, et ooteaja ümbertõstmist ei loetaks kiirenduseks. Uut paketti selles vastuvõtus ei loodud.

**Peatumisel:** Lõpetatud e6e1c38 paigaldajat, SQL-i ega edukaid avaldamiskatseid ei korrata ilma uue konkreetse põhjuseta. Kontod, kuulutused, fotod, mustandid ja päevikud säilivad. Järgmine Maci kirjutus kontrollib värskelt tegelikku haru, HEAD-i, kogu tööpuud/indexit, lähtefaile ja kinnitatud remote’i.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesolev vastuvõtt; uut paigalduskäsku pole.
- docs/continuity/atomic-web-finalization-accepted-20261207.json — tegelik Maci/Giti/SQL-i alus, kolm mõõtmist ja järgmise sammu piir.
- docs/architecture/service-web-finalization-20261207.md — paigaldatud tehing ja ajastuse sisemise piiri muutus.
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

- Maci raporti lõppseis 07.12.2026 kell 21:47:58 Tallinn: /Users/taivo/selqiro, main, HEAD e6e1c386f17c6c5202d3a2fec0a24fc26e0196f9, puhas tööpuu ning origin https://github.com/Taivo17/selqiro.git. Järgmine kirjutus kontrollib värskelt tegelikku seisu. Vastuvõtudokumendid on eraldi töökaustas.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Praegune vastuvõtt kasutab üles laaditud tõendeid ja täpset Git-commit’i. Siin ei käivitata Maci paigaldajat, SQL-i, Storage’i toiminguid ega uut deployment’i.
- Viimane kinnitatud SQL-rakendus on e6e1c38 paketi üks apply koos eraldi readback’iga olemasoleva projekti fikseeritud Management API rajal. SERVICE_ACCESS.json vanad CLI-kuupäevad on ajalugu, mitte uus login/repair/apply juhis.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
