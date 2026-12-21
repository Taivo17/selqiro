Selqiro — reklaami mitmekeelse ülevaatuse AI abiline, 21.12.2026

Paki see uus ZIP lahti Downloads-kausta. Tavapärases Terminalis käivita:

python3 -I -B "$HOME/Downloads/selqiro-reklaami-ai-abi-20261221/uuenda.py" --publish

MUUDATUS

Reklaamija saab kontrolli saatmisel valida suhtluskeele. See valik ei
sõltu reklaami sihtriigist. Halduri vaatesse lisandub AI abilise plokk:
pildil oleva teksti lugemine, eestikeelne tõlge ja kokkuvõte ning
konkreetsed tähelepanekud reklaami originaali, arvuti- ja telefonivaate kohta.

Parandamiseks saatmisel saab haldur valida põhjuse, kirjutada või muuta
algteksti ning valmistada ette reklaamija keeles sõnumi. Enne saatmist
on täpne sõnum nähtav. Algtekst ja reklaamijale saadetud tõlge säilivad
koos otsusega. Algteksti või keele muutmine nõuab uut sõnumi eelvaadet.

AI aitab sisu mõista ja sõnumit ette valmistada. Sisu otsuse teeb haldur.
Heakskiit ei vaja põhjendust. Parandamiseks saatmisel on põhjus kohustuslik.
AI puudumine või tõrge jätab senise käsitsi kontrolli kasutatavaks.
Reklaami muutmine vajab endiselt selle uue versiooni ülevaatamist.
Sisu heakskiit ei avalda reklaami ega alusta tasulist reklaamiperioodi.

AI ÜHENDUSE SEADISTAMINE

Paigaldus ei lisa API võtit ega lülita teenust iseenesest sisse.
Ühendus kasutab ainult serveri keskkonnamuutujaid:

OPENAI_API_KEY              sinu OpenAI API projekti salajane võti
SELQIRO_AD_REVIEW_AI_MODEL  pildi- ja struktureeritud vastuse toega mudeli nimi
SELQIRO_AD_REVIEW_AI_ENABLED true
SELQIRO_AD_REVIEW_AI_REASONING_EFFORT low (soovi korral; vt mudeli tuge)

Lisa need Verceli Selqiro projekti serveri keskkonnamuutujatesse ja tee
uus juurutus. API võtme nime ees ei tohi olla NEXT_PUBLIC_. Ära saada
võtit vestlusse ega lisa seda lähtekoodi. Vali mudel, millele sinu API
projektil on ligipääs. Esimeseks kontrolliks sobib dokumentatsiooni põhjal
gpt-6.1-terra koos reasoning effort väärtusega low. Selle mudeli tegelik
kvaliteet Selqiro reklaamidel vajab pärast ühendamist proovimist.
Puuduv võti, mudel või lubav lüliti jätab AI abi
välja lülitatuks. Väljalülitamiseks eemalda lubav lüliti või pane
SELQIRO_AD_REVIEW_AI_ENABLED=false ja juuruta muudetud seadistus.

OpenAI API kasutamine on eraldi tasuline teenus. Seda ei kaeta ChatGPT
vestlustellimusega. AI tööde arvestus piirab lubatud päringute arvu:
kogu teenuse peale kuni 100 ja ühe konto kohta kuni 20 päevas. Need on
päringupiirid, mitte eurodes eelarvegarantii. Ühe ülevaatuse analüüsi ja
põhjenduse koostamise katsete arv on samuti piiratud. Määra API projektis
enda jaoks sobiv kulude jälgimine. Päringu vastuse kadumisel ei korrata
võimaliku kuluga tööd automaatselt.

Arenduskeskkonna kontrollid kasutavad sünteetilisi pilte ja teenuse
testasendust. Tegelik OpenAI päring tuleb pärast seadistamist eraldi
kinnitada. Ühenduse olemasolu ega tõlgete tegelikku kvaliteeti ei tohi
järeldada ainult build'i või testide õnnestumisest.

PAIGALDAJA

Paigaldaja lähtub paigaldatud 7d8ab0c versioonist. Ta nõuab puhast main-haru
ning selle uue pakiga seotud täpset GitHubi tööharu commit'i, mille ainus
vahetu eelkäija on 7d8ab0c. Kontrollitakse lähtekoodi ja indexit, tuuakse
sama commit kohalikku ~/selqiro projekti, käivitatakse seotud testid,
tööüleandmise kontroll ning üks värske build. Uusi sõltuvusi ei paigaldata.

Andmebaasi lisanduvad privaatsed ülevaatuse keele ja põhjenduse andmed
ning versiooniga seotud AI tööde ja päringupiiride arvestus. Olemasolevad
v1 päringud säilitavad senise kuju; uus vaade kasutab v2 päringuid.
Ühe tehinguga tehtud muudatust kinnitatakse eraldi ainult lugemise
päringuga; alles seejärel saadetakse sama commit main'i. Paigaldaja ei
muuda kasutajate reklaame, pilte ega ülevaatajate õigusi. Varasemaid
reklaami paigalduspakke ei ole vaja uuesti käivitada.

Pakk taaskasutab kontrollitud väljalaske käivitusmooduleid. Viisteist
moodulit on muutmata, kolme mooduli puhul asendatakse seitse edenemisteksti.
Protokolli ajalooline news_verified väli tähendab selles paketis uue
reklaami ülevaatuse kataloogi ja õiguste kinnitust. Pakifailid ning SQL
on manifesti ja lepinguga räsipõhiselt seotud.

Olemasolevad failid, paketid ja päevikud säilivad. Ebaselge lähteversiooni,
tööpuu, sõltuvuste, protsessi või andmebaasi seisu korral paigaldaja peatub.
Andmebaasi kirjutust tehakse maksimaalselt üks kord; ebaselge vastuse järel
saab seis kinnituse ainult eraldi lugemisega. Uut build'i ega ebaselge
tulemusega push'i ei korrata automaatselt.

Lõpetatud käsu kordamine tagastab sama lõpetatud jooksu raporti. Uut tööd
siis ei käivitata. Käsu lõpus näidatakse täpselt SAADA SEE FAIL: real
nimetatud uut JSON-faili ja valitakse see Finderis. Saada raport vestlusse.
Kui raportit ei teki, saada kuvatud STOP-rida. Varasem päevik säilib;
võimalik varasem seis märgitakse raporti juures.

Pärast raportit kontrolli Vercelis sama commit'i Ready / Production.
Seejärel kontrolli telefonis ja arvutis suhtluskeele valikut ning halduri
käsitsi heakskiitu. Pärast API seadistamist katseta sünteetilise eri keeles
reklaamiga analüüsi, põhjenduse tõlget ja reklaamijale jõudnud täpset sõnumit.

Ametlik mudeli kirjeldus ja API arvelduse selgitus:
https://developers.openai.com/api/docs/models/gpt-6.1-terra
https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform
