# Selqiro — valmis reklaampildi ja paigutamise kandidaat

Seis: 20.12.2026 Europe/Tallinn. Production on endiselt vastu võetud
4c5795e. Uus work/reklaam-banner-20261220 kandidaat lisab valmis reklaampildi
ja eraldi arvuti-/telefonipaigutuse. Kandidaadi kontrollid on läbinud;
Maci paigaldus ja päris portaali vastuvõtt pole veel toimunud.

## Uus paigalduspakk ja kontroll

Paki selqiro-reklaam-banner-20261220.zip lahti Downloads-kausta ja käivita:

    python3 -I -B "$HOME/Downloads/selqiro-reklaam-banner-20261220/uuenda.py" --publish

Paigaldaja nõuab puhast main-haru paigaldatud 4c5795e juures. Uus kandidaat
on selle otsene laps ning säilitab 264ccf9 vastuvõtudokumendid. Manifest
seob täpse commit’i, puu, testid, kuus route’i ja SQL-failid. Käivitus teeb
valitud kontrollid ja ühe värske build’i, kinnitab vana andmebaasikataloogi,
muudab ühe tehinguga ainult valid_fields(text) V2/V3 tuge ning loeb tulemuse
sõltumatult tagasi. Alles kinnitatud tulemuse järel saadetakse sama commit
main’i. Tabeleid, kasutajaandmeid, RPC allkirju, Storage’i ega sõltuvusi ei
muudeta. Ebaselget kirjutust, build’i ega push’i automaatselt ei korrata.

Lõpus saada SAADA SEE FAIL real nimetatud JSON-raport. Kui raportit ei teki,
saada täpne STOP-rida. Varasemad lõpetatud paketid ja päevikud jäävad alles.

## Bänneri nähtav käitumine

Uue mustandi valik on Valmis reklaampilt; vana V1/V2 mustand avaneb senise
Pilt ja tekst kujundusega. Reklaamija saab valiku teadlikult muuta.
Arvuti pildiala on 5:1 (soovitus 1600 × 320), telefoni pildiala 2:1.
Üks pilt kasutab kaht eraldi paigutust. Kogu pilt on vaikevalik; Täida raam
lubab lohistamist, suurendust ja asukoha liugureid, kuid võib teksti kärpida.
Rakenda sobitus muudab vormi, Salvesta mustand talletab selle kontole.

Reklaami märgis, reklaamija nimi ja sihtdomeen jäävad pildist eraldi.
Pildi põhisõnum tekstina on telefonis loetav ning ekraanilugejale kättesaadav.
Puuduv pilt märgitakse eelvaate kontrollis; pooliku mustandi saab salvestada.
Vahetatud pilt alustab mõlema vaate sobitamist uuesti. Sama pildi teadlik
salvestamise korduskatse jätab paigutuse alles. Ajutine rakendamata sobitus
peatab Salvesta-nupu ja kuulub lahkumishoiatusse. Loobu ei muuda mustandit.

Paigalduse järel kontrolli oma olemasoleva mustandi avamist, bänneri valikut,
tervikpildi/raami täitmise ja Loobu/Rakenda käitumist, seejärel salvestamist
ning teises seadmes taastumist. Arvuti/telefoni lüliti määrab eelvaate suhte
ka siis, kui vaatad arvutieeltööd telefonis. Laia valmis kujunduse pisike
tekst võib telefonis jääda raskesti loetavaks; eraldi teine telefonipilt
pole selles väljalaskes lisatud.

## Kandidaadi kontrollid ja piir

78/78 rakenduse testi, 9/9 kohaliku PostgreSQL 17.6 testi ja 11/11
paigalduspaki kontrolli läbisid. Sihitud ESLint ja üks värske Next.js 16.4.6
build läbisid; build 19,63 sekundit. Kuus nõutud route’i on olemas ja
1363 sisendit jäid kontrollide jooksul muutmata. Sõltumatu staatiline
ristülevaatus hõlmas värske pildi/sessioni kaitset, Rakenda/Loobu/Salvesta
käitumist ning privaatset eelvaadet. Minimeeritud tõend on
proofs/advertising-banner-20261220/verification.json.

Töötavat kohalikku brauserit pole: geomeetria, puutejuhtimine ja päris
seadmete visuaalne vastuvõtt tuleb kinnitada portaalis. Native SQL kasutas
ajutist kohalikku andmebaasi, build sünteetilisi keskkonnaväärtusi.
Eelvaade jääb privaatseks ega ava sihtlinki. Kogu bänneri avalik link,
sihtlingi kontroll, sisuhinnang, kampaania, ajastatud vahetus, Energy ja
makse/arve jätkuvad järgmistes etappides. Kavand:
docs/architecture/advertising-banner-20261220.md.

## Eelmine vastuvõetud avalik versioon: Minu teadete telefoniparandus

Seis: 20.12.2026 Europe/Tallinn. Paigaldatud commit on
**4c5795e21837bef8625925d10e3c0a448a5dfe37**, puu
`42b155eadf764802ff740824a85cd62de8cbed37`; ainus vahetu vanem on
`6f6c090b248cb5a0ddbee6ed61b1324a24f2a75b`. Maci paigaldus, sama commit’i
Production ja kasutaja pildil nähtav Minu teadete telefonipaigutus on
vastu võetud eraldi tõenditega.

## Maci paigaldus ja eraldi Productioni kinnitus

Auditeeritud Maci jooks lõppes 20.12.2026 kell **20.16.09 Eesti aja järgi**:
`stage=complete`, `last_stop=null`. Raport kinnitab **21/21 testi**, handoff’i,
üht värsket Next.js 16.4.6 build’i ning täpse commit’i kontrollitud push’i.
Raport seoti väljastatud ZIP-i, manifesti ja kontrollitud sisenditega.
Sõltuvusi ei paigaldatud. Seotud UI-käitusallikates ja käsuajaloos puuduvad
DB- ning Storage-paigaldussammud; raportis endas ei ole eraldi DB-/Storage-
olekuvälju.

Raporti Verceli ja brauseri olek jäi kontrollimata. Sõltumatu remote main’i
lugemine kinnitas 4c5795e ning eraldi Verceli commit-staatus on success.
Kasutaja Verceli pildil on **4c5795e / main / Ready 25s / Production**.
Minimeeritud vastuvõtt:
`docs/continuity/announcement-mobile-installed-20261220.json`.

**selqiro-teated-telefon-20261220.zip paigaldus on lõpetatud; pakki pole vaja
uuesti käivitada.** Väljastatud ZIP, manifest, `work/teated-telefon-20261220`
ja päevikud jäävad muutmata. Uus vastuvõtu dokumendiharu on
`work/teated-telefon-vastuvott-20261220`, lähtecommit 4c5795e. See lisab ainult
minimeeritud tõendi ja tööjärje; uut paigaldust, testi ega build’i ei käivitata
ning main’i või Productioni rakendust ei muudeta.

## Minu teadete nähtav telefonipaigutus

Uuel päris telefoni pildil on teate tekst ja avaldamisinfo loetavad.
„Muuda teadet” ja „Kustuta” paiknevad sisu all ning jäävad kaartide sisse.
Varasem tekstiveeru kokkusurumine ei ole selles näidatud vaates enam nähtav.
Selle vaate paigutus on vastu võetud.

Paigalseisev pilt ei tõenda muutmise või kustutamise toimingut, klaviatuuri-
ja fookusekäitumist ega kõiki ekraanilaiusi. Uut parandusejärgset arvutipilti
pole esitatud. Laiema vaate paigutuse säilimist toetab koodi piiratud muudatus
ja varasem ristülevaatus; seda ei esitata uue töölauakasutuse tõendina.
Rakendusmuudatus piirdus kolme teatekaardi paigutusklassiga. Õigusi, API-t,
muutmise/kustutamise loogikat ega reklaamimustandi käitumist ei muudetud.

Väljalaske arenduskontrollid säilivad eraldi kirjes
`docs/continuity/proofs/announcement-mobile-20261220/verification.json`:
21/21 olemasolevat testi, sihitud ESLint, värske build ja 9/9 adapterikontrolli.
Töötavat kohalikku brauserit ei olnud; kasutaja hilisem pilt on eraldi
tegeliku telefoni piiratud visuaalne tõend. Toorraporte, pilte ega privaatset
sisu avalikku vastuvõtukirjesse ei kopeerita.

## Varasem serverimustand ja taastumine päris telefonis

6f6c090 paigaldus ning selle Ready / Production jäävad ajalooliselt vastu
võetuks. Maci jooks lõppes kell 18.13.23 Eesti aja järgi: 133/133 testi,
handoff, värske build ja kontrollitud push. Ühele andmebaasi eelkontrollile
järgnes üks apply ja eraldi lugemisega järelkontroll. Ajalooline tõend jääb
muutmata: `docs/continuity/advertising-server-installed-20261220.json`.
Dokumendiversioon a8dd9d570396ec1e2e0c47f1ebe0fdcc8596f4ac ja senine
vastuvõtuharu säilivad. Lõpetatud serverimustandi pakki ei käivitata uuesti.

Kasutaja kinnitas hiljem salvestatud reklaamimustandi olemasolu telefonis.
Piltidel olid taastunud tekst, pilt, sihtlink, riik, näitamise leht,
kohalik asulavalik ja **25 km** raadius ning mõlemad eelvaaterežiimid.
Salvestuskinnitus näitas 18:39 ja telefoni olekuriba 19:39; erinevuse põhjust,
täpset salvestushetke ega telefonis tehtud uut salvestust neist ei järeldatud.
See piiratud vastuvõtt säilib muutmata:
`docs/continuity/advertising-phone-accepted-20261220.json`.

Reklaami muutmis-/kustutamistoiminguid, konflikti käsitlust, brauserimustandi
importi, meediakoristust ega kontoülese eraldatuse tegelikku katset need
pildid ei kinnita. Serverimustandi 133/29/11 arenduskontrollid säilivad oma
kirjes `docs/continuity/proofs/advertising-server-20261220/verification.json`.

## Pärast bänneri vastuvõttu: reklaamiversiooni ülevaatus ja sihtlink

Järgneb **konkreetse reklaami sisuversiooniga seotud ülevaatus ja sihtlingi
kontroll**. Hinnang peab kuuluma kontrollitud sisule; ebaselge või aegunud
kontrollitulemus ei tohi avada reklaami avaldamist. Sihtlingi kontrolli,
ülevaatuse ja vajadusel peatamise täpsed lepingud jäävad järgmise etapi tööks.

Enne avalikku tasulist reklaami tuleb ühendada ka hind/saadavus/tellimus,
Energy päritolu ja arvestus ning makse/arve. Web Risk, sisemine AI-kontroll,
ajastatud vahetus, avalik näitamine ja ostmine ei ole telefonipaigutuse
parandusega avatud. Kinnitatud hinnad ja muud piirid säilivad allpool.

## Varasem ca488b7: brauserimustandi vastuvõtt

Varasema `selqiro-reklaami-mustand-20261220.zip` paigaldus lõppes
20.12.2026 kell 14.39.31 Eesti aja järgi: 93/93 testi, handoff, värske build
ja täpne push. Eraldi pilt kinnitas ca488b7 Ready / Production.
Tõend: `docs/continuity/advertising-draft-installed-20261220.json`.
Ka seda lõpetatud pakki ei käivitata uuesti; selle tööharu ja manifest säilivad.

ca488b7 salvestas teksti ja pildi sama brauseri samale veebiaadressile.
6f6c090 väljalase lisas kontole salvestamise ja vana brauserimustandi teadliku
impordi, säilitades vana kohaliku koopia. Konto ja profiili omandipiir ning
serveri revisjon kehtivad igale mustanditoimingule. Salvestamata muudatuse
hoiatus säilib; brauseri SPA Back/Forward kaitse pole täielik, seega tuleb
enne lahkumist salvestada. Verceli/Zone’i valik ning veel loomata postkast
on kirjes `docs/architecture/hosting-mail-20261220.md`.

## Kinnitatud reklaamihinnad ja järgmised nõuded

Kasutaja nõuab riigipõhiste hindade võimalust mõlemale tootele.
Esiletõstmise suletud alus juba toetab baashinda, riigierandeid ning jõustumisega
versioone. Reklaami hinnakiri ja ostuga ühendamine on veel järgmine arendus.
Soovitus on kõigis avatud müügiriikides alguses sama tootehind; see ei ava
müüki automaatselt kõigis riikides. Sihtriik, ostja arveldusriik ja valuuta
on eraldi. Varasem tellimus ja Energy saldo ei muutu uue riigihinnaga.

**Kasutaja kinnitas ühe riigi reklaamile 1/7/30 päeva hinnad
200/800/2000 Energyt ja kuni ühekuulise ostuperioodi**; täpne pakett on 30 päeva.
Jagatud paigutuse, ettebroneerimise ja pikenemise täpsed reeglid on soovitused.
Üksikasjad: `docs/architecture/advertising-launch-prices-20261220.md`.
Kõigi avatud riikide reklaam vajab oma hinda ja turuulatust; kavand on
`docs/architecture/advertising-global-scope-20261220.md`.

**Kasutaja kinnitas reklaami sisu sõltumatuse näitamislehest:** näiteks
spordiklubi, söögikoht või üritus võib valida Kuulutuste, Teenuste või Töö lehe.
See ei muuda tavapakkumiste ega esiletõstmise otsingureegleid ega kinnita
kolme lehe ühendpaketti ühe hinnaga. Poliitilise ja vägivaldse reklaami
keelule lisanduvad stardis relvad, hasartmängud, täiskasvanusisu ning kõrge
riskiga investeerimispakkumised. Pettus ja ebaseaduslik pakkumine on keelatud.
Sisureeglid ja sihtlinkide kontrollid:
`docs/architecture/advertising-safety-policy-20261220.md`.

**Kohalik mustandivalik on paigaldatud; avalik sihtimine ja AI-kontroll on järgmised etapid.**
Kohalik reklaam lähtuks külastaja kinnitatud otsingukohast ning reklaamija
valitud asulast ja kaardil nähtavast raadiusest, mitte varjatud GPS/IP-asukohast.
Järgmises täpsustuses kinnitas kasutaja ülempiiri kuni 50 km raadiuses asula
keskpunktist. Uue mustandi valikud on 10/25/50 km, eeltäide 25 km.
Maakonna/osariigi tervikala nõuab eraldi piiride ja hierarhia tuge.
Ühes reklaamikohas on kavandatud kohalike ning riiklike/ülemaailmsete reklaamide
eraldi nähtavusjaotus. Täpsed osakaalud ja kattuvate sihtalade mahu broneerimine
peavad valmima enne müüki; vana kuni kolme kampaania piir riigi peale ei ole
kohaliku mudeli alus. Kohalik ja globaalne hind jäävad otsustamata.
Plaan: `docs/architecture/advertising-local-targeting-20261220.md`.

Ajastatud reklaamivahetuse küsimuse vastus on eraldi kavandis
`docs/architecture/advertising-rotation-20261220.md`: õiglane esimene valik ja
soovituslik 15 sekundit nähtavalolekut, Peata/Jätka, hover-/fookuse-/puutepaus
ning stabiilne reklaamiala. Taimer ei tähenda võrdse tähelepanu garantiid.
See puudutab `top_ad` reklaami; esiletõstetud rida jääb käsitsi keritavaks.
Intervall, mõõtmine ja täpne jaotus pole kinnitatud ega rakendatud.

Web Risk Lookupi kavand täpsustab, et Selqiro käivitab URL-kontrollid,
korduskontrollid ning peatamise. API ei asenda suunamiste leidmist ega
sihtlehe sisuhinnangut. Lookupi edukas tühi vastus, ohu aeguv vahemälu ja
teenuseviga on eri olekud; iga reklaamiklikk kontrollib kehtivat kampaaniat
ja nõutud tulemuse värskust. Ühendust pole veel kasutusele võetud.

AI ettepanek alustab inimese otsustega võrdlemisest; automaatne heakskiit
avaneks hiljem ainult mõõdetud kvaliteediga piiratud juhtumitele. Kohustuslikud
riskierandid, sihtlingi kontrollid ja pisteline inimkontroll säilivad.
Plaan: `docs/architecture/advertising-ai-review-20261220.md`.
Kliendile pakutav tasuline AI-abi jääb suletuks. Avalikku geograafilist
sobitamist, rahvusvahelist reklaami ega turva-/AI-kontrolle pole rakendatud.
Kinnitatud esiletõstmise 100/300/700 Energyt säilib. Privaatsele serverimustandile
ja kontrollitud meediale järgneb ülevaatus ning versioonitud hinna
ühendamine püsiva tellimusega. Päris makse/arve, Energy arvestus ja reklaamikoha
saadavus tuleb lõpetada enne tasulist aktiveerimist.

Varasem otsuste dokumendiharu `work/reklaam-stardihinnad-20261220` säilib.
Paigaldatud serverimustandi väljalase sisaldab neid otsuseid koos eespool
kirjeldatud rakenduse ja privaatse andmebaasiosa muudatusega.

## Varasem kujunduse vastuvõtt


Commit: `a88ae1cee063ecf74620248824420716c14cb7fa`.
Puu: `441b653994dbbd98d5a62f77ef30e92522d80342`.
Vanem: `5f940563d2bb66b98994ce0d608fcb1152060c31`.

Kasutaja Maci jooks lõppes 18.12.2026 kell 22.06.17 Eesti aja järgi:
`stage=complete`, `last_stop=null`. Raport kinnitab 30/30 testi,
üleandmiskontrolli, sama sisendiga värsket build'i ja kontrollitud push'i.
Sõltumatu ainult lugemisega main'i kontroll vastas samale commit'ile.

Kasutaja eraldi Verceli pildil on **a88ae1c Ready / Production**.
Maci raport üksi ei tõenda Verceli ega brauseri olekut. Kasutaja arvuti- ja
telefonipildid kinnitavad kuulutuste, teenuste ja töö esiletõstetud ridade
tugevamaid rubriigitoone, kaartide õrna pinda ja piirjoont, kuldset nurgatärni
ka tavaliste tulemuste seas ning kompaktseid töökaarte. Telefonipiltidel ei
täheldatud nähtavat paigutusviga. Paigalseisvad pildid tõendavad ainult
näidatud vaateid; need ei tõenda žeste, klikke, fookust ega
navigeerimistoimingute järjestusi.

Minimeeritud vastuvõtt:
`docs/continuity/featured-visuals-accepted-20261218.json`.
Toorraportid, kuvatõmmised, privaatsed failinimed/teed ja kasutaja andmed
ei kuulu sellesse avalikku kirjesse.

Varasem Minu ala tasuta TEST-juhtimise vastuvõtt säilib kirjes
`docs/continuity/featured-management-accepted-20261218.json`. Selle
arvutipildid kinnitasid kuulutuse ja teenuse õnnestunud TEST-vastuse ning
lõpuaja ja lõpetamise nupu nähtavuse. Lõpetamistehingut ega telefoni
haldusvoogu kujunduse vastuvõtt ei lisa. Ka varasemad esiletõstmise,
kompaktse otsingu ning uudiste vastuvõtud säilivad oma ulatuses.

## Versiooniga kaasa tulevad kinnitatud hinnad ja tellimuse alus

Kasutaja „jätkame” järel on järgmine kokkulepitud etapp tasulise esiletõstmise
tervik. Paigaldatud, kuid kasutajavooga ühendamata osa on deterministlik versioonitud
hinnakataloog ning mitteostetav serveri hinnapakkumise **PREVIEW** asukohas
`src/server/featured-pricing/`. Ühendamise ulatus on kirjeldatud
`docs/featured-paid-opening.md`; mooduli leping asub
`src/server/featured-pricing/README.md`.

Kasutaja kinnitas 19.12.2026 stardihinnad: **1/7/30 päeva =
100/300/700 Energyt**, euroväärtusega **1/3/7 €** baashinnaga ostes.
Energy baasostuhind on **100 ühikut / 1 €** ja eurodes juurdeostu miinimum
**1 €**. Sama stardihind kehtib kuulutusele, hobusekuulutusele, teenusele ja
tööpakkumisele ning eraisikule ja ettevõttele. Müüja on käibemaksukohustuslane
4orBuy OÜ; kasutaja kinnitas eurohindade maksusisalduse: 1 € on 100 Energy
käibemaksuga lõpphind, EUR miinimumost 1 € sisaldab samuti maksu.
Maksuosa eristamine ei vähenda ostetud ühikuid.

Kasutaja kinnitas piiratud Energy-paketi Selqiro enda esiletõstmiseks ja
reklaamiks. Eelistatud on maksukäsitluse määramine paketi ostmisel, kui
väljastamisel on teada maksukoht ja käibemaks. Sama väärtuse kasutamine ei
loo kinnitatud üheotstarbelise mudeli puhul uut käibemaksutehingut.
Teenuse osutamise ja müügitulu arvestus jäävad eraldi automaatseks tööks.
See on ärilise suuna otsus; lõplik maksu- ja teenusepakkuja sobivus on veel
kontrollitav. Tasuta ja ostetud Energy päritolu hoitakse eraldi.

Tootmiskataloog jääb suletuks; kinnitatud hinnad on praegu dokumenteeritud
otsus. 19.12 täpsustati algsuunaks EUR Stripe Checkout kaardi ja toetatud
digirahakotiga ning Eestis registreeritud operaator 4orBuy OÜ. Ärinimi,
registrikood 11926396 ja KMKR EE102375840 (alates 27.05.2021) on kasutaja
esitatud ning e-Äriregistri ettevõttekaardiga võrreldud; allikas on
rahvusvahelise arvelduse dokumendis. Arvel kasutatav aadress, arvelduskontakt,
väljamaksekonto, Stripe'i konto seadistus, Energy maksu- ja teenusepakkuja
käsitlus, maksu rakendamine kinnitatud lõpphinnale, avatud turud, teiste
valuutade hinnad ja hinnapakkumise TTL vajavad veel kinnitamist. Krüptomakse pole
esimese avamise nõue. Senise tasuta TEST-i 1/3/7 päeva valikud säilivad
omaette ega määra tasulisi pakette.

Tavakasutaja konto juurde kuulub üks valitud eraisiku VÕI ettevõtte avalik
profiil; see 22.11 otsus kinnitati uuesti. Lisaprofiili loomine ei kuulu
avamisse. Vanad mitme identiteediga testkontod säilivad. Eraarveldusandmed
ei ole uus avalik profiil. Dokumentide kooskõlastamine ei tõenda, et konto
loomise valik või uus maksevoog oleks juba Productionis paigaldatud.

Rahvusvahelised maksedokumendid ja võimalikult automaatne raamatupidamine
on tasulise avamise nõue. Ühe muutumatu PDF-i ülemaailmset sobivust ei
lubata; kohaldatavad maksud, dokumendivormid ning deklareerimine on eraldi
ühendused. Kehtiv otsusekirje on
`docs/architecture/international-billing-20261219.md`. Tervitus-Energy
300 ühikut on ettepanek, mitte kinnitatud või tehtud väljamakse.

See osa ei lisa API-route'i, kasutajaliidest, migratsiooni, DB-ühendust,
makset, rahakoti muutmist ega esiletõstmise õigust. PREVIEW ei ole püsiv
tellimus, makse algatamise luba ega õiguste kontrolli asendus. Olemasolev
aktiivse administraatori tasuta TEST-voog, otsingu sobivus ja järjestus,
native-kerimine ning vastu võetud kaartide kujundus säilivad.

## Selle etapi kontrollid ja järgmine ühendus

Hinnastuse lähtekood **27818a99b45f50936874b047eb1673d5d9a61002**,
puu `e1cb9321b55d61b9098264aad923c365dfeeaeb3`, läbis **20/20 sihitud testi**,
üleandmiskontrolli, keelele vastava lint-kontrolli ja värske build'i.
Katsed asuvad `tests/featured-pricing/`; need kontrollivad determinismi,
versiooni, lubatud turgu, serveri valitud hinnareegleid, täisarvude ja
kehtivusaja piire ning suletud tootmispääsu. Täpsed tulemused ja muutumatud
sisendid on seotud välises kontrollkoondis nimetatud lähtekoodiga.
19.12 hinnakinnituse uuendus on ainult dokumentatsioon; see ei lisa uut
rakenduse build'i ega kinnita päris makset või uut Productioni paigaldust.

Hinnastuse eraldiseisvat etappi ei paigaldatud uue Maci pakiga.
20.12 paigaldatud ca488b7 sisaldab sama suletud alusmoodulit. Maci paigalduse
ja Verceli Ready / Productioni vastuvõtt on eespool; tasulist teenust see ei ava.

Kinnitatud stardihindadega järgneb eraldi püsiva tasulise tellimuse tehing:
kinnitatud tingimuste, õige profiili Energy arvestuse
ja esiletõstmise õiguse sidumine koos korduse ning katkestuse käsitlusega.
Energy juurdeost, maksepakkuja serverikinnitus ja arvestusdokument tuleb
ühendada enne tasulise teenuse avamist. Praegune PREVIEW neid samme
ei täida.
