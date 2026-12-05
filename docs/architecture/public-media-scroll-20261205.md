# Avalike kaartide pildinõuded kiire kerimise ajal

Seis: 05.12.2026. Lähtealus on tegeliku Maci raporti ja GitHubi lugemisega kinnitatud `c6d79dc9648118d157c4a5c33d291929986c12fe`.

## Eelmine tulemus on vastu võetud

Avatari SQL-parandus on rakendatud ja sõltumatu järelpäringuga kinnitatud. 14:53 Maci raport kinnitas värske build’i ning commit/push’i; sama commit on kasutaja kuvatõmmisel Ready / Production. Kasutaja hinnang: kuulutused 2–4 s, esimesed kaardid 2–3 s, teenused sarnaselt, tööd kohe.

Sama anonüümse otsingukäsu uus vastus sisaldas 14 tulemust ja 10 386 baiti, ilma inline data:-avatarideta. Varem ületas selle tee vastus 8 MiB piiri. Detail 205 kahanes 3 092 700 baidilt 1751 baidile. See kinnitab kõrvalise andmemahu vähenemist, mitte kogu brauseriviivituse jaotust. Mõlemad järelvaatlused olid piiratud lugemised; tööriista TLS/proxy ühendusaega ei võrdsustata kasutaja kuvamisajaga.

## Taasesitatud kitsaskoht

Piltide jagatud järjekord lubab kolm aktiivset laadimist. Praegune `usePublicImage` lõpetab IntersectionObserveri jälgimise kohe, kui kaart esimest korda 250 px läheduse tsooni jõuab. Juba järjekorras olev ja hiljem ekraanilt ära keritud kaart jääb seetõttu ootele. Kui aktiivne laadimine lõpeb, võib FIFO anda järgmise koha sellele vanale kaardile, kuigi kasutaja vaatab juba teisi pilte.

Täpsel lähtekoodil tehtud katse hoidis esimesed kolm pilti aktiivsena, jättis kaks ootele, keris need eemale ja tõi järgmise kaardi nähtavale. Aktiivsete lõppedes käivitusid vanad ootel pildid enne uut. Avalikul lehel olid samal ajal kõik 14 kaardi teksti juba olemas ja alumised pildid ootasid. See ei olnud selle 14-reaga vaatluse puhul järgmise andmelehe puudumine.

## Kitsas kliendiparandus

- Läheduse jälgimine jätkub kuni pildi tulemuse saabumiseni; esimesest sisenemisest üksi ei piisa observeri sulgemiseks.
- Kui kaart lahkub läheduse tsoonist ja tema pildinõue pole veel alanud, tühistatakse see ootel nõue ning selle tähtaeg. Jagatud järjekord saab koha anda parajasti vajalikele kaartidele.
- Kui kaart tuleb tagasi, võib ta sama pildi laadimise uuesti taotleda. Üks tühistatud ooteperiood ei muuda pilti lõplikult vigaseks.
- Juba alanud päringut üksnes ekraanilt lahkumise tõttu ei katkestata. Aktiivsete laadimiste ülempiir jääb kolmeks. Valmis pilt jääb alles.
- Allika vahetus, komponendi eemaldamine ja React StrictMode’i effect-replay peavad vabastama ainult oma nõude ning vältima vananenud sündmuse mõju uuele pildile.
- Galerii valitud põhivaate kohene laadimine jääb endiseks. Serveri URL-id, õigused, baitide kontroll ja vahemälupäised ei muutu.

See ei ole uus nähtavate kaartide järjestusalgoritm: eemaldatakse ainult kindlasti üleliigseks muutunud ootel nõue. 250 px tsooni sees olevate nõuete olemasolev järjekord ja kolme aktiivse nõude piir säilivad.

## Kontroll ja kasutuselevõtt

Täpne kandidaadi lähtekood, mõtestatud järjekorra/taassisenemise/aktiivse päringu/StrictMode’i kontrollid ning sõltumatu läbivaatus seotakse `SCROLL_LOADING_ACCEPTANCE_20261205.json` ja välise paketi kontroll.json failiga. Maci uuendaja kontrollib tegeliku c6d79dc lähtepuu ja sõltuvused, teeb seotud pilditesti, handoff-kontrolli ja ühe build’i. Seejärel kinnitab kitsas commit/push lähtekoodi avaldamise; Vercel ja päris kerimine kontrollitakse eraldi.

Uuendaja ei sisalda Supabase’i haldusligipääsu otsimist, SQL-i või Storage’i haldustöövoogu. Olemasolev rakenduse build ja Giti autentimine kasutavad seniseid seadistusi; see ei ole võrgu- ega keskkonnaliivakast. Vana räsikaitsega kiirusepakett jääb muutmata. Uus kasutusproov peab hõlmama kiiret alla/üles kerimist kuulutustel ja teenustel, valmis piltide säilimist ning kümne pildiga galerii nooli ja pisipilte.

## Järgmised eraldi tööd

Esimese kuulutuste otsingu olemasolev 300 ms ajastus ja järgmise tulemuselehe ühe kaardi vaatluspunkt ei muutu selles sammus. Praeguses avalikus vaatluses oli 14 tulemust, alla 30-rea esilehe piiri; järgmise andmelehe käivitaja ei seleta seda konkreetset esilehe pildiootust.

Kolm vana avalikku pilti laadisid otse Storage’i URL-ilt tegeliku laiusega 1600, 1600 ja 4080 px. Esimese kahe URL-i `width=400` parameeter ei tähendanud selles brauserivaatluses 400 px tulemust. Need kuuluvad vana testsisu/failitarne ülevaatusse; neid ei kustutata ega muundata selle paketiga.

Kasutaja kinnitatud ligikaudsed 300 s piltide ja 60 s otsingu/detaili sihid on seadistamata. Auditis ei tuvastatud hallatud avaliku pildi adapteris vaataja küpsise/Authorizationi edastamist, kuid otsingu/detaili vastus kasutab vaataja blokeeringuid. Pildi avaliku seose kontroll ei tõenda kõigi uuemate konto-oleku piirangute rakendumist. Enne vahemälu eemaldumispiiri lubamist tuleb konto/sisu seos ning tegelik CDN-i aegumine eraldi tõendada. Vanu otseavalikke pilte ja juba alla laaditud koopiaid sama piir ei kata.

Vana testsisu eemaldamine, ost/müük/rent/tasuta eesmärgid ning 100 000 samaaegse kasutaja jõudlus jäävad eraldi kinnitatavateks töödeks. Kliendijärjekorra sihitud kontroll ei ole koormustest.
