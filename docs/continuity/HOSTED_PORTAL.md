# Selqiro — avalike piltide CDN-vahemälu

Seis: 05.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`, üleandmine genereeritakse sellest. 56f8c78 kerimisparanduse tegelik raport ja Ready / Production on vastu võetud; vana paigaldajat ei korrata.

## Üks järgmine tegevus

Järgi `docs/continuity/PUBLIC_MEDIA_CDN_INSTALL_20261205.et.md` ühe uue paketi käsku:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avalike-piltide-vahemalu-20261205/uuenda.py" --publish
```

Uuendaja kontrollib Maci/Giti tegelikku lähteolekut ja sõltuvusi, rakendab eduka avaliku pildi 300 s CDN-poliitika, teeb sihitud testi, handoff-kontrolli ja ühe build’i ning täpse commit/push’i. Uus kood, Maci rakendumine, Verceli deployment ja CDN-i tegelik käitumine on eraldi tõendid. SQL-i ega Storage’i haldustoiminguid selles paketis pole.

Saada sama käivituse `SAADA SEE FAIL` real nimetatud JSON ka peatumisel. Kui raport ei valminud, saada `STOP`-rida. Seejärel kontrolli uue commit’i Ready / Production olekut, sama pildi CDN MISS→HIT/räsi ning hilisemat aegumist; proovi kümne foto teenuse avamist ja galeriid. Valmisolek ei tõenda automaatselt uut ajavõitu.

300 s on ligikaudne avaliku pildiseose ja vahemälu piir, mitte konto sulgemise/Auth-ban’i täieliku rakenduse lubadus. Omanikuvaated ja vead säilitavad no-store. Vana testsisu, konto sulgemine, 60 s otsing ning ost/müük/rent/tasuta jäävad eraldi töödeks. `SERVICE_ACCESS.json` on ajalooline teenusesihtide viide, selle vana NEXT ei ole tänane käsk.
