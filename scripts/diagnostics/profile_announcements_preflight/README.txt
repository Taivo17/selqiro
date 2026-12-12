SELQIRO — PROFIILITEADETE EELKONTROLL, 12.12.2026

See kontroll kuulub raporti juurde, mis peatus 12.12.2026 kell 13.02 Eesti aja
järgi veaga CLI_EXECUTION_FAILED. Rakenduse 82 testi, tööüleandmise kontroll ja
build õnnestusid. Paigaldavat andmebaasipäringut ei käivitatud.

1. Paki ZIP lahti Downloads-kausta. Jäta varasem kaust
   selqiro-profiili-teated-20261212 ja projekt selqiro oma kohale.
2. Käivita Terminalis üks käsk:

python3 -I -B "$HOME/Downloads/selqiro-profiili-teadete-eelkontroll-20261212/loe_seis.py"

3. Saada käsu lõpus reale SAADA SEE FAIL: märgitud uus JSON-raport.
   Käsk valib selle faili Finderis.

Kontroll loeb algse paigalduspaki, päeviku, lähtekoodi, sõltuvuste ja build'i
tõendeid. Seejärel teeb ta ühe ainult lugemise päringu samasse seotud
Supabase'i projekti. Päring näitab eelkontrolli õigusi ning andmebaasi seisundi
kontrolli tulemust eraldi. SQL-veast salvestatakse veakood ja ainult eelnevalt
määratud tunnused; toorveatekste, võtmeid ega kasutajate sisu raportisse ei lisata.

Algne paigalduspakk, päevik, lähtekood ja build säilivad. Teste ega build'i
uuesti ei käivitata. Andmebaasi paigaldust, Git commit'i ega push'i see käsk ei tee.
Kontrolli tulemus ei ole paigalduse kinnitus ega luba paigalduspiire muuta.

Käsu kordamisel antakse tagasi sama kontrolli raport. Uut andmebaasipäringut
sama pakett ei saada, ka siis, kui esimese päringu vastus jäi saamata.
Kui raportit ei teki, saada kuvatud STOP-rida. Varasemaid faile ära kustuta.
