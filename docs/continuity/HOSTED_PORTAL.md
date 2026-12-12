# Selqiro — avaliku profiili lihtsustamine

11.12.2026. Paigaldatud alus on
`main 9d893f0807180a5d6a13c66103f1d808268601d1`,
puu `c38c4de7ed2400df7e93ad14b672e0ee5991fb29` (3614 faili).
Sama versiooni Ready / Production ja tutvustuse nähtavus on kasutaja
kuvatõmmise ning kinnitusega vastu võetud. Selle varasema paketi
paigaldajat pole vaja uuesti käivitada.

## Kasutaja kinnitatud muudatus

Tutvustus jääb tekstipõhiseks. Avalikult profiililt eemaldatakse eraldi
**Tootenäidiste / Mida see profiil pakub** plokk. Teenused, kuulutused ja
tööpakkumised järgnevad tutvustusele seniste päris pakkumiskomponentidena.
Profiilipilt, kaanepilt, asukohateave ja kaart jäävad oma senistesse osadesse.

Tootenäidised on eraldi salvestatud kirjed. Käesolev kuvamuudatus ei kustuta
neid ega nende pilte ning ei avalda neid automaatselt uute teadetena.
Värske info jaoks tulevad hiljem piltidega teated. Jälgimine, teadete
avaldamine ning päris Uudised on järgmised eraldi tööd.

## Kohalik kontroll

Kontrollitud muudatusest koostatakse
**selqiro-profiili-lihtsustamine-20261211.zip**.

- 10/10 olemasolevat Node-testi avaliku profiili lugemise ja isiklike
  tööpakkumiste integratsiooni komplektidest.
- 11/11 piiratud tegelike komponentide UI-juhtumit Chromiumis, laiustel
  320/390/1280 px; välispäringuid ja JavaScripti vigu ei olnud.
- Next.js 16.4.6 värske build läbis, 68 teed. Build ID:
  `EEJThvLsN3jI5n2LKlO3R`.
- Muudetud `PublicProfilePage.tsx` sihitud ESLint-kontroll läbis.
- Sõltumatu lähtekoodi ülevaatus läbis. Töölaua ja 390 px kuvatõmmistel
  järgnesid tutvustusele teenused, kuulutused ja töö; tootenäidiste plokki
  ega horisontaalset ülevoolu ei olnud.

Brauserikatse kasutas tegelike komponentide React SSR-kuva ja uue build'i
CSS-i koos kontrollitud sünteetiliste andmete/lugemis-hook'idega. Redaktori
salvestuskatse kasutas olemasolevat sünteetilist kasutaja/RPC/HTTP fixture'it.
See ei ole Next-serveri, päris konto ega Productioni andmete katse.
Esimene brauseri käivitus peatus testikeskkonna puuduva binaari tõttu enne
ühegi juhtumi algust; sama kontroll läbis eraldi Chromiumi abil.

Täpsed käsud, failiräsid ja piirid:
`proofs/profile-simplification-20261211/verification.json`.

Pakett lähtub täpsest `9d893f0` allikapuust ja kasutab olemasolevat Maci
paigaldustöövoogu. Selles sammus ei paigaldata sõltuvusi ega muudeta SQL-i,
Storage'i, autentimist või teenuse seadistusi.

## Paigaldus pärast valmis paketi saamist

Laadi valmis pakett alla ja paki Downloads-kaustas lahti. Käivita
olemasolevas `/Users/taivo/selqiro` projekti terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-profiili-lihtsustamine-20261211/uuenda.py" --publish
```

Oodatav commit'i pealkiri on **Simplify public profiles by removing product
showcases**. Verceli Ready / Production on eraldi kontroll, mida paigaldaja
ise ei kinnita. Lõpus saadud **SAADA SEE FAIL:** rida osutab sama jooksu
JSON-raportile Downloads-kaustas; paigaldaja valib faili Finderis.

Kui jooks peatub, säilita sama raport, pakett ja päevikud. Täpne STOP-teade
määrab jätkamise; varasemaid päevikuid ega avaldatud pakette ei lähtestata.

## Üks päris kasutajakatse pärast Ready / Production staatust

1. Ava avalik profiil, kus varem oli Tootenäidiste plokk.
2. Kontrolli, et tutvustuse järel on tegelikud pakkumised ning Tootenäidiste
   plokki enam ei kuvata.
3. Ava üks teenus või kuulutus ja tule profiilile tagasi. Pakkumise avamine
   ja profiilile naasmine peavad toimima.

Varasemad fotode, mustandist avaldamise, avaldamisaja järjestuse ja asukoha
vastuvõtud säilivad oma tõendiulatuses. Eelmise tutvustuse vastuvõtt on failis
`profile-introduction-accepted-20261210.json`.

Kinnitatud sisustruktuur on failis
`docs/architecture/profile-content-decision-20261211.md`. Järgmine suurem
etapp on jälgimise serverileping koos varasema auditi piiratud värske
kataloogilugemisega; sellele järgnevad piltidega teated ja päris Uudised.
