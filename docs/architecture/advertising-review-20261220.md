# Reklaami salvestatud versiooni käsitsi ülevaatus

20.12.2026 · Europe/Tallinn · käsitsi sisuülevaatuse alus.
Täpsustatud 21.12.2026 kasutaja otsusega: heakskiit ei vaja põhjendust,
parandamiseks saatmine vajab reklaamijale nähtavat selgitust.

## Kasutaja tee

Reklaami koostamise lehel `/v2/my-area/advertising` saab tervikliku kontole
salvestatud reklaami saata kontrolli. Vaja on pilti, reklaamija nime,
pealkirja või valmis bänneri lühikest pildikirjeldust, sobivat HTTPS-sihtlinki,
riiki, näitamise lehte ning kohaliku ulatuse korral kinnitatud keskpunkti.
Pilt ja tekst kujundus vajab ka lühikirjeldust. Poolikut mustandit saab
endiselt salvestada, kuid kontrolli saatmine ootab selle lõpetamist.

Omanik näeb olekut **Kontrollimisel**, **Vajab parandamist** või
**Sisu heaks kiidetud**, otsuse aega ning parandamise korral halduri
põhjendust. Varasemad kehtivad heakskiidumärkused säilivad. Salvestamata muudatused ei
päri serveris oleva versiooni otsust. Teises seadmes muutunud mustandi korral
tuleb laadida praegune salvestatud versioon. Uuesti salvestatud muudatus
muudab varasema kontrolli aegunuks ja vajab uut kontrolli saatmist.

Sama salvestatud versiooni topeltklõps või teise akna saatmine ei loo teist
ülevaatust. Kadunud vastuse järel loetakse olekut; kirjutust ei saadeta
automaatselt uuesti. Omanikuvahetus ja väljalogimine eemaldavad eravaate.

## Halduri töö

Päris ülevaatuse leht on `/v2/admin/advertising`. Senine `/v2/admin`
näidisvaade ei ole selle järjekorra ega otsuste andmeallikas.
Server kontrollib iga toimingu jaoks olemasolevat aktiivset
`public.admin_users` kirjet, konto saadavust ja valitud aktiivset profiili.
Uut administraatorit ega õigust paigaldus ei lisa.

Järjekord näitab kuni 20 praegust ootel versiooni korraga. Haldur avab
reklaami ning näeb sama salvestatud teksti, kujundust, pilti, näitamise
kohta ja sihtlinki. Pilti loetakse autentitud erapäringuga; avalikku või
allkirjastatud pildilinki ei väljastata. Sihtlink on kontrollvaates tekst;
seda ei avata automaatselt.

Haldur saab sisu heaks kiita ilma põhjenduseta või paluda parandust koos
10–1000 tähemärgi pikkuse reklaamijale nähtava selgitusega. Parandamise
tekstiväli mõjutab ainult nuppu „Saada parandamiseks”; heakskiit saadab
põhjenduseks sõnaselge `null`-väärtuse. Heakskiidu nupp ootab pildi edukat
laadimist. Otsus kontrollib serveris ülevaatuse oodatud versiooni ja
praegust mustandit. Vahepeal muutunud reklaamile vana otsust ei kirjutata.
Vastuse kadumisel kinnitatakse halduri otsus ainult sama päringu-ID,
otsuse, põhjenduse (ka `null`) ja ülevaatuse versiooni alusel.

Esmaste ja teiseste nuppude värvid on eraldi: rohelise taustaga esmase
nupu valge tekst ei konkureeri enam valge tausta klassiga. Mitteaktiivsete
nuppude tekst on loetav. Parandamise nupu juures selgitatakse põhjenduse nõuet.

## Sisuotsus ja sihtlingi turvakontroll

Käesolev etapp rakendab käsitsi **sisulise** ülevaatuse. Iga tulemus kannab
eraldi muutumatuid väärtusi `linkCheck: not_configured` ja `publishable: false`.
Need ei ole kasutaja sisend ega halduri ülekirjutatav luba.
Nähtav teavitus ütleb, et sihtlingi turvakontroll on veel ühendamata ja
sisuline heakskiit reklaami ei avalda.

Google Web Risk, sihtlehe eraldatud kontrollija, AI-hinnang, avalik näitamine,
kliki edasisuunamine, periood, hinnastus ja Energy/makse jäävad järgmisteks
etappideks. URL-i süntaksikontroll ei tõenda saidi ausust. Selle etapiga ei
saadeta sihtlehele päringut, ei järgita suunamisi ega laadita välist sisu.
Kliendi tasuline AI-abi ja privaatsete sõnumite lugemine jäävad suletuks.

Halduri sisukontrolli alus on kinnitatud [reklaamireeglite plaan](advertising-safety-policy-20261220.md):
keelatud on poliitiline ja vägivaldne reklaam, pettus ning ebaseaduslik
pakkumine; stardis ka relvad, hasartmängud, täiskasvanusisu ja kõrge riskiga
investeerimispakkumised. Reklaami teema ei pea kattuma näitamise lehega.
Väliste kontrollide tulevane otsustusreeglistik ei tohi tõlgendada puuduvat
tulemust positiivse turvakinnitusena.

## Versioon, õigused ja meedia

Ülevaatus seotakse omaniku, mustandi ID, salvestusrevisjoni,
sisusisese revisjoni, kogu serialiseeritud sisu ja paigutuse, kanoonilise
asukoha ning privaatsesse meediasse salvestatud pildi kirjeldusega.
Andmebaasi kontrollsumma seob selle täpse seisuga. Uus salvestus, pilt,
sobitus või sihtlink muudab varasema tulemuse aegunuks.

Uus `advertising_review_private` skeem hoiab ülevaatuse seost, otsust,
põhjendust ja toimingu sidumist. Loomefailist ega pildist ei tehta teist
säilitavat koopiat. Aegunud versiooni loomeandmeid haldurile ei tagastata;
vana privaatse pildi senine koristus saab jätkuda. Ülevaatuse kirjeldus ja
toimingukviitung jäävad minimaalseks auditiks. Säilitustähtajad ning
vaidlustusvoog tuleb määrata enne reklaamimüügi avamist.

Brauseri rollidel ei ole uue skeemi tabelite lugemis- ega kirjutusõigust.
Kuus piiratud RPC-d on lubatud ainult serveri teenuserollile; need
kontrollivad andmebaasis päris kontot ja õigusi. Teenuserolli võti ei lähe
brauserisse. Halduri pildilugemine kontrollib luba ja sama versiooni nii
enne kui ka pärast privaatsete baitide laadimist ning võrdleb baite
salvestatud kirjeldusega. Kõik vastused on `private, no-store`.

21.12 põhjendusreegli väljalase `advertising-review-decision-v1` lähtub
täpselt paigaldatud `advertising-review-v1` kataloogist. Muutuvad ainult
`reviews_check1` piirang ning olemasoleva otsuse RPC keha. Varasemaid ridu
ümber ei kirjutata; kehtiva tekstiga varasemad heakskiidud jäävad toetatuks.
Otsustaja ja aja nõue, põhjenduse pikkuse kontroll ning õigused säilivad.

Uus väljalase ei kirjuta ümber seniseid mustandi-, profiili- ega
Storage'i reegleid. Uus SQL rakendub ühe kontrollitud tehinguna ainult
tuntud lähtekataloogile; selle tulemus kinnitatakse eraldi lugemisega.

## Kontrolli ja paigalduse piir

Kohalikud rakenduse testid katavad täpse versiooni, sisendi, õiguse,
privaatsed pildid ning ebamääraste vastuste käsitluse. Native PostgreSQL
kontrollid katavad päris funktsioonid, rollid, samaaegsed muudatused ja
valvatud SQL-väljalaske. Offline-pakikontrollid ja üks värske build on
eraldi lähtekoodi tõendid.

Päris konto, Maci paigaldus, sama commit'i Production ning kasutaja
telefonis/arvutis tehtud ülevaatus on hilisemad vastuvõtutõendid. Nende
olekut ei järeldata kohalikust testist ega Verceli Preview build'ist.
