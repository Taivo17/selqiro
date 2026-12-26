# Halduri reklaamivaate ühenduskatse

GitHub Actions käivitab katse ainult haru `work/reklaami-brauserikatse-20261226` uuendamisel.
Praegune töövoog kasutab macOS-is Playwrighti WebKiti ning iPhone SE, iPhone 13 ja
iPhone 14 Pro Maxi seadmeprofiile. Katse kasutab iga profiili vaateala, ekraanitihedust
ja puutesisendit. Tulemused ei kinnita käitumist füüsilisel iPhone’il ega Safari enda kasutajaliideses.
WebKit võib emuleerimisel teatada riistvaraliste puutepunktide arvuks nulli.
Katse teeb kõik seitse vajutust Playwrighti `tap`-käsuga, kontrollib nupu sündmusi
ja salvestab sisendsündmuste liigid. Puutepunktide arvu loetakse eraldi.
Varasem [Chrome’i katse](https://github.com/Taivo17/selqiro/actions/runs/51940493713)
käis versioonil `3692131`.

## Kontroll

1. Ava näidisreklaam. Kontrolli, et foto laadib ning põhjus, ooteaeg ja järgmine samm on nähtaval.
2. Värskenda. Katkesta ühendus pärast vastuse saabumist enne selle kuvamist.
   Vana juhis ja aeg peavad kaduma enne kaheksasekundilist tähtaega.
   Haldur peab nägema juhist linki mitte avada.
3. Taasta ühendus. Olek jääb kinnitamata, kuni haldur vajutab „Värskenda olekut”.
   Tagasta katkestatud lugemise hilinenud vastus uuema lugemise ajal. Nähtavale peab jõudma uus põhjus.
4. Katkesta ühendus ka valmis tulemuse juures. Pärast taastumist jäta järgmine lugemine
   vastuseta. Oota ära rakenduse kaheksasekundiline tähtaeg ja värskenda käsitsi.
5. Katkesta järgmine HTTP-vastus poolelt teelt, kui brauser on endiselt võrgus.
   Haldur peab saama värskendada käsitsi ka selle tõrke järel.
6. Kontrolli brauseri enda ühendussündmusi, lugemiste täpset järjekorda ja nupu tabatavust.
   Mõõda vähemalt 44 piksli kõrgust nuppu ning võimalikku külgülevoolu. Registreeri
   ajavööndi tähise reamurd eraldi loetavuse tähelepanekuna.

## Piirid

Katses töötavad rakenduse haldurivaade, pildi lugemine, olekupaneel, selle kontroller,
portaali Tailwindi stiilid ja paneeli CSS. Kasutatakse portaali põhisisu laiust ja vahekaugusi.
Päis ja sisselogimine on katsest välja jäetud. Konto, järjekorra vastused, reklaam, foto
ja blokeeringu andmed on näidised. Kohalik HTTP-server kuulab ainult aadressil 127.0.0.1.
Ühenduse olekut vahetab Playwright. Pilveandmebaasi, Google’i teenust ega reklaami avaldamist
katse ei kasuta. Katse ei lisa portaali uut marsruuti.

## Kordamine

Kasuta Node 24, hoidla lukustatud sõltuvusi ja eraldi paigaldatud playwright-core 1.56.1.
Paigaldussammud on töövoos `.github/workflows/selqiro-review-hold-browser.yml`.
Käivita hoidla juurkaustas, kui NODE_PATH viitab testidraiveri sõltuvustele.

```sh
node tests/advertising-observation/review-browser/check.cjs --bundle
node tests/advertising-observation/review-browser/check.cjs --webkit
```

Esimene käsk kontrollib katsevaate ehitamist. Teine teeb WebKiti brauserikatse.
Kohalik Chrome’i režiim kasutab võtme `--webkit` puudumisel muutujat `REVIEW_BROWSER`,
mille väärtus on Chrome’i käivitatava faili asukoht.
Töövoog säilitab näidisvaate PNG-pildid ja mõõtmised failis `results.json` seitse päeva
GitHub Actionsi väljundis `review-hold-webkit`. Tõrke korral vaata vastava laiuse pilti ja käivituse logi.
