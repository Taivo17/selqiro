SELQIRO — REKLAAMI TELEFONIPILDI PAIGALDUSE JÄTK (21.12.2026)

See pakett jätkab ainult 21.12.2026 raportiga kinnitatud peatunud paigaldust.
Algne paigaldus lõpetas 220 testi ja peatus tööüleandmise kontrollis.
Ehitust, andmebaasipäringuid ega main-haru avaldamist ei olnud veel alustatud.
Põhjus oli CURRENT_STATE seisukirje vale skeem ning sellele mittevastav
genereeritud tööüleandmise dokument. Jätk parandab need kaks dokumenti.

Jäta alles algne kaust Downloads/selqiro-reklaami-telefonipilt-20261221 ning selle
paigalduspäevik. Jätkupakett kontrollib mõlema täpseid baite ja lukustab
algse päeviku ainult lugemiseks. Algseid faile ega raportit ei muudeta.

Käivita lahtipakitud jätkukaustast:
  python3 -I -B jatka.py --publish

Jätkupakett kontrollib esmalt algse kohaliku lähtekoodi, Git-indeksi,
sõltuvuste ja 220 testi säilinud tõendeid, seejärel paigaldab täpselt
kinnitatud paranduse tavalise fast-forward-uuendusena.
Parandus on algse 41705d3 commit'i otsene järglane; remote main peab endiselt
olema 170733a või selle jätkupaigalduse juba kinnitatud täpne lõpp-commit.
Muid kohalikke muudatusi, indeksimuudatusi ega teise töö tulemust ei kirjutata üle.

Parandatud commit saab eraldi 220 testi, tööüleandmise kontrolli ja ühe
värske Next.js ehituse. Algse commit'i edukad testid jäävad ajalooliseks
tõendiks; neid ei kasutata uue commit'i kontrollide asendusena. Algse jooksu
ebaõnnestunud tööüleandmist ega tegemata ehitust ei märgita läbituks.
Ka pakendi koostamisel peab muutmata tööüleandmise generaator tootma
parandatud seisukirjest täpselt commit'is oleva dokumendi.

Telefonipildi rakenduskood, olemasolevad testid, jagatud paigaldusruntime ja
andmebaasi väljalase säilivad algse 41705d3 versiooniga bait-baidilt samana.
Pärast kohalikke kontrolle kasutatakse sama piiratud andmebaasi väljalaset.
Lubatud on kuni üks paigalduskatse; eraldi ainult lugemise kontroll peab
kinnitama tulemuse enne sama kontrollitud commit'i main-harusse saatmist.
Ebaselge kirjutusvastuse järel tehakse ainult eraldi lugemiskontroll.
Kirjutust ega ebaselge tulemusega push'i automaatselt ei korrata.
Lõpetatud jätkupaketi uuesti käivitamine väljastab sama jooksu raporti.

Vabatahtlik telefonipilt kasutab olemasolevat 2:1 telefonivaadet. Arvutivaade
on 5:1; telefonipildi puudumisel kasutatakse põhipilti. Reklaami avalik näitamine
ja tasuline aktiveerimine jäävad suletuks. Verceli Ready/Production ja
telefonipildi tegelik kasutus kinnitatakse pärast selle konkreetse commit'i
paigaldamist.

Tulemuseks salvestatakse Downloads-kausta jätkupaigalduse raport. Peatumisel
saada STOP-rida ja uus raport; algse paketi päevikut ei tohi kustutada ega lähtestada.
