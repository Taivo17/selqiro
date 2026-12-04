<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 04.12.2026 Europe/Tallinn — TEENUS-OLEK-1 commit db0871d vastu võetud; TEENUS-FOTO-1 fotode taastamise ja avalike piltide parandus ette valmistatud

## Praegune checkpoint

Täpne Maci raport, täielik Git-puu ja kasutaja Ready / Production pilt kinnitavad db0871d paigaldust. Kümne fotoga teenuse avaldamine jäi kasutajal pooleli; uuesti lisatud ühe fotoga vormi avaldamisnupp oli lukus. Uuemate avalike teenusepiltide tõrge kordus anonüümses brauseris. TEENUS-FOTO-1 lisab piiratud kohaliku fototaastuse, selge vähendatud fotovaliku kinnituse, eristatud mahupiiri teated ning avalike piltide koormuse vähendamise ja veast taastumise. Tootmise algse mahupiiri ega külma pildipäringu tõrke täpset põhjust pole veel tõendatud.

## Lähtekood ja tõendi piir

- **Vastu võetud lähtealus:** db0871d8bbaf937296378a2d83f55722e3e5b0b1; puu 9d292c2227599078999e41a917b7e4e31516750f; 2714 faili. Git https://github.com/Taivo17/selqiro.git, main. Eraldatud koopia Git blob- ja SHA256-räsid ning git write-tree kattusid. Kohalik sünteetiline Git-checkpoint ei ole tootmise commit.
- **Tegelik paigaldusraport:** selqiro-teenuse-vormi-olek-20261203-raport-20261204-112859-30dad2732ae1.json; 1381471 baiti; SHA256 bf7b6d5ecaa5645676dd99bb9dba16bcb4050f05c6ae361fb6396ac3b6eded4a. 04.12.2026 11.28.06–11.28.59 Tallinn: complete, 166/166 testi, handoff ja värske build läbitud, commit/push verified. database not_performed, apply_count 0. Vastuvõtt: SERVICE_FORM_STATE_ACCEPTANCE_20261204.json.
- **Avaldamisnupu põhjus:** Vana taastatud vorm nõudis eraldi Fotovalik on üle vaadatud tegevust ka uue foto lisamise järel. Nüüd näitab avaldamisnupp praegust fotode arvu ning puuduva osa jätmine nõuab selget kinnitust. Ühe foto lisamine ei tähenda vaikimisi nõusolekut ülejäänud üheksast loobuda.
- **Fotode taastamine:** Valmis avaldamiskatse ettevalmistatud fotobaitidele lisatakse sama brauseri IndexedDB vahemälu. Kasutaja, profiil, teenus ja päring eraldatakse; taastamisel kontrollitakse päeviku suurust ja räsi. Kuni 10 fotot, 100 MiB päringu kohta, 200 MiB ja 8 kirjet brauseris; 7-päevane loetavus, aegunud kirjete koristus järgmisel kirjutusel. Kvoodi või salvestusvea korral kuvatakse piirang. Enne uuendust juba kadunud baite ei lubata taastada.
- **Avalikud pildid:** Värskelt kontrollitud pildibaite võib serveris kasutada uuesti 120 sekundi / 32 MiB / 64 kirje piires; avaldamissobivust kontrollitakse endiselt iga lugemise eel ja järel. Jagatakse vaid samaaegselt pooleli olevat avaliku lepingu lugemist. Kauged kaardipildid ootavad vaatevälja lähedust, pildiveal on Lae pilt uuesti. Esmane teenuseotsing ei oota kirjutamise viidet.
- **Piirangu diagnoos:** Ühe foto reserveering on praeguses lepingus 29 MiB, kümnel 290 MiB ja konto lõpetamata üleslaadimiste eelarve 300 MiB. Vormi tühjendamine ei tõenda mahu vabanemist. Uuendaja võib olemasoleva täpselt seotud CLI-ga teha ühe piiratud READ ONLY koondpäringu. See ei muuda andmeid ega anna kustutusvolitust. Algse tõrke täpne piirang selgub ainult tegelikust tulemusest.
- **Uus paigaldus:** selqiro-teenuse-fotod-ja-laadimine-20261204.zip; uuenda.py --publish; lähtealus db0871d ja täpne viimase käigu kviitung. Uus privaatne päevik ja raport; rakendus, testid, dokumendid ja vabatahtlik ainult lugemise diagnostika. Uut Maci käiku ega tootmise vastuvõttu ei väideta.

## Tegelik kohalik katse

- 496/496 sihitud testi läbisid, 0 ebaõnnestumist ja 0 vahelejätmist. Kaetud on fototaastus, kümne foto avaldamise sünteetiline teekond, kadunud vastus, puuduvad failid, profiilide eraldamine, vähendatud valik, avalik meedia, pildivead ja otsing. Täpsed 23 faili, testinimed, käsud ja logiräsid on proof/app/gates.json ja tests.tap; see ei ole päris teenuse avaldamise tõend.
- 23 muudetud rakendusfaili ESLint, projekti TypeScripti kontroll, handoff ja värske Next.js 16.4.6 build läbisid. Külmutatud 2141 lähte-/testi-/konfiguratsioonifaili räsid jäid samaks, 11 nõutud marsruuti kontrolliti. Sünteetiline avalik build-seadistus; sõltuvusi ei paigaldatud ja package/lock/config ei muutunud. Kogu hoidla üldise lint-/tests-tulemuse läbimist ei väideta.
- Anonüümses tootmisbrauseris kordusid uuemate teenusepiltide tõrked; üks loendis ebaõnnestunud pilt avanes eraldi. Piltide HTTP staatusi ja usaldusväärseid laadimisaegu see vaatlus ei andnud. Uue paranduse päris Chromiumi katse on BLOCKED: /usr/bin/chromium wrapper viitab puuduvale binaarile. IndexedDB tehingupiiri testid ei asenda native-brauserikatset.
- Uuendaja 70/70 kaitse- ja diagnostikakontrolli ning ettevalmistustööriistade 5/5 kontrolli läbisid võrguta. Sõltumatu ülevaatus leidis ja sulges ühe osalise fototaastuse andmekao äärejuhtumi ning ühe pildi laadimisoleku vea. Tegelikku Supabase koondpäringut siin ei käivitatud; database_apply_count jääb 0. Uut SQL-i paigaldavat käivitusteed ei lisata.

## Production / kasutajaliides

- Viimane kinnitatud commit on db0871d8bbaf937296378a2d83f55722e3e5b0b1: Fix clean service forms and visible publication progress. Raport kinnitab commit/push-i; kasutaja pilt sama Ready / Production versiooni.
- Kümne foto avaldamise tõrge, taastamise järel hall nupp ning uute avalike piltide ebaühtlane laadimine on kasutaja uus tagasiside. Edukat kümne foto avaldamist ega nende põhjuste lahendamist tootmises ei ole vastu võetud.
- TEENUS-FOTO-1 on ettevalmistatud muudatus. Vajalikud on uus Maci raport, sama uue commit’i Ready / Production ja päris teenuse kontroll. Vahemälu vähendab sooja serveri korduvtööd; külma päringu töökindlust ega kindlat kiirendust ette ei lubata.

## Üks järgmine töö

Paki selqiro-teenuse-fotod-ja-laadimine-20261204.zip Downloads-kausta lahti. Üks käsk: python3 -I -B "$HOME/Downloads/selqiro-teenuse-fotod-ja-laadimine-20261204/uuenda.py" --publish . Saada real SAADA SEE FAIL näidatud uus JSON-raport. Sama uue commit’i Ready / Production järel järgi SERVICE_PHOTOS_LOADING_INSTALL_20261204.et.md kontrolli: vana päringu seis, teadlik fotovalik, uus 10-fotone teenus ning avalikud pildid. Vanu paigaldajaid ei korrata.

**Peatumisel:** Jätka TEENUS-FOTO-1 piires. Peatumisel säilita sama käigu raport, lähtekood, index ja senised päevikud; raporti puudumisel saada PEATATUD-rida. Uus diagnostika on ainult lugemine, apply_count 0; töökindlat fototöötlust ei võrdsustata mahu vabanemisega. Tundmatut upload-, commit- ega push-tulemust ei korrata pimesi. Terminalsete üleslaadimiste kustutamise volitus vajab eraldi provider-finality lepingut.

## Loe ainult vajalikku

- docs/continuity/SERVICE_PHOTOS_LOADING_INSTALL_20261204.et.md — uus üks käsk ja kontroll; HOSTED_PORTAL.md viimane 04.12.2026 sissekanne.
- docs/architecture/service-photos-loading-20261204.md — fototaastus, koormuse vähendamine, diagnoosi ja tõendi piirid.
- docs/continuity/SERVICE_FORM_STATE_ACCEPTANCE_20261204.json — db0871d vastuvõtt. service-form-state-20261203.md ja service-form-recovery-20261202.md — säilivad puhta vormi, valuuta, asukoha ja täpse avaldamiskinnituse lepingud.
- docs/architecture/account-deletion-status-20261127.et.md ja sama JSON — konto pooleliolev tervik. ASUKOHT-3/4, Uudised ning konto kustutamine jäävad järjekorda; vanad NEXT-käsud on ajalugu.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C, ASUKOHT-2, PAKKUMISED-UX-1, TEENUS-TAAS-1 ja TEENUS-OLEK-1 on paigaldatud. Aktiivne töö on TEENUS-FOTO-1 fototaastus ja avalike piltide laadimine. Konto sulgemine, Uudised, esiletõstmine ja reklaamid jäävad pausile oma tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

- Kasutaja Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Viimane üleslaaditud lõpetatud käik: 04.12.2026 11.28.59 Europe/Tallinn, commit db0871d ja push verified. Kasutaja pilt näitab sama Ready / Production versiooni. Uuendaja kontrollib uut päris tööpuu/indexi/remote’i seisu enne kirjutusi.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ning olemasolevad sõltuvused säilivad. Supabase’i projekt ja Geoapify seadistus säilivad. Võimalik koondpäring ei muuda andmeid; kontosid, profiile, kvoote ega Storage objekte ei muudeta.
- Ettevalmistus toimub eraldatud Linuxi keskkonnas. Uut Maci käiku ega hosted SQL-i ei käivitata. Kasutaja vanu faile ei loetleta, tõsteta ega kustutata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
