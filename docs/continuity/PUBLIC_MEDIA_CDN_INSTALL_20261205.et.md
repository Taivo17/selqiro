# Selqiro — avalike piltide viieminutiline CDN-vahemälu

Seis: 05.12.2026 Europe/Tallinn. Eelmine kerimisparandus `56f8c78` on kasutaja raporti ja Ready / Production kuvatõmmisega vastu võetud. Selle paigaldajat ei korrata. Uus pakett rakendab varem kokku lepitud ligikaudse viieminutilise vahemälu ainult edukatele avalikele piltidele.

## Üks uus käsk

Paki `selqiro-avalike-piltide-vahemalu-20261205.zip` Downloads-kaustas lahti ja käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avalike-piltide-vahemalu-20261205/uuenda.py" --publish
```

Uuendaja kasutab projekti `/Users/taivo/selqiro`. Enne kirjutusi kontrollitakse tegelikku haru, HEAD-i, tööpuud, indeksit, kinnitatud remote’i, lähtefaile ja olemasolevaid sõltuvusi. Seejärel rakendatakse seotud parandus/dokumendid, tehakse sihitud test, üleandmise kooskõlakontroll ja üks värske build ning täpne commit/push.

Uuendaja ei otsi Supabase’i haldusligipääsu ega sisalda SQL-i või Storage’i haldustoiminguid. Rakenduse build ja Giti autentimine kasutavad olemasolevaid seadistusi nagu tavaliselt.

## Saada sama käivituse raport

Lõpus prinditakse `SAADA SEE FAIL: <täpne absoluutne tee>` ja see uus privaatne JSON-fail valitakse Finderis. Saada just see fail ka peatumise korral. Koopia tõrke korral näidatakse kontrollitud originaali, Finderi tõrke korral prinditakse täpne asukoht. Kui raportit ei tekkinud, saada `STOP`-rida. Pärast kirjutustõrget võib viimane säilinud raport olla aegunud; uuendaja märgib selle eraldi. Varasemad päevikud ja koopiad säilivad.

## Pärast uue commit’i Ready / Production olekut

Ava värske leht ja proovi sama kümne pildiga teenust: esimene pilt, pisipildid ja galerii esimene ring. Ava teenus uuesti ning võrdle. Piisab ühest tavapärasest proovist; täpne CDN-päiste ja korduspäringu kontroll tehakse tehnilise järelkontrollina.

Raporti commit/push ja Verceli Ready ei tõenda üksinda CDN-i tööd. Järelkontroll peab nägema sama pildi korduspäringul `HIT`-i ja sama failiräsi. Esimene päring tühja või aegunud vahemällu vajab endiselt serverit. Pärast ligikaudu viit minutit tuleb pildi avalik sobivus serveris uuesti kontrollida. Tegelik aegumine ja vea korral vana pildi mitteandmine vajavad oma kontrolli; neid ei loeta kohalikest testidest järeldatuks.

## Mida muudetakse ja milline piir säilib

Kontrollitud edukat avalikku WebP vastust võib Verceli CDN kasutada 300 sekundit. Brauserile ei anta täiendavat positiivset värskusaega. Omanikuvaated ja vead säilitavad senise no-store käitumise. Serverisse jõudev päring teeb endiselt valmisoleku, avaliku seose, failiräsi ja nähtavuse järelkontrollid. CDN-i tabamus kasutab varem kontrollitud vastust.

Viie minuti piir algab sisuliselt pildi praeguse avaliku seose lubatavusest ja vahemälu täitmisest. Kui sisu peidetakse, aegub või selle pildiseos eemaldatakse, võib varem lubatud vastus jääda kättesaadavaks allesoleva vahemäluaja lõpuni, lisaks poolelioleva päringu taluvus. Juba ekraanil või alla laaditud pilti see tagasi ei võta.

Konto sulgemine on endiselt eraldi pooleli olev töö. Konto halduspiirangu ja pildiseose õiguste täielik ühtlustamine vajab enne konto eemaldumise lubadust eraldi SQL-parandust ning kontrolli. Vana otse-Storage-sisu, 60 s otsingu/detaili vahemälu, testsisu kustutamine ja 100 000 kasutaja koormustõend jäävad eraldi. Seda paketti ette valmistades kasutaja sisu ei muudetud.
