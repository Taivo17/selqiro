# Selqiro — kuulutuste kiiruseparandus

Seis: 05.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`, loetav üleandmine genereeritakse sellest. Värske inventuur on lõppenud; vana ainult lugemise paketti ei korrata.

## Üks järgmine tegevus

Järgi `docs/continuity/LISTING_SPEED_INSTALL_20261205.et.md` ühe uue paketi käsku. Kui selle paketi raport on juba olemas, kontrolli kõigepealt täpset tulemust ja jätkuseisu.

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuste-kiiruse-parandus-20261205/uuenda.py" --publish
```

Uuendaja kontrollib Maci ja pilve tegelikku lähteolekut, lisab uue kitsa repair-lähtekoodi, teeb värske build’i, rakendab ühe SQL-tehingu, kontrollib COMMIT-i eraldi lugemisega ning teeb täpselt seotud commit/push’i. Peatumise ja ebaselge SQL-tulemuse käsitlus on samas juhises. Uut raportit, deployment’i ega ajavõitu ei loeta ettevalmistusest järeldatuks.

Saada sama käivituse `SAADA SEE FAIL` real nimetatud JSON ka peatumisel. Kui raport ei valminud, saada `STOP`-rida. Algne päevik ja kõik koopiad säilivad.

Kümne fotoga teenus, kõik hallatud V2 kuulutused, tööd, kontod ja sõnumid säilivad. 109 kaardistamata tavakuulutuse ID-loend on eraldi ülevaatuseks; see ei ole kustutusluba. Ligikaudne 300/60 s vahemälu ning ost/müük/rent/tasuta jäävad järgnevateks töödeks. `SERVICE_ACCESS.json` on ajalooline teenusesihtide viide, selle vana NEXT ei ole tänane käsk.
