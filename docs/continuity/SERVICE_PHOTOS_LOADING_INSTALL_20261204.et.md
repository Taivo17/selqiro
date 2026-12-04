# TEENUS-FOTO-1 — teenuse fotod ja avalike piltide laadimine

04.12.2026 Europe/Tallinn. Lähtealus on vastu võetud commit
`db0871d8bbaf937296378a2d83f55722e3e5b0b1`.

## Mida parandus teeb

- Avaldamise alustamisel püütakse ettevalmistatud fotod säilitada sama brauseri
  pooleli jäänud vormi juurde. Taastamisel kontrollitakse, et need kuuluvad
  täpselt samale kasutajale, profiilile ja katsele.
- Kui osa fotosid puudub, näitab vorm eelmist ja praegust arvu. Tavapärase
  avaldamisnupu tekst on näiteks **Avalda 1 fotoga** ning väiksema valikuga
  jätkamine küsib selget kinnitust.
- Üleslaadimiste mahu, liiga paljude pooleli katsete ja päevase katsete piiri
  teated on eristatavad.
- Avalikes teenuse- ja kuulutusekaartides laaditakse pilte vaatevälja lähedal.
  Pildiveal saab vajutada **Lae pilt uuesti**. Server vähendab piltide
  korduvlaadimise tööd, säilitades iga pildi nähtavuse kontrolli.

Enne uuendust juba kadunud kohalikke fotofaile ei saa see parandus tagasi
tekitada. Sama katse juba üles laaditud andmed kontrollitakse üle; puuduvaid
algfaile võib olla vaja uuesti valida. Brauseri fototalletusel on mahu- ja
ajapiir ning rikke korral näitab vorm seda.

## Üks käsk

Paki `selqiro-teenuse-fotod-ja-laadimine-20261204.zip` Downloads-kausta lahti.
Käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-fotod-ja-laadimine-20261204/uuenda.py" --publish
```

Uuendaja kontrollib db0871d täpset lähtealust, senist lõpetatud raportit,
tööpuud, indexit ja olemasolevaid sõltuvusi. See paigaldab piiratud
koodiparanduse, kontrollib värskeid teste ja build'i ning teeb kinnitatud
tulemuse järel commit/push-i.

Võimalusel lisatakse raportisse üks ainult lugemise koondkontroll
üleslaadimiste mahust ja pooleli katsetest. See kasutab juba olemasolevat
täpselt kontrollitud CLI-d. Puuduva CLI või sisselogimise korral ei küsita
uut sisselogimist ega paigaldata midagi; diagnostika puudumine ei takista
koodiparandust. Kontroll ei muuda andmeid ega vabasta iseenesest mahtu.

Saada real **SAADA SEE FAIL:** näidatud uus JSON-raport. Kui raportit ei teki,
saada **PEATATUD**-rida. Säilita olemasolevad failid ja päevikud; vana
paigaldajat ei korrata. Ära tühjenda olemasolevat pooleli vormi lihtsalt
diagnostika saamiseks.

Kõigepealt saada uus raport. Kui see näitab täitunud mahupiiri, selgitame
reserveeringu põhjuse enne uut kümne foto katset.

## Kontroll pärast sama uue commit'i Ready / Production olekut

1. Ava pooleli teenus. Vaata, millised fotod taastuvad ja millist arvu vorm
   näitab. Kui soovid alles hoida kõik kümme, vali puuduvad algfailid uuesti.
   Väiksema valikuga jätka ainult siis, kui nupul ja kinnituses näidatud arv
   on see, mida soovid avaldada.
2. Avalda sobiv teenus kümne fotoga. Hoia leht avatuna, kuni saad kinnituse
   **Sinu teenus on avaldatud.** Kui selle asemel tuleb konkreetne piirangu
   teade, saada selle täpne tekst koos uue raportiga. Korduv tühjendamine ei
   ole serveri mahu vabastamise viis.
3. Ava **Vaata teenust** ning kontrolli sama teenuse kümmet fotot. Seejärel
   **Lisa uus teenus**: eelmised fotod ja sisu on eemaldatud, valuuta säilib,
   tühjal vormil pole ekslikku salvestamata muudatuse teadet.
4. Ava avalik teenuste vaade ja kuulutuste vaade ning keri pilte. Vaata ka
   ühte detailvaadet. Pilditõrke korral peab nähtavale ilmuma uuesti laadimise
   võimalus. Saada tõrkuva kuulutuse link ja ligikaudne kellaaeg, et võrrelda
   uut täpsemat serveridiagnostikat.

Arvuti väljalülitamine ei jätka brauseri üleslaadimist. Kohalikult hoitud
fotod võimaldavad hiljem jätkata, kuid avaldamise edukust tõendab serveri
lõplik kinnitus. Kümne foto esialgse vea täpne mahu- või katsete piir ning
tootmise piltide tegelik kiiruse muutus vajavad selle käigu järel kontrolli.

Ettevalmistuse tõendid ja piirid on `proof/` ning `evidence/runner/` all.
Töötavat kohalikku Chromiumi ei olnud; natiivset brauserikatset ei esitata
läbinuna. Täpsem tehniline kirjeldus on
`docs/architecture/service-photos-loading-20261204.md`.
