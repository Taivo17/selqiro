<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 07.12.2026 Europe/Tallinn — teenuse piltide valmiduse lähtekoodipakett; paigaldamine ootab kasutaja Maci jooksu

## Praegune checkpoint

Teenuse piltide valmidus, v2 ajaraport ja kohalike eelvaadete lazy/async vihjed on teostatud. Lõplik sihitud kontroll läbis 86/86 testi seitsmest failist ning TypeScripti kontroll läbis. Paketi väljastamine on seotud eraldi eduka üleandmiskontrolli ja värske build’i tõendiga; koostaja keeldub puuduva või sobimatu tõendi korral. Viimane vastu võetud Production-alus jääb e6e1c38-ks. Uut Maci jooksu ega mõõdetud kiirusevõitu veel ei kinnitata.

## Lähtekood ja tõendi piir

- **Aja piir:** V2 vaatlus jagab ettevalmistuse enne ja pärast algust. Juba alanud töö loetakse üheks kutseks. completedCount tähendab ka veaga lõppenud kutset; pooleli arv on count miinus completedCount. Puuduvad ajad on null, mitte 0. Taastamisel algse valiku valmidust ei tuletata; loetakse ainult tegelik uus taastamistöö. V1 range lugemine säilib.
- **Ajalugu:** atomic-web-finalization-accepted-20261207.json säilitab tegeliku Maci/Giti/SQL-i vastuvõtu ja kolm ajakatset. Enne uut sammu vastu võetud kohalikud seisud on history/before-service-photo-readiness-20261207-e6e1c38/ all.
- **Eelvaated:** Kohaliku pildi img saab loading=lazy ja decoding=async. Sama Blob-URL ja 4:3 pildiala säilivad; brauser otsustab edasilükkamise. Väikest uut pisipilti ei kodeerita ning mõõdetud kiirusevõitu veel ei lubata.
- **Kasutaja tööjärjekord:** Lõpetada teenus; seejärel uurida tavakuulutuse lisamisaega. Töökaartide väikese avaldajapildi ettepanek jääb eraldi hilisemaks tööks. Käesolev samm töökuulutuste kujundust ei muuda.
- **Kinnitatud alus:** e6e1c386f17c6c5202d3a2fec0a24fc26e0196f9; puu 5afdbdd1cc2ac498bba843f2b17bae0f2080945c; 3119 lähtefaili. Eelmine atomic WEB paigaldus ja üks SQL-rakendus on vastu võetud.
- **Lähtepakett:** selqiro-teenuse-pildiettevalmistus-20261207; scope service_photo_readiness; üks app-only --publish voog. 14 moodulit, täpne e6 lähtealus, täielik index/lähtepuu, sõltuvuste ja kinnitatud remote’i kontroll. Uue jooksu database_apply_count jääb 0-ks; eelmine SQL on ainult ajalooline tõend.
- **Selle sammu piir:** Teenuse kohalik ettevalmistus, valikuline ajaraport ja kohalike eelvaadete laadimisvihjed. Avaldamise serverirajad, kvaliteet, serialiseerimine, baidid, mustand ja täpne taastamine säilivad. Uus andmebaasirakenduste arv on null.
- **Valmiduse mõõtmine:** Valitud kohalike fotode seis jäädvustatakse enne selle nupuvajutuse capture/retry tegevust: valmis, töös, järjekorras, ebaõnnestunud, jälgimata. Tegelikud ettevalmistuse, päise, bitmap-avamise, varuavamise ja kodeerimise kutsed loetakse eraldi. Sama Blob-i mitu fotokohta võivad jagada üht tööd.

## Tegelik kohalik katse

- 86/86 lõplikku testi seitsmest failist: serialiseeritud node --conditions=react-server --test --test-concurrency=1 --test-reporter=tap. Fail/cancelled/skipped/todo kõik 0; täielik lähtekaart oli testi alguses ja lõpus sama.
- Testid katavad valmiduse enne draft-flush’i, sooja töö korduskasutuse, nurjunud töö teadliku korduskatse, sama retsepti taastamise, tegelikud dekodeerimis-/kodeerimiskutsed, v1/v2 ranged raportid, hilinenud callback’i eraldamise ja fotovaliku/eelvaadete elutsükli. Need on kohalikud sünteetilised piirid, mitte telefoni jõudluskatse.
- TypeScript --noEmit --incremental false läbis. Esimese integreeritud katse kaks vana fotovaliku testikeskkonna lünka parandati: document-lifecycle ja varem vastu võetud kohaliku warmup’i tõetruu stub. Algne ebaõnnestunud tõend säilib; rakenduse käitumist selle jaoks ei muudetud.
- Uuendaja raamistik läbis 47/47 offline-kontrolli. Väljastamisel nõuab koostaja edukat handoff’i ning värsket build’i koos täpse lähtekaardi, 27 artefakti ja 22 marsruudi tõendiga; tegelikud tulemused on paketi proof/validation/ all. Maci uuendajat siin ei käivitatud.

## Production / kasutajaliides

- Viimane kinnitatud Production on e6e1c38. Uus pakett on kasutaja Macis käivitamiseks; uus commit ja Production kinnitatakse alles selle jooksu raporti ning sama commit’i Ready / Production vaatega.
- Kasutaja varasemad edukad telefonis/arvutis avaldamised jäävad kehtima. Üks uue versiooni tavapärane kümne pildiga teenusekatse telefonis peab andma allalaaditud v2 ajaraporti; piltide olemasolu ja järjekord kontrollitakse sama tulemusega.

## Üks järgmine töö

Käivitada suletud paketi üks Maci käsk HOSTED_PORTAL-i järgi; saata selle jooksu JSON-raport ja sama uue commit’i Ready / Production. Seejärel üks tavapärane kümne pildiga teenuse avaldamine telefonis ning allalaaditud ajaraport. Uut ettevalmistuse valmidust hinnata enne järgmise optimeerimissammu valikut. Kui teenus on lõpetatud, võtta ette tavakuulutuse lisamisaeg; töökaartide väike avaldajapilt jääb hilisemaks eraldi ettepanekuks.

**Peatumisel:** Selle sammu tõrke korral säilitada sama jooksu raport, päevik, mustandid ja fotod. Eelmise atomic WEB paketi SQL-i ei korrata. Järgmine Maci kirjutus peab kontrollima main-haru, täpset e6e1c38 HEAD-i, kogu tööpuud/indexit, sõltuvusi ja kinnitatud remote’i. Tundmatu seis ei luba kirjutust ega automaatset uut jooksu.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi üks käsk ja tõendi piir.
- docs/architecture/service-photo-readiness-20261207.md — valmidus, ajaraport ja eelvaadete kitsas muudatus.
- docs/continuity/service-photo-readiness-prepared-20261207.json — sammu alus, ulatus ja kontrolliseis.
- docs/continuity/atomic-web-finalization-accepted-20261207.json — eelneva paigalduse vastuvõtt ja ajakatsete lähtealus.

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

- Maci viimane kinnitatud seis: /Users/taivo/selqiro, main, HEAD e6e1c386f17c6c5202d3a2fec0a24fc26e0196f9, origin https://github.com/Taivo17/selqiro.git. Uus lähtekoodipakett kontrollib tegelikku seisu enne kirjutust. Kohalik candidate ei ole Mac ega Production.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Praegune samm valmistab ette lähtekoodipakki. SQL-i, Storage’i toiminguid, sõltuvuste paigaldamist ega uut pilveühendust ei tehta. Tegelik Maci commit/push toimub ainult kasutaja käivitatud kaitstud paketiga.
- Viimane kinnitatud SQL-rakendus on e6e1c38 paketi üks apply koos eraldi readback’iga olemasoleva projekti fikseeritud Management API rajal. SERVICE_ACCESS.json vanad CLI-kuupäevad on ajalugu, mitte uus login/repair/apply juhis.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
