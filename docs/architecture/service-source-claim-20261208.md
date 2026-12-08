# Teenuse algpildi kontroll ja töötlemise õigus — 08.12.2026

## Mõõtmine ja ulatus

Kinnitatud lähteversioon on cd5de70. Selle Maci paigalduse 66 sihitud testi,
üleandmise kontroll, värske build ja commit/push on tegeliku raporti ning
Git-puuga kontrollitud; sama commit'i Ready / Production on kasutaja pildil.
Viimane teenuse avaldamine kümne pildiga kestis 56,1598 sekundit ja lõppes
kinnitatud avaldamisega. Piltide kinnitamise etapp võttis 33,6519 sekundit.
Ajad ja nende alametapid kattuvad. Need ei ole liidetavad iseseisvad kulud.

Kohaliku päise lugeja eelmine parandus on vastu võetud. Enne/pärast
kogukestused 90,1694 ja 56,1598 sekundit ei ole kontrollitud võrdlus samade
sisenditega: erinesid failide mahud ja avaldamise alguse valmidus.

## Üks päring kahe järjestikuse sammu asemel

Server loeb ka edaspidi salvestatud algfaili piiratud mahuga täielikult läbi,
kontrollib selle pikkust ja SHA-256 räsi ning kasutab neid tegelikult loetud
baite. Uus public.record_listing_multipart_source_claim_v1 ühendab seejärel
üheks tehinguks olemasoleva SOURCE kinnituse ja WEB töötlemisõiguse küsimise.
Kutsutavad funktsioonid record_listing_multipart_verified_v2 ja
claim_listing_web_image_v1 säilitavad oma kontrollid ning definitsioonid.

Uus funktsioon on SECURITY INVOKER, piiratud service_role rollile ning
fikseeritud search_path ja lukuajapiiriga. Identiteet, omanik, katse, pildiväli,
päringuvõti, tegelik räsi/pikkus, konto olek ja töötlemisõiguse ühekordsus
jäävad samade kontrollide alla. Teise sammu SQL-vea korral ei jää esimese
sammu uus kinnitus eraldi tehinguna püsima. SQL-is väliste failide lugemist
ega kirjutamist ei tehta.

Server kontrollib tagastatud sessiooni ja claim-vastuse täpset kuju ning
seost algse käsuga. Ebaselge või vigane vastus ei lülita käsku vanade
kirjutuspäringute kordamisele. Korduskatse kasutab senist püsivat olekut;
uut töötlemisõigust või korduvat pildi saatmist ei oletata.

Teenuse serverikoost valib uue tee selgelt. Tavakuulutuse vaikimisi tee,
väliste baitide kontroll, valmis WEB faili uuesti lugemine, pildi kvaliteet,
galerii järjekord, põhipilt ning üks korraga töötav pildiprotsessor säilivad.
Varem paigaldatud WEB lõppkinnituse ühendatud funktsioon on endiselt kasutusel.

Ühe kinnitatava pildi kohta jääb ära üks serveri ja andmebaasi vaheline HTTP
päring. Kümne pildi tavalisel läbimisel on neid kümme vähem. Praegune
ajaraport mõõdab suuremaid etappe ega eralda just selle ühe päringu viivitust;
uut sekundites või protsentides ajavõitu ei ole ette mõõdetud.

Ajamõõtmises jääb source_read alla algfaili tegelik lugemine ja räsi
kontroll. Koondatud SQL-kutse mõõdetakse web_session all, mistõttu osa
varasemast source_read ajast liigub sellesse alametappi. Nende kahe rea
eraldi vähenemine ei tõenda ajavõitu. Enne/pärast võrdluse põhialused on
kogukestus ja terve piltide kinnitamise etapp image_verify.

## Kontroll ja paigaldus

Lõpliku muutumatu lähtepuuga sihitud rakenduse katsed läbisid 27/27 juhtumit,
sealhulgas tegelike SOURCE baitide nõue, täpne vastus, ready/prepared/pending
jätkamine, vale seos ja ebaselge vastus. Eraldatud PostgreSQL 17.6 katse
läbis 37/37 tehingu-, tagasipöörde-, õiguste ja paigaldusjuhtumit. Säilitatud
31 funktsiooni sõltuvused on fikseeritud. Range SQL-kviitungi parser läbis
12/12 katset. Kohalik fixture ei ole Productioni SQL-rakendus ega
koormustest. Täpsed tõendid on paketi proof/ all; väljastamine nõuab ka
raamistiku kontrolli ning lõpliku lähtepuuga üleandmise kontrolli ja build’i.

Uuendaja kontrollib kasutaja Macis täpset cd5de70 lähtepuud ja andmebaasi
metaandmeid. Pärast lähtekoodi, sihitud kontrolli ja värsket build'i tehakse
värske eelkontroll, maksimaalselt üks uue funktsiooni SQL-rakendus ning
eraldi lugemisega kinnitamine. Alles seejärel lubatakse commit/push.
Kadunud SQL-vastuse puhul võib jätkata ainult lugemisega; kordusrakendust
ei lubata. Täpselt tundmata leping peatab töö raportiga.

Võrdluseks kasutatakse järgmist päris teenuse ajaraportit, võimaluse korral
samade kümne fotoga. Vaadatakse kogukestust, piltide kinnitamist, mahte ja
valmidust nupule vajutamisel. Seejärel jätkub tavakuulutuste lisamisaja töö.

PostgreSQLi tehingu- ja õiguste lepingu taust:
https://www.postgresql.org/docs/17/sql-createfunction.html
https://www.postgresql.org/docs/17/plpgsql-control-structures.html
