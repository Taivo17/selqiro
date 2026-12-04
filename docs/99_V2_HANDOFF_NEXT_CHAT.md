<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 03.12.2026 Europe/Tallinn — TEENUS-TAAS-1 commit 6675479 vastu võetud; TEENUS-OLEK-1 vormi oleku ja edenemise parandus ette valmistatud

## Praegune checkpoint

Teenuse lisamine ja valuuta säilimine töötavad mõlema senise profiiliga commitis 6675479. Täpne uus Maci raport ja sama Ready / Production pilt on vastu võetud. Tühja vormi ekslik salvestamata muudatuse teade tuli automaatselt kopeeritud profiili asukoha lugemisest kasutaja muudatuseks. TEENUS-OLEK-1 eristab puhta vormi algväärtusi päris muudatustest ning jätab avaldamise edenemise nähtavaks ka vormi lõpus. Parandus on eraldatud keskkonnas kontrollitud, kuid uut Maci käiku ega tootmise vastuvõttu ei väideta.

## Lähtekood ja tõendi piir

- **Vastu võetud lähtealus:** 66754795db9bd780272c301c07c62e9a50db583b; puu b244bb650b1a7447b40ff16974c69737cb9ed87b; 2711 faili. Git https://github.com/Taivo17/selqiro.git, main. Eraldatud koopia kõik Git blob- ja SHA256-räsid ning git write-tree kattusid. Kohalik sünteetiline Git-checkpoint ei ole tootmise commit.
- **Tegelik paigaldusraport:** selqiro-teenuse-vormi-taastamine-20261202-raport-20261203-113208-15116c5b8a97.json; 1440304 baiti; SHA256 9f6da64bc03bb962bf2ce65b3c64689dbfc8bdba5903a5a37098d40d6ab4d7d5. 03.12.2026 11.31.06–11.32.08 Tallinn: complete, 319/319 testi, handoff ja värske build läbitud, commit/push verified. database not_performed, apply_count 0. Täpne vastuvõtt: SERVICE_FORM_RECOVERY_ACCEPTANCE_20261203.json.
- **Kasutaja vastuvõtt:** Sama 6675479 Ready / Production pilt. Taivo Garaaz ja Milline Vedu alt õnnestus teenuste lisamine; valuuta säilib. Kolm avaldamise kokkuvõtet on nähtavad. Esimene päriselt vana vorm vajas tühjendamist; järgmiste puhaste vormide ekslik teade ning vormilõpus puuduv edenemine on uue paranduse ulatus.
- **Vormi algolek:** Profiili asukoha eeltäide peab saatma select-käsu, kuid see pole iseenesest kasutaja salvestamata muudatus. Uues teenusevormis eristatakse automaatset algväärtust käsitsi või taastatud sisestusest. Päris käsitsi asukoha eemaldamine jääb muudatuseks; olemasoleva teenuse võrdlus säilib.
- **Nähtav edenemine:** Vormilõpus on salvestamise ajal passiivne edenemisteade ja juhis hoida leht avatuna. Tundmatu tulemuse korral jääb sinna seis ja link ülal olevate taastamistegevusteni. Teist avaldamisnuppu ega teist muutmiskäsku ei lisata; korduv teade kuulutatakse ekraanilugejale ainult üks kord.
- **Säiliv avaldamisleping:** Serveri täpselt seotud avaldamiskinnitus lõpetab loomise ja näitab Vaata teenust / Muuda teenust / Lisa uus teenus. Päriselt pooleliolev käsk tuleb enne tühjendamist kontrollitult sulgeda. Teise vahelehe uuemat käsku ei tühjendata ning olemasolevat teenust ei avaldata koopiana. Sessiooni, API ja andmebaasi lepinguid ei muudeta.
- **Uus paigaldus:** selqiro-teenuse-vormi-olek-20261203.zip; uuenda.py --publish; lähtealus 6675479; uus privaatne service-form-state-20261203 päevik ja uus raportiprefiks. Ainult rakenduse/testide/dokumentide muudatused. Uue Maci käigu ja tootmise vastuvõtu tõend on veel ees.

## Tegelik kohalik katse

- 166/166 sihitud rakendustesti, 0 ebaõnnestumist/vahelejätmist. Täpne 11 testifaili käsk, testinimed ja logiräsi on proof/app/gates.json ning tests.tap. 2130 rakenduse/testi/konfiguratsiooni sisendfaili räsid jäid testide ja build’i jooksul samaks.
- Enne parandust korrati 9 ebaõnnestuvat regressioonijuhtu. Pärast parandust läbisid 59 keskset vormi/asukoha/React-HTML kontrolli, mis on ka lõplikus sihitud komplektis. Kaetud on mittetühi profiili algkoht, valuuta, tühjendamine, järgmine teenus, päris käsitsi muudatus, taastatud mustand ning ootel avaldamise nähtav tagasiside.
- Värske Next.js 16.4.6 build exit 0; 4 nõutud marsruuti ja 5 kontrollitud artefakti. Sünteetiline avalik build-seadistus; olemasolevad sõltuvused kopeeriti eraldatud projekti sisse. Uut installi ega package/lock/config muudatust ei tehtud.
- Kõigi nelja muudetud lähtefaili sihitud ESLint exit 0; git diff --check exit 0. Sõltumatu lähtekoodi ülevaatus ei leidnud blokeerivaid probleeme. Üldise kogu hoidla lint-kontrolli läbimist ei väideta.
- Tegelik React StrictMode brauserikatse kompileerus; 60 sisendfaili ja harness’i räsid kontrolliti. COMPILED_ONLY, passed null, 0 käivitatud brauserijuhtu: keskkonnas puudub töötav Chromium. Seda ei esitata brauseri ega visuaalse PASS-ina.
- Uuendaja 34/34 võrgu ja päris käskudeta kaitsekontrolli ning ettevalmistustööriistade 5/5 kontrolli läbisid. Paketi proof/ ja evidence/runner/ sisaldavad täpseid tõendeid. Uuendajal puudub SQL-i käivitusmoodul ning database not_performed ja rangelt täisarvuline apply_count 0 on kohustuslikud.

## Production / kasutajaliides

- Viimane kinnitatud commit on 66754795db9bd780272c301c07c62e9a50db583b: Restore service drafts and remember service and job currencies. Täpne Maci raport kinnitab värskeid teste/build’i ja commit/push-i; kasutaja pilt kinnitab sama Ready / Production versiooni.
- Teenuse loomine ja teenuse valuutamälu mõlemal senisel profiilil on kasutaja poolt kinnitatud. Töö valuutamälu ja olemasoleva teenuse muutmisvaadet pärast 6675479 ei loeta uuesti kontrollituks. Üle 30 pakkumise tootmise kerimiskatse on endiselt ootel.
- TEENUS-OLEK-1 muudatusi pole veel kasutaja Maci/GitHubi/Vercelisse paigaldatud. Ettevalmistuse katsed ei asenda uut käiguraportit, sama uue commit’i Ready / Production olekut ega kasutuskontrolli.

## Üks järgmine töö

Kasuta TEENUS-OLEK-1 paketti selqiro-teenuse-vormi-olek-20261203.zip. Kasutaja üks käsk: python3 -I -B "$HOME/Downloads/selqiro-teenuse-vormi-olek-20261203/uuenda.py" --publish . Saada real SAADA SEE FAIL näidatud uus JSON-raport. Sama uue commit’i Ready / Production järel kontrolli mõlema senise profiili puhast uut/tühjendatud/järgmist vormi ning vormilõpus nähtavat edenemist. Vanu paigaldajaid ei korrata.

**Peatumisel:** Jätka TEENUS-OLEK-1 piires. Peatumisel säilita sama käigu täpne raport, lähtekood, index ja varasemad päevikud; kui raportit ei loodud, saada PEATATUD-rida. Uut SQL-i selles paketis ei ole. Tundmatut commit/push-i ei korrata automaatselt. Salvestatud teenuse laadimisviga ei anna luba sama teenust uuesti avaldada ega taastamispäevikut pimesi kustutada. ASUKOHT-3/4 ja konto kustutamine jäävad järjekorda.

## Loe ainult vajalikku

- docs/continuity/SERVICE_FORM_STATE_INSTALL_20261203.et.md — uus üks käsk ja vormi vastuvõtt; HOSTED_PORTAL.md viimane 03.12.2026 sissekanne.
- docs/architecture/service-form-state-20261203.md — puhas algolek ja nähtav edenemine; service-form-recovery-20261202.md — säilivad taastamise, avaldamise ja valuutamälu lepingud.
- docs/continuity/SERVICE_FORM_RECOVERY_ACCEPTANCE_20261203.json — 6675479 paigaldus ja kasutaja kinnituste piir. OFFER_FORMS_ACCEPTANCE_20261202.json — varasem 332becf vastuvõtt; offer-location-v1-20261130.md — asukoha otsused.
- docs/architecture/account-deletion-status-20261127.et.md ja sama JSON — konto pooleliolev tervik; followed-news-grouping-20261124.md — hilisem Uudiste töö. Vanad NEXT-käsud on ajalugu.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C, ASUKOHT-2, PAKKUMISED-UX-1 ja TEENUS-TAAS-1 on paigaldatud. Aktiivne töö on TEENUS-OLEK-1 puhas teenusevorm ja nähtav avaldamise edenemine. Konto sulgemine, Uudised, esiletõstmine ja reklaamid jäävad pausile oma tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

- Kasutaja Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Viimane üleslaaditud lõpetatud käik: 03.12.2026 11.32.08 Europe/Tallinn, commit 6675479 ja push verified. Kasutaja pilt näitab sama Ready / Production versiooni. Uuendaja kontrollib uut päris tööpuu/indexi/remote’i seisu enne kirjutusi.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ning olemasolevad sõltuvused säilivad. Supabase’i projekt ja Geoapify seadistus säilivad. Uuel koodiparandusel puudub andmebaasi käivitusmoodul; kasutajakontosid ei muudeta.
- Ettevalmistus toimub eraldatud Linuxi keskkonnas. Uut Maci käiku ega hosted SQL-i ei käivitata. Kasutaja vanu faile ei loetleta, tõsteta ega kustutata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
