# Teadete loetavuse peatunud build’i jätk

13.12.2026. Rakenduse kandidaat on muutumatu `a95f83b`, puu
`e9e4869da5e82a6723400ffb87ecec2645ca2e77`. PR #14 säilib selle kandidaadi
ülevaatena. Jätku käivitusfailid ja dokumentatsioon on eraldi tööharul.

## Tõendatud seis ja teadmata tulemus

Kasutaja raporti SHA-256 on
`75f5bec991c528fd68676ec02d296b0d01cbd201267c28cc31a99912da15d175`.
Esimesed 136 käsku on lõpetatud. Testide kirje 82 kinnitab 78 testi ning
kirje 109 genereeritud üleandmise kontrolli. Mõlemad seostuvad sama
lähtepuu, Node’i binaari, sõltuvuste ja keskkonnafailide metaandmetega.

Viimane kirje 136 on `build`, `running`, `cleanup: pending`; puuduvad
exit-kood, lõpetamise aeg, väljundiräsid ja build-väljundite tõend.
`LOCAL_ERROR` ei säilitanud erindi tüüpi ega errno väärtust. Push ei alanud.

Algse käsujälgija erindikäsitlus võis uue kohaliku vea tõttu katkeda enne
tulemuse salvestamist. Eraldi veasüstimise katsed kordasid raportikuju nii
protsessirühma vaatlusveaga kui esmase vea järel tekkinud cleanup-veaga.
Need on koodi omaduse tõendid, mitte Maci konkreetse vea diagnoos.

## Üks eraldi jätk

`scripts/releases/announcement_readability_continue` seob täpse vana
manifesti, kogu vana raporti baidid ja checkpoint’i. Vana lukk võetakse
olemasoleval failil ainult lugemise kaudu; vana cursor ja checkpoint ei
muutu. Uue päeviku aktiivsesse käskude loendisse kopeeritakse ainult 136
lõpetatud kirjet, et testi/handoff’i indeksid säiliksid. Vana teadmata
build’i kirje ja intent jäävad eraldi päritolutõendisse muutmata kujul.

Jätk kasutab olemasolevaid `profile_announcements` protsessimooduleid:
`transport`, `process_snapshot`, `process_cleanup`, `runtime_check` ja
`error_summary`. Pakend seob nende täpsed baidid runtime-lähtepuuga.
Väike ühilduvuskiht suunab algse GitGuard’i ja Verification’i kasutatava
käsu uue jälgija kaudu. Vana käsujälgijat jätk ei käivita.

Uus jälgija salvestab käsu exit-koodi, väljundite mahu/räsid ja täielikkuse,
turvalised lokaalse vea väljad ning protsessi lõpetamise tõendi. See ei
ekspordi käsu argumente, keskkonnamuutujate väärtusi ega toorest väljundit.
See võib lõpetada ainult enda veel reap’imata alamprotsessi; juba reaped
protsessi vana numbriga rühmale signaali ei saadeta.

## Praeguse protsessi kontroll

Kaks piiratud vaatlust loevad praeguse kasutaja JavaScripti runtime’ide
metaandmeid ja cwd seost konkreetse projektiga. Puuduvad või muutuvad
tõendid peatavad. Olemasolevatele runtime’idele signaale ei saadeta.
Vaatlus salvestab sõnaselgelt `old_cleanup_reconstructed: false`.

Praeguse seotud runtime’i puudumine, puhas täpne a95f83b lähtepuu/index
ning varasemate sisendite võrdsus lubavad ühe **uue** build’i. Build’i
durable intent eelneb protsessi käivitamisele. Mõlemad vanad kontrollid
säilivad; rakenduse teste ega handoff’i uuesti ei käivitata.

Build’i õnnestumine nõuab exit 0, täielikku väljundit, kinnitatud
protsessilõppu, oodatud Next.js koostamist, samu sisendeid ning täpset
build-väljundite kontrolli. Olemasolev kontroll lubab vaid sama projekti
kontrollitud node_modules-kausta suunduvaid lubatud suhtelisi linke.
Ebaselge uue build’i korduskäivitamine ei paranda tõendit; see peatub.

## Avaldamine ja piirid

Enne push’i korratakse praeguse runtime’i ja tõendite kontrolli. Remote
main peab vastama kinnitatud alusele või sama jätku juba saadetud täpsele
kandidaadile. Push saadab ainult a95f83b; uue runtime-haru commit’i see
Maci projekti ei paigalda. Ebaselget push’i kontrollitakse lugemisega,
kirjutust ei korrata. Uus eraldi raport valitakse Finderis täpse nimega.

SQL-i, Storage’i, sõltuvuste ega keskkonnaseadete kirjutusi pole. Vana
ZIP, runtime ja päevik jäävad alles. GitHubi eelvaate tulemus, main push,
Productioni Ready ning tegelik brauserikasutus jäävad eraldi tõenditeks.
