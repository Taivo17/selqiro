# Rahvusvaheline arveldus ja raamatupidamine

19.12.2026 · Europe/Tallinn · otsustusraam ja teostusettepanek.

Ulatus on Selqiro enda piiratud kasutusotstarbega Energy-pakettide ning
esiletõstmise ja portaali reklaamiteenuste müük. Kasutajate
omavaheliste kaupade ja teenuste tehingute arveldamine ei kuulu sellesse etappi.
Dokument eristab kasutaja kinnitatud otsuseid, pakutavat arhitektuuri ja
enne avamist lahendatavaid küsimusi. See ei kinnita toimiva maksevoo paigaldust.

## 1. Kinnitatud lähtekoht

| Teema | Kinnitatud otsus |
| --- | --- |
| Konto | Üks Auth konto loob ühe eraisiku **või** ettevõtte avaliku profiili. Alus on 22.11 otsus. |
| Varasem testseis | Olemasolevad mitme identiteediga testandmed säilivad; neid ei ühendata ega kustutata selle töö raames. |
| Müüja riik ja KM-staatus | Eesti käibemaksukohustuslasest ettevõte 4orBuy OÜ. Kasutaja esitatud ärinimi, registrikood ja KMKR-andmed ühtivad e-Äriregistri ettevõttekaardiga; põhiandmed on allpool. [S22] |
| Eurohinna maksusisaldus | Kasutaja kinnitas käibemaksuga lõpphinnad. Baasost 100 Energy / 1 € ja EUR miinimum 1 € sisaldavad kohaldatavat käibemaksu. |
| Energy kasutusotstarve | Kasutaja kinnitas 19.12 piiratud paketi: ainult Selqiro enda esiletõstmine ja reklaam. |
| Eelistatud maksustamise hetk | Paketi ostmisel, kui selle väljastamisel on maksustamise koht ja kohaldatav käibemaks teada. Üheotstarbelisus vajab sisulist kontrolli. |
| Esimene makseviis | Tavaline Stripe, teenusepakkuja majutatud Checkout, EUR ning kaardi- ja toetatud rahakotimaksed. Konkreetsete meetodite aktiveerimine tuleb seadistada. |
| Rahvusvaheline suund | Arveldus peab toetama välisriikide era- ja ärikliente ning võimalikult automaatset raamatupidamist. |
| Avamise ulatus | Maksevaluuta ega üldhind ei ava iseenesest uut müügiriiki. Kehtivad pakkumiste senised turupiirangud. |

### Müüja arveldusandmed

| Väli | Kinnitatud andmed |
| --- | --- |
| Portaali nimi | Selqiro |
| Juriidiline müüja | 4orBuy OÜ |
| Registrikood | 11926396 |
| Müüja riik | Eesti |
| KMKR-number | EE102375840 |
| KMKR registreeringu algus | 27.05.2021 |

Kasutaja esitas need ettevõtteandmed 19.12.2026. Samal päeval loetud
e-Äriregistri ettevõttekaart kinnitab sama ärinime, registrikoodi,
KMKR-numbrit ja registreeringu algust; lõppkuupäeva ei ole märgitud. [S22]

Arvete ja muude maksedokumentide müüjaks kavandatakse 4orBuy OÜ;
Selqiro on portaali ja teenuse nimi. Arvel kasutatav aadress,
arvelduskontakt ning väljamaksekonto tuleb maksete seadistamisel veel
täpsustada. Stripe'i ettevõttekontroll ja konto seadistamine kuuluvad
eraldi teostusse. Käesolev kirje on müüja põhiandmete ühine allikas.

### Kinnitatud hinnad

Kinnitatud hinnad pärinevad dokumendist `docs/featured-paid-opening.md`:

| Toode | Kinnitatud hind |
| --- | ---: |
| Energy baasost | 100 Energy / 1 €; eurodes juurdeostu miinimum 1 € |
| Esiletõstmine 1 päevaks | 100 Energy |
| Esiletõstmine 7 päevaks | 300 Energy |
| Esiletõstmine 30 päevaks | 700 Energy |

Need hinnad kehtivad kinnitatud stardiulatuses era- ja ettevõtteprofiilile.
**Kinnitatud eurohinnad sisaldavad käibemaksu.** Energy baasostu 1 € on
kliendi lõpphind 100 ühiku eest; maksu sellele juurde ei lisata ega vähendata
maksuosa tõttu saadavaid Energy ühikuid. Esiletõstmise 100/300/700 Energy
baasostuväärtused on seega 1/3/7 € koos kohaldatava käibemaksuga.
Energy kulutamine ei ole selle tõttu teine rahaline ost.

### Käibemaksuga hinna rakendamine

Eesti standardmäär on 19.12.2026 seisuga 24%. Eesti standardmääraga
maksustatava ostu korral on maksueelne summa lõpphind / 1,24 ning
käibemaks lõpphinna ja maksueelse summa vahe. [S19]

| Kliendi lõpphind | Maksueelne osa | Sisalduv KM 24% | Energy baasostuga |
| --- | ---: | ---: | ---: |
| 1,00 € | 0,81 € | 0,19 € | 100 |
| 3,00 € | 2,42 € | 0,58 € | 300 |
| 7,00 € | 5,65 € | 1,35 € | 700 |

Näited on ümardatud sendini ega määra müügitulu kajastamise aega.
Teostus säilitab maksuarvutuse ja arve tegelikud summad ning ümardusreegli.
24% ei kirjutata kõigi riikide ega klientide maksumääraks.

Senise ühise era- ja ärikliendi stardihinna rakendustõlgendus on üks
fikseeritud EUR-lõpphind lubatud turul; selle sees eristatakse kohaldatav
maks. Pöördmaksustamise korral Eesti käibemaksu mitterakendamine ei loo
iseenesest uut B2B allahindlust. Eraldi netohinnakiri või riigihinna muutus
oleks uus hinnastamisotsus. Enne makset näidatakse ostja andmetel põhinevat
täpset kogusummat ja maksukäsitlust.

Stripe Tax toetab fikseeritud koguhinda seadistusega `tax_behavior=inclusive`,
ka pöördmaksustamisel. Käsitsi Tax Rates'i inclusive-määr võib vabastatud või
pöördmaksustatava ostja puhul teoreetilise maksu hinnast lahutada. Need kaks
lahendust pole selles osas samaväärsed; valitud ühendus peab järgima eespool
kirjeldatud hinnareeglit, mitte määrama äriloogikat vaikeseadistusega.
Valuutapõhist `automatic` valikut ei kasutata hinnapoliitika asendusena. [S20] [S21]

Müüja käibemaksukohustus ja hinna maksusisaldus ei kinnita üksinda Energy
üheotstarbelisust; jaotise 3 tingimused jäävad kehtima.

300 Energy tervitusboonus on ettepanek, mitte kinnitatud hinnakirja osa.

## 2. Avalik profiil ja privaatsed arveldusandmed — ettepanek

Avalik nimi, profiilitüüp ja nähtav asukoht kirjeldavad portaalis esinemist.
Maksja juriidilised andmed, arveldusaadress, e-post ja maksunumbrid kuuluvad
eraldi privaatsesse arveldusandmestikku. Neid ei avaldata profiilil automaatselt.
See eristus ei lisa tavakasutajale teise profiili ega identiteedihalduse nõuet.

| Andmed | Otstarve |
| --- | --- |
| Konto ja profiili seos | Serveris kontrollitud õigus rahakotti ja tellimust kasutada. |
| Maksja andmed | Dokumendi saaja ning era-/ärikliendi maksukäsitluse alus. |
| Pakkumise kinnitatud sihtriik | Esiletõstmise hinnakirja ja lubatud turu valik. |
| Maksustamise riik ja selle tõendid | Maksu kohaldamise otsus vastavalt teenusele ning kliendi staatusele. |
| Otsinguriik ja avalik asukoht | Sirvimine ja profiili esitus; ei määra iseseisvalt maksu ega ostuhinda. |
| Maksevaluuta | Kliendilt võetava rahasumma valuuta; ei tõenda kliendi asukohariiki. |

Ettevõtteprofiil üksi ei tõenda pöördmaksustamise õigust. Vajalikud maksunumbrid,
kontrollitulemus ja asukohatõendid salvestatakse konkreetse ostu juurde.
Andmeid küsitakse asjakohase riigi ja tehingu järgi; Eesti isiku- või registrikood
ei ole kõigi välisklientide kohustuslik tunnus.

## 3. Piiratud Energy-pakett ja ostmisel maksustamise eesmärk

**Kinnitatud äriline valik:** ostetav Energy on kasutatav ainult Selqiro enda
esiletõstmise ja portaali reklaamiteenusteks. Esimesena valmib tasuline
esiletõstmine; reklaamide teostus järgneb senisele tööjärjekorrale.
Paketile ei lisandu vaikimisi AI-d, andmeotsinguid ega teiste müüjate teenuseid.

**Eelistatud maksuarhitektuur:** kujundada pakett üheotstarbeliseks vautšeriks
ja määrata maksukäsitlus ostmisel. Teadaolevast kasutusotstarbest üksi ei piisa:
väljastamisel peavad olema teada ka käibe tekkimise koht ning tasumisele
kuuluv käibemaks. Nõuetele vastava üheotstarbelise vautšeri üleandmine
(või varasem ettemakse) on maksusündmus; sama vautšeri eest teenuse osutamine
ei ole uus iseseisev käibemaksutehing. [S1] [S16]

See on valitud suund, mitte Energy lõpliku õigusliku liigituse kinnitus.
Kaks lubatud teenusenimetust ei tee paketti automaatselt mitmeotstarbeliseks,
kui nende maksukäsitlus on väljastamisel üheselt määratav. Kui lubatud
kasutus jätab maksukoha või käibemaksu lahtiseks, ei saa sama paketti
lihtsalt ostmisel maksustatavaks nimetada. [S16]

### Paketi tingimused ja arvestus — teostusettepanek

- Pakett seotakse konkreetse ostja ja ostu ajal kontrollitud arveldusandmetega.
  Sama konto avalik profiil ja privaatsed arveldusandmed jäävad eraldi.
- Energyt kasutatakse ainult müüja enda lubatud nähtavusteenusteks; paketti
  ei kanta teistele kasutajatele ega kasutata nende kaupade/teenuste eest
  maksmiseks. Tavapärast rahaks väljavõtmist ei kavandata. Nõutud tagasimaksed
  ja parandused säilitavad eraldi jälgitava tee.
- Iga ostukogum säilitab ühikud, tegeliku rahalise tasu, valuuta, maksukoha,
  maksukäsitluse ja dokumendi. Hilisem kasutus seostub konkreetse ostuga.
  Koondsaldo ei kaota eri ostude maksustamise ajalugu.
- Ostja riigi või maksustaatuse sisulisel muutumisel kontrollitakse enne vana
  saldo kasutamist selle sobivust. Vana arvet ega selle maksu ei kirjutata
  uute profiiliandmete põhjal ümber.
- Tasuta tervitus- ja kampaania-Energy päritolu on ostetud Energyst eristatav.
  Tasuta grant ei esine rahalise ostu ega kliendi tasutud käibemaksuna;
  kampaania maksukäsitlus hinnatakse selle tegelike tingimuste järgi.
- Uue teenuseliigi lisamine vajab paketi tingimuste ja maksukäsitluse eraldi
  hindamist. Praegune otsus ei laienda juba müüdud pakkide kasutusotstarvet.

### Riik ja teenuse tegelik sisu

Esiletõstmise enda liigitus on eraldi küsimus. Automaatselt veebis osutatav
esiletõstmine võib olla elektrooniline teenus; seda toetavad automaatsuse,
minimaalse inimsekkumise ja veebireklaamipinna tunnused. Kõik reklaamiteenused
ei ole seetõttu automaatselt elektroonilised teenused. [S2]

Ostmisel maksustamise eesmärk ei tähenda kõigile klientidele Eesti käibemaksu
lisamist. Iga ostu käsitlus lähtub müüjast, teenusest ja ostjast.
Raamatupidamises hinnatakse müügitulu eraldi teenuse osutamise järgi;
laekumine, käibemaksu tekkimine ja teenitud müügitulu võivad eri aegadel
kajastuda. Kasutamata teenuseosa arvestust ei kaotata. [S9]

EL-i ärikliendile osutatava asjaomase teenuse puhul hinnatakse saaja staatust,
teenuse saamise kohta ja pöördmaksustamist. Arve peab sisaldama kohaldatavat
maksukäsitlust ja nõutud andmeid; ärikliendi dokumendivajadus ei tõenda
iseenesest Selqiro registreerimiskohustust selles riigis. [S3]

EL-i eratarbija elektrooniline teenus maksustatakse üldjuhul kliendi riigis.
10 000 € erand sõltub muu hulgas müüja asutatusest ainult ühes liikmesriigis
ning asjaomase piiriülese käibe summast nii jooksval kui eelmisel aastal.
See pole kõigi teenuste ega kogu müügitulu üldine maksuvaba piir. OSS võib
koondada asjaomase sihtriikide maksu deklareerimise Eesti kaudu. [S4]
Alates 2025 võib nõuete täitmisel ja erikorraga liitumisel kohalduda ka
piiriülene väikeettevõtete vabastus: EL-i 100 000 € piir, riiklikud piirid
ja muud tingimused vajavad eraldi kontrolli. Vabastus pole automaatne. [S5]

EL-i välistel turgudel hinnatakse kohalikke VAT/GST või muid müügimaksu
kohustusi eraldi. Ühtne PDF ei taga ülemaailmset nõuetele vastavust.
Samas ei laiene iga riigi kohalike ettevõtjate e-arvenõue automaatselt
Eestis asuvale müüjale: kontrollida tuleb konkreetse kohustuse isikulist ulatust.

## 4. Stripe'i roll — kinnitatud algvalik ja võimalik alternatiiv

Algvalik on tavaline Stripe Checkout. Selqiro jääb selles mudelis enda
teenuse müüjaks. Maksu arvutamine, maksuregistreering, deklaratsiooni
esitamine ja maksu tasumine on eraldi ülesanded; automaatne arvutus
ega maksekviitung ei tõenda ülejäänud ülesannete täitmist.

Stripe Taxi otsene EL-i deklareerimisteenus toetab kontrollitud juhendi järgi
Iirimaa **non-Union OSS** skeemi, mitte Eesti ettevõtte **Union OSS**-i.
Viimase jaoks tuleb valida sobiv partner või raamatupidamisühendus.
Ka deklaratsiooni teenus ei tähenda alati automaatset maksude tasumist;
valitud teenuse vastutus ja maksekorraldus tuleb eraldi kinnitada. [S10] [S11]

Managed Payments on võimalik hilisem Merchant of Record alternatiiv.
Eesti ettevõtete riigitugi ei tähenda iga toote automaatset sobivust.
Stripe'i Billing credits juhend lubab tasulisi ja tasuta krediite müüja enda
konkreetsete teenuste tarbimiseks, piirates üldotstarbelist väärtuse hoidmist
ja kolmandatele osapooltele maksmist. See toetab valitud suuna tehnilist
võimalikkust, kuid ei ole Selqiro konkreetse kaupmehekonto või Energy mudeli
sobivuskinnitus. Kehtivad teenuse tingimused ja valitud toote piirangud. [S17]
Enne maksete avamist tuleb tegeliku mudeli sobivus Stripe'iga kinnitada;
Managed Paymentsi sobivust hinnatakse eraldi. [S12] [S14] [S15]
Managed Paymentsi maksuvastutus katab teenuses määratud riike; mujal võivad
kohustused jääda müüjale. Seda ei käsitleta universaalse maksulahendusena. [S13]

Billing credits valmisfunktsioon rakendub juhendi järgi kasutusmõõtmisega
tellimusarvete ridadele, mitte suvalistele ühekordsetele arvetele, ning
krediiti rakendatakse enne maksu arvutamist. Seetõttu ei valita seda
automaatselt ostmisel maksustatud paketi teostuseks. Algne arhitektuur on
Checkoutiga Energy-paki ost ning Selqiro enda ostu- ja kasutusregister;
üheotstarbeliseks kinnitatud paketi sama väärtuse kasutamine ei tekita
teist iseseisvat käibemaksutehingut. [S17] [S16]

## 5. Makse, Energy ja dokument — teostusettepanek

Järgmine voog lähtub ostmisel maksustatavaks kinnitatud paketi mudelist.
Energy-paki ost ja esiletõstmise/reklaami tellimus on seostatud, kuid eraldi
arvestussündmused. Paketi saab osta ka ilma kohe konkreetset pakkumist valimata.

1. Server loob Energy ostutellimuse, seob konto, rahakoti ja maksja ning
   säilitab paketi tingimuste/hinna versiooni, ühikud, maksukäsitluse ja summa.
   Esiletõstmise juurest alustades säilib eraldi teenusetellimus koos pakkumise,
   perioodi ja serveris kontrollitud Energy hinnaga.
2. Maksesse läheb serveri arvutatud rahasumma. Algne pakkumine ja tegevus
   säilivad, et kasutaja saaks pärast juurdeostu sama esiletõstmist jätkata.
3. Server kontrollib Stripe'i kinnituse ehtsust, tegelikku makseolekut,
   summat, valuutat ja tellimuse seost. Brauseri tagasipöördumine pole maksetõend.
4. Makse täitmine, Energy lisamine, maksukanne ja ostudokumendi väljastamine
   on korduskindlad. Sama makse ega teavituse kordus ei loo uut saldot,
   teist müüki või teist arvet. Samaaegsed ostud on kaetud.
5. Teenusetellimuse täitmine seob konkreetsetest ostudest Energy kulutuse
   ja teenuse õiguse ühe kontrollitava toiminguga. Hilisem kasutuskinnitus
   ei tekita sama väärtuse eest uut käibemaksuga ostu. Katkenud töö on taastatav.
6. Raha, Energy ostu, Energy kulutuse, teenuse ja dokumendi seosed säilivad.
   Tagasimakse, vaidlustus või parandus loob jälgitava vastukande.

Väljastatud dokumendi juurde säilitatakse muutumatu arveldusandmete ja
maksukäsitluse hetkeseis, number, kuupäevad, kirjeldus, summad ning vajalikud
maksunumbrid. Ühine andmestik sisaldab müüja ja nõutud ostja juriidilist nime
ning aadressi, ühikuid ja ühikuhinda, tehingu valuutat, maksueelset summat,
maksumäära/-summat või kohaldatavat erandit ning kogusummat. [S3]
Lisanduvad teenusepakkuja viited, dokumendi link ja säilitatav
originaal. Hilisem profiili või aadressi muutus ei kirjuta vana dokumenti ümber.
Vajadusel tehakse algdokumendiga seotud kreeditarve või muu nõutud parandus.

Igal tehingul on üks arvestusliku müügidokumendi väljastaja ja number.
Kui dokumendi väljastab Stripe Selqiro nimel, impordib raamatupidamisühendus
sama dokumendi; import ei loo teist müüki. Kliendile saadetakse dokument
automaatselt ning see jääb allalaaditavaks ostuajaloost.

Üks andmemudel võib anda PDF-i, kviitungi ja riigis nõutava struktureeritud
e-arve. Dokumendi nimetus ja sisu peavad vastama tehingule; maksekviitung
pole automaatselt nõuetekohane käibemaksuarve. Kui struktureeritud e-arve
on sellele müüjale/tehingule kohustuslik, peab väljund töötama enne selle
tehingu avamist. Seda nõuet ei lükata üldise tulevikuplaani alla. [S3] [S6]

## 6. Raamatupidamise ühendus — teostusettepanek

Arvestus seob kliendi kogumakse, maksud, müügitulu või ettemaksekohustise,
teenusepakkuja tasud, tagasimaksed, kreeditarved ja netoväljamakse.
Stripe'i pangaväljamakset ei kirjendata üksinda kogu müügituluna.
Energy ühikute register ja rahaline pearaamat jäävad seostatavaks, kuid
Energy saldo ei asenda tulude, maksude ega kliendikohustiste arvestust. [S8] [S9]

Eelistatud mudeli puhul kajastatakse ostmisel makse, kohaldatav käibemaks
ja kasutamata teenuseosa kohustis. Teenuse täitmise järgi kantakse vastav
maksueelne osa müügitulusse; ajapõhine reklaam või esiletõstmine jaotatakse
teenuse perioodile. Arvestuspõhimõte kinnitatakse kasutatava standardi järgi.
RTJ 10 2026 perioodide redaktsioon ja 2027 algavate perioodide redaktsioon
käsitlevad teenusetulu ajastamist eraldi raha laekumisest. [S9] [S18]
Tegelik ostuhind, võimalik soodustus ja tasuta ühikud peavad olema eristatavad;
kogu saldo korrutamine kehtiva Energy hinnaga ei asenda ostude arvestust.

API või ekspordi adapter viib kokkulepitud kanded raamatupidamistarkvarasse.
Keskne andmemudel ei sõltu ühe kohaliku tarkvara kontokoodidest ega ID-dest;
adapter hoiab väliste kirjete vastendusi ja sünkroniseerimise olekut.
Koondkanded on võimalikud, kui nende aluseks olevad tehingud ja dokumendid
säilivad ning kanne on nendeni jälitatav. Kordussaatmine ei loo topeltkandeid.
Erandid jõuavad lahendamiseks nähtavasse järjekorda. [S7]

Automatiseerimise vastuvõtt peab tõendama makse, kasutuse, paranduse ja
pangaväljamakse kokkulangemist ning erandite taastamist. Eesmärk on korduv
automaatne töö; esmane ühendus ja erandite vastutaja tuleb valida enne avamist.
RPS-i üldine säilitusaeg on 7 aastat vastava majandusaasta lõpust; OSS-i
andmetel 10 aastat tehinguaasta lõpust. Säilitus hõlmab nõutud tõendeid,
mitte ainult ajutist teenusepakkuja dokumendilinki. [S6] [S7]

## 7. Enne tasulise müügi avamist lahendada

- Müüja 4orBuy OÜ arvel kasutatav aadress, arvelduskontakt ja väljamaksekonto;
  Stripe'i konto seostamine sama juriidilise müüjaga ning võimalikud püsivad
  tegevuskohad teistes riikides. Ärinimi, registrikood ja KMKR-andmed on
  eespool dokumenteeritud ja e-Äriregistri ettevõttekaardiga võrreldud.
- Kinnitatud piiratud Energy kasutusotstarbe lepinguline teostus ning
  ostmisel maksustamise eeldused: teenuse tegelik sisu, ostu ajal teadaolev
  maksukoht ja käibemaks. Lisaks müügitulu arvestus ning kinnitatud
  käibemaksuga lõpphinna korrektne rakendamine eri maksukäsitlustes.
- Stripe'i sobivuskinnitus tegelikule Energy mudelile ja konto seadistused.
- Avatud riigid, era-/ärikliendi tõendid, maksuregistreeringud või erikorrad,
  dokumendinõuded ning deklareerimise ja tasumise vastutaja.
- Raamatupidamisühendus, kontode vastendus, koondamise kord, säilitamine,
  tagasimaksete/vaidlustuste käsitlus ja erandite lahendamise omanik.
- Tellimuse, makse, Energy, dokumendi ja aktiveerimise tervikvoo vastuvõtt.

## 8. Teostuse seis ja seosed

Viimane vastu võetud Productioni alus on `a88ae1c`. Hinnastuse mooduli
lähtekood `27818a99b45f50936874b047eb1673d5d9a61002` on eraldi kontrollitud
ettevalmistus. Kumbki asjaolu ei tõenda tasulise maksevoo avamist.
Käesolev kirje on dokumentatsioon: Checkouti, makseühendust, arveldamist,
andmebaasimuudatusi ega raamatupidamiskonnektorit sellega ei paigaldata.

Alusdokumendid: `account-model-lifecycle-20261122.md`, `accounting_payments.md`,
`advertising-pricing-self-service-plan.md` ja `../featured-paid-opening.md`.
Vana arveldusplaani üldist „e-arved/automaatika hiljem” suunda täpsustavad
siinsed kohaldatavad avamisnõuded. Järgmine samm on avatud otsuste lahendamine
ja nende järgi ühe tervikliku makse- ning arvestusvoo ettevalmistamine.

## Ametlikud allikad

Kontrollitud seis 19.12.2026; enne turu avamist kontrollida muutunud nõudeid.

- [S1] EMTA — vautšerite maksustamine.
- [S2] Euroopa Komisjon — elektrooniliste teenuste näidisloend.
- [S3] EMTA — arve väljastamine.
- [S4] Euroopa Komisjon — OSS ja 10 000 € tingimused.
- [S5] Euroopa Komisjon — piiriülene väikeettevõtete erikord.
- [S6] Euroopa Komisjon — OSS-i dokumendid ja säilitamine.
- [S7] Raamatupidamise seadus — alg- ja koonddokumendid ning säilitamine.
- [S8] Rahandusministeerium — RTJ 2, tulude ja kulude eraldi kajastamine.
- [S9] Rahandusministeerium — RTJ 10, tulu kajastamine; 2026 perioodide redaktsioon.
- [S10] Stripe — otsene maksudeklaratsioonide teenus väljaspool USA-d.
- [S11] Stripe — deklareerimise võimalused ja partnerid.
- [S12] Stripe — Managed Paymentsi sobivus.
- [S13] Stripe — Managed Paymentsi maksuvastutuse riigid.
- [S14] Stripe — teenusetingimused, Managed Paymentsi piirangud.
- [S15] Stripe — piiratud tegevusalad ja krediidimudelid.
- [S16] Euroopa Kohus — C-68/23, punktid 35–38: üheotstarbelisuse tingimused ja lunastamine.
- [S17] Stripe — Billing credits, lubatud kasutused ja tehnilised piirangud.
- [S18] Rahandusministeerium — RTJ 10 redaktsioon 2027 algavatele aruandeperioodidele.
- [S19] EMTA — Eesti üldine käibemaksumäär.
- [S20] Stripe — Stripe Taxi maksusisaldus ja fikseeritud lõpphind.
- [S21] Stripe — käsitsi Tax Rates'i vabastuse ja pöördmaksustamise erinevus.
- [S22] e-Äriregister — 4orBuy OÜ ärinimi, registrikood ja käibemaksukohustuslase andmed.

[S1]: https://www.emta.ee/ariklient/maksud-ja-tasumine/kaibemaks/kaibemaksuseaduse-uldpohimotted/vautserite-maksustamine
[S2]: https://taxation-customs.ec.europa.eu/document/download/23d6c227-514b-4742-8907-fbfc051005b3_en
[S3]: https://www.emta.ee/ariklient/maksud-ja-tasumine/kaibemaks/kaibemaksuarvestus-ja-arved/arve-valjastamine
[S4]: https://vat-one-stop-shop.ec.europa.eu/one-stop-shop_en
[S5]: https://sme-vat-rules.ec.europa.eu/sme-scheme/cross-border-sme-scheme_en
[S6]: https://vat-one-stop-shop.ec.europa.eu/one-stop-shop/record-keeping-and-audits-oss_en
[S7]: https://www.riigiteataja.ee/et/dyn/103012025007/id/115032019012
[S8]: https://www.fin.ee/sites/default/files/documents/2020-10/RTJ%202%20N%C3%95UDED%20INFORMATSIOONI%20ESITUSVIISILE%20RAAMATUPIDAMISE%20AASTAARUANDES.pdf
[S9]: https://www.fin.ee/sites/default/files/documents/2020-10/RTJ%2010%20TULU%20KAJASTAMINE.pdf
[S10]: https://docs.stripe.com/tax/file-with-stripe-outside-us
[S11]: https://docs.stripe.com/tax/filing
[S12]: https://docs.stripe.com/payments/managed-payments/eligibility
[S13]: https://docs.stripe.com/payments/managed-payments/tax-compliance
[S14]: https://stripe.com/en-ee/legal/ssa-service-terms
[S15]: https://stripe.com/legal/restricted-businesses
[S16]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex%3A62023CJ0068
[S17]: https://docs.stripe.com/billing/subscriptions/usage-based/billing-credits
[S18]: https://www.fin.ee/sites/default/files/documents/2026-09/RTJ%2010%20%20TULU%20KAJASTAMINE.pdf
[S19]: https://www.emta.ee/ariklient/maksud-ja-tasumine/kaibemaks/kaibemaksumaarad-ja-maksuvaba-kaive/uldine-kaibemaksumaar
[S20]: https://docs.stripe.com/tax/products-prices-tax-codes-tax-behavior
[S21]: https://docs.stripe.com/tax/tax-rates
[S22]: https://ariregister.rik.ee/eng/company/11926396/4orBuy-O%C3%9C
