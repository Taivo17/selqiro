<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 05.12.2026 Europe/Tallinn — 17:31:50 peatunud käivitus vastu võetud; r2 ette valmistatud

## Praegune checkpoint

3631bab jääb viimaseks kinnitatud lähte- ja tootmiscommit’iks. Esimene konto-pildi uuendaja peatus enne lähtefailide muutmist, build’i, SQL-rakendamist ja commit/push’i: DATABASE_EXACT_BEFORE_REQUIRED. Kolm sihtfunktsiooni vastasid täpselt lähteolekule, laiem scope_valid oli false. Leitud on ettevalmistuse viga: require_actor oodatud õigustest puudus juba olemasolev contact_writer grant. R2 parandab ootuse ja lisab täpsema lugemisdiagnostika; sama kolme funktsiooni kandidaat säilib. R2 tegelik rakendamine on veel tegemata.

## Lähtekood ja tõendi piir

- **Kinnitatud lähtealus:** 3631bab02d4080ad4f59f6cfcbd874b626344da1; puu d8b0efa97bc9352f875a460b9a7b9d845ebd0fa7; 2822 faili. Lähteinventuuri raporti SHA-256 66a0f981ec98791334caf2d9c1165c0647cf105f4c450934bdfcbd05444bed8d.
- **Tegelik peatunud käivitus:** 05.12 kell 17:31:50 Tallinn; raporti SHA-256 60ed00558bd87eaea3fe8cfa31bbb4b3397e9b9c37ed204d7d5b1ed351bf9606. Üks READ ONLY / REPEATABLE READ päring lõppes ROLLBACK-iga. Kõik kolm sihti exact before; scope_valid=false. database_apply_count=0; lähtefailide, build’i ega Git-kirjutuste etapp ei alanud. Privaatsed jooksu päeviku-/tööfailid säilisid.
- **R2 oodatud õiguste parandus:** listing_publication_private.require_actor(uuid,uuid) oodatud acl/resolved_acl sisaldab nüüd ka selqiro_listing_contact_writer_v1 EXECUTE’i. Seda tõendavad kinnitatud lähtefaili 40_read_models_and_owner.sql grant ja 22.11 tegelik kataloog. Tootmises uut GRANT-i ei anta. Ülejäänud 17 sõltuvuse lähtepõhine ülevaatus ei leidnud uut erinevust; vana koondvastus ei tõenda ainsat praegust pilveerinevust.
- **Muutmata kandidaat:** Kolm r1 kandidaati on bait-baidilt samad: listing public binding ning horse/service media_binding avalik haru kasutavad olemasolevat account_is_available kontrolli. Eraisiku konto identities.user_id; ettevõttel business_accounts.owner_user_id. Omaniku harud, õigused, päritolu ja CDN 300 s säilivad.
- **Värske rakendamise eeldus:** R2 võrdleb endiselt kolme sihi kogu metaandmestikku, 18 sõltuvust, projekti/instance’i, valmisolekut, Storage’i lepingut, 14 veergu ja nelja primaarvõtit. Verify lisab 16 nimetatud kontrolli ja erinevuse väljad; tundmatut olekut ei võeta automaatselt aluseks. SQL-kviitung on seotud STOP-raportiga, lähteinventuur jääb varasema eduka raporti külge.
- **Rakendamise etapid:** Maci/Giti guard → värske read-only SQL → lähtefailid ja handoff/build → püsiv üks SQL-kavatsus → atomaarne eel-/järelkontrolliga asendus → sõltumatu readback → täpne commit/push. SQL jõustub oma kinnitatud tehinguga ka juhul, kui hilisem push/deployment peatub. Ebaselget kirjutust ei korrata.

## Tegelik kohalik katse

- R2 PostgreSQL 17.6: 19 uut sihitud kataloogi/diagnostika/tehingu juhtumit läbisid; täpsed verify/apply baidid on seotud proof/sql-bound-result.json-ga. Omanik polnud superuser ega saanud pg_proc ridu lukustada. Kinnitati tagasipööre, eraldi commit’i lugemine ja 30 sünteetilise tabeli andmete säilimine.
- 28 kaitstud tabeli rea lugemisel erandit tekitav RLS tõendas, et verify ei lugenud konto-, Auth-, identiteedi- ega sisuandmeid. Tehnilised seadistus- ja privaatse kausta kontrollid olid lubatud. Kõigi 16 kontrolli, 18 sõltuvuse, 14 veeru ja nelja võtme diagnostika kontrolliti.
- R2 käivitaja 19 uut sihitud kontrolli läbisid tegelike sünteetiliste SQL-kviitungite parsimise ja simuleeritud preflight-piiri. Tootmispäringuid ega võtmehoidla lugemist nendes ei tehtud. Muutmata kolme kandidaadi varasemad 198 käitumisjuhtu ning vanad käivitaja 12 ja 41 juhtu on taaskasutatud tõendid, mitte uuesti käivitatud testid.
- Maci üks värske build ja üleandmise kontroll järgnevad eduka r2 eelkontrolli järel. Kogu tootmisskeemi RLS, konto sulgemine ja 100 000 kasutaja koormus jäävad tõendamata.

## Production / kasutajaliides

- Viimane vastu võetud tootmiscommit on 3631bab: Maci raport, GitHubi lugemine, Ready / Production kuvatõmmis ja kasutaja 1–2 s teenusepiltide vaatlus.
- Esimese konto-pildi paketi STOP-raport kinnitab database_apply_count=0 ja peatumist enne lähtefailide muutmist/build’i/commit/push’i. R2 on ainult ette valmistatud; selle SQL-i, uue commit’i ja Verceli tõend puudub.
- Avaliku pildi 300 s CDN säilib. Sama vahemälukirje aegumine, konto sulgemise töövoog, vana V1 otse-URL ja 60 s otsingupoliitika on eraldi piirid.

## Üks järgmine töö

Käivita uus selqiro-avalike-piltide-konto-kontroll-20261205-r2 pakett HOSTED_PORTAL.md ühe käsuga. Vana r1 paketti ei korrata. Värske täielik vastavus lubab sama kolme funktsiooni paranduse; iga muu erinevus annab detailse STOP-raporti enne kirjutusi. Saada sama jooksu SAADA SEE FAIL fail. Kui r2 raport on juba olemas, võta vastu selle SQL readback, Git ja Vercel, ära käivita pimesi uuesti.

**Peatumisel:** Iga lähte-, kataloogi-, õiguse-, skeemi-, valmisoleku- või töötajaprotsessi erinevus peatab jooksu. Säilita kasutaja muudatused ja päevikud. Ebaselget SQL-katset automaatselt ei korrata. Saada sama jooksu SAADA SEE FAIL raport; kui seda pole, STOP-rida. Uus konto/sisu/faili kustutamine ei kuulu sellesse sammu.

## Loe ainult vajalikku

- docs/architecture/account-public-media-availability-20261205.md — r1 STOP, r2 ootuseparandus, muutmata kandidaat ja tõendipiirid.
- supabase/repairs/20261205_account_media_availability/contract.json ja expected-catalog.json — kolm sihti ning parandatud sõltuvuste ootus.
- Paketi proof/stop-acceptance.json, proof/expectation-correction.json, proof/sql-bound-result.json ja sama jooksu uus raport.
- docs/continuity/HOSTED_PORTAL.md — üks r2 käsk. Vanad CURRENT/NEXT ja r1 käsk on ajalugu.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti: Taivo Garaaz on eraisik ja Milline Vedu ettevõte. Uus tavakonto valib eraisiku VÕI ettevõtte. Ettevõte otsustab ise konto haldamise; töötajate/liikmete/rollide ning omandi üleandmise iseteenindust avamisse ei lisata. Serveri autentitud omanikukontroll ja senise testierandi õigused säilivad.
- Kolm kontot, profiilid, identiteedid, praegused V2 pakkumised, vestlused ja päevikud säilivad. Kasutaja soovib kaaluda üksnes kolme oma konto vanade V1 testkuulutuste kõrvaldamist; üldist andmebaasi/konto/pildikausta tühjendamist ei lubatud. Täpne ID-de ja ainult nende kasutuses failide loend peab eelnema lõpliku kustutuse kinnitamisele. Konto active-only alus kehtib; sulgemine/taastamine/lõppkustutus on pausil ja 30-päevane taastamisaken on plaan.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Galerii, avatari, kerimise ja CDN 3631bab on oma tõendiulatuses vastu võetud. Konto-pildi esimene pakett peatus kirjutuste eel; r2 parandab ettevalmistatud ACL-ootuse ning diagnostika. Tegelik rakendamine vajab uut raportit. Ost/müük/rent/tasuta ning vana V1 testsisu täpne kõrvaldamine säilivad järjekorras.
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
- 300 s avalike piltide CDN-poliitika jääb kehtima. Uus kandidaat lisab praeguse omaniku konto kontrolli origin’i kolmele avalikule pildiseosele; see pole veel tootmises kinnitatud. Varem lubatud CDN-vastus võib püsida oma järelejäänud värskusaja ja pooleliolev päring lisandub. Sama kirje aegumise, konto/sisu eemaldumise ja 503 tegelik katse, vana V1 otse-URL ning allalaaditud koopiad jäävad eraldi. 60 s otsing peab arvestama vaataja blokeeringutega.

## Keskkond

- Tegelik kasutaja projekt /Users/taivo/selqiro; main ja origin https://github.com/Taivo17/selqiro.git. Uuendaja kontrollib hetkeoleku enne kirjutusi uuesti.
- Kasutatakse olemasolevat Maci Supabase’i API-režiimi ja kinnitatud võtmehoidla lugemist; uut CLI-d, kontot ega pilveprojekti ei paigaldata.
- Siinne ettevalmistus kasutas eraldi sünteetilist PostgreSQL-i. Kasutaja pilve, Maci, sisu ja Storage’i selles ettevalmistuses ei muudetud.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
