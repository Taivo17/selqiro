# Reklaami sihtlingi kontroll kohaliku HTTPS-lüüsiga

27.12.2026 · Salvestatud ohuga juhtumi taastamine

Linux piirab lüüsiprotsessi enda õigust ühendusi luua. Lubatud HTTPS-päringuks
annab eraldi protsess talle üle ühe juba avatud TCP-ühenduse. Katse kasutab
ainult kohalikku näidislehte ja ajutist sertifikaati. See ei muuda arvuti
üldisi tulemüürireegleid ega ühenda lüüsi portaaliga.

## Blokeeritud sihtlink halduri reklaamivaates

Proovikeskkonnas kuvab halduri valitud heakskiidetud reklaam ühe turvapaneeli.
Haldur näeb blokeeringu põhjust, vajadusel ooteaja lõppu ja järgmist sammu.
Paneeli ainus nupp **Värskenda olekut** loeb salvestatud seisu. Sisu
heakskiit ei tõenda sihtlingi ohutust.

- `AdvertisingAdminPage` annab ainult proovivaates detailile kaasa
  `readHold` lugemisfunktsiooni. Kehtima peavad aktiivne halduriprofiil,
  reklaami versioon ja sama salvestatud mustand. Tavaline haldurileht
  ja omanikuvaade kasutavad endist lingikontrolli. Avalikku marsruuti,
  päris teenuseühendust ega uut haldurinuppu ei lisatud.
- `readReviewHold` saab halduri ja profiili usaldatud katseseansist.
  `reviewHold.sql` otsib valitud ülevaatuse ja versiooni kaudu üles selle
  algse kontrolli. Samale aadressile viiv teine reklaam ei kvalifitseeru.
  Üks kirjutuskaitstud lugemine kontrollib õigusi ja suunamistõendit.
  Vaade saab tagasi valiku tunnused ja oleku. Juhtumi viide, aadress ja
  muutmisõigus ei kuulu olekuvastusesse.
- Ühenduse katkemisel, kaheksasekundilise tähtaja ületamisel või sobimatu
  vastuse korral kaovad vana põhjus ja juhis. Puuduv juhtum ei tõenda
  blokeeringu eemaldamist. Pärast ühenduse taastumist vajutab haldur
  **Värskenda olekut**. Hilinenud vastus ei asenda uuema lugemise tulemust.
  Lugemine ei ava linki, ei kinnita tulemust ega kasuta Web Riski päringumahtu.

`reviewHold.test.mjs` kontrollib ajutises PostgreSQL-is õigusi ja seoseid.
`reviewHoldView.test.mjs` kasutab ka tegelikku Reacti haldurilehte ja selle
nuppe mälus loodud dokumendis. Järjekord, sisselogimine ja fototeenus on
matkitud. Detail ja blokeering pärinevad ajutisest andmebaasist.
Brauseri kujundus ja päris konto kasutustee vajavad eraldi kontrolli.

## Üks eraldi kontrollitud ümbersuunamine

Tavaline `observe` peatub esimese ümbersuunamise järel. Ainult kohalik
`observeRedirect` saab jätkata ühelt kindlalt näidisaadressilt `/offer`
teisele aadressile `/final`. Mõlemad asuvad samas HTTPS-i näidisteenuses.
Päris sihtlehti ega Google’i teenust ei kasutata.

1. Näidisteenus seob väljastatud vastuse esimese töö TCP-ühendusega ja
   kinnitab vastuse aja, olekukoodi ja suuna. Esimene lüüs peab ise
   ümbersuunamise tuvastama ja töö lõpetama. Pelgalt lüüsi sõnumist ei piisa.
   Vahendaja kontrollib suunda sama `nextAdRedirect` reegliga. Teine
   domeen, tsükkel, tundlik parameeter, mitmeti mõistetav päis ning näitest
   erinev tee või päring ei käivita ka matkitud lisakontrolli.
2. Vahendaja kinnitab uuesti algse loa ja reklaamiversiooni. Ajutises
   PostgreSQL-is broneerib ta uue kontrolli senise UTC päeva loenduri
   kaudu. Lõppenud maht, puuduv kinnitus või varasem broneering peatab
   selle sammu. Korduslugemine ei käivita kontrolli.
3. Matkitud ohukontrolli tulemus peab kuuluma uuele tunnusele ja täpsele
   lahendatud aadressile ning olema saadud pärast suunamise tuvastamist.
   Algse kontrolli korduv kasutamine, oht või ebaselge vastus peatab töö.
4. Vahendaja käivitab teise lüüsiprotsessi. Pärast selle kaitse rakendumist
   saab väljastaja anda ühe uue ühendusloa. Algse reklaami andmed säilivad.
   Uue loa tähtaeg ei ületa algse loa ega kummagi ohutulemuse tähtaega.
   Korduslugemine kontrollib mõlemat tulemust ja viimasena uue loa
   kehtivust. Tühistamine algse loa lugemise ajal peatab uue ühenduse.
   Juba alustatud võrguoperatsiooni ei saa tühistamisega olematuks teha.
5. Teisele lehele läheb uus HTTPS-päring. Esimest päringut ei korrata.
   Küpsiseid, kasutaja tuvastusandmeid ega viitajat edasi ei anta. Uus
   suunamine peatab ahela. Lõpplehe HTML-i hindab eraldi protsess.
   Tulemus ei luba linki avada ega reklaami avaldada.

### Katse piirid

Näidisserver kinnitab enda väljastatud suuna ainult kohaliku katse jaoks.
Päris teenus vajab usaldatud kinnitust enda eraldatud ühenduskihist.
Lisakontrolli tabel ja loa väljastamine on ainult ajutise andmebaasi katses.
Tabelis on tunnused, sihtaadressi räsi, aeg ja kontrolli olek. Täisteksti
kujul aadressi sinna ei kirjutata.
Päris teenust pole ühendatud. Kontrollitakse üht suunamist
ühe algse töö piires. Töö ega selle katked ei käivita ühtki korduskatset.
Kogu katsejada ajapiir on 20 sekundit, kummalgi lüüsil kuni 10 sekundit.
Päringute ja sisu piirid allpool kehtivad igale lüüsile eraldi.

## Kuidas katse arvestab kontrollide arvu

Ühel kontol on UTC päeva jooksul kuni **20 broneeringut**. Kõigi kontode
peale kokku on piir **500**. Algse aadressi ja suunatud aadressi kontroll
kasutavad kumbki üht kohta. Mõlema puhul arvestatakse seda kontot, kes
alustas algset kontrolli. Profiili vahetamine ega hilisem läbivaatus teise
halduri poolt ei muuda arvestust. Kahe eri profiili 10 + 10 kontrolli järel
ei pääse sama konto suunamist kontrollima. Eraldi algatatud järelkontroll
kasutab ühe koha seda algatava administraatori kontolt ja üldloendurist.

- Loendatakse kinnitatud broneeringuid. Välise teenuse päringu tegelik aeg
  ja maksumus jäävad katse ulatusest välja. Sama toimingu korduslugemine
  ja vahemälust saadud vastus kohta ei kasuta.
- Üldloendur ja kontoloendur muutuvad ühes tehingus. Ühe piiri täitumisel
  jäävad mõlemad muutmata. Kinnitatud töö või loa kustutamine kohta ei taasta.
- Esmakordsel käivitamisel peavad päeva algsed kontrollitööd katma täpselt
  üldloenduri kasutuse. Puuduliku ajaloo korral katkeb seadistamine.
- Päevaloendurites on kontode kaupa eristamiseks iga päev uue juhuväärtusega
  arvutatud tunnused. Neis ei ole toorest kontotunnust, profiili ega URL-i.
  Esimene järgmise UTC päeva edukas broneering asendab eelmise päeva andmed.

## Sama sihtaadressi korduspiir

Otselingi ja suunamise kontrollid kasutavad sama 60-sekundilist ooteaega.
Piir kehtib täpsele aadressile kõigi kontode peale. Sama veebilehe teine
tee saab eraldi arvestuse. Ooteaeg algab koha broneerimisel. Suunamise
korral pikeneb see ühe minutini kontrolli alustamise hetkest.

- Kolmest samaaegsest taotlusest saab koha üks. Teised ei kuluta päeva
  üldpiiri ega konto piiri. Töö ja loa eemaldamisel säilib ooteaeg.
- `lookupWindow.sql` arvestab alguses viimase minuti tegelikke broneeringuid
  ka üle UTC päevapiiri. Vahemälu lugemine aega ei pikenda. Kirjetes on
  aadressi räsi, tähtajad ja poolelioleva suunamise ajutine seos kontrolliga.
  Aegunud kirjed eemaldatakse järgmise eduka broneeringu ajal.
- Üks minut ei lõpeta kehtivat ohuhoiatust. Ka pooleliolev otselingi
  kontroll takistab suunamise uut päringut. Aja möödumine ei käivita tööd.

## Kui suunatud aadressil tuvastatakse oht

Näites võib kahel reklaamijal olla sama otselink `/final`. Kui kolmas
reklaam suunab aadressilt `/offer` sinna ja kontroll kinnitab ohtu, kaotavad
mõlema reklaamija varasemad ohuleiuta tulemused kehtivuse. Aadressi
`/offer` enda kontroll jääb kehtima. Suunamist edasi ei järgita.

- Kontrollitakse täpset sihtaadressi, kontrolli tunnust, seost algse
  kontrolliga, reeglistiku versiooni ja tulemuse aega. Sama kontrolli hilisem
  lugemine võib avastada ohu ka pärast ühendusloa väljastamist. Vale aadressi
  või tunnusega vastus peatab suunamise ega muuda teise kontrolli tulemust.
- Otselingi kontroll ja ohu salvestamine võtavad sama aadressi ja reeglistiku
  luku. Ühes tehingus pikeneb ooteaeg vähemalt hoiatuse lõpuni, otselingi
  algtulemused ja vahemälukoopiad saavad oleku `stale` ning varasemad
  suunamisload tühistatakse. Olemasolev hoiatus jääb alles. Enne kinnitamist
  kontrollitakse, et ükski vana ohuleiuta tulemus pole enam kasutatav.
- Esialgse vastuse seos säilib broneeringu kustutamisel. Ohuleiuta vastuse
  korral säilib samas minutiaknas ainult üks hilisema paranduse jaoks vajalik
  räsi. See ei anna ühendusõigust. Tühistamine ei kuluta ega tagasta päeva
  päringukohta. Korduslugemine ei muuda teenuse tõrkejärgset ooteaega.
- Ohu salvestamisel jääb alles sama blokeering koos algse kontrolli ja
  tõendatud ümbersuunamise seosega. See kehtib nii kohe tuvastatud ohu
  kui ka varem ohuleiuta vastuse hilisema paranduse korral. Haldur leiab
  juhtumi pärast taaskäivitust ka siis, kui vaatlusluba on kustutatud.
- Hoiatuse ja ooteaja lõppedes saab haldur algatada sõltumatu järelkontrolli.
  Ohu põhjus jääb seni nähtavaks. Tõrge või uus oht jätab lingi suletuks.
  Ka ohuleiuta tulemus vajab halduri eraldi kinnitust. Kinnitamine ei
  taasta vanu lube, avalda reklaami ega ava sihtlehte.
- `redirectCaseRestart.test.mjs` käivitab lugemiseks ja kinnitamiseks uued
  protsessid. Katse kontrollib sama juhtumi viidet, õigusi, päringute arvu
  ja kinnituse tagasilugemist. Ajapiire muudetakse ainult katsebaasis.

## Kui hoiatust ei saa salvestada

Enne matkitud päringut ja enne iga hilisemat tulemuse lugemist salvestab
väljastaja eraldi tehingus konkreetse sihtaadressi blokeeringu. Kui salvestus
ei saa kinnitust, jääb vastav päring või lugemine ära. Andmebaasiühendust
pole vaja päringu ajaks lukku jätta. Teiste aadresside kontroll võib jätkuda.

- `destinationHold.sql` hoiab piirangut oma tabelis. Broneeringu kustutamine,
  minutiline ooteaeg, UTC päeva vahetus ega väljastaja taaskäivitus ei eemalda
  blokeeringut. Tabelis ei ole URL-i, kontot ega reklaamiteksti.
- `holdAuthority.mjs` kasutab ühe katse lõpetamiseks üht juhutunnust.
  Andmebaasi jääb sellest räsi. Väljastaja loobub tunnusest enne tehingu
  alustamist. Katkestuse järel ei saa sama vastust uuesti eduna salvestada.
- Ohu korral vahetub lõpetamistunnus. Enne tehingu kinnitamist kontrollib
  väljastaja, et juhtumi seos säilis ja kumbki ooteaeg ei lühenenud.
  Salvestustõrke korral säilib eelnevalt loodud blokeering. Kui kaob ainult
  kinnitusvastus, jäävad jõusse nii blokeering kui ka vanade lubade tühistus.
- Kehtiva blokeeringu ajal kuvab lugemine varasema ohuleiuta tulemuse
  kehtetuna. Vana töö kordamine, vahemälu, varasem vaatluse luba ja
  suunamise ühendusluba ei anna õigust jätkata. Otselingi liidesed nõuavad
  tehingutaset `READ COMMITTED`, et välistada varasema andmebaasivaate kasutus.

## Kui kaks reklaami jõuavad samale aadressile

Blokeering kehtib täpsele sihtaadressile. Kui reklaam A suunab aadressile,
mille reklaam B avab otse, jääb A juhtumi lahendamine A juurde. B ei saa
seda üle võtta isegi siis, kui mõlema reklaami sisu on heaks kiidetud.
Võõra juhtumi taotlus peatub enne uue päringu broneerimist.

Kattuva ohu korral jääb olemasolevale blokeeringule alles pikim hoiatuse
lõpuaeg. Lühem hoiatus, algkirje kustutamine ja taaskäivitus ei ennista
varasemat puhast tulemust. Poolelioleva katse vana vastus ei saa piirangut
eemaldada. Pärast ooteaja lõppu saab haldur algatada uue sõltumatu kontrolli
ja ohuleiuta tulemuse eraldi kinnitada. Automaatset kordust ei ole.

`sharedDestination.test.mjs` kontrollib ka kahte sama algusaadressiga
reklaami, puudulikku juhtumiseost ja korraga alustatud otselingi kontrolle.
Hilinenud hoiatus lisatakse katseandmebaasi otse, sest tavapärane teine
taotlus peatub juba enne teenuse poole pöördumist.

### Sõltumatu järelkontroll

Otselingi kaudu saab lahendada blokeeringu, millel puuduvad nii
ümbersuunamistõend kui ka ümbersuunamise juhtumiseosed. Esimene
`independentCheck.sql` kaudu broneeritud kontroll seob selle ühe heakskiidetud
reklaami ja versiooniga. Kui kontrollikirje hiljem puudub, jääb link suletuks.

1. Pärast vähemalt 60 sekundit võib aktiivne administraator eraldi algatada
   `observation_recheck` toimingu. Server tuletab aadressi reklaamiversioonist,
   tühistab vanad kinnitused ja broneerib uue otselingi kontrolli. Sellele
   kehtivad senised konto, portaali ja teenuse piirid. Ükski taustatöö ega
   värskendamine seda ei käivita. Ka ooteaja lõpp ei ava linki.
2. Uus tulemus salvestatakse otselingi tavapärasel viisil. Veel ei saa vana
   ega uut kinnitust kasutada. Tõrge, hoiatus või puuduv tulemus jätab
   blokeeringu alles.
3. `observation_confirm` loeb hilisemas tehingus sama administraatori
   algatatud kontrolli andmebaasist uuesti. Klient ei saa anda hinnangut.
   Ainult sama aadressi, reklaamiversiooni ja värske kontrolli kehtiv
   ohuleiuta tulemus lubab blokeeringu eemaldada. Vanad load ei taastu.

### Kui blokeering tekkis tõendatud ümbersuunamise kaudu

Kohalikus katses piisab ka varem tõendatud ümbersuunamisest. Väljastaja
tunneb üht kindlat näidispaari `/offer` → `/final`. Algse HTTPS-vastuse
ja reklaamiõiguse kontrolli järel saab ainult sama toiming siduda suunamise
andmebaasi vaatlusloaga. Tavaline broneering sellist tõendit ei loo.

- Enne matkitud päringut või tulemuse lugemist kannab väljastaja tõendi
  blokeeringu juurde. Seos hõlmab haldurit, aktiivset profiili, reklaami
  versiooni, algset kontrolli, suunamise kontrolli, aega, olekukoodi ja
  täpset sihtaadressi. Alles jäävad räsid, vastuse aeg ja olekukood 302.
  Algse loa kustutamine ei kaota blokeeringut ega tõendit.
- `redirectRecovery.sql` ja `redirectRecovery.mjs` lubavad samal aktiivsel
  administraatoril pärast ooteaega algatada toimingu `recheckRedirect`.
  Vaja on algseid tunnuseid ja uut toimingutunnust. Täisaadressi, otsust
  ega uut suunda sisestada ei saa. Kontrolli tunnuse loob andmebaas.
  Vähemalt 10 minutit vana suunamine on aegunud. Kehtima peavad ka algne
  reklaamiversioon ja selle viimane otselingi kontroll.
- Üks broneering lubab kuni ühe uue matkitud päringu. Enne saatmist
  kontrollitakse õigusi, tähtaegu ja ühist teenusepausi uuesti. Tõrge,
  aegumine, katkestus ja puuduv salvestus jätavad blokeeringu alles.
  Uus oht pikendab ooteaega vähemalt hoiatuse lõpuni. Puuduvad automaatsed
  kordused. Lehte ei laadita ja uut vaatlusluba ei looda.
- `confirmRedirect` loeb hilisemas tehingus sama toimingu värske ohuleiuta
  tulemuse ning kontrollib uuesti õigusi ja suunamise tõendit. Alles siis
  võib eemaldada blokeeringu ja sellega seotud ajutised kontrollikirjed.
  Vanad kinnitused jäävad kehtetuks. Uus vaatlus nõuab taas tavalisi lube.

### Aegunud ümbersuunamistõendi uuendamine

Kui suunamisest on möödas vähemalt kümme minutit, saab haldur katses
taotleda uut vaatlust toiminguga `renewRedirect`. Siht jääb kogu uuenduse
ajal blokeerituks. Aja möödumine ei käivita tööd.

1. Sama haldur ja aktiivne profiil peavad tõendama seose sama heakskiidetud
   reklaamiversiooni, mustandi, algse kontrolli ja suunamisega. Väljastaja
   taastab varasema seose algse kontrollitöö andmetest. Aegunud tulemus
   üksi ei anna ühegi päringu õigust. Kui varasem töö puudub või seos on
   muutunud, jääb siht blokeerituks.
2. Lähteaadressil peab olema uus kehtiv ohuleiuta otsekontroll. Vana töö
   vaatlusluba on ära kasutatud. Vahemälukoopia uut luba ei anna. Algse
   aadressi ohuleiuta tulemuse kehtivusaeg on üks tund. Seega võib kümne
   minuti vanuse tõendi uuendamiseks olla vaja oodata järgmise lubatud
   otsekontrollini. Uuendamine ei käivita ise ühtki Google’i päringut.
3. `redirectRenewal.sql` tarbib ühe tavalise vaatlusloa koos seniste
   reklaamija, hosti ja portaali piiridega. Eraldi kirje seob loa täpse
   blokeeringuga. Seda luba ei saa muuta suunamise jätkamise loaks.
   Lüüs teeb kuni ühe GET-päringu algsele aadressile `/offer`. See ei ava
   ühendust sihtkohta `/final`. Ühenduse ajal ei hoita andmebaasilukku.
4. Näidisteenus ja lüüs peavad kinnitama ümbersuunamist samal ühendusel.
   `redirectRenewal.mjs` nõuab olekut 302 ja täpselt sama sihtaadressi.
   Muutunud tee, päringuosa või päritolu, mitmeti mõistetav vastus ja
   puuduv suunamine jätavad tõendi uuendamata. Pärast võrgutööd
   kontrollitakse veel kord luba, reklaami ja blokeeringut.
5. Uue tõendi salvestus muudab vana lõpetamistunnuse kehtetuks.
   Blokeering ja ooteaeg säilivad. Kui tehingu kinnitus kaob, ei korrata
   vaatlust ega salvestust. Ainult uus sõltumatu järelkontroll ja hilisem
   ohuleiuta tulemuse tagasilugemine lubavad blokeeringu eemaldada.

Katse kasutab ajutist PostgreSQL-i ja üht kohalikku HTTPS-i näidispaari.
Päris teenus, selle võrgupiirid ja paigaldus jäävad eraldi.

## Blokeeritud sihtlingi olek haldurile

`redirectStatus` loeb ühe tõendatud juhtumi olekut ajutisest andmebaasist.
See nõuab teenuserolli ja selle rolli kinnitust, kirjutuskaitstud tehingut
ning konkreetse halduri, aktiivse profiili, ülevaatuse, versiooni, mustandi,
algse kontrolli ja ümbersuunamise seost. Server kontrollib iga lugemise
ajal ka reklaamija saadavust ja reklaami kehtivat heakskiitu. Puuduv
ligipääs, tundmatu juhtum ja lõppenud blokeering annavad sama tühja
vastuse. Ükski neist ei kinnita lingi ohutust.

`redirectStatus.sql` määrab järgmise sammu ühe päringu andmetest.
`statusLimits.sql` arvutab ooteajad senistest loenduritest ja lubadest.
Vaade ei reserveeri mahtu ega muuda ühtegi loendurit. Ooteaja korral
näitab see hiliseimat kehtivat tähtaega koos põhjuse ja ajavööndiga.
Täpseid loendureid, aadresse ja konto või juhtumi tunnuseid vastuses pole.

| Olukord | Mida haldur näeb |
| --- | --- |
| Kontroll käib, teenus on pausil või piir on täis | Ooteaeg ja soovitus seejärel olekut värskendada |
| Tõend on aegunud ja puudub uus sobiv algse lingi kontroll | Pärast ooteaega tuleb kontrollida algset reklaamilinki |
| Uus algse lingi kontroll kehtib ja vaatlusluba on saadaval | Tõendit saab uuendada algse lingi kaudu |
| Tõend kehtib ja blokeering vajab uut kontrolli | Sihtaadress vajab sõltumatut järelkontrolli |
| Järelkontrolli ohuleiuta tulemus on salvestatud | Tulemus vajab eraldi kinnitamist |
| Luba kulus tulemuseta või otselingi kontroll jäi pooleli | Haldur peab juhtumi üle vaatama |

`RedirectStatusPanel` näitab olekut eesti või inglise keeles. Selle ainus
nupp värskendab andmeid. Avamine ja värskendamine ei loo ühendust
reklaamija ega Google’iga. Lugemise ajapiir on 8 sekundit. Vaade eemaldab
aegunud juhise ooteaja lõpus või hiljemalt minuti möödudes ilma uue
päringuta. Kõik kirjutustoimingud jäävad eraldi ja peavad oma õigusi
uuesti kontrollima. Iga vastuse korral jäävad avamine ja avaldamine keelatuks.

Komponendi kutsuja annab kaasa stabiilse lugemisfunktsiooni ja muudab
`scopeKey` väärtust konto, profiili, versiooni või suunamise muutumisel.
Endise vaate hiline vastus uude vaatesse ei jõua. Mooduli katsed ühendavad
PostgreSQL-i lugemise olekuhalduse ja Reacti vaatega. Päris API ja portaali
haldusleht on veel ühendamata.

## Blokeeritud juhtumi leidmine pärast taaskäivitust

Haldur saab katses valida **Leia blokeeritud juhtum**. Otsing algab alles
nupuvajutusest. Haldur ei pea sisestama reklaami aadressi või koodi.
Leitud juhtumi juures näeb ta lühikest juhtuminumbrit ja senist olekuvaadet.
Ühe näidispaari korral saab korraga olla üks selline blokeering.
See katse ei ava teiste reklaamide otsingut ega juhtumite üldloendit.

- `holdAuthority.mjs` lisab tõendatud suunamise blokeeringule algse
  kontrolli ja suunamise kontrolli tunnused. Sama tehing loeb mõlemad
  tagasi enne teenusepäringut. Kui seos jääb salvestamata, päringut ei tehta.
  Tunnused on privaatsed. Blokeeringu juurde ei lisata aadressi, kontot,
  profiili ega reklaamiteksti. Broneeringu või kontrollitöö kustutamine
  ei kustuta blokeeringut.
- `redirectCase.sql` leiab jäädava seose abil sama reklaami ja kutsub
  olemasolevat olekukontrolli ühes kirjutuskaitstud päringus. Server annab
  kaasa ainult sisselogitud kasutaja ja aktiivse profiili. Igal lugemisel
  kontrollitakse halduri õigusi, reklaamija saadavust, kehtivat versiooni
  ja algset ümbersuunamistõendit. Teisel halduril ega sama konto teisel
  profiilil puudub selle juhtumi vaatamise õigus.
- Puuduv töö, tõendita blokeering, vigane seos, muudetud reklaam ja
  puuduv ligipääs annavad sama tühja vastuse. Aadress jääb blokeerituks.
  Vanade seoseta kirjete jaoks ei tuletata õigusi aadressi sarnasuse põhjal.
- Tõendi uuendamisel vahetub algse kontrolli tunnus samas tehingus uue
  tõendiga. Suunamise tunnusest tuletatud 12 märgiga number jääb samaks.
  Seda numbrit näidatakse ainult äratundmiseks. Liides ei võta seda sisendina
  vastu. Blokeeringu eemaldamisel kaob seos koos sellega.
- `RedirectCaseFinder` eemaldab andmed uue lugemise alguses, aegumisel
  ja profiilivahetusel. Kutsuja peab siduma lugemise usaldatud seansiga
  ning muutma `scopeKey` väärtust seansi või aktiivse profiili vahetusel.
  Aegumine, lehe avamine ja taaskäivitus ei käivita automaatset otsingut.
  Leidmine ei taasta varasemat lõpetamisluba, ei kinnita tulemust, ei
  kuluta kontrollimahtu ega loo ühendust sihtlehe või Google’iga.

`redirectCaseRestart.test.mjs` käivitab järjest eraldi Node’i protsesse
sama ajutise PostgreSQL-i vastas pärast broneeringu kustutamist. Otsinguks
piisab kohaliku katsebaasi pordist ja halduri seansi kahest tunnusest.
Katse võrdleb juhtuminumbrit, blokeeringu rida, kulunud mahtu ja ühendusi
ning kontrollib õiguse äravõtmist. Teised `redirectCase*.test.mjs` katsed
katavad vigase seose, uuendamise, eraldi kinnitamise, ligipääsu ja Reacti
vaate. See on rakendusserveri taaskäivituse katse säilinud andmebaasiga.

## Järelkontroll taastatud juhtumist

Kohaliku katse **Leia blokeeritud juhtum** avab õigustega haldurile ühe
tõendatud ümbersuunamise. Ainult lugemiseks mõeldud vaade jääb alles.
Uue `RedirectCaseReview` vaate kasutamiseks seob kutsuja `read`, `run` ja `check`
usaldatud seansiga ning vahetab seansi või profiili muutudes `scopeKey`.
Katse kasutab ajutist PostgreSQL-i ja matkib välise kontrolliteenuse vastust.
Vaade ei ole portaali halduslehele ega avalikule API-le ühendatud.

1. **Alusta järelkontrolli** avab küsimuse koos päevase kulu selgitusega.
   **Loobu** jätab päringu tegemata. Nõusolekul kontrollib vahendaja
   õigusi, reklaami versiooni ja suunamistõendit uuesti. Lubatud katse
   broneerib ühe koha konto ja portaali päevamahus. Ükski samm ei ava
   sihtlehte. Topeltklõps ega paralleelne algatus ei korda päringut.
2. Järelkontrolli vastuse järel loeb vaade sama juhtumi olekut ühe korra.
   Ka ohuleiuta tulemuse korral on aadress endiselt blokeeritud. Oht,
   katkestus, vale vastus või salvestuse nurjumine ei anna kinnitamisõigust.
   Ooteaeg ja aegunud tõend ei käivita automaatset uut kontrolli.
3. **Kinnita tulemus** on võimalik ainult värskelt loetud, andmebaasis
   kinnistunud ja jätkuvalt kehtiva ohuleiuta tulemuse korral.
   **Kinnita ja eemalda blokeering** nõuab uut teadlikku valikut.
   Eraldi tehing kontrollib uuesti õigusi ja täpset tulemust ning loeb
   muudatuse tagasi. See ei kuluta päringut, ava linki ega avalda reklaami.
   Kinnituse vastuse kadumisel näitab vaade ebakindlust. Kadunud juhtum
   ei tõenda, et just see kinnitus jõustus. Kirjutust ei korrata.

`redirectReview.sql` loeb õiguse ja oleku samast kirjutuskaitstud
hetkeseisust. Juhtuminumber on ainult äratundmiseks. Kuni 60 sekundit
kehtiv toimingu tunnus seob valiku halduri, profiili, blokeeringu seisu
ja sammuga. Kinnitamine seostub ka täpse järelkontrolli kirjega.
Tunnus ei anna ligipääsu. Vahendaja leiab seosed serveris ja kontrollib
nende kehtivust uuesti lukustatud tehingus. Vaade ei vali aadressi,
tööd ega kontrolliteenust. Tunnust ei panda vaate teksti ega püsimällu.

`redirectReview*.test.mjs` ühendab vaate, olekuhalduse ja andmebaasi
ning katsetab ka õiguste muutumist, konkureerivaid algatusi ja kadunud
vastuseid. Taaskäivituskatses teeb iga sammu uus Node’i protsess.
Lisaks seansile saab ta valitud toimingu ja vajadusel lühiajalise tunnuse.
Säilinud andmebaasist leiab haldur endiselt blokeeritud juhtumi ka
pärast õnnestunud järelkontrolli ja enne eraldi kinnitamist.

## Kui blokeeringu eemaldamise vastus ei jõua haldurini

Haldur valib **Kontrolli kinnituse tulemust**. See nupp küsib ühe
teadlikult algatatud kinnituse kohta ainult salvestatud andmeid.
**Värskenda olekut** loeb aktiivset juhtumit. Kumbki käsk ei pöördu
Google’i poole, ei ava aadressi, ei broneeri päringut ega korda eemaldamist.
Vaate avamine, ajalõpp ja ühenduse taastumine ei algata kumbagi käsku.

- **Kinnitus jõustus** tähendab, et just selle toimingu tõend on olemas.
  Vaates on kinnitamise ja andmete lugemise aeg. See ei tõenda praegust
  ohutust ega anna avaldamisluba.
- Kui aadressil on vahepeal **uus blokeering**, kuvatakse see koos varasema
  kinnitusega. Uus blokeering säilib ja selle üksikasju ei väljastata.
- **Kinnituse jõustumist ei õnnestunud tõendada** jätab tulemuse lahtiseks.
  Puuduv juhtum, õiguse kadumine, vale või aegunud tunnus, katkestatud
  lugemine ja puuduva tõendiga kirjutus ei anna eduteadet.

Vaade tekitab enne käsitsi kinnitamist uue juhusliku UUID. `run` edastab
selle kinnitamisel muutmata kujul väljastajale `confirmCase` neljanda
argumendina. `check` kutsub ainult `confirmationResult` lugemist ja annab
seansile lisaks üksnes selle UUID. Vahelehes säilib poolelioleva toimingu
jaoks ainult tunnus ja selle aegumisaeg. Sama vahelehe uuesti laadimisel
saab haldur jätkata, kui kutsuja annab sama seansi, profiili ja reklaami
kohta püsiva läbipaistmatu `scopeKey` (64 väikest kuueteistkümnendmärki).
Salvestusruumi keelu või muu võtmekuju puhul säilib võimalus avatud vaate
mälus. Eduka vastuse järel eemaldatakse ootel kirje. Uus käsitsi algatatud
kinnitus asendab samas vaates eelmise ootel tunnuse.

`confirmation.sql` kuulub ainult ajutisse lüüsikatsesse. Kinnituskirje
kirjutamine, selle tagasilugemine ja blokeeringu eemaldamine toimuvad
ühes tehingus. Ühegi sammu nurjumisel ei kinnitata tehingut. Tõend on
seotud toimingu, algse halduri, aktiivse profiili ja kinnitatud versiooniga.
See ei sisalda toorest toimingutunnust, aadressi ega eemaldamist lubavat
käsku. Algne haldur peab olema ka lugemisel õigustatud ja reklaam kehtiv.
Ligipääs lõpeb 24 tunni möödumisel. Aegunud tõendid koristab järgmine
edukas kinnitamine. Ülevaatuse kustutamine eemaldab seotud kirjed kohe.
Lugemine ei pikenda säilimist ega käivita koristust.

## Kahe reklaamijuhtumi samaaegne taastamine

Kui kahe kinnituse ajal katkes ühendus, saab haldur valida
**Kontrolli mõlemat kinnitust**. Mõlemad lugemised algavad kohe.
Varem vastuse saanud juhtum näitab oma tulemust ka siis, kui teine
alles ootab. Iga tulemust saab endiselt kontrollida eraldi.
Ühise nupuga ei saa kinnitada, blokeeringut eemaldada ega uut
järelkontrolli tellida.

- Ajutises PostgreSQL-is on kaks eri reklaamija heakskiidetud reklaami
  ja kaks eri sihtaadressi. `pairedFixture.mjs` seob mõlemad sünteetilised
  302-tõendid tegelike katsebroneeringutega. Teine suund lisandub ainult
  taastamiskatsesse. Kohalik HTTPS-lüüs ja tõendi uuendamine kasutavad
  endiselt ainult esimest suunda.
- `recoveryCases` saab vahendajalt aktiivse seansi lugemise funktsiooni
  ja matkitud kontrolliteenuse. Ühe kirjutuskaitstud päringuga saab
  haldur kuni kaks tunnuse ja kuvatava numbri paari. Iga suuna puhul
  eelistatakse ligipääsetavat aktiivset juhtumit. Eemaldatud blokeeringu
  korral saab sama haldur kehtiva tõendi põhjal sama tunnuse taastada
  kuni 24 tunni jooksul. Toimingutunnust, tulemust ega käsku see päring
  ei tagasta.
- Server seob läbipaistmatu võtme halduri, aktiivse profiili, ülevaatuse,
  reklaamiversiooni, suunamise ja sihtkoha räsiga. Iga uus toiming nõuab
  kehtivat ligipääsu. Kinnitus kontrollib lukustatud blokeeringut ja
  sama järelkontrolli tõendit. Korduv toimingutunnus pöörab teise
  eemaldamise tagasi. Ühe juhtumi tulemus ei tõenda teise eemaldamist.
- `RedirectCasePair` kasutab kaht eraldi olekuhaldurit ja sama vahelehe
  kaht eraldi kirjet. Kutsuja säilitab iga juhtumi lugemis- ja
  tegevusfunktsioonid kaartide ümbertõstmisel ning vahetab need koos
  seansiga. Vastus peab kandma õiget juhtumivõtit. Kinnituse ja selle
  tulemuse puhul peab vastama ka toimingutunnus. Puuduv või võõras
  tõend jätab tulemuse lahtiseks. Lugemine ei tühjenda naabri kirjet.
- `pairedRecovery*.test.mjs` kontrollib muu hulgas mõlema kinnituse
  vastuse kadumist, vaate ja vahendaja taasloomist, vastupidist järjekorda,
  uut blokeeringut teisel aadressil, samal ajal sama tunnusega kinnitamist
  ja õiguste kadumist. Kontrollitakse ka blokeeringu andmebaasirea versiooni,
  vastuste kuuluvust ja muutumatut päringumahtu taastamise ajal.

See vaatekatse kasutab eri sihtkohti. Päris haldusleht ja avaldamine jäävad
ühendamata. Päris Google’i teenust ega reklaamija lehte ei kasutata.

## Teenuse ühine ooteaeg

Vahendaja kontrollib teenuse seisundit broneerimisel ja enne matkitud
päringut. Enne saatmist loeb ta uuesti ka algse loa. Kui vahepeal kaob
õigus või algab paus, jääb juba broneeritud koht kasutatuks. Uut ühendust
ei avata. Päringu ajal ei hoita andmebaasi tehingut avatuna.

Kadunud või vigane vastus ja neljasekundiline ajalõpp käivitavad mõlemale
kontrolliviisile ühise ooteaja. Esimene paus on vähemalt 60 sekundit.
Korduvatel tõrgetel kahekordistub paus kuni ühe tunnini. Teenuse pikemat
ootesoovitust arvestatakse sama ülempiiri piires. Kasutaja katkestus ei
tekita teenusetõrget. Hilinenud edu ei kustuta uuemat tõrget. Sama kontrolli
lõpetamine kordusena ei pikenda pausi. Tulemuse lugemine jääb võimalikuks.

`redirectBudget.mjs` lubab selle katse üksnes ajutises kohalikus PostgreSQL-is.
Mõõdetakse broneeringuid ja matkitud kontrollide algust. Täpset välisvõrgu
liikluse ajastust see ei tõenda. Portaal ja väljastatud paigaldused säilivad.

## Kuidas lüüs ühenduse saab

1. Katse käivitab näidislehe juhuslikul kohalikul pordil. Iga töö saab uue
   lüüsiprotsessi. Loa väljastaja andmebaasiühendus jääb sellest välja.
2. Lüüs valmistab ette TLS-i ja eraldi võrguühenduseta HTML-kontrollija.
   Seejärel rakendab lüüs kõigile enda lõimedele Linuxi süsteemikutsete
   filtri ja kontrollib keelde. Kui see ei õnnestu, ei küsita luba.
3. Vahendaja aktsepteerib ainult töö alustamise ja loa lugemise käske.
   Lüüs ei saa määrata aadressi, porti ega loa tunnust. Vahendaja kontrollib
   ise töö seost otselingiga ja pärast teist edukat korduslugemist loob
   ühenduse enda käivitatud näidislehega. Õigus ühendus luua kulub enne
   ühenduskatset. Ebaselge üleandmine ei käivita korduskatset.
4. Lüüs kontrollib üleantud ühenduse vastaspoolt. HTTPS-klient saab ühenduse
   alles pärast sertifikaadi kinnitamist. Puuduv, võõras või korduv üleandmine
   lõpetab töö. Teist ühendust ega uut nimelahendust ei kasutata.
5. Õigust kontrollitakse enne aadressi lahendamist, enne ühendust, enne
   HTML-i edastamist ning pärast sisuhinnangu saamist. Loa kadumisel
   jäetakse tulemus kõrvale. Juba saadetud päringut ei saa tagasi võtta.
6. Ümbersuunamisel selle protsessi töö lõpeb. Kontrollijani jõuavad üksnes tervikliku
   HTML-i baidid. Tulemus ei luba linki avada ega reklaami avaldada.

## Mis on tõendatud

- Kaks kohalikku TCP-teenust võtsid kontrollühenduse vastu. Üks neist
  jäljendas andmebaasi kuulavat porti. Otseühenduse katse sama filtriga
  eraldi protsessist andis mõlemale veakoodi `EPERM`. Kummalegi ei
  lisandunud ühtegi ühendust. Päris andmebaasi selleks ei kasutatud.
- Unix-pesa avamine ja UDP-pordi sidumine andsid samuti `EPERM`. Nende
  puhul võivad kehtida ka katsekeskkonna enda keelud. Kättesaadavust
  enne filtrit nõuab katse mõlemalt TCP-teenuselt.
- Filtriga lüüs sai loa alusel näidislehe vastuse. Kaks samaaegset
  taotlust ja hilisem kordus tegid ühe loa kohta ühe HTTPS-päringu.
  Vale sertifikaadi korral jäi HTTP-päringute arv nulliks.

Piirang algab pärast usaldatud käivitust. Filter keelab uute ühenduste
loomise. Juba üle antud ühenduse kasutust, päringu teed ja päringute arvu
kontrollib rakendus. Vahendaja jääb usaldatud protsessiks. Katse ei tõenda
pilvevõrgu eraldust ega üldist kaitset pahatahtliku koodi vastu.

| Mõõdik | Piir |
| --- | --- |
| HTTPS ühe ühendusloa kohta | kuni 1 päring |
| Vastuse päiste piir HTTP parseris | 16 KiB |
| HTML-i sisu | 128 KiB |
| Dekrüpteeritud HTTP-vastus koos päiste ja edastusvorminguga | 160 KiB |
| HTTPS-päringu aeg | 4 sekundit |
| Kontrollija eluiga katses | kuni 8 sekundit |

HTTP mahu ületamisel lõpetatakse töö piiri ületava andmeploki saamisel.
See ei piira TLS-i kätluse ega juba võrgu puhvrisse jõudnud baitide arvu.

## Kordamine

Kasuta Linuxi x86-64 keskkonda Node.js 24-ga. Vajalikud on eelmise
[eralduskatse](../isolation/README.md) eeldused, kohalik OpenSSL,
C-kompilaator ja ajutine PostgreSQL-i testikeskkond. Käivita hoidla juurkaustas

```sh
node --test --test-concurrency=2 tests/advertising-observation/gateway/*.test.mjs \
  tests/advertising-observation/isolation/*.test.mjs \
  tests/advertising-destination/{observe,exchange,directAuthority}.test.cjs
```

Katse hõlmab otselingi ja ümbersuunamise õigusi, protsesside eraldust,
sertifikaadi kontrolli, mahupiire ning üheaegseid taotlusi. Kontrollitakse
nii ühenduste kui ka tegelike GET-päringute arvu. Kui suunamisluba kaob
viimase algse õiguse lugemise ajal, peab ühendusi jääma täpselt üks.
Tulemuse hilisem kõrvalejätmine üksi ei täida seda nõuet.

Kontode, päevapiiride ja ümbersuunamiste sihitud katsed käivituvad Bashis nii

```sh
node --test --test-concurrency=2 tests/advertising-observation/gateway/*.test.mjs
```

Tehnilist tausta annavad [Linuxi filtrite juhend](https://docs.kernel.org/userspace-api/seccomp_filter.html),
[seccomp ja TSYNC](https://man7.org/linux/man-pages/man2/seccomp.2.html),
[Node.js-i ühenduse üleandmine](https://nodejs.org/api/child_process.html)
ja [TLS](https://nodejs.org/api/tls.html).
