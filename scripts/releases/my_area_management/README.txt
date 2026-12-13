Selqiro — Minu ala lühivaated ja kustutamine, 13.12.2026

Paki see kaust Downloads-kausta. Käivita tavapärases projekti terminalis:
python3 -I -B "$HOME/Downloads/selqiro-minu-ala-haldus-20261213/uuenda.py" --publish

Aluseks on main a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26.
Paigaldaja nõuab puhast ja täpset kohalikku main-haru ning kinnitatud Selqiro
remote'i. Kasutaja muudatuste või teise lähteversiooni korral ta peatub.
Ta toob kinnitatud arendusharu commit'i, kontrollib sihitud teste ja uut build'i,
paigaldab kustutamise andmebaasiosa ühe kaitstud tehinguna ning loeb tulemuse
eraldi üle. Alles selle kinnituse järel saadetakse sama commit main-harusse.

Paigaldus ei kustuta ühtegi sinu kuulutust, teenust, tööpakkumist ega teadet.
Portaalis kustutamiseks valid ise konkreetse kirje ja kinnitad selle eemaldamise.
Rohkema sisu vaatamiseks on Minu alas „Vaata kõiki”, lühivaates kuni viis kirjet.

Uut Supabase'i projekti ei looda, teenuseid uuesti ei ühendata. Kasutatakse
olemasolevat kontrollitud CLI-d. Ebaselget andmebaasikirjutust ega push'i ei
korrata automaatselt: tulemust kontrollitakse lugemisega. Läbitud kohalikke
kontrolle kasutatakse uuesti ainult sama lähtekoodi, sõltuvuste ja tõenditega.

Raport salvestatakse eraldi privaatsesse päevikusse ja unikaalse koopiana
Downloads-kausta. Lõpus näed „SAADA SEE FAIL: <täpne fail>”; Finder valib sama
faili. Saada see JSON ning sama commit'i Ready / Production kinnitus.
Kui raportit ei teki, saada kuvatud STOP-rida. Varasemaid pakke ei korrata.
