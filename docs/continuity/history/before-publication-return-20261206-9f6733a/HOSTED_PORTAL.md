# Selqiro — valuuta ja kinnisvara seisukorra parandus

Seis: 05.12.2026 Europe/Tallinn. Kinnitatud lähtealus on `cc245b6`.
Asukoha eeltäide ja säilimine on sinu katse järgi korras.

## Üks käsk

Laadi `selqiro-kuulutuse-valuuta-ja-seisukorra-parandus-20261205.zip` alla ja paki Downloads-kaustas lahti. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-kuulutuse-valuuta-ja-seisukorra-parandus-20261205/uuenda.py" --publish
```

Uuendaja kontrollib projekti `/Users/taivo/selqiro` täpset lähteolekut ja remote’i
ning andmebaasi nelja muudetava funktsiooni ja nende sõltuvuste senist seisu.
Ta rakendab pakitud lähtefailid, teeb 85 sihitud rakenduse kontrolli,
tööüleandmise kontrolli ja värske build’i. Andmebaasi muudatus toimub ühe
piiratud tehinguna; eraldi lugemine kinnitab tulemuse enne commit/push’i.
macOS-i võtmehoidla küsimus puudutab olemasolevat **Supabase CLI** kirjet.

Saada lõpus `SAADA SEE FAIL:` real näidatud täpne JSON-raport. Sama käivituse fail
valitakse Finderis. Peatuse korral saada samuti see fail; kui seda ei tekkinud,
saada `STOP:` rida. Ära käivita varasemat paigaldajat selle sammu asemel.

## Pärast selle uue commit’i Ready / Production

Laadi portaal uuesti ning ava uus kuulutuse vorm.

1. Vali müük ja EUR, seejärel **Tasuta üleandmine → Rent**. Hinnaga vormis peab
   EUR alles olema. Summa tuleb uuesti sisestada. Samal vormil peab säilima asukoht.
   Soovi korral proovi sama teise valuutaga; käitumine ei ole EUR-i erand.
2. Vali **Kinnisvara → Korterid** või **Majad**. Seisukorras peavad olema uus/uusarendus,
   renoveeritud, heas seisukorras, vajab värskendamist, vajab renoveerimist ja
   pooleliolev ehitus. Ostul on see **Soovitud seisukord**.
3. Vali **Maa**: hoone seisukorra lahtrit ei küsita. Muu kategooria valimine ei
   tohi kanda kinnisvara seisukorda näiteks telefonile; sobimatu valik tühjeneb.
4. Avalda soovi korral üks väike kinnisvara testkuulutus valikuga **Renoveeritud**.
   Kontrolli sama väärtust avalikus detailis ja muutmisvormis ning otsingufiltriga.
   Kõigi kuue valiku jaoks pole vaja eraldi kuulutusi avaldada.

Valuutaüleminekut ja valikute kuvamist saab kontrollida ka midagi avaldamata.
Olemasolevaid kontosid, kuulutusi ega pilte pole selle katse jaoks vaja kustutada.

## Järgmised eraldi tööd

V2 poe-rubriigi omanikukontrolliga lugemine ja kasutuseta laia tabeli SELECT-pinna
sulgemine jäävad turvalisuse järgmisteks sammudeks. Suure samaaegse koormuse
valmidus vajab mõõtmist omaette; praegune parandus ei ole selle kinnitus.
