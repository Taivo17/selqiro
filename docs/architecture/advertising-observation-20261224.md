# Reklaami sihtlehe kontrollija

24.12.2026 · Kontrollija 01a29a9 ja loa b18b799 jätk tööharus `work/reklaami-vaatluspiirid-20261224`

## Kasutuselevõtu seis

Põhiharus 74b7117 on Web Riski päevaloendur ja sisestatud aadressi kontroll.
Paigaldus on vastu võetud. „Värskenda tulemust“ loeb selle aadressi varasemat
tulemust. Ükski portaali vaade ei käivita siin kirjeldatud sihtlehe vaatlust.
Tööharus on serverimoodul ja eraldatud katsed. Uut API-teekonda, taustatööd,
võtmeid, teenusetellimust ega tasulisi päringuid pole.

## Ühe kontrolli käik

Moodulid paiknevad kaustas `src/server/advertising-destination/`.

1. `observe.ts` võtab usaldatud tööde väljastajalt ainult ühe töö. Funktsioon
   `inspectReservedDestination` ei võta argumendiks kasutaja antud aadressi.
   `authority.ts` kontrollib kindla struktuuriga töö koopiat. Kehtivusaeg on
   kuni kümme minutit. Puuduv, aegunud või muudetud luba peatab töö.
2. Väljastaja peab sõltumatult siduma reklaami salvestatud versiooni, mustandi
   revisjoni, kontrollitava aadressi ja selle aadressi Web Riski tulemuse.
   Viimane peab olema kehtiv ja ohuleiuta. Ainult brauserile tagastatavatest
   kontrolli andmetest ei piisa, sest need ei sisalda kontrollitud aadressi.
3. Enne iga DNS-päringut, pärast aadresside lahendamist ja pärast vastust
   peab sama luba olema kehtiv. `network.ts` küsib absoluutselt domeeninimelt
   A ja AAAA kirjed. Mõlema päringu tulemus peab selguma. Ühel aadressiperel
   tohib kirjeid puududa. Kui mõni kuni 32 vastusest on vigane, privaatne või
   välistatud vahemikus, ei alustata ühendust. IPv6 puhul lubatakse ainult
   ülevaadatud vahemikke. Uued jaotused vajavad reeglite ülevaatust.
4. `exchange.ts` ühendub ühe kontrollitud IP-aadressiga pordil 443. Algne
   domeen jääb HTTP Host-päisesse, TLS-i serverinimeks ja sertifikaadi
   kontrollimiseks. Päring on GET. Fragment jääb saatmata, tühi päringumärk
   säilib. Kasutaja küpsiseid, viitajat ega võtmeid ei lisata. Automaatset
   suunamist, uut katset, küpsiste säilitamist või alamressursside laadimist pole.
5. `policy.ts` kasutab sama reeglit nii etteantud vastuste kui ka iga uue
   Location-päise jaoks. Lubatud on kuni kolm sama päritoluga suunamist.
   Nime vahetus, korduv ressurss, HTTPS-ist väljumine, ebaselge päis või
   muu kui 301, 302, 303, 307 ja 308 peatab ahela. Iga järgmine aadress vajab
   eraldi kehtivat tulemust, mis viitab eelmisele kontrollile ja vastab täpselt
   lahendatud aadressile. Kui see puudub, peatub vaatlus enne uut DNS-päringut.
6. Lõppvastus peab olema 200 ja selgelt UTF-8 kodeeringuga text/html.
   Nõutud on pikkus või korrektne chunked-edastus. Kokkusurutud sisu,
   allalaadimised, HTTP Refresh, mitmetähenduslikud päised, katkestused või
   liiga suur vastus jäävad hindamata. `landing.ts` otsib staatiliselt näiteks
   meta-suunamist, skripte, raame, sündmusekäsitlejaid ning vorme. HTML-i ei
   käivitata, kuvata ega salvestata.
7. Väljastatakse ainult põhjus, suunamiste arv ning kaks keeldu
   `canNavigate: false` ja `publishable: false`. Ka lihtne leht vajab eraldi
   ülevaatust. Kontrollija ei käivita Web Riski ega otsusta inimese eest.

## Esialgsed tehnilised piirid

| Kontroll | Piir |
| --- | --- |
| Üks DNS-i lahendamine | 2 sekundit |
| Üks HTTPS-päring | 4 sekundit |
| Kogu töö koos loa lugemistega | 8 sekundit |
| Vastuse päised | 16 KiB, kuni 80 päist |
| Lõppvastuse HTML | 128 KiB |
| Ühekordse otselingiloa HTTPS-päringud | kuni 1 |
| Eraldi tõenditega suunamiste katse | kuni 4 HTTPS-päringut |

HTML-i piir rakendub sisule. See ei mõõda kogu võrguliiklust. Staatiline
kontroll võib märgistada ohutuid lehti ja jätta märkamata peidetud käitumise.
Näiteks võivad kasutajale kuvatav sisu ja serveri kontrollvastus erineda.
Skripti olemasolu üksi ei tõenda pahatahtlikkust. Selqiro ei kasuta kontrollija
saadud teksti ohutu HTML-ina ega anna seda automaatselt AI-le.

## Ühekordne luba algsele aadressile

Versioonis b18b799 lisandusid `directAuthority.ts` ja privaatne andmebaasikandidaat.
Üks kehtiv Web Riski algne kontroll võimaldab ühe töö. Väljastatud luba
kehtib kuni 60 sekundit ja lõpeb hiljemalt kontrolli aegumisel. Üldine
kümneminutiline piir jääb vaatluste ülempiiriks. Luba ei laiene järgmisele
aadressile. Kohalikus katses sai 12 samaaegsest taotlusest loa üks.
Eraldi testis peatas DNS-i ajal eemaldatud halduriõigus töö enne HTTPS-i.

## Vaatluslubade arvestus

Kontrollija saab tööd alustada alles pärast ühekordse loa ja kasutuskirje
kinnitamist samas tehingus. Reklaamija konto, salvestatud sihtlingi host ja
portaal jagavad sama arvestust. Igal tasemel kehtib korraga lühike sageduspiir
ja libisev 24 tunni mahupiir. Ühegi piiri täitumine ei käivita korduskatset.
Kasutuskirje säilib reklaami kustutamisel. 500 Web Riski päringu piir UTC päevas
on eraldi.

Täpsed katsepiirid, andmete säilimine ja kontrollid on kirjas failis
`supabase/releases/advertising-observation-v1/README.md`.

## Enne päris kasutust

Järgmine arendussamm on kontrollija eraldi käituskeskkonna kohalik katse.
Kontrollijat ei tohi panna portaali üldiste ligipääsudega protsessi.
Võrgupoliitika peab eraldi välistama sisevõrgud, platvormi teenused, metaandmed
ja volitamata väljumisteed. Lubatud liiklus vajab mahupiiri. Kontrollijal pole
vaja Supabase’i, Google’i, AI ega makseteenuse võtmeid.

Kohalikul väljastajal puudub ühendus päris teenusega. Töövahendaja peab
tuvastama halduri ja töötleja ning kinnitama tehingu enne töö üleandmist.
Väljastamise aja põhised piirid ei taga võrgupäringute täpset vahet.
Võrgukihis tuleb kontrollida tegelikku liiklust ja piirata selle mahtu.

Tundmatu suunamise aadressi turvaline üleandmine vajab eraldi tööd.
Praegune kontrollija peatub ja jätab aadressi tulemusse lisamata. Vajadusel
tuleb teha eraldi eelarvestatud ohukontroll enne järgmist ühendust. Kogu
ahela kontrollimiseks ei tohi algset ohuleiuta tulemust teisele URL-ile laiendada.
Enne püsivat tulemuse salvestamist tuleb uuesti kontrollida versiooni ja luba.
Enne tegelikku kasutamist tuleb täiendada privaatsusteavet.

## Kontrollimise ulatus

`node --test tests/advertising-destination/*.test.cjs` käivitas 44 testi.
Kohalik HTTPS-server kasutas juhuslikku porti ja ajutist testisertifikaati.
Ainult testis asendati aadressi lahendamine kohaliku ühendusega ja usaldati
ajutist sertifikaati. Kontrolliti ka vigast hostinime, tundmatut sertifikaati,
loast ilmajäämist, ülemäärast vastust ja pooleli jäänud ühendust. Ahela testis
peatus esimene töö tõendita suunamisel. Eraldi tõenditega töö jõudis teise
leheni, tuvastas meta-suunamise ja ei teinud kolmandat päringut.

Uue arvestuse katsed kasutasid ajutist PostgreSQL-i ja matkitud võrku.
Need ei tõenda tootmiskeskkonna võrgueraldust ega päris reklaami ohutust. Seotud reeglid on kirjas failis
`docs/architecture/advertising-destination-20261224.md`.

## Tehnilised allikad

- [OWASP-i juhend serveripoolsete päringute piiramiseks](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- [IANA IPv4 erivahemikud](https://www.iana.org/assignments/iana-ipv4-special-registry/)
- [IANA IPv6 erivahemikud](https://www.iana.org/assignments/iana-ipv6-special-registry/)
- [IANA IPv6 unicast-jaotused](https://www.iana.org/assignments/ipv6-unicast-address-assignments/)
- [Microsofti platvormiaadress](https://learn.microsoft.com/en-us/azure/virtual-network/what-is-ip-address-168-63-129-16)
- [Node.js HTTPS](https://nodejs.org/api/https.html) ja [TLS](https://nodejs.org/api/tls.html)
