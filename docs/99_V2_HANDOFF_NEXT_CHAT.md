<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 05.12.2026 Europe/Tallinn — asukohaparandus vastu võetud; valuuta ja kinnisvara seisukorra parandus ette valmistatud

## Praegune checkpoint

Tegelik lähtealus cc245b6 on raporti ja sama commit’i Ready / Production kuvatõmmisega vastu võetud. Kasutaja kinnitas asukoha eeltäite, säilimise liigi vahetamisel ja järgmises vormis. Valuuta kadumine tasuta üleandmiselt hinnaga liigile naastes on korratud ja parandatud. Kinnisvara kuus seisukorda ning maa erand on uues kontrollitud kandidaadis; selle Maci/SQL-i rakendumine ja deployment vajavad uut raportit.

## Lähtekood ja tõendi piir

- **Tegelik lähtealus:** cc245b66261577b7e79ea775d1d19ec931631328; puu 0bf5b82b26b0692da19e8d441bda8f490146445d; 2886 lähtefaili. Raporti lõpus kontrollitud main/push/index/tööpuu. Ignoreeritud failid pole inventeeritud; uus uuendaja kontrollib enne kirjutust värsket lähteolekut ja remote’i.
- **Vastu võetud paigaldus:** selqiro-kuulutuse-jatkamise-parandus-20261205-raport-20261205-194458Z-60625cac0ddf.json; SHA-256 93c4c6e7b8d74e5386a4d2e8450bce192eac730445a98710e4c6b5145c9ec622; 971304 baiti. 51 sihitud juhtumi, handoff’i, build’i ning commit/push’i raportitõendid; SQL-i ega Storage’i toiminguid ei tehtud. Varasemaid paigaldajaid ei korrata.
- **Kasutaja tegelik katse:** cc245b6 Ready / Production on eraldi kuvatõmmisel. Riik/linn eeltäidetud ning asukoht säilis tehinguliigi vahetamisel ja järgmises vormis. Avalik rendikuulutus asukoha test: 50 EUR/päev, Paide, kaks pilti. Ebakindla avaldamistulemuse automaatset taastumist kasutaja selles katses eraldi ei kinnitanud.
- **Valuuta põhjus ja lahendus:** Vormi liigi/hinnaliigi reducer tühjendas valuuta mõlemal tasuta üleminekul. Nüüd säilitab ainult sama mustand peidetud valuutavaliku ja taastab selle fikseeritud hinnale naastes. Summa ei taastu; aktiivne teadlik tühi valik on ülimuslik. Uue identiteedi/mustandi väärtus ja salvestatud serverihind jäävad eraldi.
- **Seisukorra leping:** Üks ühine listingCondition mudel: kolm esemeseisukorda ja kuus property_* koodi täpsetel kinnisvara hoonelehtedel. Uue maa kuulutuse condition on null. Vanad generic/null väärtused ja pooleliolevate katsete kanoonilised payload’id säilivad; neid ei hinnata ümber. Ostul kuvatakse soovitud seisukord. Loomine, muutmine, detail ja kategooriapõhine otsing kasutavad sama lepingut.
- **SQL-i ulatus:** Neli CREATE OR REPLACE funktsiooni: normalize_listing_basics_v1, normalize_listing_creation_v1, save_my_listing_basics_v1 ja search_public_marketplace_v2. Värske täpne eelkontroll, üks tehing koos enne/pärast kontrolliga ja eraldi readback. Olemasolevaid kuulutuseridu, hinnalepinguid, pilte, ACL-i ega skeemi ei teisendata.
- **Säiliv õiguste töö:** Varem vaadeldud listings/listing_images PUBLIC SELECT USING(true) pind vajab eraldi lõpetamist. V2 poe-rubriigi muutmise otsene lugemine tuleb viia omanikukontrolliga lugemisteele enne kasutuseta otsetee sulgemist. Käesolev seisukorraparandus ei lõpeta kogu portaali õiguste ülevaatust.
- **Ajalugu:** docs/continuity/history/before-listing-currency-condition-20261205-cc245b6/ säilitab eelnevad kolm seisufaili täpselt. V1 lehe ühilduvust ei nõuta; V2 kasutuses jagatud _v1 abifunktsioonid säilivad.

## Tegelik kohalik katse

- Lõplik rakenduse sihitud jooks läbis 85 juhtumit, 0 ebaõnnestunud/vahelejäetud. Kontrollib valuuta üleminekuid, kategooriapõhist loomist/muutmist, avalikku seisukorda, otsingut, vana sisendi säilimist ning seost praeguse tehinguliigi/asukoha vooga.
- Valuuta 12 uut kontrolli katavad ka toetatud valuutaloendi ning teadliku tühjenduse/identiteedid. Varasem asjakohane hinnamaatriks läbis 1264 juhtumit. Vana offer-location listing-client fixture’i seitse tõrget kordusid muutmata lähtealusel: see kasutab tehinguliikide-eelset start-signatuuri; faili ei muudetud ega kasutata uue väravana.
- Isoleeritud PostgreSQL 17.6 kontrollis seitset käitumisrühma: kuue koodi ja maa nulli prepare/publish/read/edit/search; vana avatud katse täpne säilimine; väär konto, võistlev muudatus ning nähtavus. Täies kataloogis muutuvad ainult nelja funktsiooni keha/määratlus; ülejäänud õigused ja objektid on samad.
- Uue SQL-i rakenduse/verify kaitsete ja paigaldaja piiritletud kontrollide täpne lõpptõend on paketi kontrollaruandes. Maci paigaldaja kasutab ainult olemasolevaid sõltuvusi; uusi pakette ei paigaldata.
- Täielik Next.js 16.4.6 build läbis ettevalmistuses. Reacti serverrenderdus ja mudelite kontroll ei asenda päris brauseri kasutusteed. Uue Maci jooksu commit/push, SQL readback ja sama commit’i Ready / Production tuleb eraldi kinnitada.

## Production / kasutajaliides

- cc245b6 paigaldusraport, matching Ready / Production pilt ning asukoha kasutustee on vastu võetud. Viimane olemasolev SQL-i seis pärineb 8cdde3f tehinguliigi sõltumatust readback’ist; cc245b6 muutis ainult lähtekoodi.
- Valuuta ja kinnisvara seisukorra ühine pakett on kontrollitud kohalik ettevalmistus. Selle Maci/andmebaasi rakendumist, commit’i/push’i ega deployment’i ei ole siin tehtud.
- Kümne pildi galerii kiiruse varasem kasutajatõend ja 300 s CDN-poliitika säilivad. Suur samaaegsus, konto sulgemine ja lai SELECT-pind on eraldi tööd.

## Üks järgmine töö

Käivita HOSTED_PORTAL.md üks selqiro-kuulutuse-valuuta-ja-seisukorra-parandus-20261205 käsk. Saada sama jooksu SAADA SEE FAIL JSON ja selle uue commit’i Ready / Production kuvatõmmis. Seejärel kontrolli tasuta→rent valuuta säilimist, kinnisvara kuut valikut ning maa vormi; piisab ühest kinnisvara testkuulutusest koos muutmise ja filtri kontrolliga.

**Peatumisel:** Erisuse korral säilita failid, sisu ja päevikud ning saada sama jooksu täpne SAADA SEE FAIL JSON; kui raportit pole, saada STOP-rida. Ebakindla SQL-tulemuse järel tehakse ainult seotud lugemine, mitte uus rakendus. Vanu paigaldusi ega katkestatud etappe ei korrata pimesi.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks käsk ja kasutustee.
- docs/architecture/listing-currency-condition-20261205.md — käitumine, SQL-i täpne ulatus ja kontrollipiirid.
- docs/continuity/listing-create-followup-applied-20261205.json — cc245b6 vastuvõtu lühitõend.
- Paketi kontrollaruanne ja selle uue jooksu raport; varasemad paigaldusjuhised on ajalugu.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Uus valuuta/seisukorra pakett vajab oma rakendumise tõendit. V1 testsisu kõrvaldamine vajab täpset ID-de/ainuomaste failide loendit ning lõplikku kinnitust.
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

- Maci projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Lähtealus cc245b6.
- Olemasolev Supabase projekt vyjletlmwoiwxsnsunlm ja instance 2d088814-0900-448a-a9d1-7b05470cb1d2. Uut ühendust, kontot ega teenusepaketti ei looda.
- Ettevalmistuses kasutatakse eraldi sünteetilisi andmeid. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudeta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
