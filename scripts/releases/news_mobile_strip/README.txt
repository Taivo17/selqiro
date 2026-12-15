Selqiro — Uudiste keritava rea parandus, 15.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-uudiste-kerimine-20261215/uuenda.py" --publish

Paigaldaja lähtub juba kinnitatud e5c45c8 versioonist. Ta nõuab puhast main-haru
ning selle uue pakiga seotud täpset GitHubi tööharu commit'i. Lähtekoodide ja
indexi kontrolli järel tuuakse sama commit kohalikku ~/selqiro projekti.
Seejärel käivitatakse päise, Uudiste rea ja teate teksti testid, tööüleandmise
kontroll ning üks värske build. Pärast nende kinnitamist saadetakse sama
commit main'i. GitHubi eelvaate PR-i ei ühendata enne selle jooksu lõpetamist.

Parandus puudutab Uudiste kuulutusekaartide laiust ja küljele kerimist.
Andmebaasi paigaldamist ega sõltuvuste lisamist selles paketis ei ole.
Varem lõpetatud telefoni vaate paigaldust ei ole vaja uuesti käivitada.

See pakett kasutab muutmata kontrollitud paigaldusloogikat. Uus pakitunnus
hoiab selle jooksu päeviku ja raporti varasemast väljalaskest lahus.
Lähteversiooni, tööpuu, sõltuvuste või protsessi ebaselge seisu korral
paigaldaja peatub. Uut build'i ega ebaselge tulemusega push'i ei korrata
automaatselt. Lõpetatud käsu kordamine tagastab sama jooksu raporti.

Käsu lõpus näidatakse täpselt SAADA SEE FAIL: real nimetatud JSON-faili ja
valitakse see Finderis. Saada raport vestlusse. Kui raportit ei teki, saada
kuvatud STOP-rida. Raportitõrke korral säilib juba tehtud töö tõendus.

Verceli sama commit'i Ready / Production ning telefonis loetavate kaartide
küljele kerimine ja kuulutuse avamise järel tagasitulek kinnitatakse eraldi.
