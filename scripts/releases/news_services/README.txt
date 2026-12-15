Selqiro — teenused Uudistes, 15.12.2026

Paki ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-uudiste-teenused-20261215/uuenda.py" --publish

Paigaldaja nõuab puhast main-haru kontrollitud c6655fe lähteversioonil ning
pakiga seotud täpset uut GitHubi tööharu commit'i. Ta kontrollib lähtekoode ja
indexit, toob sama commit'i kohalikku projekti ning käivitab Uudiste, telefoni
päise ja teadete teksti sihitud testid, tööüleandmise kontrolli ja värske build'i.

Seejärel kontrollib ta teenuste Uudistesse lisamise andmebaasiosa täpset
lähteolukorda, teeb kõige rohkem ühe paigalduspäringu ja kinnitab tulemuse
eraldi ainult lugemise päringuga. Alles pärast kinnitust saadetakse sama
kontrollitud commit main'i. GitHubi eelvaate PR-i ei ühendata enne selle
käivituse lõpetamist.

Olemasolevaid faile ja päevikuid säilitatakse. Tööpuu, lähteversiooni, sõltuvuste
või protsessi ebaselge seisu korral paigaldaja peatub. Uut build'i ega ebaselge
tulemusega SQL-kirjutust või push'i ei korrata automaatselt. Salvestatud
kontrolltõendeid kasutatakse muutumatu sisendi korral jätkamisel uuesti.

Lõpetatud käsu kordamine tagastab sama lõpetatud jooksu raporti. Uut paigaldust,
andmebaasipäringut või build'i siis ei käivitata. Käsu lõpus näidatakse täpselt
SAADA SEE FAIL: real nimetatud JSON-faili ja valitakse see Finderis.

Saada raport vestlusse. Kui raportit ei teki, saada kuvatud STOP-rida.
Verceli sama commit'i Ready / Production ning kuulutuste ja teenuste tegelik
kuvamine Uudistes kinnitatakse pärast raporti kontrollimist.
