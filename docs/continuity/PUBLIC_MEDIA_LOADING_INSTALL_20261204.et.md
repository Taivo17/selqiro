# AVALIKUD-PILDID-20261204 — paigaldus ja kasutuse vastuvõtt

## Praegune seis

Eelmine paigaldus `7a716cfd3bb92404c3e5cd4c322a15fb9abed8e3` on lõpetatud Maci raporti ja sama versiooni Ready / Production pildi alusel vastu võetud. Milline Vedu alt lisatud teenus „10 pildi test milline vedu” avaldus kümne fotoga ning jõudis avalikku vaatesse. Aktiivne parandus puudutab piltide ja pisipiltide laadimist.

**Paigalduskandidaat on seotud kontrollitud lähtekoodiga. 42 sihitud katset ja täielik build on läbitud. Parandatud versiooni brauserikatse jäi ettevalmistuskeskkonna piirangu tõttu käivitamata; selle tegelik kasutuse vastuvõtt toimub pärast uut deployment’i. Maci paigaldust, uut commit/push-i ega tootmise paranduse edu pole veel tehtud ega väidetud.**

## Üks uus paigalduskäsk

Lõplik pakett: `selqiro-avalikud-pildid-20261204.zip`. Peata projekti töötav dev-server. Paki valmis ZIP Downloads-kausta lahti ning käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avalikud-pildid-20261204/uuenda.py" --publish
```

Käsk kasutab senist projekti `/Users/taivo/selqiro` ja haru `main`. See kontrollib täpset 7a716 lähtealust, seniseid sõltuvusi ning ainult viimase lõpetatud paigalduse täpset raportit. Seejärel paigaldab see uue paketi loetletud failid, käivitab eraldi kliendi ja serveri sihitud katsed, kontrollib tööüleandmise kooskõla ning teeb värske build’i. Kinnitatud tulemuse korral järgneb üks commit ja kontrollitud push.

Sama paketi uuesti käivitamisel säilivad juba läbitud uued etapid ainult siis, kui lähtekood, kontrolltõendid, sõltuvused ja build’i väljund vastavad endiselt täpselt seotud seisule. Ebaselgeks jäänud käsku automaatselt ei korrata. Eelmise lõpetatud paigalduse päevikut, vanu päringuid, teste ega build’i ei käivitata uuesti.

See pakett ei paigalda sõltuvusi, ei küsi Supabase’i ligipääsu, ei käivita SQL-i ega kirjuta serveris fotofaile. Olemasolevat kümne fotoga teenust pole vaja paranduse paigaldamiseks kustutada ega uuesti lisada.

## Mida uus versioon muudab

- Pisipildid saavad kuni 256-pikslise ning kaardid kuni 768-pikslise kuvasuhet säilitava esituse.
- Kuni kolm taustapilti laadib korraga; valitud suure foto päring algab taustajärjekorda ootamata.
- Pisipildi laadimine, viga ja uuesti proovimine on nähtavad. Sama foto suure pildi edu võib parandada selle kinni jäänud pisipildi ühe piiratud korduskatsega.
- Avaliku nähtavuse ja täpse failiseose kontrollid säilivad ka protsessisisese baitide vahemälu kasutamisel.

## Vastuvõtt pärast paigaldust

1. Saada uue käigu real **SAADA SEE FAIL:** näidatud JSON-raport. See kinnitab käivitatud etapikäsud, lähteversiooni ja uue commit’i.
2. Kontrolli, et Vercelis on **sama uus commit** olekus Ready / Production. Varasema 7a716cf valmidus ei kinnita seda uut parandust.
3. Ava olemasolev [„10 pildi test milline vedu”](https://selqiro.vercel.app/v2/service/42f61136-fb98-43ac-bf10-18b151fe90cd). Kontrolli, et kaardipilt avaneb ja galerii nähtavad pisipildid laadivad piltideks. Keri pisipildiriba lõpuni ning vali ka viimased fotod.
4. Liigu noolega läbi kümne suure pildi. Valitud foto peab vastama pisipildile; suure pildi laadimine peab saama jätkuda ka teiste pisipiltide laadimise ajal.
5. Kui tekib pilditõrge, kasuta selle pildi uuesti laadimise tegevust. Säilita ebaõnnestumise pilt ja konkreetse teenuse link; vea taastumine peab töötama olemasoleva kuulutusega.

Kasutuskatse ja ajamõõtmine on uue paigalduse vastuvõtu osa. Ettevalmistuse välise kontrollkeskkonna mõõdetud 5,55–8,53 sekundit ei ole kasutaja brauseri laadimisaeg. Algse HTTP-tõrke põhjust ei loeta tõendatuks pelgalt uute serverikatsete või väiksemate vastuste tõttu.

## Peatumisel

Ära käivita peatunud uuendajat omal käel uuesti. Säilita terminali peatuse kood ja selle sama käigu raport; saada need kontrollimiseks. Paigaldaja säilitab tehtud töö ja peatub ebaselge protsessi-, lähtekoodi- või tõendiseisu korral. Serveri mahuarvestust, seniseid fotosid ega vanu päevikuid käsitsi ei muudeta. Aktiivne töö jätkub selle konkreetse tõendi põhjal.
