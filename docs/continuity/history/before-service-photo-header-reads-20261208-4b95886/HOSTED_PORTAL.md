# Töökaartide avaldaja profiilipilt

Uus pakett lisab töökaardile avaldaja nime kõrvale 40 × 40 piksli suuruse
ümara profiilipildi või ettevõtte logo. Puuduva või laadimata pildi korral
näidatakse neutraalset esitähe asendust. Kogu kaart avab töö detailvaate.

Sihitud kontroll läbis 11/11 testi ning pakiraamistik 47/47 kontrolli.
Suletud paketi väljastamine nõuab ka täpse lõpliku lähtepuu edukat build’i;
tulemus on ZIP-i proof/validation/build-result.json failis.

Alus on 08.12.2026 vastu võetud **9ac2226**: Maci raport, täielik Git-puu ja
kasutaja sama commit'i **Ready / Production** vaade on kontrollitud.

## Üks Maci käsk

Laadi uus ZIP alla ning paki selle samanimeline kaust Downloads-kausta.
Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-too-avaldajapilt-20261208/uuenda.py" --publish
```

Uuendaja kontrollib kinnitatud lähteversiooni, kogu tööpuud ja indexit,
sõltuvusi ning remote'i. Seejärel paigaldab täpsed failid, teeb sihitud
testikäigu, üleandmiskontrolli ja värske build'i ning commit/push'i.
Lähtekoodipakett ei vaja SQL-i ega sõltuvuste uuendamist.

Lõpus avaneb Finderis selle jooksu JSON-raport ja Terminal prindib
`SAADA SEE FAIL`. Saada raport ning sama uue commit'i Ready / Production vaade.
STOP korral saada sama raport, et jätkata tuvastatud seisust.

## Kujunduse vaatamine

Ava uue Production-versiooni **Töö** loend telefonis ja arvutis. Vaata
olemasoleva eraisiku pildiga kaarti, ettevõtte logoga kaarti ja võimalusel
pildita kaarti. Profiilipildile vajutamine avab sama töökuulutuse nagu
ülejäänud kaart. Uusi testkuulutusi selle kontrolli jaoks pole vaja luua.

Seejärel hindame, kas tavakuulutuste ja teenuste avaldaja nime kõrval
sobiks väiksem, umbes 28–32-piksline profiilipilt.

## Teenuse viimase katse vastuvõtt

Saadetud v2 ajaraporti avaldamine õnnestus 90,1694 sekundiga. Alguses oli
10 pildist valmis 3, töös 1 ja ootel 6. Kohaliku ettevalmistuse päise
lugemise etapp vajab edasist uurimist. Selle sammu töökuulutuse kujundus
teenuse avaldamisaega ei muuda. Eelmist paigaldust või teenusekatset pole
selle paketi jaoks vaja uuesti teha.
