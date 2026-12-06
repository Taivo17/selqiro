<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 06.12.2026 Europe/Tallinn — 9f6733a paigaldus vastu võetud; avaldamise tulemuse taastamise parandus ette valmistatud

## Praegune checkpoint

9f6733a paigaldus, üks SQL-tehing koos eraldi readback’iga ja sama commit’i Ready / Production kuvatõmmis on vastu võetud. Kasutaja kinnitas EUR-i säilimise müük→tasuta→rent ning puhta järgmise vormi. Lehelt lahkumise ja tagasi tulemise järel nõudis juba avaldatud kuulutus veel käsitsi kontrolli. Uus töö parandab selle olemasoleva automaatse kontrolli piiratud taastumist.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** 9f6733af9dadef6391b93c86210e63f9cc799083; puu 0144d6f85795039547aa3f4bc0b6b654d40c94c3; 2906 lähtefaili. Raporti main/push/index/tööpuu on seotud täpsete pakifailide ja taastatud GitHubi lähtekoodiga. Uuendaja kontrollib enne kirjutust värsket kohalikku ja remote’i seisu.
- **Vastu võetud paigaldus:** selqiro-kuulutuse-valuuta-ja-seisukorra-parandus-20261205-raport-20261206-084937Z-9f8a5275ad41.json; SHA-256 0c1cce73b54d41bea3d9dfbbcb7007f1ed3b435391a169c25e5e076ff180a34c; 1533832 baiti. 85 testi, handoff, värske build ning commit/push kinnitatud. Üks nelja funktsiooni SQL-tehing ja sõltumatu 762-fakti readback kattuvad; sisu- ja Storage-toiminguid 0.
- **Kasutaja tegelik katse:** 9f6733a Ready / Production; müük→tasuta→rent säilitas EUR-i. Kohe Lisa järgmine vajutamisel puhas vorm toimib. Ilma selleta avalikku loendisse minnes ja tagasi tulles tuli sama avaldatud kuulutuse tulemust käsitsi kontrollida. Algset ebaõnnestunud päringut pole jäädvustatud.
- **Taastamise leitud piir:** Hook käivitas ka enne ühe automaatse inspect-lugemise. Üks ajutine tõrge jättis taastamise ebakindlaks. Uus eraldi taastamine teeb kuni kaks ainult lugemise katset ühise 8 s piiriga; edu korral piisab ühest. Autentimise keeldumist ega valesti seotud vastust ei korrata.
- **Sama käsu kaitse:** Konto, identiteet, päringuvõti, põlvkond ja endiselt kehtiv päevik peavad kattuma. Taastamine ei avalda, laadi üles ega tühista. Lisa järgmine säilitab täpse lõpetatud käsu võrdluse ja mustandi kaitse. Paigaldaja on ainult lähtekoodi jaoks; SQL-i, võtmehoidlat ega sisutoiminguid pole.
- **Seisukorra leping:** Maa condition=null ja vormis hoone seisukorda ei küsita. Korterid, majad, äripinnad, garaažid ja suvilad kasutavad kuut property_* valikut. Vanad generic/null väärtused ja olemasolevate katsete kanoonilised payload’id säilivad. Kinnisvara põhikategooria valimine üksi ei määra hoone alaliiki.
- **Säiliv õiguste töö:** listings/listing_images PUBLIC SELECT USING(true) pind vajab eraldi lõpetamist. V2 poe-rubriigi muutmise otsene lugemine tuleb viia omanikukontrolliga lugemisteele enne kasutuseta otsetee sulgemist. Käesolev vormiparandus seda tööd ei asenda.
- **Ajalugu:** docs/continuity/history/before-publication-return-20261206-9f6733a/ säilitab eelnevad kolm seisufaili täpselt. V1 lehe ühilduvust ei nõuta; V2 kasutuses jagatud _v1 abifunktsioonid säilivad.

## Tegelik kohalik katse

- 100/100 sihitud katset läbisid lõplikus kuue testifaili jooksus; ebaõnnestumisi, vahelejätte ja TODO-sid 0. Neist 25 on uued taastamise ning hook’i/komponendi juhud ja 75 varasema avaldamise, asukoha, tehinguliigi ning identiteedimustandi regressioonid. Käivitatud lähtefailid kontrolliti enne ja pärast testi samaks.
- Muutmata 9f6733a lähtekoodil kordus valitud sünteetiline tõrge: ühe ebaõnnestunud lugemise järel oli olek unknown. Sama katse uuel koodil läbib automaatse taastamise. See tõendab taastumise piiri, mitte kasutaja algse HTTP-tõrke täpset põhjust.
- Paigaldaja 16/16 eraldatud kontrolli läbisid; nende käigus välisprotsesse, võrku, andmebaasi ega commit/push’i ei käivitatud. Värske täieliku Next.js build’i, failiräside ja lõpliku pakendi kontrolli täpne tõend on selle paketi kontrollaruandes.
- Hook’i deterministlik elutsüklikatse ja komponendi ET/EN serverirenderdus ei ole päris brauseri navigatsioon. Kasutaja Maci jooks ja sama uue commit’i Ready / Production ning avaldamine→avalik loend→Lisa uus kasutustee on eraldi tõendid.

## Production / kasutajaliides

- 9f6733a on raporti ning kasutaja sama commit’i Ready / Production kuvatõmmisega vastu võetud. Andmebaasi viimane kinnitatud kataloogiräsi on 9e4ceda728edcab2135f4d09962e187d5d948e26e2739c00e6636efa98dbb9e1.
- Uue automaatse taastamise muudatus on kohalik kandidaat; selle Maci paigaldust, commit/push’i ega deployment’i ei ole siin tehtud.
- Valuuta säilimine ja puhas järgmine vorm on kasutaja poolt kinnitatud. Maa seisukorra puudumine on kavandatud erand; hoonevaliku kasutajakatse pole sellest lausest üheselt tõendatud.

## Üks järgmine töö

Paigalda HOSTED_PORTAL.md ühe käsuga selqiro-avaldamise-tulemuse-parandus-20261206. Saada sama jooksu SAADA SEE FAIL JSON ning selle uue commit’i Ready / Production kuvatõmmis. Seejärel avalda üks kuulutus, mine enne Lisa järgmine vajutamist avalikku loendisse ja tagasi Lisa uus vormile; tulemus peab kinnituma automaatselt. Lisa järgmine peab jätkuvalt avama puhta eeltäidetud vormi.

**Peatumisel:** Erisuse korral säilita failid, sisu ja päevikud ning saada sama jooksu täpne SAADA SEE FAIL JSON; kui raportit pole, saada STOP-rida. Varasemaid paigaldusi ega katkestatud etappe ei korrata pimesi. See uus pakett ei vaja andmebaasiparandust ega Supabase CLI võtmehoidla lugemist.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks käsk ja kasutustee.
- docs/architecture/listing-publication-return-20261206.md — taastamise põhjus, piirid ja kontroll.
- docs/continuity/listing-currency-condition-applied-20261206.json — 9f6733a vastuvõtu lühitõend.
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

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Lähtealus 9f6733a.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
