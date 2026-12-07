# Töövormi reeglite lugemine ja avaldamise tagasiside

## Tegelik lähtejuhtum

07.12.2026 on `bfbdeadde71b2e0a4bcdf3ffd769b950c5097b32` paigaldusraporti,
Git-puu ja sama commit’i Ready / Production kuvatõmmisega kinnitatud. Telefoni
Garaaz profiili töövormi lisateave näitab `policies / lock_not_available / 500`.
Käsitsi kordus avas vormi. Avaldamisnupp tundus pärast täitmist tegevusetu;
taastatud vormi järgmine katse töötas hetkeks ja naasis täidetud vormi.

Hilisemad 18:42–18:43 telefonipildid näitavad täpset teadet: kohavaliku kinnitus
aegus. Paide jääb roheliselt valituks, sisestus ja nõusolek on alles ning tavaline
avaldamisnupp paikneb teatest kaugel. See kinnitab `selectionExpired` juhtumi.
Kasutaja kinnitas, et taaslaadimine säilitas töövormi sisestuse. See on mustandi
tegelik taastamiskatse. Avaliku tööloendi pilt ei seo ühtegi sealset kirjet
selle poolelioleva katse taotluse võtmega ning ei tõenda selle tulemust.

Teenuse kümne pildiga avaldamise uus teatatud aeg on umbes 90 sekundit pärast
„Avalda” vajutamist. Varasem umbes 120 sekundit ei ole sama sisendi ja võrgu
kontrollitud mõõtmine. Eduka teenuse korduskatset selle tööparanduse jaoks ei nõuta.

## Reeglite lugemise lukk

Olemasolev `get_my_job_policies_v1(uuid,uuid)` kutsub kirjutamisel kasutatavat
`jobs_private.require_actor` ahelat. Selle kaudu võetakse profiilirea
`FOR UPDATE` lukk ja teiste autoriteediridade lukud. Reeglite helper võtab ka
poliitikadokumentide tabelile `SHARE` luku. Töövormi avamiseks on vaja lugeda
sama päringu õiguste ja dokumentide hetkeseisu; nende muutmise välistamine pole
selle lugemise ülesanne. Päris blokeerivat tehingut pole vaadeldud.

Uus eraldi repair muudab ainult olemasoleva poliitikate RPC keha ja selle
volatiilsuse `STABLE`-iks. Sama SQL-lause snapshot sisaldab autentitud kontot,
hosted-valmidust ja lubatud aktorit, aktiivset identiteeti, eraisiku omandit
või ettevõtte aktiivset liikmesust, ning kehtivaid nõusolekut vajavaid dokumente.
Senised vastuseväljad, keeldumise järjekord, dokumentide piir ja lahendamata
riigipoliitika korral keeldumine säilivad. `READ COMMITTED` jääb nõutavaks.

Juba alanud lugemine võib lõpetada selle alguses kehtinud õigusega, kui õigus
vahepeal teises tehingus tühistatakse. Järgmine SQL-lause peab nägema uut seisu.
See ei anna õigust hilisemaks salvestamiseks ega avaldamiseks: kirjutamistee
lukud, konto kättesaadavuse kontroll ja täpselt kuvatud nõusoleku uuesti
kontrollimine jäävad oma senistesse autoriteetsetesse funktsioonidesse.

RPC omanik, ACL, SECURITY DEFINER, search_path, UTC ja lock_timeout säilivad.
Jagatud kirjutamishelper’ite muutmine ei kuulu parandusse. Varem rakendatud
release’e ega migratsioone ei kirjutata ümber. Uus kaust on
`supabase/repairs/20261207_job_policy_read_lock`.

## Avaldamise nähtav tulemus

Olemasolev `JobActionFeedback` asub pika vormi kohal, avaldamisnupp vormi lõpus.
Telefonis võib seetõttu uus teade ja vajalik taastamisnupp jääda ekraanilt
välja. Eriti selge kordusjuht on serveri kinnitatud aegunud asukohavalik:
muutumatu pooleliolev käsk säilib, vorm muutub redigeeritavaks ning sama
asukohatõendiga vajutus ei tohi teha uut kirjutust.

Tagasiside ja taastamistegevused tuuakse avaldamisnupu juurde. Kui seis vajab
kviitungi lugemist või sama katse jätkamist, näidatakse selleks sobivat tegevust.
Aegunud asukoha korral avab „Vali asukoht uuesti” sama koha otsingu ning viib
fookuse kohaväljale. Kohalik valik läheb otsingurežiimi, et värsked soovitused
saaksid laadida; muutumatu pooleliolev käsk säilib. Kasutaja teeb uue valiku
pakutud loendist. Vormi kohustusliku välja valideerimise tõrge saab nupu juures
nähtava teate. Hiljem saabunud telefonipildid kinnitavad täpselt selle juba
kontrollitud aegunud kohavaliku juhtumi; nende järel rakenduskoodi ei muudetud.

Poolelioleva käsu võti, sisend ja seotud konto säilivad. Ebaselge tulemuse puhul
loetakse sama käsu kviitungit; avaldamist ei korrata automaatselt. Salvestamise
kviitung ei võrdu avaldamise kinnitusega. Kinnitatud avaldamise järel jääb
„Lisa järgmine” olemasolev täpselt seotud mustandi lõpetamise tegevuseks.

## Uue paketi rakendamine

Uus pakett kontrollib tegelikku `bfbdead` alust, kõiki lähtefaile, indeksit,
main-haru, kinnitatud remote’i ning olemasolevaid sõltuvusi. See kannab ainult
nimetatud rakendus-, testi-, dokumentatsiooni- ja uue SQL-paranduse faile.
Sihitud rakenduskontroll ja värske build peavad läbima enne avaldamist.

Uue SQL-i metadata eelkontroll peab tundma täpselt lubatud serveriseisu.
Kirjutuskavatsus salvestatakse enne ainsat apply-käsku. Rakendus kontrollib
algseisu uuesti samas piiratud tehingus ja kinnitab ainult ühe RPC lubatud
muutuse; autoriteedi metadata peab jääma samaks. Pärast COMMIT-i tehtud
järel-lugemine kinnitab uue seisu. Ebaselge välise vastuse järel lubatakse
ainult järel-lugemist, mitte sama kirjutuse kordamist. Commit/push järgneb
kinnitatud rakenduskontrollidele ja täpselt kontrollitud SQL-i järelseisule.

Raport sisaldab paigalduse seisu ja räside kokkuvõtet. Kontode, töökuulutuste
või sõnumite sisu selleks ei loeta ega ekspordita. Finderis avatakse täpselt
sama jooksu raporti privaatne kordumatu koopia. Varasemad paketid ja päevikud
säilivad muutmata.

## Kontrollimise piir

SQL-i tähenduslikud katsed töötavad eraldi kohalikus PostgreSQL-is sünteetiliste
andmetega ning hõlmavad päriselt hoitud lukke ja samaaegseid ühendusi. Need
kontrollivad nii uue lugemise vabanemist kui ka kirjutamise kaitsete säilimist.
Rakenduskatsed kontrollivad tegelikku seansiloogikat ja vormi tagasisidet.

Testide, lähteräside ja build’i täpsed tulemused kuuluvad uue paketi tõenditesse.
R2 muudab ainult hilise kuvatõmmise tõendit, seisukirjet ja juhiseid. Täpsed
rakenduse, SQL-i ja paigaldaja katsed taaskasutatakse muutmata lähteräsidega;
uuendatud dokumentidega kogu lähtepuule tehakse uus build. Algne suletud pakett
säilib muutmata.

Maci/andmebaasi rakendus, uus commit/push, Verceli deployment ning telefoni
kasutuskäik on eraldi sammud. Selles ettevalmistuses tehtud kontrollid ei tõenda
viimase telefoni avaldamiskatse serveritulemust ega kogu portaali koormustaluvust.
