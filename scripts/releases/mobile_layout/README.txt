Selqiro — telefoni vaade, 15.12.2026

Paki ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-telefoni-vaade-20261215/uuenda.py" --publish

Paigaldaja nõuab puhast main-haru kontrollitud cbf82d4 lähteversioonil ning
pakiga seotud täpset uut GitHubi tööharu commit'i. Ta kontrollib lähtekoode ja
indexit, toob sama commit'i kohalikku ~/selqiro projekti ning käivitab telefoni
päise, uudisterea ja teate teksti sihitud testid, tööüleandmise kontrolli ning
värske build'i. Pärast nende kinnitamist saadetakse sama commit main'i.

See pakett sisaldab kasutajaliidese muudatusi. Andmebaasi paigaldamist ega
sõltuvuste lisamist siin ei ole. GitHubi eelvaate PR-i ei ühendata enne selle
käivituse lõpetamist.

Olemasolevaid faile ja päevikuid säilitatakse. Tööpuu, lähteversiooni, sõltuvuste
või protsessi ebaselge seisu korral paigaldaja peatub. Uut build'i ega ebaselge
tulemusega push'i ei korrata automaatselt. Salvestatud kontrolltõendeid
kasutatakse muutumatu sisendi korral jätkamisel uuesti.

Lõpetatud käsu kordamine tagastab sama lõpetatud jooksu raporti. Uut paigaldust,
build'i ega push'i siis ei käivitata. Käsu lõpus näidatakse täpselt
SAADA SEE FAIL: real nimetatud JSON-faili ja valitakse see Finderis.

Saada raport vestlusse. Kui raportit ei teki, saada kuvatud STOP-rida.
Verceli sama commit'i Ready / Production ja telefoni vaadete tegelik toimimine
kinnitatakse pärast raporti kontrollimist.
