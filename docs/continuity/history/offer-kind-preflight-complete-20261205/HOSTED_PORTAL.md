# Selqiro — üldkuulutuse tehinguliigi eelkontroll

Seis: 05.12.2026 Europe/Tallinn. Kinnitatud tootmisversioon on `e8235d6`.
Konto-pildi paranduse vastuvõtt on lõpetatud. Praegu on kasutaja kinnitanud
üldkuulutuste tehinguliigi arenduse: ost, müük, tasuta üleandmine ja sobivate
kategooriate rent.

Lähtekoodi audit on valmis. Enne kirjutava paketi koostamist on vaja tegelike
andmebaasifunktsioonide, triggerite ja õiguste üht piiratud lugemisraportit.
Tehinguliigi uut vormi ega andmebaasimuudatust pole veel rakendatud.

## Üks käsk

Laadi uus ZIP alla ja paki Downloads-kaustas lahti. Käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuse-tehinguliigi-eelkontroll-20261205/kontrolli.py"
```

Saada täpselt selle käivituse `SAADA SEE FAIL` real näidatud JSON. Osaline tulemus
või peatus tuleb samamoodi raportina saata. Kui raportit ei tekkinud, saada
`PEATATUD:`-rida. Automaatset korduspäringut pole.

Lugemispakett kontrollib olemasolevat projekti `/Users/taivo/selqiro` ja teeb
ühe `READ ONLY` päringu, mis lõpeb `ROLLBACK`-iga. Uut ühendust ei looda.
Kataloog ei sisalda kuulutuste ega sõnumite sisu. See pole funktsiooni paigaldaja.

Järgmine kirjutav pakett peab uuesti kontrollima Maci tegelikku haru, HEAD-i,
indexit, tööpuud, lähtefaile ja kinnitatud remote'i ning säilitama kasutaja
muudatused. Liida siis ka siin ette valmistatud dokumenteeritud vastuvõtt ja
tööjärg. Väljastatud räsikaitsega pakette ei muudeta tagantjärele.

Täpsed otsused ja piirid on `CURRENT_STATE.json`-is ning
`docs/architecture/listing-offer-kind-preflight-20261205.md`-s.
