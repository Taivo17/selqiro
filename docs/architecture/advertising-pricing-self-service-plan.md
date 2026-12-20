# Selqiro reklaamide riigipõhine hinnakiri ja iseteenindus

20.11.2026 · tootesoovitus uue kasutajajuhise põhjal, mitte rakendatud reklaami- või maksefunktsioon.

## 20.12.2026 täpsustus

Kasutaja kinnitas nõude, et nii reklaamile kui ka esiletõstmisele peab hiljem
saama määrata riigipõhised hinnad. Esiletõstmise suletud hinnastusalus toetab
juba baashinda ja jõustumisajaga riigierandeid. Reklaami hinnakiri ja ostuvoog
pole rakendatud. Kinnitatud stardihinnad ning jagatud paigutuse kavand
on kirjes `docs/architecture/advertising-launch-prices-20261220.md`.
Kasutaja kinnitas üleriigilise reklaami hinnad 200/800/2000 Energyt
1/7/30 päevaks ning kuni ühekuulise ostu piirangu; täpne ülempiir on 30 päeva. Ühine stardihind
avatud riikides ja jagatud paigutuse täpsed tingimused on soovitused.
[Kohaliku reklaami](advertising-local-targeting-20261220.md) hind on lahtine.
[Kõigi avatud riikide reklaam](advertising-global-scope-20261220.md) on eraldi
arutlusel olev toode oma tulevase hinnaga.
Kinnitatud esiletõstmise 100/300/700 Energyt säilib.

Kasutaja kinnitas, et `top_ad` sisu ei pea vastama näitamislehe tavapakkumiste
liigile: spordiklubi võib valida Kuulutuste, Teenuste või Töö lehe. Üks valitud
näitamisleht ei tähenda kõigi kolme lehe ühendpaketti. Tavapakkumiste ja
`featured` otsingureeglid säilivad.

[Sisupoliitikas](advertising-safety-policy-20261220.md) on lisaks poliitilise ja
vägivaldse reklaami keelule kinnitatud stardikeelud relvadele, hasartmängudele,
täiskasvanusisule ning kõrge riskiga investeerimispakkumistele.
[Sisemine AI-kontroll](advertising-ai-review-20261220.md) on arutlusel olev
ettepanek; see ei ole rakendatud ega ava klientidele tasulist AI-teenust.

ca488b7 paigaldab Minu ala kohaliku reklaamimustandi ja eelvaate. See nõuab
olemasolevat sisselogitud omaniku profiili. Allpool kavandatud reklaamimine
ilma avaliku profiilita jääb tulevase ostuvoo nõudeks, mitte valmis omaduseks.

## Täpsustatud suund

Reklaami ja esiletõstmise ost peab olema vaikimisi iseteenindus: kasutaja näeb hinda kohe, koostab reklaami, kinnitab tellimuse ja saab selle olekut ise jälgida. **See asendab eelmise kavandi käsitsi reklaamipäringust alustava põhivoo.** Päringuvorm võib jääda abiks erisoovide korral; hinnapakkumise koostamine ega iga tavatellimuse käsitsi kinnitamine ei tohiks olla teenuse tavapärane eeldus.

Säilib üks sisselogimissüsteem ning võimalus reklaamida ilma avaliku Selqiro profiilita. Eraisik ja ettevõte saavad sama tavapakkumise jaoks sama turuhinna. Reklaamimine on valikuline tasuline võimalus; tavaline avaldamine, otsing ja asjakohasus sellest ei sõltu.

## Hinnakiri kohe riikide kaupa

Alustame iga reklaamitoote ühise stardihinnaga. Riigile saab hiljem määrata eraldi hinna ilma koodi või tellimusvoogu ümber ehitamata. Tavakuulutuse esiletõstmisel ja ülemisel reklaamiribal võivad olla erinevad tootehinnad, kuigi ühe toote stardihind on alguses kõigil avatud turgudel sama.

| Hinnakirja osa | Soovitus |
| --- | --- |
| Turg | Reklaami näitamise sihtriik, näiteks EE või FI |
| Toode | Esiletõstmine (`featured`) või reklaamiriba (`top_ad`) |
| Kestus | Väike arv selgeid ajapakette; alguses võib piisata ühest |
| Baashind | Ühine stardihind kõigi avatud turgude jaoks |
| Riigihind | Valikuline erand, mis asendab selle turu baashinna |
| Kehtivus | Hinnaversioon ja jõustumisaeg |
| Müügivalmidus | Toode ja turg on eraldi sisse/välja lülitatavad |

Riigihinna puudumisel kasutatakse baashinda ainult turul, kus teenus on teadlikult avatud. Puuduv või vale riigikood ei tohi avada kogemata müüki veel toetamata turul. Esialgu ei ole vaja iga linna ja rubriigi eraldi hinnamaatriksit.

**Hind järgib reklaami sihtriiki.** Eestis asuva teenuse esiletõstmine Eestis kasutab Eesti hinnakirja ka siis, kui reklaamija viibib Soomes. Kasutaja IP-aadress, seadme asukoht või maksekaardi päritolu ei muuda selle sama teenuse hinda. Arveldusriik on sihtriigist eraldi andmeväli; makse lõppsumma ja vajalikud maksuarvestuse valikud tuleb enne makset selgelt esitada.

Esiletõstmisel seotakse sihtriik pakkumise lubatud turuga. Eraldi reklaamipaigutuse sihtimise valib reklaamija nähtavalt, järgides sisureegleid ja pakkumise tegelikku kättesaadavust. Reklaamisihtimine ei laienda tavapakkumise nähtavusõigust. Alguses võib üks tellimus hõlmata üht riiki. Kõigi avatud riikide reklaam on eraldi kavand oma fikseeritud hinnaga; riigipõhised sihtimisread ei tähenda selle paketi puhul riigihindade automaatset liitmist. Täpne ulatus, hinnaversioon ja iga riigi saadavus on dokumendis [rahvusvaheline reklaam](advertising-global-scope-20261220.md).

## Energy ja raha peavad jääma arusaadavaks

Säilib olemasolev Energy arvestus ja üks rahakott, mitte eraldi reklaamisaldo. Sama reklaamitoote stardihind võib olla alguses kõigil turgudel sama Energy kogus. Riigipõhine hinnamuutus muudab uue tellimuse Energy hinda; varem ostetud või saadud saldo ühikut ei hinnata selle tõttu ümber.

Kui kasutajal puudub piisav Energy, peab sama tellimusvoog näitama vajalikku lisaostu ja tegelikku rahalist kogukulu. Reklaamija ei peaks minema menüüdest eraldi rahakotti otsima. Olemasolev saldo, kasutatav Energy ja juurde makstav summa tuleb näidata eraldi, et kasutajat ei debiteeritaks kahe süsteemi kaudu topelt.

Erinevates valuutades ei tähenda võrdne stardihind sama arvulist summat. Euroturgudel saab kasutada sama eurohinda; muudes valuutades tuleb kokku leppida fikseeritud kohalik hinnakiri või arusaadav teisendusreegel. Esialgu on lihtsam toetada ainult tegelikult valmis arveldusega turge ja valuutasid. Reklaami Energy hind ning Energy ostupaketi rahaline hind on kaks seotud, kuid erinevat hinnakirja; kasutajale kuvatakse lõpptulemus enne kinnitamist.

## Kuidas hinda hiljem muuta?

Hinnakirja automaatne kuvamine ja tellimuse automaatne lõpuleviimine on esimese versiooni nõuded. Turunõudluse järgi automaatne ümberhinnastamine võib tulla hiljem.

Alguses soovitan perioodilist, näiteks kord kuus tehtavat hinnakirja ülevaatust. Haldur näeb riikide koondmõõdikuid ja saab avaldada uue hinnaversiooni kindlast kuupäevast. See on väike haldustöö paljude tellimuste peale, mitte iga reklaami käsitsi teenindamine.

Vaatame eelkõige:

- tegelikke aktiivseid külastajaid ja reklaami jaoks sobivaid lehevaatamisi;
- piiratud reklaamikohtade või reklaamirotatsiooni täituvust;
- ühe kampaania tegelikke näitamisi, klikke ja kordusoste koondina;
- reklaamijate nõudlust ning ostu lõpuleviimist näidatud hinnaga.

Registreeritud kontode arv üksi ei näita reklaami väärtust. Ka reklaamide arvu kasv üksi ei õigusta hinnatõusu: sama liikluse jagamisel rohkemate reklaamide vahel võib ühe reklaamija nähtavus hoopis väheneda. Seda tuleb lahendada reklaamimahu piirangu ja paketi selge lubadusega.

Hiljem võib kasutada mõnda ette määratud hinnataset. Üleminek vajaks piisavalt pika perioodi andmeid, minimaalset andmemahtu, hinnamuutuse ülempiiri ja võimalust automaatika peatada. Arvestusest tuleb eristada robotliiklus, korduvad testvaatamised ja tühistatud ostud, et need ei moonutaks hinda. Esimeses versioonis ei ole vaja oksjonit, kasutajapõhist varjatud hinda ega igal lehevaatamisel muutuvat hinda.

## Üks lihtne ostuteekond

1. Kasutaja vajutab oma pakkumisel „Tõsta esile” või avab „Reklaami Selqiros”.
2. Olemasoleva pakkumise sisu on eeltäidetud; välisreklaamile lisatakse sihtlink, lühike tekst ja pilt/logo.
3. Näitamislehe, pakutava sihtala ja perioodi valimisel avaneb kohe vastav hinnakiri koos kogukulu ja eelvaatega. Hinna vaatamiseks ei pea kontot looma. Sama avalik hinnakiri on leitav ka eraldi „Hinnakiri” lehelt; pakkumise juurest avades on õige turg ja toode eeltäidetud.
4. Ostu jaoks logib kasutaja sisse ning kinnitab e-posti, kui seda pole juba tehtud. Server kontrollib seejärel omanikku, turgu, sisu avaldamiskõlblikkust, reklaamimahu saadavust ja hinnakirja. Kontrolli saatmine ei lukusta hinda; piiratud kehtivusega lõplik ostupakkumine väljastatakse pärast vajalikku ülevaatust.
5. Kasutaja kinnitab täpse tellimuse. Piisava Energy korral saab süsteem reserveerida/debiteerida seda olemasoleva arvestuse kaudu; puudujäägi ostmine toimub samas loogilises voos.
6. Kinnitatud makse ja kontrollide järel reklaam aktiveerub või saab kokkulepitud algusaja. „Minu reklaamid” näitab olekut, algust, lõppu ja arvestust.

Kui reklaamikoha lubatud maht on täis, näitab süsteem teist perioodi või teist sobivat paketti. Piiratud inventari ei tohi samale ajale müüa rohkem, kui kokkulepitud nähtavusmudel lubab. Jagatud reklaamiriba tuleb müüa jagatud nähtavusena; kindlat klikkide või tehingute arvu ei lubata ilma vastava tooteta.

Kohaliku sihtimise uus ettepanek kasutab samas reklaamikohas kahte rühma:
kohalikud ning riiklikud koos ülemaailmsetega. Ühes vaates kuvatakse üks
reklaam; mõlemale sobivale rühmale jäetakse osa nähtavusest, et kohalikud
reklaamid ei kaoks laiema ulatuse alla. Täpne jaotus, kampaaniate piirid ja
kattuvate sihtalade ning perioodide mahu reserveerimine tuleb enne avamist
lahendada. Varasem kuni kolme kampaania piir kogu riigi kohta ei ole selle
mudeli lähtekoht. Ettepanek ei luba piiramatut müüki ega kindlat nähtavusosakaalu.

## Vajalikud kontrollid, mis säästavad hilisemat käsitööd

- **Fikseeritud tellimushind.** Server väljastab ajaliselt piiratud hinnapakkumise, mis sisaldab turgu, toodet, kestust, hinnaversiooni ning täpset Energy/rahasummat. Kehtivuse lõppemisel näeb kasutaja uut hinda ja kinnitab selle teadlikult. Makstud tellimuse hind ja kestus ei muutu hilisema hinnakirjamuutusega. Kehtiva pakkumise alusel alustatud maksesessioon seotakse sama hinnaversiooniga; hilinenud kinnitatud makset ei hinnata uue hinnakirja järgi ümber.
- **Üks ost, üks kulu.** Sama nupu kordus, võrguühenduse katkestus või korduv makseteade ei loo uut kampaaniat ega topeltdeebetit. Kinnitatud makset loetakse serverist; brauseri naasmine „Õnnestus” lehele ei ole maksetõend.
- **Makse ja aktivatsiooni lahendus.** Makstud, kuid aktiveerimata tellimus jääb nähtava olekuga taastatavaks. Kui avaldamine ei õnnestu kokkulepitud tingimustel, rakendub eelnevalt määratud vabastamise/tagastamise reegel. Tagastus seotakse tegeliku makse või Energy kuluga; tasuta boonus-Energy ei muutu rahaliseks väljamakseks. Nii ei pea kasutaja toe kaudu kadunud makset taga otsima.
- **Automaatsed tavakontrollid.** Faili ja lingi vorming, lubatud siht, omanik, aktiivne pakkumine, koguselised piirid ja vajalikud kinnitused kontrollitakse enne ostu. Sama turvaline pilditöötlus sobib ka reklaampildile.
- **Inimene tegeleb eranditega.** Tuvastatud risk, vastuoluline sisu, kasutajate kaebus või vaidlus võib minna ülevaatusse. Kasutaja täidab ka sellise reklaami veebis lõpuni; olek ja järgmine samm on nähtavad. Võimaluse korral lahendatakse sisuline kontroll enne lõplikku debiteerimist. Kõiki uusi reklaame ei saadeta automaatselt e-kirjavahetusse.
- **Muutmine pärast kinnitamist.** Sihtveebilehe või reklaamisisu oluline muutmine peab käivitama vajalikud kontrollid uuesti, et heaks kiidetud reklaami ei saaks hiljem teiseks muuta.
- **Otsingu jõudlus.** Avaldatud hinnakiri on vahemällu salvestatav; müügitehing kontrollib serveris kehtivat versiooni. Hinnamõõdikud arvutatakse koondina taustal. Iga otsing ei arvuta hinda, ei reserveeri Energyt ega kirjuta kampaanialedgerisse.

Tavapakkumiste ja `featured` otsingu, kategooria ning riigi/piirkonna reeglid
säilivad. `top_ad` järgib valitud näitamislehte ja lubatud sihtala; selle sisu
ei pea vastama otsinguteemale ega lehe tavapakkumiste kategooriale. Blokeerimise,
kehtivuse ja lubatud sisu nõuded kehtivad ka reklaamile. Esiletõstetud pakkumine
võib olla eraldi reas ja tavaloendis ühe korra loomulikus järjekorras;
reklaamija kontotüüp ega maksmine ei muuda neid nähtavusreegleid.

## Mida vundamendis praegu arvestada?

Praegu piisab neljast arhitektuuriotsusest: avalik profiil on reklaamija jaoks valikuline; reklaami sihtriik on arveldusriigist eraldi; ost kasutab versioonitud hinnakirja; reklaami täitmine kasutab olemasolevat Energy arvestust ja üheselt seostatavat tellimust. Hinnakirja ja täisostuvoo rakendamine jääb reklaamietappi pärast profiili ning õiguste korrastamist.

Kinnitatud hinnanumbrid asuvad 20.12 stardihindade dokumendis. Käesolev kavand
ise ei ava hinnakirja, makseid ega reklaame; tasulise tootmispääsu seadistus
ja rahvusvahelise arvelduse eeldused jäävad eraldi tööks.


## Tehniliste põhimõtete allikad

Toote hinnaversiooni ja teenuse eraldi hoidmist ning hinnakirja vahemällu salvestamist toetab ka Stripe'i ametlik hinnakataloogi dokumentatsioon. Seal muudetakse hinda uue hinnaobjektiga ning vana hinna ajalugu säilib. Selqiro riikide, Energy ja ajapakettide valikud on käesoleva kavandi tooteotsused, mitte Stripe'i nõue.

Automaatse tellimuse täitmise dokumentatsioon nõuab serveris kinnitatud makseolekut ning korduvate/paralleelsete teavituste puhul ühekordset täitmist; ainuüksi brauseri tagasisuunamine ei taga tellimuse täitmist. Need põhimõtted aitavad vältida maksetega seotud käsitööd. See allikakasutus ei määra Selqiro makseteenuse valikut.

Kontrollitud 20.11.2026:

- [Stripe: toodete ja hindade haldus](https://docs.stripe.com/products-prices/manage-prices)
- [Stripe: automaatne tellimuse täitmine](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page)
