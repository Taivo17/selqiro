# Selqiro — kokkulepitud tööjärjekord

Taastatud 09.12.2026 kasutaja otsustest; täpsustatud 15.12 Uudiste vastuvõtu ja kasutaja soovitud telefoni viimistlusega.
See on praegune tootejärjekord; ajalooliste pakettide NEXT-pealkirjad seda ei
asenda. Täpne käimasoleva väljalaske seis on `CURRENT_STATE.json` failis.

| Järjekord | Töö | Seis ja tulemus |
| --- | --- | --- |
| 1 | Töökindlus ja riigisisene asukohaotsing | Vastu võetud oma tõendiulatuses. Fotodega lisamine ja mustandist avaldamine arvutis/telefonis, avaldamisaja järjestus ning telefonis asukohaotsing ja profiili koha säilimine on kasutaja kinnitatud. |
| 2 | Kohe kuulutustesse avanev portaal | **Vastu võetud.** Kohe kuulutustesse avanemine: `00bdfb9`. Asukohavälja tühjendamise jätkuparandus: `972c021`, Ready / Production; kasutaja kinnitas, et kustutamisel tulevad viimati lisatud kuulutused. Ühise komponendi märksõna/filtrite ning Teenuste/Töö käitumine on kaetud kohalike kontrollidega. |
| 3 | Profiili tutvustus, jälgimine, piltidega teated ja Uudised | **Käimas.** Tutvustus `9d893f0`, tootenäidiste avaliku ploki eemaldamine `1dacd60`, V2 jälgimine `22a9e04`, piltidega teated `3c92d96`, pisipiltide galerii `3b8b444` ja loetavus `a95f83b` on vastu võetud oma tõendiulatuses. **Minu ala lühivaated ning kõigi nelja sisuliigi kustutamine `6f10bd2` on 14.12 vastu võetud:** lõpetatud Maci raport, eraldi SQL-järelkontroll, GitHubi main, Ready / Production ja kasutaja töölaua kinnitus kattuvad. Pildihoolduse koondpäringu SQL-parandus on lõpetatud raporti ja eraldi readback’iga vastu võetud. Alles oleva järjekorra klassifikatsioon jääb avamiseelseks piiratud tööks. **Uudised cbf82d4 on 15.12 paigaldatud:** Maci 50 testi/build, üks SQL-paigaldus, sõltumatu readback, main-push ning Ready 57s / Production kattuvad. Kahe aktiivse profiili töölauavaates on oma märgistus, avaldajaplokid, kuulutuse pildid ja teate tekst/pisipildid nähtavad. Hilisemad telefonipildid kinnitavad kuvamist. Telefoni väljalaske e5c45c8 rea laiuse puudus parandati väljalaskes **475cc07**. Selle Maci raport, Ready / Production ja GitHubi main kattuvad; kasutaja kinnitas telefonis vasakule-paremale kerimise. Järgmine soov on Uudiste tüüpide selgemad värvid: praegused kuulutused kollasel ja teated roosal taustal, ühise värviallika järgi. Teenuste/töö voogu lisamine vajab eraldi lepingut. Lõpetatud 475cc07 paigaldust ei korrata. Eraisiku ja ettevõtte tavapärane osalemine säilib. |
| 4 | Pakkumiste esiletõstmine | Eraldi esiletõstetud ala; pakkumine jääb tavapärasesse otsingusse oma filtrite/järjestuse järgi ühe korra, eristuva märgise ja taustaga. Ostutee ja aktiveerimine vajavad konkreetset teostust. |
| 5 | Reklaamid | Kujundus, haldus ja ostutee, selgelt eristatuna tavalisest sisust. |
| 6 | Avamiseelne lõpetamine | Konto sulgemine/taastamine, autentimise ja halduse lõppkontroll, päris maksed; domeen ja e-post. E-post, kinnitamine ja parooli taastamine tuleb kontrollida enne väliseid testijaid või avalikku registreerimist. |

Maksete tehniline teostus seotakse esiletõstmise ja reklaami ostuteega: tasulist
funktsiooni ei avata enne toimivat makse kinnitust ja vastavat kasutajaõigust.
Tavaline osalemine ei sõltu Energy ostust. Tasuline AI ei kuulu avamisse.

## Hilisemad eraldi tööd

Salvestatud otsingud, ajutine teenusekoht ja ülemaailmne otsingurežiim jäävad
eraldi arendusteks. Ajutine teenusekoht oli varasemas asukoha nelja etapi
plaanis, kuid 09.12 uuem otsus paigutas avalehe asukohaotsingu järel.

**25.12.2026 · [Rahvusvahelised tehinguahelad](../31_V2_BUILD_PLAN.md#rahvusvahelised-tehinguahelad)**
ehk „Ostan, kui müün”. Seotud moodulite arendamisel arvestame juba praegu
võimalusega siduda müük ja ostusoov üle riigipiiride. Teostus jääb
avamisjärgseks arenduseks.

## Viimased kasutajakinnitused

- 15.12: „nüüd on telefonis scrollitav vasakule paremale”. **475cc07** on
  lõpetatud Maci raporti, GitHubi main / PR #21 ning Ready 27s / Production
  järgi vastu võetud. Telefonis on loetavad küljele keritavad kaardid;
  töölaual on näha nelja kaardi rida ja viie kaardiga laiendatud kogu.
  Vastuvõtt: `news-mobile-strip-accepted-20261215.json`. Kasutaja järgmine
  soov on sisuliikide selgemad värvid; teostus: `../architecture/news-colors-20261215.md`.

- 15.12: telefoni paigalduse e5c45c8 raport ja Ready 27s / Production on
  vastu võetud. Kasutaja: „ei läinud vasakule paremale scrollitavaks,
  rohkemate kuulutustega läks väiksemaks”. Sellele järgnes
  `selqiro-uudiste-kerimine-20261215` paranduspakk, mille 475cc07 tulemus on
  hilisema kinnitusega eespool vastu võetud. Vastuvõtt ja piirid:
  `mobile-layout-installed-strip-regression-20261215.json`.

- 15.12 telefoni kuvatõmmised kinnitavad Uudiste kuvamist. Kasutaja palus
  rohkem nähtavat ala: üks küljele keritav avaldaja kuulutusterida, madalam
  päis ja 2–4 esimese rea teate eelvaade. Valitud uus käitumine on kirjeldatud
  `../architecture/mobile-layout-20261215.md`. Paigaldus on hiljem vastu võetud;
  rea puuduse parandus on `../architecture/news-mobile-strip-20261215.md`-s.
  Kõiki telefoni tegevusi staatilistest piltidest ei järeldata.

- 15.12: lõpetatud Uudiste raport ja sama `cbf82d4` Ready / Production.
  Viis kuvatõmmist kinnitavad töölaual Uudiste kuvamist kahe aktiivse
  profiiliga. Oma profiili märgistus, kuulutuse pildid, teate tekst/pisipildid
  ning teine avaldaja on nähtavad. Telefoni ja nuppude tegelik kasutus
  jäävad lühikeseks järelkontrolliks. Täpne vastuvõtt:
  `profile-news-accepted-20261215.json`.

- 14.12: „Vaata kõiki, vaata vähem töötab, kustutamine toimib”. Sama `6f10bd2`
  on Ready / Productionis ning nelja sisuliigi kustutamine on töölaua
  kuvatõmmistel nähtav. Eraldi pildihoolduse 503, telefon, profiilivahetus ja
  pildifailide lõppkoristus ei ole selle kinnitusega suletud.

- Fotodega uus kuulutus ning kahe fotoga olemasolevast mustandist avaldamine
  õnnestusid nii arvutis kui ka telefonis.
- „Nüüd on mustandist tehtud kuulutused kõige ees” kinnitas avaldamisaja
  järjestuse tulemuse; see ei anna mustanditele eraldi eelist.
- „Telefonis asukoha järgi otsing toimib, otsingukoha vahetamine ei vahetanud
  profiilis asukohta” sulgeb nende kahe telefoni kasutustee kontrolli.
- „Teeme järgmise töö sinu soovitatud järjekorras” lubab käesoleva avalehe töö.
- 10.12 saadetud varasem väljavõte täpsustab selle töö tähenduse: portaal
  avaneb kohe kuulutustesse. Arvutis üks rubriikide menüü, telefonis ühendatud
  „Leia”; „Uudised” lisandub päris uudistevooga etapis 3. `8d4e143` eraldi
  otsinguavaleht oli tehniliselt paigaldatud, kuid selle tootetõlgendus
  parandati väljalaskes `00bdfb9`. Kasutaja kinnitas: „esileht on nüüd kuulutused”.
- Sama katse leidis tühjendamise puuduse: tühi linna/piirkonna väli jättis vana
  lähedusotsingu ootele. Parandus `972c021` on nüüd paigaldatud. Kasutaja
  kinnitas: „jah, asukoha kustutamisel tulevad viimati lisatud”. See sulgeb
  kuulutuste tühjendamise kasutustee vastuvõtu ning säilitab edasise järjekorra.

Vastuvõtud: `draft-photos-accepted-20261210.json`,
`publication-order-accepted-20261210.json`,
`discovery-location-accepted-20261209.json`,
`discovery-phone-accepted-20261210.json`,
`direct-discovery-accepted-20261210.json` ja
`clear-location-accepted-20261210.json` ning
`profile-introduction-accepted-20261210.json` ning
`profile-simplification-accepted-20261212.json` ja
`profile-following-accepted-20261212.json` ning
`my-area-management-accepted-20261214.json` samas kaustas.

## Profiili sisu ning jälgimise varasemad etapid (ajalugu)

`profile-introduction-accepted-20261210.json` võtab vastu täpse `9d893f0`
paigalduse ja avaliku tutvustuse nähtavuse. Maci raportis läbisid 92 testi,
üleandmise kontroll ja build; GitHubi puu ning kasutaja Ready / Production
kuvatõmmis kattuvad. Kasutaja kinnitas: „Tutvustus on nähtav”. See ei lisa
uut mobiili, tühjendamise ega ettevõtte profiili salvestuskatset.

11.12 kinnitas kasutaja: „jätame tutvustuse tekstipõhise, värske info teeme
piltidega ja loobume tootenäidiste plokist”. Seega on sisude jaotus:

- **Tutvustus:** püsiv tekst; profiilipilt ja kaanepilt annavad visuaalse identiteedi.
- **Pakkumised:** konkreetsed kuulutused, teenused ja tööpakkumised.
- **Teated:** värske info ja piltidega töönäited; avaldamine arendatakse eraldi.

**Profiili lihtsustamine `1dacd60` on 12.12 vastu võetud.** Maci lõpetatud
raport, täpne GitHubi main-puu `a05568e846962d3d1e970433738017285cd1f577` ning
kasutaja Ready 24s / Production kuvatõmmis kattuvad. Töölaua profiilil järgneb
tekstipõhisele Tutvustusele teenuste plokk ning tootenäidiste osa puudub.
Uut telefoni, ettevõtteprofiili ega tutvustuse salvestamise katset sellest ei
järeldata. Paigaldajat pole vaja uuesti käivitada. Maci jooksu 10/10 testi,
üleandmise kontroll ja build ning vastuvõtu täpsed piirid on failis
`profile-simplification-accepted-20261212.json`.

Olemasolevaid näiteid ja pilte ei kustutatud ega muudetud automaatselt uuteks
teadeteks. Täpne sisude otsus on failis
`docs/architecture/profile-content-decision-20261211.md`. Lähteetapi varasemad
kohalikud kontrollid säilivad failis
`proofs/profile-simplification-20261211/verification.json`.

12.12 suunis täpsustab järgmist tööd: V1 jälgimine oli olemas ja selle pooleli
jäänud teostus vajab V2 töökindluse jaoks korrastamist. Kümme kasutuseta
lähtefaili on eemaldatud ning vanade teede ja juursuunamise testid korrastatud.
Ulatus on jälgimine, varasem voog/navigatsioon ja vanad aadressid; kogu
andmebaasi korrastatust ei väideta. Lähtekood on kontrollitud tööharul
`work/v1-jalgimise-korrastus-20261212`; selle lähteauditi ajal oli paigaldatud
main `1dacd60`. Hilisem jälgimise paigaldus `22a9e04` on allpool vastu võetud.

Läbisid 83/83 rakenduse sihitud testi, värske Next.js build 68 teega ning
6/6 tegeliku kohaliku HTTP serveri ümbersuunamise/404 kontrolli.
Kataloogipäringu 14/14 kontrolli läbisid eraldatud native PostgreSQL 17.6
fixture’is; parseri 21/21, lugeja 17/17 ja paketi töövoo 8/8 kohalikku testi
läbisid. Chromiumi binaari puudumise tõttu selles lähteauditiks tehtud kontrollis
brauserikatset ei tehtud. Hilisem kasutaja arvuti/telefoni põhivoo kinnitus
on eraldi vastuvõtt ega kirjuta seda ajaloolist tulemust ümber. Täpsed tõendid ja piirid on failis
`proofs/legacy-following-cleanup-20261212/verification.json`.

12.12 kasutaja lubas valmis korrastuse GitHubi eraldi tööharule saata ja
avada mustand-PR-i. See on täidetud:
[PR #10](https://github.com/Taivo17/selqiro/pull/10),
korrastuse commit `c853633d4a8c7cfa57279ccaf0d39dfd9d9b7eaa`,
puu `a9984b3a873da1e1986add3a3a278b9c983c8597`. Seda luba uuesti ei küsita.

**Maci üks kirjutusvaba kataloogikäik on vastu võetud.** 12.12 kell
10:56 Tallinn saadud raport on täielik nimetatud ulatuses: 25 funktsiooni,
10 tabelit, 5 skeemi, 12 rolli, 20 liikmesust, 1 trigger, 172 otsest sõltuvust.
Manifesti/SQL-i räsid, parser, üks päring, kõik 15 käsu lõpetamist ja sama
lähtepuu enne/pärast on kinnitatud. Puudumisi, ülepiire ega ootamatuid
ülekoormusi pole. Sama kontrolli uuesti ei käivitata ega uut raportit küsita.
Vastuvõtt: `proofs/legacy-following-cleanup-20261212/catalog-acceptance.json`.

Kataloog kinnitas neli vana SECURITY DEFINER jälgimise RPC-d ja aegunud
konto-ID-põhised tabeliõigused/RLS-i. Täpne uus analüüs on failis
`docs/architecture/legacy-following-catalog-accepted-20261212.md`.
Varasem lähteaudit ja kohalikud kontrollitõendid säilivad ajalooliselt.
Kataloogi vastuvõtt üksi ei tähendanud kogu andmebaasi korrastatust ega V2
jälgimise valmimist. Sellele järgnenud live-paigaldus on eraldi vastu võetud
allpool; kogu andmebaasi korrastatust endiselt ei väideta.

## V2 jälgimise vastuvõtt ja toonane järgmine töö (ajalugu)

**12.12.2026: main `22a9e04`, Ready 41s / Production.** Lõpetatud Maci
raport vastab väljastatud paketile ning GitHubi main-puule
`721043a84053fc0f846d70b8f876ae5e88da1b9c`. Macis läbisid värsked 106 testi,
üleandmise kontroll ja build; commit/push on kontrollitud.

Eelkontrollile järgnes üks SQL-kirjutuskatse ja eraldi ainult lugemise
järelpäring. See kinnitas uut privaatset paariseisu ning nelja vana
jälgimis-RPC ja tabeli/veeru API õiguste sulgemist enne commit/pushi.
Vanad read ja vajalikud halduslugejad säilivad. Vana teadmata omandiga
seost ei võeta vaikimisi üle uueks V2 jälgimiseks.

Kasutaja kinnitas: Taivo Garaaz jälgib Jaani Poodi, Milline Vedu ei jälgi;
profiile vahetades jäävad valikud eraldi. Töölaua pildid näitavad alustamist,
lõpetamist ning tagasi vahetades säilinud valikut. Telefonis saab jälgimist
alustada ja lõpetada kasutaja sõnaselge katsekinnituse järgi.

Täpsed tõendid ja piirid: `profile-following-accepted-20261212.json`.
Ettevalmistuse 106 rakenduse, 43 native PostgreSQL17.6 ning 26 runneri/paketi
katset ja build säilivad failis
`proofs/profile-following-v2-20261212/verification.json`. Ettevalmistuse
brauseriautomaatika ei käivitunud puuduva Chromiumi tõttu; hilisem tegelik
kasutuskinnitus on eraldi tõend.

**Kohe järgmine töö on piltidega teadete koostamine ja avaldamine aktiivse
profiili alt ning nende kuvamine profiilil, uusim ees ja vanemad piiratud
lehekülgedena.** Olemasoleva teate- ja pilditee sobivus kontrollitakse selle
teostuse alguses. Seejärel tuleb **päris Uudised** aktiivse profiili enda
avalikust sisust ja tema valitud jälgitavate profiilide sisust. Jälgimise paigaldust, vana kataloogikäsku ega edukaid
kasutuskatseid ei korrata. Tööharu/PR-i varasem kasutajaluba kehtib.

## 12.12 varasem jätk: oma sisu Uudistes ja päris teated (ajalugu)

Kasutaja palus jätkata ning täpsustas, et Uudistes peaks nägema ka enda
lisatud kuulutusi ja teateid. Seega ühendab tulevane voog aktiivse profiili
enda **avaldatud avaliku sisu** ning tema jälgitavate profiilide sisu.
Profiili vahetades vahetub ka oma sisu ulatus. Enda jälgimist ega
duplikaatkaarte ei lisata; mustandid jäävad Minu alasse.

Täpne otsus ja teadete esimese väljalaske leping:
`docs/architecture/profile-announcements-and-own-news-20261212.md`.
Tööharu on `work/profiili-teated-20261212`. Teadete koostamine ja profiilil
kuvamine on käesolev teostus; koondatud Uudiste voog tuleb pärast seda.

Teadete ettevalmistuse täpsed kontrollid on failis
`proofs/profile-announcements-20261212/verification.json`. Productioni
alus on endiselt `22a9e04`; uus paigaldus ja kasutajakinnitus on eraldi.

**12.12 kell 13.02 täpsustus:** Maci uued 82 testi, handoff ja build läbisid,
kuid esimene read-only SQL-eelkontroll peatus üldise CLI-veaga enne ühtegi
paigaldavat päringut. Algne päevik ja tõendid säilivad. Järgmine samm on
eraldi ühe päringuga `selqiro-profiili-teadete-eelkontroll-20261212/loe_seis.py`,
seejärel selle raportile vastav täpne jätk. Paigaldajat pimesi ei korrata.
Tõend: `profile-announcements-preflight-stopped-20261212.json`.

## 12.12 kell 13.26: diagnostika vastu võetud (ajalugu)

Üks ainult lugemise kontroll kinnitas praeguse takistuse: vana eeltingimus
nõuab Storage’i omanikurolli pärimist. Ülejäänud 15 kontrolli läbisid,
algne päevik ja rakenduse tõendid säilisid, andmebaasi apply on 0.
Täpsed tulemused: `profile-announcements-preflight-accepted-20261212.json`.

Parandus arvestab toetatud täpset poliitikaõiguse delegeerimist ning tegelikke
lukuõigusi. 13 sihitud PG17.6 kontrollrühma läbisid; Supautils-hook’i
kohalikku katset sellest ei järeldata. Järgmine samm on eraldi seotud jätk
`scripts/releases/profile_announcements_continue/README.txt` järgi.
Jälgimise paigaldust ega õnnestunud rakenduse teste/buildi ei korrata.
Teadete kasutuskinnitus ja oma + jälgitavate sisu Uudised jäävad järjekorda.

## 12.12 kell 14.00 järel: teadete paigaldus ja kujunduse viimistlus (ajalugu)

`3c92d96` paigaldusraport, sõltumatu SQL-järelkontroll, GitHubi main ja
Ready 56s / Production kattuvad. Kasutaja kinnitas teate lisamist ning
palus nähtavamat salvestamist, suure pildi asemel pisipilte ja teadetele
oma värvi. Vastuvõtt on `profile-announcements-accepted-20261212.json`.

Praegune töö on **teadete kujundus** tööharul `work/teadete-vaade-20261212`.
Üks kehtiv paigalduskäsk on `HOSTED_PORTAL.md`-s. Ülalolevaid vana
paigalduse või diagnostika käske ei korrata. Selle järel **päris Uudised**:
aktiivse profiili enda avaldatud avalik sisu koos jälgitavate profiilide
sisuga, piiratud serveripõhiste lehekülgedena ja duplikaatideta.


## Kujunduse paigalduse jätk — 12.12.2026 17:01 Europe/Tallinn (ajalugu)

Uus raport kinnitab kohalikku main 3b8b444 ning 43 läbitud testi. Build
lõpetas exit 0, kuid väljundiräside kontroll peatus enne push’i. Järgmine
tegevus on uus selqiro-teadete-kujunduse-jatk-20261212/jatka.py --publish;
täpne käsk on HOSTED_PORTAL.md-s. Algset kujunduse paigaldajat ei korrata.
Rakenduse commit säilib; uus jätk kontrollib Next.js-i sõltuvuslinke ja teeb
ühe build’i enne avaldamist. Uudiste teostus järgneb kujunduse vastuvõtule.

## 13.12 teadete galerii vastuvõtt ja loetavus (ajalugu)

Lõpetatud jätkamisraport kinnitab 43 testi tõendite säilimist, uut edukat build’i koos sõltuvuslinkide kontrolliga ja main push’i. Sama `3b8b444` on GitHubis ning kasutaja Ready / Production kuvatõmmisel. Kasutaja kinnitas teadete ja pisipildist galerii avamist. Vastuvõtt: `announcement-presentation-accepted-20261213.json`. Uus loetavuse täpsustus on kirjeldatud `docs/architecture/announcement-readability-20261213.md`; selle järel jätkub Uudiste vaade.


## 13.12 loetavuse paigalduse jätk (ajalugu)

78 testi ja handoff läbisid Macis a95f83b peal, kuid build’i lõpptulemus jäi `LOCAL_ERROR` järel salvestamata. Push ei alanud; main/viimane kinnitatud Production on 3b8b444. Kasuta ainult uut `selqiro-teadete-loetavuse-jatk-20261213/jatka.py --publish` käsku HOSTED_PORTAL.md järgi. See säilitab lõpetatud kontrollid ja teeb praeguse protsessiseisu kontrolli järel ühe uue build’i. Vana paigaldajat ei korrata. Seejärel sama a95f83b Ready / Production, lühike kasutuskatse ja kokkulepitud Uudiste etapp.

## 13.12.2026 — Minu ala haldus enne Uudiseid (ettevalmistuse ajalugu)

Loetavuse jätk on vastu võetud failis `announcement-readability-accepted-20261213.json`.
Kasutaja soovib kuulutuste olemasoleva „Vaata kõiki” eeskujul lühivaadet ka
teenustele, töödele ja teadetele. Samuti soovib ta „Kustuta” tegevust samas
kohas, kus muudab kuulutuse olekut, ning lihtsat kustutamist teistel sisuliikidel.

Praegune teostus: kuni viis kirjet, „Vaata kõiki / Näita vähem”, üks nimeline
kustutamise kinnitus ning serveri omandi- ja versioonikontroll. Paigaldus ja
tegelik kustutamise kasutustee kinnitatakse eraldi. Uudiste etapp järgneb sellele.
Arhitektuur: `../architecture/my-area-management-20261213.md`.

## 14.12.2026 — Minu ala haldus vastu võetud; eraldi pildihoolduse 503

`6f10bd2` paigaldus on lõpetatud. Raport kinnitab 238/238 testi, handoff’i,
värsket build’i, üht andmebaasikirjutust ja sõltumatut ainult lugemise
järelkontrolli enne main push’i. GitHubi main, ühendatud PR #16 ning kasutaja
Ready 56s / Production kuvatõmmis on sama commit’i kohta.

Kasutaja kinnitas: „Vaata kõiki, vaata vähem töötab, kustutamine toimib”.
Kuulutuse, teenuse, töö ja teate kustutamise nimeline kinnitus ning kirje
kadumine on töölaua kuvatõmmistel nähtav. Täpne vastuvõtt ja tõendipiirid:
`my-area-management-accepted-20261214.json`. Lõpetatud paigaldajat ei korrata.

**Üks järgmine tegevus on pildihoolduse algseisulugemise HTTP 503 põhjuse
selgitamine.** Banner oli nähtav juba enne kustutamist; tõrkeinfo ütleb
`service_unavailable`, `stage=unknown`, `httpStatus=503`. See jääb eraldi
kinnitatud sisu kustutamisest. Piiratud ainult lugemise diagnostika peab andma
paranduseks täpse tõendi; füüsilist Storage’i lõppkoristust sellest veel ei
järeldata. Telefoni ja profiilivahetuse uut kontrolli pole kasutaja teatanud.
Valmis on `selqiro-pildihoolduse-kontroll-20261214.zip`; praegune järgmine samm
on selle ühe lugemispäringu käivitamine Macis ja uue raporti kontroll.
Täpne käsk ja tõendipiirid on `HOSTED_PORTAL.md`-s. Hosted-diagnostika tulemus
on ootel; ettevalmistatud pakk ei tõenda 503 põhjuse leidmist ega parandust.

Pärast selle tõrke lahendamist jätkub **päris Uudiste** tooteetapp: aktiivse
profiili enda ja tema jälgitavate profiilide avaldatud avalik sisu, serveris
piiratud lehekülgedena, mustandeid ja duplikaate lisamata.


## 15.12.2026 — SQL-parandus vastu võetud; Uudiste teostus

14.12 lõpetatud paranduse raport ja hilisem kasutaja kuvatõmmis eristavad
edukat koondpäringu lugemist alles olevast pending/blocked järjekorrast.
Üks SQL-parandus ja sõltumatu kinnitus ei muutnud rakenduse main’i `6f10bd2`.
Vana testisisu ei migreerita; kasutaja kustutab selle ise. Järjekorra täpne
klassifikatsioon jääb enne avamist eraldi tööks.

Kasutaja 15.12 luba „jätkame tööd. Luban githubi salvestada” lubab taastatud
paranduse lähtekoodi ja minimeeritud vastuvõtu PR #17 tööharule salvestada.
Väljastatud ZIP taastati Library-st bait-baidilt. Kadunud ajutiste kohalike
commit’ide/testifailide asemel on uus aus taastamistõend; vanu teste ei korrata.

Praegune järgmine toode on Uudised: oma + jälgitavad profiilid, kuulutuste
(tava/hobune) eelvaated ja teade eraldi, sama perioodi laiendus ja tagasitee.
Teenuse/töö lisamine Uudistesse jääb eraldi sündmuslepinguga laienduseks.


## 15.12.2026 — Uudiste paigaldus ja töölauavaade vastu võetud

`cbf82d4` on raporti, GitHubi main’i ja kasutaja kuvatõmmise järgi
Ready / Production. Paigaldus läbis ühe korraga 50 testi, handoff’i,
värske build’i ning ühe SQL-paigalduse koos sõltumatu järelpäringuga.
PR #18 on sama commit’iga ühendatud; lõpetatud paigaldajat ei korrata.

Kahe aktiivse profiili lõppvaated on piltidega kinnitatud. Telefoni,
perioodi/avaldaja laienduse, teksti/galerii avamise ja detailist tagasitee
kontroll sulgeb järgmise väikese sammu. Seejärel jätkub punkt 4,
pakkumiste esiletõstmine. Jälgimise muudatuse ja uue postituse märguande
käitumist ei tuletata staatilistest piltidest.


## 15.12.2026 — telefoni nähtava ala viimistlus

Uue telefoni väljalaske kolm osa on ühine ühe rea peituv/naasev päis,
Uudiste ühe avaldaja küljele keritav kuulutusterida ning nelja tegeliku rea
teate eelvaade. 26 sihitud rakenduse testi, lint, värske build ja 20 paigaldaja
kontrolli läbisid. Brauseri käitumiskontroll jäi tegeliku binaari puudumise
tõttu käivitamata. Uue Maci paigalduse ning telefoni puutežestide ja klaviatuuri
kinnitus on järgmine tegevus HOSTED_PORTAL.md järgi; seejärel punkt 4.
Vastuvõtuharu 21ebdf1 dokumendid sisalduvad uues puus, algne haru säilib.
