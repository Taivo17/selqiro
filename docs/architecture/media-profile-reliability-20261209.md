# V2 piltide ja avaliku profiili töökindlus — 09.12.2026

Staatus: **ettevalmistatud kandidaat** alusel
`88f551859c8fc9d10247c48c0d520478202e2ec5`.
Pakett: `selqiro-v2-piltide-ja-profiili-tookindlus-20261209`.
Kavandatud commit’i pealkiri: `Bound media operations and repair public profile listings`.
Maci/SQL-i rakendumine, uus commit/push ja deployment vajavad selle uue
paketi tegelikku raportit. Käesolev dokument ei väida neid tehtuks.

## 1. V1 sulgemise vastuvõtt

V1 sulgemise 88f5518 teostusraporti SHA-256 on
`78526f18a25d0b0b4a1b7807d37027ad8824f3da0e117dab8879e49df4da70af`.
Sõltumatu vastuvõtt sidus 3286 faili, 56 üleantud rada, ühe SQL-i rakendamise
ja järelkontrolli, 90 raportis nõutud testi, build’i, handoff’i ning ühe
commit/push’i. Läbis 99 vastuvõtukontrolli; uuendajat ega SQL-i ei korratud.
Vana messages-kaust oli juba privaatne: kaks kinnitavat lugemist, null
Storage’i muutmispäringut. Kustutamist sellest ei tuletata.

Kasutaja esitas sama commit’i Ready / Production kuvatõmmise ning kinnitas
sisselogimise, profiilipildi, taustapildi ja mõlemas suunas sõnumifoto
õnnestumist. Need on tavakasutuse kinnitused. Algse raporti brauseri- ja
Verceli kontrollivälju ei kirjutatud tagantjärele ümber. Täpne eraldi
vastuvõtt on `docs/continuity/v1-retirement-accepted-20261209.json`.

## 2. Garaaz kuulutuste laadimisviga

Kasutaja nähtav viga oli „Kuulutusi ei saanud laadida”; samal profiilil
laadisid teenused ja tööpakkumised. Avalikud ainult lugemise päringud
09.12.2026 andsid järgmise vaatluse:

| Avalik profiil | Vana RPC tulemus | Piiratud vaatlus |
| --- | --- | --- |
| Garaaz | HTTP 500, SQLSTATE `57014`, statement timeout | Ühe kaardi diagnostika katkestati 3 000 000 baidi juures; vastus jäi poolikuks. Vana inline-avatari väljast oli saadud vähemalt 2 999 381 märki. |
| Milline Vedu | HTTP 200, 15 kuulutust | 13 424-baidine vastus; avatar oli lühike URL. |
| Taivo Garaaz | HTTP 200, 8 kuulutust | 945 301-baidine vastus; sama 117 423-märgine vana inline-avatar kordus kaheksal kaardil. |

Poolik Garaaz diagnostika ei ole täielik JSON ega täpne kogu avatari mahu
mõõtmine. Kuulutuse enda põhipildi URL oli lühike hallatud horse-media URL.
Vana lugeja `supabase/releases/listing-offer-terms-v1/07_profile.sql`
koostab kaartide JSON-i koos toore `identity_profiles.avatar_url` väärtusega
materialiseeritud harudes enne lehekülje valikut. Nii võivad vana pildi
baidid korduda ja ka lehelt välja jäävad kaardid teha tarbetut tööd.

Lähtekood ja kohalik vana/uue päringu võrdlus toetavad seda parandussuunda.
Tootmise funktsioonikeha ja õiguste täpne vastavus kontrollitakse alles
uuendaja värskes eelkontrollis; avalik lugemine ei olnud tootmiskataloogi audit.
Sanitiseeritud tõendite failid on `public-read-diagnosis.json` ja
`native-query-proof.json`; need ei sisalda teenusevõtmeid ega fotobaite.

## 3. Ühe SQL-lugeja piiratud parandus

Release asub `supabase/releases/public-profile-marketplace-reliability-v1/`.
Asendub ainult
`public.get_public_profile_marketplace_v2(text,uuid,integer,integer)` keha.

- Praegune avatar tuleb ühe korra olemasolevast
  `profile_media_private.slot_url(identity_id,'avatar')` allikast, mida
  kasutab ka profiili päis. Vastusesse lubatakse ainult kuni 2048-baidine
  HTTPS URL ilma juhtmärkideta. Lubamatu või puuduv väärtus annab nulli;
  vana inline-fotot ei kopeerita kaartidesse.
- Lubatud tavaliste ja hobusekuulutuste tunnused filtreeritakse, järjestatakse
  ja lehekülg materialiseeritakse enne kaardi JSON-i, hinna ja pildi koostamist.
- Signatuur, schema_version 3, sortimine, koguarv, kategooriapiir,
  identiteedi/konto omaniku kontroll, blokeeringud ja avaldamiskõlblikkus
  säilivad. Loendus ei koosta kõigi kaartide mahukaid välju.
- Funktsiooni õigusi ja kolme meedia abifunktsiooni ei laiendata ega asendata.
  Kontode, profiilide, kuulutuste ja piltide andmeridu ei teisendata.
  Storage API kirjutusi ega pildifailide kustutusi ei tehta.

Eelkontroll nõuab täpset kinnitatud eelseisu. Üks kaitstud tehing ja eraldi
järelkontroll tõendavad rakendumist; kohaliku SQL-faili olemasolu seda ei tõenda.

## 4. Meedia ootamised ja tulemusolekud

Katkestussignaal üksi ei taga, et brauseri või teenuse tagastatud promise
lõpeb. Nii päring kui vastuse lugemine vajavad sama lõppevat kohalikku ootamist.
`awaitBoundedRead` ei tähenda kaugkirjutuse tagasipööramist ega kordusluba.

| Töö | Kandidaadi ooteaja piir |
| --- | --- |
| Profiili snapshot / update, kogu HTTP-vastus | 20 s |
| Profiilipildi / taustapildi üleslaadimine | 60 s |
| Sõnumipildi upload / read / cancel, kogu HTTP-vastus | 30 s |
| Sõnumipildi serverikäik koos siseneva kehaga | 55 s |
| Jagatud serveri fetch koos kogu vastusega | Senine piiritletud väärtus; vaikimisi 10 s |
| Sõnumi/profiili/avatari kohalik ettevalmistus | 60 s kokku |
| Bitmap’i dekodeerimine ja WebP kodeerimise üks katse | 20 s |
| Vestluse session → user → aktiivne profiil | 20 s kokku |

Hilinenud HTTP-vastus suletakse ja jäetakse kõrvale. Aegunud bitmap
suletakse; canvas ja dekodeeritud pilt vabastatakse ka siis, kui viimane
baidi- või räsipäring ei lõpe. Aegunud töö ei käivita järgmisi etappe ega
kirjuta uue identiteedi olekut üle. Konto kontrolli tõrge lõpetab laadimise
ja jätab selge uuesti proovimise võimaluse.

Esimese sõnumipildi kindel 400/409-keeld annab eemaldatava veaseisundi.
503, katkenud ühendus ja puudulik kviitung jäävad ebaselgeks tulemuseks.
Kui sama võtmega varasem katse jäi ebaselgeks, ei nulli hilisem keeld
seda ajalugu. Sama foto ja võti säilivad teadlikuks jätkamiseks.
Automaatset ebakindla kirjutuse kordamist ei lisata.

Serveri cleanup ei katkesta juba tagastatavat pildivoogu: teenus tagastab
enne kontrollitud täieliku baidimassiivi. Eduka tootmiskäigu järelkoristus
käib `after()` kaudu ega sõltu brauseri katkestussignaalist.

## 5. Tehtud sihitud kontrollid ja nende piir

Uue meediakliendi 30 veasüstimise testi läbisid; täpselt sama kogu muutmata
88f5518 alusel andis 5 PASS / 25 FAIL. Katsed katavad lõputu fetch’i ja
vastusevoo, hilised bitmap/toBlob/baidi/räsi tulemused, konto alglaadimise
kolm etappi, identiteedi vahetuse ning 400/409 ja 503 erineva taastamise.

Profiili täpsete SQL-kehade 21 kohalikku PostgreSQL/PGlite katset läbisid.
Sünteetilise 3 MB vana avatariga kahe kaardi vastus oli vanal päringul üle
6 MB ja uuel alla 6 KB. Leheküljelt välja jääva kaardi tahtlikult vigane
projektsioon katkestas vana LIMIT 1 päringu; uus LIMIT 1 läbis, säilitades
53 kirje koguarvu. Sama vigase kaardi tegelikul küsimisel jäi tõrge nähtavaks.
See tõendab valiku järjekorda, mitte vea peitmist ega tootmise kiirusnumbrit.

Lõplik sihitud Node-kogu läbis 161/161 testi, 0 vahelejäetut; täielik
lähtekaart oli enne ja pärast sama. Lisaks läbis 33/33 React DOM-i katset.
Kahe ajaloolise testirakise vana hook, JSON-laadur ja vana schema-parameeter
parandati praegusele lepingule: algne 23 PASS / 10 FAIL tulemus kordus
muutmata 88f5518 alusel ning korrastatud rakised andsid nii sellel alusel kui
kandidaadil 33 PASS / 0 FAIL. Rakenduse väiteid selleks ei nõrgendatud.

Tegeliku genereeritud SQL-i eelkontrolli, rakendamise, COMMIT-i ja sõltumatu
järelkontrolli 17 katset läbisid; nende seas oli 62 keeldumiskontrolli.
Enne/pärast säilis muu kataloogi autoriteedi jäljend ning sünteetiliste
andmeridade sisu. Täpse kviitungi/parseri 10 katset ja uue piiratud uuendaja
76 võrgu ning väliste alamprotsessideta katset läbisid. Järelkontroll ei luba
sama SQL-kirjutust teist korda teha.

Konto ja hobuse kõlblikkuse adapterid on selles eraldatud katses sünteetilised.
Täielikku tootmise õiguste graafi ja suurt samaaegsust ei korratud. DOM on
kohalik simuleeritud brauserikeskkond, mitte päris telefoni katse. Lõpliku
paketi värske Next.js build ja täpsed ehitusfailid kontrollitakse enne
pitseerimist ning seotakse tegeliku lähtekaardiga failides
`proof/validation/build-result.json` ja `proof/package-input-verification.json`.
Maci värske build ja tootmise kasutuskontroll on eraldi kinnitused.

## 6. Profiili edasiarenduse ettepanek, mitte käesolev teostus

Kasutaja soovib esmalt lõpetada töökindluse töö. See pakett ei asenda
Tootenäidiseid, ei lisa tutvustusplokki ega piltidega teateid ja ei ava Uudiseid.

Edasine soovitus on valikuline lühitutvustus ning üks piltidega teadete
lahendus: uusim teade ees, vanemad kasutaja soovil serverist piiratud
lehekülgedena. Profiili püsiv tutvustus ei pea iga muutmise järel uudiseks
saama. Tulevane Uudised koondab ainult jälgitavate profiilide lubatud sisu;
kogu ajalugu või jälgimisnimekirja ei laadita brauserisse korraga.

Praegused Tootenäidised on päris profiiliga seotud kirjed. Need on eraldi
kiirteate ja „Viimased teated” näidistekstidest. Nende eemaldamist, ümbertõstmist
või uude sisuliiki teisendamist ei väideta selle paranduse kõrvalmõjuna.
