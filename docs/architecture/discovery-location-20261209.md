> 09.12.2026 jooks peatus SQL-i lõppkontrollis. Praegune piiratud jätk on kirjeldatud `discovery-location-recovery-20261209.md` failis; algset uuendajat ei korrata.

# Riigisisene asukohaotsing — 09.12.2026

## Eesmärk ja avaldamise seis

Kasutaja kinnitas ühe arusaadava otsingu Kuulutuste, Teenuste ja Töö jaoks.
Valitud riik on range piir; keskpunkti ümbrusest näidatakse kõigepealt
lähemaid sobivaid pakkumisi ning seejärel kaugemaid samas riigis. Suurriigi
puhul ei rakendata kunstlikku väikest maksimumraadiust. Kaugus on ligikaudne
sirgjooneline vahemaa avalike asula/piirkonna punktide vahel.

Vastu võetud alus on 04bf9e0. See dokument kirjeldab uut ettevalmistatud
muudatust. Uue SQL-i rakendumine, commit/push ja Ready / Production vajavad
uut käitusraportit ning sama versiooni kuvatõmmist. Varasema õigusteparanduse
andmeid, skripte ega päevikuid ei muudeta ega taasesitata.

## Kasutuskäitumine

- Ühine otsinguriba hoiab riigi, valitud koha ja otsisõna URL-is; need liiguvad
  Kuulutuste, Teenuste ja Töö vahel. Kategooria ja muud valdkonna filtrid
  jäävad vastava valdkonna tähendusega.
- Keskpunktita riigivaade järjestab uudsuse järgi. Keskpunktiga vaade
  järjestab ainult kinnitatud avalike punktidega pakkumised kauguse järgi.
- Riigi vahetamine tühjendab teise riigi keskpunkti. Kehtetu URL, aegunud
  kursor või vastuse viga ei asendu märkamatult teise riigi või üldvaatega.
- Pakkumisest tagasi tulles säilib lehekülje kontekst, kuid kaardid küsitakse
  uuesti serverist. Peidetud/mitteavalikku sisu ei taastata kaardivahemälust.
- Kaugtöö on eraldi riigisisene vaade ilma füüsilise kauguseta.
  Teenuse vahemaa lähtub baasasukohast, see ei luba teenindusala ega saadavust.
- Vanad ainult tekstiga kohad jäävad riigivaates leitavaks, kui riik on
  üheselt tuvastatav. Tundmatut riiki, puuduvat punkti või profiili praegust
  asukohta ei oletata pakkumise uueks asukohaks.
- Esiletõstmist see muudatus ei lisa. Hilisem tasuline esiletõstmine peab
  säilitama sama pakkumise ka tavalistes filtritele vastavates tulemustes.

## Otsingukoha kinnitamine

Avalik `/api/discovery/locations` pakub ainult piiratud asula/piirkonna
soovitusi. Soovituse lühiajaline kinnitus on eraldi otstarbega ning seotud
serveri rakenduse/projektiga. See ei ole profiili ega pakkumise muutmise õigus.
Server kontrollib riiki ning salvestab alles kasutaja valitud keskpunkti.
Päringu URL ja serveri lugeja kasutavad keskpunkti ID-d ning riiki;
brauseri suvalisi koordinaate ei võeta kaugusotsingu autoriteediks.

Otsingukoht ei muuda profiili. Pakkuja soovitused on piiratud, ajaliselt
katkestatavad, vahemäluga ning jagatud kvoodiga. Valiku, keele või riigi
muutuse järel hilinenud vastus ei rakendu uuele kontekstile. Kvoodi- või
võrguviga kuvatakse korduskatse võimalusega, tulemusi ei mõelda välja.
Suure riigi või haruldase küla otsingu katvus sõltub ka kohapakkuja andmetest.

Vana avalik Nominatimi otsing ja esimese geokoodimistulemuse automaatne
valimine on suletud. Tavakuulutuse vana muutmise vorm kasutab piiratud
selgesõnalist kohavalikut, kuid selle vana tekstikirjutus ei saa uut
kinnitatud pakkumispunkti õigust. Muutmata asukoha seos säilib; vana
asukoha muutmine tühistab aegunud seose. Selline kirje jääb riigivaatesse,
kuni asukoht salvestatakse kinnitatud pakkumise kirjutustee kaudu.

## Andmebaas ja leheküljed

Eraldi privaatne skeem kasutab PostgreSQL-i `cube` 1.5 laiendit ja GiST
kaugusindeksit. Asukohad teisendatakse ühiksfääri kolmemõõtmelisteks
punktideks; riigi ja valdkonna tunnus piirab indeksis sama otsingupiirkonda.
Samas riigis on kõõlujärjestus sama mis sfääri kauguse järjestus; kuvamisel
teisendatakse see ligikaudseteks meetriteks. Riik kontrollitakse lisaks
selge filtriga. Laiend asub eraldi privaatses skeemis; PostGIS-i ei lisata.

Indeksis on üks praegune otsingukirje pakkumise kohta. Pakkumise ja selle
kinnitatud asukohaseose muudatus värskendab seda tehingus. Esmane täitmine
projitseerib olemasolevad kontrollitud seosed; see ei geokodeeri vanu tekste.
See esimene väljalase peatub enne rakendamist, kui lähtepakkumisi on üle
10 000; osalist indeksi täitmist ega ülejäänud kirjete vaikset väljajätmist
ei lubata. Suurema olemasoleva portaali üleviimine vajab eraldi piiratud
partiidena migratsiooni. Piir ei ole riigi kaugusraadius ega otsingu tulemuste
koguarvu piir pärast paigaldamist.
Avaldamise, konto oleku ja blokeerimise tegelik nähtavus kontrollitakse
lugemisel enne lehekülje piiri. Üksikute kaartide detailid loetakse alles
piiratud sobiva lehekülje jaoks.

Kursor sisaldab järjestuse ning päringu konteksti kontrolli. Vale riigi,
keskpunkti, filtrite või vaatajakontekstiga kursorit ei aktsepteerita.
Võrdsete kauguste korral kasutab järjestus stabiilset lisavõtit. Lugemine
ei laadi kogu riigi tulemusi brauserisse ega sorteeri neid seal uuesti.
Väga valikulised filtrid, sügav lehekülg ja võrdsed kaugused võivad vajada
rohkem indeksiridu; väike sünteetiline katse ei tõenda tootmiskoormust.

## Hobusekuulutuse asukoht

Uus hobusevorm ja omaniku muutmise vorm kasutavad kinnitatud asula/piirkonna
valikut. Riik on Eesti. Profiililt eeltäitmine on ainult puutumata uue
mustandi ühekordne koopia; käsitsi valitud, taastatud või käimasoleva käsu
asukohta ei asendata hilisema vastusega. Otsitava hobuse piirkond on eraldi
tegeliku hobuse asukohast ning kasutab olemasolevat otsimisala väljade lepingut.

Avaldamise käsuga seotakse konkreetne asukohavalik. Valiku kinnitus,
omanik, pakkumise liik ja avaldamise päringuvõti kontrollitakse serveris.
Uue wrapper’i sees säilib senine avaldamise, revisjoni, tingimuste ja piltide
leping; asukohaseos muutub kehtivaks avaldamise kinnitatud tehingus.
Sama käsu kordus kasutab kinnitatud seost, mitte uut suvalist punkti.
Vana päevik, millel uut asukohakäsku ei ole, saab senist teed lõpetada,
kuid sellest ei sünnitata automaatselt kinnitatud otsingupunkti.

Profiili asukoha muutus ei liiguta varasemaid hobusekuulutusi. Omaniku vorm
loeb praeguse seose omaniku kontrollitud teelt. Viga on nähtav ja uuesti
proovitav; avalikku täpset eraisiku aadressi või koordinaati ei lisata.

## Väljalaske kontroll ja piirid

Pakett seob täpse 3350 failiga aluse, sõltuvuste kinnitused, muudetud failid,
SQL-i ja parseri. Enne saatmist salvestatav kavatsus lubab ühe SQL-rakenduse;
ebaselge vastus nõuab ainult lugemise järelkontrolli. Tundmatu kataloog,
õigused, olemasolev ootamatu laiend või lähtefailid peatavad muudatuse.
Andmebaasi muudatus on üks tehing; ainult kinnitatud järelseis lubab push’i.
Rakendamise lukuootel on 2 s, SQL-lausel 25 s ja tehingul 30 s piir;
paigaldaja HTTPS-i 40 s piir jätab vastusele varu. Täpne andmebaasi seis
ning ühe rakendamise kavatsus on jätkamisel endiselt kohustuslikud.

Paketi proof/ tõendid eristavad kohalikke parseri/transporti/kasutajaliidese
katseid, tegelikke PostgreSQL-i funktsionaalseid katseid ja build’i.
Hobuse SQL-katse kasutab säilinud tegelikku avaldamisahelat. Otsingu katse
katab riigipiiri, kuupäeva/kauguse leheküljed, poolused/kuupäevaraja,
nähtavuse ning indeksi päringuplaani. Kohalikke fixture-andmeid ei saadeta
tootmisse. Käesolevas ettevalmistuskeskkonnas brauseri käivitatavat faili ei
olnud, seetõttu ei väideta siin tegelikku mobiili- või brauserikatset.

See muudatus ei paigalda npm-sõltuvusi ega muuda Auth/SMTP, DNS-i, Storage’it,
konto sulgemist või makseid. Avalehe ümberkujundus, Uudised, piltidega teated,
püsiv tutvustus, reklaamid ja esiletõstmine jäävad järgnevateks töödeks.
