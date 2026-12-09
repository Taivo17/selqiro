# V1 toe lõpetamine — 09.12.2026

## Otsus ja lähtealus

Kasutaja soovib lõpetada esimese Selqiro versiooni toe. Kõik senised
sõnumid, pildid ja kuulutused on testimiseks ning nende säilitamine pole
enam nõue. See otsus asendab varasema testisisu säilitamise piirangu.
Eesmärk on töökindel ja turvaline V2. Tarbetu andmete masskustutamine ei ole
vana ligipääsu sulgemise eeltingimus.

Kinnitatud lähtealus on `d80f92e7c698dc13eca9a5d7afe7e1577e2fbfa0`, puu
`d6d4b82db515e26e4ff999f05fc02ce06ee02823`, 3258 faili. Eelmine Maci
töökuulutuse uuendaja on lõpule viidud; seda ei käivitata uuesti.

## Rakenduse sissepääsud

Vana lehe komponendi sisu asendatakse. Pelk menüülingi peitmine ei sulge
otse-URL-i ega vana lehe kirjutushaake.

| Vana tee | Uus tulemus |
| --- | --- |
| `/` | Serveri 307 suunamine `/v2` |
| `/feed` | Serveri 307 suunamine `/v2` |
| `/sell` | Serveri 307 suunamine `/v2/sell` |
| `/my-page` | Serveri 307 suunamine `/v2/my-area` |
| `/messages` | Serveri 307 suunamine `/v2/messages` |
| `/messages/[conversationId]` | Valideeritud ID-ga `/v2/messages/[conversationId]` |
| `/listing/[id]` | Valideeritud ID-ga `/v2/listing/[id]` |
| `/store/[slug]` | Valideeritud ja kodeeritud slugiga `/v2/profile/[slug]` |
| Viis vana `/admin` lehte | 404 |
| `/profile` | Senine `/v2/my-area/profile` suunamine säilib |
| `/auth` | Jagatud sisselogimine; turvaline V2 tagasitee |

Päringuparameetreid vanast aadressist kaasa ei anta. Vigane identifikaator,
teepõige, eraldaja, bigint-piiri ületamine või sobimatu kodeering ei tohi
moodustada uut sihtaadressi. Sihtleht teeb oma senise õiguskontrolli.

Sisselogimise `next` lubab ainult sama rakenduse V2 aadressi. Vaikimisi on
siht `/v2/my-area`. V1 päist ei impordita enam ühisesse päiseväravasse.
V2 mobiili-, konto- ja Minu ala navigeerimine jääb V2-sse ka siis, kui
andmebaasi readiness-kontroll pole veel lõpetatud.

V2 `/admin` on praegu näidisvaade. Seda ei esitata vana päris halduse
funktsionaalse asendusena. Vana haldus suletakse 404-ga.

## Jagatud V2 sõltuvused

Säilivad `/auth`, `/api/location/search`, `/api/location/geocode`, asukoha
valimise komponent ning V2 kasutuses olev `/api/product-showcases/delete`.
V2 hobusevorm kasutab endiselt jagatud asukohaotsingut.

Andmebaasifunktsiooni `v1` või `v2` järelliide ei ole piisav põhjus selle
kustutamiseks. Mitmed praeguse V2 avaldamise, konto, profiili, sõnumi ja
meedia lepingud kasutavad nimega `*_v1` funktsioone. Olulised on tegelikud
kutsujad, serveri omanik/õigused ning funktsiooni täpne definitsioon.

`profiles.language` otsene lugemine ja keelevaliku uuendamine on praeguse
V2 sõltuvus. Selle üldine keelamine lõhuks jagatud käitumise. Ka teenuse
ja tooteesitluse salvestus ei kuulu selle paketi üldise keelamise alla.

## Vana otsekasutuse sulgemine

Juba avatud V1 vaheleht või eraldi klient võib endiselt proovida vana
Supabase kirjutust. Seetõttu on lehekoodi sulgemisele lisaks eraldi
andmebaasileping asukohas `supabase/releases/legacy-v1-retirement-v1`.

Kandidaadi täpne tegevus:

- `public.messages`, `public.conversations` ja
  `public.conversation_participants`: eemaldatakse brauserirollide ja
  PUBLIC tabeli-/veeruõigused ning lisatakse piiravad reeglid. V2 kontrollitud
  funktsioonide õigused peavad jääma toimima.
- Vana `messages` pildikaust: brauseri otsene objektikasutus suletakse ja
  kaust ei ole enam avalik. Kaustaseadete piirav reegel kaitseb nii vana
  `messages` kui ka uut `message-attachments-v2` kausta, et brauser ei
  saaks neid avalikuks muuta, ümber nimetada või kustutada.
- `listing-images` ja `identity-media`: brauseri otsesed lisamise,
  ülekirjutamise ja kustutamise teed suletakse. V2 serveris kontrollitud
  kirjutamine ning vajalik avalik pildilugemine säilivad.
- Ainult vana sõnumiliidese kasutatud
  `archive_conversation_if_all_deleted(bigint)` ja
  `restore_conversation_for_participants(bigint)` ei ole enam brauserist
  käivitatavad.

Uus V2 sõnumipiltide kaust `message-attachments-v2` jääb privaatseks.
Profiilipiltide `identity-media` on endiselt V2 hallatud avalik salvestus;
seda ei tehta pimesi privaatseks ega kustutata. V2 serveri teenuserolli
kirjutust ei asendata brauserile laiema õiguse andmisega.

Kõigi teiste vanade RPC-de ja tabeliõiguste täielikku eemaldamist selle
muudatusega ei väideta. Kataloogidiagnostika toob välja ka allesjäänud
vanad sõltuvused; neid saab sulgeda ainult V2 kutsujate kontrolli järel.
Selle sammu eesmärk on sulgeda vanad UI sissepääsud ning konkreetsed
kontrollitud sõnumi- ja meediaotseteed.

## Tehingu ja taastamise piir

Kaitstud uuendaja nõuab täpset paketti, lähtepuud, puutumata indexit,
sõltuvusi, õiget projekti ja värsket kataloogiseisu. Eelkontroll ei loe
kasutajate sõnumite, profiilide, kuulutuste ega piltide sisu.

Pärast kohalikke teste ja build'i tehakse eraldi toetatud Storage API
toiming. Vana `messages` kausta seaded loetakse, avalik kaust muudetakse
ühe `PUT /storage/v1/bucket/messages` päringuga privaatseks ning tulemus
loetakse sõltumatult uuesti. Teisi kaustaseadeid ei muudeta. Selleks
kasutatakse sama projekti olemasolevat teenusevõtit ainult piiratud
kestusega tööprotsessi mälus; võtit ei salvestata raportisse ega lähtekoodi.
Sama tööprotsess võib olemasoleva võtme lugeda Management API-st olemasoleva
Maci ühenduse kaudu. Uut võtit ei looda ega roteerita.

Otse `UPDATE storage.buckets` ei kasutata. Storage API teeb avalikust
privaatseks muutmisel ka oma vahemälu tühjendamise toimingu; paljas SQL
seda teenuse käitumist ei korda. API tulemust ei esitata kõigi CDN-servade
ega varem allalaaditud koopiate kohese kadumise tõendina.

Alles kinnitatud privaatse kausta järel seotakse SQL-i esimene eelkontroll
värske kataloogiseisuga. SQL muudab õigusi ja poliitikaid; kõik kaustade
andmekirjed peavad selle tehingu jooksul samaks jääma. Kui andmebaasileping
ei vasta tuntud kujule, jääb kausta juba kinnitatud privaatsus eraldi
raporteeritud osaliseks tulemuseks ning commit/push ei käivitu.

Nii Storage PUT kui ka SQL apply saavad enne saatmist oma kestva
saatmiskavatsuse. SQL kontrollib tehingus uuesti eeldusi ja V2 õiguste
lepingut, rakendab piirid ning väljastab pärast COMMIT-i kompaktse
tulemuskviitungi. Järgneb eraldi järelkontroll. Hiline või kadunud vastus
ei tohi tekitada teist pimedat kirjutust. Tundmatu seis peatab jätkamise.

V2 funktsioonide säilimise kontroll hõlmab definitsioone, omanikke,
õigusi ning serverirollide kasutust. Lai lubav RLS-poliitika ei tohi
tühistada uut piiravat keeldu. Tabeliõiguste kontroll hõlmab ka neid
toiminguid ja veeruõigusi, mida lihtne ridade filtreerimine üksi ei piira.

See pakett ei kustuta kontosid, Auth-kirjeid, kuulutusi, sõnumeid,
päevikuid ega objektifaile. Kasutaja loobus testsisu säilitamise nõudest;
vajaduseta masskustutust sellest automaatselt ei järeldu.

## Kontroll ja tõendi piir

Rakenduse regressioonid kontrollivad tegelikke Nexti route-mooduleid,
Reacti renderdust, URL-i valideerimist ning V2 navigeerimist. Lisaks tuleb
teha värske build ja kohaliku serveri HTTP/brauserikatse: 307 vastuse siht,
päritud päringuparameetrite puudumine, vigased ID-d, vana halduse 404 ning
V2 sisselogimisvaade. Päris kontoga tootmistoiminguid kohalikuks katseks
ei kasutata.

SQL-i katse eraldi PostgreSQL-mootoris kontrollib päriselt rolli-, ACL- ja
RLS-semantikat sünteetiliste ridadega. Fixture'i asenduskehad ei tõenda
kogu V2 päris ärifunktsioonide lõppotsast lõpuni tööd. Päris funktsioonide
määratluste säilimist kontrollib värske kataloogileping; V2 piltide ja
sõnumite tegelik kasutuskatse tehakse pärast uut deployment'i.

Ajaloolised testid, mis otsisid eemaldatud V1 lehe seest funktsioone,
asendatakse või lõpetatakse selgesõnaliselt koos selle lehe toe lõpuga.
Varasema lähtealuse muud aegunud testilepingud raporteeritakse eraldi.
Kogu portaali veatust ei tuletata sihitud testide läbimisest.

Vana avaliku pildi allalaaditud koopia, enne muutust välja antud kehtiva
allkirjastatud URL-i või CDN-vahemälu kohest tühistamist ei väideta.
Andmebaasi õiguste järelkontroll ei ole CDN-i tühjendamise tõend.

## Järgmised V2 meedia töökindluse tööd

Varasemas 09.12 auditikatses leiti eraldi paranduskohad:

1. Katkestamist eirava pildipäringu/vastusevoo kohaliku ootamise lõpetamine.
2. Kindla 400/409 tagasilükkamise eristamine teadmata tulemusega sõnumipildist.
3. Seiskunud pildi dekodeerimise ja sõnumipildi kodeerimise lõpetamine.
4. Vestluse konto-/identiteedilugemise piiritletud alglaadimine ja taastamine.

Need on V2 töökindluse tööd ja jäävad nähtavalt järjekorda. V1 sulgemine ei
paranda neid iseenesest. Serveri omanikukontrolli, pildisisu valideerimist,
räsiseoseid, revisjoni ega teadmata tulemuse taastamist kiiruse nimel ei
nõrgendata.

## Viidatud alusmaterjal

- PostgreSQL 17: https://www.postgresql.org/docs/17/ddl-rowsecurity.html
- PostgreSQL CREATE POLICY: https://www.postgresql.org/docs/17/sql-createpolicy.html
- Supabase Storage ligipääs: https://supabase.com/docs/guides/storage/security/access-control
- Supabase avalikud/privaatsed kaustad: https://supabase.com/docs/guides/storage/buckets/fundamentals
- Supabase Storage skeemi kasutuspiir: https://supabase.com/docs/guides/storage/schema/design
- Supabase kausta muutmise API: https://supabase.com/docs/reference/javascript/storage-updatebucket
- Supabase Storage teenuse kaustade muutmine: https://github.com/supabase/storage/blob/master/src/storage/storage.ts

Need kirjeldavad platvormi lepingut. Selle konkreetse portaali tegeliku
tootmisseisu tõend on uus kataloogiraport ja vastava deployment'i katse.
