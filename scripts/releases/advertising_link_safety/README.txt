Selqiro — reklaami sihtlingi teadaolevate ohtude kontroll, 21.12.2026

Paki uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaami-sihtlingi-kontroll-20261221/uuenda.py" --publish

MUUDATUS

Reklaami privaatsele ülevaatusele lisandub salvestatud sihtlingi kontroll.
See kasutab Google Web Riski Lookup API teadaolevate ohtude nimekirju:
pahavara, andmepüük või petlik sisu ning soovimatu tarkvara.

Tulemus kehtib kontrollitud reklaamiversiooni ja sihtlingi kohta. Reklaami
muutmine või tulemuse aegumine ei anna alust näidata vana tulemust värske
kontrollina. Päringute arvestus, piirangud ja tulemuste kehtivus salvestuvad
serveris. Sisu ülevaatuse otsus ja sihtlingi kontroll on eraldi tulemused.

„Teadaolevaid ohte ei leitud” tähendab, et päringu ajal ei leitud nendest
nimekirjadest vastet. See ei kinnita veebilehe ohutust, sisu õigsust ega
seost reklaamiga. Selqiro ei ava selle kontrolli käigus sihtlehte, ei loe
selle sisu ega kontrolli edasisuunamiste ahelat. Tõrge või ajalimiit ei anna
ohutuse kinnitust. Sisu heakskiit ega sihtlingi kontroll ei avalda reklaami
ega alusta tasulist perioodi.

PAIGALDUS

Alus on paigaldatud 9ae50564df32eb14239a2e6f09f3aedf5c70ee01 versioon.
Paigaldaja nõuab puhast main-haru ja selle uue pakiga seotud täpset tööharu
commit'i, mille ainus vahetu eelkäija on see alus. Kontrollitakse lähtekoodi,
22 testifaili, tööüleandmist ning üht värsket build'i ja seitset seotud
lehte või API-teekonda. Uusi sõltuvusi ei paigaldata.

Paigaldaja kasutab Macis juba olemasolevat Git-autentimist ning täpselt
seotud Supabase CLI-d ja selle olemasolevat autentimist. See ei logi sisse,
ei paigalda CLI-d ega muuda CLI versiooni. Puuduv CLI, pinni metaandmed või
ebaselge projekti lähteolukord peatavad paigalduse. Säilita STOP-rida ja
jooksu raport; autentimisandmeid ega võtmeid vestlusse saata ei ole vaja.

Üks piiratud andmebaasitehing lisab sihtlingi kontrolli privaatse arvestuse,
tulemuste vahemälu ja päringupiirangud. Muudatus kinnitatakse eraldi ainult
lugemise päringuga, enne kui sama commit saadetakse main'i. Paigaldus ei
kutsu Google Web Risk API-t, ei muuda Verceli keskkonnamuutujaid ega võta
kasutusele API-võtit. Varasemaid paigalduspakke ei käivitata uuesti.

GOOGLE WEB RISKI SISSELÜLITAMINE

Kontroll on vaikimisi välja lülitatud. Pärast paigaldust vajab selle
kasutuselevõtt Verceli serveri keskkonnamuutujaid:

SELQIRO_AD_LINK_CHECK_ENABLED=1
GOOGLE_WEB_RISK_API_KEY

Teise muutuja väärtuseks tuleb lisada oma Google Cloudi serverivõti, mille
kasutus on piiratud Web Risk API-ga. Neid muutujaid ei tohi panna
NEXT_PUBLIC_ prefiksi alla. Google Cloudi projektis peab Web Risk API olema
lubatud ja arvelduse seadistus sobiv. Enne sisselülitamist vaata üle Google
Cloudi kvoot ja hinnakiri; rakenduse päringupiirangud ei asenda konto
arvelduse kontrolli. Väljastatud pakis ei ole võtit. Lisa võti ainult
teenuse serveriseadetesse, mitte lähtekoodi, paigalduspakki ega vestlusse.
Vercelis vali Production-keskkond ja tee pärast muutujate lisamist uus
juurutus (Redeploy): olemasolev juurutus ei võta uusi väärtusi ise kasutusele.

Kontroll saadab Google'ile salvestatud sihtlingi täpselt selle kirjapildis.
Eri kirjapildiga aadresse ei käsitleta vahemälus automaatselt sama aadressina.
Reklaamipilte, reklaami teksti ega kasutaja sisselogimisandmeid ei saadeta.
Sihtlink peab olema avalikult jagatav; see ei tohi sisaldada isiklikke
pääsuandmeid. Teadaolevate ohtude nimekiri võib nii eksida kui ka ohu
märkamata jätta. Enne kontrolli käivitamist näitab kasutajaliides selle
kohta teadet.

TULEMUS JA JÄTKAMINE

Väljastatud pakid, päevikud ja raportid säilivad. Andmebaasi kirjutust ei
korrata pimesi: ebaselge tulemus kinnitatakse eraldi lugemisega. Lõpetatud
käsu kordamine näitab sama lõpetatud jooksu raportit ega alusta uut tööd.

Terminali lõpus on „SAADA SEE FAIL:” koos selle jooksu täpse raportiga;
sama fail valitakse Finderis. Saada raport vestlusse. Kui raportit ei teki,
saada STOP-rida. Pärast paigaldust kinnita sama commit'i Ready / Production.
Google API pärisühenduse ja kasutajaliidese tegeliku kasutuse tulemus
kinnitatakse eraldi. Selle paki kohalikud testid kasutavad sünteetilisi
teenusevastuseid ega tõenda päris Google API ühenduse toimimist.

KASUTUSKATSE

1. Ilma serverivõtme ja lubava seadeta näitab vaade, et kontroll pole
   kasutusel. Sellest ei teki rohelist ohutuse kinnitust.
2. Pärast eraldi seadistamist käivita kontroll avalikult jagatava sihtlingiga
   reklaami ülevaatusel. Kontrolli tulemuse aega ja ulatuse selgitust.
3. Ava sama ülevaatus uuesti. Kehtiv tulemus säilib ning kordusklõps ei
   käivita piiramatult uusi väliseid päringuid.
4. Muuda reklaami sihtlinki ja saada uus versioon ülevaatusele. Eelmise
   versiooni tulemust ei näidata uue versiooni kontrollina.
5. Veendu, et sisu heakskiit jääb sihtlingi kontrollist eraldi otsuseks.

Ametlik teenusekirjeldus: https://docs.cloud.google.com/web-risk/docs/lookup-api
Hinnakiri: https://cloud.google.com/web-risk/pricing
Kvoodid: https://docs.cloud.google.com/web-risk/quotas
Verceli keskkonnamuutujad: https://vercel.com/docs/environment-variables
