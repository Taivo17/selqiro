# Valuuta säilimine ja kategooriapõhine seisukord

Lähtealus: `cc245b66261577b7e79ea775d1d19ec931631328`. Kohalik paranduskandidaat; uue Maci rakendumise tõend puudub.

## Vastu võetud lähteolukord

cc245b6 raport, 2886 faili, sama commit’i Ready / Production ning kasutaja
asukoha eeltäite/säilimise katse on eraldi tõendid. Valuuta kadumine sama vormi
tasuta üleminekul oli eraldi probleem. Järgmine vorm sai valuuta tagasi, sest
identiteedipõhine eelistus oli alles; eelistuse algtäide ei korda vormisiseseid valikuid.

## Valuuta elutsükkel

`retainedCurrencyInput` on ainult sama vormi ajutine mälu. Fikseeritud hinnast
lahkudes jääb sinna aktiivne valuuta, sealhulgas kasutaja teadlik tühi valik.
Mittefikseeritud vormi aktiivsed summa/valuutaväljad tühjenevad nagu varem.
Fikseeritud hinnale naastes taastub valuuta; vana summa ei taastu. Vormi hinnaliigi
ja tehinguliigi üleminekud kasutavad sama reducer'it. Muutmisel pärineb esialgne
valuuta omaniku salvestatud hinnast, mitte mõne teise mustandi eelistusest.

Tasuta, kokkuleppel ja määramata kanoonilises hinnas on amount/currency endiselt
null. Ajutine mälu ei lähe avaldamise sisendisse, edit-käsku, päevikusse ega
hinnavõrdlusse. Teise identiteedi või uue mustandi käivitamine seda mälu ei laena.
Hinnaliigi automaatne vahetus ei salvesta uut globaalset valuutaeelistust.

## Ühine seisukorramudel

`src/entities/listing/model/listingCondition.ts` määrab tokenid, tähendused,
kategooriasobivuse ja kuvateksti. Täpsed ehitise kategooriateed on real_estate
koos apartments/houses/commercial_property/garages/vacation_property lehega.
Maal hoone seisukorra valikut ei ole. Ostul kirjeldatakse soovitud seisukorda.

| Kanooniline väärtus | Kuva |
|---|---|
| property_new | Uus / uusarendus |
| property_renovated | Renoveeritud |
| property_good | Heas seisukorras |
| property_needs_refresh | Vajab värskendamist |
| property_needs_renovation | Vajab renoveerimist |
| property_unfinished | Pooleliolev ehitus |

Muud esemed kasutavad olemasolevaid new/used/damaged väärtusi. Uue vormi
kategooriamuutus tühjendab ainult sobimatu seisukorra ning senise lepingu järgi
kategooriaspetsiifilised detailid. Asukoht, valuuta ja tehinguliik säilivad.
Maa värske kanooniline sisend kasutab condition=null. Uus hoone kuulutus vajab
ühte kuuest seisukorrast; vana generic väärtus ei muutu vaikimisi uueks hinnanguks.

Olemasolev generic seisukord jääb salvestatud kujul loetavaks ja omaniku
muutmisvormis nähtavaks. Ajalooline null võib jääda muutmata. Kategooria ise pole
praeguses integreeritud V2 muutmistees muudetav; vana otsetabeli komponent ei ole
aktiivse marsruudi fallback. Uus property_* token kontrollitakse serveris lukustatud
rea kategooria vastu. Vana avatud avaldamiskatse payload peab normaliseeruma
täpselt samaks; selle räsi, päevik ja kviitung jäävad kehtima.

Otsingus on üldvaates kõik üheksa valikut, kinnisvaras kuus ja esemetel kolm.
Maa ja hobuste uues filtris seda lahtrit pole. Vana link võib hoida generic
seisukorrafilterit: valik jääb nähtavaks ja eemaldatavaks. Kategooria teadlik
vahetamine eemaldab sobimatu filtri; muu teksti muutmine seda ei kaota.
Serveri võrdlus jääb täpseks condition=token filtriks enne lehekülje valimist.

## Andmebaasi piiratud muudatus

Asendatakse ainult nelja olemasoleva funktsiooni kehad:

- normalize_listing_basics_v1 lubab kuut uut kanoonilist tokenit;
- normalize_listing_creation_v1 kontrollib tokeni kategooriat ja lubab uue maa nulli;
- save_my_listing_basics_v1 kontrollib lukustatud rea kategooriat pärast senist CAS-i;
- search_public_marketplace_v2 tunnistab kuut uut otsingutokenit.

Tagastusskeemid, vanade lubatud sisendite normaliseerimine, omanik/ACL/search_path,
valuutatäpsus, konto nähtavus, leheküljed ja tehinguliigi leping jäävad samaks.
Tabeleid/veerge ei lisata, kasutaja ridu ei teisendata, avaldamise ajalugu ei muudeta.
Paigaldaja kontrollib värskelt täpset kataloogi, teeb enne/pärast kontrolli ühes
tehingus ning eraldi kinnitava lugemise. Määramatu tulemus ei tekita uut kirjutust.

## Kontroll ja piirid

Lõplik sihitud rakenduse jooks: 85 läbitud juhtumit. PostgreSQL 17.6 käitumise
seitse rühma kasutavad ainult sünteetilisi andmeid. Kontrollitud on kõik kuus
seisukorda ja maa null läbi tegeliku avaldamise, omaniku muutmise ning avalike
lugemiste/filtri; samuti vanad avatud katsed ja õiguste/konflikti piirid.
SQL-i rakenduse üheksa eraldi kaitsekontrolli läbisid samas isoleeritud keskkonnas.
Testandmebaasi kataloog sisaldab 605 fakti ja kõiki 82 kontrollitavat funktsiooni;
tootmispakett seob viimase kinnitatud lugemise kõik 762 fakti. Kaitsete testis
asendati ainult mälus testkeskkonna kontekst ja sõrmejäljed. Tarnitavad tootmise
SQL-failid jäid muutmata; nende rakendumist kinnitab alles Maci eraldi järelkontroll.
Kontrollaruandes on rakenduse, native-SQL-i, paigaldaja ja build’i täpsed tõendid.
Reacti serverrenderdus ei tõenda brauseri paigutust või kiirust. Päris kasutustee
tuleb kinnitada alles uue commit’i Ready / Production järel.

Varem tõendamata laia SELECT-pinna sulgemine ja 100000 samaaegse kasutaja
koormustaluvus ei ole selle funktsiooniparanduse tulemus. V1 kasutajaliidese
toetusest loobumine ei anna sisu kustutamise luba ega luba katkestada V2 jagatud RPC-sid.
