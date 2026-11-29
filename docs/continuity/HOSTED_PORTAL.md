# Praegune järgmine samm: ASUKOHT-1C ettevõtte aadressipunkt

29.11.2026. Profiili piirkonna kaart on vastu võetud: commit `ae2f51c`,
Maci raport, sama versiooni Ready / Production pilt ja kasutaja toimimise
kinnitus. GitHubi ühendus töötab; uus lugemine kinnitas sama `main`-haru.

Kasutaja palus ettevõtte täpse aadressi ka profiili enda kaardil leitavaks teha.
Uus täiendus lisab aadressiotsingu, markeriga eelvaate ja teadliku valiku
senise profiilivormi sisse. Üks salvestus seob profiiliteksti, põhiasukoha ja
täpse punkti. Eraisikule jääb asula/piirkonna täpsus.

Paki uus `selqiro-ettevotte-aadressipunkt-20261129.zip` Downloads-kaustas
lahti ning käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-ettevotte-aadressipunkt-20261129/uuenda.py" --publish
```

Saada lõpus näidatud uus JSON-raport. Uuendaja kontrollib enne kirjutusi
tegelikku lähtealust ning tööpuud, teeb fookustestid ja värske build'i,
kontrollib SQL-i eel- ja järelseisu ning alles seejärel teeb commit/push-i.

Täpne juhend ja kasutuskontroll:
[Ettevõtte aadressipunkti kasutuselevõtt](BUSINESS_ADDRESS_POINT_INSTALL_20261129.et.md).
Sama uus commit peab olema Vercelis **Ready / Production**. Päris aadressi
leidmine, salvestuse taasavamine ja avaliku markeriga kaart tuleb kontrollida
selle versiooni peal. Uut API võtit ega teenusekontot ei ole vaja.

Ettevalmistatud kood, Maci paigaldus, andmebaasimuudatus, GitHubi push ja
tootmise vastuvõtt on eraldi seisud. Eelmise kaardipaketi käsku ei korrata.
Peatumisel säilib sama töö ning lahendatakse selle käigu raporti konkreetne põhjus.

Pärast ASUKOHT-1C vastuvõttu jätkub ASUKOHT-2: uue kuulutuse, teenuse ja
tööpakkumise ühekordne asukoha eeltäide aktiivsest profiilist. Järgnevad
riigipiiriga kaugusotsing ja ajutine teenusekoht. Vanade pakkumiste asukohti
automaatselt ei täideta. Konto kustutamise tervik on pooleli ja pausil.

Autoriteetne seis on `CURRENT_STATE.json`; loetav üleandmine genereeritakse
sellest faili `docs/99_V2_HANDOFF_NEXT_CHAT.md`.
