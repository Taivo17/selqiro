# Avaliku kuulutuse vastuse avatari parandus — 05.12.2026

## Probleem ja tõend

Kasutaja täpsustas aeglaseks menüüst „Kuulutused” avaneva loendi (tema hinnang 10–15 s). Piiratud anonüümne RPC lugemine ületas 8 MiB kaitsepiiri; selles kordus identne 3 090 951-baidine inline data:-avatar. Uue hallatud V2 kuulutuse 205 detail oli 3 092 700 baiti, millest avatar moodustas 99,943%. Otsingukaart avatari ei kuva; senine kliendiparser lükkab data:-väärtuse pärast allalaadimist kõrvale. See põhjendab vastuse mahu vähendamist, aga ei tõenda kogu brauseriviivituse jaotust.

05.12 kell 14:09 tehtud eraldi READ ONLY / REPEATABLE READ / ROLLBACK inventuur kinnitas nelja kehtiva funktsiooni täielikud definitsioonid ja metadata ning nende vastavuse kontrollitud kandidaadi lähtealusele. Algne raport jääb privaatseks; räsiga tõend on vastuvõtudokumendis.

## Üks kitsas muudatus

`seller_avatar_url` võti ja kogu senine vastuse kuju säilivad. Väljastamisel kasutatakse ainult järgmist avaldist:

```sql
CASE WHEN avatar_value ~* '^[[:space:]]*data:'
     THEN NULL ELSE avatar_value END
```

Algav data:-skeem sobib sõltumata tähesuurusest ja algavatest tühimärkidest. Muid väärtusi ei lühendata ega teisendata ning uut URL-ide lubatud loendit ei lisata. Senine range kliendiparser jääb alles. Profiili algne avatar on andmebaasis muutmata.

| Funktsioon | Muudetud väljundeid |
|---|---:|
| `get_public_listing_detail_v1(text)` | 1 |
| `search_public_listings_v1(text,text,text,text,text,text,integer,integer)` | 1 |
| `search_public_listings_v2(text,text,text,text,text,text,integer,integer)` | 1 |
| `search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)` | 2 |

Kõik WHERE-tingimused, järjestus, leheküljed, avaldamise päritolu, konto/sisu nähtavus, blokeeringud, identiteedi- ja omanikukontrollid, turupiir, hinnad, asukohad ja galerii väljad säilivad. Funktsiooni allkiri, vaikeväärtused, omanik, SECURITY DEFINER, search_path, ACL ja tegelikud EXECUTE-õigused kontrollitakse enne ja pärast. `service_role` senine erisus search-v1 puhul säilib; uusi õigusi ei anta.

## Paigaldus ja tõend

Uus repair asub `supabase/repairs/20261205_public_avatar_projection/`; ajaloolisi rakendatud release-/migration-faile ei muudeta. Enne kirjutusi kontrollitakse täpne Maci/Giti alus ja pilve projekt/instants ning kataloogi üks kolmest võimalikust seisust: enne, pärast või mittevastav. Rakendaja aktsepteerib ainult manifestiga seotud terviklikke seise.

Üks SQL-tehing võrdleb täpset lähtekataloogi, asendab neli definitsiooni ning kontrollib täpset lõppkataloogi. Tehingu advisory lock väldib sama uuendaja paralleelseid rakendusi. Kui olemasolevad õigused lubavad, võetakse lisaks ainult nelja pg_proc rea lukud; privileege selleks ei muudeta. Ilma rea lukustamise võimaluseta ei väideta kaitset teise haldaja samal ajal käsitsi tehtud DDL-i vastu; paigaldamise ajal ei tehta teist skeemimuudatust.

Käivituspäevikus salvestatakse rakendamiskavatsus enne mutatsiooni saatmist. Sama HTTP-vastus ei tõenda COMMIT-i: see kinnitatakse eraldi READ ONLY järelpäringuga. Ebaselge tulemuse järel mutatsiooni pimesi ei korrata. SQL võib olla kinnitatud ka siis, kui hilisem Git push peatub; raport ja jätkamise olek peavad seda eristama. Seejärel tehakse kitsas commit/push ja kontrollitakse Vercelit ning päris lehte eraldi.

## Kontrollid ja piirid

Kandidaadi 82 native PostgreSQL 17.6 kontrolli võrdlevad 20 stsenaariumis teisi välju, õigusi ja nähtavust ning profiilibaitide säilimist. Sünteetiline 3 090 951-baidine avatar kahandas testvastuse üle 9 MB-lt alla 20 KB; see ei ole tootmise ajavõit. Uue paigaldusümbrise, jooksutaja ja paketi täpsed tulemused on `LISTING_SPEED_ACCEPTANCE_20261205.json` ning välise paketi kontroll.json failis. Macis tehakse üks värske build; brauseri tegelik avanemisaeg kontrollitakse pärast paigaldust.

Vana testsisu kustutamine ei lahenda seda viga, sest see esineb ka uuel V2 kirjel. 300 s piltide / 60 s otsingu-detaili vahemälu, 100 000 kasutaja jõudlus, konto sulgemine ja kuulutuse eesmärgi liigid jäävad eraldi. Omanikuvaated ning eraandmed ei muutu jagatud avalikuks sisuks.
