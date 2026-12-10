# Hobusekuulutuse avaldamisaeg ja avalik järjestus

Kuupäev: 10.12.2026. Auditi lähtekoht on kontrollitud `main` commit
`87615f785f1766c541ef74e641913456343acf48`.

## Kinnitatud leid

Avaliku otsingu **„Uuemad enne” järjestus kasutab hobusekuulutuse mustandi
loomisaega**. Varem loodud mustandi hilisem avaldamine ei tõsta seda tegeliku
avaldamisaja kohale. See selgitab kasutaja tähelepanekut, et äsja avaldatud
mustand jäi teiste kuulutuste taha.

Tegelik kasutusel olev päringutee on
[`V2ProductDiscoveryPage`](../../components/v2/products/V2ProductDiscoveryPage.tsx)
→ [`ListingSearchPage`](../../src/features/public-listing-search/components/ListingSearchPage.tsx)
→ [`searchMarketplaceByLocation`](../../src/shared/discovery/locationSearchClient.ts)
→ `search_public_marketplace_location_v1`.

[`03_projection.sql`](../../supabase/releases/discovery-location-v1/03_projection.sql)
funktsioon `discovery_private.refresh` võtab hobuse haru järjestusaja väljast
`horse_offers.created_at` ja salvestab selle tuletatud tabeli
`discovery_private.offers.sort_at` väljale. Hobusekirje muutmise päästik värskendab
projektsiooni ka avaldamisel, kuid võtab endiselt sama loomise aja.
[`05_search.sql`](../../supabase/releases/discovery-location-v1/05_search.sql)
kasutab kogu riigi tulemuste järjestamiseks `sort_at DESC`; ka lehekülje kursor
tugineb sellele ajale. Asukohapõhises otsingus on esmane järjestus kaugus ning
sama aeg on järgmine järjestusvõti.

## Ajaväljade tähendus

| Väli | Tähendus ja säilitamise reegel |
| --- | --- |
| `created_at` | Algse mustandi või kirje loomisaeg. Avaldamisel tuleb see ajaloona säilitada. |
| `published_at` | Esimese õnnestunud avaldamise serveriaeg. Hilisem muutmine säilitab selle. |
| `updated_at` | Viimase muudatuse aeg. Seda ei tule kasutada kuulutuse esmakordse avaldamise ega avaliku uudsuse asemel. |
| `active_until` | Kehtivuse lõpp. Esmakordsel avaldamisel 90 × 24 tundi avaldamisajast; pikendamine on eraldi toiming. |

Hobuse avaldamise kirjutaja
[`02_commands.sql`](../../supabase/repairs/20261108_horse_confirmation_reuse/02_commands.sql)
võtab lõpliku kirjutamise ajal serveriaja `t := clock_timestamp()` ning määrab
`published_at = coalesce(h.published_at, t)`. Esmakordsel avaldamisel määrab sama
kirjutaja `active_until = t + interval '2160 hours'`. Seega ei tulene kinnitatud
järjestusviga sellest, et kirjutaja asendaks avaldamisaja mustandi loomise ajaga.

Varasema puuduva kehtivusaja korral kasutab
[`01_lifecycle_core.sql`](../../supabase/repairs/20261108_horse_lifecycle/01_lifecycle_core.sql)
reeglit `coalesce(active_until, published_at + interval '2160 hours')`.
[`02_owner_actions.sql`](../../supabase/repairs/20261108_horse_lifecycle/02_owner_actions.sql)
pikendab kehtivust eraldi kasutaja toiminguga. Selle auditi järgi ei kuluta
mustandina seismine esmakordse avaldamise 90-päevast kehtivusaega.

## Mida kasutajaliides näitab

Avalik [`SearchResultCard`](../../src/features/public-listing-search/components/SearchResultCard.tsx)
ei kuva praegu kuupäeva ega kellaaega. Kasutaja tähelepanek puudutab nähtavat
järjestust. Ka [`PublicHorsePage`](../../src/features/horse-offer-public/components/PublicHorsePage.tsx)
ei kuva avaldamisaega, kuigi
[`avaliku hobuse andmemudel`](../../src/entities/horse-offer/model/publicHorse.ts)
loeb `published_at` ja `active_until` eraldi väljadena.

Omaniku [`detailvaate`](../../src/features/horse-offer-detail/components/OwnerHorseOfferDetailPage.tsx)
ajaloo „Loodud” kasutab `createdAt` ja „Viimati muudetud” `updatedAt` väärtust.
„Loodud” juures on mustandi loomisaeg õige. Avaliku otsingu
[`kaardivastus`](../../supabase/releases/discovery-location-v1/04_readers.sql)
tagastab hobuse puhul samuti `created_at`; selle välja tähendust ei tohi
vaikselt avaldamisajaks ümber nimetada.

## Järgmine sihitud parandus

Avaliku „Uuemad enne” hobusejärjestuse aluseks peab saama esimene õnnestunud
`published_at`. Ka mustandeid sisaldava, kohustusliku ajaväljaga projektsiooni
puhul sobib `coalesce(published_at, created_at)`; avaliku sobivuse kontroll jätab
avaldamata mustandid endiselt välja. Olemasolevad tuletatud hobuseprojektsiooni
read tuleb värskendada nende salvestatud avaldamisaegadest. Algset `created_at`,
esimest `published_at` ega kehtivust selleks ei muudeta. Foto- või tekstimuudatus
ei tee varem avaldatud kuulutust uueks.

Paranduse kohustuslik kooskõlakontroll hõlmab tavalisi kuulutusi:
`03_projection.sql` kasutab ka nende puhul praegu `listings.created_at`.
Enne ühise järjestusreegli muutmist tuleb kontrollida tavaliste kuulutuste
esimese avaldamisaja tegelikku allikat ja andmelepingut; selle auditi põhjal ei
eeldata `listings.published_at` veeru olemasolu. Teenuste ja tööpakkumiste harud
kasutavad juba oma `coalesce(published_at, created_at)` väärtust.

## Tõendi piir

Audit põhineb lähtekoodil ja selgitab kuvatõmmistel nähtud järjestust. Nende kahe
konkreetse kuulutuse elava andmebaasi ajavälju selles auditis uuesti ei loetud.
Siin kirjeldatud järjestusparandust **ei ole veel teostatud ega avaldatud**.
Rakendust ega SQL-i ei muudetud ning teste ei käivitatud.
