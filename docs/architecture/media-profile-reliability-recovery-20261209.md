# V2 meedia ja avaliku profiili paranduse kaitstud jätk

Kuupäev: 09.12.2026 Europe/Tallinn. Staatus: parandatud jätku kohalikud
kontrollid läbitud; lõplik baitide pitseerimine, uus Maci/SQL-i rakendumine,
commit/push ja deployment ei ole veel vastu võetud.

## 1. Vastu võetud tegelik peatus

Algne `selqiro-v2-piltide-ja-profiili-tookindlus-20261209` pakett peatus
kasutaja Macis kell 14.17 andmebaasi eelkontrollis. Raporti SHA-256:
`ada5d43ae4677b1fd4563feb502ee8de6b9a261f1644294ad054f0b6c38e1b48`.
Raport seostub pitseeritud manifestiga
`41ffd2337c94427d4046495d97193057cc6dee0d2d30d210f7706d4aa1da2bee`.
58-kontrolliline sõltumatu vastuvõtt on muutmata kujul failis
`docs/continuity/media-profile-stopped-accepted-20261209.json`.

Raport kinnitab 46 paigaldatud faili (18 muudetud ja 28 uut), 161 nõutud
testi, handoff’i ning build’i läbimist. Build’i tõendis on 59 marsruuti
ja 64 räsitud ehitusartefakti; 332 käsku lõpetasid ning protsesside koristus
on kinnitatud. HEAD jäi `88f551859c8fc9d10247c48c0d520478202e2ec5`, index
jäi alusega samaks, stage/commit/push’i ei tehtud.

Andmebaasi poole saadeti üks ainult lugemise eelkontroll. Worker luges
täieliku HTTP 400 vastuse, 210 baiti. Sanitiseeritud klassifikaatori põhjus
oli `unsupported_sqlstate`; SQLSTATE ja vea algtekst ei ole raportis.
Seetõttu jäi andmebaasi seis raportis `unknown`, ilma usaldatud kviitungita.
SQL-i rakendamisi oli 0 ja Storage’i toiminguid 0. Rakenduse edukat kohalikku
build’i ei tohi esitada SQL-i või tootmisversiooni õnnestumisena.

Kolm eelmist jooksvat seisufaili on säilitatud bait-baidilt kaustas
`docs/continuity/history/before-media-profile-recovery-20261209-121726Z/`.
Varasemad ajalookirjed ja algne pitseeritud pakett jäävad alles.

## 2. Kinnitatud viga paketi lähtelepingus

Algne leping ootas `profile_media_private.slot_asset(uuid,text)` määratlust
esmasest failist `supabase/repairs/20261120_profile_media/apply.sql`.
Hiljem vastu võetud `68c3996215069ba491de5883de3d21653fc0143d` media-load
parandus asendas selle funktsiooni failis
`supabase/repairs/20261120_profile_media_load/apply.sql`. Vastuvõtt on
kuupäevastatud dev-log’is ning 21.11 profiili meedia ajaloos.

| Kontrollitav allikas | `pg_get_functiondef` SHA-256 |
| --- | --- |
| Esmane meedia paigaldus, vana ekslik eeldus | `5f3b6712dbabd3ae761e532b7942f4ee66e3a6b6606127bcb59fda0246cf1bb8` |
| Hilisem vastu võetud media-load parandus | `1854ad13b647f7ee040bff34bbdcda5f8ed5d7780a570c12229a541d1a17b29a` |

Hilisema lähtefaili SHA-256 on
`6bda366d85f47f487f49e8629eb2e0b8d976298c01c5d4ea36d8ebb2bb3dbae9`.
Funktsiooni keha SHA-256 on
`879ab2663f3e1124019b14b804303655fa427e5b90df3a5a46cea606950b9658`.

Hilisem abifunktsioon piirab vana URL-i 2048 UTF-8 baidiga ning lubab
ainult sobiva HTTP(S) URL-i, milles puuduvad tühikud/juhtmärgid, kurakriips
ja kasutajaandmed hosti ees. Sobimatu vana väärtus annab `NULL`.
Hallatud aktiivse pildi valik, teadlik eemaldamine ja vana välja valiku
eelistusjärjekord säilivad. Signatuur, `jsonb` tulemus, `STABLE`,
`SECURITY INVOKER`, `search_path=pg_catalog`, omanik ning täitmisõigused
jäävad samaks. Kandidaadi profiilipäring lubab ise veel kitsamalt piiratud
HTTPS URL-i või puuduvat pilti. Rakenduse meediaparandus ei vaja selle
lepinguviga parandades uusi tootmiskoodi muudatusi.

Täpses eraldatud PostgreSQL-i katses lükkab vana eelkontroll hilisema
määratluse tagasi veaga SQLSTATE `P0001`,
`public_profile_reliability_media_helper_drift: profile_media_private.slot_asset(uuid,text)`.
Ainult oodatud räsi asendamine õige hilisema räsiga lubab sama kataloogi;
tundmatu määratlus jääb keelatuks. Diagnoosi kuus kontrolli läbisid.

See tõendab vana paketi kaitse viga. **See ei tõenda, et just see veatekst
tuli Maci live-päringust**, sest raport seda ei sisaldanud. Jätkupaketi
värske eelkontroll peab kontrollima päris kataloogi täielikult; muud
lahknevust ei oletata ohutuks ega lisata lubatud erandiks.

Algse SQL-ümbrise testirakis laadis esialgse meedia abifunktsiooni ning
seetõttu ei tabanud hilisema paranduse määratlusega vastuolu. Parandatud
rakis laadib ajalooga kooskõlas oleva hilisema määratluse ning tõendab nii
selle vastuvõtmist kui ka vana/tundmatu määratluse keeldumist.

## 3. Kitsas jätkamise leping

Uus pakett on `selqiro-v2-piltide-ja-profiili-jatk-20261209`; ainus
kasutaja käsk on `docs/continuity/HOSTED_PORTAL.md`-s olev `jatka.py --publish`.
See jätkab täpselt vastu võetud peatunud tööd eraldi päevikuga.

Algne pakett, raport, päevik, varukoopiad ja õnnestunud kohalike etappide
tõend säilivad. Jätk seob end raporti, vana manifesti, tegeliku päeviku ja
poolelioleva tööpuuga ning kontrollib main/HEAD-i, indexit, remote’i,
sõltuvusi ja lähtefaile uuesti. Varasem 161 testi ja build’i tõend jääb
seotuks algse rakenduse sisenditega; seda ei kirjutata ümber uueks jooksuks.
Taaskasutus nõuab vastavate sisendite ning ehitusartefaktide uut kontrolli.
SQL-i ja jätkamise uued katsed, handoff ning pakendi terviklus saavad
eraldi tõendi. Muudetud SQL-i või dokumente ei loeta vana build’i käigus
uuesti kontrollituks.

Parandatud kaitse aktsepteerib ainult täpset üle vaadatud hilisemat
`slot_asset` määratlust koos õigete atribuutide ja õigustega. Funktsiooni
ennast ei asendata. Lubatud kirjutus on endiselt ainult
`public.get_public_profile_marketplace_v2(text,uuid,integer,integer)` keha
asendamine. Signatuur, seaded, õigused, omaniku/blokeeringu kontroll,
nähtavus, kategooria, järjestus, koguarv ja schema 3 leping säilivad.
Andmeridu ja Storage’it ei muudeta.

Jätk vajab värsket sobivat eelkontrolli ning vahetult enne kirjutust
uut kontrolli. Kestev saatmiskavatsus salvestatakse enne ühte apply-saatmist.
Rakendamise järel on eraldi ainult lugemise järelkontroll. Kui saatmise
tulemus jääb ebaselgeks, kontrollitakse olemasolevat tulemust; automaatset
teist rakendamist ega päeviku nullimist ei tehta. Alles kinnitatud
tulemuse järel lubatakse commit/push algselt kavandatud pealkirjaga
`Bound media operations and repair public profile listings`.

## 4. Tõendite järgmine piir

Algse rakenduse 30 kliendi veasüstimise testi ja korrastatud 33 DOM-testi
tõend säilib oma algse lähtepuuga. SQL-i konto- ja hobusekõlblikkuse
adapterid on sünteetilised: need ei ole kogu tootmise õiguste graafi,
prod-kataloogi ega suure samaaegsuse katse.

Parandatud SQL-i tegelik lokaalne tulemus: päring 22/22 PASS, tehinguümbris
19/19 PASS koos 67 keeldumiskontrolliga ning Python-kviitung 10/10 PASS.
Kontrollitud on täpse hilisema abifunktsiooni vastuvõtmine, vana ja tundmatu
määratluse keeldumine, määratluste/õiguste säilimine ning piiratud päring.
Tõend `sql-preparation-verification.json` on seotud lähtefailide räsiga;
SHA-256 `43d75aecf2945caf7ecf657a302e2969163a5c8cc6909317af0ab515cfc2b5cd`.
Tootmispäringuid ega paigaldaja käivitusi selles kontrollis ei tehtud.

Lõpliku veaklassifikaatori 16/16 võrgu ja paigaldajata testi läbisid. See
lubab raporteerida ainult 38 üle vaadatud fikseeritud kaitseteate seast
sobiva kontrollitud tunnuse; suvalist SQL-i veateksti raportisse ei lisata.
Tõend on `classifier/guard-error-tests-result.json`, mooduli SHA-256
`9e2521fbdd0be88f17709531b4f0935bb586567862216f046afebd329bf75505`.
Algset peatunud raportit ei klassifitseeritud ümber ega täiendatud
puuduva live-veatekstiga.

Klassifikaatori sõltumatu ülevaatus läbis 8 kontrollrühma / 677 juhtu.
Esimesel ülevaatusel leitud esimese vearea SQLSTATE-järelliite ebaselgus
ja kõrvalväljast vale kaitsetunnuse omistamine on lõplikus räsitud moodulis
parandatud. Kontrollitud tõend on
`classifier/review/review-9e2521fbdd0b.json`. Diagnostiline kaitsetunnus ei
anna kunagi luba SQL-i edu või rakendumist kinnitada.

Jätkamise raamistiku tegelik tulemus on 43/43 PASS: 35 sihitud jätkamise
katset ja 8 säilitatud tehingujuhtu. Tõend
`preparation/framework-tests-result.json` seob tulemuse täpse lähtega;
SHA-256 `8331797b73b711b60f13dee8c62dd3d2b267f67927c8c20232d5e2bfe8347309`.
Parandati vana nime-eelliitega worker-käskude kontroll; eraldi regressioon
kinnitab, et sidumata jätkamis-worker'i käsk peatab töö enne välispäringut.
Sõltumatu ainult lugemise ülevaatus on failis
`review/continuation-independent-review.json`; lisavigu selles ülevaates
ei leitud. Need katsed ei käivitanud paigaldajat, kasutaja teenuseühendusi
ega live-SQL-i.

Lõplik baitide pitseerimine ning kasutaja uus Maci/SQL-i rakendumine jäävad
eraldi kinnitada. Kohalikku `PASS`-i ei kasutata live-rakendumise asemel.

Vastuvõtuks on vaja uue jätku JSON-i, SQL-i sõltumatut kinnitust,
kontrollitud commit/push’i, sama commit’i Ready / Production ning Garaaz
avaliku profiili tegelikku kasutuskatset. Milline Vedu ja Taivo Garaaz
kuulutuste vaated peavad säilima ning profiili-/taustapildi ja sõnumifoto
kasutusteed peavad töötama ka uue versiooniga.

## 5. Kasutaja tooteidee jääb järgmiseks etapiks

Kasutaja palus enne uut arendust lõpetada pooleliolev töökindluse töö.
Valikuline tutvustus, piltidega teated ja nende ajalugu on soovitused,
mitte selle jätkupaketi funktsioon. Olemasolevad tootenäidised on päris
kirjed; kiirteate ja viimaste teadete näidistekstid on eraldi. Tulevane
Uudised koondab jälgitavate profiilide sisu serveris piiratud lehekülgedena.
