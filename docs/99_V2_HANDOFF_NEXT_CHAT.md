<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 06.12.2026 Europe/Tallinn — 6ffa0a0 vastu võetud; kahe koristuspäringu SQL-parandus ette valmistatud

## Praegune checkpoint

6ffa0a0 paigaldus ja sama commit’i Ready / Production on vastu võetud. Telefonis katkeb Minu ala SOURCE koristustöö võtmine HTTP 500 / SQLSTATE 57014-ga umbes 8,28 sekundiga; ühtki kustutust see ring ei kinnitanud. 18:00 lugemisraport kinnitab kõik 14 oodatud funktsioonikeha ja praeguse authenticator rolli 8 s piirid. Uus eraldi SQL-parandus piirab kahe claim-funktsiooni kandidaatide hulga varem oma kontoga ja vähendab ainult nende kutsete JOIN-planeerimist. Tootmises rakendamist ega koristuse edenemist pole veel kinnitatud. Telefoni mustandi taastamine ja kümne pildiga avaldamine on kasutaja sõnul veel testimata.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** 6ffa0a0320929b448302da68342eaef24a821d6e; puu eeffa9c4759bb3ad863275352b70972f5b5f9553; 2944 faili. Tegelik Maci paigaldusraport, täielik faililoend ja sama commit’i Production-kuvatõmmis on vastu võetud.
- **Vastu võetud paigaldus:** selqiro-kuulutuste-tookindlus-20261206-raport-20261206-151040Z-e5179433e4ef.json; SHA-256 482c9e5303c2a21f5acda001f7d803e1f387f65fd00fb4168bdd99b9afc6191a. 269 sihitud testi, build, handoff, puhas main ning commit/push kinnitatud. SQL/Storage’i toiminguid 0. Täpne vastuvõtt: listing-reliability-applied-20261206.json.
- **Mahu tõend:** 15:08 lugemistõendis oli Garaaz arvestatav reserveering 216 MiB, vaba 84 MiB ning 10 foto uus reserveering 290 MiB. 18:00 hetkepilt loeb kontol 5 katset ja 28 objekti; 4 avaldatud SOURCE’i ning 8 kustutatud katsete SOURCE/WEB objekti vastavad lihtsatele järjekorratingimustele. Need pole värsked kustutusõiguse ega vabastatud mahu tõendid.
- **Kohalik mustand:** Tavakuulutuse muudetavad väljad ja algsete fotode baidid salvestatakse selles brauseris automaatselt. Salvestus on kasutaja, aktiivse identiteedi ja sisuversiooni põhine. Vana vaheleht ei tohi uut mustandit üle kirjutada. Salvestustõrge jätab vormi kasutatavaks ning ütleb, et leht tuleb avatuna hoida.
- **Mustand ja avaldamine:** Muudetav mustand ning juba esitatud muutumatu avaldamiskäsk on eraldi. Puuduv serveriseis ei loo automaatselt uut kuulutust ega tühjenda vana päevikut. Lisa järgmine lõpetab ainult kinnitatud katsega seotud kohaliku sisuversiooni; uuem sisu säilib.
- **Koristus:** Uus supabase/repairs/20261206_cleanup_claim_planning/ muudab ainult kahte olemasolevat public claim-funktsiooni. MATERIALIZED eelfilter ja funktsioonikohane join_collapse_limit=1; täielikud tõendid, ORDER/LIMIT 20, kontekstilukud, FOR UPDATE recheck, töövõti, 60 s lease ja õigused säilivad. Paigaldus ei käivita koristust.
- **Ulatus:** See on eraldi kontrollitud SQL-paigaldus koos lähtefailide ja tööüleandmise talletamisega. Rakenduskood, Storage’i tegevused, kvoodid ja rollide/serveri ajapiirid ei muutu. Tundmatut SQL-tulemust ei korrata; vajaduse korral loetakse verify.sql-ga kataloogi. Teenused ja töö järgnevad tavakuulutuse vastuvõtule.
- **Seisukorra leping:** Maa condition=null; hoone alaliigid kasutavad kuut property_* seisukorda. Varasemad generic/null väärtused, tehinguliigid, asukoha eeltäide ja valuutamälu säilivad.
- **Säiliv õiguste töö:** listings/listing_images PUBLIC SELECT USING(true) pind vajab eraldi lõpetamist pärast poe-rubriigi omaniku lugemistee asendamist. Käesolev parandus seda õiguste tööd ei asenda.
- **Ajalugu:** history/before-cleanup-query-repair-20261206-6ffa0a0/ säilitab kolm eelmist seisufaili täpselt. Varem rakendatud SQL-faile ei muudeta. Uue paranduse native- ja paigalduskatsete tõendid on uue repair’i proof/ kaustas.
- **Uus lugemistõend:** 18:00:10 Eesti aja järgi; raport SHA-256 d5febe1e0d0589302d28198af8d069d6ad5db241af6b07483e04ecf778ff4c79. PostgreSQL 17.6; JIT pole saadaval. Authenticator statement_timeout ja lock_timeout on 8 s, explicit service_role override’i ei leitud. See ei mõõda varasema HTTP-päringu plaani ega ooteid. Täielikku claim ACL-i kontrollib uus paigaldaja värskelt.

## Tegelik kohalik katse

- 6ffa0a0 rakenduse 269 sihitud testi ja build on vastu võetud; neid SQL/docs muutuse jaoks uuesti ei käivitata.
- Uue paranduse 27/27 käitumiskatset läbisid eraldatud sünteetilises PostgreSQL 17.6 baasis. Mõlemad täis-claim'id, konto piir, tõendid, üle 20 varasema sobimatu kandidaadi, retry/lease servad ning kohaliku sätte taastumine kontrollitud. Kohalik SOURCE mediaan 664,69 ms → 19,55 ms; TERMINAL 29,98 ms → 7,14 ms.
- Paigaldaja 14/14 native-kontrolli läbisid mitte-superkasutaja postgres rolliga: täpne algseis/siht/no-op, puuduv või muudetud funktsioon, body/config/owner/ACL ja vajaliku writer-õiguse erinevus ning postflight-tõrke täielik ROLLBACK. Täpsed räsid ja katsepiirid on repair’i proof/ kaustas.
- Kohalik planeerimise paranemine ei ole tootmise kiiruse lubadus. Tootmise kontroll on sama kaitstud Minu ala koristustee edenemine pärast SQL-kinnitust; telefoni mustand ja avaldamine vajavad eraldi kasutustee tõendit.

## Production / kasutajaliides

- Rakendus 6ffa0a0 on Ready / Production tõendiga vastu võetud. Käesolev kahe funktsiooni SQL-parandus on ette valmistatud; tootmispaigaldust pole siin tehtud.
- 17:17 telefoniraportis oli 12 ootel objekti, SOURCE claim HTTP500/57014 ja confirmed.total=0. 18:00 lugemise ajal aktiivseid järjekorra lease’e ega retry ülempiiri ridu ei olnud; andmebaasi jooksvaid lukku ootavaid päringuid see lugemine ei uurinud.
- Kasutaja kinnitas EUR-i ja asukoha säilimist ning varasema ühe pildiga avaldamise. Uut mustandi taastamist ja avaldamist 6ffa0a0 järel ta veel ei testinud.

## Üks järgmine töö

Käivita HOSTED_PORTAL.md uus selqiro-koristuse-paringu-parandus-20261206 käsk. Võta vastu sama jooksu SQL-järelkontrolli ja lähtekoodi commit/push’i sisaldav raport. Seejärel kontrolli Garaaz Minu alas olemasoleva koristustee edenemist; alles selle järel testi samas telefonibrauseris kümne foto mustandi taastamist ja ühe korra avaldamist.

**Peatumisel:** Saada sama jooksu SAADA SEE FAIL JSON või raporti puudumisel STOP-rida. Uus pakett võib teha ühe kaitstud SQL-muudatuse; ebaselget tulemust ei korrata automaatselt. --verify-only loeb ainult uut kataloogilepingut ega kirjuta lähtekoodi või Git’i. Ära kustuta taastamispäevikuid, brauseri sisu, kuulutusi ega pilte mahu vabastamiseks.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva eraldi SQL-paranduse käsk ja järgmine kasutusteekontroll.
- supabase/repairs/20261206_cleanup_claim_planning/README.md — täpne SQL-ulatus, kontroll ja piirid.
- docs/continuity/listing-reliability-applied-20261206.json ja cleanup-claim-read-accepted-20261206.json — vastu võetud tegelikud raportid.
- docs/architecture/listing-reliability-20261206.md — säiliv kohaliku mustandi ja avaldamise eristus.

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

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Tegelik lähtealus 6ffa0a0. Ettevalmistus kasutab kogu 2944 faili täpset eraldi koopiat; sünteetiline Git-ajalugu pole Maci commit.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
