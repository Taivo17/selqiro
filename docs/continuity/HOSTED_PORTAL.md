# Hobusekuulutuse lisamise ajaraport

## Senine tulemus

Tavakuulutuse paigaldus b1194b8 ja sama versiooni Ready / Production on
saadetud raporti ning kuvatõmmise järgi kinnitatud. Kümne fotoga avaldamine
võttis telefonis **55,18 s** ja arvutis **50,08 s**. Mõlemal olid kõik
fotod Avalda hetkel valmis. Erinevus oli **5,10 s**. Need on üksikud
kasutuskatsed; nende põhjal ei saa määrata kindlat kiiruse alampiiri.

## Mida uus pakett teeb

Hobusekuulutuse lisamise juurde tuleb **Salvestamise ajad** ning käsitsi
allalaaditav **selqiro-hobuse-ajakulu.json**. Mõõtmine hõlmab Avalda
vajutamisest kinnitatud tulemuseni kulunud aega, sealhulgas piltide
ettevalmistust, saatmist, kinnitamist ja salvestatud kuulutuse lõppkontrolli.

Hobuse praegune piltide ettevalmistus toimub pärast Avalda vajutamist.
See kajastub kogukestuses. Tingimustega nõustumine toimub olemasolevas
vormis enne avaldamist ning jääb sellest mõõtmisest välja.

Pakett lisab ajamõõtmise. Senine salvestamine, fotode kontroll ja
katkestusest taastamine jätkavad sama tööloogikaga. Hobuse võimalikud
kiirendusmuudatused valime hiljem tema tegeliku raporti põhjal.

## Paigaldamine

1. Laadi ZIP alla ja paki lahti kausta **Downloads / Allalaadimised**.
2. Ava lahtipakitud kaust **selqiro-hobuse-ajakulu-20261208** ning veendu,
   et selle sees on fail **uuenda.py**.
3. Käivita Terminalis üks käsk:

```bash
python3 -I -B "$HOME/Downloads/selqiro-hobuse-ajakulu-20261208/uuenda.py" --publish
```

Uuendaja kontrollib kinnitatud lähteversiooni ja kogu lähtepuud, paigaldab
muudetud failid, käivitab sihitud testid, üleandmise kontrolli ning värske
build'i ja teeb kontrollitud commit/push'i. Andmebaasi selle paketi jaoks
ei muudeta. Lõpus näitab **SAADA SEE FAIL** paigalduse JSON-raportit ja
valib selle Finderis.

Saada paigalduse raport ja sama uue commit'i Vercel **Ready / Production**
kuvatõmmis. Kui tuleb STOP või ebaselge tulemus, saada jooksu raport ning
Terminali lõpp; säilita sama jooksu failid.

## Hobuse lisamise mõõtmine

Pärast uue versiooni Ready / Production kinnitust ava leht uuesti.

1. Lisa hobusekuulutus samade **10 fotoga**, mida kasutasid tavakuulutuse
   katses, ning täida hobusevormi nõutud väljad.
2. Vajuta Avalda ja oota kinnitatud tulemust.
3. Ava **Salvestamise ajad** ja vali **Laadi ajaraport alla**.
4. Tee sama katse teises seadmes. Saada mõlemad JSON-failid koos märkega
   **telefon** või **arvuti**. Kui kasutad erinevaid fotosid või pildikogust,
   lisa see märkus võrdluse juurde.

Laadi kumbki raport alla enne järgmise kuulutuse alustamist või lehe
taaslaadimist. Raportis on kestused, loendurid ja baitide mahud; kontoandmeid,
kuulutuse teksti, pilte ega linke seal ei ole ning raportit ei saadeta
automaatselt.

Võrdleme eraldi kohalikku ettevalmistust, saatmist, kinnitamist ja lõppkontrolli.
Etappide ajad kattuvad ning neid ei liideta kogukestuseks. Verceli Ready aeg
kirjeldab koodi paigaldamist, mitte hobusekuulutuse lisamise kestust.
