# Selqiro — kuulutuste loendi kiiruseparandus

Seis: 05.12.2026 Europe/Tallinn. Pakett parandab nelja avaliku SQL-lugeja avatari väljundit. Kinnitatud lähtealus on commit `0e1558ce003025d872554e450e2786b59164024d` ja 05.12 kell 14:09 tehtud ainult lugemise raport.

## Üks käsk

Paki `selqiro-kuulutuste-kiiruse-parandus-20261205.zip` Downloads-kaustas lahti ning käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuste-kiiruse-parandus-20261205/uuenda.py" --publish
```

Uuendaja kontrollib `/Users/taivo/selqiro` tegelikku haru, HEAD-i, tööpuud, indeksit, kinnitatud remote’i, faile, olemasolevaid sõltuvusi ja pilvefunktsioonide lähteolekut. Seejärel lisab uue repair-lähtekoodi ning dokumendid ja teeb ühe värske build’i. Enne üht kitsast SQL-tehingut salvestatakse püsiv rakendamiskavatsus; pärast vastust loetakse tegelik kataloog eraldi uuesti. Alles kinnitatud tulemuse järel tehakse täpselt selle paketi commit ja push. Andmebaasi rakendumine, lähtekoodi avaldamine ning Verceli deployment on raportis eraldi.

Ligipääs kasutab Macis juba olemasolevat Supabase’i autentimist. Kui macOS küsib võtmehoidla luba, puudutab see olemasolevat „Supabase CLI” kirjet. Uut sisselogimist ega CLI/sõltuvuste paigaldust ei nõuta.

## Saada sama käivituse raport

Lõpus prinditakse `SAADA SEE FAIL: <täpne absoluutne tee>` ja see uus privaatne JSON-fail valitakse Finderis. Saada just see fail ka peatumise korral. Koopia tõrke korral näidatakse kontrollitud originaali; Finderi tõrke korral prinditakse täpne asukoht. Kui raportit ei tekkinud, saada `STOP`-rida. Kõik varasemad päevikud ja koopiad säilivad.

Ebaselge SQL-vastuse järel ei käivitata sama mutatsiooni automaatselt uuesti. Sama käsk loeb esmalt enda täpset jätkuseisu ning pilvefunktsioonide tegelikku olekut. Kui muudatus on kinnitatud, jätkatakse järelejäänud etappe; kui seis on tundmatu või rakendumata, peatutakse raportiga. Ära kustuta jätkamise päevikut ega korda vana diagnostika- või galeriiuuendajat.

## Pärast kinnitatud paigaldust

Kui raportis nimetatud uus commit on Vercelis Ready / Production, ava värske leht ja vali menüüst „Kuulutused”. Vaata, kui kaua kulub esimeste päris kaartide ilmumiseni. Ava ka üks uus V2 kuulutus ja proovi selle pilte. Võrdle sama seadme ja ühendusega; build’i edu ei mõõda brauseri kiirust. Kui viga kordub, saada selle kasutustee veateade ja uue käivituse raport.

## Ulatus

Parandus tagastab inline `data:`-avatari avalikus kuulutusevastuses `null`-ina. Profiili originaal, pildid, kuulutuste sisu, omaniku- ja nähtavuskontrollid säilivad. Uued SQL-failid lisatakse `supabase/repairs/20261205_public_avatar_projection/` alla; vanu release’e või migration’e üle ei kirjutata. Kontosid, kuulutusi ega Storage’i objekte ei kustutata.

300 s piltide / 60 s otsingu-detaili ligikaudsed vahemälusihid, vana V1 testsisu kõrvaldamine ja kuulutuse ost/müük/rent/tasuta liigid on järgmised eraldi tööd. Selle paketiga ei väideta nende valmimist ega 100 000 samaaegse kasutaja suutlikkust.
