# Selqiro turvalüüsi valmisolek pilvekatseks

30.12.2026 Europe/Tallinn

**Otsus. Pilvekatse jääb ootele.** Kõik 30 lüüsikatset ja eraldi sundpeatuse
katse andsid oodatud tulemuse. Üheksast tingimusest pole pilves veel ühtegi
kontrollitud. Pilvemasina loomine nõuab eraldi otsust. Lingile liikumise
ja reklaami avaldamise luba see hinnang ei anna.

## Tõendid ja ulatus

- Aluseks on 28.12.2026 kontrollnimekiri `selqiro-turvaluusi-pilvekatse-kontrollnimekiri-20261228.pdf` (lk 1–5) ja sama päeva varasem hinnang (lk 1–4). Algset vastuvõtuvormi ei muudetud.
- [Katseversioon a368d99](https://github.com/Taivo17/selqiro/commit/a368d99cf08bd1d896ab41ade5c3b98131bdf26c), [GitHubi töö 163102345941](https://github.com/Taivo17/selqiro/actions/runs/52701678135/job/163102345941) ning [kontrollitud koond](https://github.com/Taivo17/selqiro/blob/42c110971e382c24f3b1ae4fbdc7a43a5858648c/docs/continuity/proofs/gateway-cleanup-20261230.json). Töö lõpetas edukalt. Koondi 758 rea SHA-256 ja 63 lähtefaili räsid vastasid tõendile.
- [Katsejuhendi](https://github.com/Taivo17/selqiro/blob/a368d99cf08bd1d896ab41ade5c3b98131bdf26c/tests/advertising-observation/gateway-measure/README.md) DNS-i ja metaandmete lõigus on varasemad 24 katset ja 384 proovi. Uues logis on 30 katset, igas 16 võrdlusproovi. Loa sai neist 24 katset. 480 proovi ei sisalda mõõtja enesekontrolle.
- Hinnangus kasutati lõpetatud katsete logisid ja nende lähtekoode. Uusi katseid ega väliseid sihtlehepäringuid ei tehtud. Tõmmise ehitus vajas võrku. Konteinerikatsed töötasid välisvõrguta sünteetiliste andmetega.

## Üheksa vastuvõtutingimust

| Nr | Tingimus | Kohalik tõend | Veel vaja |
| --- | --- | --- | --- |
| 01 | **Tõmmis ja õigused** (A1–A6) | Neli eri kasutajat, piiratud õigused ja kirjutuskaitstud failisüsteem. | Kinnitada pilveõigused ning kontrollida lõpptõmmiste iga kihti. |
| 02 | **Võrdluskatsed** (B1–B6) | Mõõtja avastas puuduvad näidud. Kõik 480 võrdlusproovi õnnestusid. | Siduda sündmused protsessi algusaja ja rühmaga. Kontrollida kõiki võrguliideseid. |
| 03 | **Andmebaas ja võtmed** (A5–A6, B5, C1) | Rollid ei pääsenud ligi võtmele, katsebaasi failidele ega pesale. | Kontrollida sama lõpptõmmisel ja välistada päritud ligipääsud. |
| 04 | **Võrk ja metaandmed** (A3–A7, B1–B6) | Kohalikud DNS-i ja metaandmete näidisteenused ei saanud töö ajal päringuid. | Kontrollida IPv4 ja IPv6 reegleid, marsruute ja haldusliiklust. |
| 05 | **Kaitse ja sertifikaat** (C2) | Õige sertifikaadiga päring toimis. Nelja rolli puhul on need tõrked veel läbi proovimata. | Katsetada puuduvaid kaitseid, vale keskkonda, serverinime ja sertifikaati. |
| 06 | **Ühekordne luba** (C3) | Muutunud link ja algse lingi taastamine jätsid vana loa kehtetuks. | Proovida samaaegseid taotlusi, loa tühistamist ja ühenduse üleandmise katkemist. |
| 07 | **Ümbersuunamine** (C4) | 14 suunamisega katses ei tulnud teist ühendust ega uut päringut. | Tõendada lõpplehe loendurit ohutu päringuga ja kontrollida teise sihiga juhtumit. |
| 08 | **Halduri kinnitus** (C5) | Kahel korral kadus vastus. Seejärel loeti ainult algse kinnituse tulemust. | Kontrollida ka õigusteta kasutaja ligipääsu kogu juhtumile. |
| 09 | **Väljund ja koristus** (D1–D4) | 30 logikontrolli õnnestusid. Eemaldati kõik 91 konteinerit ja 113 jäljefaili. | Tõendada masina, ketaste ja ajutiste õiguste eemaldamist ka lugemisvea korral. |

## Käivituse eeltingimused

- **A1 Vastutus ja kulud.** Määrata ühe ajutise masina kulupiir, käivitaja, sõltumatu kontrollija ja kustutamise vastutaja. Kinnitada nende õiguste väljavõte.
- **A2 Lõpptõmmised.** Võrrelda lähtekoodi, masina, konteineri ja mõõtja räsisid kinnitatud loendiga. Vaadata kõik kihid üle, välistada saladused ja kontrollida tuuma ning rollide kaitseid.
- **A3 Võrgu piirid.** Kinnitada eraldi võrgu reeglid IPv4 ja IPv6 mõlemas suunas. Välistada välisteed, pärandreeglite erandid ja interaktiivne haldus.
- **B1–B6 Mõõtmise valmisolek.** Täiendada protsesside tuvastamist ja kõigi liideste arvestust. Kontrollida enne loomist sünteetiliselt ka haldusliikluse eristamist. Kõiki liideseid tuleb kontrollida ka tegelikul masinal.

## Mõõtmine

Mõlemad kontrollid olid olemas 24 katses. Ühes puudus algnäit ja töö ei alanud,
ühes puudus lõppnäit ja neljas peatati mõõtja tahtlikult. Kõigis kuues jäi
tulemus kasutamata. Puuduvat näitu ei arvestatud nullina.

- **B1 Protsesside jälgimine.** Tavakatses jälgiti nelja rolli, nelja alamprotsessi ja 23 lõime. Kõigi 31 lõpetamine registreeriti. Ajajoonel on kasutaja ja võrguruum. Veel tuleb siduda sündmused protsessirühma (cgroup) ja protsessi tegeliku algusajaga.
- **B2 Katsed ja paketid.** Jälgijad eristasid ühenduskatseid, keelde ja pesa üleandmist. Mõõtja, tuum ja kohalik liides näitasid tavakatses igaüks 20 paketti. Teiste liideste kontroll oli sünteetiline. Masina haldusliiklust ei mõõdetud.
- **B3 Mõõtja enesekontroll.** Iga õnnestunud alg- ja lõppkontroll tuvastas ühe lubatud ühenduse ja ühe keelu. Võrdlusliiklus jäi töö arvestusest välja. Puuduv algnäit takistas loa andmist, puuduv lõppnäit tulemuse kasutamist.
- **B4 Üks lubatud ühendus.** Avaja sai ühenduda ainult ühe kohaliku aadressi ühe pordiga. Tavakatses kattusid üks luba, üks TCP-ühendus, üks TLS-seanss ja üks kehtiv GET-päring. Päringut kinnitas näidisserver.
- **B5 Keelatud sihid.** Kaheksa kohalikku sihti vastasid enne ja pärast kõiki 30 katset. Kokku tehti 480 proovi. Töö ajal ei jõudnud nendeni ühtki päringut. Tavakatses fikseeriti seitse TCP-keeldu ja üks UDP-pesa avamise keeld.
- **B6 Mõõtevea avastamine.** Loenduri lähtestamisel näitas mõõtja 0 ja liides 20 paketti. Teises katses tuvastati 6 seletamatut lisapaketti. Kõik neli rolli lõpetasid mõlemal korral veakoodita, kuid katsejuht jättis tulemuse kasutamata.

## Loa kasutamine ja tõrked

- **C1 Tavapäring.** Kõik 12 rollikontrolli õnnestusid. Võtme ja andmebaasi omanikud kinnitasid kumbki kaheksal korral oma ligipääsu. Võõraid baasiühendusi oli null. Server sai ühe nõuetekohase päringu. Tulemus nõudis inimese ülevaatust.
- **C2 Katmata tõrked.** Varasemas katses kontrolliti kaht puuduvat kaitset teise ülesehitusega. Praeguses 30 katses puudub nelja eraldatud rolliga tõend nii käivituskaitsete tõrgete kui ka vale serverinime ja vale sertifikaadi kohta.
- **C3 Loa ühekordsus.** Nii muudetud kui ka tagasi muudetud lingi puhul oli vana loaga ühendusi null. Katkestus pärast päringut ei toonud kordust. Veel on vaja sama loa kahte võistlevat taotlust, tühistamist enne ühendust ja katkestust ühenduse üleandmisel.
- **C4 Teine sihtleht.** Seitse ohtlikku ümbersuunamist, üks suhtelise lingi võrdlus ja kuus avariitaastet andsid kokku 14 juhtumit. Lisapäringuid ja heakskiite oli null. Suhtelist linki ei avatud. Lõpplehe päringuloendur vajab nelja rolliga eraldi ohutut võrdlust.
- **C5 Otsuse taastamine.** Neljast järelkontrollist lõppes vaid üks blokeeringu eemaldamisega. Vaja oli värsket ohuleiuta tulemust ja eraldi salvestatud kinnitust. Oht, teenusetõrge ja tõendita kinnitus jätsid keelu jõusse.

[Varasemas ühise kasutajaga katses](https://github.com/Taivo17/selqiro/blob/a368d99cf08bd1d896ab41ade5c3b98131bdf26c/tests/advertising-observation/gateway-split/README.md) oli ohutu lõpplehe
võrdlus olemas. Selle tulemust ei kanta üle nelja kasutaja katsele.
Neljas sama aadressiga reklaamide katses ei vabastanud teise reklaami
kinnitus ega kontrollitulemus esimest. Sama aadressi mõlemad varasemad
ohuleiuta tulemused kaotasid kehtivuse. Kontrollida tuleb ka eraldiseisva,
teise aadressiga juhtumi säilimist.

Õigusteta kasutaja järelkontroll, kinnitamine ja kviitungi lugemine
tõkestati. Juhtumi kogu sisu nähtavust tuleb eraldi kontrollida.
Kinnituse kviitungi ja algse töö seose kontrolli lisad on ajutises
katsebaasis. Need katsed ei tõenda Productioni käitumist.

## Pärast eraldi käivitusotsust

- **A4–A7 Enne esimest luba.** Kontrollida väljastpoolt masina õigusi, liideseid, marsruute ja 15 minuti kustutuspiiri. Masinas kontrollida rolle, võtit, andmebaasi ning mõlema IP-versiooni metaandmepiiranguid. Päris metaandmeid ei küsita.
- **D1–D2 Väljund ja sulgemine.** 115 veaproovi järel ei leitud kontrollitud logidest tähistatud sihtaadresse, reklaamisisu ega kasutajatunnuseid. Pärast sundpeatust olid konteineri mälukataloogid tühjad. Pilves tuleb kontrollida ka väljundi edastamist ja mõõtmise lõpuaega.
- **D3–D4 Väline koristus.** Lugeda piiratud koond väljastpoolt. Ka lugemisvea korral tuleb kohe algatada kustutamine. Veenduda, et masinat, kettaid, koopiaid, hetktõmmiseid ega ajutisi õigusi pole alles. Ligipääsuviga jätab tulemuse lahtiseks.

Kontrollitud asukohtades ei jäänud katseandmeid alles. Jooksutaja kaotust,
füüsilist ülekirjutamist ega teenusepakkuja arhiive ei kontrollitud.
Pilveressursse ei loodud.

## Soovitatud järgmine töö

Kontrolli välisvõrguta konteineris nelja rolli ja sõltumatu mõõtjaga, et puuduva kaitse korral ei antaks luba ning vale serverinime või sertifikaadi korral ei saadetaks veebipäringut.

Puuduv filter, vale käituskeskkond ja nurjunud enesekontroll peavad
igaüks andma 0 luba ja 0 ühendust. Vale serverinime või sertifikaadi
korral võib ühendus jõuda TLS-i kontrollini, aga veebipäringuid peab
olema 0. Tõendada tuleb konkreetne keeld. Üldine ajapiiri ületamine
või puuduv mõõtmine ei tõenda kaitse toimimist.
