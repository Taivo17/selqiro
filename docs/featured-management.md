# Lihtne esiletõstmine Minu alas

## Kasutaja kinnitatud töö

Kasutaja kinnitas 18.12.2026: „teeme nii nagu soovitasid, esiletõstmine peab
olema lihtne ja arusaadav”. Varem paigaldatud `f60de21` sisaldab avalikke
esiletõstetud ridu ja privaatset TEST-alust, kuid ei sisaldanud omaniku nuppu.
See lisandus ühendab olemasoleva õiguse „Minu ala” avaldatud pakkumisega.

Kasutajateekond on sama kuulutusel, hobusepakkumisel, teenusel ja tööl:

1. Ava „Minu ala” ja vali oma pakkumise juures **Esiletõsta**.
2. Aken näitab pakkumise nime, avaldajat ja märki **Tasuta test**. Vali
   **1 päev**, **3 päeva** või **7 päeva**. Ühtegi perioodi pole ette valitud.
3. Enne kinnitamist näidatakse algust, lõppu ja brauseri ajavööndit.
   Kinnituseks on **Esiletõsta tasuta**; loobumine ei muuda midagi.
4. Kinnitatud vastuse järel kuvatakse pakkumise juures **Esiletõstetud kuni …**.
5. **Lõpeta esiletõstmine** avab eraldi kinnituse. Pakkumise avaldamise olekut
   see ei muuda. Olemasolevat TEST-perioodi saab lõpetada ka siis, kui pakkumine
   vahepeal peatati või aegus.

Pakkumine pääseb esiletõstetud ritta ainult siis, kui ta on praegu avalik ja
sobib külastaja otsingu ning privaatsusfiltritega. Tasuta perioodi valik ei
kinnita tulevaste tasuliste perioodide hindu ega tingimusi.

## Esimese versiooni õigus

TEST on saadaval ainult olemasolevale aktiivsele administraatorile tema enda
aktiivse profiili pakkumise juures. Konto tegelikku administraatoriõigust
loetakse serverist; profiili nimi, e-post, kliendi tunnus ega service-role
ühendus üksi ei anna administraatoriõigust. Mitteadministraatorile kuvatakse
„Sellel kontol ei ole esiletõstmine veel saadaval.”

Paigaldaja ei lisa administraatoriõigust ega aktiveeri ühtki pakkumist.
Paigaldusjärgsed kasutaja arvutipildid kinnitavad 5f94056 versioonis kuulutuse
ja teenuse TEST-toimingu õnnestumist; see ei ole teiste kontode õiguste audit.
Üldine tasuline omaniku ostuteekond, maksepakkuja, hinnad ja Energy debiteerimine
vajavad eraldi tööd. Varasemate boost-väljade tähendus ei muutu.

## Serveri ja katkestuste käsitlus

POST-liides `/api/v2/featured-management/[action]` lubab ainult tegevusi
`status`, `grant`, `revoke` ja `operation`. Ta kontrollib päritolu, keha suurust,
täpset protokolli ning Bearer-kasutajat eraldi Auth-lugemisega. Vastus on
private/no-store; service-role võti jääb serverisse. Brauser ei saa määrata
õiguse allikat, administraatorit, riiki, makset ega arveldusandmeid.

Kolm uut service-role RPC-d lisavad olemasolevale rangele TEST-lepingule
praeguse aktiivse profiili ja oma pakkumise kontrolli. Kirjutus lukustab
kontode saadavuse enne profiili ja identiteeti, kontrollib aktiivset
liikmelisust ning administraatorit ja loeb pakkumise tegeliku avaldaja/riigi.
Olemasolevaid esiletõstmise tabeliõigusi ning grant/revoke-funktsioone ei muudeta.
Oma profiili olekuid küsitakse kuni 60 pakkumise kaupa, mitte iga kaardi jaoks
eraldi päringuna. Teise profiili pakkumise privaatset seisundit ei väljastata.

Kinnitamisel salvestatakse brauseri selle vahelehe päevikusse operatsiooni
tunnus ja täpne avalik käsk; seal ei hoita tokenit ega serverivõtit. Ebaselge
kirjutusvastuse järel tehakse sama toimingu ainult lugemisega kontroll.
„Kontrolli tulemust” ei saada uut granti. Pooleliolev toiming säilib lehe
uuesti laadimisel ning blokeerib sama profiili uue esiletõstmise, kuni tulemus
on kinnitatud. Lõplik serveri keeld tähendab muutuseta lõppenud toimingut;
võrgutõrget ei esitata lõpliku keeldumisena.

Profiili vahetus sulgeb vana akna, tühistab vana kliendikonteksti ning väldib
hilinenud vastuse kandmist uuele profiilile. Võimalik vana pooleliolev toiming
jääb ainult selle algse profiili päevikusse.

## Paigaldus ja kontrollimise piir

Alus on vastu võetud `f60de21fc14d504c861c144edb7857a81dbe6174`.
Tööharu: `work/esiletostmine-minu-alas-20261218`.
Koostaja: `scripts/releases/featured_management/package.py`.
Uus pakk: `selqiro-esiletostmine-minu-alas-20261218.zip`; kasutaja käsk on
`uuenda.py --publish` paki README järgi.

Uus rangelt seotud SQL-lisandus on `supabase/releases/featured-management-v1/`.
Selle lähteleping sisaldab paigaldatud esiletõstmise kataloogi ning täpselt
nimetatud lisasõltuvusi. Tundmatut erinevust ei asendata paigaldusloa ega
suvalise uue räsiga. Paigaldus nõuab puhast teadaolevat lähteversiooni,
sihitud teste, üleandmiskontrolli, värsket build'i, ainult lugemisega
eelkontrolli, kõige rohkem üht SQL-kirjutust ning eraldi tagasilugemist.
Alles seejärel avaldatakse manifestiga seotud täpne commit main'i.

Kontrollid on eraldi:

- `tests/featured-management/`: protokoll, serveri autentimine, täpsed vastused,
  päringu piirid ning isoleeritud PostgreSQLi õigused ja võistlevad toimingud.
- `tests/featured-management-ui/`: tegelik kontroller, selge perioodivalik,
  kordusklikk, muutunud profiil, privaatne päevik ja ainult lugemisega taastamine.
- `tests/featured-management-browser/`: tegelikud halduskomponendid, klient,
  kontroller ja sama kandidaadi tootmis-CSS. Konto, pakkumiste ümbrised ja
  serverivastused on sünteetilised. See ei ole päris My Area konto sisselogimine.
- `tests/featured-management-release/`: paigaldaja ning native SQL-lisanduse
  eelkontroll, tagasipööre, paigaldusjärgne lugemine ja vana õiguse/sisu säilimine.

Värske build'i ja brauserikatse lõppväljund seotakse välises kontrollkoondis
täpsete lähtekoodiräsidega, et tõendifaili enda kirjutamine ei muudaks Tailwindi
ehitussisendit. Kohalik kontroll ei kinnita Maci paigaldust, hosted-õigust,
Verceli Productionit ega päris esiletõstetud pakkumise nähtavust.

## Paigaldusjärgne vastuvõtt 18.12.2026

Versioon 5f94056 on paigaldatud ja kasutaja piltidel kasutatud. Maci raport
kinnitab 129/129 testi, värsket build'i, üht SQL-kirjutust, eraldi tagasilugemist
ning sama commit'i main-pushi. Verceli Ready / Production ja päris kasutaja
tegevuspildid on eraldi tõendid. Minimeeritud vastuvõtt:
`docs/continuity/featured-management-accepted-20261218.json`.

Järgmine heaks kiidetud töö on ainult avalike kaartide ja esiletõstetud rea
visuaalne täpsustus (`docs/featured-visuals.md`); see säilitab käesoleva
haldusvoo. Eelmise SQL-paigalduse käsku selleks ei korrata.
