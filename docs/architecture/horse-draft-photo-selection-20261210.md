# Hobusemustandi fotovalik — 10.12.2026

## Viga ja vastu võetud lähteolukord

Kasutaja kinnitas pärast `c3185be` Ready / Productioni uue hobusekuulutuse
avaldamist arvutis ja telefonis. Algpildi Storage-õiguse parandus on lõpetatud;
seda ega SQL-diagnostikat ei korrata. Täpne vastuvõtt:
`docs/continuity/source-repair-accepted-20261210.json`.

Olemasoleva mustandi `Muuda → Lisa fotosid` avab arvutis failivalija, kuid
valitud foto ei ilmu ja loendur jääb nulli. Telefoni sama teed pole kasutaja
veel proovinud. Mustandi tekst ja serveririda on alles.

## Kohalik kordus

Tegelik `OwnerHorseOfferEditor`, `OwnerHorseGalleryEditor` ja
`useHorseOwnerContext` laaditi Chromiumi React StrictMode’is. Sünteetilised
on Auth/andmebaasi lugemisvastused ja väljuvate HTTP-päringute vastused.
Galerii komponenti, FileListi ega Reacti muutmissündmust ei asendata stubiga.

Failivalija sulgumise fookusesündmus käivitab omaniku kontrolli. Vana kood
seab `ready=false`, muudab galerii fieldset’i keelatuks ning tagastab
failisisendi `change`-käsitlejast enne FileListi kopeerimist. Pärast sama
omaniku kontrolli õnnestumist on vorm jälle muudetav, kuid foto jääb lisamata.
Valija väärtus võib jääda täidetuks, mis takistab ka sama faili uut valimist.

Brauseri kontrollitud `focus → change → owner-read` järjekord kordas selle:
`change` ajal oli sisend disabled ja pärast ready taastumist endiselt
`0 fotot 10-st`. See tõendab rakenduse sündmuste võistlust. See ei ole
kasutaja Maci sündmuste salvestus ega telefoni native failivalija katse.

## Paranduse leping

Failivalija avamine kuulub konkreetsele kasutajale, identiteedile,
pakkumisele, sisuhetktõmmisele ja avaldamisseansile. Kohalikku valikut võib
sama omaniku ajutise kontrolli jooksul hoida mälus. Värskelt kinnitatud
sama konteksti korral lisatakse fotod viimase galeriiseisu juurde.

Konto või identiteedi vahetus, väljalogimine, pakkumise või sisuhetktõmmise
asendumine, salvestatud versiooni selgesõnaline uuesti laadimine ja
avaldamisseansi muutus tühistavad varasema valiku loa. Hilinenud failivalik
ei saa liikuda teise mustandisse ega elustuda pärast identiteedi tagasi vahetamist.

`FileList` kopeeritakse kohe ning sisendi väärtus tühjendatakse ka siis,
kui valikut ei saa vastu võtta. Nii on sama faili uuesti valimine võimalik.
Faili tüübi, suuruse, nullbaidi ja kümne foto piirid säilivad. Eelvaade on
kohalik object URL, mis vabastatakse foto eemaldamisel või komponendi sulgumisel.

Avaldamise `ready` ja serveri õiguskontrolli ei nõrgendata. Foto valimine
ise ei alusta HTTP-pildisaatmist ega muuda andmebaasi; see muudab sama
olemasoleva mustandi kohalikku galerii olekut.

## Kontrolli piir

Varasema `tests/horse-source-recovery/existing-draft-edit.test.cjs` galerii
oli stub ja test kutsus parent `onChange` funktsiooni otse. Selle 7/7 PASS
jäi orkestreerimise kontrolliks ega tõendanud päris failisisendi toimimist.

Selle paranduse kitsad katsed asuvad `tests/horse-draft-photos/` all.
Üheksa valikukontrolleri Node-kontrolli ja üheksa tegelike komponentide
Chromiumi juhtu läbisid. Brauser kontrollis JPEG/PNG kohalikku eelvaadet,
sama faili kordusvalikut, native cancel järel hilist change-i, omaniku ja
seansi püsivat tühistamist, hetktõmmise reload’i, failivalideerimist ning
kümne foto piiri. Säilinud kuulutuse ID ja pealkiri on kontrollitud.

Värske Next 16.4.6 build, TypeScript ja kõik 68 nõutud route-artifacti
läbisid; sisendräsid jäid build’i jooksul samaks. Viimane üheksa juhu
brauserikäik kasutas selle build’i CSS-i. `proof/` sisaldab vana korduse,
Node-kontrollide, lõpliku brauserikäigu ja build’i täpseid tulemusi.
Eelvaade on kohaliku faili tõend; päris üleslaadimist ei tehtud.

Maci paigaldus, uus commit/push, matching Ready / Production ja olemasoleva
mustandi tegelik avaldamine kinnitatakse eraldi. Varem õnnestunud uue
kuulutuse katseid ei korrata põhjenduseta.

## Paigaldusulatus

Uus `selqiro-mustandi-fotovalik-20261210` on ainult lähtekoodi väljastus
baasile `c3185be59e7412f9a22fdc799690d419ee6bb77c`. Paigaldaja säilitab
kogu lähtepuu, indeksi, haru, HEAD-i ja kinnitatud remote’i kontrolli,
privaatse varukoopia, sihitud testid, värske build’i ning täpse commit/push’i.
SQL-i, Storage’i, teenuse API ja Keychaini päringumooduleid selles pole.
Olemasolevaid mustandeid, pilte ja varasemaid päevikuid ei kustutata.
