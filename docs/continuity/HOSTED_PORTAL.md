# Selqiro — nähtavate kaartide pildijärjekorra parandus

Seis: 05.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`, üleandmine genereeritakse sellest. Eelmise avatari kiirusepaketi tegelik raport ja c6d79dc Ready / Production on vastu võetud; seda paigaldajat ei korrata.

## Üks järgmine tegevus

Järgi `docs/continuity/SCROLL_LOADING_INSTALL_20261205.et.md` ühe uue paketi käsku:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kerimise-piltide-parandus-20261205/uuenda.py" --publish
```

Uuendaja kontrollib Maci/Giti tegelikku lähteolekut ja olemasolevaid sõltuvusi, rakendab kliendiparanduse ning seotud dokumendid, teeb sihitud pildikontrolli, handoff-kontrolli ja ühe build’i ning täpse commit/push’i. Uuendaja ei otsi Supabase’i haldusligipääsu ega sisalda SQL-i haldustoiminguid. Kõik sisu, kontod ja failid säilivad.

Saada sama käivituse `SAADA SEE FAIL` real nimetatud JSON ka peatumisel. Kui raport ei valminud, saada `STOP`-rida. Kui sama pakett on juba käivitatud, kontrolli esmalt raporti etappi. Pärast uue commit’i Ready / Production olekut proovi Kuulutuste ja Teenuste varast kerimist alla/üles ning kümne foto galeriid. Uut ajavõitu ei loeta ettevalmistusest järeldatuks.

Vana testsisu täpne koristusvalik, konto sulgemine, 300/60 s vahemälusihid ja kuulutuste ost/müük/rent/tasuta jäävad järgnevateks töödeks. `SERVICE_ACCESS.json` on ajalooline teenusesihtide viide, selle vana NEXT ei ole tänane käsk.
