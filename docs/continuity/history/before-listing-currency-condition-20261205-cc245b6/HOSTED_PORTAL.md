# Selqiro — kuulutuse jätkamise parandus

Seis: 05.12.2026 Europe/Tallinn. Kinnitatud lähtealus on `8cdde3f`.
Tehinguliigi paigaldusraport, sama commit’i Ready / Production ning neli avalikku
testkuulutust on vastu võetud. Eelmist paigaldajat ei korrata.

## Üks käsk

Laadi `selqiro-kuulutuse-jatkamise-parandus-20261205.zip` alla ja paki Downloads-kaustas lahti. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuse-jatkamise-parandus-20261205/uuenda.py" --publish
```

Uuendaja kasutab projekti `/Users/taivo/selqiro`, kontrollib värskelt haru, HEAD-i,
tööpuud/indexit, kõiki lähtefaile ja kinnitatud remote’i. Seejärel rakendab ta
pakitud failid, teeb 51 sihitud juhtumi kontrolli, tööüleandmise kontrolli ja
värske build’i ning commit/push’i. Andmebaasi ega fotofaile see pakett ei muuda.

Saada lõpus `SAADA SEE FAIL:` real näidatud täpne JSON-raport. Sama käivituse fail
valitakse Finderis. Peatuse korral saada samuti see fail; kui raportit ei loodud,
saada `STOP:` rida. Varem väljastatud pakke ja olemasolevaid päevikuid ei muudeta.

## Pärast selle commit’i Ready / Production

Laadi portaal uuesti. Kasuta sama Milline Vedu kontot.

1. Kui vorm näitab veel ebaselget katset, vajuta **Kontrolli tulemust**. See loeb
   sama katse tulemust. Kui server kinnitab, et katse on jätkatav, kuvatakse eraldi
   jätkamistegevus; juba avaldatud kuulutust uuesti ei lisata.
2. Ava **Lisa järgmine kuulutus**. Uue puutumata vormi riik ja linn/piirkond peavad
   tulema aktiivse profiili kinnitatud asukohast. See peab töötama ka ostu, tasuta
   üleandmise ja rendi valimisel. Kontrolliks piisab ühe järgmise vormi avamisest
   ja selle tehinguliigi vahetamisest; nelja uut täisavaldamist pole vaja.
3. Vali selles uues vormis soovi korral teine koht. Edasine täitmine ei tohi sinu
   valikut profiili asukohaga üle kirjutada. Kui avaldad ühe väikese testkuulutuse,
   kontrolli, et lõpptulemus kinnitub ning järgmine puutumata vorm võtab taas
   profiili põhiasukoha.

Käsitsi valitud Tartu, Tori ja Viisu olemasolevates kuulutustes säilivad.
Terve brauseri salvestusruumi puhastamine, testkuulutuste kustutamine ning kümne
pildi galerii uuesti läbimine ei ole selle kontrolli eeltingimus.

Kui tavalisel avaldamisel jääb tulemus endiselt ebaselgeks, saada nähtava teate
kuvatõmmis ja ütle, kas **Kontrolli tulemust** kinnitas avaldamise. Ära tekita
võrguviga meelega. Kaheksasekundiline järelkontroll ei ole kogu avaldamise ajapiir.

## Järgmine eraldi töö

Pärast vormiparanduse vastuvõttu jätkub V2 poe-rubriigi omanikukontrolliga
lugemistee eraldamine ja kasutuseta laia tabeli SELECT-õiguse sulgemine.
Vana V1 testsisu kustutamine ja suure kasutajakoormuse tõendamine on eraldi tööd.
