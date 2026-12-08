# Töökuulutuse avaldamise töökindlus — 08.12.2026

## Alus ja ülesanne

Kinnitatud lähteversioon on f1223b80bfd7475298cb430d871b817f863294fa.
Kasutaja kinnitas, et töökuulutus avaldub kiiresti, ning palus töökindluse
ülevaatust ilma ajamõõtmise lisamiseta. Hobusevormi parandus on raporti ja
matching Ready / Production tõendiga vastu võetud.

## Reprodutseeritud viga

`jobClient.ts` katkestas SDK RPC-signaali 20 s järel, kuid jätkas selle
Promise'i ootamist. `jobLocationClient.ts` katkestas 30 s järel HTTP-signaali,
kuid ootas endiselt fetch'i või vastuse keha lugejat. Kui see piir
katkestamist eiras, jäi sessioon `writing` või `checking` olekusse. Korduv
vajutus oli blokeeritud ja täpne ootel käsk säilis, kuid kasutaja ei saanud
ootamise järel sama tulemust kontrollida.

Viga reprodutseeriti tegeliku JobSessioni, TypeScripti API ning paigaldatud
Supabase/PostgREST SDK-ga juhitud HTTP ja kellaga. See ei ole tõend,
et kasutaja edukas avaldamine oleks andmeid kaotanud.

## Kitsas parandus

Ühine töö RPC saab kohalikult lõppeva oote. Tavapärase RPC, kirjutamise,
kontaktiavamise ja tulemuse lugemise piir on 20 s. Omaniku parsitud lugemise
välispiir on 40,35 s; senine sisemine 20 s katkestus ja juba saabunud täpse
õigus-/sisend-/vastusevea eelis säilivad. Lõplik välispiiri täitumine ei ole
automaatselt uuesti proovitav omaniku lugemisviga. Redaktori poliitika/rubriigi või omaniku detaili ühe lugemisahela senine
40,35 s kogupiir jääb alles; see ei tähenda kogu vormi või autentimise
alglaadimise kogukestust. Omaniku leheloendi kahe lugemise kogukestust ei
nimetata 40,35 sekundiks: sellel taastamisteel on eraldi piiratud katsed.

Asukohaga töö salvestuse kogu HTTP ja vastusevoo töö saab 30 s kohaliku
oote piiri. Katkestus lõpetab kasutajaliidese ootamise ka siis, kui fetch või
lugeja ei reageeri. Lugeja sulgemist proovitakse ilma selle lõppu ootamata.
Vastuse mahu, UTF-8, ümbersuunamise ja täpse tulemuse kontrollid säilivad.

Kasutatakse olemasolevat Promise'i ootamise abifunktsiooni; see ei käivita
kirjutamise kordusi. Tähtajad on töötava JavaScripti konteksti taimerid,
mitte peatatud taustalehe seinakella garantii.

## Säilivad kaitsed

- Saatmise järel tekkinud timeout või katkestus on tundmatu tulemus.
  Sama ootel käsk ja idempotentsusvõti jäävad alles.
- Hiline vastus ei muuda juba lõppenud kohaliku oote tulemust ega käivita
  järgmist avaldamist. Kontroll loeb sama võtme kviitungit.
- Kviitungi puudumine lubab ainult kasutaja teadliku sama käsu korduse.
  Edukas mustandi salvestus ja avaldamine jäävad eri toiminguteks.
- Kahekordne vajutus, konto/profiili vahetus, vana revisjon, uue mustandi
  säilitamine ja täpne järgmise kuulutuse reset kasutavad seniseid kaitseid.
- Avaldamine kontrollib serveris kasutajat/profiili ja täpset poliitikat.
  Muudatus ja kviitung on sama DB-tehingu osa; asukoha tõend ning revisjon
  jäävad samaks. SQL-i ei muudeta.
- Sisu muutmine ei pikenda kuulutuse kehtivust. Staatus ja pikendus on
  teadlikud eraldi käsud. Avalik nähtavus kontrollib kehtivust ja avaldajat.
- Tavapärane kiire avaldamine ei saa lisapäringut, ajaraportit ega ooteaega.

## Kontrolli piirid

Fokusseeritud regressioonid kasutavad tegelikku API/sessiooni/SDK-d ning
juhitud HTTP-d ja aega. Käsitletakse seiskunud saatmist, vastusevoogu ja
tulemuse kontrolli, hilist vastust, konto katkestust, täpseid võtmeid ja
teadlikku taastamist. Senised lepingute ja vormi testid säilivad.

Esimese laiemalt valitud testikäigu 138 kontrolli läbisid. Kaks olemasolevat
DOM-testifaili ei käivitunud puuduva välise jsdom-i tõttu; algne logi säilib.
Neid ei esitata läbituks. Lõplikus sihitud käigus läbisid kõik 162 testi
16 failis, ilma vahelejätmiste ja katkestusteta; lähtepuu püsis sama.
Valmis pakett nõuab lisaks handoff'i ja värsket build'i samal lõplikul
rakenduse koodil; täpsed tulemused säilivad proof/validation all.

Uut pärisbrauseri, sisselogimise, koormuse, tootmises võrgu katkestamise ega
SQL-i katset ei väideta. Jagatud konto autentimise alglaadimise üldine
ajapiir jääb varasemaks eraldi piiriks. Ajaloolised SQL-testid pole selle
käigu uued katsetulemused. Maci uus käivitus ja Productioni paigaldus
kinnitatakse järgmise raporti ja sama commit'i kuvatõmmisega.
