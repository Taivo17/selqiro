# Praegune järgmine samm: aadressivaliku selgitus

30.11.2026. Ettevõtte aadressipunkti funktsioon on vastu võetud commitis
`36a83f4f360c5dede2a436dbe3f88b7d8644d084`: Maci raport kinnitab kontrollid,
SQL-i ja push-i; sama commiti Ready / Production pilt on olemas. Kasutaja
viis 30.11 kell 10.36–10.38 kuvatõmmist ja kinnitus näitavad punkti
salvestumist ning täpset markerit avalikul profiilil.

Otsingutulemuse rida nägi välja nagu tavaline tekst. Aktiivne väike
ASUKOHT-1C parandus teeb aadressi kõrval nähtavaks nupu **Näita kaardil**,
tõstab eelvaates esile **Kasuta seda punkti** ning juhatab valitud punkti
juurest lehe **Salvesta muudatused** nupuni. Valimise ja salvestamise
andmeleping jääb samaks.

Uus `selqiro-aadressivaliku-selgitus-20261130.zip` on kohalikult ette
valmistatud ja kontrollitud: 11 sihitud rakenduskontrolli, värske build
koos TypeScriptiga, 9 brauserijuhtu ning 11 uuendajakontrolli läbisid.
Lõpliku ZIP-i tervikluse tulemus lisatakse väljastamise paketitõendisse.
Laadi pakett alla, paki see Downloads-kaustas lahti ning käivita:

```bash
python3 -I -B "$HOME/Downloads/selqiro-aadressivaliku-selgitus-20261130/uuenda.py" --publish
```

Uuendaja kontrollib tegelikku lähtealust, tööpuud/indexit, remote’i ja
vastu võetud raportit, lisab piiratud lähtekoodimuudatuse, kontrollib
üleandmise kooskõla ning teeb värske build’i ja commit/push-i. Sihitud
rakendustestid tehakse ettevalmistuses; Maci uuendaja neid, brauserikatseid
ega SQL-i ei käivita.
Saada lõpus **SAADA SEE FAIL:** järel näidatud uus JSON-raport.

Sama uus commit peab olema Vercelis **Ready / Production**. Seejärel
kontrolli lehel selget **Näita kaardil → Kasuta seda punkti → Salvesta
muudatused** kasutusteed. Täpne juhend:
[aadressivaliku selgitus](ADDRESS_PICKER_CLARITY_20261130.et.md).

Uue paranduse Maci paigaldus, commit/push ja tootmises vastuvõtt on ootel.
Lõpetatud 29.11 aadressipunkti- ega 28.11 kaardipaketi käsku ei korrata.
Peidetud asukoha eraldi tootmiskäiku ei kinnita praegused kasutajapildid;
varasemad kohalikud privaatsuskontrollid säilivad oma tõendipiiriga.

Pärast selle väikese paranduse vastuvõttu jätkub **ASUKOHT-2**: uue
kuulutuse, teenuse ja tööpakkumise ühekordne asukoha eeltäide aktiivsest
profiilist. Käsitsi valitud ja taastatud mustandi asukoht säilib. Vanade
pakkumiste asukohti automaatselt ei täideta. Konto kustutamise tervik
on pooleli ja pausil.

Autoriteetne seis on `CURRENT_STATE.json`; loetav üleandmine genereeritakse
sellest faili `docs/99_V2_HANDOFF_NEXT_CHAT.md`.
