# Avaldaja profiilipilt töökaardil — 08.12.2026

## Otsus ja ulatus

Kasutaja lubas lisada töökuulutuste kaartidele avaldaja profiilipildi ning
seejärel kaaluda väikest profiilipilti tavakuulutustel ja teenustel. Käesolev
samm teostab töökaardi muudatuse. Alus on vastu võetud 9ac2226.

## Kujundus

Avaldaja nime kõrval on 40 × 40 CSS-piksli suurune ümar pildiala. Eraisiku
profiilipilt ja ettevõtte logo kasutavad sama avalikku avatari. Nimi ning
Eraisik/Ettevõte märgis jäävad nähtavale. Pikal nimel on piiratud laius ja
kolm punkti; märgis võib liikuda järgmisele reale. Töö pealkiri jääb nime
alla eraldi rõhutatud pealkirjaks.

ProfileAvatar säilitab omaniku salvestatud sobituse: contain mahutab logo
tervikuna; omaniku varem ruuduks sobitatud pilt jääb samaks. Pildi puudumisel,
keelatud URL-i või laadimisvea korral kasutatakse olemasolevat neutraalset
esitähe asendust. Pildiala ei vähene ega muuda laadides mõõtu.

Kogu kaart on üks link töö detailvaatesse. Dekoratiivne pilt on abitehnoloogia
eest peidetud, img alt on tühi ning eraldi profiililinki ei teki. Kaardi
klaviatuurifookus ja töö pealkirjast lähtuv linginimi säilivad.

## Andmed ja laadimine

Töö avalikus andmelepingus on employer.logo_url juba olemas. Avalik projektsioon
kasutab avaldava identiteedi profile_media_private.slot_url(identity_id,
'avatar') tulemust; uut kontopõhist oletust ei lisata. JobCard annab olemasoleva
väärtuse ProfileAvatar-ile. Ühtegi kaardipõhist profiilipäringut ei lisata.

Ühine profileImageSource kontrollib lubatud avalikku pildiaadressi.
Kõrvalise hosti jälgimispilti, signeeritud erapildi aadressi ega inline data:
pilti töökaart ei kuva. Veakäsitlus jääb samasse jagatud komponenti.

ProfileAvatar saab valikulised HTML loading/decoding vihjed. Töökaart valib
lazy/async; kõik senised kutsujad jätkavad seniste vaikimisi väärtustega.
Brauser otsustab tegeliku edasilükkamise. 40-piksline kuvamine ei kodeeri
väiksemat faili ega tõenda iseenesest väiksemat andmemahtu või kiirusevõitu.

## Kontroll ja väljastamine

Olemasolev personal-jobs-client test läbib päris avaliku töö parseri ja
kaardirenderduse nii eraisiku kui ettevõtte pildiga. See kontrollib ühe
töölingi säilimist ning puuduva/keelatud pildi asendust koos töö sisuga.
Testid kasutavad sünteetilisi identiteete ja isoleeritud kliendirenderdust.
Päris mobiilibrauseri pikslipaigutust see katse ei kinnita.

Paketi koostaja nõuab täpse lähtepuuga seotud sihitud testitulemust,
genereeritud tööüleandmise kontrolli ning värsket Next.js build'i. Tulemused
on suletud ZIP-i proof/validation/ all. Maci käivitaja kontrollib enne
kirjutust main-haru, täpset 9ac2226 alust, kogu lähtepuud/indexit, sõltuvusi
ja kinnitatud remote'i; järgneb test/build ning kaitstud commit/push.

## Järgmised otsused

Tavakuulutustel ja teenustel võiks avaldaja nime kõrval proovida 28–32 piksli
suurust avatari; põhifoto jääb suureks. See on järgmise sammu kujundusettepanek.
Teenuse avalikus ranges andmelepingus avatari välja veel pole; see tuleb
hiljem lisada ühte tulemusse koos avaldajaga. Tavakuulutuse vana
seller_avatar_url väli viitab praegu identity_profiles.avatar_url-ile ning
selle kuvamine eeldab sidumist praeguse hallatud avatariga. Inline-avatari
ega kaardipõhiseid lisapäringuid ei taastata.

Teenuse kiirustöö jääb eraldi järjekorda. Saadetud v2 raport kinnitab
90,1694-sekundilise avaldamise, mille alguses oli valmis 3, töös 1 ja ootel
6 pilti. Pärast algust mõõdeti päise lugemise etapis 27,9009 sekundit; see
on kohaliku ettevalmistuse sees, mitte lisatav kogukestus. Järgmine
jõudlusuuring saab lähtuda sellest vaatlusest. Selle katse seadet ega
kontrollitud kiirusevõitu raport ei tõenda.
