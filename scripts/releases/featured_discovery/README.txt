Selqiro — keritav esiletõstetud rida, 18.12.2026

Paki ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-esiletostetud-20261218/uuenda.py" --publish

Paigaldaja nõuab puhast main-haru kontrollitud c426919 lähteversioonil ning
pakiga seotud täpset uut GitHubi tööharu commit'i. Ta kontrollib lähtekoode ja
indexit, toob sama commit'i kohalikku projekti ning käivitab esiletõstetud rea,
otsingu ja lehtede vahel liikumise sihitud testid, tööüleandmise kontrolli ning
värske build'i.

Uuendus lisab kuulutuste, teenuste ja töö lehtedele sobiva sisu olemasolul
keritava esiletõstetud rea ning kõigi sobivate esiletõstmiste vaate. Valitud
otsingu ja asukoha tingimused kehtivad ka esiletõstetud sisule.

Paigaldaja kontrollib andmebaasiosa täpset lähteolukorda, teeb kõige rohkem ühe
paigalduspäringu ja kinnitab tulemuse eraldi ainult lugemise päringuga. Alles
pärast kinnitust saadetakse sama kontrollitud commit main'i. GitHubi eelvaate
PR-i ei ühendata enne selle käivituse lõpetamist.

See paigaldus ei aktiveeri ühegi päris pakkumise esiletõstmist. Pärisportaalis
TEST-esiletõstmise kontrollimiseks tuleb eraldi valida avaldatud pakkumine,
profiil, riik, täpne algus- ja lõpuaeg ning kinnitada administraatori tegevus.
Paigaldaja ei vali neid ise ega lisa näidispakkumisi.

Tasuline esiletõstmine jääb suletuks. See pakk ei määra hindu või tasulisi
perioode, ei liiguta Energiat ega ava makseid. Nähtavuse loendur on tehniline
kontroll; selle põhjal ei tehta arveldust. Andmebaasi ja brauseri kohalikud
kontrolltõendid on eraldi; need ei asenda selle Maci paigalduse raportit.

Kasutusel on varasemalt kontrollitud paigaldaja sama lähte-, protsessi-,
päeviku-, andmebaasi- ja avaldamiskontroll. Vanad protokolli tehnilised nimed
on säilitatud. Seitse kasutajale kuvatavat Uudiste-lauset on pakis asendatud
esiletõstmise sõnastusega; käivituse loogikat see ei muuda.

Olemasolevaid faile ja päevikuid säilitatakse. Tööpuu, lähteversiooni, sõltuvuste
või protsessi ebaselge seisu korral paigaldaja peatub. Uut build'i ega ebaselge
tulemusega SQL-kirjutust või push'i ei korrata automaatselt. Salvestatud
kontrolltõendeid kasutatakse muutumatu sisendi korral jätkamisel uuesti.

Lõpetatud käsu kordamine tagastab sama lõpetatud jooksu raporti. Uut paigaldust,
andmebaasipäringut või build'i siis ei käivitata. Käsu lõpus näidatakse täpselt
SAADA SEE FAIL: real nimetatud JSON-faili ja valitakse see Finderis.

Saada raport vestlusse. Kui raportit ei teki, saada kuvatud STOP-rida.
Verceli sama commit'i Ready / Production ning esiletõstetud rea tegelik
käitumine arvutis ja telefonis kinnitatakse pärast raporti kontrollimist.
