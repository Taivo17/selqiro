# Avalike piltide konto saadavus — 05.12.2026

## 05.12 vastuvõtu täiendus

Allpool olev ettevalmistuse kirjeldus on r2 ajalugu. Sama kandidaat on nüüd
e8235d6 lähtekoodis ning tegeliku jooksu eraldi readback kinnitab kolme SQL-funktsiooni
commit’itud olekut. Kasutaja kinnitas kiiret pildikasutust; Verceli Ready / Production
ja GitHubi vastavus on vastu võetud. R1/r2 pakette ega teste ei korrata.

Konto sulgemist ei aktiveeritud. Piiratud omaniku päris HTTP-katse, sama CDN-kirje
täpne aegumine, vana V1 otselingid ja 100 000 kasutaja koormus on endiselt eraldi
tõendamata piirid. See täiendus on checkpoint’is järgmise lähtekoodisammu jaoks,
mitte eraldi praegu Macis rakendatud dokumendimuudatus.

## Eesmärk ja lähtealus

Commit `3631bab02d4080ad4f59f6cfcbd874b626344da1` on vastu võetud lähtealus. Selle
300 sekundi CDN-poliitika on tootmises ning kasutaja kinnitas kümne pildiga teenuse
suure pildi ja pisipiltide avanemist umbes 1–2 sekundiga. Uus SQL-parandus on
ette valmistatud; selle Maci rakendamine, pilve COMMIT ja uus commit/push selguvad
alles vastava käivituse raportist.

Avalikud sisuvaated arvestavad olemasoleva
`account_lifecycle_private.account_is_available(uuid)` tulemusega. Senine kolme
hallatud pildiliigi seosekontroll kontrollis avaldamist, identiteeti, praegust
galeriisse kuulumist ja faili päritolu, kuid ei kontrollinud kontot samal viisil.
Uus parandus lisab selle ühe olemasoleva reegli avaliku pildi sobivusse.

## Esimese käivituse STOP ja r2 parandus

05.12.2026 kell 17:31:50 Tallinn lõppes esimene käivitus
`DATABASE_EXACT_BEFORE_REQUIRED` juures. Raport kinnitab ühe lugemispäringu,
kolme sihi täpse lähteoleku ja `scope_valid=false`; lähtefailide muutmine, build,
SQL-i rakendamine ning commit/push ei alanud. Privaatsed jooksufailid säilisid.

Ettevalmistaja oli jätnud `listing_publication_private.require_actor(uuid,uuid)`
oodatud ACL-ist välja olemasoleva `selqiro_listing_contact_writer_v1` EXECUTE’i.
Seda õigust tõendavad kinnitatud `40_read_models_and_owner.sql` ning tegelik
22.11 kataloog. R2 muudab ainult selle sõltuvuse `acl` ja `resolved_acl` ootust;
tootmises uut õigust ei anta. Kõigi kolme sihtfunktsiooni kandidaadid on r1-ga
bait-baidilt samad. Ülejäänud 17 sõltuvust vaadati lähtepõhiselt uuesti üle.
Vana koondvastus ei tõenda, et leitud ootusviga oli ainus praegune pilveerinevus.

SQL-i kviitungi lähteraport on tegelik STOP-raport SHA-256
`60ed00558bd87eaea3fe8cfa31bbb4b3397e9b9c37ed204d7d5b1ed351bf9606`.
See tõendab kolme sihi lähteolekut, mitte kogu sõltuvusulatuse vastavust.
Lähteinventuuri edukas raport jääb eraldi `66a0f981…` tõendiks.
Parandatud sõltuvuste ootus tuleb kinnitatud lähtekoodist, ajaloolisest tegelikust
kataloogist ja PostgreSQL 17.6 kompileerimisest; värske pilve eelkontroll on kohustuslik.

Verify lisab 16 nimetatud kontrolli, 18 sõltuvuse täpsed erinevad väljad,
14 veeru ja nelja võtme tulemused. Funktsiooni definitsioon lisatakse ainult
definitsiooniräsi erinevuse korral kuni 16 KiB ulatuses; ACL-i erinevus üksi
definitsiooni ei väljasta. Definitsioon hõlmab keha kõrval ka funktsiooni atribuute.
Tegu on piiratud kataloogilugemisega, mitte konto-, Auth- ega sisuridade raportiga.
Diagnostika ei asenda rangeid enne/pärast tingimusi ega muutu automaatselt ootuseks.

Verify on 41 928 baiti, apply 120 877 baiti. Olemasolev 128 KiB päringupiir ja
võtmehoidla/HTTP töötlus säilivad. Apply vastus jääb kompaktseks ja ajutiseks,
kuni eraldi read-only tehing kinnitab commit’itud oleku.

## Kolm asendatavat funktsiooni

| Funktsioon | Muudatus |
|---|---|
| `public.get_public_listing_media_binding_v1(uuid,integer)` | Avalik päring peab lisaks senistele tingimustele leidma saadaval konto. |
| `horse_publication_private.media_binding(uuid,integer,boolean,uuid)` | Kontotingimus lisandub ainult `p_public` harusse. |
| `service_publication_private.media_binding(uuid,integer,boolean,uuid)` | Kontotingimus lisandub ainult `p_public` harusse. |

Eraisiku konto leitakse `identities.user_id` kaudu. Ettevõtte konto leitakse
`identities.business_account_id → business_accounts.owner_user_id` kaudu.
See on ettevõtte praegune haldaja, mitte faili kunagi üles laadinud kasutaja.
Üleslaadija jääb muutmata ajaloolise avaldamis- ja failipäritolu tõendi osaks.
Liikmelisust, töötajate rolle ega konto üleandmise iseteenindust ei lisata.

Kontroll kasutab sama päringu andmevaadet nagu pildi senised sobivustingimused.
Pildi serverihalduri olemasolev korduskontroll pärast failitoimingut säilib.
Seitsme välja vastus, avaldamise seosed, praeguse galerii liikmesus, faili räsi,
valmisoleku ning koristusoleku kontrollid säilivad. Omaniku haru ja RPC-d,
funktsioonide omanikud, õigused, `SECURITY DEFINER` ja `search_path` säilivad.

## Kiirus ja konto piirangu jõustumine

TypeScripti pildihaldurit ega HTTP-päiseid selles paranduses ei muudeta.
`Cache-Control: public, max-age=0, must-revalidate` ja
`Vercel-CDN-Cache-Control: public, max-age=300, must-revalidate` säilivad.
CDN-i olemasolev sobiv vastus võib seega püsida oma järelejäänud värskusaja;
uue lähtepäringu sobivus arvestab konto hetke saadavust.

Umbes viis minutit on valitud toote kompromiss, mitte tõendatud üleilmne täpne
kustutamise tähtaeg. Pooleliolev päring, juba avatud brauserivaade, allalaaditud
koopia ning vana V1 otse-URL on eraldi piirid. Viimane HTTP-katse näitas CDN HIT-i,
kuid sisenemispiirkond muutus, mistõttu sama vahemälukirje aegumine jäi tõendamata.
See parandus ei aktiveeri konto sulgemist, ei muuda kontoolekuid ega kustuta faile.

## Rakendamise leping

Uuendaja kasutab projekti `/Users/taivo/selqiro` ning 3631bab täpset 2822 faili
inventuuri. Enne kirjutusi kontrollitakse haru, HEAD-i, tööpuud/indexit, remote'i,
lähtefaile, olemasolevaid sõltuvusi ja Supabase'i projekti viidet. Seejärel tehakse
sama käivituse read-only kataloogipäring kinnitatud projekti ja instance'i piiril.

Oodatud SQL-kataloog on pärit täpsest lähtekoodist, mis koostati PostgreSQL 17.6-ga
eraldi sünteetilises skeemis. See ei ole eelnev pilve vaatlus. Maci lähteraporti
SHA-256 `66a0f981ec98791334caf2d9c1165c0647cf105f4c450934bdfcbd05444bed8d`
seob lähteinventuuri; pilve vastavust tõendab ainult värske eelpäring.
Ühe muutmata hobuse sisuhetktõmmise abifunktsiooni keha on säilinud varasemast
kataloogitõendist ning ka see peab värskes päringus täpselt vastama.

Kontroll hõlmab kolme muudetava funktsiooni täielikku metaandmestikku, keha räsi
ja õigusi, 18 muutmata sõltuvust, projekti/instance'i, valmisolekulippe,
Storage'i privaatse kausta olemasolevat lepingut ning konto/omaniku seose 14 veeru
ja nelja primaarvõtme skeemi. Tundmatu erinevuse korral peatub uuendaja enne
lähtefailide ja SQL-i muutmist. SQL-i ei kohandata automaatselt tundmatule olekule.

Lähtefailide rakendamise järel tehakse genereeritud üleandmise kontroll ja üks
värske build. Enne ainsat SQL-katset salvestatakse püsiv käivituskavatsus.
Ühes tehingus kontrollitakse lähteolekut uuesti, asendatakse kolm funktsiooni ja
kontrollitakse tulemust. Eraldi read-only tehing peab kinnitama commit'itud
lõppoleku; HTTP-edu või tehingus saadud SELECT seda üksinda ei tõenda.
Ebaselge tulemuse järel tehakse ainult lugemisega selgitamine, kirjutust ei korrata.

Tehing kasutab nõuandelukku ning täpseid eel-/järelkontrolle; kui olemasolev
`pg_proc` UPDATE-õigus lubab, lukustatakse lisaks ainult kolm sihtkirjet.
Uusi õigusi ei anta. Ilma selle lisalukuta eeldab kontroll, et samal ajal ei tehta
koordineerimata hooldus-DDL-i. See ei ole üldine kõigi võimalike DDL-võistluste garantii.

SQL jõustub kinnitatud andmebaasitehinguga, sõltumata hilisema Git-push'i või
Verceli seisust. Uuendaja säilitab need etapid raportis eraldi. Ükski konto,
kuulutus, sõnum, pildifail ega varasem raport ei kuulu kustutamisele.

## Kontrollid ja tõendi piir

R2 jaoks läbiti 19 uut PostgreSQL 17.6 kataloogi/diagnostika/tehingu juhtumit
ning 19 uut käivitaja parsimise ja preflight-piiri kontrolli. RLS-iga kaitstud
28 tabelit keelasid rea lugemise; tavaline verify läbis ja otsene Auth-lugemine
andis oodatud vea. Andmebaasi omanik polnud superuser ning pg_proc UPDATE-õigus
puudus. Kinnitati tagasipööre pärast kahte asendust, kolme asenduse COMMIT,
sõltumatu lugemine, muutmata 18 sõltuvust ja 30 sünteetilise tabeli andmete säilimine.

Kolme muutmata kandidaadi varasemad 198 käitumisjuhtu on taaskasutatud tõend;
neid r2 jaoks ei korratud. Samuti ei korratud varasema käivitaja 12 ja 41 juhtu.
Uus parsimistest kasutab tegelikke sünteetilisi SQL-kviitungeid, kuid simuleerib
Maci töövoo eelkontrolli; see ei käivita tootmise HTTP-d, võtmehoidlat ega build’i.


Päris PostgreSQL 17.6 katsetes kasutati sünteetilisi kontosid, kuulutusi ja pilte.
Kontrolliti saadaolevat eraisikut/ettevõtet, Auth-piirangut ja eemaldatud/missing
kontot, praeguse ettevõtte omaniku seost, omaniku teed, galerii ja päritolu keelde,
värsket kataloogi, õiguste/sõltuvuste/valmisoleku erinevusi ning tehingu tagasipööret.
Täpne juhtumite loend ja tegelikud väljastused on paketi kontrolltõendis.

Sünteetiline skeem ei tõenda kogu tootmisskeemi RLS-i, triggereid, konto sulgemise
töövoogu, CDN-i üleilmset tühjenemist ega 100 000 kasutaja koormustaluvust.
Maci build, tegelik SQL COMMIT, commit/push, Vercel ja avalik kasutustee tuleb
vastu võtta igaüks oma tõendi järgi. Põhjendamata laiu kordusteste ei tehta.

Rakendusfailid: `supabase/repairs/20261205_account_media_availability/`. Uuendaja eraldi SQL-failid peavad olema sinna
commit'itavate failidega bait-baidilt võrdsed.
