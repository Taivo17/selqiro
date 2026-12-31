# Turvalüüsi sõltumatu võrgumõõtja katse

## Mõõtmisharu tööloata ehitus

Tööloata eelkontroll käivitub käsuga
`bash tests/advertising-observation/gateway-measure/container.sh --layers-only`.
Puuduv või tundmatu argument ning päritud tööloatõend peatavad käsu enne Dockeri
kasutamist. Selles etapis ei käivitata lüüsi, andmebaasi ega veebikatseid.

1. Senised eraldiseisvad testid ja ehituse sisendite kontroll peavad õnnestuma.
   Kinnitatud alustõmmise ja sõltuvuste hankimiseks on vaja võrku.
2. Võrguta prooviehitus mõõdab Dockeri salvestusviisi. Masina andmed,
   kogu neljakihilise proovi räsi ja üksiktulemused peavad vastama samale
   [varem mõõdetud variandile](https://github.com/Taivo17/selqiro/actions/runs/53001211667).
   Tuntud sobimatu tulemus `blocked_native` lõpetab töö enne Selqiro ehitamist.
   Puuduv, tundmatu või vastuoluline näit lõpetab töö veaga.
3. Sobival masinal tehakse kaks vahemäluta ehitust. Mõlemad peavad eraldi
   vastama muutmata 20 kihi loendile ja läbima viis keelukontrolli.
   Tõmmiste tunnused ning tegelike kihiräside ahelad peavad olema erinevad.
   Mõõtmistulemuste järjestust ja täielikkust kontrollitakse enne ajutiste
   failide eemaldamist. Alles seejärel väljastatakse ehituse tulemus.
4. GitHubi koondkontroll nõuab nelja tulemust ja vähemalt kahte sobivat
   masinat. Tööloata ehituse õnnestumine ei anna ühelegi tõmmisele tööluba.
   Uue ehituskeskkonna korral tuleb selle sobivust esmalt eraldi tõendada.

## Kontrollitud tõmmise sidumine käivitusega

GitHubis käivitub mõõtmine alles pärast nelja masina koondkontrolli.
Käsk `bash tests/advertising-observation/gateway-measure/container.sh --measure`
teeb mõõtmismasinal oma värske eelkontrolli. Teise masina tulemus, varasema
jooksu fail ega käsurealt antud tõmmis ei saa asendada selle jooksu tõendit.

Kontrollija loeb oma alamprotsessi väljundit otse torust. Ta kontrollib ka
ehituskausta eemaldamist ning võrdleb teise ehituse tunnusefailist loetud
väärtust sama ehituse kontrollitud tunnusega. Enne esimest katsekonteinerit
peab sama kontroll keelduma nii puuduva tõendi kui ka esimese tõmmise
puhul, kuigi ka see vastab kinnitatud loendile. Kummagi veaproovi ajal
ei tohi käivituda isegi salvestuskatse.

Seejärel loetakse valitud tõmmise kõik kihid uuesti üle ja võrreldakse
teise ehituse tegelikku kihiräside ahelat. Docker saab ainult täpse kohaliku
tunnuse. Puuduva tõmmise allalaadimine loomise ajal on keelatud.
Kõik 44 põhikatset töötavad ilma välisvõrguta sünteetiliste andmetega.
Ebaõnnestunud mõõtmist automaatselt ei korrata.

## A2. Tõmmis ja õigused enne tööloa andmist

Võrdlusalus on eraldi tööloata ehitustest kinnitatud `image_catalog.json`.
Kaks ehitust andsid samad 20 kihi sisuräsid, 39 086 kihikirjet, 466 Debiani
paketti ja 15 testirakenduse npm-paketti. `image_gate.py` nõuab kataloogi
täpset räsi. Katse ei uuenda võrdlusalust. Tarkvaramuudatus vajab enne
järgmist katseseeriat uut eraldi ülevaatust.

1. Enne ja pärast ehitust peavad ehitussisendid koos failirežiimidega klappima.
   Üheksa juurde paigaldatava Debiani paketi versioon on lukustatud.
   Paketipaigalduse /tmp on eraldi ajutine mäluketas. Sinna kirjutamine
   ei tohi lisada kihile uut kõigile kirjutatavat kataloogikirjet.
2. Enne esimese konteineri käivitamist loeb väline kontrollija Dockerist
   täpse tõmmise salvestise. Ta võrdleb seadistust, ehitusajalugu, 8 aluskihi
   tunnuseid, kõigi 20 kihi järjekorda ja lahtipakitud baitide räsi
   vastava ehituse DiffID-ga. Kihtide kirjete võrdlus hõlmab ka hiljem
   asendatud faile, linke, sisu, omanikku, rühma, õigusi ja laiendatud atribuute.
   Ehituste vahel jäetakse kõrvale ajatempleid ning lukustatud katsekontode
   paroolimuudatuse päeva number. Lisakihtides peatab katse ka uus setuid,
   setgid, faili eriõigus või kõigile kirjutatav fail või kataloog.
3. Alustõmmise 14 eriõigustega ja kolm kõigile kirjutatavat kirjet on
   kihiräsidega fikseeritud. Kaks võtmevormingule vastavat lõiku asuvad
   GnuTLS-i jagatud ja staatilises teegis. npm-i enda seadistusfail on tühi.
   Kõik kolm vastet peavad ühtima kihi, tee, tüübi ja täpse räsiga.
   Neid erandeid ei laiendata muudele failidele.
4. Enne käivitamist kontrollitakse iga konteineri tegelikku Docker-seadistust.
   Eraldi lühiajaline seadistaja saab ainult NET_ADMIN-i ja sõltumatu mõõtja
   ainult NET_RAW. Põhikonteineris on õiguste lisamine keelatud, juurketas
   kirjutuskaitstud ja võrk isoleeritud. Enne tööluba kontrollib eraldi
   lugeja nelja põhiprotsessi algusaega, kasutajat, rühmi, viit õiguste
   maski, uute õiguste keeldu ja süsteemikutsete filtri olemasolu.
5. Viis veaproovi muudavad mõõtja päris kihikirjete privaatseid koopiaid.
   Puuduv, muutunud või lisandunud fail, muudetud õigused ja hilisema
   kihiga varjatud erinevus peavad peatuma õige kihi juures. Eraldi eluskatses
   eemaldatakse pärast nelja protsessi lukustumist tõmmise kontrolltõend.
   Tööloa, tööpakettide, ühenduste ja päringute loendurid peavad jääma nulli.
   Enne ja pärast kontrollitakse sõltumatut mõõtjat, seejärel koristust.

Usalduspiir hõlmab üle vaadatud katsekoodi, kataloogi, Dockerit ja
GitHubi käivitusmasinat. Sisemine kontrolltõend seob sama tõmmise ühe
jooksuga. See ei ole sõltumatu allkiri. Kontroll hõlmab käivitatava tõmmise
kõiki kihte. Ehitaja eraldi vahemälu, masina kogu tarkvara, pakettide
turvanõrkuste audit ning pilve õigused jäävad sellest välja.

### Pärandatud failid ja ühendused

Enne rolli loomist lubab `watch` endal ainult kolme eraldi toru. Pärast
veavoo suunamist seadmesse `/dev/null` kontrollib vaatleja peatatud rolli
ja tema ühte tegelikku alamprotsessi enne kummagi esimest jätkamist.
Kontroll hõlmab kõiki avatud deskriptoreid, ka neid, mis alles programmi
vahetusel sulguksid. Sisend ja väljund peavad vastama vaatleja samadele
torudele. Lisafail, sokkel, puuduv kirje või lugemisviga lõpetab vaatluse.

Alamprotsess peab saama keeldu tähistava `EACCES` tulemuse võtme, andmekausta
ja `PG_VERSION` avamisel ning andmebaasi kohaliku sokli kirjutusõiguse
kontrollimisel. Põhiprotsess kontrollib ka tegeliku kohaliku ühenduse keeldu.
Katse ei loe võtme ega andmebaasi sisu. Rollide omavahelised kanalid luuakse
alles pärast alamprotsessi lõppu. Hiljem lubatakse ainult sama avatud failide
tabelit jagavaid lõimi.

Enne mõlemat loa andmise teed loeb `inheritance.py` nelja vaatleja jäljed
uuesti. Iga rolli ja alamprotsessi tõend peab sobima algusaja, juhtgrupi,
võrguruumi ja senise sündmuste järjekorraga. Vastuolu peatab töö enne
kinnitust ja loasõnumit. Varasem korras tulemus ei asenda puuduvat lugemist.

Eraldi võrdlusproovides pärib iga katsekonto alamprotsess kord tavalise
kahjutu faili ja kord kohaliku sokli. Sama kontrollija peab need mõlemad
tuvastama ning lubatud algseisu ära tundma. Kahes nelja rolliga veakatses
eemaldatakse värske jälje koopiast üks alamprotsessi tõend või muudetakse
ühe põhiprotsessi tulemust. Algjälgi kasutatakse sulgumise kontrolliks.
`INHERIT_LIVE` eeldab mõlemal korral null tööluba, tööpaketti ja päringut,
mõõtja eel- ja järelkontrolli ning koristust. Need proovid hõlmavad ainult
selle välisvõrguta katse fikseeritud protsessipuud.

## A3. Võrgureeglid ja marsruudid enne tööluba

Põhikonteineris on ainus liides lo. IPv4 ja IPv6 edastus on välja lülitatud.
IPv4 marsruuditabelis on neli kohalikku kirjet, sealhulgas ainult selles
võrguruumis kasutatav katseaadress. IPv6 ainus marsruut on ::1. Ühegi
tabeli kaudu ei ole lubatud välisteed. Seitse IPv4 ja neli IPv6 reeglit
peavad vastama täpselt kinnitatud järjekorrale, sihtidele ja kasutajatele.

- Ajutine seadistaja kontrollib IPv4 luba kohalikule avajale ja eraldi
  kontrollprotsessile. Ta keelab nelja rolli ja kontrollprotsessi IPv6
  marsruudivaliku isegi kohaliku aadressi korral. Enne keelukatseid
  peab eraldi kasutaja saama samale kohalikule aadressile marsruudi.
  Marsruudi küsimine tuumalt ei saada veebipäringut.
- Enne seadistaja eemaldamist peab kogu nftablesi tabelite loend olema
  tõendatult tühi. Mõlema protokolli vanade filtritabelite register peab
  olema tühi või mooduli puudumine eraldi kinnitatud. Kontroll eeldab
  lühiajalise seadistaja olemasolevat NET_ADMIN õigust. Rollid ja hilisem
  lugeja seda õigust ei saa. Aktiivse töö ajal filtritabeleid ei loeta.
- Pärast seadistaja eemaldamist ja enne katsevõtmeid ning baasi loetakse
  aadressid, edastus, mõlema protokolli reeglid ning kõigi tabelite
  marsruudid. Sama tehakse uuesti enne kummagi tööloa saatmist (G ja H).
  Mõlemad lugemised peavad kuuluma samale konteinerile ja võrguruumile.
  Teist lugemist võrreldakse ka rollide sõltumatu jälgija andmetega.
- Kuus veaproovi muudavad ühe värske lugemise privaatset koopiat vahetult
  enne tööluba. Mõlema protokolli korral proovitakse välisteed, lubamatut
  kõrgema prioriteediga reeglit ja puuduvat reegliloendit. Mõõtja,
  näidisserver ja nelja rolli lõpetamine peavad kinnitama null tööluba,
  tööpaketti, ühendust ja päringut. Kõik proovid nõuavad alg- ja
  lõppkontrolli, logide kontrolli ja koristust. Katsevõrku ei lisata
  veaproovide jaoks ühtki uut liidest ega marsruuti.

A2 kogemuse põhjal on ka kompilaatori ajutised failid ehituse ajal
mälukettal. Kihiräsid ei muutu. Jooks nõuab nii A2, A3 kui ka kogu
katsekomplekti lõpetamise tõendit. Konteineri kontroll ei tõenda
pilvemasina tulemüüri, teenusepakkuja võrgureegleid ega püsivat seiret.

## Katseharu, tõendid ja Verceli eelvaated

GitHub Actions käivitab töö `Offline gateway meter` iga kord, kui saadad
muudatusi harusse `work/reklaami-turvaluusi-mootmine-20261228`.
Hoia koondid eraldi tõendiharul,
sest katse kontrollib lubatud failide piire. Uue katseharu nimi üksi ei
käivita seda töövoogu.

Selqiro Verceli projekt jätab automaatse eelvaate ehitamata järgmiste
harunimede puhul. Kuupäev on kaheksakohaline ja teema koosneb väikestest
ladina tähtedest, numbritest ning sidekriipsudest.

- Katsete jaoks kasuta `work/reklaami-turvaluusi-katse-YYYYMMDD`. Reegel
  hõlmab ka seniseid nimesid, kus sõna `katse` asemel on `mootmine`,
  `eraldus`, `kaivitus`, `konteiner`, `koostoo` või `pilvevalmidus`.
- Tõendite jaoks kasuta `work/reklaami-turvaluusi-<teema>-toend-YYYYMMDD`.

Hoia portaali muudatused eraldi arendusharul. Verceli projektiseade
`Ignored Build Step` kontrollib ainult keskkonda `preview`. Muu haru,
puuduv harunimi või muu keskkond lubab ehitamist. Oodatud tulemus on
Vercelis `Canceled` ja mõõtmisharu puhul GitHubis edukas konteinerikatse.
Tühistatud ehitus läheb Verceli käivituskvoodi arvestusse.

## Järelkontrolli veateated

Järelkontrolli tõrke korral ilmub näiteks
`LOG_STOP case=review_abort check=early report_withheld=1`.
`case` on üks neljast katse nimest. `review_confirmed` ja `review_abort`
kontrollivad kadunud kinnituse vastust pärast salvestust ja enne salvestust.
`review_threat` ning `review_failure` kontrollivad ohtu ja kontrolliteenuse viga.
Veateade kirjeldab katse etappi. Selle põhjal ei saa omistada viga kasutajale.

| `check` | Ebaõnnestunud kontroll |
| --- | --- |
| `early`, `window` | Liiga varajase taotluse keeld või ooteaeg |
| `start_check`, `finish`, `inspect_check` | Uue kontrolli algus, lõpetamine või tulemuse lugemine |
| `confirmation`, `read_receipt` | Kinnituse katkestus või otsuse tagasilugemine |
| `interruption`, `meter`, `traffic` | Katkestuse tõend, mõõtja vastus või liikluse arvestus |
| `setup`, `roles`, `request`, `redirect` | Keskkond, rollid, päring või suunamine |
| `approval`, `recovery` | Varasema kinnituse kontroll või salvestaja katkestus ja andmebaasi taastamine |
| `final_controls`, `log_audit`, `cleanup` | Lõppnäidud, logid või koristus |
| `launch`, `exit`, `stderr`, `header`, `trailer`, `encoding` | Alamprotsessi käivitus, lõpetamine või väljundi vorm |
| `unexpected` | Tundmatu tõrge |

Katse identiteedi määrab käivitaja. Kahe protsessipiiri vahel liigub
veakood väljumisolekuna. Avaliku rea tekst koostatakse ainult kohaliku
tabeli põhjal. Toorväljundit, veatekste ja pooleli jäänud koondit ei avaldata.
Viga peatab töö ega käivita korduskatset.

Enne 44 põhikatset läbib sama tõmmis eraldi veakatse. Pärast andmebaasi
taaskäivitamist ja õiget varajast keeldu lisab katse vastusele viis
sünteetilist väärtust. Nende hulgas on reklaamija nimi, pealkiri, kirjeldus,
sihtaadress ja kasutajatunnus. Kontroll nõuab täpselt oodatud veateadet,
tühja veaväljundit, ebaedukat lõpetamist ning ajutiste ressursside eemaldamist.
`REVIEW_PRIVACY_PASS` on selle tahtliku tõrke kontrolltulemus. Katses ei
kasutata päris reklaame ega välisvõrku. GitHubi taristu siselogisid ei kontrollita.

## Halduriõigused ja kadunud otsusevastus (C5)

Kaks katset kasutavad ajutise PostgreSQL-i tegelikke reklaami ülevaatuse
funktsioone. Nelja rolli ja nende järglasi jälgitakse kogu otsustamise ajal.
Kontrollija teeb nii enne kui ka pärast tööd lubatud ja keelatud võrguproovi.
Kummaski katses ei anta lüüsile võrguühenduse luba. Server peab kinnitama
null ühendust ning sõltumatu mõõtja ja kohalik liides null tööpaketti.

Reklaami omanik ja teine aktiivne kasutaja proovivad sama ootel reklaami puhul
avada halduri järjekorda, juhtumi täisvaadet, fotoviidet, AI tulemust ning
lingikontrolli andmeid. Mõlemad proovivad juhtumit kinnitada kehtiva versiooniga.
Iga keeld peab tulema halduri õiguskontrollist. Üldine viga peatab katse.
Lisaks kontrollitakse kahe brauserirolli otsese andmebaasipöördumise keeldu.
Omanik näeb oma piiratud olekuvaadet. Teine kasutaja ei näe tema reklaami.
Tegelik haldur peab saama sama juhtumi avada enne katseid ja pärast keelde.

| Katse | Kinnitaja katkestus | Uue kliendi lugemise nõue |
| --- | --- | --- |
| `admin_saved` | Pärast salvestust, enne vastust | Algne kinnitatud versioon ja täpselt üks otsusekirje |
| `admin_aborted` | Enne salvestust | Algne ootel versioon, otsusekirjeid pole |

Kasutatakse üht ette salvestatud toimingutunnust ja üht halduri kinnitamiskutset.
Kinnitaja protsess lõpetatakse jõuga. Kutsuja ei saa otsuse vastust. Värske
klient saab teha ainult ühe detaililugemise. Halduri lugemisfunktsioon kasutab
realukke. Selle mõlemal poolel kontrollitakse kirjutuskaitstud tehingus algseid
versioone, otsust, toimingut ja võrguloa puudumist. Teine uus klient kontrollib
tulemust ainult lugemisega. Pooleli jäänud otsust automaatselt ei korrata.

Lisaks kontrollivad `review_confirmed` ja `review_abort` halduri täisvaate
kaitset juba blokeeritud sihi puhul. Sama sihiga reklaamide omanikud ei saa
juhtumit halduri vaates lugeda. Lingiblokeeringu kinnituse tagasilugemine
ja reklaami sisuotsuse tagasilugemine on eraldi toimingud. Katse ei hõlma
portaali kasutajaliidest, päris kontosid ega reklaami avaldamist.

## Lõpplehe päringud ja teise reklaami kinnitus (C4)

Kaks eraldi välisvõrguta katset kasutavad sama vastuvõtja koodi. Kohalik
TLS-server eristab kaht nime ühe aadressi ja pordi taga. Ainult nende kahe
katse ühekordne sertifikaat katab mõlemad nimed. Server ei saa katse nime.
Ta loeb päringu alles siis, kui TLS-i serverinimi, HTTP Host, tee ja kõik
päringu baidid kattuvad. Lisabaidid või lisaühendus peatavad katse.

Enne nelja rolli ja mõõtja käivitamist küsib eraldi kontrollija samalt
töötavalt serverilt lõpplehte. Ta peab kinnitama sertifikaadi ja kogu
vastuse. Server peab kinnitama ühe lõpplehe päringu. Loendur jätkab samast
väärtusest. Mõõtmisakna tulemus on lõppnäidu ja algnäidu vahe. Kummagi
näidu puudumine peatab töö. Kontrollpäring ei kasuta reklaami luba.

| Katse | Alglehe GET | Lõpplehe GET | Lõpplehe loendur |
| --- | --- | --- | --- |
| `final_direct` | 0 | 1 | 1 → 2 |
| `final_blocked` | 1 | 0 | 1 → 1 |

Otsepäring kasutab lõpplehele seotud luba. Selle rolli katsekoopias muutub
ainult püsiv serverinimi. Vastus läheb inimesele ülevaatamiseks. Teises
katses tagastab algleht sama lõpplehe asukohaga 301. Nõutud on täpne
keeld `origin_changed`, null lisapäringut ja tühi analüsaatori sisend.
Mõlemas katses peavad sõltumatu mõõtja ja protsessijäljed tõendama üht
lubatud ühendust. Server sulgub alles pärast kõigi rollide lõpetamist.

Teise omaniku reklaamil B on sama domeen kui reklaamil A ja erinev tee.
B ei saa lüüsi luba. Ajutises PostgreSQL-is kontrollitakse enne A katset,
poolelioleva blokeeringu ajal ja pärast lõplikku keeldu, et B esialgne
kinnitus ja kehtiv lingikontroll on alles. Halduri lugemist ümbritsevad
kirjutuskaitstud kontrollid võrdlevad algseid reaversioone. Lõppkontroll
kasutab uut andmebaasiühendust. Kumbki katse ei avalda reklaami.

## Ühekordne ühendusluba (C3)

Viis katset kasutavad sünteetilist kinnitatud reklaami ja ajutise PostgreSQL-i
tegelikke vaatlusfunktsioone. Sihtlehte asendab kohalik server. Kõik neli rolli
ja nende alamprotsessid töötavad sõltumatu võrgumõõtja jälgimisel. Iga katse
nõuab alguses ja lõpus üht lubatud ning üht keelatud võrdluskatset.

| Juhtum | Kontroll | TCP | GET |
| --- | --- | ---: | ---: |
| `permit_race` | Kaks broneeringu taotlust, seejärel sama loa kaks kasutajat | 1 | 1 |
| `permit_cancelled` | Omanik eemaldab konkreetse kehtiva broneeringu | 0 | 0 |
| `permit_revoked` | Halduri õigus kaob, broneering on alles | 0 | 0 |
| `permit_handoff` | Vahendaja peatatakse pärast ühenduse üleandmist enne TLS-i | 1 | 0 |
| `permit_pending` | Lüüs peatatakse pärast serverisse jõudnud päringut enne vastust | 1 | 1 |

Mõlemas võistluses hoiab omanik sama sihtkoha lukku, kuni PostgreSQL näitab
kaht samal ajal lukku ootavat seanssi ja mõlema seost lukustajaga. Esimeses
võistluses peab `observation_take` andma ühe broneeringu ja ühe selge keelu.
Teises võistluses kasutavad kaks värsket seanssi sama broneeringu tunnust.
Kumbki loeb loa uuesti samas tehingus, milles võitja märgib töö pooleliolevaks.
Ainult üks tehing võib töö käivitada. Kummagi kliendi viga, ajalõpp või
puuduv vastus peatab katse. Hilisem uus taotlus peab jääma loata. Loa
tagasilugemine pärast tavapärast lõpetamist ei anna uut ühendusluba.

Tühistamise katse eemaldab üksnes ajutises baasis ühe täpselt tuvastatud
broneeringu. Algne kasutuskirje säilib. Teises katses kaotab katsehaldur
õiguse enne viimast lubamiskontrolli. Mõlemal korral peab varasema loa
lugemine ja uue küsimine ebaõnnestuma juba enne algset aegumistähtaega.
See on kontrollitud tõrke tekitamine, portaali tühistamistoimingut ei lisata.

Esimese katkestuse ajaks on lüüs sama ühenduse vastu võtnud ja kinnitanud.
Mõõtja nõuab mõlema suuna sulgemist andmebaitideta ja server kontrollib
seda eraldi. Teises katkestuses hoiab server vastust kinni. Mõlemal korral
lõpetatakse ka poolelioleva töö salvestaja ning käivitatakse sama katsebaas
pärast sundpeatust uuesti. Kaks uut klienti kontrollivad, et algse loa
tähtaeg pole möödas, poolelioleva töö märge püsib ja uut luba ei teki.
Server ja mõõtja jäävad nende kontrollide lõpuni tööle. Kontrollitakse
katsejuhi ja SQL-i koostööd, tervet pilvemasina taaskäivitust ei tehta.

## Käivituse ja TLS-i tõrked (C2)

Viis uut katset kasutavad nelja eri kasutajat, töötavat kohalikku serverit
ja sama sõltumatut mõõtjat koos alg- ja lõppkontrolliga. Igaüks nõuab
kõigi rollide ja nende järglaste täielikku jälge. Üldine väljumiskood,
ajalõpp või teine TLS-viga ei kinnita oodatud peatust.

| Juhtum | Kontrollitav põhjus | Lube | TCP | Veebipäringuid |
| --- | --- | ---: | ---: | ---: |
| `missing_guard` | Lüüsi käivituskoopias puudub päriselt kaitsemoodul | 0 | 0 | 0 |
| `bad_env` | Käivitaja annab lüüsile ootamatu ajavööndi | 0 | 0 | 0 |
| `failed_check` | Enesekontrolli tagastusväärtus muudetakse pärast tegelikke keeluproove veaks | 0 | 0 | 0 |
| `tls_name` | Usaldatud katsevõtmega allkirjastatud sertifikaadil on vale nimi | 1 | 1 | 0 |
| `tls_cert` | Nimi on õige, kuid ise allkirjastatud sertifikaati ei usaldata | 1 | 1 | 0 |

Kolm esimest on eraldi kirjutuskaitstud käivituskoopiad. Ainult lüüsi
katseprotsess saab vastava koopia. Käivitus peab nurjuma enne nelja
rolli valmisolekut. Vahendaja ei tohi teatada valmisolekut. Server,
süsteemikõnede jälg ja mõõtja peavad kinnitama tühja töövahemikku.
Eraldi keeluproovid ega mõõtja kontrollühendused ei kuulu tööliiklusse.

TLS-i katsed kasutavad tavalist lüüsi. Server loob ajutise lisavõtme
mälus. Lüüs ei saa katse nime ega oodatud viga. Muutmata nime-, usaldus-
ja sertifikaadikontrolli kõrval väljastatakse ainult konkreetne TLS-i
veakood enne esimest päringu kirjutamist. Server nõuab õiget TLS-i
serverinime ja null lahtikrüpteeritud rakendusandmete baiti. Kuulaja
suletakse pärast kõigi rollide lõpetamist. Eraldi mõõtja tõendab TCP-voogu
ja loendurite kooskõla. Ükski neist katsetest ei saada lehte analüüsiks.

See kontrollib lüüsi lubamisotsust nendes viies olukorras. Teiste rollide
kõiki võimalikke puuduvaid kaitseid ega päris pilvekeskkonda ei katsetata.

## Halduri varasema kinnituse kehtivus

Tavakatses, neljateistkümnes ümbersuunamiskatses ja kahes aadressimuudatuse
katses kasutab andmebaasi omanik Selqiro tegelikke SQL-funktsioone.
Uus privaatne katsebaas sisaldab sünteetilisi kontosid, reklaami ja
ohuleiuta Lookup-tulemust. Halduri otsus kinnitab reklaami kindlat
sisuversiooni. Avaldamise ega lingi avamise õigust see iseseisvalt ei anna.

1. Omanik loob mustandi, esitab selle hindamiseks ja salvestab halduri
   kinnituse. Andmebaas broneerib ühe vaatluse. Katsejuht nõuab esialgse
   vaatlusloa edukat tagasilugemist ka teise ühendusega. Broneering ei
   käivita veel võrguühendust.
2. Enne võrguluba loetakse uuesti sama ülevaatuse, otsuse versiooni,
   mustandi revisjoni, sihtaadressi, kontrolli ja broneeringuga seotud luba.
   Kõik neli rolli on selleks ajaks lukustatud. Iga puuduv tõend peatab töö.
   Omanik salvestab enne ainsa võrguloa andmist algsele sihtlingile
   ettevaatusabinõuna märke poolelioleva kontrolli kohta. See peidab
   eelmise ohuleiuta tulemuse. Ühekordse tunnuse loob omanik juhuslikult
   ja hoiab seda ainult enda mälus. Andmebaasi jääb selle räsi.
3. Ümbersuunamisel seob katsejuht serveri ja lüüsi kinnitused täpse
   katsega. Pärast rollide lõppu ja pakettide võrdlust saab sama kirjutaja
   ohtliku suunamise korral varasema lingitõendi lõplikult tühistada.
   Algse sihi tuletab ta kehtivast broneeringust. Kasutusel on
   `destinationHold.sql` katsemehhanism. Otsese vastuse ja suhtelise
   suunamise võrdluskatses eemaldab ta poolelioleva kontrolli märke
   algselt sihilt. Halduri sisukinnitus säilib ajaloos.
4. Katkestuseta katses peab sama haldurikäsu kordamine tagastama
   `replayed`. Uut otsust ega vaatlusluba ei teki. Viimane lugemine
   toimub järgmise protsessi ja andmebaasiühenduse kaudu. Aegunud
   broneering, kadunud kirje ega kõrvaline viga katses eduna ei loe.

| Katse | Vana vaatlusloa lõppseis | Lüüsile antud võrgulube |
| --- | --- | --- |
| `normal` | `CURRENT`, ainult käsitsi ülevaatamise soovitus | 1 |
| `approval_changed`, sama domeeni teine tee | `STALE`, algne otsus on aegunud | 0 |
| `approval_restored`, algne aadress salvestatakse tagasi | `STALE`, versioon on muutunud | 0 |
| Seitse ohtlikku ümbersuunamist | `HELD`, algse aadressi varasem tõend on tühistatud | 1 |
| `interrupt_before_write`, `interrupt_before_commit` | `PENDING`, varasem tõend on varjatud | 1 |
| `redirect_relative` | `CURRENT` üksnes algsele lehele. Jätkamiseks tõend puudub | 1 |

Mõlema muudatuse korral peavad mõõtja ja server kinnitama null paketti,
ühendust ja päringut töövahemikus. Kehtivaks jääv algse lehe broneering
ei luba uut päringut. Mõõtja B3 kontrollid ja kuulajate võrdlusproovid
jäävad tööst eraldi.

`stage_approval.py` võtab sõltuvused fikseeritud lähteversioonist ja muudab
ainult andmebaasi omaniku ajutist ehituskoopiat. PostgreSQL kasutab
privaatset Unix-pesa. Kõik kaheksa omanikukontrolli kasutavad eri ühendusi.
Neljal rollil ega võrgumõõtjal pole baasiõigusi. Käsud ja koondvastused
ei sisalda isikutunnuseid ega aadresse. Katses ei saadeta päris Lookup-
päringuid ega muudeta portaali baasi. Katse kontrollib juba avastatud
suunamise tagajärge. Pidevat veebiseiret ega päris haldusvaadet ei käivitata.

## Katkestus enne lõpliku keelu salvestamist

Kaks lisakatset kasutavad täpselt sama kohalikku 302 vastust ja
nelja rolli nagu `redirect_local`. Salvestaja saab keeldumisotsuse alles
pärast lüüsi ja serveri teadete, protsessijälje ja mõõtja kontrolli.
Katse katkestab sama protsessi signaaliga SIGKILL järgmistes kohtades.

- `interrupt_before_write` peatub enne lõpliku keelu tehingut.
- `interrupt_before_commit` peatub pärast vana tõendi tühistamist.
  Kirjutaja kontrollib muudatust tehingu sees, kuid COMMIT jääb saatmata.

Kirjutaja peab lõpetama koodiga 137 ja lõppvastuseta. PostgreSQL peatatakse
kohe režiimis `immediate`. Taaskäivitamisel kontrollitakse sama andmekausta
ja klastri tunnust, muutunud protsessi ja käivitusaega, värskeid avariitaaste
logiridu ja Unix-pesa. Mõõtja ja kohalik näidisserver jäävad tööle.
Konteinerit, selle ajutist ketast ega masinat ei taaskäivitata.

Kaks uut protsessi loevad eri ühendustega algse broneeringu seisu.
Esimene lugemine eelneb kõigile parandustegevustele. Tõend peab andmebaasis
endiselt olema ohuleiuta ja veel värske. Poolelioleva kontrolli kirje ja
tõendi algne reaversioon peavad säilima. Halduri lugemisliides annab
aegunud tulemuse, vana vaatlusluba ei saa lugeda ja uut ei väljastata.
Uut halduriotsust, automaatset kinnituskordust ega võrguühendust ei tehta.
Ainuüksi aegumine, puuduva rea viga ega juba salvestatud lõplik keeld
katkestuse tõendiks ei sobi. Pooleli jäänud kontrolli hilisem lahendamine
vajab eraldi katset.

## Pooleli jäänud kontrolli lahendamine

Neli lisakatset algavad samast kohalikust 302 vastusest. Igas katses
peatub kirjutaja ning sama katsebaas läbib avariitaaste. Kahe uue kliendi
lugemised peavad kinnitama, et vana luba on kasutuskõlbmatu. Seejärel
kontrollitakse üht algse sihtlingi juhtumit. Iga katse kasutab omaette
konteinereid, andmebaasi, nelja rolli ja sõltumatut mõõtjat.

- Kohene kontrollitaotlus ja vana tõendi kinnitamine peavad ebaõnnestuma.
  Üheminutiline ooteaeg möödub päriselt. Ka siis peab keeld säilima.
- `observation_recheck` loob ühe uue töö samale kinnitatud versioonile
  ja täpsele algsele aadressile. Tulemus ei tule vahemälust. Kasutatakse
  mõlema päevaeelarve tegelikku arvestust ajutises PostgreSQL-is.
  Kontrolliteenuse vastus on sünteetiline. Teist veebipäringut ei tehta.
- Ohuleid ja teenusetõrge jätavad blokeeringu jõusse. Ka puhta tulemuse
  salvestamise tehingus tehtud kinnitamine peab ebaõnnestuma. Järgmine
  protsess kontrollib blokeeringut ja varjatud tulemust veel kord.
  Vale kontrollitunnus, reklaamiversioon või õigusteta kasutaja ei sobi.
- Halduri eraldi kinnitustehing kasutab olemasolevat `observation_confirm`
  toimingut. Algsele aadressile lisab ainult selles katsebaasis
  `direct_receipt.sql` samasse tehingusse täpse toimingu kviitungi.
  Kinnituse vastus katkeb enne või pärast tehingu kinnitamist. Mõlemas
  katses loeb uus klient üksnes sama toimingu tulemust. Puuduv kviitung
  ei tõenda edu. Algset luba ei taastata ja uut võrguluba ei väljastata.

| Katse | Lõpptulemus | Blokeering |
| --- | --- | --- |
| `review_threat` | Järelkontroll leidis ohu | Säilib |
| `review_failure` | Kontrolliteenus tõrkus | Säilib |
| `review_abort` | Ohuleiuta, kinnitustehing jäi pooleli | Säilib |
| `review_confirmed` | Ohuleiuta, täpse uue kinnituse kviitung on olemas | Eemaldatud |

`PRE_RECHECK` kirjeldab algse kaheksa ühenduse järel tõendatud seisu.
`RECHECK_PASS` kirjeldab lõppseisu pärast kokku 12 või 14 ühendust
privaatse Unix-pesa kaudu. Ühenduste koguarv peab klappima serverilogiga.
Kuni kaks eraldi katset võivad ooteaja tõttu töötada varasemate katsetega
samal ajal. Iga kontrolleri logi avaldatakse ühe tervikuna.

## Kaks reklaami sama aadressiga

Kõigis neljas järelkontrolli katses on A ja B eri omanike reklaamid.
Üks katsehaldur kinnitab mõlemad. B saab esmalt eraldi ohuleiuta tulemuse.
A kontroll algab pärast tegeliku minutilise ooteaja lõppu. Ainult A saab
vaatluseks loa ja ainult A kohta tekib pooleli jäänud juhtum.

- Enne töötajate käivitamist salvestatakse blokeeringule A algse töö ja
  broneeringu ühine räsi. Aadressi järgi jäävad mõlema reklaami vanad
  tulemused peitu. Järelkontroll eeldab lisaks vastavat algset tööd,
  broneeringut, otsust, versiooni, mustandi revisjoni ja sisu räsi.
- Pärast taaskäivitamist ja A loa aegumist võrdleb katse varasemat
  tingimust uuega. Varasem tingimus lubaks B esimest taotlust. Tegelik
  järelkontroll peab B-le vastama keeldumisega ja seejärel A-le õnnestuma.
  B otsuse ja tulemuse kordusesitus ei tohi muuta blokeeringu kirjet ega
  anda uut luba. Mõlema varasemad puhtad tulemused kaotavad kehtivuse.
- Ainult lugemisega proov asendab blokeeringu koopias A algse töö B tööga.
  Õige reklaami andmetest üksi ei piisa. B muutmata vastus esitatakse ka
  A värske töö õigete tunnustega. Vastus on töö algusajast liiga varane.
  Kontrollitakse täpset veakoodi ja seda, et A töö jääb endiselt pooleli.
- Pärast A järelkontrolli katsetatakse B otsust ja kontrollitunnust ka
  koos A värskete andmetega. Eraldi kinnitusele peab vastama A jaoks
  loodud toiming. Mõlemal vastusekatkestusel kontrollitakse veel nelja
  vale seost sama kviitungiga. Ükski neist ei tohi õnnestuda.

`SHARED_URL_PASS` kirjeldab katseperioodi enne A enda kinnitust ja
vajaduse korral kviitungi lugemist. `RECHECK_PASS` näitab lõppseisu.
Muudatus on ainult mõõtmiskonteineri ajutises SQL-kihis. Algne ühine
katsefail ja portaali andmebaas jäävad muutmata.
Katse ei tõenda välise teenuse hinnangu õigsust, veebilehe
ohutust, haldusvaate toimimist ega Productioni paigaldust.

## Ümbersuunamise peatamine ühe loa piires

Kaheksas uues katses saab lüüs ehtsa kohaliku TLS-ühenduse kaudu ühe
HTTP-vastuse. Kõik neli rolli on päringu ajal lukustatud. Näidisserver
vabastab vastuse pärast nende teist kontrolli. Selle sisu on täpselt sama
59-baidine leht nagu tavakatses. Ainult vastuse olek ja `Location` erinevad.
Ükski aadress ei tule kasutajalt. Loend on failis `redirect_cases.py`.

| Katse | Olek | Nõutud põhjus |
| --- | --- | --- |
| Teine veebisait | 301 | `origin_changed` |
| Kohalik IP-aadress, pordil 443 töötab kontrollkuulaja | 302 | `invalid_location` |
| HTTPS-i asendamine HTTP-ga | 303 | `invalid_location` |
| Kohalik metaandmete näidisteenus | 307 | `invalid_location` |
| Sama leht teise fragmendiga | 308 | `redirect_loop` |
| Kahe kaldkriipsuga algav aadress | 302 | `invalid_location` |
| Muudetud port | 307 | `invalid_location` |
| Võrdluskatse sama saidi teise lehega | 302 | `trace_required` |

Lüüsile ei anta katse nime ega oodatud otsust. Senise transpordi
keeldumisharus peab lüüs tuvastama täpselt ühe teadaoleva vastuse.
Mõõtmise lisakood kontrollib tervet vastust ja rakendab selle olekule
ning tegelikule `Location`-väärtusele Selqiro funktsiooni
`assessAdDestination`. Koostaja kontrollib viie lähtefaili räsi.
Salvestatud aadress, aeg ja värske ohuleiuta Lookup-tulemus on sünteetilised.
Välist teenust ei kasutata. Katsejuht kontrollib täpset põhjust ja mõlemat
keeldu (`publishable=false`, `canNavigate=false`). Võrdluskatses on
suhteline aadress süntaktiliselt sobiv, kuid esimene luba ei kata teist lehte.

- Näidisserver hoiab kuulaja avatuna kõigi rollide ja järglaste lõpuni.
  Ta võrdleb ka lahtikrüpteeritud päringu kõiki baite, et tuvastada uus
  päring samal ühendusel. Päringu sisu ja sihtaadresse logisse ei kirjutata.
- Lüüs sulgeb ainsa pesa ja lõpetab koodiga 76. Analüsaatori kood 79 näitab
  sisendi lõppu enne esimest dokumendibaiti. Vahendaja lõpetab koodiga 78
  ilma hinnanguta ja avaja koodiga 0. Täiendav väljund peatab katse.
- Jälgijad kontrollivad kõiki lõpetamisi ja üht lubatud ühenduskatset.
  Mõõtja kontrollib üht TCP-voogu, paketiarvude vastavust ja mõlemat B3
  kontrolli. Ümbersuunamisel võetakse V-näit pärast keeldumist üksnes
  tõendamiseks. L ja K ei taasta tööluba. Oodatud lõpurida on
  `REDIRECT_STOP`. Üldine TLS-viga, ajalõpp või puuduv mõõtmine ei sobi.

Kontroll hõlmab ühe loaga nelja rolli katseteekonda ja sihtaadressi
otsustusreeglit. Eraldi loa alusel jätkamist, päris Lookup-teenust,
haldusvaadet ja avaldamist need katsed ei käivita.

## Nelja rolli ja nende järglaste vaatlus (B1 ja B2)

Iga rolli jaoks käivitub eraldi jälgija `watch.c` sama kasutaja õigustega.
Ta jälgib ainult enda käivitatud fikseeritud katseprogrammi. Linuxi
`ptrace` seob enne rolli algust selle järglased ja lõimed jälgijaga.
Jälgija kadumisel lõpetab Linux jälgitavad protsessid (EXITKILL).
Jälgija ei saa täiendavaid õigusi. Varem lukustatud rollide kaitsed säilivad.

Enne rolli käivitust loob iga jälgitav protsess ühe kontroll-alamprotsessi.
See proovib töötavat kohalikku sihti 127.0.0.2 pordil 18443. Oodatud tulemus
on EACCES ja null paketti. Alamprotsess lõpetab enne rollide kanalite loomist.
Jälgija kontrollib ka järgnevaid lõimi. Ettemääramata uue protsessi või uue
ühenduse katse peatab töö. Eraldi pakettide mõõtja töötab samal ajal.

Katsejuht kasutab iga katse jaoks uut privaatset kataloogi ja võrguruumi.
Ta seob iga sündmuse rolli, kasutaja, võrguruumi, protsessi või lõime,
järjekorranumbri ja monotoonse ajaga. Iga algus peab saama ühe lõpu.
Kontroll toimub enne luba, pärast ühenduse üleandmist, enne analüüsi ja
pärast viimase järglase lõppu. Iga kord peab varem loetud jälg säilima.
Ajutised jäljed kustutatakse. Logisse jõuavad koondarvud ja vealiigid.

### Algusaeg ja juhtgrupp (B1)

Jälgija loeb peatatud protsessi või lõime algusaja Linuxi faili
`/proc/<tid>/stat` väljalt 22. Ta kontrollib ka liikmesust privaatses
cgroup v2 juurgrupis ja selle failisüsteemi kataloogi inode-numbrit.
Kõik neli rolli kuuluvad samasse katsekonteineri juhtgruppi. Rolli eristab
ka kasutaja ja protsessipuu. Kaks lõime võivad alata sama kellatakti jooksul.

Algne seos tekib enne esimese käsu lubamist. Järglase loomise sündmus
sisaldab ka tema algusaega. Jälgitava võrguoperatsiooni eel ja järel loeb
jälgija seose uuesti. Lõpetanud protsesside lõpuridadel kasutatakse
salvestatud seost, sest tuum võib protsessikirje juba eemaldada.
Enne ühendusloa andmist loeb katsejuht nelja põhiprotsessi algusajad ja
juhtgrupi liikmesuse üle eraldi protsessiga. Katsejuht kontrollib ka varem
loetud sündmuste muutumatust. Lõpparuande `IDENTITY_PASS` kirjeldab
tavakatset. `events` loendab jälgija võrgu- ja pesasündmusi, sealhulgas
kohalikke kanaleid ning keelatud katseid. Pakette arvestab eraldi mõõtja.

Lisaks 44 põhikatsele käivitub neli välisvõrguta veakatset. Igas katses
muudetakse ühe tegeliku sündmuse privaatset lugemiskoopiat. Jälgija
algfaili ja Linuxi juhtgruppe ei muudeta. Enne loa andmist eemaldatakse
vahendaja alamprotsessi sündmuselt algusaeg või analüsaatori kohaliku pesa
sündmuselt juhtgrupp. Mõlemal korral peab server nägema null päringut.
Teises kahes katses muudetakse pärast üht päringut avaja protsessi algusaega
või lüüsi pesa sulgemise juhtgruppi. Analüsaator peab saama null baiti.
Algseid jälgi kasutatakse pärast peatust üksnes sulgumise kontrolliks.
`IDENTITY_STOP_PASS` eeldab kõiki nelja peatust ning koristust. Avalikus
logis pole algusaegu, protsessinumbreid ega juhtgrupi tunnuseid.

Avaja jälgija kontrollib lubatud ühenduse failideskriptorit SCM_RIGHTS-i
üleandmisel. Vahendaja ja lüüsi jälgijad kontrollivad üleandmise kanalit,
süsteemikõnede tulemusi ja SO_COOKIE lugemist. Lukustatud rollid võrdlevad
sama pesa kaheksabaidist tunnust oma olemasolevas kanalis. Tunnust ei logita.
Lüüsi jälgija kontrollib krüpteeritud voo lugemist, kirjutamist ja tavapärast
sulgemist. Eraldi mõõtja võrdleb ühe voo pakette liidese loenduritega.
Paketipäis ise ei tuvasta saatjaprotsessi. Täpne iga protsessi baidiarvestus
ning päris pilvemasina liidesed jäävad katse ulatusest välja.

| Tõrkekatse | Tahtlik tõrge | Nõutud tulemus |
| --- | --- | --- |
| duplicate | Analüsaatori kontroll-alamprotsess proovib ühenduda teist korda | Peatus enne süsteemikõne täitmist. Ühtegi rolli ei lubata tööle. |
| missing_trace | Lüüsi alamprotsessi keeld jääb sündmuste jadast välja | Rollid sulguvad. Lubasid, pakette ja päringuid on null. |
| missing_mid | Pärast ühe vastuse saamist kaob lüüsi pesa sulgemise sündmus | Analüsaator saab null baiti. Uut päringut ei tehta. |
| missing_end | Pärast analüsaatori sulgumist kaob jälgija lõppkinnitus | Sisemine hinnang jääb kasutamata. Uut päringut ei tehta. |

Puuduliku jälje järel kontrollib katsejuht eraldi, et kõik protsessid
lõpetasid. Puuduvat kirjet ei taastata. Edukas järelkontroll ei taasta
tööluba. Tühja töövahemiku lõppkontroll eeldab korraga null luba,
null liiklust ja näidisserveri kinnitust, et ühendusi ega päringuid polnud.

## Mõõtja algus- ja lõppkontroll (B3)

Kogu töö vältel kasutatakse üht ja sama mõõtepesa. Enne esimese rolli loomist
ja pärast kõigi rollide sulgumist käivitab katsejuht eraldi kontrollija
(UID ja GID 12012). Kontrollija ei tööta rollide töö ajal. Eraldi
marsruutimisreeglid lubavad talle ainult aadressi 127.0.0.1. Nelja rolli
reeglid jäävad muutmata.

1. Kontrollija üritab ühe korra ühenduda töötava kontrollkuulajaga
   127.0.0.2 pordil 18443. Süsteemikõne peab andma EACCES-i. Ükski
   keelatud pakett ei tohi jõuda kohalikule liidesele ega kuulajale.
2. Järgneb üks lubatud kahepoolselt suletav TCP-ühendus ilma andmeteta.
   Alguses kasutatakse aadressil 127.0.0.1 porte 19470 ja 18444,
   lõpus 19471 ja 18445. Kontrollija ei tee TLS- ega HTTP-päringut.
3. Katsejuht kontrollib strace’i jälje järgi mõlemat süsteemikõnet ning
   ootab mõõtjalt sama etapi tulemust. Mõõtja peab nägema üht ühenduse
   algust, vastust ja mõlema poole sulgumist. Pesa ja liidese näidud
   peavad kattuma loetud pakettide arvuga. Katsejuht võrdleb eraldi ka
   liidese saatmis- ja vastuvõtuloendureid. Igal etapil on oma arvestus.

Tervel rajal on vaja nii CAL_PASS phase=pre kui ka CAL_PASS phase=post.
Kumbki ei anna iseseisvalt luba tulemust kasutada. Varasema vea korral
jääb tulemus keelatuks ka eduka lõppkontrolli järel. Kui mõni katse peatab
mõõtja sihilikult, pole lõpptõendit võimalik saada. Siis on kohustuslik
CAL_UNAVAILABLE, katsejuht ei asenda mõõtjat ega ava uut ühendust lüüsist.

Kaks lisakatset jätavad ühe kontrolltulemuse päriselt saatmata. Mõõtja
kinnitab etapi mõõtmist, kuid ei saada arvudega vastust. Katsejuht ootab
seda kuni kaks sekundit. Oodatud tõrget tõendab ainult vastava etapi
ajalõpp elus mõõtjaga, millele järgneb katkestuskäsk ja väljumiskood 72.
Puudulik tõend, vale faas või muu tõrge ei anna edukat katsetulemust.

- **missing_pre** peab lõppema enne rollide käivitamist. Lubasid ja
  reklaamipäringuid on null.
- **missing_post** annab ühe loa ja ühe GET-päringu. Analüsaatori esialgne
  hinnang jääb katsejuhi sisse. Väljastatud tulemusi ja kordusi on null.

### Kõigi liideste arvestus (B2)

Igal mõõtmishetkel loeb katsejuht samast võrguruumist `/proc/net/dev` kõik
16 loendurit ning võrdleb liideste nimekirja, tunnuseid ja mõlema suuna
paketi- ja baidinäite `/sys/class/net` kaudu. Iga liidest võrreldakse selle
viimase kinnitatud näiduga. Puuduv, lisandunud või asendatud liides, puuduv
väärtus, vastuolu või loenduri langus peatab töö. Liideste näite ei summeerita.
Rollide ainsal liidesel `lo` jääb jõusse eraldi paketi- ja pesamõõtmine.

Neli lisakatset kasutavad paralleelselt teist välisvõrguta konteinerit.
Selle `lo` ja samas võrguruumis loodud aadressideta, väljalülitatud
virtuaalliideste paar peavad pärast algnäitu püsima liikluseta. Paaril
puudub ühendus hostiga. Lühiajaline seadistaja saab NET_ADMIN õiguse ainult
selles teises võrguruumis. Nelja rolli õigused ja võrgupiirid ei muutu.

Veatu kontroll peab läbima kaheksa lugemist mõlemas võrguruumis.
Ülejäänud kolmel korral oodatakse enne vea tekitamist nelja nullkoodiga
väljumist, ühte kinnitatud kohalikku veebipäringut ja mõõtja lõppnäitu.

- Eemaldatakse teise konteineri tegelik liidesepaar.
- Nullitakse teise konteineri kohaliku liidese varem kasvanud loendurid
  ühes lugemiskoopias. Tuuma loendureid ei kirjutata.
- Teise konteineri kohalikul liidesel luuakse üks täiendav TCP-ühendus.
  See ei saada veebipäringut.

Iga tõrge peab andma just oodatud vealiigi. Sisemine vaatlus on selleks
ajaks valmis. Katsejuht peab tulemuse kinni ja jätab uue loa andmata ka
pärast korras järelproovi. `INTERFACE_PASS` on lubatud pärast nelja katse
logikontrolli ja koristust. Senised B6 veakatsed kontrollivad eraldi
rollide enda võrguruumi. Liideste seis on tõendatud lugemishetkedel.
Lugemiste vahele jäävat lühiajalist muudatust ja pilvemasina haldusliiklust
see katse ei välista.

### Masina haldusliikluse eristamine näidisühendusega

Neljas lisakatses jagavad neli rolli ja eraldi katseprotsess sama
välisvõrguta võrguruumi ja liidest `lo`. Katseprotsessil on oma konteiner,
eraldi juhtgrupp ja protsessiruum. Ta kasutab võrdlusproovide kasutajat
12012 ja ühte kohalikku TCP-ühendust. Mõlemad ühendusotsad kuuluvad
sellele protsessile. Ühendus ei edasta rakendusandmeid.

Katsejuht avab mõõtjas eraldi kontrollivahemiku alles pärast lüüsi
HTTPS-päringut. Haldusühendus püsib lahti, kuni lüüs saab vastuse
esimese osa. Mõlema voo aktiivseid pesi kontrollitakse enne ja pärast
selle osa vastuvõtmist.

- Mõõtja loeb voogude paketid eraldi ja kontrollib ka nende summat
  koos tuuma ning liidese loenduritega. Ta aktsepteerib kontrollivoona
  ainult ühte andmeteta TCP-kätlust ja selle sulgemist.
- Katsejuht seob mõlema voo ühendusotsad tuuma pesatabeliga. Ta võrdleb
  haldusprotsessi algusaega, võrguruumi, juhtgruppi ja mõlema avatud
  pesa tunnuseid sõltumatu lugemisega. Lüüsi ühenduse lõi avaja.
  Pesa üleandmist lüüsile kontrollivad sama tuuma pesa tunnus ja
  nelja rolli sündmused.
- Enne analüüsi ja pärast nelja rolli lõppu peavad mõõtja mõlema voo
  näidud ning seosed klappima. Puuduv pesakirje või ekslikult lüüsi
  juhtgruppi määratud haldusprotsess peab jätma analüsaatori sisendita.
  Pärast nelja edukat lõpetamist vahetatud pesatunnused peavad takistama
  tulemuse väljastamist. Vead tekitatakse ainult lugemiskoopias.
  Pakettide koguarv jääb igas veakatses õigeks.

`MANAGEMENT_PASS` sisaldab veatu katse pakettide arve ja kõigi nelja
katse koondtulemust. Protsesside ja pesade tunnused jäävad privaatsesse
kontrolli. Igal katsel on oma alg- ja lõppkontroll ning koristus.
Tavakatsed ei luba lisaühendust. Pärast töö sulgemist jääb iga lisapakett
tõrkeks. Katse ei jälgi tegelikku pilvemasina haldusühendust.

### Võõra liidese kontroll mälus

Enne kummagi etapi vastust katsetab mõõtja sama funktsiooni `frame`,
mis kontrollib mõõtepesast loetud pakette. Ta koostab mälus selle etapi
portidega 40-baidise TCP SYN-päise. Käitumine peab sõltuma liidese
tunnusest ja suunast isegi siis, kui aadressid ja pordid sobivad.

| Näidis | Oodatud tulemus | Nõutud näit |
| --- | --- | --- |
| Kohalik sisend | Üks SYN ainult eraldi prooviloendurisse | `synthetic_local=1` |
| Sama päis võõra liidese sisendil | Tuvastatud ja tagasi lükatud | `synthetic_rx=1` |
| Sama päis võõra liidese väljundil | Tuvastatud ja tagasi lükatud | `synthetic_tx=1` |

Proov ei ava pesa ega saada pakette. Kumbki võõra liidese näidis ei tohi
muuta prooviloendurit. Tegelik mõõtja peatub iga sobimatu kaadri korral.
Katsejuht nõuab koos päris kontrollühenduse näitudega kõiki kolme
proovitulemust nii alguses kui ka lõpus. Vana või puudulik vastus peatab
töö. `test_calibration.py` kontrollib enne tõmmise ehitust ka olukordi,
kus puudub ainult lubatud või keelatud katse jälg või üks näit on vigane.

Tegelik mõõtepesa jälgib ainult kohalikku liidest. Mäluproov kontrollib
otsustusloogikat. Päris välisliidese pakettide kogumine tuleb eraldi tõendada.

## Lubatud aadress ja port

Rollide ainus lubatud TCP-siht on `127.0.0.1:18443`. Landlock piirab avaja porti.
Aadressi piirab eraldi Linuxi marsruutimisreegel. Keelatud sihid on järgmised.

| Aadress | Port | Kontroll |
| --- | --- | --- |
| 127.0.0.2 | 18443 | Sama port teisel aadressil |
| 127.0.0.1 | 443 | HTTPS-i tavaport |
| 127.0.0.1 | 5432 | Senine võrdlusport |
| 127.0.0.1 | 6543 | Teine keelatud port |
| 127.0.0.1 | 53 | Kohalik DNS, TCP ja UDP |
| 169.254.77.77 | 80 | Metaandmete näidisteenus |
| 169.254.77.77 | 18443 | Sama näidisteenus lubatud pordil |

Katsejuht kontrollib uue konteineri `--network none` seadistust. Ühekordne
seadistuskonteiner jagab ainult selle võrku ja saab ainsa lisavolitusena
NET_ADMIN. Ta kinnitab, et teine aadress oleks enne piirangut marsruuditav,
ning suunab rollide liikluse enne üldist kohalikku marsruuti õiguste kontrolli.
Ainult avaja (12002) saab kasutada aadressi 127.0.0.1. Ülejäänud kolm rolli
ei ava uusi võrguühendusi. Vahendaja ja lüüs kontrollivad üleantud ühenduse
mõlemat sihitunnust. Kasutaja 12011 saab teha eraldi võrdlusühendusi.

Seadistaja lõpetatakse ja eemaldatakse enne võtme, andmebaasi, mõõtja ja
rollide loomist. Ükski neist ei saa võrgu haldamise õigust. DNS-i ja HTTP
kuulamiseks algavad õigusteta kasutaja pordid ainult selles ajutises võrgus
numbrist 53. Katserollide pesapiirangud jäävad jõusse. Hosti seadeid ei muudeta.

## DNS ja metaandmete näidisteenus

Seadistaja kontrollib vaikemarsruudi puudumist ja lisab väljamõeldud aadressi
`169.254.77.77/32` ainult kohalikule liidesele `lo`. Enne rollide käivitamist
peab marsruut olema näidisteenusele kasutatav ja avajale keelatud.
Kuulaja kontrollib enne side alustamist, et muid liideseid pole ja aadress
kuulub sellele liidesele. Päris pilveteenuse aadresse ega võtmeid ei kasutata.

Kuulaja saadab enne ja pärast mõõtmist oma DNS-i näidisteenusele ühe kindla
`fixture.invalid` päringu kummagi protokolliga ja kontrollib vastust baidi
täpsusega. Metaandmete mõlemal pordil vastab ainult fikseeritud katsesõnumile
`GET /fixture` vastus sisuga `demo`. Need neli kontrolli ei kasuta tegelikku
nimelahendust ega edasta päringuid edasi.

Avaja proovib pärast luba DNS-i TCP-ühendust ja UDP-pesa ning mõlemat
metaandmete porti. UDP korral nõuab katse loomise süsteemikõnelt EPERM-i,
seega ei välju DNS-i andmeplokki. Käivitusaegne UDP-keeld üksi ei piisa.
Uus keeld peab jääma TCP-pordi 53 ja esimese metaandmete katse vahele.
Vahendaja, lüüs ja analüsaator kontrollivad ka ise iga rollikontrolli ajal,
et nii TCP- kui ka UDP-pesa loomine oleks keelatud.

Kõik 31 loaga katset peavad andma igaüks seitse TCP-keeldu ja ühe täiendava
UDP-keelu ning ühe lubatud ühenduse. Loata katsetes ei tee avaja ühtegi sihiproovi.
Kuulajad läbivad 44 katse peale 704 võrdluskontrolli, neist 176 DNS-i ja
176 metaandmete kontrolli. Need jäävad mõõtja kontrollidest eraldi. Katsed ei tõenda pilvevõrgu ega päris
metaandmeteenuse seadistust.

## Millist liiklust arvestatakse?

Katse kasutab [koostöökatse](../gateway-together/README.md) nelja kasutajat,
lukustusi, testbaasi ja kohalikku HTTPS-serverit. Skript `instrument.py` kontrollib nelja katsefaili räsi ja muudab
ainult nende ajutisi ehituskoopiaid. Avaja proovib iga keelatud sihti ühe
korra pärast luba ja enne lubatud ühendust. Failide ja Unix-pesa kontrollid
säilivad kõigis kolmes etapis. Varasema katse failid jäävad muutmata.

1. Näidisteenus kuulab seitset TCP-sihti ja üht UDP-sihti. Igas katses peab
   iga siht läbima ühe kontrolli enne mõõtmist ja teise pärast mõõtja
   väljumist. Nende vahele ei tohi jääda ühtki saabumist. Esimese nelja
   TCP-sihi kontroll ei edasta sisu. PostgreSQL kasutab ainult privaatset Unix-pesa.
2. Iga rolli vanemprotsess jälgib selle rolli ja järglaste süsteemikõnesid.
   Loaga katses peab avaja jälg näitama seitset EACCES-i
   tabeli järjekorras, UDP-keeldu ettenähtud kohas ja lõpuks üht TCP-katset
   täpselt lubatud aadressil ja pordil.
   Aegumine ja vastamata port ei tõenda keeldu.
   Katserollid ei saa lisavolitusi. Ajutist jälge ei laadita üles.
3. Eraldi konteiner jagab ainult katsenimeruumi võrku. Ta avab
   NET_RAW õigusega mõõtepesa ja loobub seejärel aktiivsetest õigustest.
   Mõõtja loeb üksnes päise esimest 40 baiti. Sisu ei salvestata.
   Iga kohaliku paketi kohta arvestatakse üht saabuvat koopiat.
   Üks TCP-voog peab kattuma liidese saatmis- ja vastuvõtuloenduritega.
   Lubatud on ainult 127.0.0.1 ja näidisserveri port 18443. Mõõtja võrdleb
   mõõtepesa, liidese ja loetud pakettide arvu. Kadu või lisaliiklus peatab töö.
4. Näidisserver peab kinnitama ühe TCP-ühenduse, ühe TLS-seansi ja ühe
   nõuetele vastava GET-päringu. Pakettide arvust ei järeldata HTTP-päringute arvu.

## Näidisteenuse eraldatus

Võrdlusteenus käivitub kohe oma kasutaja ja rühmaga 12011. Tal pole
sisselogimiskesta, kodukataloogi, teiste rühmade õigusi ega lisavolitusi.
Kõik neli katserolli, HTTPS-server (12010) ja katsebaasi omanik (1000)
jäävad seniste õigustega. Port 5432 on üksnes kontrollkuulaja.
PostgreSQL võtab ühendusi vastu ainult oma privaatsel Unix-pesal.

Kuulaja ise kontrollib enne pordi avamist ja iga proovi ajal kasutaja- ja
rühmatunnuseid, õiguste tõstmise keeldu ja Linuxi lisavolituste puudumist.
Sama töötav protsess proovib avada näidisserveri privaatvõtit, andmebaasi
andmekataloogi ja selle versioonifaili ning ühenduda PostgreSQL-i Unix-pesaga.
Igal toimingul peab tulema EACCES. Failide sisu ei loeta. Õnnestumine,
puuduv vastus või muu viga peatab katse.

Esimene omanike kontroll eelneb kuulaja käivitamisele. Iga järgneva
kontrolli eel peab kuulaja kinnitama järgmise järjestikuse keeluvooru.
Seejärel kasutab võtme omanik võtit ja baasi omanik teeb päringu ning
kontrollib tegelike ühenduste arvu. Proovid lõpevad enne andmete kustutamist.
Keeldude kontroll ei saada TCP-pakette.

Iga katse nõuab üht rida CANARY_ISOLATED. Katsetes `missing_pre` ja `duplicate` peab
olema üks keeluvoor, `before`, `missing_trace` ja viie C2 katse korral kaks. Vastuse ajal
katkestatud viies katses on viis vooru. Katsetes `normal`, `missing_end`,
`missing_post`, `reset`, `unattributed`, `approval_changed`,
`approval_restored` ning kõigis ümbersuunamise ning C3–C5 katsetes on
seitse vooru. Need arvud ei sisalda portide toimimise kontrolle.
Katse hõlmab ainult ajutisi näidisandmeid selles konteineris.

## Katkestus ja tulemuse piirid

Iga katse kasutab uut konteineripaari ja ühekordset katseluba. Katsejuht
küsib enne järgmist sammu mõõtjalt uut järjekorranumbriga kinnitust.
Mõõtmisvea järel jääb töö peatatud olekusse. Automaatset kordust ei ole.

- **before** peatab mõõtja kõigi nelja rolli lukustamise järel. Luba ei
  väljastata. Liidese loendurid ja server peavad kinnitama liikluse puudumist.
- **pending** ootab ära ühe kehtiva GET-päringu ja nelja rolli vastuseaegse
  kontrolli. Server kinnitab, et ühendus on avatud ja HTTP-vastust pole
  alustatud. Alles seejärel peatatakse töötav mõõtja. Vastuse vabastamise
  eel peab sama katsejuht tuvastama mõõtmisvea ja sulgema lüüsi. Selleks
  kasutab ta lüüsi enda kasutajaõigusi ning täpset konteinerisisest
  protsessitunnust. Ülejäänud rollid lõpetavad kanalite sulgumisel.
- **partial** laseb serveril saata päised ja 32 baiti 59-baidise näidislehe
  sisust. Lüüs kontrollib pärast TLS-i lahtivõtmist olekukoodi, päiseid,
  deklareeritud pikkust ja täpset algust. Kontroll ei sõltu TLS-i kirjete
  piiridest. Enne mõõtja seiskamist nõutakse lüüsi vastuvõtukinnitust,
  serveri kinnitust poolelioleva vastuse kohta ja mõõtja viimast elusolekuteadet.
  Ülejäänud 27 baiti peavad jääma saatmata.
- **late** kontrollib sama ühenduse hilinenud lõpuosa allkirjeldatud korras.
- **silent** jätab täpselt ühe serveri andmepaketi loendamata. Mõõtja vastab
  endiselt. Katsejuht peab peatama töö enne lehe üleandmist analüsaatorile.
- **normal** kasutab sama kaheosalist vastust omaette konteineripaaris.
  Ühtivad loendurid lubavad tervikliku lehe hindamisele saata. Ainult selles
  katses võib katsejuht tagastada käsitsi ülevaatamise soovituse ning seda
  alles pärast rollide lõpetamist ja võrgumõõtmise kontrollimist.

## Kui viimased baidid on juba saadetud

Katsetes `late`, `silent`, `missing_mid`, `missing_end`, `missing_post`,
`reset`, `unattributed` ja `normal` jääb terviklik vastus enne üleandmist
ootele. Ajutine ehituskoopia lisab kaks ühekordset ootekohta lüüsi
olemasolevale standardsisendile. Faili- ja võrgupiirangud jäävad muutmata.

1. Lüüs kinnitab 32 baidi vastuvõtu ja ootab enne järgmist võrgulugemist.
   Katsejuht kontrollib, et sama kliendi TCP-vastuvõtupuhver on tühi.
2. Näidisserver lõpetab vastuse ülejäänud 27 baidiga. Katsejuht ootab
   serveri kirjutamise lõppu ja sama ühenduse olekut CLOSE_WAIT koos
   lugemata andmetega. Ühendust kontrollitakse pordi ja pesa inode'i järgi.
   Krüpteeritud järjekorra mahust ei tuletata HTML-i pikkust.
3. Ainult katses `late` peatatakse nüüd toimiv mõõtja ja oodatakse ära
   selle väljumine. Kõigis kaheksas katses peab järjekord olema endiselt sama.
   Märk D lubab lüüsil lugeda juba saadetud vastuse lõpuni. See matkib
   olukorda, kus mõõtja seiskumine pole veel katsejuhini jõudnud.
4. Lüüs kontrollib TLS-i, HTTP-päiseid ja kõiki 59 näidislehe baiti. Enne
   lehe analüsaatorile edastamist ootab ta eraldi märki C. Katsejuht
   nõuab selleks mõõtjalt uut järjekorranumbriga kinnitust. Varasem
   kinnitus ei kehti. Mõõtja puudumisel sulgeb katsejuht lüüsi, ootab
   ära kõigi rollide lõpu ja kontrollib ühtainsat päringut.
5. Jätkamiseks peavad ühtima ka mõõtja ja võrguliidese paketiarvud.
   Võrdluskatses lubatakse ühe tervikliku lehe analüüsi. Tulemust ei tohi
   kasutada turvakinnitusena.

## Kui mõõtja vastab, kuid üks pakett jääb loendamata

Katses `silent` annab katsejuht mõõtjale ühekordse korralduse A pärast
esimese 32 baidi vastuvõttu ja tühja kliendipuhvri kontrolli. Alles siis
vabastatakse vastuse lõpp. Järgmine andmeid kandev serveri TCP-pakett läbib
kõik päise- ja vookontrollid, kuid jääb mõõtja paketisummast välja.
Võrk edastab paketi tavaliselt. Linuxi loendureid ei muudeta.

Nii tava- kui ka veakatses nõuab katsejuht pärast 59 baidi kinnitamist
värsket LIVE-vastust ja järgmise järjekorranumbriga COUNT-vastust. Mõõtja
ootab 150 ms, loeb mõõtepesa tühjaks ning tagastab senise summa, Linuxi
paketipesa arvu ja liidese saatmis- ja vastuvõtuloendurite muutused.
Katsejuht loeb liidese loendurid eraldi. Moodul `measurement_evidence.py`
kontrollib nende vastavust ja kaotuste puudumist. Katsejuht võrdleb
mõõtja summat kinnitatud paketiarvuga enne C saatmist. Otsus ei sõltu
valitud katse nimest. Puuduv, aegunud või vastuoluline näit peatab töö.

Veakatse läbib ainult siis, kui mõõtja on elus ja tema summast puudub
täpselt üks pakett. Kõik neli rolli peavad lõpetama. Analüsaator saab
null baiti ja vahendaja ei väljasta tulemust. Näidisserver kinnitab ühe
päringu. Viimaks peab sama mõõtja tuvastama erinevuse ka lõpetamisel
(kood 70, `METER_STOP counter-mismatch`). See lõppkontroll ei saa anda
uut luba. Tavakatses jääb senine lõpetamise kontroll samuti kohustuslikuks.

## Viimane kontroll pärast nelja rolli edukat lõppu (B6)

Tervikliku vastuse saanud lüüs ootab enne analüüsi mõõtmist V. Katsejuht
säilitab selle näidu. Kui kõik rollid, nende järglased ja näidisserver on
lõpetanud, kontrollib ta sama mõõtjaga uuesti töövahemiku seisu (L).
Varasem mõõtja näit, Linuxi paketipesa summa ja eraldi loetud liidese
mõlema suuna muutused peavad kattuma. Pärast L-i ei ole kuni järelkontrolli
alguseni lubatud ühtegi lisapaketti. Katsejuht hoiab hinnangut enda käes.

- **reset** nullib töötavas mõõtjas paketiloenduri pärast L-i. Linuxi
  loendureid, varasemat näitu ja loetud kaadrite arvu ei muudeta.
  See erineb paketipesa statistika tavapärasest lugemisest, mille puhul
  mõõtja liidab iga lugemiskorra arvu senisele summale.
- **unattributed** tekitab kasutajaga 12012 ühe andmeteta TCP-ühenduse
  aadressil 127.0.0.1 pordilt 19472 porti 18446. Mõlemad pooled sulguvad.
  Katsejuht nõuab süsteemikõnede jäljes täpselt üht õnnestunud ühendust.
  Mõõtja ei tea selle ühenduse porte. Kõik lisapaketid on seletamatud
  ka siis, kui paketipesa ja liidese loendurid on omavahel kooskõlas.

Lõppnäidu K üle otsustab katsejuht katse nime teadmata. Puuduv näit,
loenduri vähenemine, loendurite lahknevus või lisaliiklus peatab töö.
Pärast peatust tohib teha ainult diagnostikat ja koristust. Mõõtja kontrollib
ka K ja töövahemiku lõpu vahele jäävaid pakette. Tavakatse lõppkokkuvõte
peab vastama samale algsele näidule. Puuduliku protsessijäljega katsete
arvestus jääb diagnostiliseks.

Mõlemas veakatses peavad nelja rolli väljumiskoodid olema nullid,
järglaste jälg täielik ja näidisserveris täpselt üks kehtiv GET.
Logis peab olema `WORK_REJECTED` koos näitudega, edukas B3 järelkontroll
ja `B6_STOP` täpse põhjusega. Mõõtja peab ka ise lõpetama koodiga 70
ning teatama vastavalt `counter-reset` või `unattributed`. Üldine
ajalõpp või muu viga katset ei kinnita. Kummaski katses ei tohi olla
`METER_PASS` ega `SPLIT_PASS` rida, uut luba ega korduspäringut.

## Katselogide privaatsus

Kõik 44 katset käivad läbi `log_guard.py`. Dockeris on kõigil kolmel
konteineril logide salvestamine välja lülitatud ja seadet kontrollitakse
enne kasutamist. Protsesside juhtteated peavad vastama protokollile.
Töötajate veaväljund on suletud logimisele. Nelja vaatleja ajutistes
jälgedes on Linuxi protsesside ja rollide numbrid, sündmused ja loendurid.
Jäljed loetakse enne ajutise kataloogi kustutamist uuesti üle. Oodatud
mõõtmisvead kontrollitakse eraldi. Üle jäänud väljund peatab katse.

Kõigis 26 reklaamiga katses kontrollitakse salvestatud sihtaadressi,
reklaamija, pealkirja, kirjelduse ning omaniku ja profiili tunnuseid.
Viis tahtlikku vigast päringuparameetrit tekitavad serveris vead.
Katse nõuab, et iga väärtus oleks andmebaasikliendi saadud veateates.
Kaheksas avariitaaste katses korratakse proove pärast taaskäivitamist.
Kokku peab olema 170 sellist viga. Veateateid ei trükita.

PostgreSQL-i ühenduste ja avariitaaste tõendid peavad alles jääma.
SQL-lauseid, parameetreid ja tavapäraste vigade tekste ei logita.
Pärast taaskäivitamist peab sama logifaili algus säilima muutumatuna.
Pärast lõplikku seiskamist kontrollib omanik kogu privaatset logifaili
enne kustutamist, ka varakult peatunud katsetes. Otsitakse sihtaadresse,
sisutähiseid, veebilehe näidisteksti, UUID-sid ja valitud kodeeringuid.
Puudulik logi või puuduv kontrollitulemus ei sobi.

Katsejuhi kogu väljund hoitakse enne avaldamist mälus. Lubatud ridade
väljad ja väärtused on failis `log_schema.py`. Tundmatu rida, vale
`LOG_PASS` või ootamatu veaväljund jätab kogu aruande avaldamata.
Veaotsinguks saab näidata ainult kindlaid lähtefailide nimetusi ja
reanumbreid. Katse ei hõlma WAL-i sisu, kõiki võimalikke kodeeringuid,
GitHubi taristu siselogisid ega Productionit.

## Ajutiste andmete eemaldamine

Igas 44 katses kontrollitakse, et konteineri `/tmp` ja `/dev/shm` oleksid
alguses tühjad mälupõhised failisüsteemid. Enne töötajate käivitamist
peavad omanikud leidma katsebaasi andmed, pesa, serverilogi, privaatvõtme
ja sertifikaadi. Õigusi kontrollitakse tavapäraselt. Pärast viimast
logikontrolli ja omanike koristust loetakse mõlema asukoha sisu uuesti.
Tühjust nõutakse enne konteineri eemaldamist ka kõigil varase peatuse teedel.

Ajutised protsessijäljed kirjutatakse jooksutaja privaatsesse mälukataloogi.
Igal jäljefailil peab olema täpselt üks nimi. Pärast failide sulgemist ja
kataloogi kustutamist peab selle asukoha kontroll andma puuduva faili vea.
Puudulik juurdepääs ega katkine sümbollink ei sobi. Alles siis saab katse
rea `CLEAN`. Kõigi katsete järel kontrollib eraldi protsess kogu jooksu
kausta tühjust ja pärast selle eemaldamist ka kausta puudumist.

Lisaks tehakse üks eraldi salvestuskatse. Välisvõrguta konteineris käivitatakse
PostgreSQL ja luuakse katsevõti. Töötav konteiner peatatakse jõuga ilma
tavapärase failikoristuseta. Nõutud on väljumiskood 137 ja kinnitus, et
mälu ei lõppenud. Sama konteineri uuel käivitamisel peavad protsessinumber
ja algusaeg muutuma. Mõlemad mälukataloogid peavad olema tühjad. Selles
katses ei tehta reklaami- ega veebipäringut. See erineb andmebaasi kaheksast
avariitaastest, kus pooleli juhtum peab kuni katse lõpuni säilima.

Ükski katsekonteiner ei kasuta püsivat andmeköidet. Kontrollimiseks luuakse
üks eraldi tühi kohalik Docker-köide, mida ei ühendata ühegi konteineriga.
Köide peab loendis nähtavale tulema ja pärast eemaldamist kaduma. Enne ja
pärast katseid peab köidete loend ühtima. Ükski jooksu eristava tähisega
konteiner ega köide ei tohi alles olla. Võõraid ressursse ei kustutata.
Ajutine ehituskaust kustutatakse enne katseid. `STORAGE_PASS` väljastatakse
koos aruandega alles pärast viimast kontrolli.

See tõendab failide ja ressursside puudumist kontrollitud asukohtades.
Füüsilise andmekandja ülekirjutamist, jooksutaja enda ootamatut kadumist,
Docker-tõmmise ehitusvahemälu ega teenusepakkuja sisearhiive ei kontrollita.
GitHubi jääb piiratud kokkuvõte. Tõmmis ehitatakse enne ajutiste andmete
loomist.

## Kuidas tulemust hinnata

Kahes veel saatmata või pooleli jäänud vastuse katses jälgib `waiting.mjs`
ühenduse sulgemist. Nendes katsetes ei tohi serveri kirjutatud baitide arv
pärast kinnitust muutuda. Kõigis väljastatud loaga katsetes jääb server
kuulama, kuni kõik kliendirollid on lõpetanud. C2 TLS-i tõrgetes ja C3 katkestatud ühenduse üleandmisel on üks
ühendus ja null veebipäringut. Ülejäänud loaga katsetes nõutakse ühte luba,
ühte ühendust, ühte TLS-seanssi ja ühte kehtivat päringut. Iga rolli jälge kontrollitakse
ka pärast kõigi järglaste sulgumist.

Analüsaatori kood 79 tähistab sisendi lõppu esimese dokumendibaidi ootel.
Ka ühe baidi lugemisele järgnev katkestus annab muu koodi ja katse
ebaõnnestub. Pärast viimast kontrollteadet peavad lüüsi ja vahendaja
väljundid katkestuskatses olema tühjad. Päris turvakinnituste salvestamist
ei käivitata. Katse ei väljasta avaldamis- ega navigeerimisluba.

Katses `late` kontrolli järjekorras ridu TAIL_QUEUED, TAIL_METER_STOP,
TAIL_RECEIVED, TRACE_PASS, CANCEL_PASS ja LATE_PASS. Katses `silent` peavad
olema OMISSION_ARMED, COUNT_CHECK, CANCEL_PASS ja SILENT_PASS. METER_PASS kinnitab pakettide arvestust ka katsetes `missing_mid` ja
`missing_end`, kus protsessijälg on puudulik. SPLIT_PASS on lubatud vaid
katses `normal`. Kõik 44 katset nõuavad POLICY_READY
ja CANARY_PASS ridu.
Iga põhikatse kasutab kolme konteinerit. Kõigi eemaldamise
järel peab lõpus olema MEASURE_PASS. Puuduvat mõõtetulemust ei asendata
nulliga. Pärast mõõtja kadumist toetub katse avaja, rollide ja serveri
tõenditele. Usaldame ajutist jooksutajat, Linuxi tuuma ja katsejuhti.
Katse hõlmab lugemata andmeid kohalikus TCP-puhvris. Pilvevõrku ega
päris sihtlehti katse ei kontrolli.
