# Reklaami sihtlingi kontroll ja Google Web Riski päringud

24.12.2026 · Europe/Tallinn · rakenduse versioon `33703174114fd1538df1f6568942acddc037e697`

## Kasutaja katse 22. detsembril

| Kell | Mida kuvatõmmis kinnitas |
| --- | --- |
| 22.06 | Google Cloud näitas projekti juures seotud arvelduskontot. |
| 22.09 | Reklaami hilisema versiooni kontrolli saatmise ja sihtlingi tulemuse kellaaeg. |
| 22.10 | Ülevaataja nägi valmis reklaampildi arvuti- ja telefonivaadet, vastavalt 5:1 ja 2:1, ning tulemust „Teadaolevaid ohte ei leitud.“ |
| 22.11 | Pärast sisu heakskiitu oli näha sama tulemuse kellaaeg 22.09. Eelvaade oli avaldamata. |

See kinnitab, et kontroll töötas vähemalt ühe tegeliku reklaami puhul. Kahel
pildil sama kellaaeg ei mõõda Google’i päringute arvu. Varasema HTTP 403
täpset põhjust ei saa tagantjärele nende piltide järgi tõestada. Uus test
kasutas valmis reklaampilti. Varasema „Pilt ja tekst“ sobituse võrdlus
jääb sobiva järgmise katse juurde. Heakskiidetud reklaami pole vaja muuta.

## Millal läheb päring Google’ile?

- Uue salvestatud versiooni esmakordne kontrolli saatmine võib algatada ühe
  kontrolli. Sama toimingu kordus ja sisu heakskiit seda uuesti ei algata.
- Avamine ja „Värskenda tulemust“ loevad Selqiro andmeid. Aegumine muudab
  kuvatavat olekut. Taustal perioodilist kontrolli pole.
- „Kontrolli uuesti“ küsib serverilt luba. Korduv toimingutunnus ei anna uut
  luba. Sama täpse aadressi ja reeglistiku kaks broneeringut peavad olema
  vähemalt 60 sekundi kaugusel. See ooteaeg ei ole korduskäsk.
- Sama ülevaatuse muutumatu versioon kasutab ohuleiuta tulemust ühe tunni
  jooksul algsest kontrollist. Teine reklaam sama aadressiga võib saada uue
  loa pärast ooteaega. Ohuleid kehtib sama aadressi puhul üle versioonide
  Google’i määratud aegumiseni. Erinev aadressi kirjapilt võib saada oma võtme.
- Üks Lookup päring sisaldab kolme ohuliiki. HTTP vea korral ei korda
  teenus päringut ise. Järjestikuste teenusevigade puhul pikeneb ühine
  ooteaeg ühest minutist kuni tunnini. Ka ebaõnnestunud katsed jäävad arvesse.

## Kontrollitud piirid

Toimingu algatanud kasutajakonto saab UTC kalendripäevas kuni 20 ja kogu
seda andmebaasi kasutav portaal kuni 500 välispäringu broneeringut.
Kõigi kirjete, sealhulgas vahemälust antud vastuste piirid on vastavalt
100 ja 2000. Vahemälu kasutamine ei võta uut Google’i päringu kohta.

31 täispika UTC päeva näide annab 500 × 31 = 15 500 broneeringut. [Google’i
hinnakirja](https://cloud.google.com/web-risk/pricing) järgi on ainult
Lookup API kasutamisel konto esimesed 100 000 päringut kuus tasuta, seejärel
maksab 1000 päringut 0,50 USA dollarit. Sama konto muu kasutus võib vaba
mahtu vähendada. Update API meetodi `threatLists.computeDiff` kasutamisel
muutub hinnastus. Rakenduse arvestusest ei saa järeldada Google’i arvet.

## Kohalikud katsed 24. detsembril

Kontrollitav kood pärineb ülal märgitud commit’ist. Võrgupäringud olid
asendatud testivastustega. Google’i, Verceli ega Supabase saladusi ei kasutatud.

- 40/40 läbisid failides `tests/advertising-link-safety/{client,protocol,provider}.test.cjs`.
- Kliendis 1000 järjestikust värskendamist andsid 0 kontrollikäsku.
  1000 klõpsu poolelioleva päringu ajal andsid kokku ühe käsu. Vastuse
  kaotamisel järgnes üks lugemine. Üks uus saatmine ja 1000 sama saatmise
  kordust käivitasid ühe taustatöö. Simuleeritud 403 korral tehti üks katse.
- Eraldatud PostgreSQL 17.6 katses kasutati `advertising-link-safety-v1`
  nelja lähtefaili ja `advertising-review-hardening-v1/00_terminal_conflicts.sql`
  kolme kehtivat lingikontrolli funktsiooni. Seotud kontod, õigused, mustandid
  ja ülevaatused olid lihtsustatud katseandmed. Kellaaegu nihutati katsebaasis.

| Andmebaasi katse | Tulemus |
| --- | --- |
| 1000 taotlust eri tunnustega samale versioonile, kuni 12 ühendust korraga | 1 uus luba ja 999 viidet olemasolevale tööle |
| Sama toimingutunnuse 1000 kordust | 0 uut luba |
| 1000 uut taotlust kehtiva ohuleiuta tulemuse korral | 99 vastust vahemälust ja 901 piirangut, 0 uut luba |
| Aegunud tulemuse 1000 lugemist | 0 uut luba, eraldi algatatud kontroll sai loa |
| Teine ülevaatus sama aadressiga | Kohe piiratud, 61 sekundi järel lubatud. Kehtiva ohuleiu korral kasutati olemasolevat hoiatust. |
| 24 konto 21. katse pärast 20 katkestatud tööd konto kohta | Kõik 24 peatati |
| 499 broneeringut ja 12 konkureerivat taotlust | 1 uus luba, 11 piirangut |
| Broneering 1 ms enne UTC päeva algust | Seda ei arvestatud uue päeva sisse |
| Aegunud ülevaatuse versioon | PT409, 0 uut tööd |

## Edasine soovitus

Praegune arvestus loeb allesolevaid töid. Katsebaasis kustutas ülevaatuse
rea füüsiline eemaldamine ka seotud tööd (`ON DELETE CASCADE`). Tavaline
mustandi eemaldamine salvestab tühistava versiooni. Katsest ei järeldu, et
kasutaja saaks portaalis päevapiiri lähtestada.

Soovitus on hoida portaali välispäringute päevane koguarv eraldi, ilma URL-i
või isikuandmeteta. Uue välispäringu luba ja koguarvu suurendamine peavad
õnnestuma ühes tehingus. Üleminekul tuleb arvestada sama päeva varasemaid
broneeringuid. Vahemälu, kordus ja tagasipööratud tehing ei tohi loendurit
suurendada. Kustutamine ei tohi kohta tagasi anda. See täiendus on kavand.

Kontroll puudutab ainult sisestatud aadressi tuntud ohte. Sihtlehe sisu,
ümbersuunamised ning avaldamise ja linkide avamise reeglid jäävad eraldi tööks.
