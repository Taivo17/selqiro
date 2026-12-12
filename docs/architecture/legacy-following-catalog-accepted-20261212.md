# V1 jälgimise live-kataloog: vastu võetud 12.12.2026

## Tõend ja ulatus

Kasutaja tagastas `selqiro-jalgimise-kontroll-20261212-raport-20261212-085657Z-0f818227337a.json`.
Üks kirjutusvaba käik toimus 12.12.2026 kell **10:56:49–10:56:57 Europe/Tallinn**.
Raporti SHA-256 on `2a2da7dc59dfb6c58a1ca326b7d8bde663e8d045a054194f6247d65b9ab2592d`.
Paki manifest, CLI pin, nonce'iga täpse SQL-i räsi ja pikkus kattuvad;
parser võttis kataloogi uuesti vastu ja kokkuvõte kattub. Kõik 15 käsku
lõppesid kinnitatult: seitse kohalikku Git-lugemist, üks kataloogipäring,
seitse kohalikku Git-lugemist. Lähtepuu enne ja pärast on sama `1dacd60` / `a05568e`.

**Nimetatud ulatus on täielik:** 25 funktsiooni, 10 tabelit, 5 skeemi,
12 rolli, 20 otsest liikmesust, 1 trigger ja 172 otsest sõltuvust.
Puudumisi, ülepiire ega ootamatuid ülekoormusi pole. Uut diagnostikakäiku
selle ulatuse jaoks ei vajata. Kompaktne vastuvõtt ja räsid:
`docs/continuity/proofs/legacy-following-cleanup-20261212/catalog-acceptance.json`.
Toorraportit ega funktsioonide kehasid hoidlasse ei kopeerita.

## Kinnitatud vanad jälgimisteed

Kõik neli on `postgres` omandis `SECURITY DEFINER` funktsioonid.
`PUBLIC`, `anon`, `authenticated` ja `service_role` EXECUTE-grandid on
kataloogis olemas; `anon` ja `authenticated` efektiivsed EXECUTE ning
skeemi USAGE on tõesed. V1 lehe sulgemine neid teid ei sulgenud.

| RPC | Kataloogist kinnitatud lepingupuudus |
| --- | --- |
| `get_identity_store_follow_status_v2(uuid,uuid)` | Võtab jälgiva identiteedi otse sisendist; ei seo seda autentitud konto ega aktiivse profiiliga. |
| `get_store_follow_state_identity(uuid,uuid)` | Sama kahe sisendi usaldamine; loeb ka sihtprofiili jälgijate arvu. |
| `get_store_follow_state_identity(uuid)` | Leiab aktiivse identiteedi `auth.uid()` abil, kuid ei kontrolli oodatud identiteeti, kanoonilist omandit, konto saadavust, sihtprofiili nähtavust ega blokeeringuid. |
| `toggle_store_follow_identity(uuid)` | Pime ümberlülitus; kasutab hetke aktiivset identiteeti ja sihi `created_by_user_id` väärtust. Puuduvad oodatud identiteedi sidumine ja täielikud V2 omandi/nähtavuse/blokeeringu kontrollid. |

Need on loetud definitsioonide ja õiguste leiud. Kataloog ei tõenda iga
välise HTTP kanali kaudu kasutatavust ega kuritarvitamise toimumist.

## Tabeli ja vanade seoste piir

`public.store_follows` RLS on sisse lülitatud, FORCE RLS on välja lülitatud.
`anon` ja `authenticated` omavad kõiki kaheksat inventeeritud tabeliõigust:
SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER, TRUNCATE ja MAINTAIN.
RLS ei asenda tabeliõiguste piiramist; eeskätt ei tõenda reataseme poliitika
TRUNCATE-õiguse ohutust. Eraldi veerugrante ei ole.

Viis permissive-poliitikat lähtuvad konto-ID-dest: INSERT/DELETE kontrollivad
`follower_id` vastavust kontole; SELECT lubab jälgijal või `store_owner_id`
kontol oma seoseid näha. Identiteediväljade kanoonilist kuuluvust need ei
kontrolli. UPDATE-poliitikat selles tabelis ei ole.

`follower_identity_id` ja `store_identity_id` on nullable ning ilma
identiteetidele viitavate välisvõtmeteta. Paaril on kaks unikaalset indeksit,
kuid need ei tõenda konto- ja identiteediväljade omavahelist õigsust.
Ühtegi rakendusrida ei loetud: vanade seoste arv, omanikuvastavus ja sisu
ei ole selle raportiga kinnitatud. Puuduvat identiteeti ei arvata konto
hetkeprofiili järgi ning vastuolulist seost ei muudeta automaatselt usaldatuks.

`admin_dashboard_stats()` ja `admin_identities_list()` loevad endiselt vana
tabelit ning kontrollivad `is_admin()` tulemust. Seetõttu säilivad tabel ja
selle read. Nende PL/pgSQL-kehade viited on nähtavad loetud definitsioonides;
otsene `pg_depend` ei ole kõigi tekstiliste viidete täielik nimekiri.

## Järgmise tervikliku muudatuse nõuded

1. Uus avalik leping seob autentitud konto, **oodatud aktiivse identiteedi**
   ja sihtprofiili. Eraisiku/ettevõtte kanooniline omanik ning kehtiv
   konto ja sihtprofiil kontrollitakse serveris. Vana loomisautor ega
   kliendi antud jälgija-ID ei ole omandi tõend.
2. **Jälgi / Lõpeta jälgimine** saadab selge soovitud boolean-oleku.
   Kordus ei pööra tulemust tagasi; ebaselge vastus lepitatakse lugemisega.
   Konto või profiili vahetus ei tohi rakendada vana vaate käsku uuele profiilile.
3. Nähtavus, mõlemapoolsed blokeeringud ja konto saadavus kehtivad ka
   olekulugemisel ning hilisemal Uudiste päringul. Vastastikuste jälgimiste
   lukud võetakse deterministlikus järjekorras; vastupidiste actor/target
   lukkudega ummikseisu ei lisata.
4. Sama kaitstud migratsioon sulgeb ülalnimetatud **neli vana RPC-d** ning
   aegunud API-rollide otseõigused. `service_role` vajadus vaadatakse eraldi
   läbi; aktiivseid jagatud omandi-, asukoha- või blokeeringu abilisi
   ei tühistata üldise nimefiltriga.
5. Halduslugejate sõltuvused säilivad. Vana tabeli teadmata/puudulikud
   seosed jäävad usaldamata, kuni uus leping saab täpse seose kinnitada.
   Tagantjärele oletuslikku täitmist ega vana sisu automaatset teisendust ei tehta.
6. Uue lepingu lubatud ja keelatud rollid, konto/profiilivahetus,
   blokeeringud, kordus ning ebaselge vastuse taastumine kontrollitakse
   koos vana otsetee sulgumisega. Kogu jälgimisnimekirja brauserisse lugemine
   ei ole uue voo alus; järgnev voog kasutab piiratud indekseeritud lehekülgi.
7. Paigaldus võrdleb enne kirjutamist seotud definitsioone, õigusi ja
   tabelikuju vastuvõetud lähteolukorraga ning peatub kõrvalekalde korral.
   Pärast muudatust kontrollitakse uut lepingut ja vanade teede sulgumist
   eraldi lugemisega. Töötav jälgimisnupp avatakse alles kinnitatud serverilepinguga.

## Väljalaske seis

Kasutaja lubas 12.12 valmis korrastuse GitHubi tööharule saata ja avada
mustand-PR-i. [Mustand-PR #10](https://github.com/Taivo17/selqiro/pull/10) on avatud.
Korrastus on harul `work/v1-jalgimise-korrastus-20261212`,
commit `c853633d4a8c7cfa57279ccaf0d39dfd9d9b7eaa`,
puu `a9984b3a873da1e1986add3a3a278b9c983c8597`. Paigaldatud main on
endiselt `1dacd60`. Käesolev vastuvõtt ei lisa V2 jälgimist, ei muuda
live-andmebaasi õigusi ega kinnita uut Production-paigaldust.

Järjekord säilib: **terviklik V2 jälgimine ja vana ligipääsu sulgemine →
piltidega teated → päris Uudised**. Tutvustus jääb tekstipõhiseks ning
tootenäidiste avaliku ploki lõpetamine on varem vastu võetud.
