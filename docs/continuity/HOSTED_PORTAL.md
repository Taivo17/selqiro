# Selqiro — kuulutuste tehinguliigi paigaldamine

Seis: 05.12.2026 Europe/Tallinn. Kinnitatud tootmisalus on `e8235d6`.
Tehinguliigi eelkontrolli raport on vastu võetud; sama diagnostikat ei korrata.

## Üks käsk

Laadi `selqiro-kuulutuse-tehinguliik-20261205.zip` alla ja paki Downloads-kaustas
lahti. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuse-tehinguliik-20261205/uuenda.py" --publish
```

Uuendaja kasutab projekti `/Users/taivo/selqiro`. Ta kontrollib lähteolekut ja
tegelikku andmebaasikataloogi, rakendab failid, teeb sihitud kontrollid ning build'i,
ühe SQL-tehingu, eraldi kinnitava lugemise ja commit/push'i. Sisu ega pilte ei
kustutata, sõltuvusi ja uut teenuseühendust ei paigaldata.

Saada lõpus `SAADA SEE FAIL:` real näidatud täpne JSON-raport. Sama käivituse fail
valitakse Finderis. Ka peatuse korral saada see fail; kui raportit ei loodud,
saada `STOP:` rida. Uuendajat ei korrata pimesi, kui SQL-i tulemus jäi ebaselgeks.

## Pärast Ready / Production

Oota ära just uuendaja näidatud commit'i Verceli Ready / Production ja laadi
portaal uuesti. SQL-i rakendumise ning uue veebiversiooni vahel uusi kuulutusi
ära alusta: vana avatud leht ei ole uue V2 lepingu klient.

Kontrolli oma praeguse testkontoga nelja tavalist testkuulutust:

1. Müük: vali sobiv kategooria, lisa hind ja vähemalt üks pilt, avalda.
2. Ost: pane eelarve; otsingus ja detailis peab olema ostusoov ning eelarve.
3. Tasuta üleandmine: hind peab olema tasuta, summat ega valuutat pole vaja.
4. Rent: vali näiteks tööriistade kategooria, summa ja „päev”; avalikus vaates
   peab renditasu periood nähtav olema.

Seejärel muuda ühe kuulutuse liik ja hind, kontrolli Minu ala, detaili ning
liigifiltrit. Hobuste senised viis valikut peavad säilima. Vana teadmata liigiga
kirjet ei tohi automaatselt näidata müügi või tasuta üleandmisena.

Päris sõnumi kaart lisatakse ainult kasutaja enda teadliku kontaktiavamise ja
saatmise käigus. Varasemate vestluste kaardid jäävad oma algsesse seisu.

Teata, milline neist sammudest õnnestus või saada täpne veateade. Ettevalmistuse
build ja sünteetilised testid ei asenda seda päris kasutusteed.

## Järgmine eraldi töö

Pärast tehinguliigi kasutustee vastuvõttu tuleb lõpetada V2 poe-rubriigi
omanikukontrolliga lugemis-RPC ning sulgeda kasutuseta laiad tabeli SELECT-õigused.
Vana V1 testsisu kustutamine ja 100 000 kasutaja koormusvalmidus on eraldi tööd.
