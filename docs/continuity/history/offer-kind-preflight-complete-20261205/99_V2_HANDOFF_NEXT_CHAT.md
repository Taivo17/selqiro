<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 2026-12-05 Europe/Tallinn

## Praegune checkpoint

Konto avalike piltide paranduse e8235d6 SQL, commit/push, Production ja kiire galerii kasutustee on oma tõendiulatuses vastu võetud. Käimas on kasutaja kinnitatud üldkuulutuse tehinguliigi töö: ost, müük, tasuta üleandmine ja sobivate kategooriate rent. Lähtekoodi ning kliendi/kategooria/hinna audit on valmis; uus ainult lugemise eelkontroll kogub puuduva tegeliku andmebaasi lähteoleku. Tehinguliigi rakenduskoodi ega SQL-muudatust pole veel loodud või Macis rakendatud.

## Lähtekood ja tõendi piir

- **Kinnitatud lähtealus:** e8235d6a027300d3c352f2ca4dc72398b30f9aff; puu 7d10a381ad18431f71f52c101308ba95004f9df7; 2836 faili; ainus vanem 3631bab02d4080ad4f59f6cfcbd874b626344da1. Raport lõpetas 05.12.2026 kell 18:03:27.039 Tallinn. See on raporti hetkeseis, mitte pidev Maci jälgimine.
- **Täpselt rakendatud ulatus:** Väljastatud r2 manifest b33868c618569c732e84771386076b531cc4a3537fca02ee612f1d9c169d3726. 19 lähtefaili: viis olemasolevat dokumenti ja 14 uut faili. TypeScripti pildihaldur ning 300 s CDN-päised jäid muutmata.
- **Andmebaas:** Üks apply ja kolm päringut kokku: värske before → apply → sõltumatu after. Enne/pärast kõik 16 tingimust, 18 sõltuvust, 14 veergu ja neli võtit vastasid. Kolm sihti after fingerprint 427eb0511832cf9c3ddfd7152360e85de0775ce2a851d414cb9a215464d90910. Apply vastus ise on ajutine; request 3 kinnitab commit’i.
- **Omand ja piirid:** Eraisiku konto identities.user_id; ettevõttel business_accounts.owner_user_id. Konto saadavus kasutab olemasolevat helper’it. Omaniku pilditee, päritolu ja õigused säilivad. Parandus ei aktiveerinud konto sulgemist, liikmelisust ega kustutamist.
- **Varasem peatumine:** R1 scope=false tuli uurida. Leitud require_actor oodatud ACL-i puuduv contact_writer grant parandati r2 ootuses, uut õigust ei antud. R2 tegelik eelkontroll täitis kõik tingimused. Vana STOP-raport ja väljastatud paketid säilivad.
- **Dokumentide tõendi piir:** See vastuvõtukirje ja sellest genereeritud üleandmine on välises checkpoint’is. Need pole eraldi Maci/hoidla muudatusena rakendatud. accepted-source/ sisaldab e8235d6 täpseid 19 faile; prepared-docs/ järgmise sisulise sammu juurde liidetavat vastuvõttu.
- **Tehinguliigi lähteversioon:** Täielik 2836 faili koopia vastab e8235d6a027300d3c352f2ca4dc72398b30f9aff ja puule 7d10a381ad18431f71f52c101308ba95004f9df7. Kontrollitud räsi ja Git-objekt on eristatud tegeliku funktsionaalsuse testimisest.
- **Tehinguliigi eeltöö:** Üks eraldi tehinguliik, muutumatu lisand salvestuskatsele, hinna/liigi/ajaühiku ühine muutmine, versioonitud lugemised ja serverifilter enne lehekülje valikut. Kuus aktiivset lugemisala ning anonüümse jagamise seitsmes adapter on kaardistatud. Vanade kirjete liiki ei oletata.
- **Uue paketi piir:** selqiro-kuulutuse-tehinguliigi-eelkontroll-20261205 on fikseeritud ainult lugemise diagnostika, mitte funktsiooni paigaldaja. See ei kirjuta lähtekoodi, andmebaasi, Storage'isse ega Giti; ei paigalda sõltuvusi ega tee build'i. Uus checkpoint on väliselt ette valmistatud ja tuleb järgmise sisulise muudatusega liita pärast värskeid Maci kontrolle.

## Tegelik kohalik katse

- Varasema e8235d6 paigalduse vastuvõtt ja tõendid on säilitatud ajaloo seisukirjes ning konto-piltide vastuvõtu märkuses. Neid lõpetatud paigaldajaid ega teste ei korrata.
- Uue diagnostika töövoo 25 sihitud offline-kontrolli läbisid: päringule eelnev vastupidav kavatsuskirje, üks päring, tõrgete käsitlus, lähteoleku muutus, praeguse raporti üleandmine ja vananenud viimase salvestuse märkimine.
- SQL-i kataloogipäringu, range vastuseparsimise ja lõpliku pakendi kontrolltõendid on uue paketi arenduse-alus.zip failis. Need on kohalikud sünteetilised kontrollid, mitte värske Maci ega pilve päring.
- Lugemispaketti pole kasutaja Macis veel käivitatud. Tehinguliigi uus rakendus, build, brauseri kasutustee, SQL, commit/push ja deployment on veel tegemata.

## Production / kasutajaliides

- e8235d6 on GitHubi main’is; täpne puu ja vanem vastavad kontrollitud r2 ulatusele. SQL-i kinnitatud readback on eraldi raportis, mitte deployment’ist järeldatud.
- Kasutaja 05.12 kell 18:03:56 kuvatõmmis näitab e8235d6 Ready / Production; GitHubi Vercel success viitab deployment’ile CJQakiUXRf8no5Dw64pzZW7UDTG7. Uut deploy’d ei käivitatud.
- Avalik kümne pildiga kasutustee on kasutaja poolt kinnitatud kiire. Piiratud konto päris HTTP-katset, sama CDN-kirje täpset aegumist ega 100 000 samaaegse kasutaja koormust ei ole selle vastuvõtuga tõendatud.

## Üks järgmine töö

Laadi alla ja paki Downloads-kaustas lahti selqiro-kuulutuse-tehinguliigi-eelkontroll-20261205.zip, seejärel käivita üks käsk: python3 -I -B "$HOME/Downloads/selqiro-kuulutuse-tehinguliigi-eelkontroll-20261205/kontrolli.py". Saada selle käivituse SAADA SEE FAIL real näidatud JSON. See kogub ühe READ ONLY / ROLLBACK päringuga vajaliku kataloogi, et järgmine kirjutav pakett saaks võrrelda tegelikku üle vaadatud lähteolekut. Raporti järel jätka sama tehinguliigi tervikliku teostusega; ära korda e8235d6 vastuvõttu ega käivita vanu r1/r2 paigaldajaid.

**Peatumisel:** Saada täpselt selle jooksu JSON ka osalise tulemuse või peatuse korral. Kui raportit ei loodud, saada PEATATUD-rida. Puuduvat kataloogi või uut lähteolekut ei arvata ära, piiranguid ei eemaldada ega päringut automaatselt korrata.

## Loe ainult vajalikku

- docs/continuity/CURRENT_STATE.json ja sellest genereeritud docs/99_V2_HANDOFF_NEXT_CHAT.md
- docs/continuity/HOSTED_PORTAL.md — käesoleva ainult lugemise eelkontrolli üks käsk
- docs/architecture/listing-offer-kind-preflight-20261205.md — valitud tehinguliigi leping ja tõendipiirid
- Uue paketi catalog-scope.json, inventory.sql, result_contract.py ja arenduse-alus.zip auditid
- docs/03_AI_RULES.md, docs/00_PROJECT_DNA.md ning ainult muudetavate moodulite arhitektuur

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab ja konto-pildi e8235d6 on oma tõendiulatuses vastu võetud. Järjekorras on üldkuulutuse ost/müük/rent/tasuta. Vana V1 testsisu kõrvaldamine vajab eraldi täpset ID-de ja ainuomaste failide loendit ning lõplikku kinnitust.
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

## Keskkond

- Maci raporti siht /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Järgmisel muutmisel kontrolli tegelik hetkeseis uuesti.
- Olemasolev Supabase API/võtmehoidla ühendus töötas r2 jooksus. Uusi ühendusi, CLI paigaldust või teenuse seadistust pole selle vastuvõtu jaoks vaja.
- Siinne vastuvõtt luges kasutaja raportit ja GitHubi. Konto-, sisu- ega Storage’i andmeid ei muudetud; ettevalmistatud vastuvõtudokumendid pole Macis veel rakendatud.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
