# Reklaami mustand ja eelvaade

20.12.2026 · olemasoleva konto privaatne koostamisvaade.

`/v2/my-area/advertising` avaneb Minu ala reklaamikaardilt ja töölaua
külgmenüüst. Leht kasutab sama V2 kesta, keelt ja kontrollitud aktiivset
omanikku nagu ülejäänud omanikuvaated. Lisaprofiili ega uut rahakotti ei looda.

## Selle etapi leping

- Üks mustand brauseri veebiaadressi, konto ja sisemise omaniku kohta.
- Reklaamija nimi, pealkiri, lühitekst, HTTPS-sihtlink, sihtriik ja rubriik ehk
  näitamisleht (kuulutused, teenused või töö). Pooliku mustandi võib teadlikult
  salvestada.
- Üks JPG-, PNG- või WebP-pilt/logo. Valik kasutab olemasolevat piiratud
  brauseri pildiettevalmistust. Kogu pilt jääb eelvaates nähtavaks.
- Arvuti- ja telefonieelvaade näitab reklaami märgistust, reklaamija nime
  ning normaliseeritud sihtdomeeni. Näidisnupp ei ava linki ega mõõda klikke.
- Selge salvestamise olek, kustutamise kinnitus ja teise akna muudatusega
  konflikti korral salvestatud versiooni teadlik uuestilaadimine.

Mustand ei ole reklaamitellimus, hinnapakkumine ega avaldatud reklaam.
Riigi/rubriigi valik väljendab kavatsust, mitte müügivalmidust või saadavust.
Perioode, reklaamihindu, makset, Energy kulu ega kampaaniaõigust see moodul
ei loo. Avalikule otsingule reklaami näitamise päringuid ei lisandu.

20.12 kasutaja kinnitatud otsuse järgi ei pea reklaami sisu vastama valitud
näitamislehe tavapakkumiste liigile. Näiteks spordiklubi võib valida igaühe
kolmest lehest; valik ei kinnita mitme lehe ühendpaketti. Tavapakkumiste ja
esiletõstmise otsingu-, kategooria- ning riigireeglid säilivad.

## Salvestus ja omanik

`AdvertisingDraftSession` kasutab jagatud `EditableDraftStore` lepingu
revisjonikontrolli ja kustutamismärget. Reklaamil on eraldi andmebaas
`selqiro-advertising-drafts-v1` ning nimeruum `advertising-create`, et juba
avatud varasemad kuulutuseredaktorid ei kohtaks tundmatut mustandit. Seniste
mustandite andmebaasi, kirjete ega limiitide kuju ei muudeta.

Tekst ja pildibaidid jäävad kasutaja brauseri IndexedDB-sse. Neid ei laadita
Supabase'i ega saadeta reklaami sihtveebilehele. Sama brauseri sama päritolu
veebilehel saab salvestatud mustandit jätkata; teises seadmes, privaatses
aknas, brauseri andmete kustutamise järel või domeeni vahetusel seda lubadust
ei ole. Piirang on ka kasutajaliideses nähtav. Kohalik talletus ei ole
serveri autoriseerimismehhanism ega kaitse samale brauseriprofiilile ligipääsu
omava inimese arendajatööriistade eest.

Omanik seotakse olemasoleva kontrollitud konto ja aktiivse identiteediga.
Tavaline sama omaniku uuestikontroll säilitab poolelioleva töö. Väljalogimine
või omanikuvahetus tühistab konteksti ning hilinenud pilditöötlus- ja
salvestusvastused ei tohi uuele omanikule ilmuda. Vanad mitme identiteediga
testkontod jäävad eraldatuks; uue lisaprofiili loomine siia ei kuulu.

Salvestamine on teadlik tegevus. Salvestamata muudatusi ei nimetata
salvestatuks. Lehe sulgemisel ja sama akna tavalisel lingiga lahkumisel
küsitakse kinnitust. Brauseri oma SPA-ajaloo tagasiliikumist ei muudeta ega
lubata kõigis brauserites blokeerida. Enne lahkumist tuleb mustand salvestada.

## Lingid ja pildid

Sihtlingi kontroll aktsepteerib ainult avaliku domeeninimega HTTPS-aadressi;
kasutajainfo, kohalikud/IP-põhised aadressid ja muud skeemid ei sobi. Domeen
kuvatakse normaliseeritud kujul. See on vormingu kontroll, mitte väide
sihtveebilehe ohutuse, omaniku või sisu kinnitamise kohta. Sihtlehte ei
laadita, ümbersuunamisi ei järgita ega OG-andmeid küsita.

Pildi sisendi maht ja dekodeeritavus kontrollitakse olemasoleva
pildiettevalmistusega. Eelvaate object URL tühistatakse asendamisel ja
komponendi sulgumisel. Hilisem avaldamine vajab serveri failikontrolli,
metaandmete puhastust ning omanikuõigust; kohalik eelvaade neid ei asenda.

## Järgmine tervik

Privaatne serverimustand ja reklaami kontrollitud meedia → jagatud tellimus,
Energy arvestus ja maksekinnitus → serveris kontrollitud sihtala ja valitud
näitamislehe järgi avalik reklaamikoht ning omaniku peatamise/lõpetamise haldus.
Enne ostu peab olema teada hind, periood, reklaamikoha jagamise reegel ja
tagastamise käsitlus.
Esiletõstmise hinnastusalus jääb seni suletuks. Reklaamija võimalus kasutada
teenust ilma avaliku profiilita jääb kavandisse, mitte selle etapi tõendiks.

[Kohalik sihtimine](../../../docs/architecture/advertising-local-targeting-20261220.md)
ja [sisemine AI-kontroll](../../../docs/architecture/advertising-ai-review-20261220.md)
on uued arutlusel olevad plaanid. Praegune mustand ei sihi piirkondi ega
kontrolli sisu AI-ga; klientidele tasuline AI-teenus jääb suletuks. Avaldamine
peab järgima [reklaami sisureegleid](../../../docs/architecture/advertising-safety-policy-20261220.md).

Kontrollid: `tests/advertising-draft/`; brauserikatse eeldused ja tõendi piir
on selle kausta README-s. Tegelik Auth, Maci paigaldus ja Productioni UI
kinnitatakse eraldi.
