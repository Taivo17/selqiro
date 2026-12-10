# Selqiro — olemasoleva mustandi fotovaliku parandus

10.12.2026: `main c3185be` on **Ready / Production** ja kasutaja on kinnitanud
uue hobusekuulutuse avaldamist arvutis ning telefonis. Algpildi Storage-parandus
on vastu võetud. Praegune parandus puudutab olemasoleva mustandi fotovalikut.

## Üks käsk

Laadi `selqiro-mustandi-fotovalik-20261210.zip` alla ja paki Downloads-kaustas
lahti. Käivita Terminalis:

```sh
python3 -I -B "$HOME/Downloads/selqiro-mustandi-fotovalik-20261210/uuenda.py" --publish
```

Pakett kontrollib `/Users/taivo/selqiro` täpset `main c3185be` lähtepuud,
indeksit ja kinnitatud remote’i. See teeb privaatse varukoopia, rakendab
fotovaliku lähtekoodi, käivitab üheksa sihitud testi, kontrollib üleandmist,
teeb värske build’i ning seejärel commit’i ja kontrollitud push’i.
Sõltuvusi uuesti ei paigaldata. Kasutaja muudatuse või ootamatu seisu korral
peatus säilitab olemasolevad failid.

Lõpus näitab `SAADA SEE FAIL:` just selle käivituse privaatset unikaalset
Downloads JSON-i ning valib võimalusel sama faili Finderis. Saada see raport.
Kui raportit ei loodud, saada täpne STOP-rida. Varasemad päevikud ja raportid
jäävad alles; väljastatud paketti ei muudeta tagantjärele.

## Pärast uue commit’i Ready / Productionit

1. Värskenda portaalilehte ja ava sama identiteediga **Minu ala**.
2. Ava olemasoleva hobusemustandi **Muuda → Lisa fotosid** ja vali üks foto.
3. Foto eelvaade ja loendur peavad ilmuma. Lõpeta sama mustandi avaldamine
   ning kontrolli, et avalikus kuulutuses on pilt olemas.
4. Saada uue commit’i Ready / Production kuvatõmmis ja selle mustandi tulemus.

Telefoni olemasoleva mustandi teed kasutaja veel proovinud ei ole. Uute
kuulutuste lisamine arvutis ja telefonis on juba kinnitatud.

## Tõendiulatus ja säilitamine

Lähtekood läbis üheksa Node-kontrolli, üheksa tegelike komponentide
Chromiumi juhtu ja värske build’i. Brauseris on Auth/DB lugemisvastused
sünteetilised; kohaliku faili valik ja eelvaade kasutavad päris DOM-i.
Need ei kinnita veel uue paketi Maci paigaldust ega päris mustandi avaldamist.
Tõendid asuvad `tests/horse-draft-photos/proof/` all.

See on ainult lähtekoodi pakett. Varasemaid SQL/Storage-parandajaid ja
diagnostikaid selle sammu jaoks ei korrata. Mustandite kustutamine,
brauseri andmete puhastamine ja vormi uuesti täitmine ei kuulu parandusse.
Olemasolevad mustandid, edukad kuulutused, fotod ja päevikud säilivad.
