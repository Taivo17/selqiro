<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 10.12.2026 Europe/Tallinn — SOURCE 403 põhjus korratud; pildisaatmise ja taastamisvaate parandus ette valmistatud

## Praegune checkpoint

Kaks SOURCE PUT-i said 403 AccessDenied. V1 sulgemise järel alles jäänud kaks Storage sõnumipiltide policy’t viitavad õigusteta conversation_participants tabelile; täpne kohalik kordus tekitab sama õigusevea. Ette valmistatud parandus eemaldab ainult need kaks policy’t ja korrastab hobusekatse taastamisvaate. Maci/SQL/commit-push/Productioni rakendamine ning kasutaja piltidega avaldamine on veel kinnitamata.

## Lähtekood ja tõendi piir

- **Dokumentatsioon:** See seis, genereeritud üleandmine ja dev-log liidetakse sama paranduse lähtekoodiga. Varasem aktiivne seis säilib history/before-source-storage-repair-20261210/ all. Eelnevate draft PR-ide sisu on kandideeriva paranduse osa; main ja Production jäävad enne Maci käivituse tulemust eraldi tõendipiiriks.
- **Maci ja main’i alus:** 10.12 kell 12:56 Tallinn logiraport kinnitab /Users/taivo/selqiro, main 46a5e53a4d56ce2026c765319263c3a54200f593, puu 49da3a5803a1bf5ed10477be743a90926369fdd8, puhta tööpuu/indexi ja lähtepin’id enne/pärast. Uus paigaldaja võrdleb enne kirjutusi kogu 3431-faililist baasi ja kinnitatud remote’i.
- **Rakenduse kandidaat:** Varem draft PR #2 jaoks kontrollitud sama ListingCreateIdentityForm.tsx SHA e2ee3877279b3395aa5fdecd69283780f81f903e025b2d89176dafb97f9de576. Taastatud hobusetoiming hoiab tööala; teist tühja vormi ei aktiveerita. Seansi ja saatmisprotokolli kood ei muutu.
- **Uus paigaldaja:** selqiro-pildisaatmise-parandus-20261210.zip. Uus räsikaitsega väljastus; vana diagnostika ja varasemad paigalduspakid jäävad muutmata. Paigaldaja teeb sihitud kontrolli, värske build’i, ühe piiratud SQL-muudatuse, eraldi readback’i ja seejärel commit/push’i.
- **Vastu võetud logitõend:** 38573 baiti, SHA-256 f8ca915566c9ac984255b666a2d6c10243fe25e33741f831df73c331214492d8. Kaks PUT403/AccessDenied; Content-Length kattub ning allkirjaaken kehtis saatmisel. Üks logide GET, 0 korduvat diagnostika DB-päringut. horse-source-logs-accepted-20261210.json.
- **Vea ja paranduse tõend:** supabase/repairs/20261210_legacy_storage_policy/ sisaldab täpselt seotud preflight/apply/verify SQL-i, kviitungivalidaatorit ja katseid. Vana helper-EXEC=false oletus ei olnud põhjus. Täis-Storage-policy audit leidis kahe ajaloolise reegli otsese V1 tabelisõltuvuse.

## Tegelik kohalik katse

- Kõigi 26 Storage policy avaldised, rollid, käsud ja permissive-lipud kattuvad kasutaja raportiga. 21 PostgreSQL-regressioonijuhtu läbisid: revocation tekitab cp42501 ka SOURCE-is; mõlema vana policy eemaldamine taastab INSERT/UPSERT/SELECT, vana sõnumi ligipääs ja SOURCE oma keeld jäävad suletuks.
- Tegelike preflight/apply/verify SQL-ide 18 sihitud juhtu ja 3 kviitungilepingu testi läbisid. Ainult kaks DROP-i; osaline seis, policy/õiguse/rolli/helperi/projekti muutus ning tõrked mõlema DROP-i järel on kaetud. Kohalik PGlite PostgreSQL 17.5, sünteetilised read/helperid; pilve ei kirjutatud.
- Muutmata rakenduse kandidaat läbis varem 6 Chromiumi juhtu production-build’i CSS-iga, 104 asjakohast varasemat testi ja npm run build exit 0. Samade baitide laiu kontrolle siin ei korrata. Maci paigaldaja kontrollib uut tööpuud ja koostab portaali värskelt.
- Seitse uut taastamiskatset läbisid: vana dispatched SOURCE + 0 parts jätkamine ei saada uut PUT-i. Kinnitamata cancel säilitab päeviku. Olemasoleva mustandi owner-edit kasutab sama kuulutuse ID-d ja eeltäidetud sisu; kahe foto sünteetiline avaldamine läbis. Päris üleslaadimine jääb kasutaja kontrolliks.
- Uue paigaldaja sihitud kontrollid katavad ühe SQL-saatmise, kadunud vastuse järel ainult lugemise, source/indexi muutuse, parent-lock’i, püsiva kirjutusmärgi ja täpse privaatse raporti üleandmise. Lõpliku pakendi kontrolli tõend on paketi proof-kaustas.

## Production / kasutajaliides

- Asukohaotsingu 46a5e53 Ready/Production on varasema tõendiulatuses vastu võetud. Uut pildisaatmise parandust ei loeta Macis, andmebaasis ega Productionis rakendatuks enne uut raportit ja matching deployment’i.
- Kasutaja kaks hommikust hobusekatset jäid avatud seansiga; kontrollimise hetkel oli esimesel fotol provider’i osi/objekte 0. Õige byte-mahu ja kehtiva allkirjaga esialgne PUT sai mõlemas 403. Teksti salvestumine mustandisse ei tähenda foto salvestumist.
- Taastatud hobutest/Tarbja kõrvale ilmunud ordinary/Türi vorm on eraldi UI-viga. Valmis kandidaat peidab ja keelab konkureeriva vormi ning selle fototöö kuni taastatud toimingu lõpetamiseni.
- Vana dispatched=true katse jääb ka SQL-paranduse järel verify-only rajale. Selle lõpetamiseks kinnita Katkesta toiming, siis kasuta Minu ala olemasoleva Mustandi Muuda-vaadet, Lisa fotosid ja Avalda kuulutus. Sama serveririda ja tekst säilivad; uut tühja koopiat ei täideta.
- Vaata toimingu andmeid kuvab sisestatud sisu, mitte veakoodi. Paneelist rohkem kuvatõmmiseid ega varem õnnestunud diagnostika kordamist pole vaja.

## Üks järgmine töö

Paki selqiro-pildisaatmise-parandus-20261210.zip Downloads-kaustas lahti ja käivita: python3 -I -B "$HOME/Downloads/selqiro-pildisaatmise-parandus-20261210/uuenda.py" --publish. Saada selle jooksu SAADA SEE FAIL real näidatud JSON. Pärast VALMIS ja uue commit’i Ready/Production kinnitust katkesta vana pooleli toiming; oota kinnitust ning avalda sama Minu ala mustand Muuda-vaate kaudu koos uuesti valitud fotodega.

**Peatumisel:** STOP-i korral saada täpselt sama jooksu uus raport; ära käivita vana parandajat ega korda kirjutust. Kui raportit ei loodud, saada STOP-rida. Säilita serverimustandid, brauseri taastamisandmed ja varasemad päevikud. Kinnitamata katkestamist ei käsitleta lõpetamisena. Uue tühja vormi täitmist ega brauseri andmete kustutamist ei kasutata taastamisena.

## Loe ainult vajalikku

- docs/continuity/HOSTED_PORTAL.md — üks paigalduskäsk ja olemasoleva mustandi lõpetamine.
- docs/architecture/source-storage-policy-repair-20261210.md — kinnitatud põhjus, SQL/appi ulatus, allikad ja tõendipiir.
- docs/continuity/horse-source-logs-accepted-20261210.json — päris kahe SOURCE PUT-i vastus ja Maci alus.
- supabase/repairs/20261210_legacy_storage_policy/README.md — täpne kataloogileping ning SQL-i kontrollid.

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

- Kinnitatud siht /Users/taivo/selqiro, main 46a5e53 ja https://github.com/Taivo17/selqiro.git. Maci lähte- ja indeksiseis kontrollitakse enne kirjutusi ning välissamme; kasutaja muudatuse korral peatatakse.
- Olemasolev Supabase vyjletlmwoiwxsnsunlm ja Production https://selqiro.vercel.app. Uusi teenuseid, kontosid, ühendusi ega sõltuvusi ei paigaldata; senine Keychain-moodul säilib muutmata.
- Uus paigalduspäevik asub eraldi v2-source-repair-20261210 juures. Iga käivitus annab täpse privaatse unikaalse Downloads JSON-i ja bounded Finder-valiku. Varasemaid diagnostic.lock/update.lock päevi ega raporteid ümber ei kirjutata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
