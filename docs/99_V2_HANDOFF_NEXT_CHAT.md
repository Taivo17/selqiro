<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — uute kuulutuste lisamine vastu võetud; olemasoleva mustandi fotovaliku kontrollitud lähtekoodiparandus valmis

## Praegune checkpoint

c3185be Ready / Production ja uue pildiga hobusekuulutuse lisamine arvutis ning telefonis on vastu võetud. Olemasoleva mustandi foto kadumise põhjus on failivaliku ja fookusel omaniku kontrolli võistlus. Nelja väikese rakendusfaili parandus, üheksa Node-kontrolli, üheksa tegelike komponentide brauserijuhtu ja värske build on ette valmistatud ning läbitud; uus parandus vajab veel Maci paigaldust ja olemasoleva mustandi tegelikku kasutust.

## Lähtekood ja tõendi piir

- **Dokumentatsioon:** Eelmised CURRENT_STATE, genereeritud üleandmine ja HOSTED_PORTAL säilivad bait-baidilt history/before-draft-photo-selection-20261210-c3185be/ all. Eelmise 7 testi ulatus on vastuvõtuaktis täpsustatud: galerii ja owner-context olid seal asendatud, päris failivalikut ei kontrollitud.
- **Mustandi fotovalik:** Päris failisisendi change kopeerib FileListi ja tühjendab sisendi kohe. Autoriseeritud avamise valik ootab mälus sama omaniku ajutise kontrolli lõppu ning lisandub viimasesse sama mustandi galeriisse. Kasutaja, identiteedi, pakkumise, hetktõmmise või seansi muutus ja selge reload tühistavad valiku. Native cancel puhastab valiku; avaldamise ready/serverikontroll säilib. Täpne arhitektuur: docs/architecture/horse-draft-photo-selection-20261210.md.
- **SQL-paranduse vastuvõtt:** Eelmise paketi üks apply eemaldas kaks ettenähtud vana Storage-policy’t. Eraldi readback kinnitas tulemuse ja säiliva õiguste lepingu. Seda SQL-i, diagnostikat, ühendamist ega eelmist paigaldajat ei korrata. Täpne audit on source-repair-accepted-20261210.json.
- **Uus paigaldaja:** Eraldi selqiro-mustandi-fotovalik-20261210.zip kasutab täpset 3492-failist c3185be alust, privaatset varukoopiat, üheksat sihitud Node-testi, genereeritud üleandmise kontrolli ning värsket build’i enne commit/push’i. Ainult lähtekoodi väljastus; SQL/Storage/Keychain/teenuse-API päringumooduleid pole. Maci lõppseis ja deployment ei ole ettevalmistuse tõend.
- **Vastu võetud alus:** Maci paigaldusraport lõppes 10.12 kell 14:04:39 Tallinn: main c3185be59e7412f9a22fdc799690d419ee6bb77c, tree 06df3c126d50fd22163a07718a68e7faf4a28aff, puhas tööpuu/index ja kinnitatud push. Raporti SHA-256 4296b3ad4058d71afdfe3916b222a131eb0fd40e17641085d34c03fb7a534693. Samad main ja tree loeti ka hoidlast eraldi üle.

## Tegelik kohalik katse

- Varasema c3185be Maci 9 + 7 testi, handoff ja build on oma algses ulatuses vastu võetud. Vana galerii-stub/direct-onChange ei tõendanud päris failivalikut; seda tõendipiiri ei laiendata.
- Uus baseline kordas vana koodiga focus → change → owner-read vea: pärast valmisoleku taastumist 0 fotot. Parandatud tegelikud komponendid läbisid Chromiumis 9/9 juhtu koos kohaliku dekodeeritud eelvaate, sama faili retry, cancel, omaniku/seansi vahetuse ja kümne foto piiriga. Auth/DB lugemised ja väljuv HTTP on sünteetilised; kasutaja Maci native dialoogi ega telefoni mustandi teed see ei tõenda.
- Sihitud valikukontrolleri Node 9/9 PASS; värske Next 16.4.6 build, TypeScript ja kõik 68 ettenähtud route-artifacti PASS. Rakenduse sisendräsid jäid build’i ajal samaks. Pärast build’i läbis sama kood üheksa brauserijuhtu selle uue build’i CSS-iga. Tõendid: tests/horse-draft-photos/proof/.
- Paigaldaja kaheksa isoleeritud kontrolli katavad täpse lähtepuu, kasutaja muudatuste säilitamise, vale HEAD/remote/indexi, võõra SQL-jätkuseisu keelu, commit’i/jätkamise ja privaatse täpse raporti. Git-push, Maci protsessid ja rakenduse build on nendes paigaldaja kontrollides sünteetilised. Lõpppaketi kontrolli väljastusakt on ZIP-i kõrval; see ei asenda päris Maci raportit.

## Production / kasutajaliides

- Kasutaja 14:06 Tallinn kuvatõmmis näitab main c3185be Ready 55s / Production. Paigaldusraport ise jättis Verceli kontrollimata; kuvatõmmis on eraldi kinnitus.
- Kasutaja kinnitas lisamisvormi kaudu avaldamist arvutis ja telefonis. 14:16–14:19 kuvatõmmistel on õnnestumise teade ja avalikud pildiga hobusekuulutused, sh Jaani Pood telefoni katse.
- Olemasoleva mustandi Muuda-vaate Lisa fotosid avas arvutis failivalija, kuid valik ei ilmunud. Uus kohalik parandus ja testid on valmis; Maci rakendamine, uus main commit/push, matching Ready / Production ja sama mustandi tegelik foto/avaldamise tulemus on veel kinnitamata. Telefoni sama muutmistee on proovimata.
- Edukaid uusi kuulutusi, mustandeid, brauseri taastamisandmeid ja varasemaid päevikuid säilitatakse. Kasutajalt ei küsita uuesti Vaata toimingu andmeid ega vana diagnostika kordamist.

## Üks järgmine töö

Laadi alla selqiro-mustandi-fotovalik-20261210.zip, paki Downloads-kaustas lahti ja käivita HOSTED_PORTAL.md üks uuenda.py --publish käsk. Saada selle jooksu SAADA SEE FAIL JSON. Uue commit’i Ready / Production järel värskenda lehte ning jätka sama olemasolevat hobusemustandit Minu ala → Muuda → Lisa fotosid; kinnita, et eelvaade ja loendur ilmuvad ning sama mustand avaldub. Uue kuulutuse juba õnnestunud katseid ei korrata.

**Peatumisel:** STOP-i korral saada täpselt sama jooksu uus raport; kui seda ei loodud, saada STOP-rida. Säilita olemasolevad mustandid, brauseri andmed ja päevikud. Kinnitamata vana toimingu katkestamist ei loeta lõpetamiseks. Uut tühja kuulutust ei kasutata olemasoleva mustandi taastamisena.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — käesoleva etapi üks käsk ja olemasoleva mustandi kontroll.
- docs/continuity/source-repair-accepted-20261210.json — eelmise paigalduse, SQL-i, Giti ja kasutajatestide tõendipiirid.
- docs/architecture/horse-draft-photo-selection-20261210.md ning tests/horse-draft-photos/ — paranduse leping ja täpsed kohalikud tõendid.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- 09.12.2026 kasutaja otsus: V1 esimese versiooni säilitamine pole vajalik. Kõik senised sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole enam nõue. See asendab varasema testisisu säilitamise ja kustutusele lisakinnituse nõude. V2 tööks vajalikud kontod, Auth, identiteedid ning jagatud teenused säilivad; vastu võetud V1 sulgemine ei tühjendanud andmebaasi. Konto sulgemise/taastamise iseteenindus jääb eraldi tööks.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise, CDN 3631bab, konto-pildi e8235d6, tehinguliigi 8cdde3f ja asukoha cc245b6 on oma tõendiulatuses vastu võetud. Valuuta/seisukorra 9f6733a paigaldus on raporti ja matching Ready / Production tõendiga vastu võetud. Testisisu säilitamise osas kehtib 09.12.2026 uus kasutaja otsus.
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
- V1 kasutajaliidese teede sulgemine on 88f5518 alusel vastu võetud. V2 kasutuses olevaid jagatud API-sid ja andmebaasifunktsioone ei eemaldata nime v1 järgi. Vana UI sulgemine ja vana brauseri otsene andmebaasi/Storage ligipääs on eraldi kontrollid. Uut mitme liikme ettevõttekonto süsteemi ei lisata.
- V2 tehinguliigi leping jääb samaks. Kuus uut kinnisvara seisukorda on eraldi kanoonilised property_* väärtused, mitte kasutatud/uus ümbertõlgendus. Maa uus sisend võib condition=null; vanu ridu ja avaldamispäevikuid ei kirjutata ümber. Mustandi valuutamälu pole serverihinna ega eelistuse uus allikas.
- Kasutaja toetab valikulist püsivat tutvustust ja piltidega teateid, uusim ees ning vanemad piiratud lehekülgedena. Tootenäidiste ümberkorraldus, Uudised, reklaamid, tasuline esiletõstmine, konto sulgemine ja maksed on edasine töö; enne lõpetatakse töökindlus ja asukohaotsing.
- Kasutaja nõustus otsingukeskse avalehega ning valikutega Kuulutused/Teenused/Töö. Esiletõstetud pakkumine võib olla eraldi alal, kuid jääb ka üldisesse otsingusse oma filtrite ja loomuliku järjestuse järgi, ühe korra koos eristuva tausta/märgisega. Salvestatud otsing on hilisem töö.
- Kinnitatud punktita pakkumised jäävad riigivaates leitavaks; neil pole lähedusvaates väljamõeldud kaugust. Olemasoleva kontrollitud seose projitseerimine ei ole vana asukohateksti automaatne geokodeerimine.
- Otsingupunkt on valitud asula/piirkonna avalik punkt. Sirgjooneline ligikaudne kaugus ei ole teekaugus ega teenuse osutamise lubadus. Suurriigi otsingul puudub kunstlik väike maksimumraadius; andmekatvus sõltub pakkuja kohtadest ja pakkumiste kinnitatud asukohtadest.
- Avalehe ümberkujundus, Uudised, piltidega teated, tutvustus, esiletõstmine, reklaamid, maksed, konto sulgemine ja salvestatud otsing jäävad järgmisteks eraldi töödeks.

## Keskkond

- Kinnitatud siht /Users/taivo/selqiro, main c3185be ja https://github.com/Taivo17/selqiro.git. Enne Maci kirjutusi kontrollitakse kogu lähtepuud/indexit, haru, HEAD-i ja remote’i. Kasutaja muudatuse korral peatatakse.
- Olemasolev Production https://selqiro.vercel.app. Teenuseid, kontosid, ühendusi ja sõltuvusi ei lisata. Uus parandaja kasutab ainult lähtekoodi, kohalikke kontrolle ning hoidla olemasolevat Giti autentimist.
- Uus paigalduspäevik asub eraldi v2-draft-photos-20261210 juures. Iga jooks väljastab täpse privaatse unikaalse Downloads JSON-i ja bounded Finder-valiku. Eelmised väljastused ja raportid säilivad.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
