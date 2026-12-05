# Üldkuulutuse tehinguliik — üks praegune V2 leping

Seis: 05.12.2026 Europe/Tallinn. Teostus on ette valmistatud lähtealuselt
`e8235d6a027300d3c352f2ca4dc72398b30f9aff`. See dokument ei kinnita uut
Maci rakendust, SQL commit'i, Git push'i ega Verceli deployment'i.

## Otsus ja ulatus

Kasutaja on ainus testija ning lubas V1 lehe ja vanade brauserivastuste toe
kõrvale jätta. Uued vormid ja lugejad kasutavad üht praegust lepingut.
Puuduva valmisoleku korral ei avata vana otse tabelisse kirjutavat muutmisvormi.
SQL-funktsiooni nimes olev `_v1` ei tähenda, et seda võiks kustutada: paljud
on praeguse V2 ühised õiguste, avaldamise, raha või fotode funktsioonid.

Kasutajate loodud kuulutusi, pilte, kontosid, vestlusi ja päevikuid see pakett
ei kustuta. V1 testsisu kõrvaldamine vajab eraldi täpset loendit. Uusi
ettevõtte liikmerolle või mitme identiteediga tavakontot siia ei lisata.

## Andmete tähendus

Tehinguliik on hinnast ja esemekategooriast eraldi. Kujul:

```json
{"version":1,"transaction_kind":"rent","rental_period":"day"}
```

| Liik | Hind | Kuvamine |
| --- | --- | --- |
| `sale` | fixed / negotiable / unspecified | Müügihind või hinna puudumine |
| `wanted` | fixed / negotiable / unspecified | Ostueelarve; summa on ülempiir |
| `free_transfer` | ainult free | Tasuta üleandmine |
| `rent` | fixed / negotiable / unspecified | Renditasu; fixed vajab perioodi |

Perioodid on tund, päev, nädal, kuu ja aasta. Muul liigil on periood alati null.
Kokkuleppe- või määramata renditasu puhul on periood valikuline.
Hobuse senised viis eraldi liiki ja hobuse hinnamudel säilivad. Hobusekategoorias
kasutatakse senist hobuse liigi filtrit. Üldotsingu ühine filter seob olemasoleva
hobuse lease-liigi rendiga; co_rider ei muutu automaatselt rendiks.

Vanad V1 ja V2 kirjed jäävad `terms: null`. Pealkirjast, kategooriast, hinnast,
numbrist 0 või tühjast hinnast ei tuletata automaatselt uut tehinguliiki.
Uue kuulutuse puhul peab kasutaja liigi valima. Vana kuulutuse muude andmete
parandamine võib jätta liigi määramata; kord määratud liiki ei saa tagasi nulliks
kustutada. Hinnad liiguvad jätkuvalt täpse kümnendmurru tekstina ja olemasolevad
valuuta täpsusreeglid jäävad raha autoriteetseks kontrolliks.

## Üks rendikategooriate allikas

`src/entities/listing/model/listingRentalPolicy.json` määrab lubatud
kategooriate harud. TypeScript kontrollib tervet kategooriateed olemasoleva
registri vastu; SQL-poliitika genereeritakse samast JSON-ist. Kontrollitakse ka
kõigi praeguste lehtkategooriate vastavust. Segasisuga home_garden juurkategooria
üksi ei luba renti; seemned, põllusaadused, loomasööt ja kütused on välistatud.
Uus tundmatu kategooria ei saa rendiõigust juhusliku tekstiprefiksi järgi.

## Salvestamine ja jätkamine

Avaldamise senine muutumatu canonical payload jääb versiooniks 1. Terms
salvestatakse eraldi privaatse seosena enne avaldamist. Korduva sama käsu
terms või sisu erinevus lükatakse tagasi. Vana v1/v2 päevik ning vana pooleli
olev katse võivad jätkuda oma tegeliku, määramata tehinguliigiga. Neid ei
kirjutata tagantjärele ümber. Valmis avaldamise kviitung jääb samaks.

Muutmisvorm loeb täieliku omaniku hetktõmmise, hinna revision'i, terms_revision'i
ja kategooriatee. Hinna või liigi muutmine saadab mõlemad väärtused ja mõlemad
võrdlusversioonid ühes käsus. Ainult pealkirja muutmine ei kirjuta raha ega liiki
üle. Kahe vahelehe võistluses peab võitma üks terviklik käsk; teine saab konflikti.
Tundmatu salvestustulemuse järel tehakse eraldi lugemine, mitte automaatne uus
kirjutus. Kohalikku sisendit ei asendata salaja uuema serveriversiooniga.

Andmebaasi hiline kooskõlakontroll takistab ka eraldi hinna- või kategooriakäsul
jätta uut liiki vastuoluliseks. Uue liigi muutmine ei nõrgenda olemasolevat
omaniku, aktiivse identiteedi, konto saadavuse ega avaldamise valmisoleku kontrolli.

## Lugemine ja otsing

Praegused kliendid ja RPC vastused uuendatakse koos:

- prepare/journey annavad terms eraldi väljana; payload ja receipt ei muutu;
- omaniku muutmisvastus on schema 2 ning sisaldab terms, terms_revision ja category_path;
- üldotsing on `search_public_marketplace_v2`, schema 2, uus p_transaction_kind;
- detaili praegune RPC annab schema 2;
- profiili marketplace-vastus on schema 3;
- Minu ala marketplace-vastus on schema 4.

Liigifilter rakendub serveris enne koguarvu, järjestust ja lehekülge. Kogu
andmestikku brauserisse ei laadita ning igale tulemusekaardile eraldi terms-päringut
ei tehta. Otsingu URL ja laadimise võtmed sisaldavad liiki. Tühi tulemus ei laienda
otsingut salaja teistele liikidele. Konto- ja vaataja nähtavusreeglid säilivad.

Kaardid, detail, profiil ja Minu ala näitavad sama tähendust. Ostusoovi juures on
ostja/avaldaja ja eelarve; rendil rendiperiood. Lõpetatud ostusoov on „Leitud”,
tasuta üleandmine „Üle antud”, müük „Müüdud” ja rent „Lõpetatud”. Hinna või
tehinguliigi teadmata ajaloolise kirje juures kasutatakse neutraalset sõnastust.

Uute sõnumisse kinnitatud tavalise kuulutuse kaartide olemasolev `price` tekst
saab vastava eelarve või renditasu tähenduse. Kaardi kuju ei muudeta ja vanu
vestlussõnumeid ei kirjutata ümber. Selle kontrolliks kasutati ainult sünteetilisi
kohalikke vestlusi; kellelegi päris sõnumeid ei saadeta.

## Õiguste piir ja V1 otsetee sulgemine

Uus privaatne terms-skeem ei ole anonüümsele, authenticated ega service_role
kliendile otse loetav või kirjutatav. Ainult vajalikud uued public RPC-d antakse
õigele API-rollile; sisemised abifunktsioonid jäävad suletuks. Vanade asendatud
kirjutamise ja otsingu RPC-de avalikud õigused eemaldatakse.

Tegelik kataloog kinnitas vanade `listings` ja `listing_images` tabelite laiad
otseõigused. Pärast praeguste V2 kirjutamiskutsete kontrolli eemaldatakse nende
kahe tabeli INSERT/UPDATE/DELETE õigused PUBLIC/anon/authenticated rollidelt.
Privaatsete serverikirjutajate ja service_role vajalikud õigused säilivad.
See sulgeb vana brauseri toor-REST kirjutamise tee uutest kontrollidest mööda.
Olemasolevaid tabeliridu selle toiminguga ei kustutata.

SELECT jääb selles sammus muutmata: praegune V2 poe rubriikide määramine kasutab
veel piiratud listings lugemist. Järgmine eraldi õiguste töö peab viima selle
omanikukontrolliga RPC-sse ning sulgema kasutuseta avalikud otsepäringud.
Kataloogi vaatlus ja sünteetilised õigustestid pole tootmises läbi viidud
HTTP-ründekatse ega kogu portaali turvaaudit.

## Kiirus ja koormuse tõendi piir

Galerii ja avalike piltide 300-sekundiline CDN-poliitika ei muutu. Olemasolev
brauseri revalidation-poliitika säilib. Terms ei põhjusta pildipäringu kohta
uut hinnapäringut. Serveri filtreerimine ja indeks on vajalik alus, kuid üks
sünteetiline katse ei tõenda 100 000 samaaegse kasutaja teenindamist.

Suur koormus vajab hiljem mõõdetavat päringuprofiili, päris andmemahtudega
EXPLAIN-plaanide kontrolli, koormuskatset, limiitide ja kulude hinnangut,
veamäära/latentsuse seiret ning taastumise kontrolli. Vana testsisu kõrvaldamine
üksi ei anna sellist tõendit.

## Rakendamise järjekord

Uuendaja kontrollib värskelt Maci haru, HEAD-i, kogu tööpuud/indexit, lähtefaile,
kinnitatud remote'i, olemasolevaid sõltuvusi ja andmebaasi täpset kataloogi.
Seejärel rakendab ta tervikfailid, teeb sihitud kontrollid ja värske build'i,
rakendab ühe SQL-tehingu, loeb tulemuse sõltumatult üle ning teeb piiratud
commit/push'i. Võtmehoidla olemasolevat ligipääsu kasutatakse kinnitatud tööviisil.

Ebaselge SQL-vastuse järel uut mutatsiooni automaatselt ei tehta. Andmebaasi
kviitung enne COMMIT'i pole commit'i tõend; kohustuslik eraldi readback peab
nägema tervet uut kataloogiseisu. Kõik vanad väljastatud pakid ja päevikud säilivad.

Kuna toetatakse üht V2 lepingut, võib SQL-i ja uue veebiversiooni valmimise vahel
vana leht ajutiselt veateadet näidata. Kasutaja on ainus testija; sel ajal uusi
avaldamisi ei alustata. Pärast sama commit'i Ready / Production tuleb portaal
uuesti laadida. Täpne käsk ja päris kasutustee on HOSTED_PORTAL.md-s.
