# Selqiro — serverimustandi paigaldus vastu võetud

Seis: 20.12.2026 Europe/Tallinn. Paigaldatud commit on
**6f6c090b248cb5a0ddbee6ed61b1324a24f2a75b**, puu
`6dee831b98f83718cf40a4aa29665461b7614930`; ainus vahetu vanem on ca488b7.
Sõltumatu remote main lugemine kinnitas sama commit’i. Kasutaja Verceli
pildil on **6f6c090 Ready 54s / Production** ja eraldi commit-staatus on success.

## Paigaldus ja kasutaja saadetud pildid

Maci jooks lõppes 20.12.2026 kell **18.13.23 Eesti aja järgi**.
Raport kinnitab 133/133 testi, üleandmiskontrolli, sama sisendiga värsket
Next.js 16.4.6 build’i ning täpse commit’i kontrollitud push’i. Peatumist
polnud. Andmebaasi lähteseisu lugemisele järgnes üks paigaldus ning eraldi
ainult lugemisega järelkontroll, mis kinnitas täpse uue kataloogi.
Sõltuvusi ei paigaldatud. Paigaldaja ei kirjutanud ega kustutanud Storage’i
objekte; SQL paigaldas kaitsepoliitika.

Raport ise märgib Verceli ja brauseri kontrollimata. Eraldi Verceli pilt,
remote main ning kasutaja vormipildid täiendavad seda oma ulatuses:

- reklaami koostamise vorm ja arvuti eelvaade on nähtavad;
- valitud on kohalik sihtala ning 25 km raadius;
- pildiga mustandil on kinnitus „Salvestatud sinu kontole” kell 18.36;
- hilisem sihtlingi sisestamine uuendab eelvaate domeeni;
- arvuti vormis valitud **Telefon-eelvaade** näitab püstist reklaamikaarti.

Need pildid ei tõenda veel mustandi taasavamist, jätkamist teises seadmes,
füüsilise telefoni paigutust, brauserimustandi importi ega kahe akna konflikti.
Hilisema lingimuudatuse järel salvestamise kinnitust ei ole piltidel näha.
Pooliku, sh puuduva sihtlingiga mustandi salvestamine on lubatud.
Minimeeritud vastuvõtt: `docs/continuity/advertising-server-installed-20261220.json`.

**selqiro-reklaam-serverisse-20261220.zip paigaldus on lõpetatud;
pakki ei ole vaja uuesti käivitada.** Väljastatud ZIP, manifest,
`work/reklaam-serverisse-20261220` ja päevikud säilivad muutmata.
Vastuvõtu dokumendiharu on `work/reklaam-serverisse-vastuvott-20261220`;
see ei muuda rakendust, main’i ega andmebaasi. Toorraportid, kasutaja pildid,
privaatsed teed ja autentimisteave ei kuulu avalikku tööjärjekirjesse.

## Allesjäänud kasutuskontroll ja järgmine arendus

Järgmine arendus on **konkreetse reklaamiversiooni ülevaatus ja sihtlingi
kontroll**. Enne avalikku reklaami tuleb siduda ka hind/saadavus/tellimus,
Energy päritolu ja arvestus ning makse/arve. Web Risk, sisemine AI-kontroll,
ajastatud vahetus, avalik näitamine ja ostmine ei ole selles väljalaskes avatud.

Lühike päris kasutuskontroll: salvesta praegused muudatused, ava Minu ala
reklaam uuesti ning seejärel sama konto ja sama aktiivse profiiliga päris
telefonis. Tekst, pilt, sihtlink ja sihtala peaksid taastuma. Salvestamata
muudatusi ei sünkroonita. Teise seadme tulemus märgitakse eraldi tõendina.
Kui kasutatakse vana brauserimustandi importi või kaht avatud akent, vajavad
ka need vood eraldi tegeliku kasutuse kinnitust; automaatkatsed ei asenda seda.

Kohalikud väljalaskekontrollid jäävad muutmata: 133/133 rakenduse testi,
29/29 native PostgreSQL katset, 11/11 paigaldusadapteri kontrolli,
sihitud ESLint ja värske build. Tõend:
`docs/continuity/proofs/advertising-server-20261220/verification.json`.
Kohalik Chromium puudus; kasutaja pildid ei ole automaatne brauseritest.
Täpsed lepingud: `docs/architecture/advertising-draft-20261220.md`,
`src/server/advertising-drafts/README.md` ja kliendi README.

## Varasem ca488b7: brauserimustandi vastuvõtt

Varasema `selqiro-reklaami-mustand-20261220.zip` paigaldus lõppes
20.12.2026 kell 14.39.31 Eesti aja järgi: 93/93 testi, handoff, värske build
ja täpne push. Eraldi pilt kinnitas ca488b7 Ready / Production.
Tõend: `docs/continuity/advertising-draft-installed-20261220.json`.
Ka seda lõpetatud pakki ei käivitata uuesti; selle tööharu ja manifest säilivad.

ca488b7 salvestas teksti ja pildi sama brauseri samale veebiaadressile.
Praegune 6f6c090 lisab kontole salvestamise ja vana brauserimustandi teadliku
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
