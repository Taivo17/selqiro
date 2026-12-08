# Hobusekuulutuse järgmine vorm ja Eesti asukoha eeltäide

## Põhjus ja tulemus

Taastatud avaldamispäevik omab eelmise käsu tulemust. Enne parandust jäi
selle tulemus paneelina pika disabled-vormi alla. Nüüd on mitte-redigeeritava
hobusesessiooni paneel vormi ees ning lukustatud hobuseväljad peidetud.
Järgmise kuulutuse nupp kasutab sama olemasolevat täpse päeviku reset-teed.
Lehe avamine ei kustuta tulemust, tundmatut käsku ega teise vahekaardi tööd.
Eduka reset-järel kuvatakse uus vorm ja fookus liigub pealkirjale.

## Eeltäite allikas ja tähendus

`POST /api/v2/offer-location/horse-default` on ainult lugemise tegevus.
See kasutab olemasolevat `get_my_offer_location_default_v1` omanikupäringut
samade oodatud kasutaja/identiteedi argumentide ja kasutaja mandaadiga.
Vastus sisaldab ainult EE riigikoodi, asulat/valda ja piirkonda. Puuduv või
välisriigi asukoht annab nulli. Täpsed aadressid, koordinaadid, teenusepakkuja
ID-d ja generic location proof ei kuulu hobuse eeltäite vastusesse.

See on aktiivse profiili ühekordne muudetav soovitus uuele vormile. Hobuse
tegelik asukoht ning otsingu soovitud piirkond jäävad eraldi harudesse.
Avaldamise olemasolev EE-piirang, tingimused ja salvestusleping säilivad.
GPS-i, IP-d, otsingukohta ega varasema teise profiili asukohta ei kasutata.

## Hiliste tulemuste piirid

Eeltäide eeldab muutmata tühja vastavat haru, sama vormipõlvkonda, aktiivset
kasutajat/identiteeti, sama sisurežiimi, õigustatud redigeerivat loomissessiooni
ning puuduvaid avaldamisandmeid. Vahetused tühistavad päringu; hiline tulemus
kontrollitakse uuesti enne rakendamist. Ka teises vahekaardis tekkinud päevik
peatab eeltäite enne storage-sündmuse jõudmist. Käsitsi kirjutamine ja teadlik
tühjendus on ülimuslikud. Omaniku muutmisvorm ei kasuta uut eeltäidet.

Valikulise vaikekoha puudumine või tehniline ebaõnnestumine jätab käsitsi
valimise kasutatavaks. Konto/identiteedi õiguse viga kasutab olemasolevat
konteksti uuesti kontrollimise teed; seda ei käsitleta lihtsalt puuduva kohana.

## Kontroll ja väljastamine

Sihitud katsed hõlmavad tegelikke vormi/sessiooni/tegevuse komponente,
hiliseid vaikekoha vastuseid, kasutaja tühjendust, haru/konto/režiimi vahetust,
taastatud ja teise vahekaardi päevikuid, StrictMode'i ning serveri ja kliendi
EE/õiguse/privaatsuse piiranguid. Transpordi ja DOM-i piirid on sünteetilised.
Päris Chromiumi binaar puudub; uut brauseri läbimist ei väideta.
Lõpliku allika testid, build ja pakendi kontroll on eraldi proof/validation
all. Uus tegelik Maci jooks ja telefoni/arvuti vormikatse on järelkontroll.

Pakett ei muuda SQL-i, sõltuvusi ega piltide kontrollimise/töötlemise lepingut.
Uuendaja on lähtekoodipõhine ja ei sisalda DB/Storage-kirjutust ega DB-lugemist.
