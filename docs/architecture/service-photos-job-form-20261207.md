# Teenuse fotode ettevalmistus ja töövormi lugemine

## Tegelik lähtealus

`cf059d4` teenuste ja töö mustandi parandus on Maci raporti, GitHubi commit’i,
matching Ready / Production pildi ning kasutaja eduka avaldamisega kinnitatud.
Teenuse 10 pildi ja töökuulutuse järel avanesid järgmised vormid. Töö esimesel
avamisel vajas kasutaja „Proovi uuesti”; teenuse avaldamine võttis telefonis
pärast „Avalda” vajutamist ligikaudu kaks minutit. Algse töövormi veakoodi ega
piltide üksiketappide mõõtmist pole. Need on eraldi tõendipiirid.

## Teenuse piltide varasem ettevalmistus

Tavakuulutus kasutab juba `PublicationPhotoPreparationQueue` moodulit.
Selle üks teostus asub nüüd kuulutuse entity kihis; senine feature importitee
jääb väikeseks re-export’iks. Teenus kasutab sama järjekorda.

Valitud kohalikud failid valmistatakse ette vormi täitmise ajal. Järjekord
hoiab üht dekodeerimist korraga ning seob valmis baidid täpselt faili ja selle
identifikaatoriga. Pealkirja muutmine või piltide järjestamine ei pea sama
fotot uuesti dekodeerima. Eemaldatud või asendatud fail ei saa esitada vana
foto tulemust. Ka sama nime ja suurusega uus File vajab oma ettevalmistust.

Ennetav töö ei loo avaldamiskatset ega saada faile serverisse. Originaalpildid
säilivad redigeeritavas kohalikus mustandis. Kasutaja teadlik avaldamine seob
hetke failivaliku enne asünkroonseid samme ja kasutab ainult selle valiku
valmis tulemusi. Kui ettevalmistus on veel pooleli, ootab sama järjekord selle
lõppu. Konto/identiteedi muutus ja vana session’i sulgemine tühistavad tulemuse
kasutamise; hiline dekodeerimine ei saa uut vormi ega uut katset muuta.

Poolelioleva avaldamise taastamine kontrollib endiselt algset faili,
ettevalmistuse retsepti ja räsi. Juhuslikult uus kodeerimine ei tohi asendada
juba salvestatud katse baite. Üleslaadimise, serveripildi kontrolli ja lõpliku
avaldamise senine järjekord ning õiguskontroll säilivad. HTTP paralleelsust
selles paranduses ei suurendata.

Varasem ettevalmistus eemaldab osa töötlusest nupuvajutuse järgselt teelt.
See ei tõenda, et kõik teatatud kaks minutit olid pilditöötlus, ega määra
ettevõetud muudatusele lubatud uut kogukestust. Võrk ja serverikontrollid jäävad
tegeliku telefoni kasutuskatse osaks.

## Töövormi lugemine

Parandatud poliitika-, omaniku- ja rubriigilugemine peab saama kontrollitud
vastuse või lõpliku lugemistõrke.
Rubriikide lugemine kasutab sama kitsast ajutise tõrke klassifikatsiooni ja
piiratud korduslugemist, mis on juba poliitika/omaniku lugemises. Vale sisend,
õiguste viga, vigane vastusekuju ja konto/vaate tühistamine ei lähe
üldisesse korduskatsete tsüklisse. Salvestamis- ja avaldamiskäsud ei kuulu
selle lugemisabi alla.

Ooteaja piir peab rakenduma ka siis, kui adapter ignoreerib AbortSignal’i ja
jätab Promise’i lahti. Hiline tulemus ei või aegunud vormi uuesti avada.
Identiteedi esitluslugemise piir ei tähenda, et juba alanud vana SDK sisemist
päringut saab tagantjärele tagasi võtta; selle tulemust ei võeta enam vormis
kasutusele. Varasem ühine `useConversationActor` autentimiskonteksti lugemine
jääb selles paranduses muutmata; kogu sisselogimistee lõpliku ooteaja
lahendamist sellest ei järeldata.

Tavavaates jääb lühike tõrketeade ja „Proovi uuesti”. Suletud „Lisateave”
näitab ainult lubatud etappi ning tõrke liiki/koodi. Toorest SQL-i,
serverisõnumit, tokenit, isikuandmeid ega teise konto sisu ei väljastata.
Vastuvõetud avaldamistulemust ei muudeta hilisema lugemistõrke tõttu uuesti
teadmata kirjutuseks.

## Kontroll ja tarne

Sihitud katsed kontrollivad tegelikke mooduleid juhitava asünkroonse ajastuse,
platvormifiktuuride ja sünteetiliste vastustega. Kontrollitakse valiku muutust,
kümmet pilti, ühe dekodeerimise piiri, valmis baitide korduskasutust,
identiteedivahetust, taastamise lepingut, ajutist lugemistõrget, lõplikku
vastust, lõputu oote piiri ja ohutut lisateavet.

Paketi `proof/validation` sisaldab täpset testikäsku ja tulemusi ning värske
Next.js 16.4.6 build’i lähte- ja artefaktiseost. Telefonikasutus ja uue commit’i
Production eristatakse kohalikust kontrollist. Uus Maci pakett on rakenduse
uuendus: SQL-i, Storage’i õiguste, sõltuvuste ja teenuseseadete muudatusi pole.
