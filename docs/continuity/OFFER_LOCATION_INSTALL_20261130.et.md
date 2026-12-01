# ASUKOHT-2 — uue pakkumise asukoha jätkamine

01.12.2026 Europe/Tallinn. 114 lähtefaili on Macis juba paigaldatud ning 555
sihitud rakenduskontrolli, üleandmine ja värske build läbitud. Andmebaasi
eelseisukontroll peatus enne kirjutust ja commit/push-i. Uus piiratud
diagnostika selgitas testbaasist pärinenud võrdlusaluse vea. Allolev jätk kasutab
sama muutmata rakendust ja läbinud tõendeid; uut paigaldust ei alustata.

## Mis muutub

Uue tavakuulutuse, teenuse ja töö- või ülesandepakkumise vorm alustab aktiivse
profiili kinnitatud linnast või piirkonnast. Näiteks Paide profiiliga saab uue
jalgrattakuulutuse asukohaks Paide. Selle kuulutuse koha võib muuta Tartuks;
profiil jääb Paidesse ning järgmine uus kuulutus alustab taas Paidest.

Eeltäide tehakse ainult puutumata uue mustandi alguses. Käsitsi muudetud või
tühjendatud koht, taastatud mustand ja poolelioleva avaldamise valik säilivad.
Iga pakkumine salvestab oma kinnitatud asukoha. Hilisem profiili muutmine ei
liiguta olemasolevaid pakkumisi. Riigi või kohateksti muutmisel tuleb uus koht
valida soovituste loendist; vorm eristab teksti kinnitatud valikust.

Ettevõtte täpne aadress jääb profiili eraldi teadlikuks valikuks. Pakkumisele
kopeeritakse ainult linn või piirkond. Vanu pakkumisi ei geokodeerita ega
täideta automaatselt. Hobuste eraldi avaldamistee säilib. Lähedusotsing ja
ajutine teenusekoht järgnevad eraldi etappides.

## Üks jätkamiskäsk

Paki uus `selqiro-pakkumiste-asukoha-jatk-20261201.zip` Downloads-kausta nii,
et tekib kaust `selqiro-pakkumiste-asukoha-jatk-20261201`. Käivita ainult:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pakkumiste-asukoha-jatk-20261201/jatka.py" --publish
```

Jätk kontrollib tegelikku haru, HEAD-i, kogu tööpuud ja indexit, remote’i,
varasemaid vastuvõtutõendeid ning täpseid 11.22 STOP- ja 12.03 diagnostikaraporteid.
Vanad failid ja päevikud jäävad muutmata. Algse 114 faili sees muudetakse ainult
läbi vaadatud SQL-i võrdlus-/koostefaile ja ajakohaseid dokumente. Rakenduse ning
tegeliku SQL-teostuse baidid jäävad samaks. Läbinud 555 testi ja build’i ei
korrata; nende logid, sõltuvused ja build’i failid kontrollitakse räsidega ning
muudetud üleandmine kontrollitakse eraldi.

Parandatud võrdlus nõuab täpset tegelikku eelseisu. See arvestab kuulutuse ID
identity-omadust ning olemasolevaid hinna-, tühjendamis- ja otsingupäästikuid;
midagi ei eemaldata ega muudeta tootmises testbaasi sarnaseks. Profiili,
aadressi, töö, kõigi 53 varasema funktsiooni ja muude sõltuvuste kontrollid
säilivad. SQL-i uus teostus rakendub ühe tehinguna; päris pärast-COMMIT
kinnitusele järgneb sõltumatu lugemiskontroll. Kadunud kinnitus ei luba
kirjutuse kordamist ega avaldamist. Kinnitatud käik teeb commit/push-i pealkirjaga
**Copy confirmed profile location into new offer drafts**.

Raporti lõpus ilmub `SAADA SEE FAIL: <täpne absoluutne tee>` ja Finder valib
selle uue JSON-faili. Saada sama fail ka peatumisel. Kui raportit ei loodud,
saada `PEATATUD`-rida. Uus jätk on ühe käiguga: olemasolevat raportit ei kirjutata
uuel käivitusel üle. Ära korda vana uuendajat, diagnostikat ega uut jätku
katkestuse parandamiseks.

Raport mõõdab lisaks ketta koguruumi ja vaba ruumi. Failide loetelu ei koguta
ning faile ei tõsteta ega kustutata. Käesoleva töö täpsed varasemad raportid ja
päevikud peavad alles jääma, sest jätk kontrollib neid.

## Pärast sama commit'i Ready / Production olekut

Kontrolli üht tegelikku kasutusteed igas kolmes vormis:

1. Aktiivsel profiilil on kinnitatud linn või piirkond. Ava uus tavakuulutus,
   uus teenus ja uus töö/ülesanne: iga puutumata vorm alustab sellest kohast.
2. Muuda ühe pakkumise koht teiseks soovituste loendist valitud kohaks ja
   salvesta pakkumine selle vormi tavapärase tegevusega. Avaldamine jääb
   vastava vormi seniseks eraldi tegevuseks, kui see on seal eraldi.
3. Kontrolli salvestatud pakkumise asukohta. Profiili põhiasukoht peab jääma
   endiseks. Järgmine täiesti uus mustand peab saama jälle profiili algkoha.
4. Jätka varem alustatud mustandit või pooleliolevat avaldamist: selle valik
   peab säilima ka siis, kui profiili põhiasukoht on vahepeal muutunud.
5. Riigivahetuse järel vali sellesse riiki kuuluv koht. Kui kontol on mitu
   olemasolevat profiili, kontrolli ka nende eraldi algasukohti ja mustandeid.

Kui kohavaliku tõend on enne esimest salvestust aegunud, peab vorm säilitama
sisu ja paluma koha uuesti valida. Võrguveaga ebaselget salvestust ei käsitleta
automaatselt ebaõnnestunud uue katsena.

## Tõendite piir

Pakett sisaldab täpsete failiräsidega rakenduse, PostgreSQL-i, brauseri,
build'i ja uuendaja ettevalmistustõendeid. Kohalik PostgreSQL kasutas
sünteetilisi kontosid ning tegelikke säilinud salvestusfunktsioone. SQL-i
paigaldusümbrise katses kontrolliti päris uut kataloogi ja tehingupiire;
vana tootmise eelseis asendati ainult katse mälus ning muutmata tootmispäring
pidi puuduliku katsebaasi tagasi lükkama. Seda ei nimetata tootmise kontrolliks.

Brauseris kontrolliti päris ühise valija ja tavakuulutuse elutsüklit ning
töövormi React StrictMode'i ja konteksti taastamist. Võrk ja kontod olid
sünteetilised. Teenuse toimetaja, taastamine ja salvestus olid kaetud sihitud
kliendi- ning andmebaasikatsetega. Päris Geoapify, kasutaja kontode ja kõigi
kolme tootmise salvestustee vastuvõtt jääb ülalolevaks paigaldusjärgseks sammuks.

Konto kustutamise tervik jääb pausile. Täpne seis ja üks järgmine tegevus on
`CURRENT_STATE.json`-is; sellest genereeritakse loetav üleandmine.
