Selqiro profiiliteadete paigaldus — 12.12.2026

Pakett lisab aktiivse profiili tekstiga ja piltidega teated, nende haldamise
ning avaliku kuvamise. Profiili tutvustus jääb tekstipõhiseks. Teated
kuuluvad sellele profiilile, millega need lisatakse.

Käivita oma Maci Terminalis täpselt:
python3 -I -B "$HOME/Downloads/selqiro-profiili-teated-20261212/uuenda.py" --publish

Eeldused
- Apple Silicon Mac, kasutaja /Users/taivo ning olemasolev /Users/taivo/selqiro.
- main on täpselt 22a9e04f7ce51d81cfaa0fe457c567945ac03148 ja lähtepuu
  721043a84053fc0f846d70b8f876ae5e88da1b9c. See on juba kinnitatud
  profiilipõhise jälgimise paigaldus.
- Varasema eduka paigaldusega samad Node/npm/pakettide ja pilditöötluse failid.
- Olemasolev Git autentimine ja Supabase CLI 2.117.0 täpselt viie kontrollitud
  failiga. Siht on olemasolev projekt vyjletlmwoiwxsnsunlm. Pakett kasutab
  senist autentimist ja projektiseost.

Järjekord
1. Kontrollib paketi räsisid, kogu olemasolevat lähtepuud/indexit, main-haru,
   origin-aadressi ja paigaldatud sõltuvusi. Teise lähtebaasi või kõrvaliste
   muudatuste korral peatub enne lähtefailide muutmist.
2. Säilitab muudetavate failide täpsed privaatsed varukoopiad ja paigaldab
   ainult paketis kinnitatud failid. Varasema jälgimise paigaldusega eemaldatud
   failid jäävad eemaldatuks; uut paketti ei käsitleta vana paigalduse kordusena.
3. Käivitab selle lähtepuu nõutud testid, tööüleandmise kontrolli ja värske
   Next.js buildi. Alles kinnitatud tulemuste järel jõuab SQL paigalduseni.
4. Võrdleb serverikataloogi kinnitatud eelseisuga, salvestab ühe kirjutuse
   kavatsuse ning paigaldab profiiliteadete andmebaasilepingu ja olemasoleva
   pildisalvestuse piiratud ligipääsureegli samas kontrollitud SQL tehingus.
5. Kinnitab tulemuse eraldi ainult lugemise päringuga. Alles seejärel teeb
   kontrollitud commit/pushi main-harusse ja kontrollib GitHubi haru vastet.

Paigaldus ei muuda salvestusruumi seadeid ega käivita Storage API toiminguid.
Samuti ei paigalda see sõltuvusi ega kustuta rakenduse andmeridu. Varasem
jälgimise paigaldus ja selle päevik säilivad.

Katkestus ja jätkamine
Sama käsk kasutab selle paketi eraldi privaatset päevikut. Varem kinnitatud
testid ja build säilivad ainult siis, kui nende lähtekood, sisendid,
väljundfailid ja sõltuvused on endiselt täpselt samad. Tundmatu SQL kirjutuse
tulemus lahendatakse eraldi lugemisega; SQL kirjutust automaatselt ei korrata.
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
commit/pushi. Verceli Ready / Production ning päris brauseris teate lisamine,
pildid, profiilivahetus ja avalik kuvamine kinnitatakse eraldi.
