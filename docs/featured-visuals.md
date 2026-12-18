# Esiletõstetud pakkumiste kujundus

## Kasutaja kinnitatud tulemus

18.12.2026 kinnitas kasutaja ettepaneku teha esiletõstetud ala taust selgemaks,
eristada esiletõstetud kaarti ka tavatulemustes ning asendada pikk kaardimärk
väikese ühtse kuldse tärniga. Paigaldatud lähteversioon on 5f94056.

Rubriigid säilitavad oma värvipered: kuulutused ja hobusepakkumised merevaik,
teenused mündiroheline/türkiissinine, töö sinine. Esiletõstetud rea taust on
tavalisest tulemuste alast tugevam; kaardi taust on õrnem ning piirjoon selgem.
Tavalise kaardi valge taust ja olemasolev paigutus säilivad. Visuaalsed väärtused
on ühises pakkumiste teemas, et sama staatus annaks sama kujunduse nii kompaktsel
reakaardil, tavatulemustes kui ka kõigi esiletõstmiste vaates.

| Liik | Esiletõstetud rida | Esiletõstetud kaart | Kaardi piirjoon |
| --- | --- | --- | --- |
| Kuulutus / hobusepakkumine | `#FFF0C2` | `#FFFCF2` | `#DFC17B` |
| Teenus | `#DDF3ED` | `#F5FCFA` | `#91C9BC` |
| Töö | `#E3EDFF` | `#F7FAFF` | `#A7BFE4` |

## Ühtne tärn

Kaardil on 30-piksline staatusemärk paremas ülanurgas, täidetud SVG-tärniga.
Tärni värv on `#9A6700`, ühevärviline hele alus `#FFF6DA`. Märk ei nõua uut
tekstirida ega suurenda kaardi kõrgust. Fotoga kaardil paikneb see foto peal;
töökaardi avaldaja real on märgi jaoks horisontaalne ruum. Pealkiri ja avaldaja
jäävad tavalise töökaardiga samale kõrgusele.

Tärn on passiivne staatus, mitte nupp, hinnang ega lemmikuks salvestamine.
See kasutab senist lokaliseeritud nimetust „Esiletõstetud”; visuaalselt pikka
teksti kaardile ei lisata. Rea tekstpealkirja ees on sama dekoratiivne SVG-tärn.
Värv ja eristuv kuju kannavad staatust koos. Olemasolevad klaviatuurifookuse
piirjooned ja kaardilingid peavad jääma nähtavaks ning toimima.

Minu alas jäävad „Esiletõsta”, „Lõpeta esiletõstmine”, tasuta testi seletus,
teadlik perioodivalik, kinnitus ja lõpuaeg tekstina nähtavaks.

## Käitumise piir

Kujundus järgib olemasolevat kontrollitud esiletõstetud olekut. See ei kasuta
vanu omaniku muudetavaid boost-välju, ei märgista tavalisi kaarte, ei tõsta
kaarte tavatulemuste loomulikust järjestusest välja ega muuda päringut või
kehtivust. Tühja esiletõstetud rea, aegumise ja tõrgete käsitlus säilib.

Kuni 15 kaarti, sõrme/puuteplaadi native-külgkerimine, vabatahtlikud
arvutinooled, klaviatuur, „Vaata kõiki” ja tagasituleku koha taastamine kasutavad
senist teostust. Kaardid jäävad madalaks ja leht ei tohi saada külgülevoolu.
Andmebaasi, haldus-API, rollide, maksete ega Energy muudatusi ei ole.

## Kontroll ja paigaldus

Olemasolevad esiletõstmise lugemis-/tagasitulekutestid, üleandmiskontroll ja
värske Next.js build käivad pärast kõigi lähtefailide ning tööjärje lõpetamist.
Olemasolev `tests/featured-discovery/browser.mjs` kasutab tegelikke komponente
ja sama build'i tootmis-CSSi; konto, transpordivastused ja pakkumised on
sünteetilised. Täiendav kohalik ülevaatus vaatab rubriigitoone, tärni kontrasti,
tavalise/esiletõstetud kaardi eristust, tööteksti joondust ning kitsast telefoni.
See on kujundusmuudatus; uut äriloogikat ega SQL-teste ei lisata.

Täpsed lähtekoodiräsid, build'i tunnus ja brauseritulemused jäävad välisesse
kontrollkoondisse. Need ei tõenda uut Productionit. Koodiuuenduse koostaja on
`scripts/releases/featured_visual/package.py`; kasutaja saab
`selqiro-esiletostetud-kujundus-20261218.zip` koos README ja `uuenda.py` käsuga.
