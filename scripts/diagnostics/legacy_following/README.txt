SELQIRO JÄLGIMISE KONTROLL — 12.12.2026

See pakett teeb ühe ainult lugemise päringu olemasoleva Supabase projekti
struktuuri ja õiguste kohta. Tulemuse järgi saab vana V1 jälgimise õigused
V2 lahendusse üleminekul täpselt sulgeda. Kontroll ei muuda portaali,
andmebaasi, jälgimisi ega avaldatud kuulutusi.

KÄIVITAMINE

1. Paki ZIP lahti Downloads-kausta. Kausta nimi peab olema
   selqiro-jalgimise-kontroll-20261212.
2. Ava Terminal ja käivita üks käsk:

python3 -I -B "$HOME/Downloads/selqiro-jalgimise-kontroll-20261212/loe_seis.py"

3. Lõpus näitab skript rida SAADA SEE FAIL ja valib sama jooksu uue JSON-faili
   Finderis. Saada see fail vestlusse. Kui raportit ei õnnestu luua, saada
   STOP-rida; ära vali varasema jooksu raportit.

Skript ei vaja --publish lippu ega toeta seda. --help kuvab juhise ilma
projekti või teenust kontrollimata.

MIDA KONTROLLITAKSE

- Maci olemasolev Selqiro lähtekood peab vastama vastu võetud versioonile
  1dacd60d804ad59947a2abb4ccc723617a03bd96.
- Olemasoleva Supabase CLI 2.117.0 viis faili ja projekti seos kontrollitakse.
  Uusi programme ega pakette ei paigaldata. Kasutatakse olemasolevat CLI
  sisselogimist ja fikseeritud projekti vyjletlmwoiwxsnsunlm.
- Üks READ ONLY tehing loeb 25 nimelise funktsiooni, 10 nimelise tabeli,
  seotud skeemide ja rollide struktuuri ning õigusi. Funktsioone endid ei
  käivitata. Kasutajate, jälgijate, sõnumite ja kuulutuste sisu ei loeta.
- Päringul on ajaline ja mahuline piir. Tõrke korral automaatset uut
  teenusepäringut ei tehta. Raport eristab täieliku piiratud kirjelduse,
  puuduvad objektid, mahupiirangu ja ebaselge tulemuse.
- Varasemaid raporteid säilitatakse. Terminali ega raportisse ei kirjutata
  tooreid käsuväljundeid, keskkonnamuutujaid ega juurdepääsutunnuseid.

See on diagnostika, mitte V2 jälgimise paigaldus. Ka täielik kataloogivastus
ei tõenda veel õiguste turvalisust ega jälgimise kasutajavoo toimimist.

Kontroll toetub kasutaja Macis varem kontrollitud CLI-failide räsidele;
see ei ole CLI tootja digiallkirja ega reprodutseeritava build'i tõend.
