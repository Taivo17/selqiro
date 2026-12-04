# Avalike piltide laadimine — 04.12.2026

## Kinnitatud algseis

Alus on `7a716cfd3bb92404c3e5cd4c322a15fb9abed8e3`, puu `2e64ac855318eedfa721fb1dc39573671665249c`, 2775 lähtefaili. Eelmine Maci käik on lõpetatud, sama versiooni Ready / Production on kasutaja ekraanipildiga kinnitatud ning GitHubi haru ja commit’i puu on ettevalmistuses eraldi loetud. Kasutaja avaldas pärast poolelioleva vormi tühjendamist Milline Vedu alt teenuse „10 pildi test milline vedu” koos 10 fotoga. Avaldamise takistus selle katse puhul lahenes; galerii pisipiltide ja avalike kaartide laadimine jäi vigaseks.

Senine galerii jättis ebaõnnestunud pisipildi URL-i `thumbnailErrors` kogumisse ning asendas pildi numbriga. Suure pildi hilisem õnnestunud laadimine seda olekut ei muutnud. Ainult sama pisipildi vajutamine eemaldas vea. See kinnitatud olekuviga selgitab, miks nooltega nähtavale tulnud foto pisipilt võis jätkuvalt puududa. Algse HTTP-tõrke põhjus ei ole selle põhjal tõendatud.

Teenuse pisipilt kasutas senini sama täissuurusega WEB-aadressi kui suur foto. Vaatevälja lähedal olevad kaardid ja pisipildid võisid laadida korraga; senine viivitus vaateväljani ei seadnud ühiskasutatavat samaaegsuse piiri.

## Üks päris avalik lugemine

Versiooni 7a716cf olemasoleva teenuse kõigile kümnele pildiaadressile tehti üks GET, kuni nelja samaaegse päringuga, automaatse korduseta. Kõik kümme vastasid HTTP 200 ja `image/webp`. Vastuste kogumaht oli **4 637 196 baiti**; üks vastus oli **109 068–837 328 baiti**. Kõik vastused säilitasid `private, no-store, max-age=0` ning Verceli vastusepäises oli `MISS`.

Serveri `Server-Timing` päise `request` väärtused olid **511–1837 ms**. Kontrollkeskkonna väline seinakellaaeg oli **5,55–8,53 sekundit** päringu kohta. See sisaldab kontrollkeskkonna võrguteed ega ole kasutaja brauseri latentsus või uue paranduse kiiruse mõõtmine. Õnnestunud kümne päringu valim ei tõenda varasema ebaõnnestunud päringu põhjust. Täpsed päised, baitide räsid ja ajad on ettevalmistuse `live-read-baseline.json` failis, mille räsi on seotud vastuvõtufailiga.

## Kaks fikseeritud pildisuurust

Olemasolevad avalikud teenuse-, tavakuulutuse- ja hobusemeedia aadressid toetavad kahte fikseeritud varianti:

| Variant | Pikim külg kuni | WEBP kvaliteet | Vastuse mahu ülempiir |
| --- | ---: | ---: | ---: |
| `thumbnail` | 256 px | 72 | 256 KiB |
| `card` | 768 px | 78 | 1 MiB |

Server kasutab juba kontrollitud WEB-faile. SOURCE-faili, suvalist kaug-URL-i ega kasutaja antud laiust/kvaliteeti töötlemisele ei anta. Variant säilitab kuvasuhte, ei suurenda väikest fotot ega lõika seda serveris. Sharp eemaldab vaikimisi metaandmed. Kanooniline päring ilma variandita tagastab senise kontrollitud WEB-esituse; suure pildi ja omaniku lugemise senine sisu säilib.

Lubatud on ainult üks `variant=thumbnail` või `variant=card` parameeter. Tundmatu variant, dubleeriv parameeter või muu teisendusparameeter lükatakse tagasi enne andmepäringut. Omaniku meedia ei võta avalikke variante vastu. Brauseris lisab ühine abifunktsioon variandi ainult täpsele rakenduse avalikule teenuse-/kuulutuse-/hobusemeedia teele; vanad välisaadressid, omaniku teed ning olemasoleva päringustringiga URL-id säilivad muutmata.

Native-töö järjekord lubab protsessi kohta kuni kaks aktiivset teisendust ja 16 ootel tööd. Ooteaeg on kuni viis sekundit, teisenduse native-ajalimiit viis sekundit. Katkestatud aktiivne töö hoiab oma kohta kuni tegeliku lõppemiseni; ootel katkestatud töö eemaldatakse järjekorrast.

Tuletatud baitide protsessisisene vahemälu on piiratud 8 MiB, 128 kirje ja 120-sekundilise aegumisega. Võti sisaldab projekti, meedia liiki, avalikku vaatajaskonda, täpset failiteed, räsi, pikkust ja varianti. Vahemälu hoiab ainult muutumatuid kontrollitud baite. See ei hoia nähtavusotsust ega HTTP-vastust.

## Avaliku ligipääsu piir säilib

Iga vastus kontrollib jätkuvalt kehtivat avalikku failiseost ning pärast lugemist või teisendust selle seose ja nähtavuse püsimist. Ka tuletatud vahemälu tabamus läbib need kontrollid. Kui kuulutus vahepeal eemaldatakse või seos muutub, pildibaite ei väljastata. Vastused säilitavad `private, no-store, max-age=0`; avalikku Storage-redirecti, jagatud HTTP-vahemälu ega brauseri blob-vahemälu ei lisata.

Parandus ei muuda SQL-i, salvestusruumi mahuarvestust, ajutiste üleslaadimiste koristust ega sõltuvuste versioone. See ei kirjuta uusi variante Storage’isse ning ei nõua fotode uuesti üleslaadimist.

## Galerii ja kaartide laadimine

Vaatevälja lähedal olevad kaardid ja nähtavad pisipildid kasutavad ühist kuni **kolme taustalaadimise** järjekorda. Valitud suur pilt ning avatud suurendus käivituvad kohe. Pisipildi horisontaalselt varjatud osa ei võta taustalaadimise kohta enne nähtavale kerimist. Koht vabastatakse lõpetamisel, veal, allika vahetusel ja komponendi eemaldamisel. Töö ei jää lõpmatuseni kinni: nii ootel kui ka alustatud pildil on lõplik ajapiir.

Pisipildil on eraldi laadimise, valmisoleku ja vea olek. Ebaõnnestunud pisipilt jääb klaviatuuriga valitavaks ja pakub selget uuesti laadimise tegevust. Sama foto suure pildi edu lubab ühe piiratud automaatse pisipildi taastamise. See ei muutu lõputuks korduskatseks; teistsugune vana pisipildi URL vajab teadlikku korduskatset. Hilinenud sündmus ei tohi muuta vahepeal valitud teise foto olekut, sealhulgas A → B → A vahetusel.

Fotode järjekord, valitud foto, nooled, klaviatuur, puutežestid ja suurenduse fookus jäävad ühise galerii vastutuseks. Avaldamise eduteadet ei kasutata tõendina, et kõik avaliku galerii laadimised on edukad.

## Kontroll ja lahtised tõendid

Ettevalmistuse 42 erinevat sihitud katset on läbitud: 22 galerii/pildijärjekorra, 7 kaartide ning 13 serveri variandi- ja õiguskontrolli juhtu. Lõplike katsete logid ja lähteräsid säilivad pakis; uues vestluses neid katseid uuesti ei käivitatud. Galerii/serveri väljund on Node spec, kaartidel TAP. Server kasutab eraldi `--conditions=react-server` käiku; kliendi Reacti katsed seda tingimust ei kasuta.

Täielik Next 16.4.6 build läbis, exit 0. Kõik 1087 build’i sisendräsi kontrolliti taastatud kandidaadi vastu. Teenuse-, tavakuulutuse- ja hobusemeedia valminud väljund sisaldab kontrollitud Sharp/libvips faile. Rakenduse testitud baite dokumentide lõppviimistlusel ei muudetud; build’i ei korratud.

Praeguse 7a716cf versiooni avalik brauserivaatlus kinnitas sama olekuvea: teine suur foto avanes, kuid selle pisipilt jäi numbriks. See on vea taasesitus, mitte parandatud versiooni vastuvõtt.

Parandatud kandidaadi päris brauserikatse ei käivitunud. Kohalik Chromium oli puuduliku binaariga; uus eraldatud sünteetiline testleht kompileerus, aga pilvebrauseri ühendus kohalikule serverile keelduti. Vealehe edasine vaatlus peatus brauseri URL-poliitika juures ja sellest piirangust möödumist ei proovitud. Läbitud paranduse brauserijuhtumeid on 0. Tõend on `proof/browser-review/result.json`.

Uut Maci paigaldust, selle commit’i Ready / Production kinnitust ega parandatud versiooni päris kasutuse vastuvõttu ei ole veel. Uue versiooni vastuvõtt toimub olemasoleva kümne fotoga teenuse kaardi, kõigi pisipiltide, suure foto vahetamise, suurenduse ning vea järel taastumise kaudu. Väiksem vastusemaht ning piiratud samaaegsus on teostusomadused; kasutaja laadimisaja paranemist ei ole veel mõõdetud.

## Täpsed jõudluse piirid

Vahemälu on protsessisisene. Samaaegsed külmad päringud ei jaga pooleliolevat Storage-lugemist ega teisendust ning esimene variant vajab endiselt algse WEB-faili lugemist. Uus 8 MiB variantide vahemälu ja senine 32 MiB algbaitide vahemälu ei piira kogu protsessi mälu: sisendpuhvrid, ootel tööd ning native-eraldused kasutavad lisamälu.

Sharpi viiesekundiline töötlemispiir ei sisalda libuv lõime ootamist ega asenda päringu muid ajapiire. See ei ole viiesekundilise HTTP-vastuse lubadus. Piirid ei tõenda paljude serveriprotsesside või miljonite samaaegsete kasutajate läbilaskevõimet.

Taustapilt muutub laadimiseks sobivaks esimese nähtavaks saamise järel. Hilisem vaateväljast välja kerimine ei tühista juba järjekorras või laadivat pilti. Töö tühistatakse allika/revisjoni vahetusel, ajapiiri täitumisel või komponendi eemaldamisel. Seni nähtamatud horisontaalselt varjatud pisipildid ei alusta enne ribal nähtavale jõudmist.
