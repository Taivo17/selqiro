# Selqiro — Minu ala halduse paigaldus

Seis: 13.12.2026 Europe/Tallinn. Autoriteetne seis on `CURRENT_STATE.json`.
Teadete loetavuse parandus `a95f83b` on Maci raporti ja sama commit’i
Ready / Production kuvatõmmise järgi paigaldatud. Selle vana jätkamiskäsku
uuesti ei käivitata.

## Üks praegune käsk

Laadi uus `selqiro-minu-ala-haldus-20261213.zip` alla ja paki lahti Downloads-kausta.
Tekkiva kausta nimi on `selqiro-minu-ala-haldus-20261213`.
Tavapärases Selqiro terminalis käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-minu-ala-haldus-20261213/uuenda.py" --publish
```

Varasemaid pakikaustu pole selle käsu jaoks vaja. Paigaldaja kontrollib
olemasoleva `~/selqiro` projekti main-haru, tööpuud/indexit ja kinnitatud
remote’i. Lähteversioon on täpne `a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26`.
Kasutaja muudatusi ei kirjutata üle.

Järjekord: kontrollitud kandidaat → sihitud testid → üleandmise kooskõla →
värske build → olemasoleva andmebaasi eelkontroll → üks kaitstud SQL-tehing →
eraldi ainult lugemise kinnitus → sama commit’i main push.

Paigaldus ise ei kustuta ühtegi kuulutust, teenust, tööpakkumist ega teadet.
Selle järel saab kasutaja portaalis valida konkreetse kirje ja kinnitada
kustutamise. Uut Supabase’i projekti, kontosüsteemi ega teenuseühendust ei looda.

## Raport ja peatumine

Lõpus näitab terminal `SAADA SEE FAIL: <täpne fail>` ja Finder valib sama
unikaalse JSON-i. Saada see fail ning sama commit’i Ready / Production kinnitus.
Kui raportit ei teki, saada kuvatud STOP-rida. Varasemaid raporteid säilitatakse.

Kui SQL-i vastus jääb ebaselgeks, kontrollitakse tulemust ainult lugemisega.
Kui kontroll ei kinnita uut seisundit, main push ei alga. Ebaselget kirjutust
või push’i automaatselt uuesti ei saadeta. Juba läbitud kontrolle kasutatakse
uuesti ainult täpse lähtekoodi, sõltuvuste ja tõendite vastavuse korral.

Draft-PR on muudatuse ülevaatamiseks. Ära ühenda seda enne paigaldaja käivitamist:
paigaldaja seob andmebaasi tulemuse ja täpse kandidaat-commit’i avaldamise.

## Pärast sama commit’i Ready / Productionit

1. Ava Minu ala: teenused, tööpakkumised ja teated on alguses kuni viis kirjet.
   Rohkema sisu puhul ava „Vaata kõiki” ja seejärel „Näita vähem”.
2. Vali kuulutuse või teenuse haldusmenüüs „Kustuta”; tööl ja teatel on see
   otse rea juures. Esmalt vali kinnituses „Loobu” ja veendu, et sisu jääb alles.
3. Kustuta üks enda valitud testkirje iga sisuliigi juures. Veendu, et just
   see kirje kaob ja järgmine kirje jääb alles. Kui piltide lõppkoristus on
   ootel, eristab kasutajaliides seda juba kustutatud sisust.
4. Vaheta Taivo Garaazi ja Milline Vedu profiili. Haldus ja kinnitused peavad
   jääma aktiivse profiili piiresse. Telefonis kontrolli samade nuppude kasutust.

Pärast selle etapi vastuvõttu järgneb aktiivse profiili enda ja tema jälgitavate
profiilide avaldatud sisu ühine Uudiste vaade.
