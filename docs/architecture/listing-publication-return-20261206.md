# Avaldamise tulemuse automaatne taastamine lehele naastes

Kuupäev: 06.12.2026 Europe/Tallinn. Lähtealus: `9f6733af9dadef6391b93c86210e63f9cc799083`.
See kirje kirjeldab uut paranduskandidaati. Selle Maci paigalduse ja tootmises
toimimise tõendid tuleb saada uue jooksu raportist ning sama commit’i kasutuskatsest.

## Kasutaja kinnitatud olukord

Valuuta ja kategooriapõhiste seisukordade pakett on rakendatud: 85 sihitud katset,
tööüleandmise kontroll, värske Maci build, üks SQL-tehing koos eraldi järelkontrolliga
ning commit/push on raportis kinnitatud. Sama `9f6733a` Ready / Production on
kasutaja kuvatõmmisel. Müük → tasuta üleandmine → rent säilitas EUR-i.

Pärast avaldamist kuvas vorm juba teadet „Kuulutus on avaldatud” ja nuppu „Lisa
järgmine kuulutus”. Kasutaja lahkus avalikku loendisse, nägi seal oma kuulutust
ning tuli uue kuulutuse vormile tagasi. Seal tuli tulemust käsitsi kontrollida;
kontroll kinnitas sama kuulutuse avaldamise. Kui kasutaja vajutas enne lahkumist
„Lisa järgmine kuulutus”, avanes ja säilis järgmine puhas vorm õigesti.

Täpset ebaõnnestunud HTTP-vastust, tõrke põhjust või ajastust ei ole saadetud
raportis ega kuvatõmmistes. Püsivõrgu või serveri tõrget nende põhjal ei väideta.

## Lähtekoodist leitud taastamistee

Senine hook käivitas uue sessiooni loomisel juba ühe automaatse `inspect()`
lugemise. Seega ei puudunud automaatne kontroll täielikult. Ühe ajutiselt
ebaõnnestunud päringu või teise kaardi luku korral jäi taastamine ebakindlasse
olekusse, mille järgmine samm oli käsitsi kontroll. Edukas lõppavaldamine ise
säilitab taastamispäeviku kuni kasutaja järgmise kuulutuse alustamiseni.

## Uus käitumine

Vormile naastes kasutatakse eraldi automaatset taastamist. See loeb ainult
olemasoleva konto ja identiteedi sama avaldamiskäsu tulemust. Tavalisel edukal
vastusel piisab ühest lugemisest. Ajutise päringu- või lukutõrke korral tehakse
250 ms järel veel üks lugemine. Kogu taastamisel on ühine ligikaudu 8-sekundiline
piir; perioodilist päringutsüklit ei lisata. Esimese lugemise hangumine võib
kulutada kogu piiri, mistõttu teine lugemine ei ole alati võimalik.

Kasutajale kuvatakse taastamise ajal „Kontrollin eelmise kuulutuse avaldamist
automaatselt…”. Seda lugemist ei nimetata uueks avaldamiseks ega paluta selle
jaoks lehte lahti hoida. Kinnitatud avaldamine kuvab olemasoleva kuulutuse lingi
ja nupu „Lisa järgmine kuulutus”. Avatud katse korral kuvatakse senine teadlik
jätkamine; suletud või kustutatud katset ei esitata avaldatud kuulutusena.

Kui tulemust ei õnnestu piiratud aja jooksul kätte saada, jääb alles selge
taastamise veateade ja käsitsi kontrollimise võimalus. Autentimise või konto
konteksti keeldumist ning vigast või valesti seotud vastust ei korrata ajutise
võrguvea pähe. Käsitsi kontrolli ja lõppavaldamise senised lepingud säilivad.

## Andmete ja samaaegsuse piirid

- Taastamine ei kutsu prepare’i, publish’i, tühistamist ega piltide üleslaadimist.
- Vastus peab sobima konto, identiteedi, päringuvõtme ja seotud serverikviitungiga.
  Enne tulemuse kuvamist kontrollitakse, et sama taastamispäevik on endiselt alles.
- Sama sessiooni kattuvad toimingud kasutavad sama pooleliolevat tööd. Hiline
  vastus pärast sessiooni vahetust, katkestust või tähtaega ei kinnita tulemust.
- Teise kaardi uuem päevik ja muu identiteedi andmed säilivad. Päevikut ei kustutata
  oletatava edu põhjal ega lisata sinna uut kinnitamata lõpptulemust.
- „Lisa järgmine kuulutus” võrdleb endiselt sama luku all täpset lõpetatud käsku
  ning puhastab ainult sellega seotud muutmata mustandi. Asukoha ja valuuta
  eeltäite olemasolev toimimine jääb samaks.

Uus paigaldaja muudab ainult lähtefaile. Selles paketis ei ole SQL-i rakendust,
andmebaasipäringuid, võtmehoidla lugemist ega sisu või fotofailide kustutamist.
V1 toe lõpp ja avalike piltide vahemälupoliitika ei muuda selle töö ulatust.

## Kontroll ja kasutuselevõtt

Lõplikus kuue testifaili jooksus läbisid kõik 100 katset: 25 uut taastamise ja
vormi ühenduse juhtu ning 75 olemasolevat regressiooni. Vahelejätte ega TODO-sid
ei olnud. Lähtefailide räside võrdlus kinnitas, et need jooksu ajal ei muutunud.
Paigaldaja 16 eraldatud kontrolli läbisid samuti. Täielik testiloend, värske build
ja lõpliku pakendi kontroll on uue paketi kontrollaruandes.

Muutmata 9f6733a lähtekoodil kordus ühe sünteetiliselt ebaõnnestunud lugemise
järel ebakindlasse olekusse jäämine. Sama juht läbib uue taastamisega. Katsed
kasutavad tegelikku sessioonimudelit, deterministlikke päringu-, luku-, taimeri-
ja hook’i katsekeskkondi ning komponendi ET/EN serverirenderdust. Need ei ole
kasutaja päris brauseri ega tootmise võrgupäringud.

Pärast uue commit’i Ready / Production kinnitust piisab ühest kasutusteest:
avalda kuulutus, mine enne „Lisa järgmine kuulutus” vajutamist avalikku loendisse
ning ava Minu alast uuesti „Lisa uus kuulutus”. Tulemus peab taastuma automaatselt.
Seejärel „Lisa järgmine kuulutus” peab avama uue vormi koos seniste eeltäidetega.

Maa puhul seisukorraväli puudub tahtlikult. Kinnisvara hoone seisukorravalikud
ilmuvad pärast täielikku kategooriavalikut, näiteks Korterid või Majad. Selle
erinevuse kontroll ei vaja uut SQL-i ega vana paigaldaja kordamist.
