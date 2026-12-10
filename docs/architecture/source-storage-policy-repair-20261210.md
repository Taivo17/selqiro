# Pildisaatmise ja pooleli kuulutuse taastamisvaate parandus

Seis: 10.12.2026 Europe/Tallinn. Lähtealus on `46a5e53`.
See dokument kirjeldab ettevalmistatud parandust. Maci paigalduse, andmebaasi
muudatuse, commit/push'i, Productioni ning päris avaldamise tõendid lisatakse
nende tegeliku kinnitamise järel.

## Kinnitatud viga

Kasutaja kahes hommikuses hobusekuulutuse katses jõudis esimese foto PUT
Storage'i ja sai `403 AccessDenied`. Päringu Content-Length vastab mõlemal
juhul salvestatud algfoto mahule. Päring toimus umbes 1,3 sekundit pärast
allkirjaakna algust; hilisem 12:22 Eesti aja vaatlus, kus allkirjaaken oli
aegunud, ei ole nende esialgsete vastuste põhjus.

Logiraport: `horse-source-logs-accepted-20261210.json`. Andmebaasi varasem
õnnestunud lugemine on `horse-source-diagnostic-accepted-20261210.json`-s.
Logide jätkukäik ei korranud andmebaasipäringut ega saatnud uut fotot.

V1 sulgemise commit `88f5518` eemaldas brauseri õigused tabelitelt
`messages`, `conversations` ja `conversation_participants`. Storage'i
`objects` tabelile jäid samal ajal kaks varasemat permissive-reeglit:

- `Participants can upload message images` — INSERT;
- `Participants can view message images` — SELECT.

Mõlemad sisaldavad otsest päringut `conversation_participants` tabelile.
Kuigi tingimus piirab nende kavandatud kasutust `messages` bucket'iga,
vajab PostgreSQL viidatud tabeli SELECT-õigust juba selle päringu kontrollis.
Seetõttu katkeb ka teise bucket'i INSERT / UPSERT / RETURNING / SELECT.
Kahe reegli avaldiste SHA-256 vastab kasutaja andmebaasiraportile täpselt:
`266a26e16f00fadd7d0bb8bd2014f47a43da0de4cbe7fac69a8de454b086b089`.

Sama olukord korrati kohaliku PostgreSQL-mootoriga. Enne õiguste sulgemist
SOURCE INSERT ja UPSERT töötavad. Pärast täpset sulgemist tekib `42501:
permission denied for table conversation_participants`. Mõlema obsolete
policy eemaldamine taastab need päringud, jättes vanad tabeliõigused suletuks.
Ainult INSERT-policy eemaldamisest ei piisa, sest provider'i UPSERT kasutab
ka SELECT-kontrolli.

Varem uuritud 14 Selqiro funktsiooni ja 10 SOURCE-iga otseselt seotud policy
vastavus jääb õigeks. See varasem audit ei sisaldanud kõiki ajaloolisi
permissive-reegleid ning ei välistanud siin leitud tabelisõltuvuse viga.
Uus kontroll võrdleb raportiga kõiki 26 Storage-policy määratlust ja leiab
otsese sõltuvuse suletud V1 tabelitest täpselt nende kahe reegli juures.

## Provider'i tegelik kontrollitee

Selqiro varem kontrollitud Supabase Storage v1.83.5 lähtekoodis teeb
UploadPart enne baitide salvestamist õiguste proovipäringu:
`canUpload(isUpsert: true)` → `testPermission` → `upsertObject`.
Proovipäring kasutab INSERT-i koos ON CONFLICT UPDATE ja RETURNING-ga.
Provider teisendab PostgreSQL `42501` vastuseks `AccessDenied` / HTTP 403.
See seob kohaliku regressiooni kasutaja raporti veaklassiga.

Püsivad primaarsed allikad:

- [UploadPart kontroll](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/storage/protocols/s3/s3-handler.ts#L744-L783)
- [Uploader'i õiguste proov](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/storage/uploader.ts#L83-L105)
- [Andmebaasi proov ja UPSERT](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/storage/database/pg.ts)
- [42501 teisendamine](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/storage/database/errors.ts#L16-L24)
- [PostgreSQL 17 SELECT-policy kasutamine RETURNING ja ON CONFLICT puhul](https://www.postgresql.org/docs/17/sql-createpolicy.html#SQL-CREATEPOLICY-POLICIES-SELECT)

Hostitud teenuse käesolevat binaariversiooni ei tuvastatud. HTTP 403 üksi ei
oleks piisav tõend. Järeldus kasutab lisaks tegelikku policy/ACL-seisu,
selle täpset kohalikku kordust ja provider'i kontrollitee lähtekoodi.

## Paranduse ulatus

SQL-parandus paikneb `supabase/repairs/20261210_legacy_storage_policy/` all.
See eemaldab ainult kaks eespool nimetatud kasutuseta Storage-policy't.
V1 restrictive-piirangud, SOURCE-i oma allkirja/omaniku/katse/mahu kontrollid,
kontoõigused ja ülejäänud Storage-policy'd säilivad. Kontode, kuulutuste,
mustandite, pildiseansside ega fotobaitide ridu ei muudeta ega kustutata.

Enne kirjutamist kontrollitakse kahe policy täpset määratlust, ülejäänud
24 policy't, kolme vana tabeli suletud tabeli- ja veeruõigusi ning nende
restrictive-reegleid. Projekti/instantsi seos peab kattuma. Värske lugemise
autoriteedijälg seob seotud kataloogi, õigused ja helperid konkreetse
paigaldustehinguga. Segase või osalise seisu korral tehing peatub.

DROP-id toimuvad ühe piiratud tehinguna. Paigaldaja salvestab enne saatmist
püsiva ühe kirjutuskatse kavatsuse. Kadunud vastuse järel tehakse ainult
eraldi lugemine; sama kirjutust ei saadeta uuesti. SQL-i vastus enne COMMIT-i
ei ole iseseisev commit'i tõend. Alles eraldi verify-lugemine kinnitab
paigalduse ning säilinud autoriteedijälje.

Rakenduses muutub üks komponent, `ListingCreateIdentityForm.tsx`.
Taastatud hobusetoiming hoiab loomise tööala enda käes ka siis, kui eraldi
tavakuulutuse mustandi vaikimisi liik on `listing`. Tühja lisavormi,
teist avaldamisnuppu ega selle fototöötlust ei aktiveerita pooleli hobusekatse
kõrval. Seansi käivitumise ajal on tööala selgelt laadimisseisus.
Tavakuulutuse eraldi mustand ja vana hobusetoimingu päevik säilivad.
Selle varem kontrollitud kandidaadi üksikasjad on
`horse-create-recovery-20261210.md`-s.

## Olemasoleva keeldutud katse lõpetamine

Vanas päevikus on esimese pildi `dispatched=true`, sest päring saadeti.
Provider'is pole osa salvestunud. Senine ohutusleping kontrollib jätkamisel
saadetud osa; see ei saada sama ebaselge tulemusega PUT-i uuesti.
Seetõttu ei luba see parandus väita, et vana „Jätka” pärast SQL-i
parandust ise uue üleslaadimise alustaks. Algfotode uuesti valimine seda
päevikumärget ei muuda.

Pärast paranduse paigaldust ja uue commit'i Ready / Production kinnitust:

1. Ava samas brauseris ja sama identiteediga vana pooleli toiming.
2. Vali **Katkesta toiming** ja oota kinnitust, et toiming on katkestatud.
3. Ava **Minu ala**, olemasoleva **Mustand**-kuulutuse juures **Muuda**.
4. Vali **Lisa fotosid**, lisa fotod ja vajuta **Avalda kuulutus**.

Kinnitatud katkestamine lõpetab avaldamiskatse. See ei kustuta olemasolevat
serveris olevat hobusekuulutuse mustandit. Muutmisvaade kasutab sama
`horse_offer` ID-d ja eeltäidetud andmeid ning alustab uute fotode jaoks uut
katset. Kinnitamata katkestamist ei tohi käsitleda lõpetamisena.
Brauseri andmeid ei tühjendata ja uut koopiakuulutust pole vaja täita.

## Kontrollid ja tõendi piir

SQL-regressiooni kohalik tõend sisaldab 21 sihitud kontrolli: algne edu,
õiguste sulgemise järel tekkinud viga, kahe reegli eemaldamise järel taastunud
INSERT/UPSERT/SELECT, vana sõnumi ligipääsu jätkuv keeld ja SOURCE-i oma
värava keeldumise säilimine. Fixture kasutab sünteetilisi ridu ja helperite
piiratud asendusi; see ei ole päris foto avaldamise tõend.

Tegelike paigaldus-SQL-ide kontroll ja kviitungite lepingutestid asuvad sama
repair-kataloogi `tests/` all. Need katavad ka määratluse muutuse, osalise
seisu ja tagasipööramise tehingu sees. Täpsed arvud ja sisendräsid on
tõendifailides, mitte oletatud hostitud kontrollidena.

Rakenduse varem kontrollitud sama baitidega kandidaat läbis production-CSS-i
kasutavad kuus brauserijuhtu, 104 asjakohast varasemat testi ja build'i.
Neid ei korrata muutmata rakenduse jaoks selles ettevalmistuses. Seitse uut kitsast
taastamiskatset kontrollivad keeldutud PUT-i jätkamist ja olemasoleva mustandi
muutmise teed. Maci paigaldaja teeb muudetud lähtekoodile oma sihitud
kontrollid ja värske build'i.

Tegelikud Maci/SQL/commit/push/Productioni ja kasutaja piltidega avaldamise
tulemused on ettevalmistatud koodist eraldi tõendid. Praegune parandus ei
luba nende õnnestumist enne vastava tulemuse saamist kinnitada.
