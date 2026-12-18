# Tasulise esiletõstmise ettevalmistus

18.12.2026 · hinnastuse lähtekood; tasuline teenus ei ole avatud.

## Lähteseis

Esiletõstetud rea, Minu ala tasuta TEST-juhtimise ning kaartide toonide ja
nurgatärni etapid on vastu võetud. Viimane paigaldatud versioon on `a88ae1c`.
Arvuti- ja telefonivaate visuaalne vastuvõtt on eraldi kirjes
`docs/continuity/featured-visuals-accepted-20261218.json`.

Järgmine kokkulepitud etapp on tasulise esiletõstmise tervik. Selle esimene
osa on kontrollitav hinnakiri ja serveris koostatav hinna eelvaade. Olemasolev
tasuta TEST-toiming jääb omaette: selle 1, 3 ja 7 päeva valikud ei määra
tasulise teenuse pakette.

## Kasutaja teekond

Säilib varem kinnitatud iseteeninduse suund:

1. Kasutaja avab oma pakkumisel **Esiletõsta**.
2. Ta valib müügis oleva perioodi ning näeb selle täpset Energy hinda,
   algus- ja lõpuaega ning maksvat profiili.
3. Kui Energyt on puudu, arvutab Selqiro puudujäägi ja näitab enne makset
   juurdeostu tegelikku rahalist kogukulu. Sama pakkumine ja periood säilivad.
4. Kasutaja kinnitab tellimuse. Server kontrollib õigust, pakkumise sobivust
   ja tellimuse tingimusi ning täidab ostu ühe korra.
5. Minu alas on nähtav tellimuse olek ja esiletõstmise lõpp. Katkenud vastuse
   korral saab sama tellimuse tegelikku tulemust lugeda.

Need on tulevase ostuvoo nõuded. Selles lähtekoodietapis ei lisandu kasutajale
ostunuppu ega uut maksevaadet.

## Hinnastuse reeglid

| Küsimus | Reegel |
| --- | --- |
| Milline riik määrab hinna? | Pakkumise serveris kinnitatud sihtriik. Otsinguriik, IP-aadress ja seadme asukoht ei määra seda. |
| Kas igas riigis saab osta? | Ainult eraldi lubatud turul ja seal lubatud toote/perioodi jaoks. Üldhind ei ava uut turgu. |
| Kas riikidel võib olla erinev hind? | Jah. Kehtiv riigihind asendab sama versiooni üldhinna; erandi puudumisel kasutatakse lubatud turu üldhinda. |
| Kuidas hind muutub? | Uue hinnaversiooniga. Varasema kinnitatud tellimuse hind ja kestus jäävad selle tellimuse tingimustesse. |
| Mis on hinna ühik? | Positiivne täisarv Energy ühikuid. Eurohinna, Energy juurdeostu ja maksuarvestuse seadistus on eraldi. |
| Mida brauser valida saab? | Pakkumise ja paketi. Usaldatud omanik, profiil, sihtriik, hind ja kestus pärinevad serverist. |
| Millal hind vajab uut kinnitust? | Kui eelvaate kehtivus on lõppenud või ostu tingimused muutuvad. Kehtivusaja poliitika tuleb eraldi seadistada. |

Kuulutuse, hobusekuulutuse, teenuse ja töö pakkumise olemasolevad
nähtavus- ja turupiirangud jäävad kehtima. Hinnakirja tehniline riigitugi ei ole
luba neid piiranguid laiendada.

## Selle etapi ulatus

`src/server/featured-pricing/` sisaldab versioonitud hinnakirja kontrolli,
hinna leidmist ja muutumatu hinna eelvaate koostamist. Tootmiskonfiguratsioon
on suletud. Numbrilised hinnad, perioodid ja kehtivusajad on ainult
sünteetilistes katseandmetes.

Eelvaade on **allkirjastamata andmeobjekt**, mis ei anna õigust Energyt
kulutada, makset alustada ega esiletõstmist aktiveerida. See ei asenda
püsivat tellimust, autentimist ega andmebaasis tehtavat õiguste kontrolli.
Serverisiseste sisendite nimetamine usaldatuks ei kontrolli iseenesest
kasutaja õigusi; tulevane ühendus peab need lugema autoriteetsest allikast.

See osa ei impordi makseteenust ega Energy muutmistoiminguid. Rakenduse
olemasolevad API-d, tasuta TEST-juhtimine ja avalikud otsingud seda moodulit
veel ei kutsu. Andmebaasi skeem ja esiletõstmise õigused jäävad seniseks.

## Kontrollimise ulatus

Sihitud katsed peavad kontrollima suletud turgu, vale pakkumisriiki,
riigihinna eelistamist, puuduvat või vastuolulist seadistust, hinnaversiooni
ja kehtivusaja piire, täisarvude ületäitumist ning koostatud eelvaate
tingimuste säilimist. Uue lähtekoodi tüübi- ja koostekontroll tehakse värske
build'iga. Täpsed tulemused seotakse eraldi lähtekoodiräsidega.

Need katsed ei tõenda makse kinnitamist, samaaegsete ostude arvestust ega
tasulist aktiveerimist. Kasutajaliides ei muutu, seetõttu varem vastu võetud
arvuti- ja telefonikujunduse katset ei korrata selle serverimooduli pärast.

## Järgmised sisulised otsused

Enne müügis oleva paketi ühendamist tuleb kinnitada:

- perioodid ja Energy hinnad ning millistel pakkumisliikidel need kehtivad;
- avatud müügiriigid, juurdeostu rahaline hind ja toetatud valuuta;
- makseteenus ning arveldaja andmed ja maksedokumentide korraldus;
- esiletõstmise katkestamise ja ebaõnnestunud täitmise käsitlus.

Kasutaja palus koostada konkreetse stardihinnakirja ettepaneku. Ettepanek
esitatakse talle eraldi; hinnad vajavad enne müügis kasutamist kinnitamist.
Ühtegi katsehinda ega vana dokumendi arvulist näidet ei käsitleta kinnitatud
müügihinnana.

Tehniliselt järgneb püsiv serveripoolne tellimus, mis seob kinnitatud
tingimused, õige profiili rahakoti ja esiletõstmise õiguse. Korduv kinnitus
ei tohi põhjustada topeltkulu. Makse ja aktiveerimise vahele jäänud tellimus
peab jääma taastatavaks. Puuduva Energy ost, makseteenuse serverikinnitus ja
arvestusdokument tuleb ühendada enne tasulise teenuse avamist.

## Alusdokumendid

- `docs/architecture/advertising-pricing-self-service-plan.md` — sihtriigi,
  hinnaversioonide ja iseteeninduse kokkulepitud suund.
- `docs/product-blueprint/11_energy_payment_flow.md` — üks ostuteekond ja
  automaatselt arvutatav Energy puudujääk.
- `docs/architecture/accounting_payments.md` — raha ja Energy eraldi
  arvestus, serveris kinnitatud makse ja maksedokument.
- `docs/featured-management.md` — praeguse tasuta TEST-juhtimise piirid.
- `src/server/featured-pricing/README.md` — konkreetse hinnastuse mooduli leping.
