Selqiro V2 jälgimise paigaldus — 12.12.2026

Üks pakett ühendab aktiivse profiiliga jälgimise lähtekoodi, V1 jälgimise
lähtefailide eemaldamise ning vana serveriligipääsu sulgemise. Tutvustus
jääb tekstipõhiseks. Teadete või uudiste avaldamist see pakett ei lisa.

Käivita oma Maci Terminalis täpselt:
python3 -I -B "$HOME/Downloads/selqiro-v2-jalgimine-20261212/uuenda.py" --publish

Eeldused
- Apple Silicon Mac, kasutaja /Users/taivo ning olemasolev /Users/taivo/selqiro.
- main on täpselt 1dacd60d804ad59947a2abb4ccc723617a03bd96 ja lähtepuu
  a05568e846962d3d1e970433738017285cd1f577; muud kasutaja tööd säilitatakse.
- Varasema eduka paigaldusega samad Node/npm/pakettide ja pilditöötluse failid.
- Olemasolev Git autentimine ja Supabase CLI 2.117.0 täpselt viie kontrollitud
  failiga. Siht on olemasolev projekt vyjletlmwoiwxsnsunlm. Uut sisselogimist,
  võtmete küsimist, CLI allalaadimist ega projektiga uuesti sidumist ei tehta.

Järjekord
1. Kontrollib paketi räsisid, kogu olemasolevat lähtepuud/indexit, main-haru,
   origin-aadressi ja paigaldatud sõltuvusi. Teise lähtebaasi või kõrvaliste
   muudatuste korral peatub enne lähtefailide muutmist.
2. Säilitab muudetavate ja eemaldatavate failide täpsed privaatsed varukoopiad
   ning paigaldab ainult paketis kinnitatud failid. Kustutused puudutavad
   ainult 10 täpselt loetletud vana rakenduse lähtefaili ja üht vananenud
   testifaili (tests/provider-controls-legacy.test.cjs). Kaustu ega
   andmeridu ei kustutata.
3. Käivitab selle lähtepuu nõutud testid, tööüleandmise kontrolli ja värske
   Next.js buildi. Alles kinnitatud tulemuste järel jõuab SQL paigalduseni.
4. Võrdleb serverikataloogi kinnitatud eelseisuga, salvestab ühe kirjutuse
   kavatsuse ning paigaldab V2 jälgimise ja sulgeb vanad jälgimise õigused
   samas kontrollitud SQL tehingus.
5. Kinnitab tulemuse eraldi ainult lugemise päringuga. Alles seejärel teeb
   kontrollitud commit/pushi main-harusse ja kontrollib GitHubi haru vastet.

Katkestus ja jätkamine
Sama käsk kasutab selle paketi privaatset päevikut. Varem kinnitatud testid
ja build säilivad ainult siis, kui nende lähtekood, sisendid, väljundfailid
ja sõltuvused on endiselt täpselt samad. Tundmatu SQL kirjutuse tulemus
lahendatakse ainult eraldi lugemisega; SQL kirjutust automaatselt ei korrata.
Katkenud commit/pushi korral kontrollitakse päriselt olemasolevat commit'i
ja kaug-haru. Tundmatu protsessi lõpetamise järel uut käsku ei käivitata.

Raport
Pärast tööpäeviku loomist väljastatakse lõpetamise või katkestuse korral
kontrollitud päevik uue unikaalse failina Downloads-kausta ja kuvatakse:
SAADA SEE FAIL: <täpne failitee>
Finderis märgitakse sama fail. Kui koopia loomine ei õnnestu, kuvatakse
kontrollitud originaali tee. Kui töö peatub enne päeviku loomist, kuvatakse
STOP-rida. Päevikut ega varasemaid raporteid ei kustutata.
Raportisse ei lisata tooreid käsuväljundeid, keskkonnamuutujaid, paroole,
võtmeid ega rakenduse andmeridu. Hiljutise salvestustõrke korral öeldakse
selgelt, et antud sama käivituse säilinud raport võib näidata varasemat seisu.

VALMIS tähendab kinnitatud lähtekoodi, teste, buildi, SQL järelkontrolli ning
commit/pushi. Verceli Ready / Production ja päris brauseris jälgimise,
profiilivahetuse ning blokeerimise käitumine kinnitatakse eraldi.
