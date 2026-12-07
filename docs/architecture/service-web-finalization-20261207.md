# Teenuse pildi lõppkinnituse ühine tehing

Kuupäev: 07.12.2026 Europe/Tallinn. Lähtealus: `cf2f72b`.
Rakendamise seis ja üks järgmine tegevus on `docs/continuity/CURRENT_STATE.json`-is.

## Põhjus ja ulatus

Vastu võetud kümne pildiga teenusekatse kestis telefonis Garaaz profiiliga
81,6541 s ja arvutis Taivo Garaaz profiiliga 62,2494 s. Piltide kinnitamise
etapp oli vastavalt 32,9552 s ja 36,8788 s. Need on kahe üksiku katse
kuvatõmmistelt loetud ajad; samade sisendite, võrgu ja ettevalmistuse eeldust ei
tehta. Mõõtmiste täielik piir on
`docs/continuity/service-timing-accepted-20261207.json`-is.

Seni saatis server pärast töödeldud pildi täielikku lugemist ja räsi kontrolli
kaks järjestikust RPC-päringut. Esimene kinnitas multipart-seansi kontrollitud
baidid, teine märkis sama pilditöö valmis ja andis kviitungi. Muudatus ühendab
need kaks RPC-päringut üheks andmebaasitehinguks. Mõlemad senised kaitstud
funktsioonid teevad endiselt oma töö.

Esimene kasutaja on ainult teenuse avaldamise serverikoost. Tavakuulutus,
hobusekuulutus, SOURCE-pildi kontroll ja koristustee kasutavad senist rada.
Üleslaadimiste paralleelsust ega mobiili pildiettevalmistust ei muudeta.

## Uus andmebaasileping

Lisandub `public.record_listing_multipart_web_ready_v1`, mille sisend on:

- eeldatud kasutaja ja identiteet;
- avaldamiskatse, pildikoht ja olemasoleva pildi päringuvõti (`client_file_id`);
- pilditöö ID;
- serveri täielikul lugemisel mõõdetud SHA-256 ja baitide arv.

Funktsioon kutsub samas tehingus esmalt
`record_listing_multipart_verified_v2`, kasutades fikseeritud liiki `web`, ja
seejärel `record_listing_web_ready_v1`. Kui teine samm keeldub, ei jää selle
kutse esimese sammu uut kinnitust eraldi püsima. Erandeid ei teisendata eduks.
Vastus on täpselt `{session, receipt}`.

Uus funktsioon on `SECURITY INVOKER`, omanikuga `postgres`. Käivitamisõigus
antakse `service_role`-ile ning funktsioon kontrollib ka SQL-rolli. Senised
kaks `SECURITY DEFINER` funktsiooni säilitavad oma algse omaniku, õigused,
lukud, päästikud ja kontrollid. Uus funktsioon ei anna brauserile tabelite ega
privaatse skeemi õigusi. Otsingutee on fikseeritud.

Olemasolevaid funktsioone ei asendata ega eemaldata: neid vajavad senised
rakendused ja teised avaldamise liigid. Uus funktsioon ei lisa eraldi uut
konto oleku poliitikat; säilivad teenuse avaldamistee olemasolevad kontrollid.

## Serveri käitumine

Teenuse serverikoost valib `webFinalization: "atomic-v1"` protsessori loomisel.
Valik võetakse üks kord serveri konfiguratsioonist; brauser ei saa seda valida.
Jagatud protsessori vaikimisi valik jääb `separate-v1`.

Enne uut RPC-d loetakse töödeldud objekt endiselt täielikult autentitud
Storage'i GET-päringuga. Baitide arv ja SHA-256 peavad ühtima olemasoleva
muutmatu kavatsusega. Osaline lugemine, HEAD-päring või brauseri kinnitus ei
asenda seda kontrolli. Samaks jäävad native-pilditöötlus, ühe PUT-i reegel,
objekti versiooni sidumine ning piltide järjestus.

Server kontrollib vastuses täpset completed-seanssi: võrreldes eelneva
seansiga võib muutuda ainult `verified=true`. Kviitung peab sobima sama
katse, pildikoha, töö, räsi, baitide arvu, mõõtmete ja töötlusversiooniga.
Võõrad väljad või sobimatu tulemus ei anna valmisolekut.

Kadunud või tundmatu vastus jätab tulemuse lahtiseks. Sama katse hilisem
taastamine loeb säilinud seisu. Juba valmis pilt annab olemasoleva kviitungi;
katkenud tehingut saab jätkata sama võtme ja uue baitide kontrolliga.
Tulemuse puudumine ei käivita automaatselt vana kahe päringu rada, uut
üleslaadimist ega uut pilditöötlust. Vana versiooni `verified`, kuid veel
mitte `ready` seanss on eraldi ühilduvusjuht.

Storage'i väliskirjutus ja andmebaas ei muutu selle parandusega üheks
tehinguks. Täpsed objekti-, versiooni- ja taastamiskontrollid jäävad vajalikuks.

## Ajastuse tõlgendamine

Eduka pildi kohta väheneb serveri ja andmebaasi vaheline RPC-päringute arv ühe
võrra. Kümne sellise pildi korral tähendab see kümmet päringuringi vähem.
Senise eduka kümne uue pildiga teenuse põhikäigu 22 brauseripäringu arv ei
muutu. See ei ole kõigi taastamis- või tõrkekatsete üldine päringute arv.
Tegelik sekundites ajavõit tuleb mõõta paigaldatud versioonil; kohalik
funktsionaalne test seda ei tõenda.

Etapisiltide komplekt säilib. Varem sisaldas `web_read` täieliku lugemise ja
räsi kõrval ka eraldi verified-RPC-d. Uuel teenuseteel kuulub see kirjendus
ühise RPC-na `web_finalize` sisse. Seetõttu ei võrrelda eri versioonide
üksikut `web_read` rida kiiruseparanduse tõendina. Võrdluseks kasutatakse
kogukestust ja piltide kinnitamise terviketappi. Kattuvaid ridu ei liideta.

## Paigaldus ja tõendi piir

Pakett lähtub täpsest vastu võetud `cf2f72b` puust ja Maci raportist. Enne
Maci kirjutusi kontrollitakse haru, HEAD-i, tööpuud, indexit, kogu lähtepuud,
remote'i ning olemasolevaid sõltuvusi. Kasutaja muudatusi ei kirjutata üle.

Andmebaasi uus funktsioon vajab enne kasutava rakenduse commit/push'i
andmebaasieelkontrolli, kaitstud rakendust ja eraldi järel-lugemist. Seniste
sõltuvuste teadmata definitsioon või õiguste erinevus peatab muudatuse enne
kirjutust. Algse eelkontrolli metaandmete räsi on ka muutmise tehingu enda
eeltingimus; vahepealne lepingumuutus ei tohi jääda ainult järelkontrolli hooleks.
Andmebaasi rakendus on lisav; varasema töövormi SQL-i ei korrata.
PostgREST-i skeemivahemälu uuendus teatatakse samas tehingus.

Rakenduse lokaalsed katsed kasutavad tegelikku jagatud protsessorit koos
sünteetiliste HTTP-, Storage'i ja native-töötluse piiridega. Eraldi kohalik
PostgreSQL-i katse kontrollib uut tehingut säilitatud funktsioonide,
päästikute ja rollidega. See ei ole kasutaja pilvekatse. Täpsed läbitud
kontrollid ja paigalduspiir märgitakse seisukirjes ning paketi tõendites.

Pärast Maci raporti ja sama uue commit'i Ready / Production kinnitamist
kontrollitakse üks kümne pildiga teenuse avaldamine, piltide järjekord ning
järgmise vormi avanemine. Ajaraport salvestatakse enne järgmise teenuse
lisamist või lehe taaslaadimist. Varem vastu võetud tavakuulutuse ja
töökuulutuse kogu katseseeriat see muudatus ei nõua.
