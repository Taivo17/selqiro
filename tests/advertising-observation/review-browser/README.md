# Halduri reklaamivaate ühenduskatse

GitHub Actions käivitab selle katse üksnes haru `work/reklaami-brauserikatse-20261226` uuendamisel.
Katse avab Chrome’is sama haldurivaate kolmes aknas. Arvuti mõõt on 1440 × 900,
puutega telefonivaadete mõõdud on 390 × 844 ja 320 × 640 CSS-pikslit.

## Kontroll

1. Ava näidisreklaam. Kontrolli, et foto laadib, blokeeringu põhjus, ooteaeg ja järgmine samm on nähtaval.
2. Värskenda. Katkesta ühendus pärast vastuse saabumist enne selle kuvamist.
   Vana juhis ja kellaaeg peavad kaduma. Haldur peab nägema juhist linki mitte avada.
3. Taasta ühendus. Olek jääb kinnitamata, kuni haldur vajutab „Värskenda olekut”.
   Tagasta katkestatud lugemise hilinenud vastus uuema lugemise ajal. Nähtavale peab jõudma uus põhjus.
4. Katkesta ühendus ka valmis tulemuse juures. Pärast taastumist jäta järgmine lugemine
   vastuseta. Oota ära rakenduse kaheksasekundiline tähtaeg ja värskenda käsitsi.
5. Kontrolli mõlemat paigutust, külgülevoolu, vähemalt 44 piksli kõrgust nuppu,
   selle tabatavust, puudet ja arvutis ka sisestusklahvi. Võrdle lugemiste täpset järjekorda.

## Piirid

Katses töötavad rakenduse haldurivaade, pildi lugemine, olekupaneel, selle kontroller,
portaali Tailwindi stiilid ja paneeli CSS. Kasutatakse portaali põhisisu laiust ja vahekaugusi.
Päis, sisselogimine, konto, järjekorra vastused, reklaam, foto ja blokeeringu andmed on
kas välja jäetud või asendatud katseandmetega. Kohalik HTTP-server kuulab ainult aadressil
127.0.0.1. Ühenduse olekut vahetab Playwright. Päris seadmeid, pilveandmebaasi,
Google’i teenust ega reklaami avaldamist katse ei kasuta. Katse ei lisa portaali uut marsruuti.

## Kordamine

Kasuta Node 24, hoidla lukustatud sõltuvusi, eraldi paigaldatud playwright-core 1.56.1
ja Chrome’i. Täpsed paigaldussammud on töövoos `.github/workflows/selqiro-review-hold-browser.yml`.
Käivita hoidla juurkaustas, kui NODE_PATH viitab testidraiveri sõltuvustele.

```sh
node tests/advertising-observation/review-browser/check.cjs --bundle
REVIEW_BROWSER="$(command -v google-chrome)" node tests/advertising-observation/review-browser/check.cjs
```

Esimene käsk kontrollib ainult katsevaate ehitamist. Teine teeb brauserikatse.
Töövoog säilitab näidisvaate PNG-pildid ja mõõtmised failis `results.json` seitse päeva
GitHub Actionsi väljundis `review-hold-browser`. Ebaõnnestumisel vaata ka vastava laiuse veapilti ja käivituse logi.
