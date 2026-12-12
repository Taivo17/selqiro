# Selqiro — kokkulepitud tööjärjekord

Taastatud 09.12.2026 kasutaja otsustest; täpsustatud 11.12 sisude otsuse ning
12.12 profiili vastuvõtu ja V1 jälgimise korrastamise suunisega.
See on praegune tootejärjekord; ajalooliste pakettide NEXT-pealkirjad seda ei
asenda. Täpne käimasoleva väljalaske seis on `CURRENT_STATE.json` failis.

| Järjekord | Töö | Seis ja tulemus |
| --- | --- | --- |
| 1 | Töökindlus ja riigisisene asukohaotsing | Vastu võetud oma tõendiulatuses. Fotodega lisamine ja mustandist avaldamine arvutis/telefonis, avaldamisaja järjestus ning telefonis asukohaotsing ja profiili koha säilimine on kasutaja kinnitatud. |
| 2 | Kohe kuulutustesse avanev portaal | **Vastu võetud.** Kohe kuulutustesse avanemine: `00bdfb9`. Asukohavälja tühjendamise jätkuparandus: `972c021`, Ready / Production; kasutaja kinnitas, et kustutamisel tulevad viimati lisatud kuulutused. Ühise komponendi märksõna/filtrite ning Teenuste/Töö käitumine on kaetud kohalike kontrollidega. |
| 3 | Profiili tutvustus, jälgimine, piltidega teated ja Uudised | **Käimas.** Tutvustus `9d893f0` ja tootenäidiste avaliku ploki eemaldamine `1dacd60` on vastu võetud oma tõendiulatuses. Piiratud V1 jälgimise, varasema voo/navigatsiooni ja vanade teede lähtekoodikorrastus on kohalikult kontrollitud. Valmis Maci lugejaga tuleb saada üks kitsas värske kirjutusvaba kataloogiraport enne V2 jälgimise migratsiooni või kirjutuslepingut, siis piltidega teated ja valitud jälgitavate profiilide Uudised serveris piiratud lehekülgedena. Eraisiku ja ettevõtte tavapärane osalemine säilib. |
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

Järgmine samm on valmis **selqiro-jalgimise-kontroll-20261212.zip** paketi
üks kirjutusvaba Maci käik ning **sama jooksu raporti tagastamine enne V2
jälgimise migratsiooni või kirjutuslepingut**. Käsk ja raporti tagastamise
juhis on failis `HOSTED_PORTAL.md`. Lugeja kasutab olemasolevat fikseeritud
CLI-d 2.117.0 ja küsib piiratud metaandmeid 25 nimetatud funktsiooni ning
10 tabeli kohta. Rakendust ega andmebaasiparandust selle käsuga ei paigaldata.

Ulatus ja järgmise sammu piir on failis
`docs/architecture/legacy-following-retirement-audit-20261212.md`.
Varasemad SQL-definitsioonid ei ole praeguste live-õiguste tõend. Ühiseid V2
kasutuses olevaid API-sid ja serverifunktsioone ei eemaldata üksnes nime
`v1` järgi. Uut Production-paigaldust ega live-andmebaasi kirjutust pole
käesoleva lähteetapi käigus tehtud.

Edasine järjekord säilib: **jälgimine → piltidega teated → päris Uudised**.
Jälgimine seotakse aktiivse profiiliga ja selge soovitud olekuga. Ükski neist
kolmest funktsioonist ei valmi pelgalt kasutuseta V1 lähtekoodi eemaldamisega.
Varasem serverilepingu ja nimetatud kataloogiobjektide lähtekoht on failis
`docs/architecture/profile-introduction-following-audit-20261210.md`.
