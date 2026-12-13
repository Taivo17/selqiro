# Selqiro — teadete loetavuse parandus

13.12.2026 Europe/Tallinn. Paigaldatud ja vastu võetud alus:
`main 3b8b44432ec798912f04593b110615999787e270`,
puu `da0885d4392232bcf37561a7ec690b79952e5980`.
Portaal: <https://selqiro.vercel.app>.

## Lõpetatud eelmine paigaldus

13.12 jätkamisraport lõppes `complete`, push on eraldi kinnitatud ja
GitHubi main kattub. 43 varasemat testi ning tööüleandmise kontroll
säilisid; üks uus build lõpetas koos sõltuvuslinkide järelkontrolliga.
Kasutaja Verceli pildil on sama commit **Ready 33s / Production**.
Kasutaja kinnitas teate avamist, pisipildist galerii avamist ja fotode
salvestumist. Täpne tõendiulatus:
`announcement-presentation-accepted-20261213.json`.
Eelmisi paigaldus- ega jätkamiskäske ei korrata.

## Uus muudatus

Teated saavad töö sinisest eristuva sooja roosaka tunnusvärvi. Pikk teade
avaneb samas kaardis „Näita kogu teksti” nupust ning sulgub „Näita vähem”
nupust. Foto poolelioleva üleslaadimise juures näidatakse edenemist;
tegelik kinnitamata tulemus jätab senise kontrollinõude alles.

## Üks käsk

Paki `selqiro-teadete-loetavus-20261213.zip` Downloads-kausta. Tavapärases
Selqiro projekti terminalis käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teadete-loetavus-20261213/uuenda.py" --publish
```

See iseseisev pakk ei vaja vanade ZIP-ide kaustu. Paigaldaja kontrollib
tegelikku main-haru, HEAD-i, tööpuud/indexit ja kinnitatud remote'i enne
kirjutusi. Räsiga seotud kandidaat peab olema üks otsene `3b8b444` laps.
Järgnevad täpsed sihitud testid, genereeritud tööüleandmise kontroll,
värske build ja selle väljundite kontroll. Alles seejärel toimub sama
commit'i push ning eraldi remote'i lugemine.

Andmebaasi, Storage'i, sõltuvusi ega keskkonnaseadeid ei muudeta.
Juba kinnitatud samme taaskasutatakse ainult identsete sisendite ja
build'i väljundite korral. Ebaselget build'i ega push'i ei korrata pimesi.
Varem väljastatud pakid, päevikud ja kasutaja muudatused säilivad.

Lõpus prinditakse `SAADA SEE FAIL: <täpne tee>` ja Finder valib sama
uue JSON-faili. Saada see raport. Kui raportit ei teki, saada STOP-rida.
Selle väljalaske draft-PR on ülevaatamiseks; seda ei ühendata enne
paigaldaja lõpetamist eraldi.

## Pärast sama commit'i Ready / Production kinnitust

1. Võrdle Värske info roosakat ja Töö sinist tausta.
2. Ava pikk teade „Näita kogu teksti” nupust ning sulge „Näita vähem” nupust.
   Lühikesel teatel avamisnuppu pole. Proovi sama telefonis.
3. Lisa kaks fotot ja avalda teade. Üleslaadimise ajal peab olema
   „Laadin pilti üles…”, pärast valmimist „Pilt on valmis”. Veateadet
   näidatakse ainult tegeliku kinnitamata tulemuse puhul.
4. Ava avaliku teate teisest pisipildist galerii ja kontrolli sulgemist.

Seejärel jätkub kokkulepitud Uudiste vaade: aktiivse profiili enda ja
tema jälgitavate profiilide avalik sisu, serveris piiratud lehekülgedena.
