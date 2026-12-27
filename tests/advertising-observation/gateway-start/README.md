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
käivitab pärast kaitsete kontrolli Chrome’is ja WebKitis algse katkestuskatse.
Varasem katse peatus näidisjuhtumi loomisel. Algne kood loetakse fikseeritud versioonist
`fd1e744` eraldi ajutisse kausta. Salvestatud näidisjuhtumitega brauserikatse
jääb alles. Töövoog ei vaja portaali võtmeid ega ligipääsu päris andmebaasile.

Kohalikul kordamisel järgi [lüüsi testikeskkonna juhendit](../gateway/README.md).
Käivita hoidla juurkaustas Linux x64 keskkonnas Node 24.24.0 ja ajutise PostgreSQL-iga

```bash
node --test --test-concurrency=1 \
  tests/advertising-observation/isolation/isolation.test.mjs \
  tests/advertising-observation/gateway/{egress,firewall}.test.mjs \
  tests/advertising-observation/gateway-start/startup.test.mjs
```

## Käituskeskkond

Ubuntu 24.04 katses Node 24.22.3-ga rakendus lüüsi kaitse. Kahe eduka
loalugemise järel lõppes lüüsiprotsess signaaliga `SIGSEGV`. Kohalik teenus
võttis vastu ühe TCP-ühenduse ja null HTTP-päringut. Eraldi ühenduskeeldude
katses lõppes protsess sama signaaliga. Selline lõpetamine jääb alati veaks.

Sama Ubuntu keskkond andis Node 24.24.0-ga sama signaali. Seetõttu
kasutab katse GitHubi Ubuntu masinas eraldi Debiani 13 testikonteinerit
kohalikult kontrollitud Node 24.24.0 ja glibc 2.41 versioonidega.
Aluspilt on seotud ametliku `node:24.24.0-trixie` manifesti räsiga.

Ehitamisel on võrgust kättesaadavad sõltuvused. Katsete ajal on konteineril
ainult kohalik võrguliides. Testid töötavad kasutajana `node`, ilma Linuxi
lisavolitusteta. Lähtekaustad on kirjutuskaitstud. Töövoog hoiab GitHubi
mandaadid, töökoopia ja hosti keskkonnamuutujad konteinerist väljas.
Kaitsete ja protsessi lõpetamise nõuded jäävad samaks. Kui versiooni või
kaitseid ei õnnestu laadida, siis järgmisi etappe ei käivitata.
