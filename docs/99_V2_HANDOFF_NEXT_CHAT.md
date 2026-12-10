<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — andmebaasiraport vastu võetud; ainult logide jätk ja UI kandidaat valmis

## Praegune checkpoint

Kasutaja diagnostika andmebaasiosa õnnestus: kaks pooleli hobusekatset, esimese foto seanss olemas, provider’i osi kontrollimisel 0. OSALINE tuli diagnostika logipäringust. Uus ainult logide jätkupakett kasutab sama kinnitatud raportit. Kahe samaaegse vormi UI-viga on parandatud ja lokaalselt kontrollitud draft PR-is #2; SOURCE saatmise põhjus ja edukas avaldamine on veel kinnitamata.

## Lähtekood ja tõendi piir

- **Maci ja main’i alus:** 10.12 kell 12:22 Tallinn raport kinnitab /Users/taivo/selqiro, main 46a5e53a4d56ce2026c765319263c3a54200f593, puu 49da3a5803a1bf5ed10477be743a90926369fdd8, puhta tööpuu/indexi ja 9 lähtefaili enne/pärast lugemist.
- **Vastu võetud raport:** 83101 baiti; SHA-256 6f81e3d281c057bcdd3bf36ba047ce4b5e0ca408b453bd425b1b374d5e2ae284. Täpne andmebaasitõend ja piirid: horse-source-diagnostic-accepted-20261210.json. Originaal jääb muutmata.
- **Uus logide pakett:** selqiro-pildilogide-jatk-20261210.zip; SHA-256 e4973244624d53155784bde22b620e1cacdf922876d156f631c50a576cbcb06c. Üks GET, 0 DB-päringut; vana paketti ei muudeta. Manifest ja kontrollid: horse-source-log-continuation-20261210.json.
- **UI ettevalmistus:** work/hobuse-taastamisvaade-20261210, commit 2ceaede10230ca5cf192f6c7d33708566d07b9d9, draft PR #2. Üks rakenduse komponent muutus; Macis/main’is rakendamata, Production kinnitamata. Seansi ja SQL-i kood säilivad.
- **Dokumentatsioon:** Aktiivne seis, sellest genereeritud üleandmine ja dev-log salvestuvad work/asukohaotsing-vastuvott-20261209 harus, draft PR #1. Eelmine seis säilib history/before-source-log-continuation-20261210/ all.

## Tegelik kohalik katse

- Logide jätku tegelik entry → eraldi worker → vastusevalidaator → raport läbis 8 sihitud testi / 10 stsenaariumi: üks GET, 0 DB, muutmata originaal, eraõigused, täpne uus koopia ning kordamise keeld. Mac/Git/Keychain/HTTPS piirid olid sünteetilised.
- Täpne vana päring ebaõnnestub sqlparser 0.64.0 ClickHouseDialect parseris; uus SELECT ja AST/SQL ring läbivad. 12 ClickHouse 25.8.2.1 / chdb 3.7.2 lepingu- ja andmetesti läbisid. Hosted parseri versiooni ega vana veateksti ei tuvastatud.
- UI fresh-mount regressioon ebaõnnestus vana allikaga teise avaldamisnupu tõttu. Parandus läbis 6 Chromiumi juhtu production-build’i CSS-iga ja 104 asjakohast varasemat testi; npm run build exit 0. Auth/API/lukuvõtmine olid sünteetilised; päris üleslaadimist ei tehtud.
- 14 uuritud Selqiro funktsiooni ja 10 Storage-policy määratlused kattuvad raportiga. Kohalik sünteetiline RLS-katse lubab SOURCE-i; writer-helper EXEC=false ei vaja selles definer-ahelas uut GRANT-i. Päris PUT-i kontekst on teadmata.

## Production / kasutajaliides

- Asukoha 46a5e53 Ready / Production ja varasema avaliku brauserikatse ulatus säilivad discovery-location-accepted-20261209.json-s. Selle sammu main’i/Productioni uuendust ei ole kinnitatud; kõrvalharu automaatse Preview olekut ei jälgitud.
- Kasutaja kaks hommikust hobusekatset on reportis leitud. Mõlema konto/identiteedi/käsu seosed sobivad; esimesel fotol avatud seanss, kuid provider’i osi ja objekte 0. Teisel fotol seanssi pole. See on 12:22 vaatlusseis, mitte algse PUT-i veavastus.
- DB HTTP 201 ja täielik 28133-baidine vastus on vastu võetud. Logide HTTP 200 / 74 baiti sisaldas query_error; selle vaba teksti vana validaator ei säilitanud. Andmebaasipäringut ei korrata.
- Taastatud hobutest/Tarbja ja uus ordinary/Türi vorm olid korraga nähtavad. UI paranduse tulemus on arendusharus; selle rakendumist kasutaja portaalis pole kinnitatud. Kaks foto kirjeldust ei tõenda üleslaadimist.
- Vaata toimingu andmeid kuvab sisestatud sisu, mitte veakoodi. Paneelist uusi pilte pole vaja. SOURCE HTTP põhjus ja tegelik avaldamine vajavad logitõendit ning sellele järgnevat sihitud parandust.

## Üks järgmine töö

Paki selqiro-pildilogide-jatk-20261210.zip Downloads-kaustas lahti ja käivita üks kord: python3 -I -B "$HOME/Downloads/selqiro-pildilogide-jatk-20261210/loe_logi.py". Saada selle jooksu SAADA SEE FAIL real näidatud JSON. Pakett loeb täpselt kinnitatud vana raportit ja teeb ühe logide GET-i; DB-d ei küsita uuesti ning pilti ega kuulutust ei korrata.

**Peatumisel:** Säilita pooleli mustand, brauseri taastamisandmed ja varasemad päevikud. Alumist tühja vormi ei kasutata hobusekuulutuse jätkamiseks. Vanu paigaldajaid ega edukat DB-päringut ei korrata. OSALISE korral saada sama jooksu uus raport; kui seda ei loodud, saada STOP-rida. Ilma päris HTTP tõendita ei nimetata RLS-i/CORS-i/allkirja põhjuseks ega laiendata õigusi.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks ainult logide jätkamise käsk.
- docs/continuity/horse-source-log-continuation-20261210.json — paketi räsid, vastuvõtt, UI haru ja kontrollide piir.
- docs/continuity/horse-source-diagnostic-accepted-20261210.json — kasutaja õnnestunud DB-osa ja osalise logilugemise tõend.
- docs/architecture/horse-source-log-continuation-20261210.md — parseri parandus, õiguste audit ja lahendamata SOURCE-põhjus.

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

- Maci kinnitatud siht /Users/taivo/selqiro, main 46a5e53. Uus pakett kontrollib sama sihi värskelt ja kasutab muutmata olemasolevat Keychain-moodulit. Kirjutatakse ainult uus privaatne diagnostikapäevik ja raport.
- Production https://selqiro.vercel.app. Supabase vyjletlmwoiwxsnsunlm. Uus üks GET on seotud raporti kahe katsetunnusega ning 10.12 kell 09–11 Eesti aja SOURCE PUT/OPTIONS sündmustega; kõige rohkem 100 rida ja kärpimise tunnus.
- Eelmine privaatne run-ba72775320365845abe4ad970fef8155/report.json peab säilima. Uus käivitus ei vali uusimat vana faili, ei loe DB-d, ei saada pilti ega loo uut katset. Tühjast logivastusest ei järeldu saatmise puudumist.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
