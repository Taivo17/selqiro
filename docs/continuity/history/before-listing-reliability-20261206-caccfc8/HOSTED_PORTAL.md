# Selqiro — takerdunud avaldamise taastamine

Seis: 06.12.2026 Europe/Tallinn. Kinnitatud lähtealus on `be6a964`.
Eelmine paigaldus on raporti ja sama commit’i Ready / Production kuvatõmmisega vastu võetud.
Telefoni Garaaz katse jäi siiski kontrolliringi; selle algset serverivastust pole jäädvustatud.

## Paigaldamine

Laadi `selqiro-avaldamise-taastamise-parandus-20261206.zip` alla ja paki Downloads-kaustas lahti. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avaldamise-taastamise-parandus-20261206/uuenda.py" --publish
```

Uuendaja kontrollib projekti `/Users/taivo/selqiro` täpset lähteolekut ja remote’i,
rakendab pakitud lähtefailid ning teeb sihitud katsed, tööüleandmise kontrolli ja
värske build’i. Seejärel teeb ta täpse muudatuse commit/push’i ning kontrollib
remote’i tulemust. Kasutatakse olemasolevaid sõltuvusi.

Pakett muudab avaldamise taastamist ja tõrgete näitamist. See ei tee
andmebaasipäringuid ega kasuta Supabase CLI võtmehoidlat. Poolelioleva telefoni
katse taastamisandmed säilivad. Kuulutusi, pilte ega kontosid ei kustutata.

Saada lõpus `SAADA SEE FAIL:` real näidatud täpne JSON-raport. Sama käivituse fail
valitakse Finderis. Peatuse korral saada samuti see fail; kui seda ei tekkinud,
saada `STOP:` rida. Vanu paigalduspakke ei ole vaja uuesti käivitada.

## Telefoni säilinud katse kontroll

Pärast selle uue commit’i **Ready / Production** olekut:

1. Laadi portaal **samas telefoni brauseris** uuesti. Säilita brauseri andmed ja
   kasuta sama Garaaz kontot/identiteeti, mille all katse alustasid.
2. Ava **Minu ala → Lisa kuulutus** ja lase automaatsel kontrollil lõppeda.
3. Kui ilmub **Kuulutus on avaldatud**, ava selle link ja kontrolli tulemust.
4. Kui leitakse pooleliolev katse, näitab vorm jätkamise võimalust. Uuesti
   vajalike fotode korral vali sama katse algsed fotod; algset kuulutust ei
   asendata uue vormi andmetega.
5. Kui kontroll endiselt ei õnnestu, ava **Tõrkeinfo**, vajuta **Kopeeri
   tõrkeinfo** ja saada see koos telefoni vaate kuvatõmmise ning brauseri nimega.
   Kui kopeerimine ei toimi, piisab avatud Tõrkeinfo kuvatõmmisest.

Kui päis ütleb **Identiteedi kontroll ebaõnnestus**, saab selle juures identiteedi
lugemist uuesti käivitada. Avaldamise õiguse keeldumise järel tuleb eraldi
kontrollida sisselogimist ja aktiivset identiteeti. Teise identiteedi valimine
säilitab algse identiteedi katse selle enda all.

Kui server katset ei leia, jäävad brauseri taastamisandmed alles ja uue koopia
avaldamine ei alga automaatselt. Ära tühjenda selle olukorra lahendamiseks
brauseri andmeid. **Katkesta avaldamine** on eraldi teadlik tegevus; käesolev
paigaldus seda ei käivita. Tõrke püsimisel saada kõigepealt tõrkeinfo.

## Mis muutub

- Aegunud tulemusekontroll vabastab avaldamise luku ka siis, kui SDK sisselogimise
  päring veel ootab. Hiline vastus ei saada uut HTTP-päringut.
- Käsitsi ja automaatne seisu lugemine on piiratud; kontrolli ajal kuvatakse
  **Kontrollin avaldamise seisu**, mitte eksitavat avaldamise edenemise teadet.
- Kindlad ettevalmistuse mahu- ja katsete piirangud saavad oma veateate.
- Päise laadimisviga eristatakse puuduvast identiteedivalikust.
- Juba avaldatud kuulutuse kinnitus säilib ka katkestamise võidujooksus.

Tõrkeinfo sisaldab ainult kindlast loendist valitud koodi, etappi ja võimalikku
HTTP-staatust. See ei sisalda kuulutuse sisu, fotosid, kontode ID-sid ega tokeneid.
Kohalikud sihitud katsed ja build on paketi kontrollaruandes; need ei asenda
sama telefoni säilinud katse kontrolli pärast uut paigaldust.
