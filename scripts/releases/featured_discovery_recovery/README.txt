SELQIRO — ESILETÕSTETUD REA PAIGALDUSE JÄTK (18.12.2026)

See pakett jätkab ainult 18.12.2026 kinnitatud peatunud paigaldust.
Algne paigaldus lõpetas 84 testi ja ehituse, kuid peatus enne ühtegi
andmebaasikirjutust või main-haru avaldamist. Põhjus oli pgcrypto tavapärane
HMAC-funktsiooni ülekoormus, mis puudus andmebaasi lähteolukorra kirjeldusest.

Jäta alles algne kaust Downloads/selqiro-esiletostetud-20261218 ning selle
paigalduspäevik. Jätkupakett kontrollib mõlema täpseid baite ja lukustab
algse päeviku ainult lugemiseks. Algseid faile ega raportit ei muudeta.

Käivita lahtipakitud jätkukaustast:
  python3 -I -B jatka.py --publish

Jätkupakett kontrollib esmalt algse kohaliku lähtekoodi, sõltuvuste ja ehituse
säilinud tõendeid, seejärel paigaldab täpselt kinnitatud paranduse.
Parandus on algse 51cb64f commit'i otsene järglane; remote main peab endiselt
olema c426919 või selle jätkupaigalduse juba kinnitatud täpne lõpp-commit.
Muid kohalikke muudatusi, indeksimuudatusi ega teise töö tulemust ei kirjutata üle.

Parandatud commit saab eraldi 84 testi, tööüleandmise kontrolli ja ühe uue
Next.js ehituse. Algse commit'i edukad testid ja ehitus säilivad ajalooliste
tõenditena. Uus ehitus on vajalik, sest Tailwind skaneerib ka muutunud
SQL-i, dokumentatsiooni ja paigaldusskripte.

Andmebaasi kontrollitakse parandatud täpse lähteolukorra kirjelduse vastu.
Lubatud on kuni üks paigalduskatse; eraldi ainult lugemise kontroll peab
kinnitama tulemuse enne sama kontrollitud commit'i main-harusse saatmist.
Ebaselge kirjutusvastuse järel tehakse ainult eraldi lugemiskontroll.
Kirjutust ega ebaselge tulemusega push'i automaatselt ei korrata.
Lõpetatud jätkupaketi uuesti käivitamine väljastab sama jooksu raporti.

TEST-esiletõstmisi see pakett ei aktiveeri. Päris pakkumise TEST-aktiveerimine
vajab eraldi valitud pakkumist, sõnaselget algus- ja lõpuaega ning administraatorit.
Hindu, kestusi, Energia liikumist ega makseid ei lisata. Tasuline aktiveerimine
jääb suletuks. Verceli Ready/Production ja portaali tegelik kasutus kinnitatakse
alles pärast selle konkreetse commit'i paigaldamist.

Tulemuseks salvestatakse Downloads-kausta jätkupaigalduse raport. Peatumisel
saada STOP-rida ja uus raport; algse paketi päevikut ei tohi kustutada ega lähtestada.
