# Kuulutuse avaldamise tulemus ja järgmise mustandi asukoht

Kuupäev: 05.12.2026 Europe/Tallinn. Rakenduse lähtealus: `8cdde3fe9babf1944e2faeb2fcfcf2249a211b3b`.
Staatus: kohalik kontrollitud paranduskandidaat; Mac/deployment vajavad oma tõendit.

## Tegelik lähteolukord

Tehinguliigi 8cdde3f paigalduse raport ja SQL-i sõltumatu readback on vastu võetud.
Kasutaja sama commit’i Ready / Production kuvatõmmis on eraldi deployment’i tõend.
Müük 10 €, ostueelarve kuni 20 €, tasuta üleandmine ning rent 5 € / päev on
avalikus vaates olemas. Ostule, tasuta üleandmisele ja rendile sisestati uus koht
käsitsi. Müügi ebakindel tulemus kinnistus kasutaja sõnul nupuga Kontrolli ja
jätka; üks teine avaldamine lõpetas kohe. Algse vea täpne võrgupäring või parsimise
etapp pole nende tõenditega teada.

## Järgmise mustandi eeltäide

`OrdinaryPublicationSession.reset()` lõpetab täpselt kinnitatud vana käsu ning
kutsub mustandi lõpetamise callback’i enne editing-oleku väljakuulutamist. Uus
mustandipõlvkond võis sellel üleminekul näha published-olekut. Vana asukohahook
märkis eeltäite sellises olekus püsivalt tehtuks; järgmises editing-olekus jäi
profiili asukoht seetõttu laadimata.

Parandus jätab mitte-editing olekus eeltäite ootele. Vastus peab endiselt sobima
aktiivse konto/identiteedi, sama sessiooni ja epohhi ning sama mustandipõlvkonnaga.
Mustand peab olema editing-olekus, puutumata ja veel esitamata. Käsitsi valik,
asukoha eemaldamine, taastatud asukoht ja aegunud valiku taastamise leping jäävad
ülimuslikuks. Hiline vaikimisi asukoht ei muuda esitatud käsu mustandit. Uus
mustand võtab profiili koha, mitte eelmise kuulutuse käsitsi valitud kohta.

Muudatus on kahes olemasolevas moodulis: `useOrdinaryListingLocation.ts` ja
`listingCreateDrafts.ts`. Avaldamise reset-järjekorda ega serverilepingut ei muudeta.

## Avaldamise tulemuse järelkontroll

Varem viis lõpliku publish-päringu või vastuse parsimise viga otse uncertain-
olekusse. Kui server oli tehingu lõpetanud, võis järgmine käsitsi status-lugemine
alles hiljem kuvada avaldamise kinnituse. Seda haru korrati sünteetilises katses;
see ei tõenda kasutaja algse vea konkreetset põhjust.

Nüüd tehakse ebaselge lõppvastuse järel üks olemasolev status-lugemine, millel on
eraldi ligikaudu 8-sekundiline tähtaeg. Kehtiv kviitung peab sobima sama kasutaja,
identiteedi, päringuvõtme ja katsega. Õige lõppvastus lisalugemist ei tekita.
Valesti seotud, puuduv, vastuoluline või veel avatud tulemus jääb ausalt ebaselgeks.
Hiline vastus pärast katkestust/tähtaega või konto vahetust ei muuda nähtavat seisu.

Automaatne kontroll ei kutsu prepare’i, publish’i ega üleslaadimist, ei kustuta
päevikut ning ei alusta uut avaldamiskatset. Enne lõppavaldamist tekkinud pildivead
jäävad olemasolevale taastamisteele. Autentimise/konteksti muutus peatab töö.

Ebakindla oleku nupp **Kontrolli tulemust** loeb sama katset ja ei vaja reeglite
uut kinnitamist. Alles serveri kinnitatud avatud katse korral kuvatakse eraldi
senine jätkamine koos kehtivate reeglite kontrolliga. Kinnitatud lõppoleku teade
on ülimuslik hilisele reeglite laadimise veale. Kontekstiviga säilitab prioriteedi.

Kaheksa sekundit piirab ainult uut automaatset järelkontrolli. Algne publish ja
käsitsi inspect säilitavad olemasolevad transpordi/autentimise ooteajad;
taustalehe brauseritaimer võib käivituda hiljem. Tähtaeg ei tõenda COMMIT-i ega
ROLLBACK-i — selleks on seotud serveritulemus.

## Avaliku vaate sõnastus

Alumine detailirida kasutab sama tehinguliigi kontaktiabifunktsiooni kui ülemine
kaart: ostusoovil Ostja, muudel üldkuulutustel Avaldaja. Asukoha abi viitab
kuulutuse avaldajale ega eelda, et ettevõte on eraisik või ostja on müüja.
See muudab teksti, mitte asukohaandmeid ega õigusi.

## Kontroll ja tõendi piir

- Ühises lõppjooksus 51 sihitud juhtumit; ainult olemasolevad kohalikud sõltuvused.
- Algallikaga korduvad neli asukohaviga ja üks avaldamise järelkontrolli puudus.
- 28 asjakohast olemasolevat regressioonijuhtu läbisid eraldi: 12 + 4 + 12.
- Täielik Next.js 16.4.6 build. Esialgne välise sümbollingi keskkonnaprobleem
  lahendati samade sõltuvuste kohaliku koopiaga; sõltuvuste versioone ei muudetud.
- Paigaldaja 21 piiritletud kontrolli; lõplik pakend ja räsid eraldi kontrollaruandes.
- Hook’i effect/cleanup-katsed on deterministlikud, mitte päris Reacti brauserikäik.
  Komponendi renderdus ja callback-katsed ei asenda kasutaja päris vormikatset.

Pakett on ainult lähtekoodi uuendus. SQL, RLS, Storage, kontod, kuulutuseandmed,
praegune CDN-poliitika ja muutumatud avaldamispäevikud ei muutu selle paigaldusega.
Suur samaaegsus ja kogu portaali turvalisus ei ole nende katsetega tõendatud.
V1 toe lõpp ei tähenda luba kustutada vanu kuulutusi või ühiseid V2 abifunktsioone.
