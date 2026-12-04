# Selqiro — praegune paigaldus ja kasutuse vastuvõtt

Seis: 04.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`; loetav üleandmine genereeritakse sellest.

`7a716cf` on Maci raporti, GitHubi main’i ja kasutaja Ready / Production kuvatõmmisega kinnitatud. Milline Vedu kümne fotoga teenuse salvestamine õnnestus. Praegune töö on selle avaliku galerii ja kaartide pildilaadimine.

## Üks järgmine käsk

Peata projekti töötav dev-server. Paki `selqiro-avalikud-pildid-20261204.zip` Downloads-kausta lahti:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avalikud-pildid-20261204/uuenda.py" --publish
```

Käsk kontrollib `/Users/taivo/selqiro` täpset lähteolekut ja kinnitatud remote’i, rakendab ainult seotud paranduse, käivitab 29 kliendi- ja 13 serverikatset, kontrollib tööüleandmist ning teeb värske build’i. Seejärel teeb kontrollitud commit’i ja push’i. Andmebaasi ega fotofaile see paigaldaja ei muuda.

Saada käigu lõpus `SAADA SEE FAIL:` real näidatud uus JSON-raport. Peatumisel ära käivita uuendajat omal käel uuesti; saada sama käigu raport või `PEATATUD`-rida, kui raportit ei tekkinud.

## Kontroll pärast uut Ready / Production versiooni

Ava olemasolev [Milline Vedu kümne fotoga teenus](https://selqiro.vercel.app/v2/service/42f61136-fb98-43ac-bf10-18b151fe90cd). Kontrolli kaardipilti, pisipildiriba lõpuni kerides kõiki kümmet pisipilti, nooltega piltide vahetamist ning suurenduse avamist ja sulgemist. Kasuta tõrke korral pildi uuesti laadimise tegevust ning saada teenuse link ja kuvatõmmis.

Paranduse 42 sihitud katset ja täielik build on ettevalmistuses läbitud, samad sisendräsi on uues vestluses kontrollitud. Parandatud versiooni päris brauserikatse jäi keskkonnapiiri taha, mistõttu tegelikku veebikiirust ega kõigi kümne pisipildi edu ei väideta enne selle uue versiooni kasutuskatset.

Täpne juhis: `PUBLIC_MEDIA_LOADING_INSTALL_20261204.et.md`. Kontrollid ja piirid: `PUBLIC_MEDIA_LOADING_ACCEPTANCE_20261204.json` ning `../architecture/public-media-loading-20261204.md`.

Eelmise faili kõik ajaloolised juhised säilivad muutmata `history/public-media-base-7a716cf-20261204/HOSTED_PORTAL.md` all. Lõpetatud koristusparanduse käsku ega varasemaid diagnostikaid ei korrata. Konto sulgemine, Uudised, reklaamid ja asukoha järgmised etapid säilivad senises tööjärjekorras.
