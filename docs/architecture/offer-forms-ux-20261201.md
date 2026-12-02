# PAKKUMISED-UX-1 — pakkumise vormid ja kerimisel laadimine

01.12.2026. Teostuse alus on tootmisse paigaldatud
`8ff620783c73a57d48eb9631282a2d00c140b605`, puu
`daf58dd9eb88fefdb308e660c76053426942062e` (2644 faili). Käesolev parandus
on ettevalmistuses; uue lähtekoodi, SQL-i ja deployment’i paigaldust see
dokument ei kinnita. Praegune vastuvõtu seis on
[`CURRENT_STATE.json`](../continuity/CURRENT_STATE.json).

## Kasutaja tagasiside ja tõend

01.12 Maci jätkuraport
`selqiro-pakkumiste-asukoha-jatk-20261201-raport-20261201-124001-d2c0ca0bdab3.json`
on 2 049 800 baiti; SHA256
`8f428058f606f3ef4dbb5d38a0212a9a0df9a5299ef34a8b2f4961eab069f8ba`.
See kinnitab 8ff6207 commit/push-i ja üht SQL rakendamist koos päris
pärast-COMMIT kinnituse ning sõltumatu verify-ga. Säilinud rakendusteste ja
build’i jätk ei korranud. Kasutaja uus Verceli pilt kinnitab sama versiooni
Ready / Production olekut. Eelnev 9b338fa aadressivaliku vastuvõtt säilib
eraldi ajaloolise kviitungina.

Pildid näitavad Mersu kuulutuse Esnat ja profiili Paidet, puuduvat lisaväljade
ja asukoha muutmisosa, avaliku laiendatud detaili piiratud loetelu,
Milline Vedu lukustatud teenusevormi, Taivo Garaaz teenuse lugemisviga koos
sama avaliku teenusega ning töövormi esmase laadimise viga. Need ei sisalda
serveri vastuseid ega vea koode. Üht konkreetset SQLSTATE’i, identiteedi
võistlusolukorda või päris kasutaja terve salvestustee õnnestumist neist
ei tuletata.

| Töö | Teostuse piir |
| --- | --- |
| Valuuta eelistus | Ainult uue tavakuulutuse kasutaja+aktiivse profiili brauserieelistus. |
| 30/25 kerimine | Kolm avalikku otsingut; serveri filtrid ja järjestus säilivad. |
| Kuulutuse lisaväljad | Sama kategooriaväljade register loomises ja muutmises; avalikus vaates kõik lubatud read. |
| Kuulutuse asukoha muutmine | Selle kuulutuse salvestatud koht; kitsas uus serveri kontrollitud kirjutus. |
| Teenuse taastumine | Taastamise tegevused enne lukustatud välju; kinnitatud avaldamine eristub lugemisveast. |
| Töö ja algkoha laadimine | Piiratud ainult lugemise kordus ning puutumata vormi teadlik algkoha korduspäring. |

## Profiili algkoht jääb eraldi otsuseks

[`offer-location-v1-20261130.md`](offer-location-v1-20261130.md) leping säilib.
Uus puutumata mustand võtab aktiivse profiili kinnitatud linna/piirkonna
koopia ühe korra. Käsitsi valik või tühjendus, taastatud mustand ning juba
püsiv avaldamiskäsk on ülimuslikud. Pakkumise Esna ei muuda profiili Paidet
ega järgmise uue mustandi algkohta. Muutmisvorm loeb pakkumise enda
salvestatud asukoha. Ettevõtte täpset aadressipunkti sellele teele ei lisata.

Teenuse ja töö algkoha tavapärase laadimistõrke järel on nüüd teadlik
„Laadi profiili asukoht uuesti” tegevus. See on lubatud ainult uuele
puutumata mustandile kehtivas omaniku kontekstis. Sünkroonne käsitsi muutmise
lipp tõkestab ka vana sündmusekäsitleja ja hilinenud vastuse. Konto/profiili
autoriteetse keeldumise järel seda tegevust ei kasutata õiguskontrollist
möödumiseks. Kinnitatud eeltäidet ei muudeta pidevaks profiili jälgimiseks.

## Valuuta eelistus

`listingCurrencyPreference.ts` loeb ja kirjutab ainult teadaoleva kataloogi
valuutakoodi. Võti sisaldab kasutaja UUID-d ja aktiivse profiili UUID-d.
Eelistus ei ole hinnakirjutuse autoriteet ega lähe teise konto/profiili
mustandisse. Salvestatud kuulutuse hind ja taastatud mustandi valuuta jäävad
oma andmeallika külge.

`useOrdinaryListingCurrency` eeltäidab puutumata uue tavakuulutuse
generatsiooni alles aktiivse konteksti kinnitamisel. Eelistust kirjutab
ainult selgesõnaline valuutavaliku sündmus. Tasuta või kokkuleppehinna valik
seda ei kustuta; selgesõnaline tühi valuutavalik eemaldab eelistuse.
Vigane väärtus või brauseri salvestusruumi erand ei katkesta vormi ega anna
vaikimisi valet valuutat. Eelistus ei sünkrooni teiste seadmetega.

## Avaliku otsingu 30/25 aken

Varasema lähteversiooni `legacyDiscoveryTypes.ts` määrab
`LEGACY_DISCOVERY_PAGE_SIZE = 30`. Vana `app/page.tsx` kasutas lõpujälgijat
`IntersectionObserver` ja `rootMargin: "700px"`. Sealt pärineb 30 kirje
maht; vana kood ei tõenda täpselt 25. kaardi käivitust. Uue teostuse
selgesõnaline 25. kaardi piir järgib kasutaja praegust soovi.

Jagatud `src/shared/discovery/` moodulid hoiavad 30 kirje lehti ja jälgivad
25. kaarti, seejärel 55., 85. jne. Järgmine päring algab siis, kui see
kaart jõuab jälgija nähtavusse. Võrgupäringud on järjestikused. Senine
loetelu jääb lisalaadimisel nähtavale ning korduvad ID-d eemaldatakse.
Filtri, vaataja või konteksti vahetus katkestab vana töö; vana edu või viga
ei tohi uude otsingusse lekkida. Lugemine on ajaliselt piiratud ning
kasutaja saab pärast tõrget ise uuesti proovida. Käsitsi „Laadi rohkem”
jääb kasutatavaks ka siis, kui automaatne jälgija ei käivitu.

Tavakuulutus säilitab olemasoleva otsingukonteksti ja tagasitee URL-i.
Seansis hoitakse ainult taastatava akna arvu, mitte kasutajate tulemusread.
Naasmisel taastatakse kuni kaheksa serverilehte; sügavam tagasitee alustab
klõpsatud lehe juurest. Teenuste senine piiratud tagasitee aken säilib.
Töö omaniku- ja profiililoendid jäävad oma 24 kirje ning senise lehitsemise
juurde; muutub avalik tööotsing. Serveri nähtavuse filtrid, konto piirid,
järjestus ja kursorid säilivad. Otsingumuutus ei vaja uut SQL-i ega lisa
kaugusotsingut.

## Kuulutuse lisaväljade ja koha muutmine

`ManagedListingDetailsCard` lisab omaniku muutmisvaatesse eraldi
„Lisaväljad ja asukoht” osa. Kategooria register ja sisendi piirid on
loomisega ühised. Kaardi oma salvestusnupp muudab selle osa; pealkirja,
kirjelduse ja hinna senine kirjutusleping säilib.

Uus `listing-details-location-v1` release lisab avalikud kitsad RPC-d
`get_my_listing_details_v1(text, uuid, uuid)` ja
`save_my_listing_details_v1(text, uuid, uuid, uuid, text, jsonb, jsonb)`
ning vajalikud privaatsed helperid. Omanik, aktiivne profiil ja konto
kontrollitakse serveris. Võrdlusräsi hõlmab kogu toorest detaili, seitset
olemasolevat atribuuti, kategooriat, asukohta ja selle seost. Muudetakse
ainult teadlikult muudetud võtmeid; tundmatud, pesastatud, arvulised 0 ja
boolean false väärtused ning muutmata vanad väärtused säilivad.

Koha muudatus kasutab olemasoleva pakkuja kinnitatud asukohatõendit ja
privaatset valikupiletit. Uus muutmiskäsk seotakse selle kuulutusega.
Profiili asukohta ning varasema avaldamise, fotode või sisu muutumatuid
kviitungeid ei kirjutata ümber. Puuduvat vana punkti ei asendata profiili
ega väljamõeldud koordinaatidega.

Kui salvestuse tulemus jääb ebaselgeks või salvestatud andmed on mujal
muutunud, peab kasutaja esmalt lugema salvestatud versiooni. Vormis olev
töö ei kao lugemisveaga. Salvestatud variandi kasutamine ja kohaliku
muudatuse asendamine on eraldi teadlik tegevus; automaatset kirjutuse
kordust ei tehta.

Avaliku laiendatud detaili senine 12 rea kärpimine eemaldatakse; kinnises
vaates jäävad esimesed kuus detaili. Serveri avalike väljade lubatud
loetelu ei laiendata. `certification_documents` ja
`online_account_included` on loomise/muutmise väljad, mida see lubatud
avalik loetelu teadlikult ei väljasta. Kõiki omaniku andmeid ei muudeta
avalikuks selleks, et kuvada rohkem ridu.

## Teenuse taastamine ja kinnitatud tulemus

Lähtekoodist kinnitatud kasutatavuse viga: taastatud pooleliolev käsk
lukustab teenuse väljad, kuid selgitus ja jätkamise tegevused olid pika
vormi lõpus. Nüüd kuvatakse need enne välju. Kehtiv avaldamispäevik ja
identiteedikontroll säilivad; välju ei avata jõuga teadmata tulemuse pealt.

Teine kinnitatud käsitluse puudus: pärast `published` vastust ebaõnnestunud
omaniku lugemine võis anda üldise salvestusvea. Sessioon eristab nüüd
salvestatud teenust selle muutmisandmete lugemisest. Kinnitatud tulemuse
juures pakutakse ainult salvestatud tulemuse kontrolli; uut avaldamist,
tühistamist või fotode uuesti valimist selle lugemisvea paranduseks ei
pakuta. Õigesti kontrollitud hilisem omaniku lugemine jätkab sama teenuse
muutmisvaates. Autoriteetse kontekstimuutuse tõke säilib.

## Piiratud ainult lugemise kordused

Uus `waitForReadRetry` on katkestatav paus, mitte päringute käivitaja.
Töö toimetaja poliitikate ja omaniku lugemine kasutavad sama olemasolevat
ajutiste lugemisvigade klassifikatsiooni nagu omaniku tööloend. Pärast
klassifitseeritud ajutist tõrget on lubatud üks 350 ms järel tehtud kordus;
katkestus lõpetab töö. Autoriteetset keeldumist ega vigast edukat vastust
automaatse kordusega ei peideta. Töö toimetaja loeb poliitikad ja seejärel
vajadusel olemasoleva töö ning kontrollib nende vahel sama konteksti.

Teenuse omaniku serverilugemine ning profiili algkoha serverilugemine
kordavad päringut ühe korra ainult vastuseks saadud ajutise lukutõrke
`55P03` korral. Ettevalmistust, valikupileti kirjutust, salvestust,
avaldamist ega SQL-i paigaldust selle mehhanismiga ei korrata. Range
vastuse parsingu ja aktiivse omaniku nõuded säilivad.

SQL-lukud ja ajutised võrgutõrked on võimalikud põhjused, mida sihitud
katsed katavad. Kasutaja piltide järgi ei ole `55P03` ega ükski muu täpne
põhjus kinnitatud. Auth-listenerite audit ei leidnud otsest asünkroonset
Supabase-kõne ummikseisu ning teenuse omaniku ümbrise ja parsingu vahel
ei leitud püsivat kujuvastuolu. Nende tõenditeta ei muudeta ühist
autentimist ega andmebaasi lukustuse arhitektuuri.

## Paigaldus ja kontrollide piir

Uus `selqiro-pakkumiste-parandused-20261201` pakett alustab kinnitatud
8ff6207 baasist. Vana aadressivaliku 9b338fa kviitung ja edukas ASUKOHT-2
raport jäävad muutmata. Uuel käigul on eraldi `offer-forms-20261201`
päevik ning `selqiro-pakkumiste-parandused-20261201-raport` koopiaprefiks.
Kopeeritakse ainult selle käigu teadaolev privaatne raport, unikaalse
nime ja räside kontrolliga; algne STOP säilib ka raporti/Finderi veaga.

Range lähteseisu kontrolli, sihitud testide ja värske build’i järel
rakendatakse ainult uut detailide/koha SQL-release’i ühe tehinguna.
Pärast-COMMIT kinnitus ja sõltumatu järelkontroll on mõlemad vajalikud
enne commit/push-i. Pelk sobiv järelseis ei asenda kadunud kinnitust ega
luba uut SQL-dispatch’i. Paigaldusjuhis on
[`OFFER_FORMS_INSTALL_20261201.et.md`](../continuity/OFFER_FORMS_INSTALL_20261201.et.md).

Lõplik ühine komplekt läbis **802/802 rakendustesti** (39 faili, 0 ebaõnnestunud, vahele jäetud või katkestatud testi). PostgreSQL 17.6 kontrollides läbis **12/12 käitumisjuhtu ja 12/12 paigaldusümbrise juhtu**; sõltumatu SQL-kinnituse parseri ülevaatus läbis 22/22 juhtu. Uuendaja isoleeritud guard-komplekt läbis **33/33 kontrolli**.

Lõplik Next.js 16.4.6 build lõpetas koodiga 0 ja sisaldab 14 nõutud route’i. Paketi `proof/app/gates.json` seob täpsed testikäsud, logid ja 2127 rakenduse/testi/SQL/config-faili räsi: enne ja pärast lõplikku koondkäiku olid sisendid samad. Dokumentatsioon finaliseeriti tulemuste järgi eraldi. Paketi kausta ja ZIP-i tervikluse tulemus esitatakse väljastamise kontrolliraportis.

Native katsete kohalik fixture ei esinda kogu hosted-andmebaasi. Muutmata tarnitav eelseisupäring lükkab selle puuduliku fixture’i tagasi; edukates ümbrisejuhtudes asendati ainult eelseisu projektsioon mälus. Uut SQL-i tootmises ei käivitatud.

Päris React StrictMode’i teenuse/töö brauserifixture’i bundle kompileerus.
Brauseri käivitus oli blokeeritud puuduva Chromiumi binaari tõttu ning
ametlik allalaadimine peatus 403-ga. Uusi brauseri kasutusjuhte läbiti 0;
SSR ja juhitud hook’i testid ei ole brauseri PASS. Kohalikud kontrollid
ei tõenda päris Geoapify, kasutaja kontode, mobiilivaate ega uue tootmise
kasutustee toimimist. Need jäävad uue raporti ja sama commit’i Ready /
Production järel eraldi vastuvõtuks.

ASUKOHT-3 lähedusotsing, ASUKOHT-4 ajutine teenusekoht, konto kustutamine,
Uudised, esiletõstmine ja reklaamid jäävad senisesse tööjärge.
