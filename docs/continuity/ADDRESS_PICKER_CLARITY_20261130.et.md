# Aadressivaliku selgitus — ASUKOHT-1C

Seis: 30.11.2026. Väike kasutajaliidese parandus on eraldatud keskkonnas
ette valmistatud ja kontrollitud. Maci paigaldus, uus commit/push ning
uue versiooni tootmises vastuvõtt on ootel. Lõpliku ZIP-i tervikluse tulemus
seotakse väljastamisel eraldi paketitõendiga. Täpne hetkejärg on
`CURRENT_STATE.json`-is.

## Juba vastu võetud aadressipunkt

Ettevõtte aadressipunkti teostus on commitis
`36a83f4f360c5dede2a436dbe3f88b7d8644d084`, puu
`9d95b80b7910b129e8c0182bb70cc551c4206f1b`, 2572 lähtefaili.

Maci raport
`selqiro-ettevotte-aadressipunkt-20261129-raport-20261129-132011-29534076dae7.json`
on 1 504 820 baiti; SHA-256
`f05cf7a631b50bf17047256f62c585a06abf8c7107a5244c47fa13581fcced92`.
Selles on `complete`, 145/145 testi, edukas Next.js 16.4.6 build, üks
kinnitatud SQL rakendamine, eraldi järelkontroll ja kontrollitud push.
Raporti käsutõendid vastavad nendele tulemustele. Sama commiti Verceli
**Ready / Production** kasutajapilt on eraldi vastu võetud.

30.11 kasutaja viis pilti kell 10.36–10.38 näitavad punkti valimist,
veel salvestamata ja seejärel salvestatud olekut ning täpset markerit
avalikul profiilil. Kasutaja kinnitas, et salvestamine toimib. Need pildid
on `Screenshot 2026-11-30 at 10.36.25.png`, `10.36.40.png`, `10.37.04.png`,
`10.37.43.png` ja `10.38.03.png` sama failinime algusega.

Sellest vastuvõtust ei tuletata peidetud asukoha eraldi tootmiskatset.
Privaatsuse, aegunud vastuste ja õiguste varasemad kohalikud kontrollid
säilivad eelmise väljalaske tõenditena.

## Miks väike parandus on vajalik?

Kasutaja leidis õige aadressi, kuid otsingutulemuse rida paistis tekstina;
kaardi eelvaate avamise tegevus jäi märkamatuks. Parandus näitab selle
sammu jaoks aadressi kõrval eraldi nuppu **Näita kaardil**. Kaardi eelvaates
on esmane nupp **Kasuta seda punkti**. Valitud, veel salvestamata punkti
juures ütleb juhis, et avaldamiseks tuleb kasutada lehe **Salvesta muudatused**
nuppu.

Otsing ja eelvaade ei salvesta profiili. Punkti kinnitamine lisab selle
vormi muudatuste hulka; senine profiili salvestus kinnitab kõik ühe korraga.
Sessiooni, API, andmebaasi ja privaatsuse lepingud jäävad samaks. Parandus
puudutab juhtnuppe, juhiseid ning nende sihitud kontrolli.

## Uus pakett ja üks käsk

Pakett: `selqiro-aadressivaliku-selgitus-20261130.zip`.
Laadi pakett alla, paki see Downloads-kaustas lahti ja käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-aadressivaliku-selgitus-20261130/uuenda.py" --publish
```

Uuendaja kontrollib lähtecommit’i, tegelikku tööpuud/indexit, remote’i,
olemasolevaid sõltuvusi ja vastu võetud aadressipunkti raportit. Seejärel
lisab ta piiratud lähtekoodimuudatuse, kontrollib genereeritud üleandmise
kooskõla, teeb värske build’i ja commit/push-i. Sihitud rakendustestid ning
brauserikontroll tehakse ettevalmistuses; Maci uuendaja neid ei korda.
Andmebaasipäringuid ega SQL-i rakendamist sellesse parandusse ei kuulu.

Lõpus tekib uus unikaalne raport. Saada **SAADA SEE FAIL:** järel näidatud
fail. Peatumisel saada sama käigu raport; kui faili ei tekkinud, saada
**PEATATUD**-rida. Vanu raporteid, päevikuid ega pakette ei muudeta.
Lõpetatud aadressipunkti paigaldajat ei käivitata uuesti.

## Kontrollid ja tootmises vastuvõtt

Uue paranduse 11/11 olemasolevat sihitud kliendi/juhtnuppude kontrolli
läbisid; ebaõnnestumisi, katkestusi ega vahelejätmisi pole. Värske
`npm run build` koos TypeScriptiga läbis Next.js 16.4.6 peal eraldatud
Linuxi kloonis, kasutades sünteetilist `.invalid` Supabase seadistust.
Rakenduses muutuvad ainult kaks UI faili; kahes olemasolevas testifailis
on kohandatud selektorid ja tekstivõrdlus.

Uue paranduse **9/9 Chromium 158.0.8127.0 brauserijuhtu** läbisid.
JS-vigu, kontrollivigu ega allikate muutust ei olnud. Töölaua ja 390px
mobiili kuvatõmmised on visuaalselt üle vaadatud; mobiilis ei ole
horisontaalset ülevoolu. Katse kasutas sünteetilist kontot, RPC-d ja HTTP-d;
välised kaardipäringud katkestati. Päris Geoapify teenust, kaardipaane ega
uut tootmisversiooni see katse ei kinnita. Kaks varasemat brauseri
käivituskatset ei jõudnud kasutusjuhtudeni; lõplik käik kasutas eraldatud
Chromiumi testiruntime’i väljaspool rakendust.

Uue uuendaja **11/11 sihitud kontrolli** läbisid, sealhulgas paketi
sulgemine ja kontrollitud laadimine ning muudetud payloadi tagasilükkamine.
Need kontrollid kasutasid sünteetilist töövoogu ja tegelikke kohalikke
faile; päris Maci, push-i, rakenduse build’i, SQL-i ega võrku ei käivitatud.
Lõpliku väljastatava ZIP-i räside ja lahtipakkimise tulemus on eraldi
paketi kontrolltõend.

Eelmise väljalaske 145 testi ega SQL-kontrolle ei nimetata selle paranduse
uuteks testitulemusteks. Ettevalmistuse build ja brauserikatse ei ole
Maci paigaldus ega uus tootmise deployment.

Pärast uue raporti vastuvõttu ja sama uue commiti Verceli **Ready / Production**
olekut kontrolli järgmist:

1. Aadressiotsingu tulemuses on aadressist eraldi nähtav **Näita kaardil** nupp.
2. Selle nupu vajutamine avab õige punkti kaardi eelvaate.
3. **Kasuta seda punkti** jätab nähtavale juhise salvestada profiili muudatused.
4. **Salvesta muudatused** kinnitab valiku; salvestatud olek ja avaliku
   profiili marker vastavad valikule.

Kui punkt on juba õigesti salvestatud ja uut valikut ei tehta, jääb senine
salvestatud olek alles. Uuendaja ei otsi ega kirjuta ettevõtte aadressi ise.

## Järgmine töö

Pärast selle paranduse vastuvõttu jätkub ASUKOHT-2: aktiivse profiili
asukoha ühekordne eeltäide ainult uue, veel puutumata mustandi alguses.
Käsitsi muudetud ja taastatud mustandite asukohti ei kirjutata üle.
Konto kustutamise tervik ja muud pausil teemad jäävad oma järjekorda.
