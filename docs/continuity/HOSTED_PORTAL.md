# Selqiro — reklaamimustandi paigaldus ja säiliv hinnastusalus

Seis: 20.12.2026 Europe/Tallinn. Viimane vastu võetud Production on
**a88ae1c**; 20.12 uuesti loetud remote main vastab samale commit'ile.
Uue väljalaske tööharu on `work/reklaami-mustand-20261220`.

## Uus paigaldatav tervik: reklaami mustand ja eelvaade

Minu ala → Reklaam → Koosta reklaam avab `/v2/my-area/advertising`.
Lisada saab reklaamija nime, pealkirja, kirjelduse, ühe pildi/logo,
HTTPS-sihtlingi, riigi ja rubriigi. Eelvaatel on arvuti ja telefoni valik.
Tekst ning pilt salvestuvad teadliku nupuvajutusega sama brauseri samal
veebiaadressil. Teise seadmesse või uuele domeenile mustand ei sünkroniseeru;
piirang on vormis nähtav. Pooliku mustandi võib salvestada.

See etapp ei aktiveeri avalikku reklaami, määra reklaamihinda ega tarbi
Energyt. Varasem suletud hinnastusalus ja ärilised otsused tulevad
versiooniga kaasa. Olemasolev tasuta TEST-haldus säilib. Andmebaasi,
sõltuvusi, domeeni DNS-i ega meilikonfiguratsiooni paigaldaja ei muuda.

Laadi vestluses väljastatud `selqiro-reklaami-mustand-20261220.zip` alla
ning paki Downloads-kausta. Tavapärases Terminalis:

```sh
python3 -I -B "$HOME/Downloads/selqiro-reklaami-mustand-20261220/uuenda.py" --publish
```

Paigaldaja nõuab puhast paigaldatud `a88ae1c` main-haru. Pakimanifest
seob uue tööharu täpse commit'i ja täieliku puu. Kandidaadi ainus vahetu
vanem on a88ae1c; puu sisaldab kontrollitud hinnastuse/dokumentide
`dac4347caed29a5dfcf0db791861dff201989a6f` sisu koos reklaamietapiga.
Varasem hinnastuse tööharu säilib. Kohaliku valikfailide koopia sünteetilist
Git-ajalugu ei avaldata ega kasutata kandidaadi päritolu tõendina.

Rakenduse **93/93 testi**, sihitud ESLint ja värske Next.js 16.4.6 build
läbisid muutumatute rakendussisenditega. Kontrollis on reklaamimustandi 30,
suletud hinnastuse 20 ja varasemate mustandite 43 juhtu. Õhukese adapteri
**9/9 paketisidumise kontrolli** läbisid. Vastuvõetud käituskaitsed säilivad:
13 moodulit on muutmata ning kahes on ainult neli edenemisteksti asendust.
Maci paigaldaja kordab manifestis määratud testid, üleandmiskontrolli ja
värske build'i ning kinnitab täpse lähtekoodi enne sama commit'i main-push'i.

Sünteetiline ehituskeskkond ja mudeli/store'i testifiktuurid ei tõenda
päris kontoga kasutust. Brauserifixture kompileerus, kuid Chromiumi
puudumise tõttu brauserijuhtumeid ega kuvatõmmiseid ei tekkinud. Maci
raport, sama commit'i Verceli Ready / Production ning tegelik
arvuti-/telefonikatse on veel eraldi kinnitatavad.

Käsu lõpus saada täpselt `SAADA SEE FAIL:` real nimetatud JSON-fail.
Kui raportit ei teki, saada kuvatud STOP-rida. Varasemad paketid ja päevikud
säilivad; ebaselge tulemusega toimingut ei korrata pimesi.

Pärast paigaldust proovi teksti ja pildi salvestamist ning lehe uuesti
avamist; kontrolli arvuti/telefoni eelvaadet ja salvestamata muudatuse
hoiatust päise lingist lahkumisel. Päris brauseri Back/Forward kaitset
see etapp ei luba: enne lahkumist salvesta mustand. Seejärel jätkub
serverimustandi, ühise tellimuse ja Energy arvestuse ühendus.

Leping: `docs/architecture/advertising-draft-20261220.md` ja
`src/features/advertising-draft/README.md`. Verceli/Zone'i valik ja veel
loomata toe postkast: `docs/architecture/hosting-mail-20261220.md`.
Minimeeritud kontrollkirje:
`docs/continuity/proofs/advertising-draft-20261220/verification.json`.

## Tegelikult paigaldatud alus

Commit: `a88ae1cee063ecf74620248824420716c14cb7fa`.
Puu: `441b653994dbbd98d5a62f77ef30e92522d80342`.
Vanem: `5f940563d2bb66b98994ce0d608fcb1152060c31`.

Kasutaja Maci jooks lõppes 18.12.2026 kell 22.06.17 Eesti aja järgi:
`stage=complete`, `last_stop=null`. Raport kinnitab 30/30 testi,
üleandmiskontrolli, sama sisendiga värsket build'i ja kontrollitud push'i.
Sõltumatu ainult lugemisega main'i kontroll vastas samale commit'ile.

Kasutaja eraldi Verceli pildil on **a88ae1c Ready / Production**.
Maci raport üksi ei tõenda Verceli ega brauseri olekut. Kasutaja arvuti- ja
telefonipildid kinnitavad kuulutuste, teenuste ja töö esiletõstetud ridade
tugevamaid rubriigitoone, kaartide õrna pinda ja piirjoont, kuldset nurgatärni
ka tavaliste tulemuste seas ning kompaktseid töökaarte. Telefonipiltidel ei
täheldatud nähtavat paigutusviga. Paigalseisvad pildid tõendavad ainult
näidatud vaateid; need ei tõenda žeste, klikke, fookust ega
navigeerimistoimingute järjestusi.

Minimeeritud vastuvõtt:
`docs/continuity/featured-visuals-accepted-20261218.json`.
Toorraportid, kuvatõmmised, privaatsed failinimed/teed ja kasutaja andmed
ei kuulu sellesse avalikku kirjesse.

Varasem Minu ala tasuta TEST-juhtimise vastuvõtt säilib kirjes
`docs/continuity/featured-management-accepted-20261218.json`. Selle
arvutipildid kinnitasid kuulutuse ja teenuse õnnestunud TEST-vastuse ning
lõpuaja ja lõpetamise nupu nähtavuse. Lõpetamistehingut ega telefoni
haldusvoogu kujunduse vastuvõtt ei lisa. Ka varasemad esiletõstmise,
kompaktse otsingu ning uudiste vastuvõtud säilivad oma ulatuses.

## Versiooniga kaasa tulevad kinnitatud hinnad ja tellimuse alus

Kasutaja „jätkame” järel on järgmine kokkulepitud etapp tasulise esiletõstmise
tervik. Praegune **SOURCE-ONLY** osa on deterministlik versioonitud
hinnakataloog ning mitteostetav serveri hinnapakkumise **PREVIEW** asukohas
`src/server/featured-pricing/`. Ühendamise ulatus on kirjeldatud
`docs/featured-paid-opening.md`; mooduli leping asub
`src/server/featured-pricing/README.md`.

Kasutaja kinnitas 19.12.2026 stardihinnad: **1/7/30 päeva =
100/300/700 Energyt**, euroväärtusega **1/3/7 €** baashinnaga ostes.
Energy baasostuhind on **100 ühikut / 1 €** ja eurodes juurdeostu miinimum
**1 €**. Sama stardihind kehtib kuulutusele, hobusekuulutusele, teenusele ja
tööpakkumisele ning eraisikule ja ettevõttele. Müüja on käibemaksukohustuslane
4orBuy OÜ; kasutaja kinnitas eurohindade maksusisalduse: 1 € on 100 Energy
käibemaksuga lõpphind, EUR miinimumost 1 € sisaldab samuti maksu.
Maksuosa eristamine ei vähenda ostetud ühikuid.

Kasutaja kinnitas piiratud Energy-paketi Selqiro enda esiletõstmiseks ja
reklaamiks. Eelistatud on maksukäsitluse määramine paketi ostmisel, kui
väljastamisel on teada maksukoht ja käibemaks. Sama väärtuse kasutamine ei
loo kinnitatud üheotstarbelise mudeli puhul uut käibemaksutehingut.
Teenuse osutamise ja müügitulu arvestus jäävad eraldi automaatseks tööks.
See on ärilise suuna otsus; lõplik maksu- ja teenusepakkuja sobivus on veel
kontrollitav. Tasuta ja ostetud Energy päritolu hoitakse eraldi.

Tootmiskataloog jääb suletuks; kinnitatud hinnad on praegu dokumenteeritud
otsus. 19.12 täpsustati algsuunaks EUR Stripe Checkout kaardi ja toetatud
digirahakotiga ning Eestis registreeritud operaator 4orBuy OÜ. Ärinimi,
registrikood 11926396 ja KMKR EE102375840 (alates 27.05.2021) on kasutaja
esitatud ning e-Äriregistri ettevõttekaardiga võrreldud; allikas on
rahvusvahelise arvelduse dokumendis. Arvel kasutatav aadress, arvelduskontakt,
väljamaksekonto, Stripe'i konto seadistus, Energy maksu- ja teenusepakkuja
käsitlus, maksu rakendamine kinnitatud lõpphinnale, avatud turud, teiste
valuutade hinnad ja hinnapakkumise TTL vajavad veel kinnitamist. Krüptomakse pole
esimese avamise nõue. Senise tasuta TEST-i 1/3/7 päeva valikud säilivad
omaette ega määra tasulisi pakette.

Tavakasutaja konto juurde kuulub üks valitud eraisiku VÕI ettevõtte avalik
profiil; see 22.11 otsus kinnitati uuesti. Lisaprofiili loomine ei kuulu
avamisse. Vanad mitme identiteediga testkontod säilivad. Eraarveldusandmed
ei ole uus avalik profiil. Dokumentide kooskõlastamine ei tõenda, et konto
loomise valik või uus maksevoog oleks juba Productionis paigaldatud.

Rahvusvahelised maksedokumendid ja võimalikult automaatne raamatupidamine
on tasulise avamise nõue. Ühe muutumatu PDF-i ülemaailmset sobivust ei
lubata; kohaldatavad maksud, dokumendivormid ning deklareerimine on eraldi
ühendused. Kehtiv otsusekirje on
`docs/architecture/international-billing-20261219.md`. Tervitus-Energy
300 ühikut on ettepanek, mitte kinnitatud või tehtud väljamakse.

See osa ei lisa API-route'i, kasutajaliidest, migratsiooni, DB-ühendust,
makset, rahakoti muutmist ega esiletõstmise õigust. PREVIEW ei ole püsiv
tellimus, makse algatamise luba ega õiguste kontrolli asendus. Olemasolev
aktiivse administraatori tasuta TEST-voog, otsingu sobivus ja järjestus,
native-kerimine ning vastu võetud kaartide kujundus säilivad.

## Selle etapi kontrollid ja järgmine ühendus

Hinnastuse lähtekood **27818a99b45f50936874b047eb1673d5d9a61002**,
puu `e1cb9321b55d61b9098264aad923c365dfeeaeb3`, läbis **20/20 sihitud testi**,
üleandmiskontrolli, keelele vastava lint-kontrolli ja värske build'i.
Katsed asuvad `tests/featured-pricing/`; need kontrollivad determinismi,
versiooni, lubatud turgu, serveri valitud hinnareegleid, täisarvude ja
kehtivusaja piire ning suletud tootmispääsu. Täpsed tulemused ja muutumatud
sisendid on seotud välises kontrollkoondis nimetatud lähtekoodiga.
19.12 hinnakinnituse uuendus on ainult dokumentatsioon; see ei lisa uut
rakenduse build'i ega kinnita päris makset või uut Productioni paigaldust.

Hinnastuse eraldiseisvat etappi ei paigaldatud uue Maci pakiga.
20.12 reklaamimustandi kandidaat sisaldab sama suletud alusmoodulit;
selle pakikäsk on eespool. Uut Productioni paigaldust ei ole veel kinnitatud.

Kinnitatud stardihindadega järgneb eraldi püsiva tasulise tellimuse tehing:
kinnitatud tingimuste, õige profiili Energy arvestuse
ja esiletõstmise õiguse sidumine koos korduse ning katkestuse käsitlusega.
Energy juurdeost, maksepakkuja serverikinnitus ja arvestusdokument tuleb
ühendada enne tasulise teenuse avamist. Praegune PREVIEW neid samme
ei täida.
