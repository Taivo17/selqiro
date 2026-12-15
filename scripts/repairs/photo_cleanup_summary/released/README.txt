Selqiro — pildihoolduse kokkuvõtte parandus, 14.12.2026

Paki kaust Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-pildihoolduse-parandus-20261214/paranda.py" --apply

Parandus kontrollib olemasolevat projekti, sama Supabase'i sihti ja täpset
andmebaasi lähteversiooni. Seejärel asendab ta ühe pildihoolduse kokkuvõtte
funktsiooni arvutuse ja kontrollib tulemust eraldi ainult lugemise päringuga.
Piltide kustutamist ega muud Storage'i tegevust käsk ei käivita.

Portaali lähtekood jääb main-versioonile 6f10bd2. Rakenduse teste, build'i,
Git-commit'i ega push'i selles andmebaasiparanduses ei tehta. Varem lõpetatud
paigaldajaid ei ole vaja uuesti käivitada.

Kirjutuspäringut tehakse kõige rohkem üks kord. Ebaselge vastuse järel tehakse
vaid eraldi lugemine. Käsu kordamine ei korda kirjutust; lõpetatud kontrolli
korral väljastatakse sama jooksu raport. Kui varasema protsessi lõppemine pole
kinnitatud, peatub käsk järgmisi päringuid tegemata.

Lõpus kuvatakse SAADA SEE FAIL: ja täpne uus JSON-raport valitakse Finderis.
Saada see fail vestlusse. Kui raportit ei teki, saada STOP-rida.
Seejärel ava portaalis Minu ala uuesti ja kontrolli pildihoolduse veateadet.

Andmebaasi kontroll tõendab paigaldust ja piiratud kokkuvõttepäringut.
Brauseri tegelik kasutustee ning füüsiline piltide lõppkoristus on eraldi asjad.
