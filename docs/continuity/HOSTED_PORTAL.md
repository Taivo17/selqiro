# Tavakuulutuse ajaraport ja piltide kinnitamise parandused

Pakett: **selqiro-kuulutuse-ajakulu-20261208**

Kinnitatud lähteversioon: **e2f5c4a**.

Uue commit'i pealkiri: **Measure listing publication and reuse verified image steps**.

## Mis muutub?

Tavakuulutuse avaldamise juurde tuleb teenusega võrreldav „Salvestamise ajad”
ja allalaaditav **selqiro-kuulutuse-ajakulu.json**. Mõõtmine hõlmab „Avalda”
või „Jätka” vajutamisest kinnitatud tulemuseni kulunud aega, sealhulgas
mustandi salvestamise ja tingimuste kontrollimise ootamist. Piltide
valmisolek vajutamise hetkel ja varem tehtud ettevalmistus on eraldi näha.

Tavakuulutuse pilditee kasutab teenuse olemasolevaid kinnitamise parandusi:
seotud andmebaasitoimingud tehakse koos ning värske kontrollitud
salvestusvastus väldib üht korduvat loendipäringut. Piltide varasem
ettevalmistus ja korduvate faililugemiste vähendamine olid juba ühised.

Piltide sisu, pikkus ja räsi kontrollitakse endiselt tervikuna. Ka omanik,
avaldamise ja pildi seos, tegelik salvestuse lõpetamine ning lõplik
avaldamine vajavad kinnitust. Katkestuste taastamine ja järjestikune töö
säilivad. Tegelik ajavõit selgub pärast paigaldamist tehtud katsest.

Uuendaja kontrollib olemasolevaid andmebaasifunktsioone ja salvestuse
metaandmete lepingut ainult lugemisega. Selle paketiga SQL-i ega sõltuvusi
ei muudeta. Kui kinnitatud lähteversioon või vajalik leping ei vasta
oodatule, peatub uuendaja raportiga.

## Paigaldamine

1. Laadi ZIP alla ja paki lahti kausta **Downloads / Allalaadimised**.
2. Kontrolli, et lahtipakitud kaust on **selqiro-kuulutuse-ajakulu-20261208**
   ja selle sees on fail **uuenda.py**.
3. Käivita Terminalis järgmine üks käsk:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuse-ajakulu-20261208/uuenda.py" --publish
```

Uuendaja kontrollib lähtepuud ja ühilduvust, rakendab failid, käivitab
sihitud testid, üleandmise kontrolli ning värske build'i ja teeb kontrollitud
commit/push'i. Lõpus näitab „SAADA SEE FAIL” täpset JSON-raportit ning
valib selle Finderis. Saada see raport ja sama uue commit'i Vercel
**Ready / Production** kuvatõmmis.

Kui näed **STOP** või ebaselget tulemust, saada selle jooksu raport ja
Terminali lõpp. Sama käsku pole vaja pimesi korrata; olemasolev päevik
säilitab tehtud tegevused ja kontrollitava seisu.

## Esimene ajavõrdlus

Pärast uue versiooni Ready / Production kinnitust ava leht uuesti ning
lisa üks **tavakuulutus** samade kümne fotoga telefonis ja üks arvutis.
Ühtlaseks võrdluseks lase fotode ettevalmistusel enne „Avalda” vajutamist
lõppeda. Raport näitab, mitu fotot sellel hetkel tegelikult valmis oli.

Mõlema katse järel ava „Salvestamise ajad” ja vali „Laadi ajaraport alla”.
Saada mõlemad JSON-failid koos märkega **telefon** või **arvuti**. Laadi
raport alla enne järgmise kuulutuse alustamist või lehe taaslaadimist.
Raportis ei ole kontoandmeid, kuulutuse teksti, pildisisu ega linke.

Võrdleme kogukestust, piltide valmisolekut, failimahtusid, saatmist ja
kinnitamist. Etappide ajad kattuvad ning neid ei liideta kogukestuseks.
Verceli „Ready 26s” näitab koodi paigaldamise kestust, mitte kasutaja
kuulutuse avaldamisaega.
