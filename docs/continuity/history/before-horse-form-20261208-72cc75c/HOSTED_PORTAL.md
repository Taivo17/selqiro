# Hobusekuulutuse piltide ettevalmistuse ja kinnitamise parandused

## Mida pakett teeb

Hobuse fotode kohalik ettevalmistus algab pärast fotode valimist, samal
ajal kui täidad vormi. Avaldamisel kasutatakse selle täpse valiku valmis
tulemusi. Kui töö on veel pooleli, oodatakse selle lõppu. Piltide saatmine
algab endiselt avaldamisel.

Server kasutab hobuse puhul samu kolme pildikinnituse parandust, mis on
teenustel ja tavakuulutustel juba olemas. Piltide sisu ja räsi kontroll,
katkestusest taastamine ja salvestatud kuulutuse lõppkontroll säilivad.

## Paigaldamine

1. Laadi ZIP alla ning paki lahti kausta **Downloads / Allalaadimised**.
2. Veendu, et kaustas **selqiro-hobuse-kiirendus-20261208** on **uuenda.py**.
3. Käivita Terminalis üks käsk:

```bash
python3 -I -B "$HOME/Downloads/selqiro-hobuse-kiirendus-20261208/uuenda.py" --publish
```

Uuendaja kontrollib täpset c7d6496 lähteversiooni ja kogu lähtepuud,
vajalikke andmebaasifunktsioone ainult lugemisega, paigaldab paketi failid,
käivitab sihitud testid, üleandmise kontrolli ning värske build’i. Enne
commit/push’i teeb see teise ainult lugemise kontrolli. Andmebaasi sisu,
skeemi ega sõltuvusi selle paketiga ei muudeta.

Lõpus näitab **SAADA SEE FAIL** jooksu JSON-raportit ja valib selle Finderis.
Saada see raport ning sama uue commit’i Verceli **Ready / Production**
kuvatõmmis. STOP või ebaselge tulemuse korral saada sama jooksu raport ja
Terminali lõpp ning säilita jooksu failid.

## Võrdlus pärast paigaldamist

Pärast uue versiooni Ready / Production kinnitust ava leht uuesti ning
lisa hobusekuulutus samade kümne fotoga. Täida vorm tavapäraselt ja vajuta
Avalda. Laadi kinnitatud tulemuse alt alla **selqiro-hobuse-ajakulu.json**.
Tee võrreldav katse telefonis ja arvutis ning märgi, kummast seadmest
raport pärineb. Laadi raport alla enne järgmist kuulutust või taaslaadimist.

Võrdlusalus: telefon **67,07 s**, arvuti **70,22 s**. Need on üksikkatsed,
mitte lubatud kiirusevõit. Uus raport eristab enne ja pärast Avalda tehtud
kohalikku tööd. Etappide ajad kattuvad ning neid ei liideta kogukestuseks.

Telefonis võttis kohalik ettevalmistus varem koos räsimisega 16,09 s,
arvutis 2,54 s. Varasem ettevalmistus võib osa nupuvajutusjärgsest ootamisest
ära hoida; töö ise tuleb siiski teha. Serveri paranduse tegelikku mõju
näitavad uued kinnitatud mõõtmised.
