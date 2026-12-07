# Teenuse ja töökuulutuse mustand ning avaldamise tulemus

## Lähtealus ja eesmärk

Lähtealus on kasutaja tegelikult paigaldatud `76e92fd`. Paigaldusraport kinnitab täpse lähtekoodi, ühe varasema SQL-paranduse, 117 sihitud testi, build’i ja commit/push’i. Kasutaja lisas sama commit’i `Ready / Production` kuvatõmmise ning kinnitas telefonis Garaaz identiteediga kümne pildiga kuulutuse avaldamise ja järgmise uue vormi avanemise ilma veateateta. See vastuvõtt ei tõenda arvutis või teise identiteediga lisamist ega mõõdetud kiiruse paranemist.

Teenuse ja töö vormid vajavad sama arusaadavat kasutust: sisestatud töö säilib enne avaldamist, lõppenud avaldamise kinnitus ei muutu järgmisel avamisel uueks tundmatuks tulemuseks ning järgmise pakkumise alustamine avab uue vormi. Teenuse ja töö olemasolevad serverilepingud jäävad eraldi.

## Kolm eri seisundit

1. **Redigeeritav mustand** sisaldab veel muutuvat vormi. Teenuse puhul on siin originaalpildid, nende järjekord ja peapilt; töökuulutuse puhul tekst, tasu ja asukoht. See ei ole avaldamiskäsk.
2. **Pooleliolev avaldamiskatse** sisaldab muutumatut konto/identiteedi, taotluse võtme, sisu ja vajaduse korral pilditõendi seost. Taastamine peab jätkama sama katset. Brauserisse salvestatud redigeeritav vorm ei tohi katse andmeid ümber kirjutada.
3. **Kinnitatud avaldamistulemus** tähendab, et konkreetse käsu täpselt seotud serverivastus on kontrollitud. Kohalik kirje aitab seda ajaloolist tulemust uuesti näidata. See ei ole lubadus, et kuulutus on igavesti avalik, ega anna õigust muuta vana redaktsiooni.

## Mustandi säilitamine

Jagatud IndexedDB-salvestus kasutab eraldi `ordinary`, `service-create` ja `job-create` võtmeid, mis sisaldavad kasutaja ja identiteedi seost. Olemasoleva tavakuulutuse võtmevorming säilib. Kõik lubatud kirjed läbivad sama mahu ja kirjete arvu kontrolli; uue pakkumisliigi lisamine ei korruta brauserile lubatud kogumahtu.

Mustand taastatakse enne profiili asukoha või valuuta vaikevalikute rakendamist. Hilinenud vaikeseadete vastus ei või taastatud või käsitsi sisestatud väärtust üle kirjutada. Salvestuse tulemust näidatakse ausalt: brauseri piirang, kvoot või tõrge ei anna teadet „salvestatud”. Vormi mälus olev sisu säilib kasutaja käsutuses.

Kirjutus ja mustandi lõpetamine on seotud kirje ning sisu revisjoniga. Avaldamisele seotakse just sellel hetkel esitatud mustandiversioon. Hilinenud salvestamine, vana vaheleht või varasema avaldamise lõppvastus ei või uuemat mustandit asendada. Mustandi lõpetamise järel kontrollitakse avaldamispäevikut uuesti enne selle eemaldamist.

See on sama brauseri kohalik taastamine. Seadmete vahel sünkroonimist, privaatses sirvimises säilimist ega brauseriandmete kustutamise üleelamist ei lubata. Teenuse ettevalmistatud piltide olemasolev eraldi vahemälu ja muutumatu saatmispäevik säilivad.

## Teenused

Uue teenuse redigeeritav mustand salvestub enne „Avalda” vajutamist. Teenuse olemasoleva pakkumise muutmine kasutab jätkuvalt omanikuvaadet ja serveri revisjonikontrolli.

Kaotatud lõppvastuse järel tehakse sama katse kohta üks piiratud lugemine. See automaatne haru ei korda `prepare`, `publish` ega pildibaitide saatmist. Autentimise ja seisu lugemise ooteaeg on piiratud; katkestatud või aegunud SDK vastus ei või alustada hilist uut päringut. Fookuse või ühenduse taastumise lugemised koondatakse ning sama katse ebaõnnestunud automaatset kontrolli ei käivitata kohe uuesti. Ajastatud lõputut päringutsüklit ei lisata.

Kinnitatud tulemuse kohalik kirje seotakse täpselt kasutaja, identiteedi, päringu, katse ja sisendiga. Uuesti avamisel ei nõua see kinnitatud uue teenuse näitamiseks uut võrgupäringut. Olemasoleva teenuse hilisemaks muutmiseks jääb vajalikuks värske omanikuvaade; vana kinnitus ei asenda seda.

„Lisa järgmine teenus” lõpetab ainult selle täpselt seotud kohaliku mustandi ja taastamiskirje. Teise identiteedi, uuema vahelehe või teise katse kirjeid ei eemaldada. Avaldatud teenust ega pilte see tegevus ei kustuta.

## Töökuulutused

Töökuulutus jääb olemasoleva 13 väljaga sisu, asukoha ja tasu lepinguks. Töökuulutusele ei lisata pildigaleriid; avaldaja pilt on olemasolev profiilipilt.

Esimene avaldamine koosneb endiselt kahest eraldi käsust: salvestamine ja avaldamine. Mõlemal on ette talletatud taotluse võti ja täpne sisend. Taastatud salvestamise kviitung ei ole avaldamise kinnitus. Selline katse pakub teadlikku „Jätka avaldamist” tegevust.

Täpselt kontrollitud avaldamiskviitung jääb kinnituseks ka siis, kui omanikuvaate järgnev värskendamine ebaõnnestub. Värske omanikuvaate puudumisel ei avata vana revisjoni alusel muutmist. Uuesti avamisel kontrollitakse pooleliolevat käsku ühe piiratud lugemisega; automaatne taastamine ei saada salvestamis- ega avaldamiskäsku.

„Lisa järgmine tööpakkumine” on lubatud ainult kinnitatud avaldamise järel. See avab uue vormi ning jätab serveri pakkumise alles. Varasema vormi tekst, tasu, kohavalik ja reeglite kinnitus ei kandu juhuslikult järgmisele pakkumisele. Profiili puutumata uue vormi vaikeasukoha ja valuuta reeglid säilivad.

## Diagnostika ja kasutajaliides

Tavavaates on lühike salvestamise või avaldamise seis ja arusaadav järgmine tegevus. Tehniline veainfo jääb suletud lisateabe alla. Teenuse seisu lugemisel kasutatakse olemasolevat lubatud väljade loendit; toorest serverisõnumit, SQL-i, tokeneid ega teise konto sisu ei näidata.

## Rakenduseuuendus ja piirid

See uuendus muudab ainult rakenduse, sihitud testide ja tööüleandmise faile. Maci paigaldaja kontrollib `76e92fd` täpset lähtekoodi, indeksit, haru ja kaugallikat, käivitab uue sisu sihitud testid ning värske build’i ja teeb seejärel ainult etteantud failide commit/push’i.

SQL-i, Storage’i, kvootide, autentimisteenuse, kontode või teenusepakkuja seadistuste muudatusi selles paketis ei ole. Varasemat kinnitatud SQL-paigaldust ei korrata. Võimalik teenuse või töö serveriluku optimeerimine vajab eraldi tegelikku tõendit ning ei kuulu sellesse rakenduskihi parandusse.

Ettevalmistuse kontrollid kasutavad sünteetilisi vastuseid ja juhitavat ajastust; need ei asenda telefoni tegelikku teenuse/töö kasutust. Uue versiooni Productioni jõudmine ja kasutustee kinnitatakse pärast kasutaja tegelikku paigaldust. Ühe õnnestunud katse põhjal ei väideta koormustaluvust ega kõigi võrgukatkestuste lahendamist.
