# Profiili tutvustuse kontroll — 10.12.2026

See kaust seob kolme kuvafaili ja kahe olemasoleva testifaili täpsed baidid
piiratud kontrollidega. `verification.json` on kokkuvõte; `browser.json`,
`node-tests.tap`, `build.log` ja `lint-comparison.json` on tõendid.
`source-review.json` kirjeldab eraldi sõltumatut lähtekoodi ülevaatust.

## Tõendi piir

92 testi kontrollivad olemasolevaid kliendi/profiili lepinguid. Vana renderduse
fixture viga kordus paigaldatud alusel `972c021`; fixture'ile lisati praeguse
aadressiredaktori nõutavad olekuväljad. Ühtegi kontrollväidet ei eemaldatud.

Brauseritõend kasutab tegelikku avaliku profiili komponenti koos tegelike
alamsektsioonidega, sünteetilist profiili ja kontrollitud lugemispiire.
Redaktori katse kasutab olemasolevat sünteetilist konto/RPC/HTTP fixture'it
koos tegeliku redaktori, hook'i, sessiooni ja salvestuskliendiga. See kinnitab
kuva ja kliendi salvestuse seose, mitte Productioni andmebaasi ega päriskontot.
Kaardil puudub fixture'is asukohapunkt ja pakkujakontrollid on anonüümses olekus.

Pildid vaadati üle kohalikus kontrollis. Raport sisaldab nende räsi; pildid ise
ei kuulu rakenduse sisendisse ega sellesse koodipaketti. Päris profiilikatse
tehakse pärast Maci paigaldust ja sama commit'i Ready / Production kinnitust.

## Käivitamine vajaduse korral

Olemasolevate viie komplekti täpne Node-käsk on `verification.json` failis.
Kohalik build kasutas sünteetilisi avalikke build-sätteid, mitte teenusevõtmeid.
Mac kasutab paigaldaja kaudu juba olemasolevat seadistust.

Kui on vaja sama kitsast visuaalkontrolli korrata, tee esmalt kandidaat-build
ja käivita hoidla juurest:

```bash
node docs/continuity/proofs/profile-introduction-20261210/check.mjs . /tmp/selqiro-profile-introduction-proof
```

Skript ei paigalda sõltuvusi. See vajab juba olemasolevat Playwrighti ja
Chromiumi. Playwrighti moodulitee võib tulla `SELQIRO_BROWSER_MODULES` või
`CODEX_PRIMARY_RUNTIME_NODE_MODULES` muutujast; Chromium võib tulla
`SELQIRO_BROWSER_HELPER` või `SELQIRO_BROWSER_EXECUTABLE` muutujast või
Playwrighti tavalisest paigaldusest. Maci väljalaskepakett ei nõua seda
ajutist visuaalharness'i; tema värav on olemasolevad 92 testi ja värske build.
