# Tasulise esiletõstmise ettevalmistus

20.12.2026 · kinnitatud stardihinnad säilivad; riigihindade nõue täpsustatud; tasuline teenus ei ole avatud.

## Lähteseis

Esiletõstetud rea, Minu ala tasuta TEST-juhtimise ning kaartide toonide ja
nurgatärni etapid on vastu võetud. Viimane paigaldatud versioon on `ca488b7`,
mis lisab reklaami privaatse mustandi ja sisaldab suletud hinnastusalust.
Paigalduse vastuvõtt: `docs/continuity/advertising-draft-installed-20261220.json`.
Arvuti- ja telefonivaate visuaalne vastuvõtt on eraldi kirjes
`docs/continuity/featured-visuals-accepted-20261218.json`.

Järgmine kokkulepitud etapp on tasulise esiletõstmise tervik. Selle esimene
osa on kontrollitav hinnakiri ja serveris koostatav hinna eelvaade. Olemasolev
tasuta TEST-toiming jääb omaette: selle 1, 3 ja 7 päeva valikud ei määra
tasulise teenuse pakette.

## Kinnitatud stardihinnad

Kasutaja kinnitas 19.12.2026 hinnakirja ettepaneku:

| Esiletõstmise kestus | Hind | Euroväärtus Energy baashinnaga ostes, koos KM-ga |
| --- | ---: | ---: |
| 1 päev | 100 Energy | 1 € |
| 7 päeva | 300 Energy | 3 € |
| 30 päeva | 700 Energy | 7 € |

Energy baasostuhind on **100 Energy / 1 €** ja eurodes juurdeostu miinimum
**1 €**. Sama stardihind kehtib kuulutustele, hobusekuulutustele, teenustele
ja tööpakkumistele ning eraisikule ja ettevõttele. Need on kinnitatud
äritingimused; tootmiskataloogi pole nende alusel avatud.

Kasutaja määratud Selqiro müüja on käibemaksukohustuslane 4orBuy OÜ.
Kinnitatud eurohinnad sisaldavad kohaldatavat käibemaksu. **1 € ost annab 100 Energyt ning käibemaksu
sellele hinnale juurde ei lisata.** Maksu eraldamine lõpphinnast ei vähenda
Energy kogust. 1/3/7 € on vastavate Energy koguste käibemaksuga baasostuväärtus;
hilisem esiletõstmiseks kulutamine ei ole sama väärtuse teine rahaline ost.

19.12 täpsustusega on algsuunaks EUR-maksed Stripe'i majutatud Checkoutis
kaardi ja toetatud digirahakotiga; portaali haldab 4orBuy OÜ. Ärinimi,
registrikood ja KMKR-andmed on rahvusvahelise arvelduse dokumendis kinnitatud.
Arvel kasutatav aadress, arvelduskontakt, väljamaksekonto, Energy maksukäsitlus,
tehingupõhine maksu rakendamine kinnitatud lõpphinnale, müügiturud ja teiste
valuutade hinnad on veel lahtised. Makseviisi ja valuuta valik ei ava iseenesest uut
turgu. Krüptomakse pole esimese avamise nõue. Rahvusvahelise arvelduse
tingimused on kirjes `docs/architecture/international-billing-20261219.md`.

## Kinnitatud Energy suund

Kasutaja valis piiratud kasutusotstarbega ostetava Energy-paketi: ainult
Selqiro enda esiletõstmine ja portaali reklaam. Eelistatud lahendus määrab
maksukäsitluse paketi ostmisel. Üheotstarbelisuseks peavad väljastamisel
olema teada maksustamise koht ja käibemaks; kasutusotstarbe piiramine üksi
seda ei kinnita. Tingimused on rahvusvahelise arvelduse dokumendis.

Ostetud Energy kasutamisel ei tehta sama väärtuse eest teist käibemaksuga
ostu, kui paketi üheotstarbeline käsitlus on kinnitatud. Kasutus, ostu seos
ja teenuse perioodi järgi müügitulu kajastamine jäävad automaatsesse arvestusse.
Reklaamide teostus järgneb esiletõstmisele; AI ei lisandu paketi kasutusse.
Tasuta tervitus-Energy on ostetud ühikutest eristatav ning 300 ühiku ettepanek
ei ole selle otsusega kinnitatud grant.

## Kasutaja teekond

Säilib varem kinnitatud iseteeninduse suund:

1. Kasutaja avab oma pakkumisel **Esiletõsta**.
2. Ta valib müügis oleva perioodi ning näeb selle täpset Energy hinda,
   algus- ja lõpuaega ning konto valitud profiili. Vajalikud privaatsed
   arveldusandmed kinnitatakse ostu juures; uut avalikku profiili ei looda
   ega tavakasutajale mitme profiili valikut lisata.
3. Kui Energyt on puudu, arvutab Selqiro puudujäägi ja näitab enne makset
   juurdeostu tegelikku rahalist kogukulu. Sama pakkumine ja periood säilivad.
   Energy-paki ost saab oma maksu- ja ostudokumendi; hilisem teenuse
   aktiveerimine seotakse selle ostuga ega tekita sama väärtuse eest teist arvet.
4. Kasutaja kinnitab tellimuse. Server kontrollib õigust, pakkumise sobivust
   ja tellimuse tingimusi ning täidab ostu ühe korra.
5. Minu alas on nähtav tellimuse olek ja esiletõstmise lõpp. Katkenud vastuse
   korral saab sama tellimuse tegelikku tulemust lugeda.

Need on tulevase ostuvoo nõuded. Selles lähtekoodietapis ei lisandu kasutajale
ostunuppu ega uut maksevaadet.

## Hinnastuse reeglid

20.12 kasutaja nõuab hilisemat riigipõhist hinnastamist nii esiletõstmisele
kui ka reklaamile. Selle esiletõstmise aluse baashind ja riigierandid katavad
nõude juba; reklaamitootele tuleb sama leping veel rakendada. Kinnitatud
esiletõstmise hindu see ei muuda. Ühise reklaami stardihinna soovitus ja kasutaja kinnitatud
200/800/2000 Energy hinnad 1/7/30 päevaks on dokumendis
`docs/architecture/advertising-launch-prices-20261220.md`; reklaami ühe ostu
ülempiir on 30 päeva. Rahvusvahelise reklaami hind jääb eraldi ettepanekuks.
Riigihinna muutus ei kirjuta ümber vana tellimust ega saldot.

| Küsimus | Reegel |
| --- | --- |
| Milline riik määrab hinna? | Pakkumise serveris kinnitatud sihtriik. Otsinguriik, IP-aadress ja seadme asukoht ei määra seda. |
| Milline riik määrab maksu? | Eraldi maksukäsitlus lähtub müüjast, teenusest ja ostja tõendatud maksustamise asukohast/staatusest. Pakkumise hinnastamise riik, otsinguriik ja maksevaluuta ei asenda seda. |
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
on suletud. Rakenduse arvulised seadistused on endiselt ainult sünteetilistes
katseandmetes; eespool kinnitatud hinnad on praegu dokumenteeritud otsus.

Eelvaade on **allkirjastamata andmeobjekt**, mis ei anna õigust Energyt
kulutada, makset alustada ega esiletõstmist aktiveerida. See ei asenda
püsivat tellimust, autentimist ega andmebaasis tehtavat õiguste kontrolli.
Serverisiseste sisendite nimetamine usaldatuks ei kontrolli iseenesest
kasutaja õigusi; tulevane ühendus peab need lugema autoriteetsest allikast.

See osa ei impordi makseteenust ega Energy muutmistoiminguid. Rakenduse
olemasolevad API-d, tasuta TEST-juhtimine ja avalikud otsingud seda moodulit
veel ei kutsu. Andmebaasi skeem ja esiletõstmise õigused jäävad seniseks.

## Kontrollimise ulatus

Hinnastuse lähtekood `27818a99b45f50936874b047eb1673d5d9a61002` läbis
20/20 sihitud testi, keelele vastava lint-kontrolli ja värske build'i.
Kontrollid hõlmavad suletud turgu, vale pakkumisriiki, riigihinna eelistamist,
puuduvat või vastuolulist seadistust, hinnaversiooni ja kehtivusaja piire,
täisarvude ületäitumist ning eelvaate tingimuste säilimist. Tulemused ja
muutumatud sisendid on seotud välises kontrollkoondis selle lähtekoodiga.
19.12 hinnakinnituse muudatus on ainult dokumentatsioon; uut rakenduse
build'i ega uut Productioni paigaldust sellega ei väideta.

Need katsed ei tõenda makse kinnitamist, samaaegsete ostude arvestust ega
tasulist aktiveerimist. Kasutajaliides ei muutu, seetõttu varem vastu võetud
arvuti- ja telefonikujunduse katset ei korrata selle serverimooduli pärast.

## Järgmised sisulised otsused

Enne müügis oleva paketi ühendamist tuleb kinnitada:

- avatud müügiriigid ning EUR-i järel lisanduvate valuutade hinnastamise kord;
- Müüja 4orBuy OÜ arvel kasutatav aadress, arvelduskontakt, väljamaksekonto
  ning Stripe'i konto seadistus ja sobivus Energy tegelikule mudelile;
  ostmisel maksustamise eeldused ja
  kohaldatava maksu õige eristamine juba kinnitatud käibemaksuga hinnast;
- automaatsed maksedokumendid, raamatupidamise ühendus ja vajalikud
  deklaratsioonid/maksumaksed toetatud riikides;
- hinnapakkumise kehtivusaeg ja aegunud tingimuste uus kinnitamine;
- esiletõstmise katkestamise ja ebaõnnestunud täitmise käsitlus.

Stardihinnad on kinnitatud eespool olevas jaotises. Testifiktuuride või vanade
dokumentide teisi arvulisi näiteid ei käsitleta müügihindadena.

Tehniliselt järgneb püsiv serveripoolne tellimus, mis seob kinnitatud
tingimused, õige profiili rahakoti ja esiletõstmise õiguse. Korduv kinnitus
ei tohi põhjustada topeltkulu. Makse ja aktiveerimise vahele jäänud tellimus
peab jääma taastatavaks. Puuduva Energy ost, makseteenuse serverikinnitus ja
arvestusdokument tuleb ühendada enne tasulise teenuse avamist.

## Alusdokumendid

- `docs/architecture/account-model-lifecycle-20261122.md` — üks konto ja
  üks valitud eraisiku või ettevõtte profiil; vanad testidentiteedid säilivad.
- `docs/architecture/international-billing-20261219.md` — Eesti operaator,
  rahvusvahelise arvelduse automaatika ning kinnitatud/lahtiste otsuste piir.
- `docs/architecture/advertising-pricing-self-service-plan.md` — sihtriigi,
  hinnaversioonide ja iseteeninduse kokkulepitud suund.
- `docs/product-blueprint/11_energy_payment_flow.md` — üks ostuteekond ja
  automaatselt arvutatav Energy puudujääk.
- `docs/architecture/accounting_payments.md` — raha ja Energy eraldi
  arvestus, serveris kinnitatud makse ja maksedokument.
- `docs/featured-management.md` — praeguse tasuta TEST-juhtimise piirid.
- `src/server/featured-pricing/README.md` — konkreetse hinnastuse mooduli leping.
