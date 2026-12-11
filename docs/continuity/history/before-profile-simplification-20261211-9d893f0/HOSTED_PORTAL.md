# Selqiro — profiili püsiv tutvustus

10.12.2026. Paigaldatud ja kasutaja kinnitatud alus on
`main 972c021c26c332b3d08ba605c35f44ec1d139197`.
Profiili tutvustuse muudatus on kohalikult kontrollitud ning valmis uueks
Maci paigalduseks. Selle väljalaske Production-kinnitus on veel ootel.

## Muudatus

Olemasolev profiili tutvustus kuvatakse avalikul profiilil ühe jaotisena enne
pakkumisi. Tühi tekst jätab jaotise välja. Reavahetused säilivad ja pikk tekst
mahub ka kitsale ekraanile. Redaktoris on välja nimi **Tutvustus (Valikuline)**;
tekst püsib, kuni kasutaja seda muudab või eemaldab. Senine 2000 märgi piir ja
salvestamise leping säilivad.

Avalikult profiililt eemaldatakse kaks näidisteadet, Quick Update'i plokk
ja päise nupud, millel puudus toiming. Tegelikud pakkumised, asukohakaart,
veebilehelink ning toimivad pakkuja- ja pakkumisekontrollid jäävad alles.
Jälgimine, piltidega teated ja päris Uudised on järgmised eraldi tööd.

## Paigaldus

Laadi alla ja paki Downloads-kaustas lahti uus
**selqiro-profiili-tutvustus-20261210.zip**. Käivita olemasolevas
`/Users/taivo/selqiro` projekti terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-profiili-tutvustus-20261210/uuenda.py" --publish
```

Pakett ootab täpselt kinnitatud `972c021` lähtekohta ja selle 3599 failiga
allikapuud. Paigaldaja kontrollib paketti, kogu allikapuud, indexit ja
olemasolevaid sõltuvusi; käivitab samad 92 profiili/asukoha testi ning värske
build'i enne commit'i/push'i. See on ainult koodi ja dokumentatsiooni pakett:
SQL-i, Storage'i, võtmeid ega sõltuvuste paigaldamist selles pole.

Oodatav commit'i pealkiri on **Present saved profile introductions without
sample updates**. Verceli Ready / Production ei ole paigaldaja enda väide.
Lõpus saadud **SAADA SEE FAIL:** rida osutab sama jooksu JSON-raportile
Downloads-kaustas; paigaldaja valib faili Finderis. Saada see raport ning
tekkinud commit'ile vastav Ready / Production kuvatõmmis.

Kui jooks peatub, säilita sama raport, pakett ja päevikud. Ära lähtesta
päevikut ega käivita vana paranduse paketti. Kasuta täpset STOP-teadet järgmise
tegevuse määramiseks.

## Kohalik kontroll

- 92/92 testi viiest olemasolevast profiili, asukoha, ettevõtte aadressipunkti,
  avaliku profiili lugemise ja kaardi komplektist.
- 11/11 piiratud tegelike komponentide UI-juhtumit kontrollitud andmetega:
  üks tutvustus, tühjad väärtused, EN/ET, turvaline tekstikuva, reavahed,
  320/390/1280 px ning olemasolev sünteetiline salvestus koos asukoha säilimisega.
- Next.js 16.4.6 värske build läbis, 68 teed. Brauseris kasutati selle ehituse
  CSS-i; päris kontot ega Productioni salvestust siin ei kasutatud.
- Lint ei lisanud leide. Redaktori varasematel muutmata ridadel on alusega
  samad üheksa `react-hooks/refs` teadet; täielikku puhast lint-tulemust ei väideta.

Täpsed lähtekoodi räsi- ja tõendiseosed:
`profile-introduction-prepared-20261210.json` ning
`proofs/profile-introduction-20261210/verification.json`.

## Üks päris kasutajakatse pärast Ready / Production staatust

1. Ava **Minu ala → Minu profiil** ja kirjuta tutvustusse paar rida.
2. Salvesta ning ava sama profiili avalik vaade. Tutvustus peab olema üks kord
   enne pakkumisi; reavahetused peavad säilima.
3. Soovi korral tühjenda tutvustus ja salvesta. Avalikult profiililt peab selle
   jaotis kaduma; varem salvestatud tekst ei tohi tagasi ilmuda.

Varasemad fotode, mustandist avaldamise, avaldamisaja järjestuse ja asukoha
vastuvõtud säilivad. Neid pole selle väikese kuvamuudatuse tõttu vaja korrata.
Järgmine töö on jälgimise serverileping ja kitsas värske kataloogilugemine
faili `docs/architecture/profile-introduction-following-audit-20261210.md` järgi.
