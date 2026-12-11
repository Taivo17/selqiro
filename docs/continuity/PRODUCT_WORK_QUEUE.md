# Selqiro — kokkulepitud tööjärjekord

Taastatud 09.12.2026 kasutaja otsustest ja täpsustatud 11.12.2026 otsusega.
See on praegune tootejärjekord; ajalooliste pakettide NEXT-pealkirjad seda ei
asenda. Täpne käimasoleva väljalaske seis on `CURRENT_STATE.json` failis.

| Järjekord | Töö | Seis ja tulemus |
| --- | --- | --- |
| 1 | Töökindlus ja riigisisene asukohaotsing | Vastu võetud oma tõendiulatuses. Fotodega lisamine ja mustandist avaldamine arvutis/telefonis, avaldamisaja järjestus ning telefonis asukohaotsing ja profiili koha säilimine on kasutaja kinnitatud. |
| 2 | Kohe kuulutustesse avanev portaal | **Vastu võetud.** Kohe kuulutustesse avanemine: `00bdfb9`. Asukohavälja tühjendamise jätkuparandus: `972c021`, Ready / Production; kasutaja kinnitas, et kustutamisel tulevad viimati lisatud kuulutused. Ühise komponendi märksõna/filtrite ning Teenuste/Töö käitumine on kaetud kohalike kontrollidega. |
| 3 | Profiili tutvustus, jälgimine, piltidega teated ja Uudised | **Käimas.** Tutvustus `9d893f0` on paigaldatud ja nähtavus kasutaja kinnitatud. 11.12 otsus jätab tutvustuse tekstipõhiseks ning loobub eraldi tootenäidiste avalikust plokist; selle väike kuvamuudatus on kohalikult kontrollitud ja ootab Maci paigaldust. Järgneb jälgimine, siis piltidega teated ja valitud jälgitavate profiilide Uudised serveris piiratud lehekülgedena. Eraisiku ja ettevõtte tavapärane osalemine säilib. |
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
`profile-introduction-accepted-20261210.json` samas kaustas.

## Tutvustuse vastuvõtt ja järgmine väike muudatus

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

Käesolev väike väljalase eemaldab avalikult profiililt Tootenäidiste ploki
koos ainult sellele vajaliku avamisolekuga. Läbisid 10 olemasolevat Node-testi,
11 piiratud sünteetilist UI-juhtumit, muudetud komponendi lint ja värske build
68 teega. Täpsed piirid on failis
`proofs/profile-simplification-20261211/verification.json`. Uue sammu Maci
paigaldus ja Production-kinnitus on ootel. Olemasolevaid näiteid ja pilte ei
kustutata ega muudeta automaatselt uuteks teadeteks. Täpne otsus on failis
`docs/architecture/profile-content-decision-20261211.md`.

Pärast seda jätkub varasem järjekord: **jälgimine → piltidega teated → päris
Uudised**. Järgmine serverileping ja vajalik piiratud kataloogilugemine on
failis `docs/architecture/profile-introduction-following-audit-20261210.md`.
