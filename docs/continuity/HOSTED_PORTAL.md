# Selqiro — töökuulutuse töökindluse jätkamine

## Kinnitatud alus

`f1223b80bfd7475298cb430d871b817f863294fa`, puu
`102dbf975b31176736f1ef017d4a0e65b94c45c4`, 3251 lähtefaili.
08.12.2026 kell 22.38.44 Tallinn: puhas main, 174 testi, build, handoff,
commit/push kinnitatud. Sama versiooni Ready / Production kuvatõmmis ja
hobuse asukoha eeltäite kasutajakinnitus on vastu võetud.

## Üks uus käsk

Paki `selqiro-too-tookindlus-20261208.zip` Downloads-kausta. Veendu,
et samanimelises kaustas on `uuenda.py`. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-too-tookindlus-20261208/uuenda.py" --publish
```

Uuendaja kontrollib tegelikku lähtekoodi, main-haru, indexit, tööpuud,
sõltuvusi ja kinnitatud remote'i, rakendab täpse lähtekoodipaketi, teeb
sihitud testid, handoff-kontrolli ja värske build'i ning commit/push'i.
Andmebaasi, Storage'i ega sõltuvuste paigaldamise toiminguid ei tehta.

Saada lõpus `SAADA SEE FAIL` real nimetatud JSON ja sama uue commit'i
Ready / Production kuvatõmmis. STOP korral saada sama raport ja Terminali
lõpp; säilita päevik ja olemasolev töö. Lõpetatud uuendajaid ei korrata.

## Kasutuskatse pärast uut versiooni

- Lisa üks töökuulutus ning kontrolli kinnitatud tulemust ja avalikku vaadet.
- Ava kohe järgmise töökuulutuse vorm; eelmine sisu ja nõustumine ei tohi
  uude vormi üle kanduda.
- Tavapärane kiire lisamine peab jääma samaks. Aega pole vaja mõõta.

Kui päris kasutuses vastus kaob, kasuta tulemuse kontrolli. Tundmatu tulemus
ei tähenda, et server ei salvestanud. Taastamine kontrollib sama tegevust;
uut kuulutust ei tohi selle asemel automaatselt tekitada.
