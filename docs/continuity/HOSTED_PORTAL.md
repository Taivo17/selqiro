# Selqiro — kuulutuste töökindluse parandus

## Praegune seis

caccfc8 paigaldus ja selle **Ready / Production** on vastu võetud. Uus pakett
säilitab tavakuulutuse mustandi koos piltidega selles brauseris ning teeb
Minu ala koristamise kasutajale lihtsamaks.

Rakenduse **269/269 sihitud kontrolli** ja värske **Next.js 16.4.6 build**
on läbinud. Allolev käsk paigaldab selle uue paranduse. Tegeliku Maci jooksu,
uue tootmisversiooni ja telefoni tulemused kinnitatakse eraldi.

## Paigalda ühe käsuga

1. Laadi alla ja paki lahti **selqiro-kuulutuste-tookindlus-20261206.zip**.
   Kaust **selqiro-kuulutuste-tookindlus-20261206** peab asuma Maci
   **Downloads** kaustas.
2. Kui sama projekti arendusserver töötab, peata see selle enda Terminali
   aknas. Muudatused ja pooleliolevad tööd jäta alles.
3. Ava Terminal ja käivita üks kord:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuste-tookindlus-20261206/uuenda.py" --publish
```

Käivitaja kontrollib kõigepealt täpset olemasolevat lähteolekut. Seejärel
rakendab ta selle paketi failid, teeb sihitud kontrolli ja värske build’i ning
ühe commit/push’i. Andmebaasi, Storage’i, teenuse võtmeid ega sõltuvuste
paigaldamist selles käsus ei kasutata.

Lõpus avaneb Finderis sama jooksu raport. Saada vestlusesse **SAADA SEE FAIL**
real näidatud **JSON-fail**. Kui käivitaja peatub, saada sama raport; kui
raportit ei loodud, saada **STOP**-rida. Käsu kordamine pole tõrke lahendus.

## Kontrolli pärast uue versiooni valmimist

Oota, kuni Vercel näitab selle sama uue commit’i juures **Ready / Production**.
Seejärel tee telefonis sama brauseri ja **Garaaz** konto all järgmine kontroll:

1. Ava **Minu ala** ja lase piltide ettevalmistamisel lõppeda. Tavapärasel
   õnnestumisel ei ole vaja tehnilist koristust käsitsi kontrollida.
2. Ava **Lisa kuulutus**, täida vorm ja vali fotod. Oota teadet, et mustand on
   selles brauseris salvestatud. Laadi leht uuesti ning vaata, kas sisestatud
   väljad ja samad fotod taastusid.
3. Avalda kümne pildiga testkuulutus. Kontrolli, et kinnitus ja kuulutus on
   olemas, ning ava seejärel **Lisa järgmine kuulutus**. Uus vorm peab avanema
   eelmisest kuulutusest eraldi.

Kui mustandit ei õnnestu brauserisse salvestada, ütleb vorm seda otse. Hoia
selle vormi leht avatuna, sest viimati sisestatud andmed ja pildid on seal
alles. Kui avaldamine või piltide ettevalmistamine peatub, saada kuvatav teade
ja avatud **Tõrkeinfo**. Raporti saamiseks pole vaja brauseri andmeid
kustutada ega pooleliolevat avaldamist katkestada.

## Mida see samm teeb

Mustand säilib selles seadmes ja brauseris pärast edukat kohalikku
salvestamist. See aitab sama brauseri lehe uuesti laadimisel. Teises telefonis
või arvutis sama mustandi jätkamine tuleb serverimustandi järgmises etapis.
Brauseri andmete kustutamine võib kohaliku mustandi eemaldada.

Teenuste ja töö vormid võetakse sama põhimõtte järgi ette pärast seda, kui
tavakuulutuse tegelik kasutustee on kinnitatud. Selle uue paketi kohalik
kontroll ei tähenda veel, et Garaaz konto varasem koristus on tootmises valmis
või kümne pildiga avaldamine päris telefonis läbi proovitud.
