# Teenuse avaldamise ajaraport — uus rakenduse pakett

## Vastu võetud alus

Tegelik viimane kinnitatud versioon on **25b6859**: Maci raport, üks töövormi
SQL-parandus, commit/push ning sama **Ready / Production** vastavad. Telefonis
Garaaz avaldusid kaks järjestikust tööd; teise vormi asukoht oli eeltäidetud.
Vana paigaldajat ega SQL-i uuesti ei käivitata.

Teenuse kümne pildi avaldamine töötab, kuid viimane kasutaja vaatlus oli umbes
90 sekundit pärast „Avalda” vajutamist. Etappide tegelik jaotus on veel mõõtmata.
Uus pakett teeb selle nähtavaks ja parandab kitsalt kadunud avaldamisvastuse
äratundmist juba olemasoleva ühekordse seisukontrolli jaoks.

## Üks uus käsk Macis

Laadi alla **selqiro-teenuse-avaldamise-ajastus-20261207.zip** ja paki lahti
Downloads-kausta. Seejärel käivita üks kord:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-avaldamise-ajastus-20261207/uuenda.py" --publish
```

Käsk kontrollib tegelikku projekti, kinnitatud remote’i, main-haru, täpset
25b6859 HEAD-i ning kogu tööpuud ja indexit. Seejärel rakendab ta ainult
kavandatud rakenduse, testide ja dokumentide muudatuse, teeb sihitud testid,
üleandmise kontrolli ning värske build’i ja kinnitatud commit/push’i.
Sõltuvusi ei paigaldata; SQL-i, keskkonnaseadeid ega Storage’i struktuuri ei muudeta.

Lõpus valitakse Finderis täpselt selle jooksu uus privaatne JSON-raport ja
Terminal prindib `SAADA SEE FAIL: <absoluutne tee>`. Saada see fail. Kui lõpus
on `VALMIS`, saada ka sama uue commit’i **Ready / Production** kuvatõmmis.
`STOP` korral saada selle jooksu raport; raporti puudumisel täpne STOP-rida.
Varasemat suletud paketti ega päevikut ei asendata.

## Üks põhjendatud telefoni mõõtmine

Pärast uue raporti ja matching Production kinnitamist:

1. Ava telefonis Garaaz profiiliga uus teenus ja lisa kümme pilti.
2. Täida vorm tavapäraselt ning vajuta „Avalda”.
3. Pärast eduteadet ava suletud **„Salvestamise ajad”**.
4. Vajuta **„Laadi ajaraport alla”** ja saada `selqiro-teenuse-ajakulu.json`.
5. Alles seejärel vajuta „Lisa uus teenus”, kui soovid järgmisega jätkata.

Raport on ainult selle lehe mälus: laadi see alla enne lehe taaslaadimist või
järgmise vormi avamist. See sisaldab etappide aegu, loendureid ja baitide koguseid,
mitte kontoandmeid, kuulutuse teksti, asukohti, pildi sisu, linke ega autentimisandmeid.
Automaatset saatmist pole. Kui avaldamine vajab jätkamist, mõõdetakse jätkamist
eraldi; varasema katse aega ei peideta jätkamise lühikese tulemuse sisse.

See on konkreetse ajajaotuse kogumine. Varem vastu võetud tavakuulutuse ja töö
katseid ei korrata. Kiiruse paranemist ei loeta tõendatuks enne uut mõõtmist.

## Ettevalmistuse ja rakenduse piir

Lähtekood on ette valmistatud eraldi töökaustas. Lõplikud muutumatute lähtefailide
kontrollid asuvad suletud paki `proof/validation/` all. Kohalik interaktiivne
brauserikatse ei ole selles keskkonnas kinnitatud; päris telefonitee järgneb
uue versiooni paigaldusele. Praegune vastuvõetud Production jääb 25b6859-ks,
kuni uus Maci raport ja sellele vastav deployment on kontrollitud.
