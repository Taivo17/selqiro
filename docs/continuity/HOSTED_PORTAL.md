# Selqiro — paigaldatud kujundus ja tasulise esiletõstmise alus

Seis: 18.12.2026 Europe/Tallinn. Viimane vastu võetud Production on
**a88ae1c**; selle etapi alguses värskelt ja sõltumatult loetud remote main
vastab samale commit'ile. Käimasolev lähtekoodi tööharu on
`work/esiletostmine-hinnastuse-alus-20261218`.

## Tegelikult paigaldatud alus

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

## Käimasolev etapp: hinnastuse lähtekood

Kasutaja „jätkame” järel on järgmine kokkulepitud etapp tasulise esiletõstmise
tervik. Praegune **SOURCE-ONLY** osa on deterministlik versioonitud
hinnakataloog ning mitteostetav serveri hinnapakkumise **PREVIEW** asukohas
`src/server/featured-pricing/`. Ühendamise ulatus on kirjeldatud
`docs/featured-paid-opening.md`; mooduli leping asub
`src/server/featured-pricing/README.md`.

Tootmiskataloogi ligipääs jääb suletuks. Numbrilised hinnad, perioodid ja
kehtivusajad on ainult testifiktuurides. Kommertshindu, müügiperioode,
hinnapakkumise TTL-i ega maksepakkujat pole heaks kiidetud. Kasutaja palus
koostada konkreetse stardihinnakirja ettepaneku; see esitatakse talle eraldi
ning vajab enne müügis kasutamist kinnitamist.
Senise tasuta TEST-i 1/3/7 päeva ei ole müügiperioodide heakskiit.

See osa ei lisa API-route'i, kasutajaliidest, migratsiooni, DB-ühendust,
makset, rahakoti muutmist ega esiletõstmise õigust. PREVIEW ei ole püsiv
tellimus, makse algatamise luba ega õiguste kontrolli asendus. Olemasolev
aktiivse administraatori tasuta TEST-voog, otsingu sobivus ja järjestus,
native-kerimine ning vastu võetud kaartide kujundus säilivad.

## Selle etapi kontrollid ja järgmine ühendus

Sihitud katsed asuvad `tests/featured-pricing/`. Need peavad kontrollima
kataloogi ja hinnapakkumise determinismi, versiooni, lubatud turgu,
serveri valitud hinnareegleid, täisarvude/kehtivusaja piire ning suletud
tootmispääsu. Lõpetatud lähtekoodi ja tööjärjega tuleb teha
üleandmiskontroll ning värske build. Täpsed tulemused ja sisendiräsid
seotakse välises kontrollkoondis; siin ei väideta uue koodi testide ega
build'i õnnestumist ette.

Selle eraldiseisva lähtekoodialuse jaoks pole uut Maci paigalduspaki käsku
ega kinnitatud uut Productioni paigaldust. Kujunduse varasemat
paigalduskäsku ei korrata hinnastuse töö tegemiseks.

Pärast kommertstingimuste kinnitamist järgneb eraldi päris tasulise
tellimuse tehing: kinnitatud tingimuste, õige profiili Energy arvestuse
ja esiletõstmise õiguse sidumine koos korduse ning katkestuse käsitlusega.
Energy juurdeost, maksepakkuja serverikinnitus ja arvestusdokument tuleb
ühendada enne tasulise teenuse avamist. Praegune PREVIEW neid samme
ei täida.
