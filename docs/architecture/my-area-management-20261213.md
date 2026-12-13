# Minu ala lühivaated ja üksikkirje kustutamine

13.12.2026 kasutajasoov. Lähteversioon on vastu võetud `a95f83b`.
See dokument kirjeldab uut lahendust; pilve paigaldust kinnitab hilisem Maci
raport koos sama commit’i Ready / Production tulemusega.

## Kasutustee

Kuulutuste senise lühivaate kõrval näitavad teenused, tööd ja teated alguses
kuni viit kirjet. „Vaata kõiki” avab selle jaotise ülejäänud kirjed ning
„Näita vähem” taastab lühivaate. Jätkuvalt kasutatakse serveri piiratud
lehekülgi. Kui koguarv pole serverist teada, ei näidata oletuslikku koguarvu.
Profiili vahetamine taastab uue profiili algvaate.

Kuulutustel, sealhulgas hobusepakkumistel, on „Kustuta” senises staatuse
menüüs. Avaldatud teenusel on see samas haldusmenüüs; mustandil on eraldi
kustutamisnupp. Tööl ja teatel on see otse haldusreas. Avaneb üks kinnitus
kirje pealkirja või teksti algusega. „Loobu” ei saada kirjutust.

Kinnitus on seotud konkreetse konto, aktiivse profiili, kirje ja värske
versiooniga. Taustal toimuv profiilivahetus või teine muudatus ei tohi panna
nuppu kustutama järgmist samas reas kuvatud kirjet. Üks käimasolev haldustoiming
blokeerib sama jaotise konkureerivad tegevused. Kustutamise järel eemaldatakse
ainult kinnitatud kirje ja loend värskendatakse.

## Vastutused ja andmeallikad

`my-area-management` sisaldab väikest lühivaate hook’i, ühist kinnituse
komponenti ning kustutamise olekumasinat. Sisuliigi adapter valmistab ette
täpse käsu ja tõlgendab selle sisuliigi serveri kinnitust. Kasutajaliides ei
tee otse Storage’i kustutusi ega autoriseerimisotsuseid.

Teated kasutavad olemasolevat versioonitud teadete salvestust olekuga
`removed` ja tühja aktiivsete piltide loendiga. Uuema avaldamissüsteemi
tavakuulutus kasutab olemasolevat lõpliku avaldamise eemaldamise lepingut.
Teenused, tööd ja hobusepakkumised saavad uue privaatse muutumatu kustutamise
kviitungi. Vanema avaldamisviisiga arvulise ID-ga kuulutuste tee on eraldi,
et nende kohta ei loodaks väljamõeldud uuema süsteemi avaldamiskviitungit.

Teenuse „Peatatud”, kuulutuse „Müüdud” ja töö „Suletud” jäävad tavapärasteks
olekuteks. Kustutamine on eraldi pöördumatu seis. Uue kustutamise kviitungi
põhivõti seob konto ja päringu võtme, lisaks on iga kirje kohta üks eemaldamine.
Sama võtme teise profiili, kirje või versiooniga kasutamine lükatakse tagasi.

## Server ja võistlevad päringud

API nõuab sama päritolu päringut, kehtivat kasutajaseanssi ning suletud ja
mahult piiratud sisendit. SQL kontrollib omanikku ja konto kasutatavust uuesti
ning lukustab sama aktiivse profiili ja kanoonilise kirje, mida kasutavad
olemasolevad muutmisrajad. Päritud haldusroll ei asenda kasutaja omandi kontrolli.

Teenuse, töö ja hobuse omaniku nimekirjades eemaldatakse kustutatud kirjed
enne järjestamist ja lehekülje piiri. Üksikkirje lugemine, muutmine, pikendamine,
pildi lisamine ja avaldamine arvestavad sama privaatset seisukirjet. Laste
kirjutused võtavad enne kontrolli vanema luku; pärast ootamist kontrollitakse
värsket kustutamise seisu. Nii ei saa enne kustutamist alanud päring hiljem
vana vormi kaudu kirjet taastada.

Teenuse ja hobuse pooleliolevad pildikatsetused suletakse olemasoleva
tühistamislepingu abil. Avaldatud käsud, sündmused ja muud muutumatud
ajalooandmed säilivad. Uue seisukirje loomine ja kasutusest eemaldamine on
samas andmebaasitehingus; osaline viga keerab kogu selle kirjutuse tagasi.

## Vanema tavakuulutuse eraldi kustutamine

Kui olemasolev omaniku lugemine kinnitab, et arvulisel kuulutusel puudub
hallatud avaldamiskviitung, valmistab eraldi serveritee ette kanoonilise
kuulutuse ja pildiseoste SHA-256 versiooni. Kinnitus näitab hetkepealkirja.
Server kontrollib sama versiooni, konto ja profiili omandi ning salvestab
muutumatu kviitungi koos kanoonilise rea eemaldamisega ühes tehingus.

Olemasoleva hinnakaitse muudatus on üks täpse privaatse kustutamiskviitungiga
seotud DELETE-tingimus. Hallatud avaldamist ei tekitata kunstlikult. Vanad
kirjutused ja arvulise ID korduskasutus on eraldi tõketega suletud. Kirjutatud
sõnumid, vestlused ja rikkumiste raporteerimise read säilivad; vananenud
kuulutuskaardi hetkekoopiad puhastatakse seniste reeglite järgi.

Paigalduse kataloogikontroll seob ka kuulutusele viitavate välisvõtmete tegeliku
tegevuse. Ootamatu kustutamise kaskaad või keelav seos peatab paigalduse enne
muutust. Katse kontrollib eraldi suure arvulise ID täpsust, vanu ja uuendatud
hinnaga ridu, muutunud fotosid, kadunud vastust ning võistlevaid päringuid.

## Ebakindel vastus

Katkenud HTTP-vastus ei tõenda, et kustutamine jäi tegemata. Kasutaja saab
„Kontrolli tulemust” tegevuse, mis loeb täpselt sama käsu kviitungit.
Kustutamist ei saadeta automaatselt uuesti. Teise lehekülje või filtri tõttu
puuduv rida ei tõenda kustutamist. Omaniku vahetus ei luba vana vastust uue
profiili vaates omaks võtta.

Ka paigaldaja eristab ühe SQL-kirjutuskatse kavatsust selle vastusest.
Vastuse kadumisel või käsu ebaselgel lõpul järgneb ainult eraldi lugemine.
Main-haru push vajab sõltumatut kinnitust, et paigaldatud kataloog vastab
kontrollitud uuele seisule.

## Pildid ja ajalooline sisu

Praegused tõestatud pildiseosed eemaldatakse avalikust galeriist ning täpsed
hallatud objektid antakse olemasolevasse koristusjärjekorda. Server kasutab
olemasolevaid tööõigusi, katse ja objekti seoseid ning füüsilise puudumise
tõendamist. Brauser ei saa määrata kustutatavat Storage’i rada.

Kviitung eristab sisu kustutamist ja pildifailide lõplikku eemaldamist.
Vanad või välised URL-id, mille kohta usaldusväärne objektiseos puudub,
loetakse allesjäänud failiviideteks. Neid ei kustutata oletatava raja alusel.
Varasemad sõnumikaardid ja muutumatud avaldamistõendid järgivad seniseid
säilitamisreegleid. Varem lubatud CDN-vastuse aegumist ega juba alla laaditud
koopia kadumist ei lubata hetkega.

## Väljastus

Uus `selqiro-minu-ala-haldus-20261213` pakk on iseseisev. See kontrollib
Maci tegelikku main-haru, puhast tööpuud/indexit, remote’i, täpset lähteversiooni,
kandidaati, sihitud teste, üleandmist ja värsket build’i. Seejärel kontrollib ta
olemasoleva teenuse CLI-pinni ja andmebaasi lähteseisu.

Kataloogikaitse seob muutuvate ja kasutatavate rakendusfunktsioonide täpsed
säilitatud definitsioonid ning vajalikud veerud. Uue privaatse skeemi õigused,
tabelid, kviitungid, funktsioonid ja tõkked on järelkontrollis täpselt määratud.
Teenusepakkuja Auth-definitsioone ega kõrvaliste tabelite õigusi ei tuletata
kohalikust test-fixture’ist. SQL-i muutus ei kustuta ühtegi kasutaja sisukirjet.

Pakk kasutab varasemas edukas Maci jätkus kinnitatud protsessijälgimise mooduleid
muutmata kujul. Algne ebaõnnestunud paigaldaja ja kõik vanad raportid säilivad.
Üks ebaselge build või push ei käivita automaatset kordust. Raport kopeeritakse
unikaalse privaatse failina Downloads-kausta ja Finder näitab täpselt seda faili.

## Kontrolli piirid

Täpsed tulemused on `docs/continuity/proofs/my-area-management-20261213/verification.json`
ning `tests/my-area-management/sql/proof/native-proof.json` failides. Native SQL
kasutab päris eraldatud PostgreSQL-i ja tegelikke rakendusfunktsioone;
Auth-kontod, JWT-kontekst ja teenusepakkuja metaandmed on kohalikud testandmed.
Sünteetiline HTTP kontroll ei ole päris Supabase’i või Storage’i katse.

Lõplik vastuvõtt pärast paigaldust: ühe jaotise avamine ja sulgemine arvutis
ning telefonis, kustutamise kinnituse tühistamine, ühe kasutaja valitud
testkirje eemaldamine iga sisuliigi juures, vana muutmisvormi tõke ning
profiilivahetuse eraldatus. Uudiste koondvaade järgneb sellele etapile.
