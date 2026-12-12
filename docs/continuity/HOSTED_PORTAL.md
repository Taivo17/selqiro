# Selqiro — teadete kujundusparanduse paigaldus

12.12.2026 Europe/Tallinn. Paigaldatud alus on
`main 3c92d96da20f8f2a8963a6368a3402dcf8049e1a`,
puu `1cb171a37371343b9bfee2c6eb19388b1da1ae6c`.
Portaal: <https://selqiro.vercel.app>.

## Paigaldatud ja vastu võetud

Maci jätkamisraport lõppes 12.12 kell 14:00:36 Tallinna aja järgi olekuga
`complete`: üks SQL-kirjutuskatse, eraldi read-only järelkontroll ning
commit/push on kinnitatud. 82 rakenduse testi ja 77 buildifaili säilisid
kontrollitult; jätk neid uuesti ei käivitanud. GitHubi main-puu kattub.
Sama `3c92d96` on kasutaja kuvatõmmisel **Ready 56s / Production**.
Kasutaja kinnitas teate lisamist.

Täpsed seosed ja piirid: `profile-announcements-accepted-20261212.json`.
Teadete paigaldus, selle diagnostika ja jätkamiskäsk on lõpetatud.
Varasemad pakid ja päevikud jäävad ajalooks.

## Praegune muudatus

Uus `work/teadete-vaade-20261212` tööharu lisab avalikule teatele suure pildi
asemel pisipildirea, millest avaneb galerii valitud foto juures. Teadete
värvus on lilla ning salvestamise/avaldamise nupp saab üheselt tumeda tausta.
Muudatuse leping: `docs/architecture/profile-announcement-presentation-20261212.md`.

## Üks käivituskäsk

Laadi uus `selqiro-teadete-kujundus-20261212.zip` alla ja paki lahti
Downloads-kausta. Tavapärases Selqiro terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-teadete-kujundus-20261212/uuenda.py" --publish
```

Käsk kontrollib main-haru, täpset lähteversiooni, puhast tööpuud ja indexit
ning kinnitatud GitHubi sihtkohta. See hangib räsiga seotud tööharu commit’i,
kontrollib selle eelkäijat ja puud, uuendab kohaliku main-haru, teeb
sihitud rakendusetestid, tööüleandmise kontrolli ning värske build’i.
Alles seejärel saadab sama commit’i GitHubi main-harusse ja kontrollib
kaugseisu eraldi. Andmebaasipäringuid selles paranduses ei ole.

Kui kohalik töö või remote on vahepeal muutunud, säilib see ja käsk peatub.
Lõpus väljastatakse täpne uus `SAADA SEE FAIL: <path>` raport ning Finder
valib sama faili. Raporti puudumisel tuleb saata kuvatud STOP-rida.
Uut tööharu PR-i ei ühendata enne selle käivituse lõpetamist eraldi.

## Pärast uut Ready / Production kinnitust

1. Ava olemasoleva teate muutmine: „Salvesta muudatused” peab olema tumelilla
   ja loetav; uuel teatel on eraldi „Salvesta mustand”.
2. Ava avaliku profiili Värske info: tekstile järgnevad väikesed pisipildid.
   Vajuta teist pilti — galerii peab algama teisest fotost.
3. Kontrolli sulgemist, edasi/tagasi liikumist ja sama vaadet telefonis.
   Salvestamisel jääb aktiivse profiili senine haldusvoog samaks.

Varem eraldi kinnitamata teate mustandi taasavamist, profiilide eraldatust
ning telefoni avaldamist saab kontrollida sama lühikese kasutuskäigu käigus.
Uudiste koondvoog ei ole selle kujundusparanduse osa; see on järgmine töö,
kus ühendatakse aktiivse profiili enda ja tema jälgitavate profiilide avalik sisu.
