# Ühe päringuga lüüsi tulemüürikatse

24.12.2026 · Jätk kohaliku lüüsi katsele 91b6923

Linux piirab lüüsiprotsessi enda õigust ühendusi luua. Lubatud HTTPS-päringuks
annab eraldi protsess talle üle ühe juba avatud TCP-ühenduse. Katse kasutab
ainult kohalikku näidislehte ja ajutist sertifikaati. See ei muuda arvuti
üldisi tulemüürireegleid ega ühenda lüüsi portaaliga.

## Kuidas lüüs ühenduse saab

1. Katse käivitab näidislehe juhuslikul kohalikul pordil. Iga töö saab uue
   lüüsiprotsessi. Loa väljastaja andmebaasiühendus jääb sellest välja.
2. Lüüs valmistab ette TLS-i ja eraldi võrguühenduseta HTML-kontrollija.
   Seejärel rakendab lüüs kõigile enda lõimedele Linuxi süsteemikutsete
   filtri ja kontrollib keelde. Kui see ei õnnestu, ei küsita luba.
3. Vahendaja aktsepteerib ainult töö alustamise ja loa lugemise käske.
   Lüüs ei saa määrata aadressi, porti ega loa tunnust. Vahendaja kontrollib
   ise töö seost otselingiga ja pärast teist edukat korduslugemist loob
   ühenduse enda käivitatud näidislehega. Õigus ühendus luua kulub enne
   ühenduskatset. Ebaselge üleandmine ei käivita korduskatset.
4. Lüüs kontrollib üleantud ühenduse vastaspoolt. HTTPS-klient saab ühenduse
   alles pärast sertifikaadi kinnitamist. Puuduv, võõras või korduv üleandmine
   lõpetab töö. Teist ühendust ega uut nimelahendust ei kasutata.
5. Õigust kontrollitakse enne aadressi lahendamist, enne ühendust, enne
   HTML-i edastamist ning pärast sisuhinnangu saamist. Loa kadumisel
   jäetakse tulemus kõrvale. Juba saadetud päringut ei saa tagasi võtta.
6. Ümbersuunamisel lüüs peatub. Kontrollijani jõuavad üksnes tervikliku
   HTML-i baidid. Tulemus ei luba linki avada ega reklaami avaldada.

## Mis on tõendatud

- Kaks kohalikku TCP-teenust võtsid kontrollühenduse vastu. Üks neist
  jäljendas andmebaasi kuulavat porti. Otseühenduse katse sama filtriga
  eraldi protsessist andis mõlemale veakoodi `EPERM`. Kummalegi ei
  lisandunud ühtegi ühendust. Päris andmebaasi selleks ei kasutatud.
- Unix-pesa avamine ja UDP-pordi sidumine andsid samuti `EPERM`. Nende
  puhul võivad kehtida ka katsekeskkonna enda keelud. Kättesaadavust
  enne filtrit nõuab katse mõlemalt TCP-teenuselt.
- Filtriga lüüs sai loa alusel näidislehe vastuse. Kaks samaaegset
  taotlust ja hilisem kordus tegid ühe loa kohta ühe HTTPS-päringu.
  Vale sertifikaadi korral jäi HTTP-päringute arv nulliks.

Piirang algab pärast usaldatud käivitust. Filter keelab uute ühenduste
loomise. Juba üle antud ühenduse kasutust, päringu teed ja päringute arvu
kontrollib rakendus. Vahendaja jääb usaldatud protsessiks. Katse ei tõenda
pilvevõrgu eraldust ega üldist kaitset pahatahtliku koodi vastu.

| Mõõdik | Piir |
| --- | --- |
| HTTPS ühe otselingiloa kohta | kuni 1 päring |
| Vastuse päiste piir HTTP parseris | 16 KiB |
| HTML-i sisu | 128 KiB |
| Dekrüpteeritud HTTP-vastus koos päiste ja edastusvorminguga | 160 KiB |
| HTTPS-päringu aeg | 4 sekundit |
| Kontrollija eluiga katses | kuni 8 sekundit |

HTTP mahu ületamisel lõpetatakse töö piiri ületava andmeploki saamisel.
See ei piira TLS-i kätluse ega juba võrgu puhvrisse jõudnud baitide arvu.

## Kordamine

Kasuta Linuxi x86-64 keskkonda Node.js 24-ga. Vajalikud on eelmise
[eralduskatse](../isolation/README.md) eeldused, kohalik OpenSSL,
C-kompilaator ja ajutine PostgreSQL-i testikeskkond. Käivita hoidla juurkaustas

```sh
node --test --test-concurrency=2 tests/advertising-observation/gateway/*.test.mjs
```

Kõik 41 testi läbisid Node.js 24.24.0-ga. Järgmises kohalikus katses tuleb
kontrollida ühe sama päritoluga ümbersuunamise eraldi ohutõendit ja
ühekordset ühendusluba. Esimese aadressi luba teisele ei laiene.

Tehnilist tausta annavad [Linuxi filtrite juhend](https://docs.kernel.org/userspace-api/seccomp_filter.html),
[seccomp ja TSYNC](https://man7.org/linux/man-pages/man2/seccomp.2.html),
[Node.js-i ühenduse üleandmine](https://nodejs.org/api/child_process.html)
ja [TLS](https://nodejs.org/api/tls.html).
