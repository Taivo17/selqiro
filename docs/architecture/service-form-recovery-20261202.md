# Teenuse vormi taastamine ja valuuta — 02.12.2026

## Lähtealus ja leitud viga

Vastu võetud alus on `332becf785c27886ad3cca061a2b5eefd37a0e97`.
Maci tegelik raport kinnitab 802 testi, värsket build'i, üht kontrollitud
andmebaasirakendust ning commit/push-i. Kasutaja ekraanipilt näitab sama
commit'i Ready / Production olekut. Täpne vastuvõtukirje on
`docs/continuity/OFFER_FORMS_ACCEPTANCE_20261202.json`.

Kasutaja kinnitas kuulutuse lisaväljade avalikku kuvamist ja muutmist,
kuulutuse valuutamälu ning tööpakkumise lisamist. Teenuse loomisel jäi vorm
mõlema säilinud testprofiili all lukku ka pärast kinnitatud salvestamist.

Teenuse sessioon sidus lõpetamise kahe eri tulemusega: avaldamise kinnitatud
kviitungi ja järgneva omaniku muutmisandmete lugemisega. Teise sammu vea
korral jäi esimese sammu lõpetatud käsk taastamispäevikusse ja vorm lukku.
Tavalise poolelioleva käsu väljad ei taastunud uuesti avamisel nähtavasse
vormi; need olid peidetud taastamise kokkuvõttesse.

Eraldatud PostgreSQL-katse viis tegeliku prepare/publish/read vastuse läbi
muutmata TypeScripti kontrollide nii nulli kui kahe hallatava fotoga ning
asukohaga. Vormiluku põhjus on koodis tuvastatud. Tootmises ebaõnnestunud
omaniku lugemise algpõhjust ekraanipildid ega paigaldusraport ei tõenda.
Selles paranduses uut SQL-i ega andmebaasi teisendust ei ole.

## Kasutaja nähtavad olekud

| Seis | Nähtav tulemus | Lubatud jätk |
| --- | --- | --- |
| Uus vorm | Aktiivsed sisestusväljad | Täitmine ja avaldamine |
| Taastatud pooleliolev teenus | Senised andmed on vormis nähtavad | Sama avaldamise jätkamine või senise katse sulgemise järel muutmine/tühjendamine |
| Tulemus veel teadmata | Andmed säilivad, lõpetamist ei väideta | Sama käsu oleku kontroll; uut dubleerivat avaldamist ei alustata |
| Avaldamine kinnitatud | Avaldatud teenuse kokkuvõte ja lingid | „Vaata teenust”, muutmisvaade või „Lisa uus teenus” |
| Avaldatud teenuse muutmisvaadet ei saa laadida | Avaldamise kinnitus jääb kehtima | Järgmise teenuse loomine ei sõltu muutmisvaate lugemisest |

Kinnitatud loomise lõpetamisel omaniku muutmisandmeid automaatselt ei loeta.
Need laaditakse siis, kui kasutaja avab „Muuda teenust”.

„Jätka muutmist” ja poolelioleva avaldamise „Tühjenda väljad” peavad esmalt
saama sama käsu sulgemise kinnituse. Kui sulgemise vastus kaob, säilivad käsk
ja väljad. Kui avaldamine jõudis sulgemisest ette, näidatakse avaldatud
tulemust; seda teenust ei kustutata ega looda teist korda.

„Lisa uus teenus” lõpetab ainult selle täpselt kinnitatud loomiskäsu kohaliku
taastamise. Avaldatud teenus ja serveri ajalugu jäävad alles. Vana vaheleht
ei või tühjendada teise vahelehe uuemat käsku. Kasutaja, aktiivse profiili,
teenuse, päringu ja katse seosed kontrollitakse edasi.

Lehe sulgemisel kaob brauseri mälus olnud algfaili objekt. Taastatud käsk
säilitab fotode seosed ja kontrollandmed; vajaduse korral peab kasutaja
valima samad algfotod uuesti. Avaldamise kinnitust ei asendata pelgalt
kohalikult meelde jäetud vormi või HTTP 200 vastusega.

## Valuuta

Teenuse ja tööpakkumise viimane teadlik valuutavalik säilib selles brauseris
kasutaja ja aktiivse profiili kaupa. Teenuse ning tööpakkumise eelistused
on eraldi. Kuulutuse olemasolev valuutamälu säilib.

Eelistus täidab ainult uue puutumata vormi. Poolelioleva käsu, taastatud
vormi ja olemasoleva pakkumise salvestatud väärtus jääb ülimuslikuks.
Hilise vastusega ega profiili vahetamisega ei kirjutata inimese valikut üle.
Brauseri salvestusruumi puudumine ei takista vormi kasutamist. See ei ole
seadmeteülene kontoeelistus.

Tööpakkumise tühja tasuvälja korral jäävad avaldatud palgaandmete valuuta ja periood
senise lepingu järgi tühjaks. Teenuse kokkuleppehinna summa jääb tühjaks ning
senine teenuse leping säilitab kolmetähelise valuutakoodi. Hinnaliigi
muutmine ei kustuta meelde jäetud eelistust. Summasid ei teisendata.

## Kuulutuse avaldamise ooteaeg

Kuulutuse kliendisessioon juhib piltide ettevalmistust, üleslaadimist,
kontrolli ja lõplikku avaldamispäringut. „Kinnitan avaldamist” tähendab,
et lõplik päring on pooleli. See ei ole veel lõplik avaldamiskinnitus.

Ootevaade ütleb „Avaldamine on pooleli” ning palub hoida lehe avatuna kuni
teateni „Kuulutus on avaldatud”. Arvuti sulgemisel ei lubata brauserist
sõltumatut lõpetamist. Juba saadetud serveripäring võib siiski lõpetada;
naasmisel kontrollitakse sama salvestatud katse tulemust. Uut automaatset
avaldamist ega piltide üleslaadimise kordust selle muudatusega ei lisata.

## Kontod, asukoht ja tööjärg

Uus konto valib eraisiku **või** ettevõtte. Olemasolevad Taivo Garaaz ja
Milline Vedu testprofiilid koos sisuga säilivad. Nende taastamiskäsud ja
valuutaeelistused on eraldatud; kontode ühendamist ei kasutata vormiluku
parandusena. Konto kustutamise pooleliolev töö jääb pausile.

Uue pakkumise algkoht tuleb endiselt aktiivse profiili kinnitatud
linnast/piirkonnast. Pakkumise oma koht ja profiili koht on eraldi;
taastatud või käsitsi muudetud valik on profiili eeltäitest ülimuslik.

30 kaupa kerimislaadimine jääb commit'is 332becf rakendatud kujule.
Kasutaja pole üle 30 pakkumisega tootmise katset veel teinud. Brauserikatsed on ette valmistatud eraldatud sünteetiliste andmetega;
käesolevas keskkonnas puudub töötav Chromium. Reacti katserakendus on
kompileeritud, kuid brauseris ei ole ühtegi katsejuhtu käivitatud.

## Tõend ja paigaldus

Uue paketi kohalikud värsked kontrollid, sisendite räsid ja nende piirid
asuvad paketi `proof/` kataloogis. Need ei kinnita uut Maci käiku ega
tootmises kasutust. Paigaldusjuhis on
`docs/continuity/SERVICE_FORM_RECOVERY_INSTALL_20261202.et.md`.
Autoriteetne jooksev seis on `CURRENT_STATE.json`, millest genereeritakse
`docs/99_V2_HANDOFF_NEXT_CHAT.md`.
