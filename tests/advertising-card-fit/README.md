# Pildi ja tekstiga reklaami sobitamise katsed

`fit.test.cjs` kontrollib V3 paigutuse säilimist, uut ülevaatuse sidumist
sobituse muutmisel, mõlema pildi säilimist, päris komponentide paigutusstiile,
raamide kokkulangemist, telefonipildi valikut ja pildi asendamise lähtestusi.

```bash
node --test tests/advertising-card-fit/fit.test.cjs
```

`browser-smoke.cjs` käivitab päris koostaja, sobitamise tööriista, sessiooni
ja pildivoo Chromiumis. Konto ja mustandipood on sünteetilised, serveripood
on asendatud eraldatud IndexedDB poega. Omaniku ülevaatuse võrgupaneel on
katsekontekstis asendatud. Salvestatud andmete eelvaade kasutab sama
`AdvertisingPreview` komponenti nagu päris ülevaatus, kuid brauserikatse ei
tõenda halduri autentimist ega serveri otsuse salvestamist.

Katse vajab kõigepealt edukat tootmisbuild'i, et laadida selle CSS. See
seob kasutatud lähtekoodi ja CSS-i kontrollsummad, keelab välised päringud
ning salvestab tulemuse ja ekraanipildid eraldi väljundkausta. Päris
Supabase'i, Storage'i, AI teenuse, Web Riski ega konto andmeid ei kasutata.
Uus paki manifest käivitab fikseeritud Node'i testid ja värske build'i;
brauseritõend jääb arenduse kontrolliks, mitte Maci paigaldaja sõltuvuseks.
