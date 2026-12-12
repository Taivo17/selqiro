# Selqiro — kokkulepitud tööjärjekord

Taastatud 09.12.2026 kasutaja otsustest; täpsustatud 11.12 sisude otsuse ning
12.12 profiili vastuvõtu ning V2 jälgimise tervikliku väljalaske ettevalmistusega.
See on praegune tootejärjekord; ajalooliste pakettide NEXT-pealkirjad seda ei
asenda. Täpne käimasoleva väljalaske seis on `CURRENT_STATE.json` failis.

| Järjekord | Töö | Seis ja tulemus |
| --- | --- | --- |
| 1 | Töökindlus ja riigisisene asukohaotsing | Vastu võetud oma tõendiulatuses. Fotodega lisamine ja mustandist avaldamine arvutis/telefonis, avaldamisaja järjestus ning telefonis asukohaotsing ja profiili koha säilimine on kasutaja kinnitatud. |
| 2 | Kohe kuulutustesse avanev portaal | **Vastu võetud.** Kohe kuulutustesse avanemine: `00bdfb9`. Asukohavälja tühjendamise jätkuparandus: `972c021`, Ready / Production; kasutaja kinnitas, et kustutamisel tulevad viimati lisatud kuulutused. Ühise komponendi märksõna/filtrite ning Teenuste/Töö käitumine on kaetud kohalike kontrollidega. |
| 3 | Profiili tutvustus, jälgimine, piltidega teated ja Uudised | **Käimas.** Tutvustus `9d893f0` ja tootenäidiste avaliku ploki eemaldamine `1dacd60` on vastu võetud oma tõendiulatuses. V2 jälgimine koos nelja vana RPC ja aegunud otseõiguste sulgemisega on valmis ning kontrollitud (106 rakenduse + 43 native PostgreSQL + 26 runneri/paketi katset, värske build). Tööharu mustand-PR #10 ja kaitstud Maci väljalase ootavad Production-vastuvõttu. Seejärel piltidega teated ja valitud jälgitavate profiilide Uudised serveris piiratud lehekülgedena. Eraisiku ja ettevõtte tavapärane osalemine säilib. |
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

## Viimased kasutajakinnitused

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
`profile-simplification-accepted-20261212.json` samas kaustas.

## Profiili sisu vastuvõtt ja praegune V1 korrastus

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
`work/v1-jalgimise-korrastus-20261212`; paigaldatud main on endiselt `1dacd60`.

Läbisid 83/83 rakenduse sihitud testi, värske Next.js build 68 teega ning
6/6 tegeliku kohaliku HTTP serveri ümbersuunamise/404 kontrolli.
Kataloogipäringu 14/14 kontrolli läbisid eraldatud native PostgreSQL 17.6
fixture’is; parseri 21/21, lugeja 17/17 ja paketi töövoo 8/8 kohalikku testi
läbisid. Chromiumi binaari puudumise tõttu brauserikatset ei tehtud:
uut GUI-, mobiili- ega hydration-tõendit ei ole. See piir ei takista
kirjutusvaba auditi jätkamist. Täpsed tõendid ja piirid on failis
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
Kataloogi vastuvõtt ei tähenda kogu andmebaasi korrastatust ega V2 jälgimise
valmimist; live-kirjutust ja uut Production-paigaldust pole tehtud.

## V2 jälgimise terviklik väljalase on valmis

Avalikul profiilil on autentitud **Jälgi / Lõpeta jälgimine**, mis kuulub
aktiivsele identiteedile. Server kontrollib omandit, konto/sihtprofiili olekut
ning mõlemapoolseid blokeeringuid. Selge soovitud olek, revisjon ja eraldi
kontrolllugemine väldivad pimedat ümberlülitamist ebaselge vastuse järel.

Sama kontrollitud tehing loob uue privaatse paariseisu ja sulgeb vana
jälgimise neli RPC-d ning tabeli/veeru API õigused. Pärandtabel ja halduslugejad
säilivad; vanu teadmata omandiga seoseid ei võeta vaikimisi V2 jälgimisteks.

106 rakenduse, 43 päris kohaliku PostgreSQL17.6 ning 26 runneri/paketi katset
ja värske build läbisid. Täpne uus tõend:
`proofs/profile-following-v2-20261212/verification.json`. Selle etapi
brauserikatse ei käivitunud puuduva Chromiumi binaari tõttu; tegelik
arvuti/telefoni põhivoog kinnitatakse pärast paigaldust.

**Kohe järgmine samm on valmis Maci paketi paigaldus ning selle vastuvõtt.**
Seejärel **piltidega teated → päris Uudised**. Uut auditivooru ega vana
kataloogiraporti kordamist ei vajata. Paigaldatud alus on kuni kinnitatud
uue tulemuseni `main 1dacd60`.
