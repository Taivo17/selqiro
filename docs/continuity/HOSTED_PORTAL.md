# Selqiro — reklaamiülevaatus paigaldatud; nähtavad nupud ja otsuse põhjendus

Seis: 21.12.2026 Europe/Tallinn. Paigaldatud main on
**850fd29314faf02558bc3fcfb02a286f958e32b5**, puu
`37e1d304eb9be2347d6a24c027b634278925701a`, ainus vanem deb7820.
Maci ja hosted DB paigaldus ning sama versiooni Production on kinnitatud.
Uus `work/reklaami-kontrolli-nupud-20261221` lähtub sellest otse ja parandab
esmased nupud ning rakendab kasutaja täpsustatud otsusereegli:
**heakskiit ei vaja põhjendust; parandamiseks saatmine vajab põhjendust.**

## Paigaldus ja sõltumatud tõendid

Maci jooks lõppes **21.12.2026 kell 12.57.38 Eesti aja järgi**: complete,
last_stop null, **116/116 testi**, handoff ja üks Next.js 16.4.6 build
läbisid. Ühele andmebaasi apply’le järgnes eraldi ainult lugemise kontroll,
mis kinnitas paigaldatud lepingu ja õigused. Üks main-push kontrolliti
sõltumatu tagasilugemisega. Sõltuvusi ega eraldi Storage’i ei paigaldatud.

Raporti enda Verceli/brauseri väljad on kontrollimata. Eraldi GitHubi
main’i, puu ja vanema lugemine ning Verceli commit-staatus success
kinnitavad sama 850fd29 versiooni. Kasutaja Verceli pildil on
**850fd29 / main / Ready 59s / Production**. Minimeeritud vastuvõtt
`docs/continuity/advertising-review-installed-20261221.json` jääb muutmata.
Valmis `selqiro-reklaami-kontroll-20261220.zip` ja selle päevikud säilivad;
selle etapi paigaldust ei korrata.

## Päriskasutuses kinnitatud osa ja kasutaja täpsustus

Kasutaja sai telefonist salvestatud reklaami kontrolli saata. Järgnev
telefonipilt näitab olekut Kontrollimisel. Administraatori pildid kinnitavad
järjekorrakirjet, salvestatud sisu ning privaatset reklaamipilti.
Need ei kinnita lõpetatud sisuotsust ega selle tulemust omaniku vaates.

850fd29 saatmisnupu ja heakskiidunupu tekst ei ole nähtav: ühisele valgele
nupustiilile lisatud esmane tumeda tausta / valge teksti kujundus läheb
konflikti. Pildil on põhjendus tühi; selle paigaldatud versiooni mõlemale
otsusele kehtiv põhjenduse nõue lukustas nupud. See on ajalooline leid,
mitte uue kandidaadi soovitud reegel.

Kasutaja täpsustas töö käigus otsuste erinevust. Uus heakskiit saadab ja
salvestab põhjenduseks **NULL**; selgituse sisestamine ei ole selle eeltingimus.
Parandamiseks saatmine nõuab pärast tühikute eemaldamist otstest
**10–1000 märgi pikkust põhjendust**, mida omanik näeb. Varem salvestatud
kehtivaid heakskiidumärkusi ei kustutata. Pildi laadimise, õiguste ja täpse
kontrolliversiooni nõuded säilivad. Esmased nupud jäävad loetavaks ka
lukustatud olekus ning juhis selgitab parandamisotsuse põhjenduse nõuet.

## Muudatuse ulatus ja kontrollitud paigaldus

UI/protokolli/seansi muudatused on kaheksas TS/TSX failis; nende lepingut
katavad kolm Node’i testikomplekti. Uuendatud README kirjeldab praegust
otsusereeglit. See etapp sisaldab ka andmebaasimuudatust ning asendab
varasema ainult kasutajaliidese paranduse plaani.

Uus piiratud `supabase/releases/advertising-review-decision-v1` väljalase
muudab ainult `reviews_check1` piirangut ja olemasolevat otsuse RPC-d.
Paigaldaja kontrollib tunnustatud lähte- ja sihtseisu, rakendab ühe apply
ning kinnitab tulemuse eraldi lugemisega. Seniseid väljalaskeid ei muudeta;
uusi administraatoreid, Storage’i muudatusi ega reklaami avaldamist ei lisata.

Uue kandidaadi lõppvärav läbis: **60/60 Node’i testi**, kaheksa TS/TSX
faili ESLint, **19/19 native PostgreSQL 17.6 testi**, **11/11 offline-paki
kontrolli** ja **26/26 brauserikontrolli**. Värske Next.js 16.4.6 build
läbis (91,185 s); sisendid olid kontrollide ajal muutmata. Brauseris kasutati
päris komponente ja tootmis-CSS-i laiustel 320/390/1280 px, sünteetilist
transporti ja testandmeid. Teksti kontrast on aktiivsel esmasel nupul 5,364:1
ning lukustatud nupul 7,167:1; vana valge-valgel viga taastati 1:1-na.
Põhjenduseta heakskiit, parandamise nõutud selgitus ja otsuse aeg on
kontrollitud. Täpne koond on failis
`docs/continuity/proofs/advertising-review-buttons-20261221/verification.json`.
Varasem 850fd29 kontrollitõend jääb oma ajaloolisse faili
`docs/continuity/proofs/advertising-review-20261220/verification.json`.
See ei ole uue otsusereegli testijooks.

## Järgmine vastuvõtt

Uue paketi järel tuleb kinnitada Maci/DB ja Productioni paigaldus ning
loetavad saatmis- ja otsusenupud. Päriskasutuse kontroll peab hõlmama
heakskiitu selgituseta, parandamiseks saatmist nõutud põhjendusega ning
omaniku uuendatud olekut. Uus salvestus peab vana otsuse aegunuks muutma.
Pildi sobituse seadmetevahelist taastumist ega kõiki halduri tegevusi pole
veel vastu võetud.

## Sisu heakskiit ei avalda reklaami

Sihtlingi turvakontroll pole veel kasutusel. `linkCheck: not_configured`
ja `publishable: false` säilivad ka sisulise heakskiidu korral.
Google Web Risk, AI, sihtlehe päringud/suunamiste järgimine, avalik näitamine,
kliki edasisuunamine, tasuline periood ning Energy/makse puuduvad.
Seniseid valmis paigalduspakke ega nende päevikuid ei muudeta ega korrata.

---

Alljärgnev on varasemate paigalduste vastuvõtu ajalugu. Selle „järgmine töö”
lõigud ei asenda ülal kirjeldatud praegust kandidaati ega paigaldusjärge.

# Varasem vastuvõtt — reklaampildi kuvamisparandus paigaldatud

Seis: 20.12.2026 Europe/Tallinn. Paigaldatud versioon on
**deb7820e71bfc4ad396c8c454fd2848cb1753246**, puu
`673f0b8fd4e558e88c196990f23e8512d9ab8717`; ainus vahetu vanem on 8654bc3.
Maci paigaldus, sama commit’i Production ja kasutaja piltidel nähtav
kahe reklaamikujunduse tekstieristus on vastu võetud.

## Paigaldus ja eraldi Productioni kinnitus

Maci jooks lõppes 20.12.2026 kell 22.19.02 Europe/Tallinn: complete,
last_stop null, 14/14 testi, handoff, üks värske Next.js 16.4.6 build
ja üks täpne kontrollitud push. Sõltuvusi ei paigaldatud. Paketi
kontrollitud UI-käitusloogikas ja käsuajaloos pole DB-/Storage-paigaldust;
raporti olematuid DB-/Storage-olekuvälju ei tuletata.

Raporti Verceli/brauseri väljad jäävad kontrollimata. Eraldi GitHubi main’i
lugemine kinnitas deb7820 ja Verceli commit-staatus on success. Kasutaja
Verceli pildil on **deb7820 / main / Ready 39s / Production**.
Minimeeritud tõend: `advertising-banner-text-installed-20261220.json`.

`selqiro-reklaampilt-ilma-lisatekstita-20261220.zip` paigaldus on lõpetatud.
ZIP, manifest, väljalaskeharu ja päevikud säilivad. Vastuvõtu dokumendiharu
on `work/reklaampilt-vastuvott-20261220`, lähtecommit deb7820. See muudab
ainult tõendit ja tööjärge; uut rakenduse build’i ega paigaldust ei käivitata.

## Kasutaja piltidel kinnitatud reklaamikujundused

**Valmis reklaampilt:** nähtav sõnum kuulub kujunduse sisse. Arvuti 5:1
ja telefoni 2:1 eelvaates puuduvad eraldi nähtav pealkiri ning kirjeldus.
Alles on väike „Reklaam”, avaldaja ja sihtlehe domeeni rida.

**Pilt ja tekst:** pealkiri ja kirjeldus on nähtavad mõlemas eelvaates.
Lühike peidetud pildikirjeldus valmis reklaampildi jaoks ja teksti säilimine
kujunduse vahetamisel on olemasolevas lähtekooditõendis. Staatilised
pildid ei tõenda iseenesest ekraanilugejat ega kõiki kasutaja toiminguid.

Viis uut pilti on tehtud arvutis; „Telefon” on eelvaate lüliti. Seega on
nähtavad eelvaated vastu võetud, kuid füüsilise telefoni ja seadmetevahelise
sobituse taastumise testi ei väideta. Kontole salvestatud oleku kellaaeg
22:01 eelneb paigaldusele; see ei kinnita uut paigaldusejärgset salvestust.

## Säiliv kandidaadi kontroll

14/14 olemasolevat mustandi/kujunduse testi, 9/9 offline-pakikontrolli,
sihitud lint ja üks värske Next.js 16.4.6 build (22,21 s) läbisid enne
väljastamist. Kaks route’i ja 1332 sisendi muutumatu inventuur on seotud
tõendiga `proofs/banner-text-20261220/verification.json`.
Vastuvõtuks neid katseid ei korratud. Dokumendid kontrollitakse
`render_current_handoff.py --check` abil.

## Järgmine töö

Järgneb konkreetse reklaamiversiooni kontrolli saatmise ja ülevaatuse alus.
Heakskiit peab seostuma teksti, pildi, paigutuse ning sihtlingiga; nende
muutmine vajab uut kontrolli. Web Risk/AI teenuste ühendamine, avalik
reklaamikoht, ajastatud vahetumine, hinnad, Energy ja maksed on edasised
etapid. Reklaami mustand jääb privaatseks ning eelvaade sihtlinki ei ava.

## Eelmise bänneripaigalduse vastuvõtt

8654bc3 Maci jooks lõppes 20.12.2026 kell 21.19.13 Tallinn: complete,
78/78 testi, handoff, üks värske build, üks validaatori andmebaasitehing
koos eraldi järelkontrolliga ning täpne kontrollitud push. Paketi ja raporti
sidumised kontrolliti; sõltuvusi ja Storage’i ei paigaldatud. Raporti enda
Verceli/brauseri väljad on kontrollimata, kuid eraldi main’i ja Verceli
lugemine ning kasutaja Ready 43s / Production pilt kinnitavad sama commit’i.

Kasutaja pildid näitavad arvutis mõlemat kujundust ja telefoni eelvaate
lülitit. Need ei tõenda päris telefoni kontrolli ega uue paigutuse
salvestamist/taastumist; nähtaval on ka salvestamata muudatusi.
Minimeeritud vastuvõtt: `advertising-banner-installed-20261220.json`.
Varasem `selqiro-reklaam-banner-20261220.zip` paigaldus on lõpetatud.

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
