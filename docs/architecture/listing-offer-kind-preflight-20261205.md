# Selqiro — üldkuulutuse tehinguliigi lahendus

Seis: 05.12.2026, Europe/Tallinn. Lähteversioon on
`e8235d6a027300d3c352f2ca4dc72398b30f9aff`, Git-puu
`7d10a381ad18431f71f52c101308ba95004f9df7`.

## Töö tulemus ja praegune piir

Üldkuulutuse lisamine, jätkamine, muutmine, otsing ja kuvamine on lähtekoodist läbi
vaadatud. Valitud lahendus on üks kategooriast eraldi tehinguliik koos rendi
ajaühikuga. Sama serveris kontrollitud tähendus peab jõudma kõigisse vaadetesse.

See dokument on teostusotsus ja lähtekoodi audit. Tehinguliigi valikut pole veel
rakendusse lisatud. Järgmine konkreetne samm on uue piiratud lugemispaketiga
andmebaasi tegeliku lähteoleku kogumine. Senine pildiparanduse raport ei hõlma
kõiki selle muudatuse avaldamise, hinnamuutmise, õiguste ja kuvamise sõltuvusi.
Uut paigaldajat ei seota oletatud funktsioonide ega õigustega.

Lähtekoodi täielik 2836 faili võrdlus vastab vastu võetud versioonile. Klientide
audit seob 82 loetud faili Git-objekti ja SHA-256 räsiga; kategooria- ja hinnaaudit
seob veel oma asjakohased allikad. Täpsed loendid ning järeldused on kaasatud
arenduse kontrollmaterjali. Need arvud kirjeldavad loetud lähtekoodi, mitte
rakenduse funktsionaalseid teste.

## Üks ühine tehinguliik

| Valik kasutajale | Salvestatav tähendus | Hinna tähendus |
| --- | --- | --- |
| Müük | `sale` | Müüja küsitud hind, kokkuleppeline hind või avaldamata hind |
| Ost | `wanted` | Ostueelarve; numbrilise summa juures „Eelarve kuni …” |
| Tasuta üleandmine | `free_transfer` | Üleandmine tasuta; summat ega valuutat ei küsita |
| Rent | `rent` | Renditasu; numbrilisel summal on alati nähtav ajaühik |

Uuel vormil teeb kasutaja selge valiku. Ost, müük ja tasuta üleandmine ei muutu
uuteks kauba alamkategooriateks. Näiteks auto alamkategooria ja tehinguliik on
kaks eraldi tunnust. Nii saab sama kauba kategooriat kasutada müümisel ja ostmisel
ning rendi jaoks sobiva kategooria puhul rentimisel.

Olemasolev rahamudel säilib: kindel summa, tasuta, kokkuleppel või täpsustamata.
Tehinguliik lisab sellele tähenduse. Numbrilised summad jäävad täpseteks
kümnendarvutekstideks koos seniste valuutareeglitega. Nullsumma ei muutu
automaatselt tasuta üleandmiseks. Vana vabatekstilist hinda ei tõlgendata ümber.

Rendi esimesed ajaühikud on tund, päev, nädal, kuu ja aasta. Näiteks „25 € päevas”
ei tohi üheski vaates muutuda paljaks „25 €” müügihinnaks. Kui rendihind on
kokkuleppeline või avaldamata, võib ajaühik jääda valimata; erikokkuleppe saab
kirjeldusse kirjutada. Fikseeritud summa puhul on ajaühik kohustuslik.

Ostusoov kasutab sama asukohta ja valuutat nagu muud üldkuulutused. Selle summa
ei liigu hobusekuulutuse eraldi eelarvemudeli kaudu. Praegused seisukorravalikud
jäävad ostusoovi puhul soovitud seisukorra valikuteks; puuduvat valikut ei asendata
varjatult „uue” või „kasutatuga”. Ostusoovile ega rendile ei lisata uut kohustuslikku
fotot, kindlat hinda või ettevõttekonto nõuet.

## Rent sobivate kaupade puhul

Rendi lubamine tuleb ühest versioonitud kategooriapoliitikast, mida kontrollivad
nii vorm kui ka server. Kontroll arvestab kogu kategooriateed. Tõlgitud silt või
üksik korduv alamkategooria nimi ei otsusta lubatavust.

Praeguse kategooriapuu põhjal on rent kavandatud korduskasutatavate kaupade ja
vara jaoks laialt: sõidukid, kinnisvara, tööriistad, elektroonika, üritusteks
kasutatavad rõivad, muusikariistad, spordi- ja beebivarustus ning muu sobiv vara.
Praegusest 164 üldkuulutuse lõppkategooriast võimaldab soovitatud poliitika renti
160 puhul. Esialgu jäävad välja seemned, põllusaak/toidutoodang, loomasööt ja
kütus. Täpsed kategooriakoodid ja 160 lubatud täisteed on kategooriaauditi JSON-is.

Kategooria muutmine ei tohi rendikuulutust ise müügikuulutuseks muuta. Kui uus
kategooria renti ei võimalda, peab omanik tegema uue sobiva valiku enne salvestamist.
Hobuste senised viis eraldi kuulutuse liiki ja nende hinnastamine säilivad.

## Olemasolevad kuulutused ja pooleliolevad salvestused

Vanadel üldkuulutustel pole uut tehinguliigi välja. Nende liik jääb teadmata seni,
kuni omanik selle selgelt valib. Kuulutuse pealkiri, hind või vana kategooria ei
ole piisav alus automaatseks liigitamiseks. See kehtib ka olemasolevate V2
kirjete kohta. V1 kirjeid ei hakata selle töö käigus ümber ehitama ega kustutama.

„Kõik tehinguliigid” sisaldab ka vanu teadmata liigiga kuulutusi. Kui inimene
valib otsingus täpselt „Ost”, näitab see ainult vastava liigiga kinnitatud
kuulutusi. Nii ei lubata filtriga tulemusi, mille tähendust andmed ei tõenda.

Praegune avaldamine kasutab kindla sisuga salvestuskäsku. Selle olemasolevat
versiooni, sõrmejälge ega lõpptulemust ei kirjutata uue välja pärast ümber.
Tehingutingimused seotakse eraldi muutumatu lisana sama salvestuskatsega, järgides
praegust asukoha lisamise lahendust. Avaldamisel jõuab kehtiv seos kuulutuse juurde
samas andmebaasitehingus.

Katkenud salvestuse jätkamine loeb algselt kinnitatud tingimused serverist. Kui
kasutaja vahepeal vormi muudab, ei muuda see juba saadetud salvestuskäsku.
Vana pooleliolev salvestus saab jätkuda oma senise tähendusega; sellele ei sunnita
tagantjärele uut tehinguliiki. Sama päringu kordus teistsuguste tingimustega peab
andma vastuolu, mitte avaldama teise kuulutuse.

## Muutmine ja kuvamine

Tehinguliiki, rendi ajaühikut ja hinda muudetakse ühe tervikuna. Server võrdleb
muutmise aluseks olnud seisu ning salvestab sobiva terviku korraga. Nii ei saa
võrgu katkemine jätta tasuta kuulutusele vana hinda või rendihinnale vana
ajaühikut. Kui muutub ainult pealkiri, ei saadeta selle kõrval uuesti vanaks
jäänud hinnatingimusi.

Audit leidis kuus aktiivset lugemisala ja seitse konkreetset rakenduse ühenduskohta:

| Vaade | Vajalik tulemus |
| --- | --- |
| Kuulutuste otsing | Eraldi tehinguliigi filter, õige koguarv ja lehekülje sisu |
| Kuulutuse detail | Liik, eelarve või rendihind õige tähendusega |
| Avalik profiil | Sama tähendus ka profiili kuulutusekaardil |
| Minu ala | Liigi muutmine ja eesmärgile sobiv lõpetamise nimetus |
| Kuulutuse muutmine | Tingimuste ja hinna ühine salvestus |
| Sõnumis jagatud kuulutus | Uuele kaardile õige tähendus; vana saadetud kaart säilib |
| Lingi eelvaade | Uus detaililugemine töötab ka anonüümses jagamise eelvaates |

Ühist hinnakuvamist kasutatakse kõigis nendes kohtades. Ostusoovi avaldajat ei
nimetata automaatselt müüjaks. Ostusoovi, tasuta üleandmise ja rendi lõpetamisel
sobib üldine „Lõpetatud”; senist andmebaasi olekuprotokolli pole selle sõnastuse
pärast vaja ümber teha.

Vanad brauseriversioonid väärivad eraldi tähelepanu. Nende lugemisvastused ei
tohi hakata näitama uut ostueelarvet või renditasu ilma selle tähenduseta. Uued
vastused saavad selge versiooni. Vanad hinnamuutmise teed ei tohi samuti rikkuda
uut tehinguliigi ja hinna kooskõla. Just nende tegelike andmebaasi funktsioonide,
triggerite ja õiguste kontrolliks on järgmine lugemispakett vajalik.

## Kiiruse ja lihtsa kontomudeli säilitamine

Tehinguliigi filter rakendub serveris enne tulemuste järjestamist, koguarvu ja
lehekülje valikut. Brauser ei laadi kõiki kuulutusi, et neid ise läbi filtreerida.
Kaardid saavad vajaliku info samas tulemusepäringus; igale kaardile eraldi
tehinguliigi päringut ei lisata.

Töö ei muuda hiljuti vastu võetud piltide laadimise ja konto nähtavuse lahendust.
Eraisiku või ettevõtte valik säilib ning ettevõtte liikmelisuse uut süsteemi ei
lisata. Olemasolevad omaniku ja aktiivse identiteedi serverikontrollid jäävad
kehtima, sealhulgas ühe kahe identiteediga testkonto jaoks.

See audit ega lugemisraport ei tõenda 100 000 samaaegse kasutaja koormustaluvust.
Selleks on eraldi vaja mõõdetud koormust, tõrkemäära ja andmebaasi päringuplaane.
Praeguse sammu eesmärk on lisada tehinguliik ühtselt, säilitades senised õigused,
salvestamise töökindluse ja lühikesed tulemusepäringud.

## Järgmine käivitus

Uus pakett `selqiro-kuulutuse-tehinguliigi-eelkontroll-20261205` teeb ühe ainult
lugemise päringu. Selle sisuks on vajalikud funktsioonide definitsioonid ja
õigused ning valitud tabelite struktuur, piirangud, triggerid ja poliitikad.
Sihtbaasi kinnitab olemasolev projekti ja instantsi seadistuskirje. Kuulutuste
ja sõnumite sisu selleks ei loeta.

Macis kontrollitakse esmalt kokkulepitud projekti, haru, commit'i, Git-puud,
remote'i ning valitud lähtefailide räsi. Tööpuu ja indexi seis jääb raportisse.
Uusi ühendusi ega sõltuvusi pole vaja paigaldada. Kasutatakse sama olemasolevat
Supabase'i ligipääsu, millega varasemad raportid toimisid.

Päring on `REPEATABLE READ`, `READ ONLY` ning lõpeb `ROLLBACK`-iga. Automaatset
korduspäringut pole. Iga käivitus loob eraldi privaatse päeviku ning näitab
täpselt selle käivituse saadetavat raportit real „SAADA SEE FAIL”. Puuduva või
liiga suure kataloogiosa korral jääb tulemus osaliseks, mitte edukaks
paigalduskinnituseks.

Raporti järel saab teostuse siduda tegeliku lähteolekuga: uus väli vormis ja
muutmises, ühised serverireeglid, kõik kuvamisteed ning otsingufilter koos
asjakohaste testidega. Alles selle järel koostatakse kirjutav paigalduspakett,
kontrollitakse build'i ja brauseri kasutusteed ning eristatakse Macis rakendatud
muudatus, commit/push, SQL ja tegelik Production-versioon.
