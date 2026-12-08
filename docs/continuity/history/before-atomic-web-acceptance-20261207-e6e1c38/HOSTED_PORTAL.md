# Selqiro — teenuse pildi lõppkinnituse paigaldamine

Praegune autoriteetne seis on `CURRENT_STATE.json`; loetav üleandmine
genereeritakse sellest. Lähtealus on vastu võetud `cf2f72b`.

## Uus samm

Teenuse serveritee ühendab töödeldud pildi baitide kinnituse ja valmisoleku
üheks RPC-ks ning tehinguks. Vana kinnitatud leping jääb teistele avaldamise
liikidele alles. Täisbaitide lugemine, räsi, õigused, sama katse taastamine ja
ühe PUT-i reegel säilivad. Ajavõit tuleb veel päris telefonis mõõta.

## Käivita Macis üks kord

Laadi alla `selqiro-pildi-lopukinnitus-20261207.zip` ja paki Downloads-kaustas
lahti. Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-pildi-lopukinnitus-20261207/uuenda.py" --publish
```

Pakett kontrollib tegelikku projekti, haru, HEAD-i, kogu tööpuud ja indexit,
sõltuvusi ning kinnitatud remote'i. Uued sihitud testid, üleandmine ja build
peavad läbima. Lisatakse üks uus andmebaasifunktsioon, mille eelkontrolli
leping kontrollitakse ka muutmise tehingus. Pärast eraldi järel-lugemist
tehakse commit ja push. Vana töövormi SQL-i ega paigaldajaid ei korrata.

Tundmatu või vahepeal muutunud leping peatab kirjutuse. Kadunud apply-vastus
ei luba uut apply'd; sama katse taastamine saab ainult eraldi seisu lugeda.
Olemasolevaid kuulutusi, pilte, kontosid, mustandeid ega päevikuid ei kustutata.

## Saada pärast käsku

Saada jooksu lõpus täpselt see uus JSON-raport, millele viitab `SAADA SEE FAIL:`
ja mille Finder valib. `VALMIS` korral saada ka sama uue commit'i Verceli
Ready / Production vaade. Peatumisel saada raport; raporti puudumisel STOP
rida. Ära vali vanimat/viimast faili oletuse järgi ega korda käsku pimesi.

## Pärast paigalduse kinnitamist

Üks kümne pildiga teenuse avaldamine telefonis Garaaz profiiliga; kinnitatud
tulemus, piltide järjekord ja järgmine vorm. Laadi Salvestamise ajad alt
ajaraport alla enne järgmist teenust või taaslaadimist. Võrdleme kogukestust
ja kinnitamise terviketappi. `web_read` sisemine ajapiir muutus, mistõttu
selle üksik lühenemine ei tõenda kiirusevõitu.

Maci rakendus, uus SQL, commit/push, Vercel ja päris kasutustee on eraldi
tõendid. Praegu on uus pakett kohaliku kontrolli etapis; viimane vastu võetud
Production on cf2f72b. Täpsed sulgemise kontrolltõendid on paketi proof-kaustas.
