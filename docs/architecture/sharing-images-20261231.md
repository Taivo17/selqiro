# Selqiro jagamispildid

Uuendatud 01.01.2027

## Kuidas see töötab

Korraga kuvatakse üks nupp. Kui brauser toetab seadme jagamisakent, avab „Jaga“ selle ühe vajutusega. Poe puhul on nupul „Jaga poodi“. Seadme enda kopeerimisvõimalusega saab lingi näiteks Facebooki gruppi kleepida. Kui jagamisaken puudub, kuvatakse „Kopeeri link“. Lõikelaua tõrke korral saab lingi käsitsi valida. Jagamisest loobumisel ei kopeerita midagi. Jagamine on tasuta ja vabatahtlik ning selle eest ei anta tasu.

Kuulutuse jagamisakna pealkiri ja Open Graphi ning Twitteri pealkirjad kasutavad sama hinna vormindajat nagu jagamispilt. Aadress ja lehe enda pealkiri ei muutu. Pika pealkirja puhul lühendame nime, säilitades terve summa ja võimaliku rendiperioodi. Ostusoovil tähistab summa eelarve ülempiiri. Vanast vabatekstist, kirjeldusest või valuutata arvust hinda ei tuletata.

Lingiga ei saadeta eraldi fotofaili. Rakendus võib eirata jagamisakna pealkirja, kuvada vaid lingi või kasutada oma puhverdatud eelvaadet. Facebooki grupi reeglid võivad piirata linke. Enne postitamist peaks inimene kontrollima eelvaadet ja sihtkohta ise. Portaali kasutamine ei vaja sotsiaalmeediakontole ligipääsu.

Kuulutuse esimene foto on avaliku galerii avapilt. Kasutame sama funktsiooni `listingGalleryPhotos` kui detailvaates. Klõpsamise ajal valitud foto ega vana põhifoto märge järjekorda ei muuda. Eelvaatele sobivad ainult esimese foto lubatud variandid. Kui galerii ei sisalda pildiaadresse, saab kasutada kuulutuse varasemat avalikku üksikpilti. Sobiva foto puudumisel kuvatakse illustratsioon.

| Liik | Avalik leht | Jagamispildi andmed |
| --- | --- | --- |
| Kuulutus | `/v2/listing/[id]` | Pealkiri, hind koos võimaliku rendiperioodiga, piirkond ja avaliku galerii esimene foto |
| Teenus | `/v2/service/[id]` | Nimi, hinna tüüp ja ühik, piirkond, esimene avalik foto |
| Töö | `/v2/job/[id]` | Amet, avalik palk koos perioodiga, piirkond, tööandja avalik logo |
| Pood | `/v2/profile/[slug]#store` | Ärinimi või „Selqiro pood“, avalike pakkumiste arv ja uusima nähtava pakkumise pilt |
| Hobusepakkumine | `/v2/horse-offer/[id]` | Senine jagamisnupp kasutab samuti uut kujundust. Hind sisaldab vajadusel perioodi. |

Leht annab jagamisteenustele Open Graphi ja Twitteri pildi aadressi. Server joonistab 1200 × 630 PNG nõudmisel. Üksnes lehe kuvamiseks brauser pilditeenust ei kutsu. Pilt tekib siis, kui teenus küsib pildi aadressi. Vastuvõttev rakendus otsustab, kas ja millal ta lingi eelvaate kuvab. Jagamisnupp PNG-faili kaasa ei saada. Poes viib ankur kuulutusteni. Server näeb sama lehte nii ankruga kui ka ankruta, mistõttu avalike kuulutustega profiili lingil on sama poe eelvaade. Tühja poe puhul säilivad profiili senised vaikeandmed.

## Kuulutuse ruudukujuline pisipilt

Fotoga kuulutuse 1200 × 630 jagamispildi keskmine ruut hõlmab püstsuunas kogu kõrgust ning rõhtsuunas piksleid 285–914. Pealkiri ja Selqiro nimi jäävad vasakule, hind, piirkond ja liik paremale. Ruudu täidab esimene avalik foto. Püst- ja rõhtfoto vabadele servadele jääb sama foto hägustatud taust. Esiplaanil säilivad foto kuvasuhe ja kõik neli nurka. Selqiro ei lisa ruudu sisse teksti. Fotol endal olev tekst jääb nähtavale.

Lingi pealkiri, hind ja aadress säilivad. Kui vastuvõttev rakendus valib teistsuguse kärpe või kasutab varem salvestatud pilti, võib kuva erineda. Fotota kuulutuse illustratsioon ja teiste pakkumiste kujundus säilivad.

## Milliseid andmeid kasutatakse

- Pilt kasutab avaliku külastaja andmeid. Kontroll toimub enne joonistamist ning uuesti vahetult enne väljastamist. Sisu muutus, kadumine või puuduv avalik kinnitus peatab väljastamise.
- Aluseks on rakenduse senine HOSTED_PORTAL_ORIGIN. Päringu saatja host, sisselogimisandmed, tagasitee ja lisaparameetrid ei vali pildi sisu. Pildi aadressis on ainult liik ja avalik tunnus.
- Avaliku foto allikad on kontrollitud meediatee kindel suurus või sama projekti avalik salvestusruum. Päring ei edasta kasutaja küpsiseid, võtmeid ega suunaja andmeid. Ümbersuunamised ei ole lubatud. Seadistatud ülempiir on 2 MiB ja 4096 × 4096 pikslit sisendile. Failitüübi, sisu ja mõõtude kontrollile järgneb uus kodeerimine. Metaandmeid kaasa ei kopeerita.
- Foto puudumisel või laadimisvea puhul kuvatakse liigile vastav illustratsioon. Tööandja logo mahutatakse tervena. Kuulutuse esimene foto mahub tervenisti 630 × 630 ruutu. Muud fotod mahutatakse kuvasuhet säilitades kuni 700 × 566 piksli suurusele alale. Enne mahutamist arvestatakse foto suunda. Teenus ei taasta sellist osa fotost, mille meediateenus on juba varem eemaldanud. Korraga töötab protsessi kohta kuni kaks joonistust ning kuni kuus päringut võivad oodata. Püsivat pilti ega eraldi andmebaasikirjet ei looda.
- Hinnad pärinevad struktureeritud väljadest. Liiga pikk summa jäetakse tervikuna välja. Telefoninumbreid, täpseid aadresse, koordinaate ega kirjeldust ei võeta pildile eraldi väljadelt. Asukoha aluseks sobib täpne vaste 26 Eesti linna nimega, mujal ainult tuvastatud riik. Avalikule fotole või pealkirja kirjutatud isikuandmed võivad siiski nähtavale jääda. Enne jagamist vaata üle kuulutuse esimene foto ja pealkiri.
- Juhtnupud on eesti ja inglise keeles. Esimeses versioonis on pildile lisatud üldtekstid eesti keeles. Kujundus kasutab Manrope Boldi. Fondi litsents asub faili kõrval kaustas `src/server/sharing/fonts`.

## Kontroll ja lahtised küsimused

Automaatkatsed kasutavad proovikirjeid. Lisaks katsetati kohaliku täisrakenduse ehitust avaliku kuulutuse andmete ja esimese fotoga. Kontroll hõlmas ka päris Chromiumi lõikelauda, teise vahelehte kleepimist ja sihtkoha avamist. Väikese ekraani ja jagamisakna käitumist simuleeriti. Tõendi piirid on failis `docs/continuity/proofs/share-link-20270101.json`.

Kordamine projekti juurkaustas pärast tavaliste sõltuvuste paigaldamist

```sh
node --test --test-concurrency=2 tests/offer-sharing.test.cjs tests/share-image-*.test.cjs tests/shop-preview.test.cjs
python3 -IB scripts/continuity/render_current_handoff.py --check
```

Pärast kinnitatud kasutuselevõttu kontrolli päris telefonis loobumist, jagamist ja lingi kleepimist grupi avaldamata mustandisse. Kontrolli eelvaate esimest fotot, kehtivat hinda ning sihtlehte. Pärast müüki või peitmist ei tohi server uut pilti väljastada. Platvormi varasem puhver võib veel nähtav olla. Säilita olemasolevad ligipääsupiirangud.
