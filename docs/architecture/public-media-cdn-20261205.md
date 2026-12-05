# Edukate avalike piltide 300 s CDN-vastus

Seis: 05.12.2026. Lähtealus `56f8c786aab5e472207b821ae7c3b86cc585c138` on seotud tegeliku Maci raporti, täieliku 2815-faililise inventuuri ja värske GitHubi lugemisega. See on uus kitsas samm juba kokku lepitud ligikaudse viieminutilise sihi suunas.

## Mõõtmine ja põhjus

Kasutaja ei saanud kerimisparanduse üldist ajavõitu kindlalt kinnitada. Kümne pildiga teenuse esimene pilt võttis ühel korral umbes 7 s, pisipildid ilmusid hiljem, teisel ringil vahetusid pildid peaaegu kohe. See ei tõenda tema interneti viga ega taandarengut.

Kuus piiratud anonüümset GET-i lugesid sama teenuse põhipilti ja kahte pisipilti kaks korda. Kõik olid HTTP 200, `Cache-Control: private, no-store, max-age=0`, `Age: 0` ja `x-vercel-cache: MISS`. Põhipilt oli 800 752 baiti, pisipildid 10 842 ja 4724 baiti. Serveri `request` kestus oli esimestes lugemistes 1424/660/627 ms ja kordustes 341/329/377 ms. Kordustel tabas privaatne kontrollitud baitide või variantide mälu, kuid avalik CDN-vastus puudus.

Esimese tööriistaühenduse ettevalmistus kestis 4,44 s. Seda aega ei omistata kasutaja internetile või rakenduse töötlemisele. Väike proov ei ole p95, koormustest ega kõigi galerii piltide ajajaotus. See näitab, et ka väike valmis pisipilt teeb korduspäringul endiselt mitu serveri kontrolli.

## Üks poliitika ainult avalikule edule

`publicMediaRoute` lisab kontrollitud HTTP 200 WebP vastusele ilma Set-Cookie-ta:

```http
Cache-Control: public, max-age=0, must-revalidate
Vercel-CDN-Cache-Control: public, max-age=300, must-revalidate
```

Muudatus hõlmab listing-, horse- ja service-media avalikke teid, kanoonilist päringut ning fikseeritud `variant=card` ja `variant=thumbnail` kujusid. URL, meetod ja query-eristus säilivad. Suvalisi suurusi ega ümbervormindamise parameetreid ei avata. Edukad pildibaidid ei muutu.

Ühine `createManagedMediaHandler`, omaniku autoriseerimine, privaatne baitide mälu, valmisoleku kontroll, kaks avaliku seose lugemist, objekti räsi ja järelkontroll säilivad. Need kontrollid toimuvad päringul, mis jõuab serverisse. CDN HIT annab varem kontrollitud avaliku vastuse ning ei kutsu neid uuesti välja. Omaniku teed ning kõik veavastused säilitavad no-store. SWR-i, stale-if-error'it, force-static'ut ega ISR-i ei lisata; cache-muudatus ei laiene lehtedele ega otsingu/detaili andmetele.

Verceli praegune dokumentatsioon kinnitab sihitud päise `max-age=300` 300-sekundilist TTL-i ja ütleb, et SWR-ita aegunud vastuse asemel oodatakse uut Functioni vastust. Brauseri positiivne värskusaeg jääb nulliks, seega ei lisata CDN-i ajale uut brauseri TTL-i. See ei võta tagasi juba alla laaditud või avatud pilti.

## Nähtavus ja konto tööde piir

Lähtekoodi auditis kontrolliti 39 täpset faili. Praegused avalikud pildiseosed tõrjuvad mitteavaliku/aegunud sisu, mitteaktiivse identiteedi, puuduvad kuulutused, eemaldatud galerii seose, vale avaldamise/WEB päritolu ja koristatava objekti. Uus cache kasutab sama praegust avaliku pildi lubatavust.

Pärast seda, kui praegune pildiseos muutub sobimatuks, võib varem lubatud CDN-vastus püsida allesoleva ligikaudse 300-sekundilise värskusaja lõpuni. Vahetult enne muutust kontrollitud ja veel pooleliolev vastus lisab väikese lubatud tolerantsi. Juba alla laaditud koopiad, avatud leht, vanad otse-Storage-URL-id ja välised otsingumootorid ei kuulu selle piiri alla. Kiire eemaldamine vajab esmalt origin'i keeldu ning seejärel kontrollitud CDN Delete-purge'i; Invalidate võib anda uuendamise ajal vana sisu. Automaatset purge-töövoogu selles sammus ei lisata.

**Olemasolev konto piiri puudujääk:** pildi avaliku seose ahel ei kutsu `account_is_available` funktsiooni, mida uuem otsing/detail kasutab. Kontrollitud konto seadistuse UI on ainult lugemiseks, account-state alus lubab üksnes active-olekut ja konto sulgemine on pausil. Vana admin-vaate Hide/Restore Identity nupud ei sisalda toiminguhandlerit. Supabase Auth-haldaja otsene ban/deleted_at muudatus võib siiski muuta konto uutele lugejatele kättesaamatuks ilma sama pildiseose keeluta.

See on olemasolev konto/pildi õiguste ühtluse puudujääk, mitte CDN-i loodud uus olek, kuid seda ei tohi varjata üldise viieminutilise konto eemaldumise lubadusega. Enne konto sulgemise või piirangu pildikäitumise kinnitamist tuleb lisada kolme avaliku seose kitsas account_is_available kontroll, lugeda tegeliku kataloogi lähteolek ning teha seotud õiguse- ja võistlusolukorra kontrollid. Käesolev pakett ei muuda SQL-i ega aktiveeri konto sulgemist.

## Kontroll ja tegelik kasutuselevõtt

Kandidaadi sihitud testid seovad täpsed päised/staatused, pildibaitide säilimise ning omaniku-/veapiiri. Kohaliku production-build Next 16.4.6 HTTP-fixture'i kontroll tõendab ainult vastusepäiseid selles keskkonnas. Maci uuendaja nõuab seotud testi, handoff'i ja üht uut kogu rakenduse build'i enne commit/push-i. Täpsed tulemused on vastuvõtudokumendis ja välise paketi kontroll.json failis.

Deployment'i järel tuleb sama anonüümse URL-i tavalistel GET-idel näha MISS→HIT, sama keha räsi ja korrektseid päiseid ning eristada cache'i täitmise Server-Timingut HIT-i tegelikust kiirusest. Algse fill'i Server-Timing jääb cache'i vastusega kaasa ega mõõda hilisemat tabamust.

Pelgalt muutumatu avaliku pildi lugemine ei tõenda eemaldumist või 503 korral vana sisu mitteandmist. Täielik aegumiskatse vajab eraldatud sünteetilist CDN-fixture'it: ühe fikseeritud nonce-URL-i 200 vastus muutub ette määratud kellaajal 404/no-store või eraldi juhul 503/no-store vastuseks; pärast fill+300 s ja varu peab uus päring andma vastava keelu/vea. See ei nõua kasutaja konto, kuulutuse või faili muutmist. Seda Verceli aegumiskatset ei loeta kohaliku mock-cache'i või lähteteksti põhjal tehtuks.

## Esmased allikad

- https://vercel.com/docs/caching/cache-control-headers — sihitud päiste prioriteet, max-age=300 näide ja SWR-ita aegumine.
- https://vercel.com/docs/caching/cdn-cache — cache'i sobivus, Authorization/Set-Cookie/Vary piirid.
- https://vercel.com/docs/caching/cdn-cache/purge — võtmed, Delete ja Invalidate.
- Hoidla paigaldatud Next 16.4.6 route-handler/CDN juhised; veebijuhise uuemat versiooni ei käsitleta täpse 16.4.6 käitumise katsena.

60 s otsingu/detaili cache vajab eraldi vaataja blokeeringute ja peidetud pakkujate arvestust. Vana testsisu, kuulutuse ost/müük/rent/tasuta ja 100 000 samaaegse kasutaja suutlikkus jäävad eraldi töödeks. Korduspiltide CDN on koormuse vähendamise alus, mitte suure samaaegsuse tõend.
