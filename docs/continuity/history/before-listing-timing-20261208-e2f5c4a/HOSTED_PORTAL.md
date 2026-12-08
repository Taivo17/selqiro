# Teenuse piltide kinnitamise väike kiirendus

Pakett: **selqiro-teenuse-pildikviitung-20261208**  
Alus: **1b51bb6**  
Uue commit'i pealkiri: **Reuse acknowledged service WEB upload receipts**

## Mida parandus teeb?

Server kasutab äsja edukalt üles laaditud teenusepildi kontrollitud vastust,
et jätta ära üks korduv salvestusteenuse päring. Kümne värske eduka pildi
korral tähendab see kümmet päringut vähem. Tegelik ajavõit selgub pärast
paigaldamist samade piltidega tehtud katsest.

Pildi sisu, pikkus ja räsi kontrollitakse endiselt tervikuna. Ka omanik,
avalduse ja pildi seos, tegelik salvestuse lõpetamine ning lõplik avaldamine
peavad kinnituse saama. Pooleli jäänud katse taastamisel kasutatakse senist
olekukontrolli. Piltide kvaliteet ja järjestikune saatmine säilivad.

Uuendaja kontrollib olemasolevat andmebaasilepingut ainult lugemisega.
Selle paketiga uusi andmebaasifunktsioone ei paigaldata. Kui tegelik
lähteversioon või kontrollitav leping ei vasta paketi alusele, peatub
uuendaja koos raportiga.

## Paigaldamine

1. Laadi alla **selqiro-teenuse-pildikviitung-20261208.zip**.
2. Ava ZIP topeltklõpsuga. Downloads-kaustas peab tekkima kaust
   **selqiro-teenuse-pildikviitung-20261208**, mille sees on **uuenda.py**.
3. Käivita Terminalis üks käsk:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-pildikviitung-20261208/uuenda.py" --publish
```

Uuendaja kontrollib Git-seisu ja sõltuvusi, rakendab piiratud failimuudatuse,
käivitab sihitud testid, üleandmise kontrolli ning värske build'i ja
kontrollib andmebaasilepingut uuesti enne commit/push'i. Lõpus näitab
Terminal **SAADA SEE FAIL** ning valib selle jooksu JSON-raporti Finderis.

Saada see raport ja sama uue commit'i **Ready / Production** vaade.
Kui jooks peatub **STOP** teatega, saada sama jooksu raport. Alles see
näitab, kuhu töö jõudis; varasemaid parandusi pole vaja uuesti käivitada.

## Ajavõrdlus pärast paigaldamist

Lisa üks teenus võimaluse korral samade kümne fotoga. Oota kõigi piltide
kinnitamist ning laadi alla **teenuse JSON-ajaraport** enne lehe sulgemist
või uue teenuse lisamist. Märgi juurde, kas katse oli telefonis või arvutis.

Võrdleme kogukestust, piltide kinnitamise aega, failide mahtu ja seda, mitu
pilti olid Avalda vajutamisel valmis. Töökindluse tunnuseks on kinnitatud
avaldamine kõigi kümne pildiga. Verceli ehitamise sekundid on eraldi näitaja.
