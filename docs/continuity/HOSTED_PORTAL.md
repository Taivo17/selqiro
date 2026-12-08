# Teenuse piltide ettevalmistus ja eelvaated

Uus lähtekoodipakett lähtub vastu võetud **e6e1c38** versioonist. Teostus ja
86/86 sihitud rakendustesti on valmis. Paketi koostaja nõuab enne suletud ZIP-i
loomist eraldi edukat üleandmiskontrolli ja värsket build’i koos täieliku
lähtekaardiga; tulemused on ZIP-is `proof/validation/` all.
Viimane kinnitatud Production jääb e6e1c38-ks kuni uue Maci jooksu vastuvõtuni.

## Selle sammu tulemus

Teenuse ajaraport eristab Avalda vajutamisel valmis, töös ja ootel fotosid
ning tegelikke ettevalmistuse etappe enne/pärast vajutust. Kohalikud eelvaated
saavad brauseri lazy/async vihjed. Kogukestuse algus, fotode kvaliteet ja täpse
taastamise leping säilivad. Selle paketi tegelikku kiirusevõitu veel ei teata.

## Üks Maci käsk

Laadi suletud ZIP alla ning paki see Downloads-kausta. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-pildiettevalmistus-20261207/uuenda.py" --publish
```

Uuendaja kontrollib kogu kinnitatud lähtepuud, indexit, main-haru, HEAD-i,
remote’i ja olemasolevaid sõltuvusi. Seejärel rakendab täpsed failid ning teeb
ühe sihitud testikäigu, üleandmiskontrolli, värske build’i ja kaitstud commit/push’i.
SQL-i ega Storage’i tegevusi selles sammus ei ole.

Lõpus näitab uuendaja jooksu JSON-raportit Finderis ja prindib `SAADA SEE FAIL`.
Saada see raport ning sama uue commit’i Verceli **Ready / Production** vaade.
STOP korral saada sama jooksu raport; varasemad andmed ja päevikud säilivad.

## Tegeliku ajastuse kontroll

Uuel Production-versioonil piisab ühest teenuse kümne pildiga avaldamisest
telefonis: täida vorm ja avalda tavapäraselt. Ära oota enne vajutust ainult
mõõdiku parandamiseks. Ava Salvestamise ajad ja salvesta allalaaditav ajaraport
enne järgmist kuulutust või taaslaadimist. Kontrolli ka kõigi piltide olemasolu
ning nende järjekorda. Arvuti vana edukat katset pole vaja automaatselt korrata.

Kui teenuse töö on kinnitatud, jätkame tavakuulutuste lisamisajaga. Avaldaja
väike profiilipilt töökaardil on eraldi hilisem kujundusettepanek.
