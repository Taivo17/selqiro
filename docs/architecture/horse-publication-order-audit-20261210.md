# Hobusekuulutuse avaldamisaeg ja avalik järjestus

Kuupäev: 10.12.2026. Auditi lähtekoht on kontrollitud `main` commit
`87615f785f1766c541ef74e641913456343acf48`.

## Praegune seis

Parandus on 10.12.2026 vastu võetud `main 5bfe267` alusel. Maci raport kinnitab
ühe parandustehingu, 12 muudetud otsingurea `sort_at` väärtust ja eraldi
järellugemise enne commit'i/push'i. Sõltumatult loetud remote Git-puu vastab
suletud paketi puule `652c3142b2c0d9205f11ec48d8b94c654245f522`.
Kasutaja kinnitas sama versiooni Ready / Production ning kahe mustandist
avaldatud kuulutuse õige asukoha tulemuste alguses. Tõendite kokkuvõte:
[`publication-order-accepted-20261210.json`](../continuity/publication-order-accepted-20261210.json).

## Alusversioonis kinnitatud leid

Avaliku otsingu **„Uuemad enne” järjestus kasutas alusversioonis hobusekuulutuse mustandi
loomisaega**. Varem loodud mustandi hilisem avaldamine ei tõstnud seda tegeliku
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

## Rakendatud sihitud parandus

Avaliku „Uuemad enne” hobusejärjestuse aluseks on paranduse järel esimene õnnestunud
`published_at`. Ka mustandeid sisaldava, kohustusliku ajaväljaga projektsiooni
puhul sobib `coalesce(published_at, created_at)`; avaliku sobivuse kontroll jätab
avaldamata mustandid endiselt välja. Olemasolevad tuletatud hobuseprojektsiooni
read värskendati nende salvestatud avaldamisaegadest. Algset `created_at`,
esimest `published_at` ega kehtivust selleks ei muudeta. Foto- või tekstimuudatus
ei tee varem avaldatud kuulutust uueks.

Parandus asub eraldi
[`20261210_discovery_publication_order`](../../supabase/repairs/20261210_discovery_publication_order/README.md)
kaustas. Ajaloolist `discovery-location-v1` väljastust ja selle paigalduskviitungit
ei kirjutata ümber. Muutuvad kaks funktsiooni: hobuse projektsiooni ajaallikas
ning turuotsingu sisemine lehekülje konteksti versioon. Olemasolevatel tuletatud
hobuseridadel muudetakse ainult erinev `sort_at` väärtus.

## Tavakuulutuse kooskõlakontroll

Tavakuulutusel puudub `public.listings.published_at` veerg. Selle olemasolu ei
eeldata ega lisata seda paranduse käigus. Hallatud avaldamise lõplik kirjutaja
[`06_attempt_transitions.sql`](../../supabase/repairs/20261106_published_photo_addition/modules/06_attempt_transitions.sql)
loob avaliku `listings` rea alles õnnestunud avaldamisel. Üks serveriaeg `at_time`
salvestatakse nii `listings.created_at` kui ka privaatse muutumatu avaldamiskviitungi
`listing_publication_private.publications.published_at` väljale. Varasem
ettevalmistus salvestab avaldamiskatse, mitte avaliku kuulutuse rea.

Sama avaldamiskatse kordus tagastab olemasoleva kviitungi. Tavaline teksti,
detailide, asukoha, fotode või oleku muutmine ei kirjuta loomisaega ümber.
Eraldi pikendamine muudab kehtivuse lõppu. Seega on tavakuulutuse senine
`sort_at = created_at` selle avaldamistee puhul juba õige esimese avaldamise aeg
ja haru jääb samaks. Vanal kviitungita kirjel säilib teadaolev ajalooline
`created_at`; avaldamisaega ei tuletata tänasest päevast ega kehtivuse lõpust.

Teenuste ja tööpakkumiste harud kasutavad juba oma
`coalesce(published_at, created_at)` väärtust. Nende järjestust ei muudeta.

## Pooleli otsingu jätkamine

Olemasolevate ridade ümberjärjestamisel ei saa vana turuotsingu lehekülje
kursoriga usaldusväärselt jätkata. Turuotsingu sisemisse konteksti lisatakse
versioon 2; avaliku vastuse ja kursori skeem jääb versioonile 1. Teenuste ja
tööotsingu kontekst säilitab versiooni 1. Sama reegel kehtib kaugusotsingu
võrdse kauguse ajapõhisele järjestusele.

[`LocationResults`](../../src/shared/discovery/LocationResults.tsx) näitab
olemasolevat „Näita algusest” tegevust ka siis, kui lisalehekülje lugemine
ebaõnnestub juba kuvatud tulemuste juures. See kustutab vana jätkamisviite ja
laeb esimese lehekülje uuesti. Ajutise vea tavaline „Proovi uuesti” säilib.
Toorest serveriviga kasutajale ei näidata. Uue alguse puhul ei liideta vanu
ja uue järjestuse kaarte üheks tulemuseks.

## Kontrollid ja paigalduse piir

Täpsete paranduslausete 11 sisulist SQL-katset taasesitasid vea ning kontrollisid
esimese avaldamise, hilisemate muudatuste, kehtivuse, nähtavuse, riigipiiri,
võrdsete aegade, kaugusotsingu ja lehekülgede käitumist. Vana turuotsingu kursor
lükatakse tagasi, teenuste ja töö kursorid säilivad. 5001 sünteetilise rea
kontrollis luges esimese lehekülje päring indeksist 31 rida. See pole suure
samaaegsuse ega päris teenuse kiiruse mõõtmine.

Kolm kliendikatset kasutavad tegelikku komponenti, hook'i ja lehekülgede
juhtimist deterministliku testiraamistiku kaudu; need ei ole päris brauseri
ega päris kontoga katsed. Üheksa Python-kontrolli seovad täpsed SQL-failid ja
range vastuselepinguga paigaldaja. Värske Next.js build koos TypeScriptiga
läbis sünteetilise `.invalid` teenuseseadistusega. Tõendid ja allikate räsi:
[`tests/discovery-publication-order/proofs`](../../tests/discovery-publication-order/proofs/).

Maci paigaldaja kontrollib kinnitatud lähtepuud, teeb sihitud kontrollid ja
värske build'i, loeb täpse andmebaasiseisu, teeb ühe piiratud parandustehingu
ning kinnitab tulemuse eraldi lugemisega. Tehing lukustab lühidalt mõlemad
hobuseprojektsiooni käivitavad tabelid ja tuletatud otsingutabeli. Ootamatu
skeemi, õiguse, kirje, puuduva projektsiooni või ebaselge vastuse korral
commit'i ja push'i ei tehta. Täielik tehingukaitse ning tõendi piir on
paranduse README-s.

## Tõendi piir

Algne põhjuse audit põhines lähtekoodil ja kasutaja kuvatõmmistel. Järgnenud
Maci raport seob kolm tegelikku SQL-päringut suletud lähtefailide ja range
vastuselepinguga. Sõltumatu järelpäring kinnitab parandatud kataloogi ja ridade
lepingut; paranduse käigus ei eksporditud kuulutuste ega kontode ridu.
Vastuvõtuaudit ise uusi andmebaasipäringuid ei teinud ega lugenud kahe konkreetse
kuulutuse ajavälju eraldi välja. Ready / Production ja lõplik avalik järjestus
on kasutaja kuvatõmmise ning tegeliku kasutuskatse tõendid. Need ei ole
assistendi uue live-brauserikatse ega Verceli API tulemused.

Rakendus, SQL ja kasutaja nähtud järjestus on selles ulatuses **vastu võetud**.
87615f7 fotoparanduse varasem vastuvõtt säilib. Selle paranduse paigaldust ega
edukaid foto- ja avaldamiskatseid ei ole vaja korrata.
