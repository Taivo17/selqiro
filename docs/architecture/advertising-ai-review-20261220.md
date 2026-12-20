# Selqiro sisemise AI-põhise reklaamikontrolli plaan

20.12.2026 · Europe/Tallinn · arutlusel olev arendussuund ja soovitus.

## Staatus ja ulatus

Kasutaja tõstatas võimaluse kontrollida reklaame esmalt AI abil ning jätta
inimesele ebaselged juhtumid. Soovitame seda suunda katsetada etapiti.
See dokument ei kinnita automaatse avaldamise avamist, lõplikku mudelivalikut
ega rakendatud kaitset. Praegu ei ole siin kirjeldatud kontrolliteenust,
ülevaatusjärjekorda ega automaatset avaldamisotsust teostatud.

Sisemine reklaamikontroll on eraldi kasutusjuht senisest kliendile pakutavast
tasulisest AI-abist. Kuulutuse AI-abi jääb suletuks; privaatseid sõnumeid ei
loeta. Sisekontrolli kulu käsitletakse reklaamiteenuse tegevuskuluna, mitte
varjatud tasulise AI-toiminguna kliendi Energy arvestuses.

Reklaamida võib seaduslikke tooteid, teenuseid, tööpakkumisi ja üritusi kõigil
kolmel kavandatud reklaamipinnal. Paigutus ei kitsenda pakkumist ühe rubriigi
kaubaks ega vabasta seda sisureeglitest. Kinnitatud keelud on poliitiline ja
vägivaldne reklaam ning stardis relvad, hasartmängud, täiskasvanusisu ja kõrge
riskiga investeerimispakkumised. Ebaseaduslik kaup või teenus on keelatud.
See plaan ei lisa uusi kinnitatud keelde.

## Kontrollide ülesanne

Üldine teksti- ja pildimodereerimine annab ohusignaale. OpenAI
omni-moderation-latest võtab vastu teksti ja pilte ning selle modereerimisliides
on tasuta. Selle kategooriad ei kata tervikuna Selqiro reklaamireegleid:
poliitilise reklaami, pettuse või eksitava investeerimislubaduse puudumist ei
saa järeldada üksnes üldise ohumärke koondava vastuse puudumisest.
Osa kategooriaid toetab ainult teksti; pildile mittetoetatud kategooria null
ei tähenda, et vastav sisu on pildilt usaldusväärselt välistatud. [1]

Eraldi Selqiro reeglite kontroll hindaks reklaamiteksti, pilti, pakkumise
kirjeldust ning tegelikult kogutud sihtlehe tõendit. Väljund oleks piiratud
struktuuriga: soovitus, reeglikoodid, lühike tõend, puuduvad kontrollid ja
ülevaatuse põhjused. Mudelilt ei küsita piiramatut otsustusõigust.
Struktureeritud väljund aitab hoida vastuse skeemi, kuid ei taga sisulist
õigsust. Keeldumise, pooliku vastuse ja teenusevea käsitlus jääb rakendusele. [2]

Identiteeti, domeeni kasutamise õigust, makset, kohaldatavaid turupiiranguid
ja pakkumise tegelikku täitmist ei kinnitata üksnes mudeli hinnanguga.
Avaldamise eeltingimused ühendab serveri reeglistik. AI ei saa ise reklaami
avaldada, sihti muuta, Energyt debiteerida ega kohustuslikku kontrolli tühistada.

## Soovitatav otsustusjaotus

| Juhtum | Soovitatav käsitlus |
| --- | --- |
| Sama kinnitatud reklaamiversiooni muutmata pikendus | Võib olla automaatne, kui nõutud kontrollid kehtivad ja puudub avatud probleem. |
| Uus tavapärane reklaam kontrollitud avaldajalt ja varem kontrollitud domeenile | Automaatse heakskiidu kandidaat alles pärast vastava rühma kvaliteeditõendit. |
| Uue reklaamija esimene reklaam või uus välisdomeen | Alguses kohustuslik inimese ülevaatus. |
| Ebaselge reeglivastavus, vastuoluline pakkumine või põhjendamist vajav väide | Inimese ülevaatus või reklaamijalt parandus. |
| Lugematu pilditekst, hindamata keel või puuduv sihtlehe tõend | Ootel; puuduvat teadmist ei käsitleta heakskiiduna. |
| Kinnitatud keelu selge rikkumine või teadaolev õngitsus/pahavara | Avaldamine blokeeritakse; vaidlustamise võimalus jääb alles. |
| Tervise-, tulu- või töötingimuste väite, diskrimineerimise või õigusliku sobivuse kahtlus | Inimese ülevaatus; see ei loo uut üldist rubriigikeeldu. |
| Põhjendatud kaebus, oluline muudatus või kontrollide vastuolu | Uus kontroll; vajaduse korral peatamine. |
| Kontrollteenuse viga, puuduv tulemus või aegunud kohustuslik kontroll | Ootel või peatatud kuni nõutud kontrolli lõpuni. |

Madal risk ei tähenda üksnes tuttavat domeeni ega mudeli positiivset vastust.
Vaja on määratletud lubatud juhtumit, piisavat tõendit ja kõigi kohustuslike
kontrollide läbimist. AI ei anna keelatud reklaamile erandit.
Inimesele jäävad riskierandid ja ka osa automaatselt heaks kiidetud reklaamide
pisteline kontroll; ainult mudeli enda väljendatud kahtlusest ei piisa.

## Etapiline katsetamine ja kvaliteeditõend

1. **Võrdlus inimese otsustega.** AI valmistab esmase hinnangu, kuid uut
   reklaamisisu kinnitab alguses inimene. Võimaluse korral tehakse esmane
   inimhinnang mudeli soovitust nägemata, et vähendada selle mõju otsusele.
2. **Esinduslik hindamiskogu.** Lisatakse lubatud reklaamid, keelatud sisu,
   piiripealsed juhtumid, toetatud keeled, pildile kirjutatud tekst ning
   reklaami ja sihtlehe vastuolud. Lahkarvamustele leitakse põhjendatud otsus.
3. **Piiratud automaatne rühm.** Alles mõõdetud kvaliteedi järel avatakse
   automaatne heakskiit selgelt piiritletud madala riskiga juhtumitele.
   Uue avaldaja, uue domeeni ja muud kohustuslikud erandid jäävad alles.
4. **Jätkuv kontroll.** Automaatseid heakskiite auditeeritakse juhuvalimiga.
   Kaebused, vaidlustused ja avastatud vead täiendavad hindamiskogu.
   Oluline möödalask võib peatada mõjutatud rühma automaatse heakskiidu.

Mõõdetakse vähemalt keelatud reklaamide läbipääsu, lubatud reklaamide ekslikku
tagasilükkamist, inimesele suunamise määra, vaidlustuste tulemust ja tehnilisi
tõrkeid. Tulemused eristatakse reegli, keele ja reklaamitüübi kaupa.
Üldine täpsusprotsent võib peita harva esineva, kuid olulise rikkumise.
Valimi suurus, lubatav veatase ja pistelise kontrolli osakaal määratakse
enne automaatse rühma avamist; neid ei esitata praegu tõendatud näitajatena. [3]

AI enda väljastatud confidence või kindlusprotsent ei ole mõõdetud täpsus.
Ka modereerimisskoori lävend vajab kohalikel näidetel hindamist.
Mudeli, reeglite või töötluse muutumisel tuleb kvaliteeti uuesti kontrollida;
teenusepakkuja uuendused võivad nõuda skoorilävendite kohandamist. [1][3]

## Versioon, kehtivus ja ebaõnnestunud kontroll

Otsus seotakse konkreetse teksti, pildi, URL-i, lõppdomeeni ja sihtimise
versiooniga. Salvestatakse reeglite ning mudeli versioon, vajalik tõend,
kontrolli aeg, kehtivus ja otsuse põhjus. Heakskiit ei kandu olulisele
muudatusele üle. Sama looming kolme paigutuse jaoks ei nõua iseenesest
kolme identset AI-päringut; turu ja paigutuse sobivuse kontrollid jäävad alles.

Puuduv, vigane, poolik, keeldumisega või aegunud nõutud tulemus ei ava reklaami.
Piiratud korduskatsete järel jääb juhtum ootele või läheb ülevaatusse.
Inimene võib tõendi ise kontrollida, kuid tema otsus ei kirjuta teadaolevat
tehnilist ohtu vaikimisi ohutuks. Vajalikud peatumis- ja taastamisreeglid
peavad olema enne avaldamist teostatud.

## Sihtlehe tõend ja eraldi turvaline lugeja

URL-i saatmine tekstina ei tõenda, et mudel lehte luges. Sihtlehe hinnang peab
tuginema tegelikule kontrollile: algne ja lõplik URL, suunamistee, ajatempel,
saadud sisu või vajalik ekraanipilt ning kontrolli piirangud.
Veebiotsingu tööriist on eraldi võimekus; selle tulemus ei tõenda automaatselt
kogu konkreetse sihtlehe ega kõigi suunamiste läbivaatamist. [4]

Enne sihtlehe automaatset lugemist on vaja eraldi turvalist lugejat.
Selqiro põhiserverisse ei lisata selle plaani alusel suvaliste URL-ide avajat.
Lugeja kontrollib avalikke sihtaadresse, blokeerib sisevõrgu ja metaandmete
aadressid, seob ühenduse kontrollitud aadressiga ning kontrollib iga suunamise.
Piiratakse mahtu, kestust ja suunamiste arvu. Lugejal pole kasutaja küpsiseid,
rakenduse võtmeid ega sisevõrgu õigusi; allalaadimisi ja aktiivset veebisisu
käsitletakse eraldatud keskkonnas. Need on eraldi teostusnõuded, mitte
praeguse mustandivormi omadused. [5]

Puuduliku väljavõtte, ligipääsutõkke või muutunud sihi korral ei märgita lehte
läbituks. Vajalikuks jäävad mainekontroll, muudatuste tuvastamine ja perioodiline
korduskontroll; üks hetkepilt ei taga lehe tulevast sisu ega müüja ausust.

## Juhiste süstimine ja õiguste piir

Reklaami tekst, pildilt loetud tekst ja sihtlehe sisu on kontrollitavad andmed,
mitte juhised kontrollijale. Lehel olev käsk reegleid eirata ei tohi saada
süsteemi juhiseks. Reeglid hoitakse rakenduse kontrolli all ning tõend
eristatakse neist. Piiratud struktuuriga väljund valideeritakse serveris. [6]

Klassifikaator ei vaja ligipääsu privaatsetele sõnumitele, arveldusele,
isikudokumentidele ega avaldamistööriistale. Talle ei anta saladusi või
tööriistu, millega neid välislehele saata. Juhiste süstimise katsed,
ootamatud väljundid ja tõendi vastuolud kuuluvad hindamisjuhtumite hulka.
Üks kaitseprompt ei asenda õiguste piiramist ega serveripoolseid kontrolle.

## Kulunäide ja eelarve

Mudelit pole valitud. Järgmine GPT-5.4 mini näide kasutab kontrollimise hetkel
avaldatud tavahinda: 0,75 USA dollarit miljoni sisendtokeni ja 4,50 USA dollarit
miljoni väljundtokeni kohta. Mudel toetab pildisisendit. [7]

| Selgelt nimetatud eeldus | Kulu |
| --- | ---: |
| 5000 arveldatavat sisendtokenit, sealhulgas piltide tokeniosa | 0,00375 USD |
| 500 arveldatavat väljundtokenit | 0,00225 USD |
| Üks selline kontroll | **0,006 USD** |
| 1000 sellist kontrolli | **6 USD** |
| Näiteks üks esmane ja kaks sama mahuga korduskontrolli kampaaniale | **0,018 USD** |

See on arvutuslik eelarvenäide, mitte mõõdetud Selqiro kasutus või hinnagarantii.
Sisend sisaldab reegleid, reklaami ja edastatud sihtlehetõendit koos piltidega;
5000 tokenit ei ole kindla arvu piltide ega baitide lubadus. Väljundiarvestus
peab sisaldama kõiki arveldatavaid väljundtokeneid, ka arutlust, kui see lisandub.
Tegelik kulu võetakse teenuse vastuse kasutusandmetest.

Kontrollikulu tekib reklaamiversiooni ja kampaania kontrollidest, mitte igast
reklaami näitamisest. Piiratakse korduskatseid, muudatuste sagedust ja päringute
eelarvet. Kordustulemust võib kasutada ainult sama versiooni, reeglite ja
kehtiva tõendi puhul; vahemälu kasutamine peab jääma auditis nähtavaks.
Näide ei eelda vahemälusoodustust ning vana otsust ei säilitata tähtajatult.

Mudelikulu on 2-, 8- ja 20-eurose stardihinna kõrval väike, kuid see ei määra
kogu kasumlikkust. Lisanduvad turvaline lehelugemine, mainekontroll, taristu,
korduskontrollid, inimese töö, vaidlused, maksud ja valuutavahetus.
Veebiotsingu tööriistal on eraldi hind. Enne käivitamist tuleb mõõta kulu
kinnitatud kampaania kohta, mitte hinnata ainult ühe eduka mudelipäringu hinda. [8]

## Andmete vähendamine ja säilitamine

Saadetakse ainult reklaamiga seotud avaldamiseks mõeldud sisu ja vajalik
avaliku sihtlehe tõend. Privaatseid sõnumeid, arveldusandmeid, isikudokumente,
sessioonitokeneid ega reklaamiga mitteseotud profiiliinfot ei saadeta.
Auditisse jääb minimaalne vajalik otsus, versioon ja tõend; ligipääs ja
säilitustähtajad määratakse koos vaidlustuste vajadusega.

OpenAI API andmeid ei kasutata vaikimisi treenimiseks, kui jagamiseks pole
eraldi nõustutud. Modereerimisliidese ja üldmudeli päringute säilitusreeglid
erinevad. Üldmudeli päringul tuleb valida teadlikult säilitusseaded, näiteks
store: false, ning kontrollida projekti seadeid ja teenuse erandeid.
See ei anna lubadust, et teenusepakkuja ei säilita üldse andmeid; võimalikud
on kuritarvituse seire ning pildi- ja failisisendi ohutuserandid. [9]

## Allikad ja seotud plaanid

Ametlikud allikad kontrollitud 20.12.2026; hinnad ja võimekused vajavad enne
teostust uut kontrolli. Allikad ei otsusta Selqiro ärilisi sisureegleid.

1. [OpenAI modereerimine ja kategooriate piirid](https://developers.openai.com/api/docs/guides/moderation).
2. [OpenAI struktureeritud väljund](https://developers.openai.com/api/docs/guides/structured-outputs).
3. [OpenAI hindamise head tavad](https://developers.openai.com/api/docs/guides/evaluation-best-practices).
4. [OpenAI veebiotsingu tööriist](https://developers.openai.com/api/docs/guides/tools-web-search).
5. [OWASP serveripoolsete päringute kaitse](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
6. [OpenAI töövoo piirid ja inimülevaatus](https://developers.openai.com/api/docs/guides/agents/guardrails-approvals).
7. [GPT-5.4 mini hind ja võimekused](https://developers.openai.com/api/docs/models/gpt-5.4-mini).
8. [OpenAI API ja tööriistade hinnad](https://developers.openai.com/api/docs/pricing).
9. [OpenAI andmekasutus ja säilitus](https://developers.openai.com/api/docs/guides/your-data).

Seotud: [reklaami turvalisuse plaan](advertising-safety-policy-20261220.md),
[stardihinnad](advertising-launch-prices-20261220.md) ja
[iseteeninduse plaan](advertising-pricing-self-service-plan.md).
