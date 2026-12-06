<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 06.12.2026 Europe/Tallinn — be6a964 paigaldus vastu võetud; takerdunud avaldamise taastamise parandus ette valmistatud

## Praegune checkpoint

be6a964 paigaldus ja sama commit’i Ready / Production on vastu võetud. Automaatne kontroll käivitub, kuid telefonis Garaaz konto avaldamine jääb Kontrolli tulemust ringi ega ilmu loenditesse. Töölaual üks kuulutus avaldus vaatamata kinnituse/identiteedilugemise tõrkele. Täpne telefoni HTTP-vastus puudub; kandidaat parandab lähtekoodis tõendatud taastumise augud ning lisab piiratud tõrkeinfo.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** be6a964ef81477993c3270c8572de2186ef78481; puu d68602cae2fdb8f6f114aee326f6b118d3fadcc2; 2914 lähtefaili. Raporti main/push/index/tööpuu on seotud 16 täpse pakifaili ja täieliku GitHubi lähtepuuga.
- **Vastu võetud paigaldus:** selqiro-avaldamise-tulemuse-parandus-20261206-raport-20261206-101135Z-dd1adf4cfde6.json; SHA-256 4da2283ec6a26084b049cad1c9bc11f2bdb8df063f1aa913dfcc74cb4bd5ab96; 979517 baiti. 100 testi, handoff, värske build ning commit/push kinnitatud. Andmebaasi ja Storage’i toiminguid 0.
- **Kasutaja tegelik katse:** be6a964 Ready / Production. Automaatne kontroll käivitub. Töölaua päises Vali identiteet ja kinnituse lugemise viga, kuigi uus kuulutus ilmus. Telefoni Garaaz katse puudub avalikust ja Minu ala loendist, kontroll jääb korduma. Katkesta avaldamine pole vajutatud; telefoni brauseri ja veateate täpsustus on küsitud. Uuel telefoni kuvatõmmisel Garaaz nimi ja avatar on päises olemas, reeglid kinnitatud ning teade on Tulemus pole veel kindel. Telefoni täpset põhjust ei seostata töölaua identiteedilugemise veaga.
- **Tõendatud taastumise vead:** SDK getSession võis jääda ootama pärast 8 s tulemusekontrolli lõppu ja hoida avaldamislukku. prepare-with-terms kaotas kolm täpset 54000 keeldumise põhjust. Serveri context_changed jäi sessioonis üldiseks tulemuseks. Käsitsi lugemine kasutas avaldamise edenemise sõnastust. Päis ei eristanud identiteedi laadimisviga tühjast tulemusest.
- **Uus taastamine:** Autentimise oote kohalik kestus on piiratud ja kuuleb katkestust; hiline vastus ei saada HTTP-päringut. Automaatne ja käsitsi seisu lugemine on piiratud. Täpne kontekstikeeld peatab vana identiteedi käsud ning pakub teadlikku korduskontrolli. Päise lugemisel on eraldi veateade ja ainult lugemise kordus.
- **Sama käsu kaitse:** Konto, identiteet, päringuvõti, põlvkond ja päevik peavad kattuma. Nullseis ei luba uut võtit, mustandi asendamist ega automaatset katkestamist. Vanast päevikust ei leiutata puuduvat algset payload’i. Ainult täielik kindel ettevalmistuse keeld salvestatakse piiratud prepareRejected väärtusena. Edukas avaldamiskviitung on tühistamise võidujooksus ülimuslik.
- **Tõrkeinfo:** Kasutaja saab kopeerida ainult versiooni, lõpliku lubatud veakoodi/etapi ja valikulise HTTP-staatuse. Toorteksti, kontode või kuulutuse ID-sid, tokeneid, pilte, sisendit ega brauseri salvestusruumi ei väljastata.
- **Seisukorra leping:** Maa condition=null ja vormis hoone seisukorda ei küsita. Korterid, majad, äripinnad, garaažid ja suvilad kasutavad kuut property_* valikut. Vanad generic/null väärtused ja olemasolevate katsete kanoonilised payload’id säilivad. Kinnisvara põhikategooria valimine üksi ei määra hoone alaliiki.
- **Säiliv õiguste töö:** listings/listing_images PUBLIC SELECT USING(true) pind vajab eraldi lõpetamist. V2 poe-rubriigi muutmise otsene lugemine tuleb viia omanikukontrolliga lugemisteele enne kasutuseta otsetee sulgemist. Käesolev vormiparandus seda tööd ei asenda.
- **Ajalugu:** docs/continuity/history/before-publication-recovery-20261206-be6a964/ säilitab eelnevad kolm seisufaili täpselt. V1 lehe ühilduvust ei nõuta; V2 kasutuses jagatud _v1 abifunktsioonid säilivad.

## Tegelik kohalik katse

- 189/189 sihitud katset läbisid lõplikus 13 testifaili jooksus; ebaõnnestumisi, vahelejätte, katkestusi ja TODO-sid 0. Uusi taastamise/transpordi/identiteedipäise/hook’i juhte 64, varasemaid seotud regressioone 125. Kõik 2925 lähtefaili olid testijooksu eel ja järel samad. Täpsed nimed, sisendräsi ja TAP on kontrollaruandes.
- Muutmata be6a964 lähtekoodil korrati sünteetiliselt autentimise oote luku kinnijäämist ja serveri kolme ettevalmistuse keeldumise kadumist. See ei tõenda telefoni algse HTTP-tõrke täpset põhjust.
- Paigaldaja 16/16 eraldatud kontrolli läbisid; välisprotsesse, võrku, andmebaasi ega commit/push’i nende testide käigus ei käivitatud.
- Deterministlik hook’i elutsüklikatse ja tegelike komponentide ET/EN serverirenderdus ei ole päris brauseri ega telefoni kasutuskatse. Uue versiooni Maci raport, Ready / Production ja sama telefoni säilinud katse tulemus vajavad eraldi kontrolli.

## Production / kasutajaliides

- be6a964 on raporti ning kasutaja sama commit’i Ready / Production kuvatõmmisega vastu võetud. Andmebaasi viimane kinnitatud kataloogiräsi on 9e4ceda728edcab2135f4d09962e187d5d948e26e2739c00e6636efa98dbb9e1.
- Uus taastamise muudatus on kohalik kandidaat; selle Maci paigaldust, commit/push’i ega deployment’i ei ole siin tehtud. Telefonis Garaaz poolelioleva katse tegelik põhjus ja tulemus on veel kinnitamata.
- Riik/asukoht ja EUR-i säilimine on kasutaja poolt kinnitatud. Maa seisukorra puudumine on kavandatud erand.

## Üks järgmine töö

Paigalda HOSTED_PORTAL.md ühe käsuga selqiro-avaldamise-taastamise-parandus-20261206. Saada sama jooksu SAADA SEE FAIL JSON ning selle uue commit’i Ready / Production kuvatõmmis. Laadi siis sama telefoni brauseris portaal uuesti, ava sama Garaaz identiteedi Lisa kuulutus ja lase automaatsel lugemisel lõppeda. Tõrke püsimisel kopeeri Tõrkeinfo ning saada telefoni vaate pilt. Hoia katse ja brauseri andmed alles.

**Peatumisel:** Erisuse korral säilita failid, sisu ja päevikud ning saada sama jooksu täpne SAADA SEE FAIL JSON; kui raportit pole, saada STOP-rida. Varasemaid paigaldusi ega katkestatud etappe ei korrata pimesi. Uus pakett ei tee andmebaasipäringuid ega kasuta Supabase CLI võtmehoidlat. Puuduva staatuse põhjal ei tühjendata päevikut, ei tehta automaatset cancel-päringut ega avaldata uut koopiat.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks käsk ja telefoni säilinud katse kontroll.
- docs/architecture/listing-publication-recovery-20261206.md — põhjused, taastumine, keelud ja tõendipiirid.
- docs/continuity/listing-publication-return-applied-20261206.json — be6a964 vastuvõtu lühitõend.
- Paketi kontrollaruanne ja selle uue jooksu raport; varasemad paigaldusjuhised on ajalugu.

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
- Fotobaitide välissalvestus ja andmebaasi tehing ei ole ühine tehing. Uus valmisoleku ja sõnumisse kinnitamise kontroll tõkestab hilinenud omaksvõtu; poolelioleva välise kirjutuse lõppu ega vana avaliku faili URL-i kohest kadumist sellega ei lubata. Praegune kitsas parandustee hõlmab vaid completed + verified kustutatud tavakuulutuse objekte; muu koristus ja konto lõppkustutus jäävad eraldi.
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

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Lähtealus be6a964.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
