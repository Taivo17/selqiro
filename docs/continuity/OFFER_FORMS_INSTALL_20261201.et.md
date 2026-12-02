# PAKKUMISED-UX-1 — kuulutuste, teenuste ja töö vormide parandused

01.12.2026 Europe/Tallinn. Paigaldatud lähtealus on
`8ff620783c73a57d48eb9631282a2d00c140b605`. ASUKOHT-2 jätku raport kinnitab
edukat paigaldust ja kasutaja pilt sama versiooni Ready / Production olekut.
See uus paranduste pakett ei ole veel kasutaja Maci ega tootmisse paigaldatud.

## Mis selle parandusega muutub

| Kasutuskoht | Uus käitumine |
| --- | --- |
| Uue tavakuulutuse valuuta | Sinu selgesõnaline valuutavalik jääb selles brauseris sama konto ja aktiivse profiili järgmiste uute kuulutuste algvalikuks. Uus valik asendab eelmise. |
| Kuulutuste, teenuste ja töö avalik otsing | Alguses loetakse kuni 30 kirjet. Umbes 25. kaardini kerides algab järgmise 30 laadimine ja tulemused lisanduvad seniste alla. Vajadusel on ka „Laadi rohkem” ja tõrke korral kordusnupp. |
| Kuulutuse lisaväljad | Muutmisvaates on eraldi „Lisaväljad ja asukoht” jaotis. Kategooria lisavälju saab muuta. Avaliku vaate „Näita rohkem” kuvab kõik sisestatud avaldamiseks lubatud detailid; varasem 12 rea piir eemaldatakse. |
| Kuulutuse asukoht | Samas muutmisjaotises saab näha ja muuta selle kuulutuse salvestatud kohta. Profiili põhiasukoht sellest ei muutu. |
| Teenuse lisamine ja taastamine | Poolelioleva salvestuse selgitus ja jätkamisnupud asuvad lukustatud väljade ees. Kinnitatud salvestamise järel ebaõnnestunud andmete lugemine annab täpse teate ning võimaluse kontrollida salvestatud tulemust. |
| Töövormi ja profiili algkoha laadimine | Ajutise lugemisvea korral tehakse piiratud kordus. Teenuse ja töö algkoha tavapärase laadimistõrke järel saab puutumata vormis valida „Laadi profiili asukoht uuesti”. Käsitsi valitud kohta hilinenud vastusega ei asendata. |

Valuuta eelistus on brauseripõhine: teise seadmesse või brauserisse see eraldi
üle ei kandu ning brauseri saidiandmete kustutamisel kaob. Taastatud mustandi
oma valuuta ja juba salvestatud kuulutuse hind on eelistusest ülimuslikud.

Asukoha algvalik jääb senise kokkuleppe järgi **profiili põhiasukohaks**.
Näiteks Paide profiiliga Mersu kuulutuse võib muuta Esnaks. Järgmine täiesti
uus kuulutus alustab Paidest. Teenuse ja töö uus mustand kasutavad samal
põhimõttel oma aktiivse profiili kohta. Eelmise pakkumise asukohta ei salvestata
profiili uueks põhiasukohaks. Ettevõtte täpne tänava-aadress on profiili eraldi
teadlik avalik valik; pakkumise algkohta kopeerub linn või piirkond.

## Üks paigalduskäsk

Kasuta alles pärast kontrollide lõpetamist väljastatud uut paketti
`selqiro-pakkumiste-parandused-20261201.zip`. Paki see Downloads-kausta nii,
et tekib kaust `selqiro-pakkumiste-parandused-20261201`, ja käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pakkumiste-parandused-20261201/uuenda.py" --publish
```

Uuendaja kontrollib täpset 8ff6207 lähtealust, tegelikku tööpuud ja indexit,
kaug-Giti seisu, muutmata sõltuvusi ning varasema paigalduse täpseid raporteid.
Uue muudatuse sihitud testidele ja üleandmise kooskõlale järgneb värske build.
Kuulutuse lisaväljade/asukoha muutmise uus SQL läbib range eelseisukontrolli,
ühe tehingu, pärast-COMMIT kinnituse ja sõltumatu järelkontrolli. Alles seejärel
tehakse commit/push. Kavandatud commit’i pealkiri on **Fix offer editing,
remembered currency and progressive search loading**.

Uuel käigul on oma privaatne päevik ja uus raportinimi. Lõpus ilmub:

```text
SAADA SEE FAIL: <selle käigu uue JSON-raporti täpne tee>
```

Finder valib selle täpse faili. Saada sama raport ka peatumisel. Kui raportit
ei loodud, saada `PEATATUD`-rida. Raportikoopia ebaõnnestumise korral kuvatakse
kontrollitud originaali tee; Finderi tõrge ei muuda paigalduse tulemust.

Vanu uuendajaid, ASUKOHT-2 diagnostikat ega `jatka.py` käsku ei korrata. Säilita
varasemad paketid ja raportid. Kui uus käik peatub, ära kasuta korduskäivitust
vea parandamiseks enne sama raporti kontrollimist. Kadunud SQL-i lõppkinnitus
ei anna luba andmebaasi kirjutust korrata. Ebaselge avaldamistulemuse korral
kasuta vormi salvestatud tulemuse kontrolli.

## Vastuvõtt pärast sama commit’i Ready / Production olekut

1. **Valuuta.** Ava uue tavakuulutuse vorm ja vali näiteks EUR. Ava järgmine
   uus mustand sama profiiliga: algvalik peab olema EUR. Vali seal teine
   valuuta ja kontrolli järgmist uut mustandit. Varem alustatud mustandi või
   olemasoleva kuulutuse oma valuuta peab säilima. Teine profiil ei tohi saada
   esimese profiili eelistust.
2. **Kerimine.** Kontrolli kuulutuste, teenuste ja töö avalikku otsingut.
   Kui filtreeritud tulemusi on üle 30, peavad järgmised tulemused lisanduma
   enne esimese 30 lõppu. Filtri vahetus alustab uut tulemustikku; vana
   päringu hilinenud vastus ei tohi uue filtri alla ilmuda. Üksikvaatest
   tagasi tulles kontrolli ka naasmist senisesse otsingusse. Kui päris
   sobivaid tulemusi on alla 30, on lõpetatud lühike nimekiri õige tulemus;
   kontrolliks ei ole vaja uusi näidiskuulutusi avaldada.
3. **Mersu lisaväljad.** Ava olemasoleva kuulutuse muutmisvaade. Jaotises
   „Lisaväljad ja asukoht” peavad olema selle kategooria väljad koos
   salvestatud väärtustega. Muuda mõnda soovitud välja ja kasuta selle
   jaotise nuppu „Salvesta lisaväljad ja asukoht”. Ava avalik vaade ning
   „Näita rohkem”; kontrolli kõiki avalikke sisestatud detaile. Pealkirja
   ja hinna senine salvestusnupp kuulub nende oma jaotisse.
4. **Mersu asukoht.** Muutmisvorm peab näitama kuulutuse salvestatud Esnat,
   kui see on endiselt kuulutuse koht. Vali soovitud uus linn/piirkond
   pakutud loetelust ja salvesta sama jaotise nupuga. Kontrolli avalikku
   kuulutust, seejärel profiili põhiasukohta ja järgmise uue mustandi
   eeltäidet. Need on eraldi väärtused.
5. **Teenuse vormid.** Ava vorm nii Milline Vedu kui ka Taivo Garaaz
   olemasoleva profiili all. Uue puhta vormi väljad peavad olema kasutatavad.
   Kui varasem salvestus on veel kontrollimata, peab põhjus ja jätkamise
   tegevus olema enne välju nähtav. Juba avalikus otsingus oleva teenuse
   puhul kasuta esmalt „Kontrolli salvestatud tulemust”; ära avalda seda
   lugemisvea pärast uuesti. Kontrolli ka teenuse muutmisvaate laadimist.
6. **Töövorm ja algkoht.** Ava uue tööpakkumise leht tavapärase lehesisese
   lingiga ning kontrolli, et vorm avaneb ilma brauseri refresh’ita. Kui
   profiili koha lugemine ajutiselt ebaõnnestub, proovi puutumata vormis
   „Laadi profiili asukoht uuesti”. Kui oled koha juba käsitsi valinud või
   tühjendanud, peab see valik säilima. Sama algkoha käsitlus kehtib
   teenuse vormis.

Teenuse või töö uue veateate korral on kasulik selle täpne tekst ja aktiivne
profiil. Ekraanipiltidest üksi ei saa kinnitada, milline serveri- või
võrguvastus algse laadimise katkestas.

## Ettevalmistuse tõendipiir

Teenuse/töö taastumise 87 kontrolli ning kerimisotsingu 160 sihitud kontrolli
läbisid eraldatud keskkonnas. Need on eri alamkomplektid, mitte lõpliku
koondkatse arv. Kontod ja välised päringud olid sünteetilised.

Lõplik ühine komplekt läbis **802/802 rakendustesti** (39 faili, 0 ebaõnnestunud, vahele jäetud või katkestatud testi). PostgreSQL 17.6 kontrollides läbis **12/12 käitumisjuhtu ja 12/12 paigaldusümbrise juhtu**; sõltumatu SQL-kinnituse parseri ülevaatus läbis 22/22 juhtu. Uuendaja isoleeritud guard-komplekt läbis **33/33 kontrolli**.

Lõplik Next.js 16.4.6 build lõpetas koodiga 0 ja sisaldab 14 nõutud route’i. Paketi `proof/app/gates.json` seob täpsed testikäsud, logid ja 2127 rakenduse/testi/SQL/config-faili räsi: enne ja pärast lõplikku koondkäiku olid sisendid samad. Dokumentatsioon finaliseeriti tulemuste järgi eraldi. Paketi kausta ja ZIP-i tervikluse tulemus esitatakse väljastamise kontrolliraportis.

Native katsete kohalik fixture ei esinda kogu hosted-andmebaasi. Muutmata tarnitav eelseisupäring lükkab selle puuduliku fixture’i tagasi; edukates ümbrisejuhtudes asendati ainult eelseisu projektsioon mälus. Uut SQL-i tootmises ei käivitatud.

Uute brauserifixture’ide käivitamine on selles keskkonnas blokeeritud:
Chromiumi käivitatav fail puudub ja ametlik allalaadimine peatus 403-ga.
Teenuse/töö fixture’i bundle kompileerus, kuid uusi brauseri kasutusjuhte
läbiti **0**. Päris kontode, Geoapify ega paigaldatud versiooni toimimist
sellest ei järeldata. Uus Maci raport, sama commit’i Ready / Production ja
ülal kirjeldatud päris kasutuskontroll on eraldi vastuvõtutõendid.

Autoriteetne seis: `CURRENT_STATE.json`, sellest genereeritud
`docs/99_V2_HANDOFF_NEXT_CHAT.md`. Arhitektuur ja täpsemad piirid:
`docs/architecture/offer-forms-ux-20261201.md`. ASUKOHT-3/4 ja konto
kustutamise tervik jäävad oma järjekorda.
