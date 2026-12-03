<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 02.12.2026 Europe/Tallinn — PAKKUMISED-UX-1 commit 332becf tootmises; TEENUS-TAAS-1 parandus ette valmistatud

## Praegune checkpoint

PAKKUMISED-UX-1 paigaldus on täpse Maci raporti ja sama 332becf Ready / Production pildiga kinnitatud. Kasutaja võttis vastu kuulutuse lisaväljad ja nende muutmise, kuulutuse valuutamälu ning tööpakkumise lisamise. Teenuse loomine jääb mõlema säilinud profiili all pärast salvestamist lukku. TEENUS-TAAS-1 eemaldab kinnitatud teenuse loomise sõltuvuse muutmisandmete automaatsest lugemisest, taastab pooleliolevad väljad, lisab selged järgmise vormi ja tühjendamise tegevused ning teenuse/töö valuutamälu. Uus parandus läbis eraldatud ettevalmistuses 319 sihitud testi ja värske build’i. Maci uut käiku ega tootmise vastuvõttu ei väideta.

## Lähtekood ja tõendi piir

- **Vastu võetud lähtealus:** 332becf785c27886ad3cca061a2b5eefd37a0e97; puu 3bdeb9b23b5ee7a7b13885caee27ebee73721d45; 2705 faili. Git https://github.com/Taivo17/selqiro.git, main. Eraldatud lähtekoopia kõik failid võrreldi aktsepteeritud puu blob- ja SHA256-räsidega; kohalik sünteetiline Git-checkpoint ei ole tootmise commit.
- **Tegelik paigaldusraport:** selqiro-pakkumiste-parandused-20261201-raport-20261202-113114-2e141068e80b.json; 1821426 baiti; SHA256 eba442615488b0617aa54a9fdea5cd8de17b40812e498c75da0fe76b7dcd55fd. 02.12.2026 11.29.20–11.31.14 Tallinn: complete, 802/802 testid, värske build exit 0, apply_count 1, ACK true, sõltumatu DB järelkontroll ning commit/push verified. Täpne vastuvõtt: OFFER_FORMS_ACCEPTANCE_20261202.json.
- **Kasutaja vastuvõtt:** Sama 332becf Ready / Production ekraanipilt. Mersu kõik lisaväljad on avalikult nähtavad ja muudetavad, kuulutuse valuuta säilib, töö lisamine ja algkoht toimivad. Teenusevorm jääb mõlemal säilinud testprofiilil lukku. Üle 30 pakkumise kerimist kasutaja veel ei kontrollinud.
- **Leitud vormilukk:** Teenuse kinnitatud loomise järel sõltus vormi lõpetamine veel omaniku muutmisandmete lugemisest. Uus loomise voog lõpeb kohe täpselt seotud avaldamiskviitungil ning pakub avaliku vaate, muutmise ja järgmise teenuse tegevusi. Olemasoleva teenuse muutmine vajab endiselt kontrollitud omaniku andmeid. Tootmise lugemisvea täpset põhjust ei tuletata piltidest.
- **Poolelioleva käsu taastamine:** Senised sisestused kuvatakse vormis. Jätka muutmist ja Tühjenda väljad sulgevad esmalt sama poolelioleva käsu; tundmatu tulemus säilitab andmed. Teise vahelehe uuemat käsku ei tühjendata. Avaldamise võit sulgemise ees annab avaldatud tulemuse, mitte kustutamise või koopia.
- **Valuuta ja asukoht:** Teenuse ja töö valuuta on eraldi sama brauseri kasutaja+aktiivse profiili teadlik eelistus. Taastatud käsk ning olemasoleva pakkumise väärtused on ülimuslikud. Uue pakkumise algkoht tuleb endiselt profiili kinnitatud linnast/piirkonnast; eelmise pakkumise eraldi koht profiili ei muuda. Täpset ettevõtte aadressipunkti ei kopeerita.
- **Uus paigaldus:** selqiro-teenuse-vormi-taastamine-20261202.zip; uus uuenda.py --publish; lähtealus 332becf; uus privaatne service-form-recovery-20261202 päevik ja uus raportiprefiks. Ainult rakenduse/testide/dokumentide muudatused; ei SQL-i, sõltuvuste paigaldamist ega kontoühendamist. Uue Maci käigu ja tootmise vastuvõtu tõend on veel ees.

## Tegelik kohalik katse

- 319/319 sihitud rakendustesti, 0 ebaõnnestumist/vahelejätmist. Täpne 19 testifaili käsk, testinimed ja logiräsi on proof/app/gates.json ning tests.tap. 2130 rakenduse/testi/konfiguratsiooni sisendfaili räsid jäid testide ja build’i jooksul samaks.
- Värske Next.js 16.4.6 build exit 0; 8 nõutud marsruuti ja 9 kontrollitud artefakti. Sünteetiline avalik build-seadistus; sõltuvuste senine koopia paigutati eraldatud projekti sisse, uut installi ega package/lock/config muudatust ei tehtud.
- 4/4 eraldatud native PostgreSQL prepare/publish/read vastuse katset: 0 ja 2 fotot nii vana kui asukoha lepinguga. Muutmata ranged TypeScripti kontrollid läbisid; see ei tõenda tootmises tekkinud lugemisvea põhjust ega hosted SQL-i käivitamist.
- Teenuse kuue muudetud lähtefaili sihitud ESLint exit 0. Töövormi ja kuulutuse avaldamiskomponendi kaks varasemat effect-reegli viga kinnitati samadena aktsepteeritud aluses; üldise lint-kontrolli läbimist ei väideta. Vana kuulutuse koopia testi täpne mooduliloend ajakohastati ühise listingDetailFields mooduliga; testi sisulisi ootusi ei nõrgendatud.
- Tegelik React StrictMode brauserikatse kompileerus; 60 sisendfaili ja harness’i räsid kontrolliti. COMPILED_ONLY, passed null, 0 käivitatud brauserijuhtu: keskkonnas puudub töötav Chromium. Ka 30/25 kerimise uut brauseri PASS-i ei väideta.
- Uuendaja, ettevalmistustööriistade, paketi lähteräside ja pitseri tõendid on evidence/runner/ ning proof/ all. Uuendajal puudub SQL-i käivitusmoodul ja selle leping nõuab database not_performed ning rangelt täisarvulist apply_count 0. Kõik siin loetletud tulemused on ettevalmistuse, mitte Maci või tootmise tõend.

## Production / kasutajaliides

- Viimane kinnitatud commit on 332becf785c27886ad3cca061a2b5eefd37a0e97: Fix offer editing, remembered currency and progressive search loading. Täpne Maci raport kinnitab värskeid teste/build’i, ühe SQL-i ACK-i ja verify ning commit/push-i; kasutaja pilt kinnitab sama Ready / Production versiooni.
- Kuulutuse lisaväljad/muutmine ja valuutamälu ning töö lisamine on kasutaja poolt kinnitatud. Teenuse loomise lukustumine on jätkuv viga; üle 30 pakkumise tootmise kerimiskatse on ootel.
- TEENUS-TAAS-1 muudatusi pole veel kasutaja Maci/GitHubi/Vercelisse paigaldatud. Ettevalmistuse katsed ei asenda uut käiguraportit, sama uue commit’i Ready / Production olekut ega kasutuskontrolli.

## Üks järgmine töö

Kasuta TEENUS-TAAS-1 paketti selqiro-teenuse-vormi-taastamine-20261202.zip. Kasutaja üks käsk: python3 -I -B "$HOME/Downloads/selqiro-teenuse-vormi-taastamine-20261202/uuenda.py" --publish . Saada real SAADA SEE FAIL näidatud uus JSON-raport. Sama uue commit’i Ready / Production järel kontrolli mõlema säilinud profiili teenusevormi, järgmise teenuse lisamist, taastamist/tühjendamist ja teenuse/töö valuutat. Vanu paigaldajaid ei korrata.

**Peatumisel:** Jätka TEENUS-TAAS-1 piires. Peatumisel säilita sama käigu täpne raport, lähtekood, index ja varasemad päevikud; kui raportit ei loodud, saada PEATATUD-rida. Uut SQL-i selles paketis ei ole. Tundmatut commit/push-i ei korrata automaatselt. Salvestatud teenuse laadimisviga ei anna luba sama teenust uuesti avaldada ega taastamispäevikut pimesi kustutada. ASUKOHT-3/4 ja konto kustutamine jäävad järjekorda.

## Loe ainult vajalikku

- docs/continuity/SERVICE_FORM_RECOVERY_INSTALL_20261202.et.md — uus üks käsk ning teenuse/töö vastuvõtt; HOSTED_PORTAL.md viimane 02.12.2026 sissekanne.
- docs/architecture/service-form-recovery-20261202.md — avaldamiskinnitus, nähtav taastamine, tühjendamise seosed ja valuutamälu.
- docs/continuity/OFFER_FORMS_ACCEPTANCE_20261202.json — eelmise 332becf paigalduse ja kasutaja kinnituste täpne piir; offer-forms-ux-20261201.md ja offer-location-v1-20261130.md — säilivad vormi/asukoha otsused.
- docs/architecture/account-deletion-status-20261127.et.md ja sama JSON — konto pooleliolev tervik; followed-news-grouping-20261124.md — hilisem Uudiste töö. Vanad NEXT-käsud on ajalugu.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C on vastu võetud; ASUKOHT-2 ja PAKKUMISED-UX-1 on paigaldatud. Aktiivne töö on TEENUS-TAAS-1 teenuse taastamise lihtsustamine ja teenuse/töö valuutamälu. Konto sulgemine, Uudised, esiletõstmine ja reklaamid jäävad pausile oma tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

- Kasutaja Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Viimane üleslaaditud lõpetatud käik: 02.12.2026 11.31.14 Europe/Tallinn, commit 332becf ja push verified. Kasutaja pilt näitab sama Ready / Production versiooni. Uuendaja kontrollib uut päris tööpuu/indexi/remote’i seisu enne kirjutusi.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ning olemasolevad sõltuvused säilivad. Supabase’i projekt ja Geoapify seadistus säilivad. Uuel koodiparandusel puudub andmebaasi käivitusmoodul; kasutajakontosid ei muudeta.
- Ettevalmistus toimub eraldatud Linuxi keskkonnas. Uut Maci käiku ega hosted SQL-i ei käivitata. Kasutaja vanu faile ei loetleta, tõsteta ega kustutata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
