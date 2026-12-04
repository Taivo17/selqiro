<!-- GENERATED from docs/continuity/CURRENT_STATE.json; do not edit independently. -->
# Selqiro — praegune tööüleandmine

Seisukirje: 04.12.2026 Europe/Tallinn — 88ad336 paigaldus vastu võetud; kasutusviga kordus; TEENUS-TAASKATSE-20261204 ette valmistatud

## Praegune checkpoint

88ad336 paigaldus, üks SQL-i rakendamine ja sama versiooni Ready / Production on kinnitatud. Kasutaja uus kümne fotoga teenus jäi serveri ajutise fotomahu piirangu taha ega ilmunud avalikku vaatesse või Minu alasse. Tühjendamise järel alles jääv taastamisteade on täpselt korratud ja parandatud. Eraldi on parandatud failihoidla ühe täpse puudumisvastuse töötlemine. Need rakenduse parandused on ette valmistatud ja testitud; nende uus Maci paigaldus, tegelik mahu vabanemine ning kümne foto avaldamine on veel kinnitamata. Praeguse kogu mahu ja koristuse tõrke eristamiseks on valmis uus ühekordne lugemiskontroll.

## Lähtekood ja tõendi piir

- **Vastu võetud alus:** 88ad336195d1181366da64bf6bb632f312099a3a; puu 893a3b1b2fc12a750be0af68222a3ed704307a80; 2756 faili. Täpne Maci raport: 1605617 baiti, SHA256 c98b4b568b2c853a18e79393fd3eaa20786fa8002195b06ed46f2e9b70869cb2. 107 testi, handoff ja build läbitud; üks SQL-i paigaldus; commit/push verified. Raport ja GitHubi kogu puu on sõltumatult kooskõlastatud.
- **Paigaldus ja tegelik kasutus:** SQL-i kinnitus 04.12 kell 17.47.07 Tallinn tõendab kitsaste funktsioonide ja õiguste paigaldamist. cleanup_dispatched=false on paigaldaja oodatud tulemus, mitte hilisema koristuse veateade. Kasutaja järgnev 10 foto katse ebaõnnestus. Varasemat paigaldajat, selle SQL-i ega läbinud kontrollide ringi ei korrata.
- **Vormi tühjendamine:** ServicePublicationSession.change ühendab vana ja uue oleku. Algolekust puudus recoveryDraft:false, mistõttu väli jäi pärast reset-i true. Lisatud eksplitsiitne false nullib teate koos vormiga; vana käsu tühistamise, uue vahelehe, valuuta ja fotode kaitsed säilivad.
- **Failihoidla vastus:** webObjectHttp tunneb nüüd ära täpselt kaks senist bounded HTTP 400 puudumisvastust: kolm võtmevälja või sama vastus code=NoSuchKey väljaga. Vale kood, lisaväli, lubamatu sisu/maht, autoriseerimistõrge ja ebakindel tulemus jäävad veaks. Mahu vabastamine nõuab endiselt SQL-i sobivust, täpset kustutust, värsket lugemist ja seotud püsivat SQL-kviitungit. Tegelik tootmise vastusekuju ei ole teada.
- **Kogu mahu uus lugemine:** selqiro-teenuse-mahu-seis-20261204 loeb ühe uue READ ONLY / ROLLBACK hetktõmmise. See võrdleb kogu arvestusloendurit kõigi harudega ning näitab koristuse sobivust, alles hoitud katsete tulemusi ja RPC õigusi. Vana 266 MiB kontorühma vahesumma ei olnud kogu saldo. 10 fotot reserveerivad 290 MiB 300 MiB piiri piires; vana arvestusse jääv maht peab olema kuni 10 MiB.
- **Uus rakenduse pakett:** selqiro-teenuse-vormi-ja-failivastuse-parandus-20261204 muudab kaks rakenduse faili, kaks testifaili ja praeguse tööüleandmise. Täpne 88ad336 alus ja lõpetatud raport kontrollitakse enne kirjutusi. Uued sihitud kontrollid ja uus Maci build eelnevad commit/push-ile. See uuendaja ei käivita andmebaasi ega Storage toiminguid ega loe Supabase’i võtmehoidlakirjet.

## Tegelik kohalik katse

- 3 uut tühjendamise regressiooni ebaõnnestuvad algsel koodil ja läbivad parandatud koodil; koos 6 säiliva käitumise piiriga läbis 9/9 juhtu. Kasutatud on päris editori/hooki/sessioni koodi sünteetiliste Reacti/brauseri adapteritega; natiivset brauserikatset ei väideta.
- 40/40 uue Storage-vastuse testi läbisid. Päris konto koristuse käik jõuab mõlema täpse vastusekujuga SOURCE järel terminalse WEB-ni; puuduv/refused/vale SQL-kviitung ei anna kinnitatud lõpetamist ega järgmist tööd. Auth/RPC/Storage vastused on sünteetilised, tootmist ei puudutatud.
- Üks uus ühine Next.js 16.4.6 build läbis 20.019 sekundiga. 829 täpset aktiivset alusfaili, kaks rakenduse parandust, üheksa nõutud marsruuti ja allikate säilimine on build-proof tõendis. Sõltuvusi ei paigaldatud.
- Uue lugemiskontrolli kuus eraldatud PostgreSQLi juhtumit, üheksa puhta tulemuse validaatori meetodit ja 13 võrguühenduseta käivitaja juhtu läbisid. Need on uue diagnostika kontrollid; varasemaid rakenduse/SQL-i täisteste ega paigaldust ei korratud.

## Production / kasutajaliides

- Viimane kinnitatud tootmisversioon on 88ad336. Uuem kood on selles seisukirjes ettevalmistus. Kümne foto teenuse avaldamise edukus ei ole tõendatud.
- Kasutaja pildid eristavad vanema mustandi puuduvat brauserifotokoopiat ja uuema 10-fotose katse serveri mahutõrget. Hoiatusest ei saa järeldada, et arvuti ketas on täis. Uue katse täpseid serveri ridu ega HTTP-vastust pole veel loetud.
- Eraldi anonüümses pilvebrauseris laadisid avaliku 16 teenusega lehe esimesed kuus pilti ja Puksiirabi kolm pilti. See üks vaatlus ei kinnita katkendliku tõrke kadumist ega laadimiskiiruse paranemist kasutaja Macis. Avaliku meedia kiirus jääb lahtiseks.

## Üks järgmine töö

Esmalt käivita uus selqiro-teenuse-mahu-seis-20261204/kontrolli.py ja saada real SAADA SEE FAIL näidatud JSON. See loeb täpse 88ad336 eelseisu. Seejärel paigalda eraldi kontrollitud rakenduse parandus INSTALL-juhise järgi. Uue versiooni Ready / Production järel kontrolli üht tühjendamist ilma refreshita ja sama poolelioleva teenuse tulemust. Kogu mahukoristuse järgmine otsus tehakse uue tegeliku saldo järgi; sama teenuse korduvat uut avaldamist ei kasutata diagnostika asemel.

**Peatumisel:** Säilita uus raport, olemasolevad mustandid, lähtekood ja päevikud. Lugemiskatse ei kordu automaatselt ka teadmata tulemuse korral. Rakenduse paranduse katkenud commit/push jätkub ainult oma seotud tõendite järgi; varasemat SQL-i ei käivitata. Tegelikuks õnnestumiseks on vaja serveri kinnitust ja teenuse nähtavust Minu alas ning avalikus vaates.

## Loe ainult vajalikku

- docs/continuity/SERVICE_RETRY_INSTALL_20261204.et.md — uus lugemine, rakenduse parandus ja vastuvõtt.
- docs/architecture/service-retry-20261204.md — täpsed kaks parandust, kogu reservi arvestus ja tõendi piirid.
- docs/continuity/SERVICE_RETRY_ACCEPTANCE_20261204.json — 88ad336 kinnitatud alus ning kasutaja jätkuv tõrge. history/service-retry-base-88ad336-20261204/ säilitab kolm eelmist üleandmisfaili bait-baidilt.
- docs/architecture/terminal-upload-cleanup-20261204.md ja service-photos-loading-20261204.md — kehtivad varasemad lepingud. Konto kustutamine, ASUKOHT-3/4 ja Uudised jäävad senisesse tööjärjekorda.

## Säilivad piirid

- Kolm kontot kuuluvad kasutajale; ainult ühel on kaks identiteeti. Uus konto valib eraisiku VÕI ettevõtte. Mitme identiteedi ning ettevõtte töötajate/rollide/omandi üleandmise iseteenindus ei ole avamisulatus.
- Kolm olemasolevat kontot ja nende sisu säilivad. Konto active-only alus jääb kehtima. Konto kustutamine on pooleli ja praegu pausil; sulgemine, taastamine ega lõppkustutus ei ole aktiveeritud. Kõik omaniku kirjutused ja meedia lõppkinnitused, värske autentimine ning vana sessiooni tõke pole veel valmis. 30-päevane taastamisaken on plaan, mitte töötav konto olek.
- E-posti aktiveerimine jääb põhidomeeni selqiro.com kasutuselevõtu juurde. Saatmine, kinnitamine ja parooli taastamine peavad olema lõpuni kontrollitud enne väliseid testijaid või avalikku registreerimist ka vercel.app aadressil.
- Kasutajale kuuluvad ka selqiro.app/.io ja selkiro.com/.app/.io. Domeeni valikut uuesti ei küsita; DNS-i selles sammus ei muudeta.
- AI päringuteed jäävad suletuks. Tavaline osalemine ei sõltu Energy ostust. Riigipõhised töökuulutuse poliitikad ja senised avaldamise/vestluse lepingud säilivad.
- Kasutaja prioriteet on riigipiiriga asukohaotsing. ASUKOHT-1/1B/1C, ASUKOHT-2, PAKKUMISED-UX-1, TEENUS-TAAS-1 ja TEENUS-OLEK-1 on paigaldatud. TEENUS-FOTO-1 on paigaldatud d1ac589. TEENUS-MAHT-KORISTUS-20261204 on paigaldatud 88ad336, kuid kasutuse vastuvõtt on pooleli. Aktiivne töö on TEENUS-TAASKATSE-20261204; avalike piltide algse tõrke põhjus on veel lahtine. Konto sulgemine, Uudised, esiletõstmine ja reklaamid jäävad pausile oma tööjärjes. Reklaamija ei ole kolmas kontotüüp.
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

## Keskkond

- Maci projekt /Users/taivo/selqiro; Git https://github.com/Taivo17/selqiro.git, main. Uue töö täpne alus 88ad336. Maci uuendaja kontrollib lähtekoha/indexi terviklikkust ning muudab ainult loetletud faile.
- Next 16.4.6, React 19.2.4, Sharp 0.35.5 ja sõltuvused säilivad. Lugemispakett kasutab sama olemasolevat Supabase CLI ligipääsu ühe SQL READ ONLY päringu jaoks; rakenduse uuendaja ei loe Supabase’i võtmehoidlakirjet ega käivita SQL-i.
- Ettevalmistus, sünteetilised katsed ja build toimusid eraldatud Linuxi keskkonnas. Avalikku lehte vaadati anonüümselt eraldi pilvebrauseris. Uue paranduse Maci installi ega tegelikku avaldamist nende põhjal ei väideta.

## Ajalugu (mitte praegused käsud)

Vana sisenemisleht: `docs/archive/99_V2_HANDOFF_NEXT_CHAT.before-price-core-20261004-6df0af9.md`.
Kõik 5573 algset rida säilivad bait-baidilt; SHA-256 `667e47990a7d3cc20ff53709cb861663b4565cf1d3c830eda88e0d18e60fdb8a`.
Vanade failide NEXT/CURRENT pealkirjad ei ole tänased käivitamisjuhised.
