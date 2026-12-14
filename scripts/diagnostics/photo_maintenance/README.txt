Selqiro pildihoolduse ainult lugemise kontroll — 14.12.2026

Minu ala paigaldus 6f10bd2 on lõpetatud. Seda paigaldajat ei korrata.
See eraldi kontroll kogub puuduva teabe piltide seisu 503 tõrke kohta.

1. Paki ZIP Downloads-kausta. Kaust: selqiro-pildihoolduse-kontroll-20261214
2. Käivita Terminalis:

python3 -I -B "$HOME/Downloads/selqiro-pildihoolduse-kontroll-20261214/loe_seis.py"

3. Saada lõpus reale SAADA SEE FAIL: märgitud JSON. Finder valib sama faili.
   Kui raportit ei teki, saada kuvatud STOP-rida.

Kontroll kasutab olemasolevat fikseeritud Supabase CLI-d ja seotud projekti.
Üks ajaliselt piiratud päring töötab READ ONLY tehingus ning lõpeb ROLLBACK-iga.
See loeb täpselt seotud funktsioonide õigusi ja piiratud seisu-arvutuse tulemust.
Raportisse ei lähe kontode tunnuseid, sisu, failiteid, võtmeid ega toorveatekste.
Rakenduse faile, Giti harusid, andmebaasi sisu ega pilte ei muudeta.
Teste, build'i, sõltuvuste paigaldust, sisse logimist ega puhastust ei käivitata.

Käsu kordamisel antakse tagasi sama kontrolli raport. Päringut automaatselt ei korrata.
Varem väljastatud pakke ja raporteid ei muudeta ning neid pole selle kontrolli jaoks vaja.

Andmebaasi kontroll ei jäljenda brauseri sisselogimist ega Verceli ühendust.
Seetõttu saab see kinnitada või välistada konkreetseid SQL-i põhjuseid;
see ei tõenda iseenesest 503 täielikku põhjust ega pildifailide koristamise lõppu.
