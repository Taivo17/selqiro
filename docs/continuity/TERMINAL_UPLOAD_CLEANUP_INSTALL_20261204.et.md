# Lõpetatud üleslaadimiste mahuparandus

04.12.2026 Europe/Tallinn. Töö: TEENUS-MAHT-KORISTUS-20261204.

## Mida viimane raport kinnitas

Mahupäring õnnestus. Raporti kontol 1 on 150 MiB avaldatud kuulutuste
originaalide reserveeringuid ning 116 MiB juba kustutatud tavakuulutuste
lõpetatud üleslaadimisi. Senine automaatne koristus viimast rühma ei vali.
Kümme uut fotot vajavad 290 MiB reserveeringut 300 MiB piiri juures;
116 + 290 = 406 MiB. Seetõttu ei piisa ainult avaldatud originaalide koristusest.

Uus parandus lisab selle lõpetatud rühma automaatsesse koristusse. Iga faili
täpne kuuluvus, kustutatud kuulutuse seis, kasutaja/profiili õigus ning faili
kustutamise tulemus kontrollitakse enne mahu vabastamist. Avalike aktiivsete
kuulutuste pilte see uus haru ei vali. Senine valuutamälu, puhas uus vorm,
fototaastus ja avaldamise eduteade säilivad.

## Üks käsk

Paki `selqiro-teenuse-mahu-parandus-20261204.zip` Downloads-kausta lahti.
Käivita terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teenuse-mahu-parandus-20261204/uuenda.py" --publish
```

Käivitaja kasutab projekti `/Users/taivo/selqiro` täpset `d1ac589` lähtealust
ning olemasolevaid sõltuvusi. See kontrollib kaks lõpetatud raportit, teeb
failide varukoopiad, rakendab paranduse, käivitab uued sihitud testid ja build’i,
paigaldab kontrollitud andmebaasitoe ning teeb kinnitatud tulemuse järel
commit/push-i. Kavandatud commit’i pealkiri on
**Complete verified uploads after listing deletion**.

Kui macOS küsib võtmehoidla luba, puudutab see olemasolevat **Supabase CLI**
kirjet. Käivitaja ei loo uut sisselogimist. Andmebaasitoe jaoks tehakse üks
piiratud päring; selle teadmata tulemust automaatselt ei korrata. Paigaldaja
ise fotosid ei kustuta. Koristus toimub hiljem uuendatud rakenduse töövoos.

Lõpus valib Finder täpselt selle käigu uue JSON-raporti. Saada siia fail,
mille tee on terminalis real **SAADA SEE FAIL**. Kui töö peatub, saada sama
käigu raport; ära käivita vanu parandusi või mahupäringuid uuesti. Raporti
puudumisel saada **PEATATUD**-rida. Säilita olemasolevad failid ja päevikud.

## Vastuvõtt pärast Ready / Production olekut

1. Veendu, et Verceli **Ready / Production** näitab uue raporti sama commit’i.
2. Ava sama konto/profiil, mille teenuse lisamine varem takerdus. Kui vana
   avaldamine on pooleli, kasuta selle tulemuse kontrollimise või jätkamise
   tegevust. Sama teenust ei ole vaja topelt avaldada.
3. Kontrolli, et taastatud fotovalik ja avaldamise nupp vastavad nähtavale
   valikule. Kui vanad fotobaidid olid juba enne varasemat uuendust kadunud,
   tuleb algfailid uuesti valida; uus mahuparandus neid tagasi ei loo.
4. Avalda üks teenus kümne fotoga. Mahupuuduse korral proovib server lubatud
   valmis objekte piiratud aja jooksul koristada ja sama ettevalmistust ühe
   korra jätkata. Kui töö ei jõua selle aja jooksul lõpuni, peab alles jääma
   selge seis ja sama mustand, mitte uus tühi kuulutus.
5. Kontrolli avaldamiskinnitust, sama teenuse olemasolu Minu alas ning
   avalikus vaates koos kümne fotoga. Uue teenuse alustamisel peab vorm olema
   puhas ja valuutavalik säilima.

Mahupäringu õnnestumine ega paranduse paigaldamine ei ole veel tegeliku
mahu vabanemise või eduka kümne foto avaldamise tõend. Kinnitus tuleb selle
kasutustee tulemusest. Kui nupp jääb lukku või ilmub uus veateade, säilita sama
mustand ja saada nähtav seis koos uue paigaldusraportiga.

## Kontrollitud ulatus

Ettevalmistuses läbisid 107 rakendustesti, 24 käivitaja katset ja värske
Next.js 16.4.6 build. PostgreSQL 17.6 käitas uue SQL-i rolle, tehinguid,
piiranguid ning säilivaid vanu tõendiharusid sünteetilises andmebaasis;
täpsed tulemused on paketi `proof/sql` kaustas. Päris brauseri käivitamine
oli eraldatud keskkonnas puuduva binaari tõttu takistatud. Uut tootmise
paigaldust või kümne foto päris avaldamist ettevalmistuses ei tehtud.

Avalike piltide aegluse ja esialgsete laadimisvigade põhjus on eraldi lahtine.
See pakett parandab tuvastatud mahu taastamise puudujääki; piltide kiiruse
paranemist tuleb mõõta eraldi. Varasem `d1ac589` laadimise ja fototaastuse
parandus jääb alles.
