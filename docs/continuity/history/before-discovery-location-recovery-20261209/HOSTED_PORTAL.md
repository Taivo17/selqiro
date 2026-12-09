# Selqiro — riigisisese asukohaotsingu paigaldamine

## Kinnitatud alus

`04bf9e0f686424bd7b20eeec42f9c969e831dc95` on vastu võetud: täielik raport,
üks piiratud tabeliõiguste muudatus, eraldi SQL-järelkontroll, commit/push ja
sama commit’i Ready / Production. Aluseks on täpselt 3350 failiga lähtepuu
`fa21d7b4c4f75187c73d9859b94cf81469d55b05`.

See pakett on uus eraldi asukohaotsingu muudatus. Eelmisi uuendajaid ja
andmekogujaid ei korrata. Vana õigusteparanduse päevik ja tõendid säilivad.

## Üks käsk

Paki `selqiro-asukohaotsing-20261209.zip` Downloads-kausta. Seal peab olema
`selqiro-asukohaotsing-20261209/uuenda.py`. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-asukohaotsing-20261209/uuenda.py" --publish
```

Uuendaja kontrollib täpset main-alust, kogu lähtepuud, indexit, remote’i,
paigaldatud sõltuvusi ja oma paketi faile. Võõraid kohalikke muudatusi ei
kirjutata üle. Seejärel paigaldatakse ainult paketi täpsed failid,
käivitatakse sihitud katsed, üleandmiskontroll ja värske build.

Andmebaasi eelseis kontrollitakse värske ainult lugemise päringuga. Ühe
atomaarse SQL-rakenduse kavatsus salvestatakse enne saatmist. See lisab
kontrollitud otsingukoha, praeguste avalike pakkumiskohtade indeksi,
riigipiiriga lugejad ning hobuse asukoha seose. Sõltumatu SQL-järelkontroll
on kohustuslik enne commit/push’i. Ebaselget kirjutuse tulemust ei korrata.

Commit’i pealkiri: `Add country-bounded location search`.
Lõpus prinditakse `SAADA SEE FAIL` koos selle jooksu täpse JSON-raportiteega
ja proovitakse valida sama fail Finderis. Kui Finder ei avane, kasuta
prinditud teed. Saada JSON ja sama commit’i Ready / Production kuvatõmmis.

STOP korral saada uus raport. SQL-i ega päevikut käsitsi ei muudeta ja vana
paigaldajat ei korrata. Sama uue paketi jätkamine peab säilitama ühe
rakendamise piiri ning kinnitama teadmata tulemuse eraldi lugemisega.

## Tegeliku kasutuse kontroll pärast avaldamist

1. Ava Kuulutused, vali Eesti ja otsingukohaks Türi. Kontrolli lähemaid ja
   järgmisi tulemusi; liigu sama koha ja otsisõnaga Teenustesse ning Töö alla.
2. Vali Eesti / Valga. Tulemused peavad püsima Eestis; Läti valimine on
   eraldi teadlik riigivahetus ja tühjendab eelmise keskpunkti.
3. Ava pakkumine ja liigu tagasi. Nähtav lehekülg loetakse värskelt uuesti;
   algusesse naasmiseks on eraldi tegevus. Kontrolli ka rohkemate tulemuste laadimist.
4. Proovi riigivaadet ilma keskpunktita. Siin peavad säilima ka vana tekstilise
   asukohaga pakkumised; neile ei näidata oletuslikku kaugust.
5. Lisa või muuda üks test-hobusekuulutus, vali selgelt asula ja avalda.
   Kontrolli selle asukohta ning leitavust lähedusotsingus. Eesti turupiir säilib.
6. Kontrolli kohapealse töö ning eraldi kaugtöö valikut. Kaugtööle ei anta
   füüsilise vahemaa tähendust. Teenuse kaugus lähtub selle baasasukohast.

V2 tegelik toimimine ja Verceli tulemus jäävad kasutuse kontrolliks.
Sünteetiline PostgreSQL-katse tõendab valitud juhtumeid ja indeksitee olemasolu,
mitte tootmise mahu või miljonite samaaegsete päringute taluvust.
