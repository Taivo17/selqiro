Selqiro · Web Riski päevaloendur ja reklaamilinkide kontroll · 24.12.2026

Paigaldamine Macis

Paki uus ZIP lahti kausta Downloads. Käivita Terminalis üks käsk.

python3 -I -B "$HOME/Downloads/selqiro-reklaami-paevapiir-20261224/uuenda.py" --publish

Käsk uuendab olemasoleva projekti ~/selqiro, teeb kontrollid, paigaldab
andmebaasimuudatuse ja saadab kontrollitud versiooni GitHubi põhiharusse.
Ära käivita varasemaid pakke ega muuda projekti paigalduse ajal.

Päevane piir

Selqiro võib samas andmebaasis broneerida kuni 500 Google Web Riski
välispäringut ühe UTC kalendripäeva jooksul. Portaali uus loendur hoiab
päeva ja koguarvu. Selles ei ole aadresse, kasutajatunnuseid ega võtmeid.
Uue päeva esimene broneering alustab uut arvestust. Senine 20 broneeringu
piir tegutseva kasutajakonto kohta jääb kehtima senise tööde registri järgi.

Paigaldaja võtab algseisuks selle UTC päeva allesolevad välispäringute
broneeringud. Enne paigaldamist lõplikult kustutatud kirjeid taastada ei
saa. Pärast paigaldamist ei vabasta ülevaatuse kustutamine portaali
päevalimiidist kohti. Uus töö ja loenduri kasv kinnitatakse ühe tehinguga.

Ebaõnnestunud või pooleli jäänud välispäringu broneering jääb arvesse ka
siis, kui Google ei saanud päringut. Lugemine, sama toimingu kordus ja
salvestatud tulemuse taaskasutamine uut kohta ei võta. Loendur ei hõlma
Google’i konto muud kasutust ega määra arve suurust.

Reklaamilinkide kontroll

Kasuta reklaamis ainult avalikku HTTPS-aadressi, mida võib Google’iga
jagada. Väldi sisselogimislinke, paroole ja muid saladusi. Tundlikuna
näiv parameeter, ka avalik „code“, võib vajada lihtsamat linki.
Aadressi vormingu järgi ei saa kõiki saladusi ega ohte tuvastada.

Web Risk kontrollib esitatud aadressi. Ümbersuunamiste reegleid katsetatakse
etteantud vastustega. Paigaldus ei küsi Google’ilt uut hinnangut, ei ava
sihtlehti ega järgi ümbersuunamisi. Sihtlehe tegeliku sisu ja suunamiste
võrgukontroll jääb järgmiseks etapiks. Reklaami avalik näitamine,
lingi avamine eelvaatest, maksed ja Energy kulu jäävad suletuks.

Kontrollide järjekord

1. Paigaldaja kontrollib Giti tööpuud, indeksit, põhiharu, hoidla aadressi
   ja lähteversiooni 33703174114fd1538df1f6568942acddc037e697. Ta kontrollib
   uue versiooni ainsat vanemat ja täpset failipuud enne kohalikku uuendust.
2. Macis käivituvad valitud reklaamitestid, tööüleandmise kontroll ja värske
   Next.js build. Paigaldaja kontrollib seitset seotud lehte ja API-teekonda.
   Kohalikku PostgreSQL-i ega uusi sõltuvusi pole tarvis paigaldada.
3. Olemasoleva Supabase CLI ja senise autentimisega kontrollib paigaldaja
   seotud projekti ja andmebaasi lähteseisu. Tundmatu seisu korral ta
   peatub. Ühele võimalikule muudatustehingule järgneb eraldi lugemine.
   Ebaselge vastuse järel SQL-kirjutust automaatselt ei korrata.
4. Alles pärast kinnitust saadetakse sama commit GitHubi main-harusse ja
   kontrollitakse tulemust eraldi lugemisega. Paigaldaja ei muuda Verceli
   seadeid, olemasolevaid reklaame, pilte ega Google’i arveldust.

Pärast käivitamist

Saada Terminali real „SAADA SEE FAIL:“ nimetatud raport. Paigaldaja teeb
selle jooksu raportist privaatse koopia kausta Downloads ja valib faili
Finderis. Kui koopia loomine ei õnnestu, näitab Terminal algse raporti
asukohta. Kui raportit ei tekkinud, saada STOP-rida. Hoia vanad päevikud
ja pakid alles. Ära saada paroole, võtmeid ega .env-faile.

Kontrolli Vercelis, et Terminalis näidatud commit on Ready / Production.
Ava Selqiros kontrolli saadetud salvestatud reklaam ja vali sihtlingi
juures „Värskenda tulemust“. Varem tehtud kontroll võib olla aegunud.
Uut päringut selle katse jaoks vaja ei ole. Nupp „Kontrolli uuesti“
võib käivitada uue päringu. Ära testi päevapiiri päris päringutega.
