Selqiro — Uudiste sisutüüpide värvitoonid, 15.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-uudiste-varvid-20261215/uuenda.py" --publish

Paigaldaja lähtub juba kinnitatud 475cc07 versioonist. Ta nõuab puhast main-haru
ning selle uue pakiga seotud täpset GitHubi tööharu commit'i. Lähtekoodide ja
indexi kontrolli järel tuuakse sama commit kohalikku ~/selqiro projekti.
Seejärel käivitatakse päise, Uudiste rea ja teate teksti testid, tööüleandmise
kontroll ning üks värske build. Pärast nende kinnitamist saadetakse sama
commit main'i. GitHubi eelvaate PR-i ei ühendata enne selle jooksu lõpetamist.

Muudatus toob Uudiste kuulutuste ja teadete värvitoonid selgemalt esile,
kasutades Selqiro ühiseid teemasid. Sisutüüp jääb nähtavaks ka tekstina.
Uudiste praegused sisutüübid ja telefonis toimiv küljele kerimine säilivad.
Andmebaasi paigaldamist ega sõltuvuste lisamist selles paketis ei ole.
Varem lõpetatud Uudiste kerimise paigaldust ei ole vaja uuesti käivitada.

See pakett kasutab muutmata kontrollitud paigaldusloogikat. Uus pakitunnus
hoiab selle jooksu päeviku ja raporti varasemast väljalaskest lahus.
Lähteversiooni, tööpuu, sõltuvuste või protsessi ebaselge seisu korral
paigaldaja peatub. Uut build'i ega ebaselge tulemusega push'i ei korrata
automaatselt. Lõpetatud käsu kordamine tagastab sama jooksu raporti.

Käsu lõpus näidatakse täpselt SAADA SEE FAIL: real nimetatud JSON-faili ja
valitakse see Finderis. Saada raport vestlusse. Kui raportit ei teki, saada
kuvatud STOP-rida. Raportitõrke korral säilib juba tehtud töö tõendus.

Verceli sama commit'i Ready / Production ning telefonis ja arvutis nähtavad
Uudiste värvitoonid kinnitatakse eraldi.
