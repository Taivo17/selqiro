# Hobusekuulutuse raporti vastuvõtt ja logide jätk

10.12.2026. Rakenduse tootmisalus on endiselt `46a5e53`.
Üks praegune käsk on `docs/continuity/HOSTED_PORTAL.md`-s.

## Kasutaja käivitatud kontroll

Kasutaja raport `selqiro-pildisaatmise-kontroll-20261210-raport-20261210-102239Z-287da7b5ac0b.json`
lõppes 10:22:39 UTC / 12:22:39 Tallinn. Selle 83101 baiti ja SHA-256
`6f81e3d281c057bcdd3bf36ba047ce4b5e0ca408b453bd425b1b374d5e2ae284` on vastu võetud.
Sama raporti privaatse originaali täpne tee on uue paketi räsiga seotud sisend;
vanade Downloads-failide seast midagi ei otsita. Algset raportit ei muudeta.

Maci main/HEAD/tree, puhas tracked tööpuu ja index, kinnitatud remote, üheksa
lähtefaili ning projektiseos vastasid enne ja pärast lugemist. Keychaini
olemasolevat võtit loeti üks kord. Andmebaasi HTTP 201 vastus oli täielik
(28133 baiti), READ ONLY kontekst ja kõik valitud allikalepingud sobisid.

Valik sisaldas kahte hommikust mitteavaldatud hobusekatset. Mõlema konto,
identiteedi ja ettevalmistatud käsu seosed sobisid. Esimese foto avatud
saatmisseanss, osanõue ja täpne provider'i seanss olid olemas, kuid provider'i
osade ning objektide loendur oli mõlemal 0. Teisel fotol saatmisseanssi polnud.
See on kontrollimise hetke seis: see ei taasta varasema PUT-i HTTP-vastust.
Hiljem aegunud allkirjaaken ei tõenda, et allkiri oli algse saatmise ajal aegunud.

OSALINE tulenes logipäringust: HTTP 200 täielik 74-baidine keha klassifitseeriti
`query_error/logs_query_error`-iks. Vana piiratud validaator ei säilitanud teenuse
veateksti. Täpset live-veateksti ei esitata nüüd tagantjärele teadaolevana.
Edukat andmebaasipäringut pole vaja korrata.

## Logipäringu parandus

Vana päring kasutas ClickHouse'i scalar-WITH avaldisi (`WITH l.log_attributes…`).
Need töötasid kohaliku ClickHouse'i katsega, kuid Logflare'i avaliku lähtekoodi
`sqlparser 0.64.0` ClickHouseDialect parser lükkab täpse vana päringu tagasi:
`Expected: AS, found: . at Line: 2, Column: 6`.

Uus päring kasutab ühte `SELECT … FROM (SELECT … FROM logs …)` lauset. Täpne
4371-baidine päring läbib sama parseri ning AST → SQL → parse kontrolli.
ClickHouse 25.8.2.1 / chdb 3.7.2 juures läbivad 12 sihitud lepingu- ja
andmemootori katset. See tõendab konkreetse kohaliku ühildumatuse parandamist;
hosted parseri tegelikku versiooni ega algse 74-baidise vea teksti ei loetud.

Päring on seotud täpselt vastu võetud raporti kahe katsetunnusega ja sama
07:00–09:00 UTC ajavahemikuga. Ainult `storage_logs`, SOURCE-i täpne privaatne
objektitee, PUT/OPTIONS, 101 lugemisrida ning 100 väljastatavat rida koos
kärpimise tunnusega. Väljundis on kaheksa välja: aeg, katse, fotokoht, meetod,
HTTP-olek, sisu pikkus, piiratud provider'i veakood ja veaklass.

URL, querystring, allkiri, JWT, päised ning vaba veatekst ei kuulu väljundisse.
Päringu enda uue vea puhul säilib kinnisest loendist kategooria, tuntud
provider'i veakood või null ning string/object kuju. HTTP 403 või AccessDenied
üksi ei kinnita RLS-i viga; tühi tulemus ei kinnita saatmise puudumist.

## Kitsas uus käivitus

`selqiro-pildilogide-jatk-20261210` on uus räsikaitsega pakett; vana ZIP säilib.
Kasutatakse algse raporti täpset privaatset teed ja räsi. Maci lähte- ning
teenusesiht kontrollitakse värskelt, kuid andmebaasi uut päringut ei tehta.
Eraldi piiratud worker teeb ühe GET-i kinnitatud projekti logs-endpoint'i.
Kordust, ümbersuunamist, uut üleslaadimist, SQL-i rakendamist ega Git-kirjutust
pole. Võtit loeb muutumatu kontrollitud Keychain-moodul.

Uus privaatne päevik kasutab oma `diagnostic.lock`-i ja unikaalset jooksu.
Parenti, nonce'i, manifesti ja ühekordse worker-markeri kontroll säilib.
Raport salvestub atomaarse 0600-failina. Täpne uus Downloads-koopia, `SAADA SEE FAIL`
ning kuni 8-sekundiline Finderi valimine jäävad samaks. Koopiatõrke korral
antakse kontrollitud originaal; kirjutustõrke järel märgitakse viimase säilinud
raporti võimalik vananemine. Enne raporti loomist peatudes küsitakse STOP-rida.

## Õiguste kontrolli järeldus

Raportis olevad 14 uuritud Selqiro funktsiooni keha, deklaratsiooni,
konfiguratsiooni, omaniku, definer-tunnuse ja ACL-i räsid kattusid hoidla
deklaratsioonidega. Kümne SOURCE-i mõjutava Storage-policy normaliseeritud
tingimused, rollid ja käsud kattusid samuti. Üks identiteedi abifunktsiooni
võrdlusdeklaratsioon on hoidla olemasolevas testirakises; seda ei käsitleta
provider'i funktsioonide lähtekoodi kontrollina.

`lock_listing_creation_actor_v1.execute_writer=false` ei näita selles ahelas
puuduvat vajalikku õigust: writer kutsub lubatud `lock_multipart_context`
SECURITY DEFINER wrapper'it, mille omanik on postgres. Sealt edasi tehakse
konto- ja poliitikakontroll postgres-kontekstis. Kohalik PGlite 0.3.14 katse
muutmata rakendusfunktsioonidega andis samal ajal writer-helper-EXEC=false,
SOURCE-gate=true ning authenticated RLS INSERT=true; tehing lõpetati ROLLBACK-iga.

Auth/Storage päringukontekst oli selles katses sünteetiline. Provider'i
auth.uid(), storage.operation() ja storage.allow_only_operation() live-teostust
ning ebaõnnestunud PUT-i tegelikke JWT/path/header väärtusi see ei tõenda.
Selle raporti alusel GRANT-i ega RLS-i laiendamist ei tehta.

## Eraldi taastamisvaate parandus

Algse rakenduse värske mount'i brauserikatse kinnitas taastatud hobusetoimingu
kõrval tavakuulutuse avaldamisnupu olemasolu. See kasutustee jäi vanas rakises
katmata, sest seal alustati juba horse_offer mustandist.

Parandus seob uue vormi, ordinary tegevused ja eeltöö ühe taastamisest sõltuva
loaga. Hobusepäevik omab tööala kuni kaitstud lõppoleku/reset'ini. Journalit ei
kirjutata teise mustandisse ega muudeta ordinary mustandi contentType'i.
See UI-parandus on eraldi ettevalmistatud lähtekood; see ei paranda iseenesest
esimese foto saatmise põhjust ega tõenda avaldamist. Täpne haru ja testitulemus
on praeguses seisukirjes. Maci/Productioni rakendamist pole tehtud.

## Allikad ja tõendid

- `../continuity/horse-source-diagnostic-accepted-20261210.json`
- `../continuity/horse-source-gate-audit-20261210.json`
- `../continuity/horse-source-log-continuation-20261210.json`
- https://github.com/Logflare/logflare/blob/5a07f53177bd9154fe668a004db13f8188007047/native/sqlparser_ex/Cargo.toml
- https://github.com/Logflare/logflare/blob/5a07f53177bd9154fe668a004db13f8188007047/native/sqlparser_ex/src/lib.rs
- https://github.com/apache/datafusion-sqlparser-rs/blob/v0.64.0/src/parser/mod.rs
- https://supabase.com/docs/reference/api/v1-get-project-logs
