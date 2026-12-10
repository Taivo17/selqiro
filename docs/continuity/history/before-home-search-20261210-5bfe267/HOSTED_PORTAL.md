# Selqiro — avaldamisaja parandus vastu võetud

10.12.2026. Kinnitatud rakendus on **main 5bfe267**
(`5bfe267543e269bf6ba9eb05d8eff7bb69c16cc3`). Maci paigaldus, eraldi SQL-i
järellugemine ning kasutaja Ready / Production ja avaliku järjestuse kontroll
on vastu võetud. **Uut paigalduskäsku selle töö jaoks ei ole.**

## Kinnitatud tulemus

Maci raport lõppes 16:54:48 Europe/Tallinn olekuga `complete`. Üheksa
SQL-lepingu kontrolli, kolm otsingu jätkamise testi, genereeritud üleandmine
ning värske Next.js 16.4.6 build läbisid. Üks parandustehing uuendas 12
olemasoleva hobuse otsingurea järjestusaega. Tulemus kinnitati eraldi lugemisega
enne commit'i ja push'i. Sõltumatult loetud `origin/main` vastab raporti
commit'ile ja suletud paketi täielikule Git-puule.

Kasutaja Verceli kuvatõmmisel on sama `5bfe267` **Ready / Production**.
Avalikus tulemuses on hiljem mustanditest avaldatud kaks kuulutust nüüd
esimesed. Kasutaja kinnitas nähtava lõpptulemuse. Kuva ja tegeliku brauserikatse
kinnitus on kasutajalt; assistent ei teinud uut Verceli API ega brauserikatset.

Täpne sanitiseeritud vastuvõtt ja tõendite räsid:
[`publication-order-accepted-20261210.json`](publication-order-accepted-20261210.json).
Toorraportit ega kuvatõmmiseid avalikku lähtekoodi ei kopeerita.

## Ajareegel

„Uuemad enne” lähtub hobusekuulutuse **esimesest tegelikust avaldamisajast**.
Mustandist loodud kuulutus ei saa eraldi eelist: selle koht sõltub avaldamisajast
nagu teistelgi. Omaniku „Loodud” säilitab mustandi loomise aja. Hilisem teksti
või fotode muutmine ning pikendamine ei muuda esimest avaldamisaega.
Kehtivuse lõpp ja avaldamisajalugu säilivad.

Kaugusotsingus on esmane järjestus kaugus ja avaldamisaeg eristab võrdse
kaugusega tulemusi. Tavakuulutuste, teenuste ja töö olemasolev ajaallikas säilib.
Vana turuotsingu leheküljeviite vea korral saab valida „Näita algusest”.

## Edasine töö

Alusta järgmisel arendusülesandel `CURRENT_STATE.json` failist ja kontrolli
värsket lähtepuud. See vastuvõtt on harus
`work/avaldamisaja-vastuvott-20261210`; rakenduse kinnitatud alus on `5bfe267`.
Paigalduspakett ja ettevalmistuse tõendid säilivad ajaloolisena; nende varasem
„ootel” sõnastus ei tähenda praegust käivitamisvajadust. `SERVICE_ACCESS.json`
on ajalooline teenusesihi taustinfo. Teenuseühendust ega võtmeid ei seadistata
selle vastuvõtu tõttu uuesti. Vana paigaldaja päevikut ei lähtestata.
