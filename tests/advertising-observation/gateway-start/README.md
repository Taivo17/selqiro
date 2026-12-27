# Turvalüüsi käivituskontroll

Katse eristab HTML-i analüsaatori käivitumist, lüüsi kaitsete rakendumist,
ühe kohaliku TLS-ühenduse üleandmist ja protsessi puhast lõpetamist. Eraldi
näited kontrollivad ümbersuunamisel kohe ja hiljem tuvastatud ohu säilimist
ajutises PostgreSQL-is. Kõik aadressid ja teenusevastused on näidisandmed.

Käivituse ajal loendab test väljastpoolt lüüsiprotsessi ainult etteantud
etappe. Logisse jõuavad etappide arvud, teadaolevad tulemuste nimetused
ja lõpetamise liik. Lapse keskkond, teated, toorväljund ning ühenduste
andmed logisse ei kuulu. Ebaõnnestunud kontroll peatab brauserikatse.

Töövoog kasutab eraldi katseharu. See kontrollib algset lähteversiooni ja
käivitab pärast kaitsete kontrolli sama Chrome’i katkestuskatse, mis varem
peatus näidisjuhtumi loomisel. Algne kood loetakse fikseeritud versioonist
`fd1e744` eraldi ajutisse kausta. Salvestatud näidisjuhtumitega brauserikatse
jääb alles. Töövoog ei vaja portaali võtmeid ega ligipääsu päris andmebaasile.

Kohalikul kordamisel järgi [lüüsi testikeskkonna juhendit](../gateway/README.md).
Käivita hoidla juurkaustas Linux x64 keskkonnas Node 24 ja ajutise PostgreSQL-iga

```bash
node --test --test-concurrency=1 \
  tests/advertising-observation/gateway/{egress,firewall}.test.mjs \
  tests/advertising-observation/gateway-start/startup.test.mjs
```
