<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 01.12.2026 Europe/Tallinn — ASUKOHT-2 Maci allikad ja build säilinud; eelseisu võrdluse parandus ning jätkamispakett ette valmistatud

## Praegune checkpoint

Ettevõtte aadressipunkt ja selgem valimine/salvestamine on tootmises vastu võetud commitis 9b338fa. ASUKOHT-2 114 faili paigaldati Macis ning 555 sihitud kontrolli, üleandmine ja värske build läbisid; andmebaasi eelseisukontroll peatus enne muudatust ja commit/push-i. 01.12 kell 12.03 tehtud piiratud lugemiskontroll tuvastas testbaasist pärinenud ootusvea: kuulutuse ID identity-omadus ja neli päästiku erinevust. Eraldi jätkamispakett parandab ainult selle täpselt läbi vaadatud võrdlusaluse ning dokumentatsiooni, kasutab muutmata rakenduse varasemaid tõendeid ja jätkab ühest SQL rakendamisest. Uus käik ja tootmise vastuvõtt on veel ootel. Konto kustutamise tervik jääb pausile.

## Lähtekood ja tõendi piir

- **Vastu võetud alus:** 9b338fa7bf1a8c72732a68cc91591872dd84a640; puu e250c191270a6a0ea8388928bf5e0bb56f6ea6c8; 2573 faili. Git https://github.com/Taivo17/selqiro.git, main. 01.12 kell 12.03 Maci diagnostika värsked haru/HEAD-i/indexi/remote’i kontrollid vastasid sellele alusele; tööpuus on ASUKOHT-2 114 paigaldatud faili, commit/push tegemata.
- **Aadressivaliku vastuvõtt:** 30.11 Maci raport selqiro-aadressivaliku-selgitus-20261130-raport-20261130-121457-cb0929c80d37.json, 1178630 baiti, SHA256 1bb499756e47cc7d47a0bbe938a0c465b0d7eec1f827aafdcf36e3c562bb05d6: complete, build/handoff passed, push verified. Kasutaja kinnitas uue aadressi salvestamist; sama commit Ready / Production ning uus avalik marker on piltidel. Täpsed tõendid: ADDRESS_PICKER_ACCEPTANCE_20261130.json.
- **ASUKOHT-2 teostus:** Ühine linn/piirkond ja pakkumise liigile/omanikule seotud tõend, ühe korra eeltäide, muutumatu käsuseos ning eraldi pakkumise praegune koht. Uus privaatne SQL lisab seose senise salvestuse/avaldamise samasse tehingusse. Vanad kviitungid ja pildiprotokollid säilivad. Täpsem leping: docs/architecture/offer-location-v1-20261130.md.
- **Maci peatumine:** 01.12 kell 11.22 raport selqiro-pakkumiste-asukoht-20261130-raport-20261201-112226-0346ebc1b5ef.json, SHA256 35b7619d5e8aae78ade7b6737d2006427db85e2f7c6ae05b66b9b9f5547e520f: 114 faili paigaldatud, tests/handoff/build passed, database_apply_count 0, commit null, push not_run. CLI peatus lugemiskontrollil. stopped_at=build oli viimase etapi silt, mitte build’i viga; algse CLI toorvea sisu raport ei talletanud.
- **Tegelik eelseis:** 01.12 kell 12.03.30–12.03.52 diagnostikaraport selqiro-pakkumiste-asukoha-kontroll-20261201-raport-20261201-120352-a058af6d628a.json, 1400195 baiti, SHA256 d8bbece0ef34a80306a456b03325887e1e2543ae81277b51b5a5935cdd61b2f6. Kaks ainult metaandmete lugemist; õigused ning profiili/aadressi/töö lepingud sobivad. Uut asukohaskeemi ega seitset avalikku funktsiooni veel pole. Kuulutuse/teenuse lepingus on 53 muutmata funktsiooni, 36 veergu, 10 unikaalsuspiiri ja 15 tegelikku päästikut. Algse 12 päästikuga testkirjelduse võrdlusalus ei sobinud.
- **Paranduse piir:** public.listings.id identity on d; testpäästiku fixture_price_guard asemel on tegelik trg_listing_price_guard_v2 ning lisaks kolm varem säilinud päästikut: final_attempt_no_truncate, trg_listing_price_truncate_guard_v2, trg_update_listing_search_vector. Kõik muud metaandmed jäävad samaks; erinevused on kontrollitud säilinud lähteversiooniga. Parandatud kuulutuse/teenuse räsi 07280b2334a099e830e5ebeb305fe28ce567e530a274a5cfa9948e338e2df060; koondeelseis d726340e836f76e51ef6675aee50e67eebce66cd829206e3efa40d5049dc4a49. Kontrolli ei muudeta lubavamaks.
- **Uus jätkamispakett:** selqiro-pakkumiste-asukoha-jatk-20261201.zip; üks uus jatka.py --publish käik. Muutuvad ainult varasema 114 faili ulatusse kuuluvad SQL-i võrdlus-/koostefailid ja dokumendid. Rakenduse, testide, muutust rakendavate nelja SQL-osa, changes.sql-i ning uue 17 funktsiooni / 6 tabeli / 7 päästiku lepingu baidid säilivad. Kavandatud commit: Copy confirmed profile location into new offer drafts. Vanad paketid ja päevikud jäävad muutmata.

## Tegelik kohalik katse

- 01.12 Maci tegelik käik: 555/555 sihitud rakenduskontrolli, üleandmise kooskõla ja värske Next.js 16.4.6 build läbisid. 12.03 diagnostika kinnitas samad 114 lähtefaili, kogu algse indexi, sõltuvused, kolm läbinud kontrolli logi ja 14 build’i faili; neid teste ega build’i ei korratud.
- Jätkamine kontrollib neid tõendeid uuesti failiräside kaudu ja kordab ainult muudetud üleandmise kooskõla kontrolli. Vana tests/handoff/build tõend jääb algse käigu külge; uus handoff-kontroll ja eelseisu paranduse tõend on raportis eraldi. Parandatud SQL-ümbris erineb algsest ainult täpselt tuletatud eelseisu räsi võrra.
- 49/49 PostgreSQL 17.6 kontrollrühma: tavakuulutus 11, teenus 16, töö 10 ja paigaldusümbris 12. Lisaks 6/6 range SQL-kinnituse parseri rühma. Kontrollitud on seose atomaarne lisamine, vanade kviitungite säilimine, aegumine, kordus, konto/profiili õigused, privaatsed ACL-id, vana asukohamuudatuse kehtetuks muutmine, rollback ja kadunud pärast-COMMIT kinnitus.
- 10/10 tavakuulutuse ja ühise valija Chromiumi kasutusjuhtu ning 7/7 töövormi/React StrictMode’i juhtu läbisid. Kontrolliti hilinenud algväärtust, käsitsi valikut/tühjendust, riigi ja profiili vahetust, taastatud mustandit ning konteksti uuesti kinnitamist. Töölaua ja 390px mobiili vaated on kontrollitud; välised kontod/päringud olid sünteetilised.
- Brauseri ja andmebaasi katsed ei tõenda päris Geoapify päringut ega tootmise kasutusteed. SQL-ümbrise katse asendas ainult vana eelseisu projektsiooni mälus; muutmata tootmispäring lükkas puuduliku katsebaasi tagasi. Native katsed olid järjestikused; samaaegse tootmiskoormuse testi ei väideta. Sõltumatu serveri/SQL-i/lukujärjekorra ja paigaldusümbrise ülevaatus ei leidnud blokeerivat viga.
- Esimesed koondkatsed säilitati. Kahe vana testifaili suletud importide fixture’id kohandati uute moodulitega; üks juba alusversiooniga vastuolus hobuse UI eeldus seoti olemasoleva avaldamisnupuga. Rakenduse ega hobuse töövoogu selleks ei muudetud. Vana üldine service-ui testikomplekt jäeti sihitud paigaldusväravast välja: 8 viga puudutasid baiditi muutmata vaaturi, aktiivsusaja ja sõnumilingi vananenud fixture’e; täpne võrdlus on paketi tõendites. Muudetud teenuse toimetaja, sessiooni, transpordi ja fotovaliku katsed läbisid.
- Algse eraldatud metaandmete katse 12 päästiku ja tavalise bigint-ID kirjeldus oli puudulik tootmise võrdlusalus. 01.12 parandus seob tegeliku piiratud kataloogivaatluse säilinud lähtekoodiga. Algset 49 rühma tulemust ei nimetata parandatud võrdlusaluse värskeks PostgreSQL-katseks; uue paketi tõendid näitavad eraldi, mida paranduse ettevalmistamisel kontrolliti.

## Production / kasutajaliides

- Viimane vastu võetud tootmise commit on 9b338fa7bf1a8c72732a68cc91591872dd84a640: Clarify business address map selection and save steps. Maci raport kinnitab build’i/push-i ja kasutaja pilt sama Ready / Production olekut.
- Kasutaja kinnitas uue aadressi valimist/salvestamist ning uut punkti avalikul profiilil. ASUKOHT-1/1B/1C on vastu võetud. Peidetud asukoha uut tootmiskatset nendest piltidest ei tuletata.
- ASUKOHT-2 on Macis paigaldatud ja rakenduskontrollid/build läbinud, kuid muutus ei ole veel tootmisse avaldatud. Andmebaasi kirjutusi oli 0, commit/push not_run. 01.12 diagnostika tegi ainult kaks metaandmete lugemist; lähtekood, index, build ja vanad raportid säilisid.
- Jätkamispaketi käik, üks SQL rakendamine koos päris pärast-COMMIT kinnituse ja sõltumatu järelkontrolliga, uus commit/push, sama Verceli versioon ning kolme vormi tegelik vastuvõtt vajavad uut raportit. Olemuselt sama 114-failine muudatus jätkub; uut lähtepaigaldust ei alustata.

## Üks järgmine töö

Paki uus selqiro-pakkumiste-asukoha-jatk-20261201.zip Downloads-kausta ja käivita üks kord: python3 -I -B "$HOME/Downloads/selqiro-pakkumiste-asukoha-jatk-20261201/jatka.py" --publish . Saada real SAADA SEE FAIL näidatud uus JSON-raport. Ära korda vana uuendajat ega diagnostikat. Pärast kinnitatud commit/push-i kontrolli sama commit’i Verceli Ready / Production olekut ning jätka kolme vormi tegeliku vastuvõtuga juhises OFFER_LOCATION_INSTALL_20261130.et.md.

**Peatumisel:** Jätka ASUKOHT-2 piires. Peatumisel saada sama käigu täpne raport; kui seda ei loodud, saada PEATATUD-rida. Uus jätk on ühe käiguga: säilinud raporti korral automaatset kordust ei tehta. SQL-i kadunud pärast-COMMIT kinnitus ei luba uut kirjutust ega commit/push-i. Säilita lähtekood, index, kõik varasemad päevikud ja täpsed Downloads-raportid; need on jätkamise tõendid. Lähedusotsing, ajutine teenusekoht ja konto kustutamine jäävad järjekorda.

## Loe ainult vajalikku

- docs/continuity/OFFER_LOCATION_INSTALL_20261130.et.md ja HOSTED_PORTAL.md — praegune üks paigalduskäsk ning tegelik vastuvõtt.
- docs/architecture/offer-location-v1-20261130.md ja supabase/releases/offer-location-v1/README.md — uus andmeleping, mustandi elutsükkel ja tõendipiir.
- docs/architecture/location-country-20261127.md ning profiili/aadressipunkti arhitektuur — säilivad riigi, privaatsuse ja tööjärje otsused. ADDRESS_PICKER_ACCEPTANCE_20261130.json — lõpetatud eelnev vastuvõtt.
- docs/architecture/account-deletion-status-20261127.et.md ja sama JSON — konto pooleliolev tervik; followed-news-grouping-20261124.md — hilisem Uudiste töö.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C, sealhulgas ettevõtte aadressipunkt ja selle valiku selgitus, on vastu võetud. Aktiivne töö on ASUKOHT-2 paigaldus ja vastuvõtt. Konto sulgemine, Uudised, esiletõstmine ja reklaamid on pausil säilinud tööjärjes. Reklaamija ei ole kolmas kontotüüp.
- Uudised koondab ainult kasutaja valitud jälgitavate poodide/profiilide sisu. Eraisiku ja ettevõtte tavapärane osalemine säilib. Uue kuulutuse avaldamist, olemasoleva muutmist/pikendamist ja eraldi teadet ei käsitleta automaatselt ühe ja sama uue sündmusena.
- Uudiste lahendus peab olema serveris piiratud ja indekseeritud lehekülgedega. Kogu jälgimisnimekirja või kogu voo brauserisse laadimine ei ole uue V2 lahenduse alus. Suurt samaaegsust ei loeta tõendatuks väikese kasutustee ega ühe kliendi sünteetilise katse põhjal.
- Uudiste 4 eelvaadet ja pakutud 7 päeva algvaade on teostusettepanekud. Vanemad perioodid jäävad kättesaadavaks. Nelja eelvaate nägemine ei märgi kõiki teisi kuulutusi loetuks; suur lisamiskogus ei tõrju poe eraldi teadet välja. Näidiskujunduses olevad poed, hinnad ja kogused on kujuteldavad.
- Fotobaitide välissalvestus ja andmebaasi tehing ei ole ühine tehing. Uus valmisoleku ja sõnumisse kinnitamise kontroll tõkestab hilinenud omaksvõtu; poolelioleva välise kirjutuse lõppu ega vana avaliku faili URL-i kohest kadumist sellega ei lubata. Koristamise ja lõppkustutamise töö jääb eraldi.
- Pakkumislink lisatakse ühe teadliku kontaktiavamise kohta järgmisele sõnumile, mitte ainult üks kord kogu vestluse ajal. Sama pakkumise hilisem uus avamine võib selle uuesti lisada. Kaardi automaatne lisamine igale sõnumile ja eraldi Lisa link uuesti tegevus ei kuulu kokkulepitud lahendusse. Kasutaja võib enne saatmist ootel kaardi eemaldada. Vestluse päises on viimati tegelikult jagatud pakkumise nimi ja klõpsatav link; saatmata või eemaldatud kaart päist ei muuda. Sama käitumine kehtib tavakuulutusele, hobusekuulutusele, teenusele ja tööle.
- Töökuulutuse konto kontroll ei aktiveeri sulgemist. Tulevane sulgemine teeb Auth/konto-oleku ülemineku ja COMMIT enne profiili/sisu lukkude võtmist eraldi tehingus; vastupidist lukujärjekorda ei lisata.
- Valitud riik on range otsingupiir; keskpunkt peab kuuluma samasse riiki. Kõik sobivuse/nähtavuse filtrid rakenduvad enne serveri kaugusjärjestust ja lehekülge. Tühi tulemus ei laienda otsingut naaberriiki. Ülemaailmne režiim on hilisem töö.
- Eraisiku avalik koht ja kaugus lähtuvad asula/piirkonna punktist. Täpne koht on ainult ettevõttele teadlikul valikul. Teenindusala, teenuse ajutine koht, tegelik töökoht ja kauba kättesaamise koht on eraldi tähendused; puuduvat punkti ei asendata salaja profiili või (0,0) punktiga.
- Vanade pakkumiste asukohti ei geokodeerita, täideta ega teisendata automaatselt. Need säilivad detailis ja senistes vaadetes; uude lähedusotsingusse ei anta neile väljamõeldud kaugust. Profiili uus põhiasukoht ei liiguta olemasolevaid pakkumisi.
- Otsingukoht ei muuda profiili põhiasukohta. Eeltäide on ainult aktiivse profiili puutumata uue mustandi ühekordne koopia; käsitsi valik, taastatud mustand ja pooleliolev avaldamiskäsk on ülimuslikud. Hobuste senine turupiirang säilib.
- Ajutine teenusekoht on hilisem eraldi etapp: üks käsitsi asukoht, algus/lõpp, aegumine ja tühistamine. See ei ole GPS-jälgimine, saadavuse garantii ega teenuse avaldamise pikendamine. Vana sisuhetktõmmise kviitungeid ei muudeta.

## Keskkond

- Kasutaja Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Viimane tegelik Maci ja kaug-Giti vaatlus on diagnostikast 01.12 kell 12.03.52 Europe/Tallinn: HEAD 9b338fa, 114 paigaldatud faili, index muutmata, commit/push tegemata. Jätk kontrollib päris seisu enne iga kirjutusetappi.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ja sõltuvused säilivad. Supabase’i olemasolev projekt vyjletlmwoiwxsnsunlm ja CLI 2.117.0 viie faili räsidega kontrollitud vahemälu säilivad. Geoapify seadistust, võtmeid ega kasutajakontosid ei muudeta.
- Ettevalmistus on eraldatud Linuxi keskkonnas. Maci uut käiku ega SQL rakendamist siin ei tehta. Jätk talletab kasutaja küsimuse jaoks ainult ketta koguruumi ja vaba ruumi arvud; see ei loetle, tõsta ega kustuta kasutaja faile.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
