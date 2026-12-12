# Teadete pisipildid, salvestusnupud ja värvus

12.12.2026 Europe/Tallinn. Alus on paigaldatud `3c92d96`.
Kasutaja kinnitas teate lisamist ja palus parandada kolme nähtavat detaili.

## Avalik teade

Teksti all on üks horisontaalselt keritav pisipildirida, ka ühe foto korral.
Iga pisipilt avab sama ühise galerii kohe vastava foto juures. Kaardil pole
suurt eellaaditud pilti. Pildita teade ei näita tühja galeriikasti.

Ühine `PublicPhotoGallery` saab valikulise `layout="thumbnails"` vaate.
Muude pakkumiste vaikimisi suur pilt ja galerii säilivad. Klaviatuuri
nooled, Escape, puuteviibe ja sulgemisel avamisnupule fookuse tagastamine
kasutavad senist dialoogi. Pisipildil on galerii avamise ligipääsetav nimi;
Safari jaoks seatakse avajale fookus ka hiire-/puuteklikil.

Pisipildid kasutavad olemasolevat lubatud `variant=thumbnail` teed.
Täissuuruse pilt ühendatakse alles avatud vaaturisse. Serveri ligipääs,
privaatsete mustandipiltide kontroll ja `private, no-store` leping säilivad.

## Värv ja tegevused

Teadete tunnusvärv on rahulik lilla: hele taust ja piirjoon, valged
sisukaardid ning tumelilla põhitegevus. Tooted jäävad merevaigukollaseks,
teenused sinakasroheliseks ja töö siniseks. Värv tähistab sisuliiki.

`announcementTheme.ts` on teadete värvide üks ühine allikas. See ei lisa
uut pakkumisliiki ega muuda avaldamise olekuid. „Avalda teade” ja
„Salvesta muudatused” on tumelillad valge tekstiga; „Salvesta mustand” on
heledal lillal taustal tumeda tekstiga. Paigutuse klassides pole taustavärvi,
nii ei konkureeri põhitegevusel enam `bg-white` ja tume taust. Telefonis
on salvestamise nupud eraldi täislaiustel ridadel; puutepind on vähemalt 44 px.

## Ulatus ja paigaldus

See on kasutajaliidese muudatus. Andmebaasi, API-sid, õigusi, üleslaadimist,
seansse, mustandeid ja avaldamislepingut ei muudeta. Uue paki üks käsk
kontrollib täpset baasi ning uut GitHubi kandidaati, teeb sihitud testid ja
värske build’i ning avaldab kontrollitud commit’i. Vanu paigaldajaid ei korrata.

Pärast sama commit’i Ready / Production kinnitust vaadatakse avaliku teate
pisipilte, galerii õiget algfotot ja salvestusnuppu arvutis ning telefonis.
Järgmine suurem töö on aktiivse profiili enda ja tema jälgitavate profiilide
avalikust sisust koosnev Uudiste vaade.
