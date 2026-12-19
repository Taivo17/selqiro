# Rahvusvaheline arveldus ja raamatupidamine

19.12.2026 · Europe/Tallinn · otsustusraam ja teostusettepanek.

Ulatus on Selqiro enda Energy ja esiletõstmisteenuse müük. Kasutajate
omavaheliste kaupade ja teenuste tehingute arveldamine ei kuulu sellesse etappi.
Dokument eristab kasutaja kinnitatud otsuseid, pakutavat arhitektuuri ja
enne avamist lahendatavaid küsimusi. See ei kinnita toimiva maksevoo paigaldust.

## 1. Kinnitatud lähtekoht

| Teema | Kinnitatud otsus |
| --- | --- |
| Konto | Üks Auth konto loob ühe eraisiku **või** ettevõtte avaliku profiili. Alus on 22.11 otsus. |
| Varasem testseis | Olemasolevad mitme identiteediga testandmed säilivad; neid ei ühendata ega kustutata selle töö raames. |
| Müüja riik | Selqiro teenuse müüja ettevõtte riik on Eesti. Juriidiline nimi ja KMKR-staatus on veel täpsustamata. |
| Esimene makseviis | Tavaline Stripe, teenusepakkuja majutatud Checkout, EUR ning kaardi- ja toetatud rahakotimaksed. Konkreetsete meetodite aktiveerimine tuleb seadistada. |
| Rahvusvaheline suund | Arveldus peab toetama välisriikide era- ja ärikliente ning võimalikult automaatset raamatupidamist. |
| Avamise ulatus | Maksevaluuta ega üldhind ei ava iseenesest uut müügiriiki. Kehtivad pakkumiste senised turupiirangud. |

Kinnitatud hinnad pärinevad dokumendist `docs/featured-paid-opening.md`:

| Toode | Kinnitatud hind |
| --- | ---: |
| Energy baasost | 100 Energy / 1 €; eurodes juurdeostu miinimum 1 € |
| Esiletõstmine 1 päevaks | 100 Energy |
| Esiletõstmine 7 päevaks | 300 Energy |
| Esiletõstmine 30 päevaks | 700 Energy |

Need hinnad kehtivad kinnitatud stardiulatuses era- ja ettevõtteprofiilile.
**Maksude sisaldumine eurohinnas või lisandumine sellele on otsustamata.**
Maksuseadistus ei tohi kinnitatud hindu vaikimisi muuta. Enne maksesse viimist
tuleb kinnitada, milline on kliendi lõpphind ja sellest tulenev maksude käsitlus.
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

## 3. Maksukäsitlus — lahendamata otsused ja piirid

**Energy õiguslik liigitus on lahtine.** Tuleb hinnata kasutustingimusi:
kas tegu on ettemakse, ühe- või mitmeotstarbelise vautšeri või muu õigusega;
milleks seda kasutada saab ning kas saaja, maksustamise koht ja maksusumma
on väljastamisel teada. Vautšerite maksustamise aeg sõltub liigitusest. [S1]

Esiletõstmise enda liigitus on eraldi küsimus. Automaatselt veebis osutatav
esiletõstmine võib olla elektrooniline teenus; seda toetavad automaatsuse,
minimaalse inimsekkumise ja veebireklaamipinna tunnused. Kõik reklaamiteenused
ei ole seetõttu automaatselt elektroonilised teenused. [S2]

Sama väärtust ei tohi seadistada vaikimisi maksustuma nii Energy ostmisel
kui ka selle kulutamisel. Valitud käsitlus peab määrama maksusündmuse,
dokumendi liigi, parandused ja seose hilisema teenusega. Raamatupidamise
müügitulu kajastamise hetk otsustatakse sellest eraldi; raha laekumine,
käibemaksu tekkimine ja teenuse osutamine võivad toimuda eri ajal. [S1] [S9]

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
Energy tegeliku suletud kasutusega mudeli jaoks tuleb saada Stripe'i kirjalik
sobivuskinnitus nii tavalisele maksete vastuvõtule kui ka võimaliku Managed
Paymentsi kasutamisele. Krediitide/väärtuse hoidmise piirangud ei luba praegu
Energyt kategooriliselt heakskiidetuks ega keelatuks lugeda. [S12] [S14] [S15]
Managed Paymentsi maksuvastutus katab teenuses määratud riike; mujal võivad
kohustused jääda müüjale. Seda ei käsitleta universaalse maksulahendusena. [S13]

## 5. Makse, Energy ja dokument — teostusettepanek

1. Server loob tellimuse, seob konto/profiili, rahakoti ja pakkumise ning
   säilitab hinnaversiooni, perioodi, maksja andmed ja kinnitatud kogusumma.
2. Maksesse läheb serveri arvutatud rahasumma. Algne pakkumine ja tegevus
   säilivad, et kasutaja saaks pärast juurdeostu sama esiletõstmist jätkata.
3. Server kontrollib Stripe'i kinnituse ehtsust, tegelikku makseolekut,
   summat, valuutat ja tellimuse seost. Brauseri tagasipöördumine pole maksetõend.
4. Makse täitmine ja Energy lisamine on korduskindlad: sama makse ei lisa
   Energyt kaks korda. Eraldi sündmuste kordused ja samaaegsed ostud on kaetud.
5. Esiletõstmise tellimuse täitmine seob Energy kulutuse ja teenuse õiguse
   ühekordse kontrollitava toiminguga. Katkenud töö jääb taastatavaks.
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

- Müüja täpne juriidiline identiteet, aadress, registri- ja maksustaatus,
  arvelduskonto ning võimalikud püsivad tegevuskohad teistes riikides.
- Energy tingimused ja maksuliigitus, esiletõstmise teenuseliik,
  maksusündmus, müügitulu kajastamine ning hinna maksudega seos.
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
