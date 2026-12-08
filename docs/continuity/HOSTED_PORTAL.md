# Selqiro — praegune Maci jätkamine

## Kinnitatud alus

`72cc75c6b4db34f30fe587eddd57878f07d48e13`, puu
`1348c3ebd6971aa0cbd2b197257a7b9c7ca83ba9`, 3241 lähtefaili.
08.12.2026 kell 21.16.55 Tallinn: puhas main, 293 testi, build, handoff,
commit/push kinnitatud. Eelmise kiirenduse kaks DB-kontrolli olid ainult
lugemiseks; rakendamisi 0. Uus vormiparandus ei korda neid kontrolle.

## Üks uus käsk

Paki `selqiro-hobuse-vormi-parandus-20261208.zip` Downloads-kausta. Veendu,
et samanimelises kaustas on `uuenda.py`. Käivita projekti Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-hobuse-vormi-parandus-20261208/uuenda.py" --publish
```

Uuendaja kontrollib tegelikku lähtekoodi, main-haru, indexit, tööpuud,
sõltuvusi ja kinnitatud remote'i, rakendab ainult täpse paketi, teeb
sihitud testid, handoff-kontrolli ja värske build'i ning commit/push'i.
SQL-i, Storage'i ega sõltuvuste paigaldamist ei käivitata.

Saada lõpus `SAADA SEE FAIL` real nimetatud JSON ja sama uue commit'i
Ready / Production kuvatõmmis. STOP korral saada sama raport ja Terminali
lõpp; säilita päevik ja olemasolev töö. Lõpetatud uuendajaid ei korrata.

## Kasutuskatse pärast uut versiooni

- Ava lisamine pärast juba avaldatud hobusekuulutust: tulemus ja
  Lisa järgmine kuulutus peavad olema kohe vormi alguses leitavad.
- Järgmise kuulutuse nupu järel avaneb kasutatav vorm ja fookus liigub
  algusse. Eelmise avaldamise tulemust ei näidata redigeeritava tühja vormina.
- Eesti asulaga profiil annab muudetava asula/piirkonna eeltäite.
  Puuduva/välismaise profiilikoha puhul saab asukoha käsitsi sisestada.
- Käsitsi muudetud või tühjendatud asukoht säilib ka hilise vaikekoha
  vastuse korral. Võrdle konkreetset hobust ja hobuse otsingukuulutust.
- Mõlemat põhikäitumist kinnita telefonis ja arvutis. Uus ajaraport on
  võrdluseks valikuline; kiirendus ise jäi samaks.
