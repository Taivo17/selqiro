# Reklaami sihtaadress ja ümbersuunamised

24.12.2026 · Esimene etapp

## Salvestatud aadress

`reviewDestinationTarget` on brauseri ja serveri ühine kontroll enne sihtaadressi
edasist kasutamist. Sobiva aadressi puhul jääb alles täpne salvestatud kirjapilt.
Seda kasutab ka Web Riski päring. Kahtlast osa ei lõigata aadressist välja.
Muudatuse teeb reklaamija.

- Sobib HTTPS ja avaliku domeeni kujuga nimi. Selgelt märgitud port 443 sobib.
  IP-aadressid, kohalikud nimed, kasutajatunnus aadressis, tühi host ning
  varjatud juhtmärgid peatavad kontrolli. Vormi eelvaade kasutab edasi ühist
  nime ja aadressi normaliseerijat.
- Kontroll otsib paroolide, seansside ja pääsuvõtmete levinud parameetreid
  ka fragmendist. Parameetrisse peidetud teist absoluutset aadressi ei lubata.
  Ebamäärane topeltkodeering
  peatab kontrolli. Näiteks ka avalik kampaaniakood parameetris `code` võib
  vajada teistsugust puhast avalikku linki. Tundmatut saladust ei pruugi
  vormingu järgi ära tunda.
- Vormi poolik salvestus säilib. Vigane sihtlink peatab ülevaatusele
  saatmise nii vormis kui ka serveris. Vana ülevaatuse uuesti kontrollimisel
  kaitseb sama reegel serveris Google’ile või reklaami analüüsiteenusele
  saadetavat sihtlinki. Varasema ülevaatuse käsitsi kontrolli broneering
  võib selleks hetkeks juba olemas olla ja jääb arvesse.
- Olemasolev Web Risk Lookup hindab ainult esitatud aadressi. Ümbersuunatud
  aadressidele ei laiene esimese päringu tulemus ega käivitu uusi päringuid.

## Serveri otsustusreeglid

`assessAdDestination` hindab ette antud HTTP-vastuste jada. Praegu on see
eraldi testitav serverimoodul. See ei tee võrgu- ega DNS-päringuid. Tulemuses
on ainult põhjuse kood, ümbersuunamiste arv ning alati `publishable: false`
ja `canNavigate: false`. Läbitud vormikontroll ei ava linki.

1. Server peab andma üle õigustega kontrollitud salvestatud aadressi, ülevaatuse
   ja mustandi versiooni, viimase sellele kuuluva Web Riski tulemuse ja aja.
   Kontrolli identifikaator seob HTTP-vaatluse selle tulemusega. Brauserilt ega
   reklaamijalt vaatlust vastu võtta ei tohi.
2. Vaatlus algab täpselt samast salvestatud aadressist ja peab olema tehtud
   pärast lingikontrolli lõppu. Vaatlus aegub kümne minutiga või varem, kui
   lingikontroll aegub. Aegumine üksi ei alusta tööd.
3. Esimene konservatiivne piir on kolm suunamist. Sobivad HTTP 301, 302,
   303, 307 ja 308 ning üks üheselt loetav `Location`. Suhteline aadress
   lahendatakse eelmise aadressi suhtes. Hostivahetus peatab hindamise ka
   `www` lisamisel. Sama ressursi juurde naasmine peatab ahela ka siis, kui
   muutub üksnes fragment. Lõppvastuseks oodatakse HTTP 200.
4. Suunamistega ahel vajab iga uue aadressi täiendavat ohukontrolli.
   Otsene vastus jääb ootama sihtlehe sisu ülevaatust. Server tagastab
   põhjuse ilma aadresside ja päiste sisuta.

## Edasine töö

Päris lehe vaatlus vajab eraldatud ühenduskeskkonda. Avaliku nime kuju ei
tõesta, kuhu domeen osutab. Enne iga ühendust tuleb kontrollida kõiki saadud
IP-aadresse, piirata ühendus kontrollitud avaliku aadressiga ja kinnitada TLS-i
hostinimi. Automaatne suunamiste järgimine peab olema väljas. Järgmisele
aadressile mineku luba tuleb kontrollida enne järgmist ühendust. Kogu ahela
hilisem kontroll üksi seda ei asenda.

Vaatlusega ei tohi kaasa minna kasutaja küpsised ega Selqiro võtmed. Vajalikud
on ajapiir, andmemahu piir, üheselt eristatud päised ja väljamineva liikluse
piirangud. HTML-i või JavaScripti tekitatud suunamisi praegune moodul ei tuvasta.
Sisu vastavus, eraldi otsus avaldamiseks ja kampaania ajal toimuv kontroll
jäävad omaette tööks.

## Kontroll

`node --test tests/advertising-destination/policy.test.cjs` kasutab sünteetilisi
vastuseid. Ükski test ei ava reklaami sihtlehte.

- [HTTP Location ja suhtelised viited, RFC 9110 § 10.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.2)
- [OWASP-i juhend serveripoolsete päringute piiramiseks](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP-i juhend ümbersuunamiste kontrolliks](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html)
