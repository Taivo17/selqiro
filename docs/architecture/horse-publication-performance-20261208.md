# Hobuse avaldamise pildietappide parandused — 08.12.2026

Alus on vastu võetud c7d6496. Kasutaja tellis kaks parandust tingimusel,
et kiirus ei vähenda töökindlust. Kumbagi osa kontrollitakse eraldi ning
lõplik pakett seotakse ühe täpse lähtepuu testide ja build'iga.

## Serveri piir

Ainult hosted hobuse composition valib olemasolevad `atomic-v1`
SOURCE-kinnituse/töötlemisõiguse ja WEB-lõpukinnituse ning
`acknowledged-v1` sama dispatch'i kinnitatud failiosa tulemuse. Need
teostused on teenuse ja tavakuulutuse juures juba kasutusel. Värske pildi
edukal teel kaob kuni kaks DB edasi-tagasi pöördumist ja üks WEB ListParts.
See ei ole brauseripäringute arvu ega sekundites võidu lubadus.

SOURCE ja WEB täielike baitide/räsi kontroll, native sanitizer, serveri
võtmed, konto/identiteedi ja pildiseose õigused, EE/poliitika, slots,
ühekordse kirjutamise piirid ning lõppkviitung säilivad. Taastumine,
ebakindel saatmine ja puuduva kviitungiga WEB kasutavad endiselt
autoritatiivset ListParts-kontrolli. Uue võimekuse vea korral ei proovita
vaikselt vana kirjutusteed. Uute fotodega omaniku muutmise tee kuulub
serveri regressioonikontrolli.

Uuendaja teeb täpse ainult lugemise andmebaasikontrolli enne lähtefailide
paigaldamist ja enne commit/push'i. See kontrollib tegelikku projekti,
vajalike funktsioonide sisu, õigusi ning hobuse sõltuvusi. Varasem SQL-i
tõend ei asenda uut kontrolli. Uut migratsiooni ega SQL-i rakendamist pole.

## Kohaliku ettevalmistuse piir

Hobuse loomise fotod valmistatakse ette pärast valimist, samal ajal kui
vormi täidetakse. Avalda fikseerib muutumatu valiku ja kasutab ainult sama
faili ning täpse retsepti tulemusi. Algse ja saadetava faili räsitõendid
säilivad. Taastamine jääb samale täpse retsepti ja kontrollitud saatmise teele.

Kohalikud järjekorrad peavad hoidma ühe aktiivse pilditöötluse piiri ka
tavakuulutuse ja hobuse loomise režiimide vahetusel. Valiku eemaldamine,
režiimi/konto/identiteedi vahetus või komponendi sulgemine ei tohi teha
aegunud tulemust uuesti kasutatavaks. Pooleli native töö lõpetamist tuleb
arvestada enne uue töö alustamist. Omaniku muutmise kliendi käitumine säilib.

Enne Avalda ei looda uut serverikatset, ei saadeta pilte ega aktsepteerita
tingimusi. Kohalik ettevalmistus ei kinnita serveri salvestust. Avaldamise
järjekord, katkestusest taastamise päevik ning sisu ja galerii tagasilugemine
jäävad autoritatiivseks.

## Ajamõõtmine ja tõendid

Raport eristab enne ja pärast nupuvajutust tehtud kohalikku tööd; räsimine
ja serveriajad on teiste etappidega kattuvad. Senine range raportiformaat,
loendurite piirid, käsitsi allalaadimine ja privaatse sisu puudumine säilivad.

Väljastamise tõend peab sisaldama täpseid lähteräsisid, sihitud teste,
eraldi PostgreSQL-i kontrolli, kooskõlalist handoff'i ja värsket build'i. Maci
uuendaja kontrollib tegeliku lähtepuu/indexi/sõltuvuste ja remote'i seisu
uuesti. Productioni kiiruse ja kasutustee tõend tuleb alles uue commit'i
kasutuskatsest. Paigaldusraport ega sünteetiline katse ei asenda seda.

Kohalik pärisbrauseri lisakatse jäi käivitamata, sest Chromiumi tegelik
käivitusfail puudub. See ei ole läbitud brauserikatse. Kliendivoo sihitud
katsed kasutavad kontrollitavaid pildikoodeki asendusi; päris telefonis ja
arvutis avaldamine ning selle kestus tuleb kinnitada uue paigalduse järel.
