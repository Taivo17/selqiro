# Tavakuulutuse kinnitatud tulemus ja piltide ettevalmistus

## Vastu võetud alus ja kasutaja tõend

06.12.2026 tegelik Maci raport kinnitab commit’i `86be11f9ba61c2b3d2c7f5c9fdd09c7f16f1d91c`, puu `356f7759ac6627a98dcb0ad6ab8981fb45c9c530` ja 2972 lähtefaili. Üks kaitstud SQL-paigaldus tagastas pärast COMMIT-i `installed=true`, `changed=true` ning oodatud lepingu. Raporti SHA-256 on `c6e40af65a1c6e282de9f6e4bbcfb63bae6d6d8b9d791a941e82df3a5e813b1d`. Kõik 78 paketifaili ja 486 käsu täielikud lähte-, indeksi-, puu- ning remote-tõendid kontrolliti ilma paigaldaja või tootmispäringu kordamiseta. Täpne vastuvõtt on `docs/continuity/cleanup-claim-applied-20261206.json` ja andmebaasi kinnitus `cleanup-claim-installed-20261206.json`.

Kasutaja Xiaomi Redmi Note 14 Pro / Chrome’i Garaaz kontol avaldati kaks järjestikust kümne fotoga kuulutust. Avaliku galerii kuvatõmmised näitavad mõlemal 1/10. Minu ala varasemat koristustõrget enam ei näidatud. See ei tõenda kogu järjekorra tühjenemist ega täpset vabastatud mahtu. Täieliku lehelaadimise järgset mustandi taastamist kasutaja veel eraldi ei kinnitanud.

Kasutaja hinnanguline avaldamisaeg oli umbes kaks minutit. Esimene minut möödus enne piltide saatmise teadet, teine saatmise ajal. 19:08 kuvatud `prepare/capacity_bytes` oli vormis enne uut Publish-klõpsu. 19:31 naasmisel kuvatud viga on **status/unknown**, mitte uus tõend mahu täitumisest. Viimane kood ei erista võrgu-, autentimis- ega päringuviivitust.

## Põhjused lähtekoodis

Vana `prepareRejected` marker taastas sama olevikus mahuvea ilma värske serveripäringuta. Marker peab alles jääma, sest ainult teadaolev ettevalmistuse keeldumine lubab uut selget avaldamiskäsku. Selle sõnum ei saa kirjeldada praegust serveriseisu.

Kinnitatud lõpptulemus ja selle võti olid ainult jooksva sessiooni mälus. Päevik nägi pärast naasmist välja nagu lõpetamata katse. Iga naasmine pidi serverit uuesti edukalt lugema; ajutine lugemistõrge muutis juba kinnitatud tulemuse ebakindlaks. Automaatse kahe lugemise ühine kaheksasekundiline eelarve ei jätnud esimese lugemise aegumisel teisele aega.

Enne saatmist töödeldakse kõiki kümmet originaali ükshaaval: räsi, dekodeerimine, mõõtmete vähendamine, kodeerimine ja saadetavate baitide räsi. Seejärel ootab iga foto ettevalmistust, saatmist ja serveri kontrolli enne järgmist. Saatmise teade hõlmab ka kontrolli. Kinnitatud publish-vastus ootas lisaks samas päringus koristust ja omanikuvaate uut lugemist, kuigi taustakoristus oli juba kavandatud. Need on koodist nähtavad järjestused; telefoni kahe minuti täpset jaotust ei ole mõõdetud.

## Kinnitatud tulemus ja automaatne lugemine

Olemasoleva v1/v2 päeviku vabatahtlik `terminal` sisaldab versiooni, kasutaja/identiteedi/requestKey seost ja rangelt parsitud lõppkviitungit. `receipt=null` tähistab ainult serverist kinnitatud suletud katset. Puuduv katse ega ebaõnnestunud lugemine sellist markerit ei loo. Marker kirjutatakse pärast serverivastuse ning aktiivse konteksti kontrolli. Uuem täheldatud päevik kaitseb endiselt end vana vastuse eest. Kohaliku salvestuse tõrge ei muuda kinnitatud serveritulemust tagantjärele ebaõnnestumiseks.

Naasmisel kirjeldab kasutajaliides varem kinnitatud tulemust minevikuvormis. See on ajalooline kohalik vaatlus, mitte luba serverisse kirjutada ega väide, et kuulutus pole vahepeal mujal eemaldatud. Lisa järgmine kasutab endiselt identiteedi lukku, täpset requestKey-d ja IndexedDB mustandi sisuversiooni. Vigane või võõra identiteedi marker ei tühjenda päevikut ega uut mustandit.

Ilma kinnitatud markerita vana katse saab kuni kaks eraldi kaheksasekundilist lugemist 250 ms vahega. Hiline aegunud vastus ei tohi vaadet muuta. Fookuse või võrgu taastumine võib üheks tööks ühendatud sündmustest käivitada ainult sobiva ebakindla tulemuse lugemise. Püsiv tõrge peatub lõplikult, säilitades põhjuse ja selge käsitsi kontrollimise võimaluse. Ettevalmistust, PUT-i, avaldamist ega katkestamist automaatselt ei korrata.

Varem salvestatud teadaoleva keeldumise korral jäävad mustand ning ohutusmarker alles, kuid kuvatakse taastatud mustandi teadet. Uue Publish-päringu värske keeldumine kuvab endiselt tegeliku põhjuse.

## Piltide kohalik ettevalmistus

Üks vormi/sessiooni mälus olev järjekord alustab dekodeerimist ja kodeerimist juba valimisel. See ei saa teha võrgu- ega päevikutoiminguid. Säilivad sama muutumatu Blob-koopia seos, senine pildiretsept, algse pildi ja tegelikult saadetavate baitide räsikontroll. Failinime või suuruse sarnasus ei anna vahemälutabamust. Ümberjärjestus kasutab samu baite; asendamine töötleb uut pilti.

Üks ettevalmistustöö korraga väldib kümne samaaegse kodeerija lisamist. Alles hoitakse kuni kümne valitud originaali, kuni 100 MiB lähteandmete seoseid ja nende väljundeid. Eemaldatud käimasolev brauserikoodek võib lõpetamiseni veel ressurssi kasutada; eelvaadete dekodeerimine toimub brauseris eraldi. Sellest ei järeldata varasema lehelaadimise mälupõhjust.

Faili eemaldamine, sessiooni lõpetamine ja uue vormi alustamine tühjendavad vastavad kirjed. Ebaõnnestunud valikujärgne töö ei käivita korduskatsete ringi; järgmine selge klõps võib kohalikku ettevalmistust uuesti proovida. Jätkamisel säilib varasem täpse retsepti ja räsi kontroll; võimalik vana katkestatud ettevalmistustöö oodatakse enne selle töötlust ära. Enne Avalda vajutamist pilte serverisse ei saadeta.

## Avaldamise vastus ja ajamõõtmine

Hosted-käituses tagastatakse rangelt kontrollitud avaldamiskviitung pärast olemasoleva piiratud afterResponse-koristustöö kavandamist. Kviitungi files_remaining-väärtust ei parandata oletusega. Kavandamise tõrge säilitab kinnitatud avaldamise ja püsiva koristusjärjekorra. Kustutamise, katkestamise ning afterResponse-ita käituse senised tulemused säilivad.

Fikseeritud nimedega piiratud Server-Timing-mõõdikud eristavad nüüd ka asukoha ettevalmistamist, prepare/status/publish RPC-sid ning vajadusel mahu taastamise koristust. Need ei sisalda identiteete, failinimesid ega sisu.

## Vastuvõtt ja piirid

Sihitud katsed kontrollivad tegelikke sessiooni-, parseri-, hook’i- ja serverikomponente sünteetiliste võrgu-/brauseripiiridega. Lõplikud testinimed, arv, lähteräsid ja värske Next-build on tarnepaketi proof/ failides. Need ei ole tegeliku telefonivõrgu jõudlustest.

Järgmine kasutustee kontroll on ühe kümne fotoga mustandi taastamine, üks avaldamine ning avalikult lehelt tagasi lisamisvaatesse tulemine. Edukas tulemus peab säilima ilma käsitsi Kontrolli tulemust ringita. Kiiruse tegelik muutus tuleb mõõta samas telefonis; ka võrgu- ja serverikontrolli aeg jäävad alles.

See on source-only uuendus. SQL, kvoodid, õigused, pildi serverikontroll, allkirjastatud üleslaadimine ja vana päeviku autoriteet ei muutu. Teenuste ja töö sarnane voog järgneb tavakuulutuse kasutustee vastuvõtule.
