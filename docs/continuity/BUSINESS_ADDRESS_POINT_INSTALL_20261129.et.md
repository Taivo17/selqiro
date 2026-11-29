# Ettevõtte täpse aadressipunkti kasutuselevõtt

Pakett: `selqiro-ettevotte-aadressipunkt-20261129.zip`.
Lähtealus: `ae2f51c8528ffcd5642c19b90cbc43d3d246bce4`.
Muudatus täiendab olemasolevat avaliku profiili kaarti. Kasutab sama
serveri Geoapify võtit; uut võtit ega uut teenusekontot pole vaja.

## Üks järgmine käsk

Paki uus ZIP Downloads-kaustas lahti, nii et tekib kaust
`selqiro-ettevotte-aadressipunkt-20261129`. Käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-ettevotte-aadressipunkt-20261129/uuenda.py" --publish
```

Uuendaja kasutab olemasolevat projekti `/Users/taivo/selqiro`. Enne kirjutusi
kontrollib see tegelikku `main`-haru, HEAD-i, tööpuud, indexit, lähtefaile,
remote'i ning vastuvõetud käikude päevikuid. Kasutaja muudatusi ei kirjutata üle.

Seejärel lisab uuendaja selle paketi lähtekoodi, käivitab ühe fookustestide
jooksu ja värske build'i ning kontrollib vajalikke andmebaasi metaandmeid.
Ainult sobiva aluse korral lisatakse uued aadressipunkti tabelid/funktsioonid,
kontrollitakse pärast-COMMIT vastust ja tehakse eraldi järelkontroll.
Kõigi kontrollide läbimisel teeb uuendaja commit'i ja push'i.

Commit'i pealkiri:

**Show confirmed business address point on public profile map**

Saada käigu lõpus täpselt fail, mille tee on real **SAADA SEE FAIL:**.
Selle privaatne unikaalne koopia tehakse Downloads-kausta ja avatakse Finderis.
Sama kehtib peatumise korral. Kui raportit ei tekkinud, saada STOP-rida.
Vanu raporteid, päevikuid ega juba väljastatud pakette ei muudeta.

## Sama versiooni kasutuskontroll

Kui raport on korras ja sama uus commit on Vercelis **Ready / Production**:

1. Ava ettevõtte profiili muutmine. Veendu, et riik/linn on kinnitatud ning
   täpse aadressi avaldamine on valitud. Sisesta või kontrolli aadressiteksti.
2. Vali **Leia aadress kaardil**, ava sobiv tulemus ning kontrolli markerit.
   Vali **Kasuta seda punkti**, seejärel salvesta profiil senise nupuga.
3. Ava vorm uuesti. Kinnitatud punkt peab olema alles. Ava avalik profiil:
   kaart peab näitama ettevõtte valitud punkti, mitte ainult linna keskpunkti.
4. Ava suurema kaardi ja Google Mapsi link. Mõlemad peavad lähtuma samast
   kinnitatud punktist. Otsingutulemus tuleb sisuliselt üle kontrollida;
   märgi juures peab olema sinu tegelik avalik tegevuskoht.
5. Muuda aadressiteksti ja salvesta uue punktita. Vana hoone tähis peab kaduma;
   üldine piirkonnakaart võib jääda. Leia ja kinnita vajadusel uus punkt.
6. Peida profiili asukoht ja salvesta. Avalikul profiilil ei tohi olla kaarti,
   aadressilinki ega täpset punkti. Taasta hiljem soovitud nähtavus ja salvesta.
7. Eraisiku profiilis täpse aadressipunkti valikut ei ole; linn/piirkond toimib edasi.

Kui aadressile ei leita sobivat hoonevastet, jääb piirkonnakaart alles.
Paranda aadressi kirjapilti või valitud piirkonda ning proovi uuesti.
Tühjast vastusest ei tekitata oletuslikku hoonepunkti.

Kohalikud sünteetilised testid ei asenda selle päris aadressi leidmist ega
välise kaardi laadimise vastuvõttu. Ettevalmistus, Maci paigaldus,
andmebaasimuudatus, GitHubi push ja tootmise vastuvõtt märgitakse eraldi.

## Peatumisel

Lahendame sama käigu raportis näidatud põhjuse. Eelmise kaardipaketi,
asukoha paigaldaja või vana metadata kontrolli käske ei korrata.
Kinnitamata SQL-i rakendamist uuesti ei saadeta. Kui projekt on edasi
liikunud, tuleb uus lähtealus läbi vaadata ja pakett selle vastu ette valmistada.

Pärast selle sammu vastuvõttu jätkub ASUKOHT-2: uue kuulutuse, teenuse ja
tööpakkumise ühekordne asukoha eeltäide aktiivsest profiilist. Konto kustutamise
tervik on endiselt pooleli ja pausil; selle paketi käsk ei sulge ega kustuta kontosid.
