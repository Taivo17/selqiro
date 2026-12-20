# Reklaamimustand kontol ja kohaliku sihtala valik

20.12.2026 · Europe/Tallinn. 6f6c090 Maci paigaldus ja Verceli Ready /
Production on kinnitatud. Hilisem kasutaja kinnitus ja tegeliku telefoni
pildid kinnitavad salvestatud mustandi taastumist teises seadmes: tekst,
pilt, sihtlink, riik, näitamise leht, kohalik asula ja 25 km raadius on olemas.
Telefonis kuvatakse salvestusteate ajaks 18:39, olekuribal on 19:39; sellest
ei järeldata uut telefonis tehtud salvestust ega ajavahe põhjust.

Telefoni muutmis-/kustutamistoiminguid, konflikti, vana brauserimustandi
importi ega meediakoristust need pildid ei kinnita. Minu teadete eraldi
mobiilipaigutuse viga ei muuda reklaamimustandi vastuvõttu. Ajalooline
paigaldustõend säilib muutmata:
`docs/continuity/advertising-server-installed-20261220.json`.
Uus piiratud telefonivastuvõtt:
`docs/continuity/advertising-phone-accepted-20261220.json`.

## Kasutaja teekond

Minu ala → Reklaam → Koosta reklaam. Kasutaja sisestab reklaamija nime,
pealkirja, lühiteksti, ühe pildi/logo ja sihtlingi. Arvuti ja telefoni
eelvaade säilitab nähtava „Reklaam” märgise.

Valik „Näitamise leht” pakub Kuulutusi, Teenuseid ja
Tööd. Lehe valik ei piira reklaamitavat teemat: näiteks spordiklubi võib
valida ükskõik millise neist. Reklaami sisureeglid kehtivad kõigil lehtedel.

Geograafiline ulatus on eraldi valik:

- **Kogu riik** — valitud riik.
- **Kohalik piirkond** — sama riigi kinnitatud linn või asula ning
  10, 25 või 50 km raadius. Uue mustandi raadiuse eeltäide on 25 km;
  seda saab enne salvestamist muuta.

Asula valitakse soovitustest. Ainult kirjutatud kohanimi ei kinnita
sihtala. Riigivahetus ja kogu riigi valimine eemaldavad vana asulavaliku.
Maakonda või osariiki asula asemel ei kinnitata. Selles etapis on
asulavalik ja raadius; interaktiivse sihtala kaardi ning avaliku reklaami
sobitamise võimekust see ei lisa.

## Kontole salvestamine ja vana brauserimustand

„Salvesta mustand” säilitab teksti, sihtala ja ühe privaatse pildi serveris.
Sama konto ja aktiivse profiiliga saab salvestatud mustandi teises seadmes
uuesti avada. Muudatused salvestatakse teadliku tegevusega, mitte iga
klahvivajutuse järel. Poolik sisu võib olla mustand; see ei ole avaldamisluba.

Ühe omaniku kohta on üks töötav mustand. Vanade testkontode mitme
identiteedi puhul on iga aktiivse profiili mustand eraldi. Tavakasutaja
avamismudel jääb üks konto ja üks valitud eraisiku või ettevõtte profiil.

„Too selle brauseri mustand” loeb senist eraldi IndexedDB salvestust ja
kopeerib selle kasutaja kinnitusega vormi. Koopia muutub salvestamata tööks,
mille kontole kandmiseks tuleb vajutada „Salvesta mustand”. Vana brauseri
originaali ei kustutata ega kirjutata üle. Import ei käivitu automaatselt.

Serveri revisjon takistab kahes aknas või seadmes tehtud muudatuste vaikset
ülekirjutamist. Ka kustutamine jätab revisjonimärgi, et vana avatud aken
ei taastaks kustutatud mustandit. Võrgutõrke järel kontrollitakse konkreetse
salvestuse tulemust eraldi lugemisega. Teadmata tulemus ei anna salvestamise
kinnitust. Konflikti korral säilib kohalik töö kuni kasutaja valib
serveriversiooni laadimise ja kinnitab kohaliku töö asendamise.

Enne akna või seadme vahetamist tuleb muudatused salvestada. Olemasolev
salvestamata töö hoiatus säilib; brauseri SPA Back/Forward kaitse pole
täielik. See piirang ei muutu serverisse salvestamisega automaatselt.

## Serveri ja privaatse meedia leping

`app/api/v2/advertising-drafts/[action]/route.ts` pakub ainult autentitud
POST-tegevusi: omaniku lugemine, salvestus, pildi üleslaadimine,
üleslaadimise tulemuse kontroll ja praeguse mustandipildi lugemine.

Server kinnitab kasutaja Authi kaudu ning SQL kontrollib iga omaniku
toimingu juures konto seisundit, aktiivset profiili ja omandit. Brauseri
saadetud kasutaja- või profiili-ID üksi ei anna õigust. SQL-i teenuse-
funktsioonid on lubatud ainult serveri rollile; privaatsetel tabelitel
pole brauseri lugemis- ega kirjutamispoliitikaid.

Kohaliku mustandi keskpunkt tuleb olemasolevast muutumatust
`discovery_private.centers` kirjest. Kontrollitakse valitud riiki,
`city/locality` liiki ja 10/25/50 km valikut ning kopeeritakse kontrollitud
asukoht mustandisse. Vabateksti ja brauseri koordinaate ei usaldata.
See ei käivita veel külastajatele geograafilist reklaamivalikut.

Pilt normaliseeritakse olemasoleva eraldatud pilditöötlusega WebP-ks.
Üleslaetava faili ülempiir on 2 MiB ja serveri tulemuse piir 4 MiB;
brauser valmistab suuremast valitud pildist sobiva üleslaadimise.
Privaatne bucket on `listing-publication-private`, uus eraldi nimeruum
`advertising-drafts-v1/`. Muutumatu failivõti saab ühe salvestusloa.
Faili tegelik sisu loetakse ja kontrollitakse enne valmisoleku kinnitamist.
API ei väljasta avalikku pildilinki; omaniku pildilugemine kontrollib ka
praegust mustandirevisjoni.

Eemaldatud ja poolelijäänud failide võtmed jäävad koristusjärjekorda ka
pärast konto või profiili kustutamist. Koristus valib üksnes mustandist
lahti seotud failid pärast ooteaega ja kontrollib kustutuse tulemust.
Praegune piiratud koristus käivitub omaniku õnnestunud kirjutustoimingute
järeltööna. Eraldi ajastatud koristust ega tegevusetu portaali tähtaegset
koristust see väljalase ei luba.

## Paigaldus ja kontrollimise piir

Lõpetatud `selqiro-reklaam-serverisse-20261220.zip` seob 6f6c090 commit’i
ainsa vahetu eelkäijaga ca488b7. SQL lisab uue privaatse nimeruumi ühe kontrollitud
tehinguga; seniste pakkumiste sisu ei teisendata. Tundmatu või osaline
andmebaasi lähteseis peatab paigalduse. Eraldi lugemine peab kinnitama
täpsed paigaldatud objektid ja õigused enne testitud commit'i push'i.
Maci raport kinnitas ühe paigalduse ja eraldi lugemise. Valmis pakki ei
käivitata vastuvõtu dokumenteerimiseks uuesti.

SQL on `supabase/releases/advertising-drafts-v1/`, serveri leping failis
`src/server/advertising-drafts/README.md` ja kliendi leping failis
`src/features/advertising-draft/README.md`. Paigaldusjuhis ja tegelike
katsete järjekord on `docs/continuity/HOSTED_PORTAL.md`.

Kohalikud mudeli-, API- ja andmebaasikatsed, Maci paigaldus ning päris
portaali kasutus on eraldi tõendid. Ühe läbimine ei kinnita teisi.

## Järgmised reklaami etapid

See väljalase valmistab ette püsiva sisuversiooni ning sihtala. Avalik
reklaam, ülevaatuse otsus, Google Web Risk, sisemine AI-kontroll, ajastatud
reklaamivahetus ja ostu-/maksevoog ei ole selle etapiga avatud.

Järgneb versiooniga seotud ülevaatus ja lingikontroll, seejärel hinnapakkumine,
saadavus ja püsiv tellimus koos Energy päritolu ning makse/arvega.
Kinnitatud üleriigiline hind on 1/7/30 päeva eest 200/800/2000 Energyt;
ostu ülempiir 30 päeva. Kohalik ja ülemaailmne hind jäävad eraldi otsuseks.

Senised esiletõstetud read jäävad käsitsi keritavaks. Kliendile pakutav
tasuline AI-abi on jätkuvalt suletud. Tervitus-Energy ettepanek ei muutu
automaatselt väljastatavaks saldoks. Seotud plaanid:
`advertising-local-targeting-20261220.md`, `advertising-safety-policy-20261220.md`,
`advertising-rotation-20261220.md`, `advertising-ai-review-20261220.md`
ja `advertising-global-scope-20261220.md`.
