# Asukohavälja tühjendamine taastab riigivaate

10.12.2026. Lähteseis: `00bdfb91054b5dc0931053281c34b14fe433ebed`.

Kasutaja kinnitas, et Selqiro avaneb nüüd kohe kuulutustes. Samas ilmnes,
et Türisalu nime kustutamine jättis tulemused peitu ja „Lähimad enne” alles.
Ühine asukohaväli käsitles ka täiesti tühja sisendit pooleli oleva kohavalikuna.
See hoidis tulemuste lugemise peatatud, kuid jättis vana keskpunkti URL-i.

## Käitumine

- Linna või piirkonna nime täielik kustutamine avab automaatselt valitud
  riigi tulemused. Ainult tühikuid sisaldav sisend tähendab samuti tühja välja.
- Riik, märksõna ning rubriigi muud filtrid säilivad. Otsing algab esimesest
  leheküljest; vana keskpunkt, kaugusjärjestus ja leheküljeviited eemaldatakse.
  Riigi tulemused kasutavad olemasolevat „Uuemad enne” järjestust.
- Uue kohanime pooleli kirjutamine jääb kinnitamist ootama. Üks täht ega
  muu kinnitamata nimi ei käivita varjatud laiendust kogu riigile.
- Sisestusmeetodi pooleli koosseis ei ole veel lõplik tühjendamine.
  Tühjendus rakendub pärast selle lõpetamist, kui väli on endiselt tühi.
- Sama ühine väli on kuulutuste, teenuste ja töö otsingus.

## Teostus ja piirid

Muudatus on ainult `DiscoveryLocationPicker` kasutaja sisestussündmuses.
Tühi kinnitatud sisend kutsub olemasolevat `countryView()` tegevust. See
lõpetab kohavaliku, katkestab ootel soovituse/kinnituse ja kasutab olemasolevat
`writeDiscoveryLocation()` ning tulemuste lugemist. Hilinenud varasem vastus
ei tohi keskpunkti ega vanu kaarte tagasi tuua.

Tühja välja renderdamine iseenesest ei käivita parandust. Seega ei muutu
vigane URL, veel lahendamata keskpunkt või puuduv riik automaatselt laiaks
otsinguks. Kasutaja teadlik tühjendamine on eraldi tegevus.

See on otsinguseisund. Profiili põhiasukohta ei kirjutata. Riigipiir ning
serveri nähtavuse, kauguse ja järjestuse lepingud jäävad olemasolevaks.
Uut SQL-i, sõltuvusi ega teenuseseadistust pole vaja.

Kontrollid ja nende ulatus: `tests/clear-location/README.md` ning
`tests/clear-location/proof/verification.json`. Eelmise paigalduse vastuvõtt:
`docs/continuity/direct-discovery-accepted-20261210.json`.
