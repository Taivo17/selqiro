# Reklaami sihtlingi kontroll kohaliku HTTPS-lüüsiga

25.12.2026 · Ühe suunamise katse ja kontopõhine päevapiir

Linux piirab lüüsiprotsessi enda õigust ühendusi luua. Lubatud HTTPS-päringuks
annab eraldi protsess talle üle ühe juba avatud TCP-ühenduse. Katse kasutab
ainult kohalikku näidislehte ja ajutist sertifikaati. See ei muuda arvuti
üldisi tulemüürireegleid ega ühenda lüüsi portaaliga.

## Üks eraldi kontrollitud ümbersuunamine

Tavaline `observe` peatub esimese ümbersuunamise järel. Ainult kohalik
`observeRedirect` saab jätkata ühelt kindlalt näidisaadressilt `/offer`
teisele aadressile `/final`. Mõlemad asuvad samas HTTPS-i näidisteenuses.
Päris sihtlehti ega Google’i teenust ei kasutata.

1. Näidisteenus seob väljastatud vastuse esimese töö TCP-ühendusega ja
   kinnitab vastuse aja, olekukoodi ja suuna. Esimene lüüs peab ise
   ümbersuunamise tuvastama ja töö lõpetama. Pelgalt lüüsi sõnumist ei piisa.
   Vahendaja kontrollib suunda sama `nextAdRedirect` reegliga. Teine
   domeen, tsükkel, tundlik parameeter, mitmeti mõistetav päis ning näitest
   erinev tee või päring ei käivita ka matkitud lisakontrolli.
2. Vahendaja kinnitab uuesti algse loa ja reklaamiversiooni. Ajutises
   PostgreSQL-is broneerib ta uue kontrolli senise UTC päeva loenduri
   kaudu. Lõppenud maht, puuduv kinnitus või varasem broneering peatab
   selle sammu. Korduslugemine ei käivita kontrolli.
3. Matkitud ohukontrolli tulemus peab kuuluma uuele tunnusele ja täpsele
   lahendatud aadressile ning olema saadud pärast suunamise tuvastamist.
   Algse kontrolli korduv kasutamine, oht või ebaselge vastus peatab töö.
4. Vahendaja käivitab teise lüüsiprotsessi. Pärast selle kaitse rakendumist
   saab väljastaja anda ühe uue ühendusloa. Algse reklaami andmed säilivad.
   Uue loa tähtaeg ei ületa algse loa ega kummagi ohutulemuse tähtaega.
   Korduslugemine kontrollib mõlemat tulemust ja viimasena uue loa
   kehtivust. Tühistamine algse loa lugemise ajal peatab uue ühenduse.
   Juba alustatud võrguoperatsiooni ei saa tühistamisega olematuks teha.
5. Teisele lehele läheb uus HTTPS-päring. Esimest päringut ei korrata.
   Küpsiseid, kasutaja tuvastusandmeid ega viitajat edasi ei anta. Uus
   suunamine peatab ahela. Lõpplehe HTML-i hindab eraldi protsess.
   Tulemus ei luba linki avada ega reklaami avaldada.

### Katse piirid

Näidisserver kinnitab enda väljastatud suuna ainult kohaliku katse jaoks.
Päris teenus vajab usaldatud kinnitust enda eraldatud ühenduskihist.
Lisakontrolli tabel ja loa väljastamine on ainult ajutise andmebaasi katses.
Tabel säilitab tunnused, aja ning tühistamise oleku. Aadressi sinna ei kirjutata.
Päris teenust pole ühendatud. Kontrollitakse üht suunamist
ühe algse töö piires. Töö ega selle katked ei käivita ühtki korduskatset.
Kogu katsejada ajapiir on 20 sekundit, kummalgi lüüsil kuni 10 sekundit.
Päringute ja sisu piirid allpool kehtivad igale lüüsile eraldi.

## Kuidas katse arvestab kontrollide arvu

Ühel kontol on UTC päeva jooksul kuni **20 broneeringut**. Kõigi kontode
peale kokku on piir **500**. Algse aadressi ja suunatud aadressi kontroll
kasutavad kumbki üht kohta. Mõlema puhul arvestatakse seda kontot, kes
alustas algset kontrolli. Profiili vahetamine ega hilisem läbivaatus teise
halduri poolt ei muuda arvestust. Kahe eri profiili 10 + 10 kontrolli järel
ei pääse sama konto suunamist kontrollima.

- Loendatakse kinnitatud broneeringuid. Välise teenuse päringu tegelik aeg
  ja maksumus jäävad katse ulatusest välja. Sama toimingu korduslugemine
  ja vahemälust saadud vastus kohta ei kasuta.
- Üldloendur ja kontoloendur muutuvad ühes tehingus. Ühe piiri täitumisel
  jäävad mõlemad muutmata. Kinnitatud töö või loa kustutamine kohta ei taasta.
- Esmakordsel käivitamisel peavad päeva algsed kontrollitööd katma täpselt
  üldloenduri kasutuse. Puuduliku ajaloo korral katkeb seadistamine.
- Päevaloendurites on kontode kaupa eristamiseks iga päev uue juhuväärtusega
  arvutatud tunnused. Neis ei ole toorest kontotunnust, profiili ega URL-i.
  Esimene järgmise UTC päeva edukas broneering asendab eelmise päeva andmed.

`accountBudget.sql` töötab selles katses ainult ajutise kohaliku PostgreSQL-iga.
See jätab portaali ja varem väljastatud paigaldused muutmata.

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
6. Ümbersuunamisel selle protsessi töö lõpeb. Kontrollijani jõuavad üksnes tervikliku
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
| HTTPS ühe ühendusloa kohta | kuni 1 päring |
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
node --test --test-concurrency=2 tests/advertising-observation/gateway/*.test.mjs \
  tests/advertising-observation/isolation/*.test.mjs \
  tests/advertising-destination/{observe,exchange,directAuthority}.test.cjs
```

Katse hõlmab otselingi ja ümbersuunamise õigusi, protsesside eraldust,
sertifikaadi kontrolli, mahupiire ning üheaegseid taotlusi. Kontrollitakse
nii ühenduste kui ka tegelike GET-päringute arvu. Kui suunamisluba kaob
viimase algse õiguse lugemise ajal, peab ühendusi jääma täpselt üks.
Tulemuse hilisem kõrvalejätmine üksi ei täida seda nõuet.

Kontode, päevapiiride ja ümbersuunamiste sihitud katsed käivituvad Bashis nii

```sh
node --test --test-concurrency=2 tests/advertising-observation/gateway/{accountBudget,accountProfiles,redirectBudget,redirect}.test.mjs
```

Järgmisena kontrolli kohalikus katses, et sama aadressi 60-sekundiline
korduspiir ja teenuse tõrkejärgne ooteaeg kehtiksid ka suunamise sihile.

Tehnilist tausta annavad [Linuxi filtrite juhend](https://docs.kernel.org/userspace-api/seccomp_filter.html),
[seccomp ja TSYNC](https://man7.org/linux/man-pages/man2/seccomp.2.html),
[Node.js-i ühenduse üleandmine](https://nodejs.org/api/child_process.html)
ja [TLS](https://nodejs.org/api/tls.html).
