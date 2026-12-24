# Ühe päringuga võrgulüüsi kohalik katse

24.12.2026 · Jätk eralduskatsele 02b19aa

Kontrollitakse, kas kinnitatud otselingi loaga saab teha kuni ühe HTTPS-päringu
ja anda vastuse sisu võrguühenduseta protsessile. Katses kasutatakse ainult
kohalikku näidislehte ja ajutist sertifikaati. Avaliku veebi jaoks ühendust
ei looda. Siin pole paigalduskäsku.

## Töö käik

1. Katse käivitab näidislehe juhuslikul kohalikul pordil. Iga töö saab uue
   lüüsiprotsessi. Sellele ei edastata väljastaja andmebaasiühendust.
2. Lüüs käivitab eraldi HTML-kontrollija. Alles pärast Linuxi filtriga
   protsessi valmisolekut küsitakse väljastajalt ühekordne luba.
   Taotlus sisaldab ainult tegevuse nime. Väljastaja valib töö ja vastab
   selle töö kontrollitud andmetega.
3. Lüüs kasutab kontrollitud otselingi versiooni. Katses asendab kohalik
   adapter nimelahenduse ning lubab üksnes näidisteenuse kindla tee ja
   ajutise sertifikaadi. Katse loeb eraldi ühendused ja päringud.
4. Õigust kontrollitakse enne aadressi lahendamist, enne ühendust, enne
   HTML-i edastamist ning pärast sisuhinnangu saamist. Loa kadumisel
   jäetakse tulemus kõrvale. Juba saadetud päringut ei saa tagasi võtta.
5. Ümbersuunamise korral hinnatakse suunda ja peatutakse. Järgmist
   aadressi ei avata. Tõendita suunamisest, tsüklist ja domeenivahetusest
   antakse teada eri põhjustega. Asukoha päise väärtus jääb lüüsiprotsessi.
6. Kontrollijale saadetakse ainult tervikliku HTML-i baidid. Ta ei saa
   aadressi, päiseid, loa andmeid ega võimalust järgmist päringut tellida.
   Tagasi võetakse üks lubatud hinnang. Töö lõpptulemus jätab nii avamise
   kui avaldamise keelatuks.

## Piirid

| Mõõdik | Piir |
| --- | --- |
| HTTPS ühe otselingiloa kohta | kuni 1 päring |
| Vastuse päiste piir HTTP parseris | 16 KiB |
| HTML-i sisu | 128 KiB |
| Dekrüpteeritud HTTP-vastus koos päiste ja edastusvorminguga | 160 KiB |
| HTTPS-päringu aeg | 4 sekundit |
| Kontrollija eluiga katses | kuni 8 sekundit |

HTTP mahu ületamisel lõpetatakse töö piiri ületava andmeploki saamisel.
See ei piira TLS-i kätluse ega juba võrgu puhvrisse jõudnud baitide arvu.
Lüüsi kohaliku sihi piirang on katseprogrammis. HTML-kontrollija võrgu
ja failide avamise keeld rakendub Linuxi süsteemikutsete filtriga.
Päris lüüsi väljuva liikluse piiramine võrgu tasandil vajab eraldi tõendit.

## Kordamine

Kasuta Linuxi x86-64 keskkonda Node.js 24-ga. Vajalikud on eelmise
[eralduskatse](../isolation/README.md) eeldused, kohalik OpenSSL ja
olemasolev ajutise PostgreSQL-i testikeskkond. Käsk hoidla juurkaustas on

```sh
node --test --test-concurrency=3 tests/advertising-observation/gateway/*.test.mjs tests/advertising-observation/isolation/*.test.mjs tests/advertising-destination/{observe,exchange,directAuthority}.test.cjs
```

Kõik 80 testi läbisid Node.js 24.24.0-ga. Neist 33 olid uued lüüsi ja
eraldatud sisukontrolli katsed. 20 varasemat eralduskatset ning 27 loa,
vaatluse ja HTTPS-i katset kontrollisid muudetud ühiseid mooduleid.

Kaks samaaegset taotlust ja hilisem kordus tegid ajutise PostgreSQL-i
ühe loa kohta ühe päringu. Pärast tehingu kinnitamist kadunud vastus ei
avanud ühendust. Täpselt mahupiirile vastavad näited läbisid kontrolli,
ühe lisabaidiga näited peatati. Viimases katses erines kahe ühesuguse
HTML-sisuga vastuse puhul ainult edastusvormingu pikkus.

Järgmises katses tuleb kontrollida, et eraldi võrgureegel piirab ka
lüüsiprotsessi väljapääsu sõltumatult rakenduse enda aadressikontrollist.
