<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 08.12.2026 Europe/Tallinn — f1223b8 vastu võetud; töökuulutuse töökindluse kontroll

## Praegune checkpoint

Hobusevormi f1223b8 tegelik Maci paigaldus, vastav Ready / Production ning kasutaja asukoha eeltäite kinnitus on vastu võetud. Kasutaja palus vaadata üle töökuulutuse töökindluse ja mitte lisada ajamõõtmist. Juhitud katses leiti, et katkestamist eirav päring või vastusevoog võib jätta töövormi ootama. Uus kitsas parandus piirab kohalikku ootamist ning säilitab ebaselge tulemuse taastamise.

## Lähtekood ja tõendi piir

- **Ajalugu:** docs/continuity/history/before-job-reliability-20261208-f1223b8 säilitab eelmised kolm seisufaili. Lõpetatud hobusevormi uuendajat ei korrata.
- **Kasutajaliides:** Töökuulutusel on juba eraldi eduka avaldamise vaade koos järgmise kuulutuse nupuga. Uut ajaraportit, pilditöötlust ega normaalvoo lisapäringut ei lisata.
- **Kinnitatud alus:** f1223b80bfd7475298cb430d871b817f863294fa; puu 102dbf975b31176736f1ef017d4a0e65b94c45c4; 3251 faili. 174 testi, handoff, build, commit/push ning 589 käsutõendit kontrollitud. Värske GitHubi main ja commit vastavad, lähtepuu taastatud eraldi kandidaadis.
- **Lähtepakett:** selqiro-too-tookindlus-20261208; job_publication_reliability. Ainult rakenduse/testide/dokumentide muudatus. SQL-i, sõltuvuste ja teenusepakkuja seadistuse muutust pole.
- **Mõõtmise piir:** Uus hobuse arvutikuva näitab kinnitatud 10 pildi avaldamist 58,2369 s ning enne klõpsu valmis fotosid. Kaasatud nimega selqiro-hobuse-ajakulu(1).json on vana 67,0664 s raport valmis=0; seda ei ühendata praeguste telefonikuvatõmmistega. Töö lisamise aega kasutaja soovil ei mõõdeta.
- **Parandus:** Töö RPC kohaliku ootamise piir on tavalistel päringutel 20 s; omaniku parsitud lugemisel 40,35 s koos senise sisemise 20 s katkestamisega. Redaktori poliitika/rubriigi või omaniku detaili ühe lugemisahela olemasolev 40,35 s kogupiir säilib; kogu autentimise ja vormi alglaadimise kestust sellega ei piirata. Asukohaga töö salvestamise kogu fetch/vastusevoo lugemise piir on 30 s. Need on taimerid töötavas JavaScripti kontekstis, mitte taustale peatatud brauseri reaalaja garantii.
- **Taastamine:** Saatmise järel tekkinud timeout või katkestus jääb tundmatuks tulemuseks. Algne muutumatu käsk ja päringuvõti säilivad; hiline vastus ei kuuluta edu. Tulemuse kontroll on lugemine, automaatset kirjutamise kordust ei lisata. Andmebaasi idempotentsus, revisjon, konto/poliitika kontroll ja aatomiline tulemus säilivad.

## Tegelik kohalik katse

- Muudatuse eel reprodutseeriti tegeliku TypeScripti sessiooni ja paigaldatud Supabase SDK-ga katkestamist eirav salvestus ja tulemuse kontroll ning asukohasalvestuse seiskunud vastusevoog. HTTP ja aeg olid juhitud; päris võrgu või tootmiskonto katset ei väideta.
- Esimene olemasolevate töötestide käik: 138 kontrolli läbisid; kaks eraldi DOM-testifaili ei käivitunud, sest nende nõutud jsdom pole selles keskkonnas paigaldatud. Algne ebaõnnestunud käik säilib tõendites; neid faile ei märgita läbituks ega muudeta testi läbimiseks. Sõltuvusi ei installita.
- Fikseeritud rakenduse ja testikoodi 162 sihitud testi 16 failis läbisid: fail/cancelled/skipped/todo kõik 0; testi alguse ja lõpu täielik lähtekaart oli sama. Väljastamine nõuab lisaks handoff-kooskõla ja värske build’i läbimist samal lõplikul rakenduse koodil. Täpsed käsud, loendurid, logid ja räsid on proof/validation all; kogu portaali testikogu täielikku läbimist ei väideta.
- Seniseid serveri SQL-i kaitsereegleid ja ajaloolist aktsepteeritud PostgreSQL-i tõendit vaadati allikast. Uut SQL-i katset ega live-andmebaasipäringut ei tehtud. Kogu rakenduse sisselogimise aegpiire ega kogu portaali veatust ei väideta.

## Production / kasutajaliides

- f1223b8 on tegeliku Maci raporti, GitHubi main/commit-lugemise ja vastava Ready / Production kuvatõmmisega vastu võetud. Kasutaja kinnitas hobuse asukoha eeltäidet.
- Uus töökuulutuse töökindluse parandus on ette valmistatud kandidaat. Selle tegelik Maci käivitus, uus commit/push, matching Ready / Production ja kasutuskatse on eraldi järgmised tõendid.

## Üks järgmine töö

Käivitada uus töökuulutuse töökindluse pakett HOSTED_PORTAL-i käsuga. Saata selle jooksu JSON ja sama uue commit’i Ready / Production. Kontrollida üht töökuulutuse lisamist ning kohe järgmise kuulutuse vormi avamist. Ajaraportit pole vaja.

**Peatumisel:** STOP korral säilitada sama jooksu raport ja päevik. Kirjutus nõuab main-haru, täpset f1223b8 HEAD-i, kogu tööpuu/indexi/sõltuvuste vastavust ja kinnitatud remote’i. Lõpetatud uuendajaid ega teadmata tulemusega toiminguid ei korrata pimesi.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva paketi ainus Maci käsk.
- docs/architecture/job-publication-reliability-20261208.md — leitud viga, ootamise piirid ja säilivad taastamiskaitsed.
- docs/continuity/horse-form-accepted-20261208.json — f1223b8 tegeliku paigalduse vastuvõtt.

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

- Viimane tegelik Maci seis raportist: 08.12.2026 kell 22.38.44 Europe/Tallinn, /Users/taivo/selqiro, puhas main, f1223b8. Järgnev GitHubi lugemine kinnitas sama main/commit/puu; Maci tööpuu tänast seisu see ei tõenda.
- Olemasolev Supabase projekt säilib. Uuendaja ei tee DB/Storage-päringuid ega paigalda sõltuvusi. Kasutaja tavapärased töökuulutuse toimingud kasutavad samu seniseid endpoint’e ja õigusi.
- Rakenduse tavaline edukas avaldamine jääb sama päringute järjestusega; uut ajamõõtmist ei lisata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
