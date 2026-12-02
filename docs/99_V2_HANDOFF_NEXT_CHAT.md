<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 01.12.2026 Europe/Tallinn — ASUKOHT-2 commit 8ff6207 tootmises; PAKKUMISED-UX-1 paranduspakett ette valmistatud

## Praegune checkpoint

ASUKOHT-2 jätk on Maci raporti ja sama 8ff6207 commit’i Ready / Production pildi järgi paigaldatud. Kasutaja kinnitas kuulutuse oma asukohta ning profiilist uue mustandi eeltäidet, kuid teenuse/töö laadimisvead ja kuulutuse puuduv muutmisvorm jätavad kolme vormi vastuvõtu osaliseks. Aktiivne PAKKUMISED-UX-1 koondab kuus seotud parandust: meelde jäetav valuuta; 30 kaupa kerimisel laadimine kolmes otsingus; kuulutuse lisaväljade muutmine/avalik kuvamine; kuulutuse oma asukoha muutmine; teenuse taastamise ja avaldamisjärgse lugemise selge käsitlus; töövormi ja profiili algkoha piiratud lugemise taastumine. Uus kood, SQL ja paigaldaja on kontrollitud paketina ette valmistatud. Kasutaja Macis käivitamine ja tootmise vastuvõtt on veel ees. Konto kustutamise tervik jääb pausile.

## Lähtekood ja tõendi piir

- **Vastu võetud lähtealus:** 8ff620783c73a57d48eb9631282a2d00c140b605; puu daf58dd9eb88fefdb308e660c76053426942062e; 2644 faili. Git https://github.com/Taivo17/selqiro.git, main. Kõik lähtefailid taastati eraldatud töökataloogi ja võrreldi GitHubi selle puu blob-räsidega. Kohalik sünteetiline Git-checkpoint ei ole tootmise commit.
- **ASUKOHT-2 tegelik raport:** selqiro-pakkumiste-asukoha-jatk-20261201-raport-20261201-124001-d2c0ca0bdab3.json; 2049800 baiti; SHA256 8f428058f606f3ef4dbb5d38a0212a9a0df9a5299ef34a8b2f4961eab069f8ba. 01.12.2026 12.40.01 Tallinn: complete, commit 8ff6207, push verified, database verified, apply_count 1, ACK true ja sõltumatu järelkontroll. Vana alus on 9b338fa7bf1a8c72732a68cc91591872dd84a640; varasemad raportid säilisid.
- **Vana ja uue tõendi piir:** Jätk ei muutnud rakenduskoodi ega korranud varem läbinud 555 rakendustesti/build’i; see kontrollis säilinud tõendeid ning tegi uue üleandmiskontrolli. Vana 9b338fa aadressivaliku vastuvõtt jääb oma commit’i külge. Vana ASUKOHT-2 STOP ja diagnostika on lõpetatud ajalugu, mitte praegune käivitamisjuhis.
- **Kasutaja tegelik vastuvõtt:** Sama 8ff6207 Ready / Production pilt. Mersu pakkumise Esna ja profiili Paide on eraldi; uue kuulutuse eeltäide Paide on kavandatud käitumine. Teenus on avalikus otsingus olemas, kuigi järgnev omanikuvaade teatas lugemisveast. Milline Vedu vormi väljad olid lukus; Taivo Garaaz teenuse algkoha lugemine ebaõnnestus; töövorm avanes pärast refresh’i. Piltidest ei tuletata konkreetset SQLSTATE’i ega kõigi kontode läbimist.
- **Uue paranduse sisu:** Kuulutuse valuuta on sama brauseri kasutaja+aktiivse profiili selgesõnaline eelistus. Otsingud lisavad järgmised 30 kirjet umbes 25. nähtava kaardi juures. Kuulutuse avalik laiendatud detail ei piirdu 12 reaga; omaniku lisaväljad ja asukoht saavad eraldi serveris kontrollitud muutmiskaardi. Teenuse taastamise tegevused on enne lukustatud välju; kinnitatud avaldamine eristub järgnevast lugemisveast. Töö/teenuse algkoha käsitsi kordus ei kirjuta inimese valikut üle.
- **Asukoha säiliv otsus:** Järgmine uus kuulutus, teenus ja töö alustab endiselt aktiivse profiili kinnitatud linnast/piirkonnast. Eelmise pakkumise Esna või muu koht ei muuda profiili Paidet ega järgmise mustandi algkohta. Pakkumise muutmine loeb selle pakkumise salvestatud kohta. Käsitsi valik/tühjendus, taastatud mustand ning pooleliolev käsk on profiili eeltäitest ülimuslikud; täpset ettevõtte aadressipunkti ei kopeerita.
- **Uus paigaldus:** selqiro-pakkumiste-parandused-20261201.zip; uus uuenda.py --publish. Alus 8ff6207, uus privaatne offer-forms-20261201 päevik ning uus raportiprefiks. Listing-details-location-v1 lisab kuulutuse lisaväljade/koha kitsa lugemis- ja kirjutuslepingu. Valuuta, kerimine ja teenuse/töö taastumised ei vaja vana SQL-i ümberpaigaldamist. Ettevalmistuses 802 rakendustesti, 12 käitumise + 12 ümbrise PostgreSQL-katset, 33 uuendaja kontrolli ja värske build PASS; live-paigaldust ei väideta.

## Tegelik kohalik katse

- Teenuse/töö laadimise ja taastumise sihitud Node/hook/ReactDOM SSR komplekt: 87/87 PASS, 0 fail/skip/todo. See hõlmab kinnitatud avaldamise järel ebaõnnestunud omaniku lugemist ilma teise avaldamiseta, taastamise juhtnuppe, ainult lugemise piiratud kordust ning hilinenud algkoha ja käsitsi valiku järjestust. Sünteetilised konto/võrgu piirid; see ei ole päris brauseri ega tootmise katse.
- Otsingute 30/25 kerimisparanduse 160/160 sihitud kontrolli PASS, lisaks teenuse päringu eraldatuse kontroll PASS. Kontrolliti piiratud lehti, järjestikuseid päringuid, duplikaatide eemaldamist, vananenud vastuste tõket, katkestust ja tagasitee akent. Komplektide arve ei summeerita uue koondtestide arvuks.
- Lõplik koondkomplekt 802/802 PASS, 0 fail/skip/cancel. Paketi proof/app/tests.tap ja gates.json seovad täpse 39 testifaili käsu, nimed ja logiräsi lõplike rakenduse/testide/SQL/config-sisenditega. Kontrolliti ka kindla asukoha aegumise järel valuuta uut valikut; teadmata avaldamine jääb kaitstuks.
- PostgreSQL 17.6: 12/12 käitumisjuhtu ja 12/12 paigaldusümbrise juhtu PASS; parseri sõltumatu kontroll 22/22. Säilivad varasemad read, pildid ja õigused; kahe samaaegse kirjutaja puhul võidab üks. Täielik hosted-eelseis lükkab puuduliku kohaliku fixture’i tagasi; positiivsed ümbrisejuhud asendavad ainult eelseisu projektsiooni mälus. Live SQL-i ei käivitatud.
- Lõplik Next.js 16.4.6 build PASS (exit 0, 14 nõutud route’i). 2127 rakenduse/testi/SQL/config-faili räsid enne ja pärast koondteste/build’i kattuvad. Dokumentatsioon finaliseeriti tulemuste järgi eraldi. Uuendaja 33/33 isoleeritud kontrolli PASS; tegelik varasem raport sobib täpse räsi ja sõltuvustega. Esimese build’i väline sõltuvuste sümbollink asendati sama puu kohaliku koopiaga; sõltuvusi ei paigaldatud.
- Uue teenuse/töö React StrictMode’i brauserifixture’i bundle kompileerus, kuid Chromiumi käivitatav fail puudub. Ametliku headless-shelli allalaadimine peatus võrgupiirangu 403-ga. Uue brauserikatse tulemuseks on BLOCKED, 0 läbitud kasutusjuhtu; browser PASS-i, visuaalset vastuvõttu ega päris kontode toimimist ei väideta. Otsingu brauserifixture on samuti ette valmistatud, käivitamine blokeeritud.
- Runneri sõltumatu ainult lugemise ülevaatus: check_offer võttis vastu täpse 2049800-baidise uue raporti; sõltuvuste snapshot kattus. Kolm piiratud safe_error_summary proovi läbisid ilma toorteksti/eraldi saladuste väljundita. Raportikoopia ja ühe SQL-dispatch’i teed vaadati allikast üle; Maci kirjutust ega tegelikku runneri käiku ei tehtud.

## Production / kasutajaliides

- Viimane paigaldatud commit on 8ff620783c73a57d48eb9631282a2d00c140b605: Copy confirmed profile location into new offer drafts. Täpne Maci jätkuraport kinnitab ühe SQL rakendamise, pärast-COMMIT ACK-i, sõltumatu verify ja push-i. Kasutaja Verceli pilt kinnitab sama versiooni Ready / Production olekut.
- ASUKOHT-1/1B/1C on varem vastu võetud. ASUKOHT-2 paigaldus on kinnitatud, kuid tegelik kolme vormi vastuvõtt on kasutaja leitud vormi-/lugemisvigade tõttu osaline. Õige profiiliasukoha ja pakkumise oma asukoha eristus on piltidel nähtav.
- PAKKUMISED-UX-1 lähtekoodi, uue SQL-i, uue commit/push-i ega Verceli versiooni pole veel kasutaja Maci/tootmisse paigaldatud. Kohalikud ettevalmistustõendid ei asenda uue paketi raportit, sama commit’i Ready / Production olekut ega paigaldusjärgset kasutuskontrolli.

## Üks järgmine töö

PAKKUMISED-UX-1 paranduspakett on ette valmistatud. Kasutaja järgmine samm on selqiro-pakkumiste-parandused-20261201.zip lahti pakkimine Downloads-kausta ja üks paigalduskäsk: python3 -I -B "$HOME/Downloads/selqiro-pakkumiste-parandused-20261201/uuenda.py" --publish . Saada real SAADA SEE FAIL näidatud uus JSON-raport. Pärast kinnitatud commit/push-i kontrolli sama commit’i Ready / Production olekut ning kuut kasutusteed uues OFFER_FORMS_INSTALL_20261201.et.md juhises. Vana ASUKOHT-2 uuendajat, diagnostikat ega jatka.py käsku ei korrata.

**Peatumisel:** Jätka PAKKUMISED-UX-1 piires. Peatumisel säilita sama käigu täpne raport, lähtekood, index ja varasemad päevikud; kui raportit ei loodud, saada PEATATUD-rida. Uuendajat ega SQL-i ei korrata vea parandamiseks ilma täpse säilinud seisu kontrollita. Kadunud pärast-COMMIT ACK ei luba uut SQL kirjutust ega commit/push-i. UI lugemisviga pärast kinnitatud avaldamist ei anna luba uut kuulutust/teenust avaldada. ASUKOHT-3/4 ja konto kustutamine jäävad järjekorda.

## Loe ainult vajalikku

- docs/continuity/OFFER_FORMS_INSTALL_20261201.et.md — uue paranduse üks käsk ja kuue kasutustee vastuvõtt; HOSTED_PORTAL.md viimane 01.12.2026 sissekanne.
- docs/architecture/offer-forms-ux-20261201.md — valuuta, 30/25 otsinguakna, kuulutuse detailide/koha ja teenuse/töö lugemise taastumise leping ning tõendite piir.
- supabase/releases/listing-details-location-v1/ — kitsas uus kuulutuse muutmise SQL-leping. docs/architecture/offer-location-v1-20261130.md — säiliv pakkumise koha ja profiili eeltäite alus.
- docs/architecture/location-country-20261127.md, profiili/aadressipunkti arhitektuur ja ADDRESS_PICKER_ACCEPTANCE_20261130.json — varasemad otsused/tõendid. Vanade paigaldusjuhiste käsud on ajaloolised.
- docs/architecture/account-deletion-status-20261127.et.md ja sama JSON — konto pooleliolev tervik; followed-news-grouping-20261124.md — hilisem Uudiste töö.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C, sealhulgas ettevõtte aadressipunkt ja selle valiku selgitus, on vastu võetud. ASUKOHT-2 on commitis 8ff6207 paigaldatud; aktiivne töö on PAKKUMISED-UX-1 vormide ja kerimisotsingu parandus ning tegelik vastuvõtt. Konto sulgemine, Uudised, esiletõstmine ja reklaamid on pausil säilinud tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

- Kasutaja Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Viimane üleslaaditud Maci lõpetatud käik: 01.12.2026 12.40.01 Europe/Tallinn, commit 8ff6207 ja push verified. Kasutaja hilisem pilt näitab sama Ready / Production versiooni. Uuendaja kontrollib uut päris tööpuu/indexi/remote’i seisu enne kirjutusi.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ja sõltuvused säilivad. Supabase’i olemasolev projekt vyjletlmwoiwxsnsunlm ja CLI 2.117.0 viie faili räsidega kontrollitud vahemälu säilivad. Geoapify seadistust, võtmeid ega kasutajakontosid ei muudeta.
- Ettevalmistus toimub eraldatud Linuxi keskkonnas. Uut Maci käiku ega hosted SQL rakendamist siin ei tehta. Tegelik varasem raport mõõtis 994610155520 baiti koguruumi ja 848019922944 baiti vaba ruumi; sellest raportist ruumipuudust ei ilmne. Kasutaja vanu faile ei loetleta, tõsteta ega kustutata.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
