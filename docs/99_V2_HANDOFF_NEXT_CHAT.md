# Selqiro — reklaami vabatahtlik telefonipilt

## Seis 21.12.2026

Paigaldatud alus on `170733a13a095105e0bdb7d586971a7bfe875b70`.
AI-abi senine paigaldus ja kasutaja testid on kinnitatud: eestikeelne
analüüs, heakskiit ilma põhjenduseta, soomekeelne reklaam ja eestikeelse
paranduspõhjenduse soome tõlge. Kasutaja testis ka teksti ja pildi vastuolu,
telefonis kärbitud sisu ning arvutis väikseks jäävat teksti.

Kasutaja valis järgmise sammuna vabatahtliku telefonipildi: reklaami lisamine
peab jääma lihtsaks ning eraldi kujundusredaktorit pole vaja.

Uue kandidaadi tööharuks on kavandatud `work/reklaami-telefonipilt-20261221`,
otse paigaldatud alusversioonist. Täpne commit ja puu seotakse paigalduspaki manifestis.
Kandidaadi olemasolu tööharus ei kinnita Maci või Productioni paigaldust.

## Loe esmalt

1. `docs/continuity/CURRENT_STATE.json` — kehtiv seis ja kasutaja otsused.
2. `docs/architecture/advertising-mobile-image-20261221.md` — muudatuse ulatus.
3. `docs/continuity/proofs/advertising-mobile-image-20261221/verification.json` — kohalikud kontrollid ja nende piirid.
4. Reklaamimustandi, ülevaatuse ja AI serveri README-d ning uue SQL-väljalaske README.
5. `docs/03_AI_RULES.md` ja `docs/00_PROJECT_DNA.md` — arenduspõhimõtted.

## Käitumine

- Üks reklaam: sama tekst, reklaamija, sihtlink, näitamise valikud ja ülevaatus.
- Põhipildi all on „Telefonipilt · vabatahtlik”. Ilma selleta kasutatakse telefonis põhipilti.
- Arvuti raam on 5:1 ja telefoni raam 2:1. Telefonipilt tuleb kujundada sellele raamile; pildile kirjutatud teksti automaatselt ümber ei paigutata.
- Põhipildi asendamine jätab eraldi telefonipildi ning selle paigutuse alles.
- Telefonipildi eemaldamine taastab põhipildi kasutamise. Mõlema pildi eemaldamine nõuab selget kinnitust.
- „Valmis reklaampilt” ja „Pilt ja tekst” säilitavad mõlemad pildid. Valmis bänneri alla ei lisata uut nähtavat pealkirja ega kirjeldust.
- Mõlemad pildid salvestatakse privaatse mustandiga. Valitud, kuid laadimata telefonipilt ei asendu vaikimisi põhipildiga.
- Ülevaataja otsus ootab kõigi valitud piltide kontrollitud laadimist. Mõlema pildi ja paigutuse muudatused vajavad uut ülevaatust.
- AI saab algpildi(d); valmis bänneri korral ka õigest lähtepildist tehtud arvuti- ja telefonivaate. Hinnang on abistav.

## Paigaldus

Uus pakk on `selqiro-reklaami-telefonipilt-20261221.zip`. Pärast Downloads-kausta
lahtipakkimist käivitab kasutaja tavalises Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-reklaami-telefonipilt-20261221/uuenda.py" --publish
```

Paigaldaja kasutab aktsepteeritud käivitusloogikat. Ta kontrollib puhast
main-haru ja täpset kandidaati, käivitab seotud testid ning värske build'i,
rakendab ühe piiratud SQL-tehingu, kinnitab tulemuse eraldi lugemisega ja
alles siis saadab sama commit'i main'i. Uus SQL peab eelnema kliendi
Productioni paigaldusele: vana server ei aktsepteeri uut välja.

Uus SQL-väljalase lisab ühe valikulise pildiseose ning täiendab olemasolevaid
salvestamise, meedia, koristuse ja ülevaatuse funktsioone. Varasemate ühe
pildiga reklaamide JSON-kuju, ülevaatuse räsi ja otsused säilivad. Vana kliendi
puuduv telefonipildi väli säilitab olemasoleva seose; uus klient saadab alati
ID või eemaldamiseks `null`.

API-võtmeid ega Verceli keskkonnamuutujaid pole vaja muuta. Sisu heakskiit
ei ava reklaami avalikku näitamist ega alusta tasulist perioodi.

## Vastuvõtt pärast paigaldust

Esmalt loe Terminali `SAADA SEE FAIL:` real nimetatud täpne raport. Seejärel
kinnita sama commit Vercelis Ready / Production. Testi päris portaalis:

1. Ühe pildiga vana mustand taastub ja näitab mõlemat eelvaadet.
2. Eraldi telefonipilt salvestub ning taastub teises seadmes koos õige paigutusega.
3. Haldur näeb sama salvestatud versiooni mõlemat pilti.
4. Telefonipildi eemaldamine taastab põhipildi ning nõuab muudetud versioonile uut kontrolli.

Kohalikud brauseri-, andmebaasi- ja AI testid kasutavad sünteetilisi pilte,
kontosid ja teenuseasendusi. Need ei asenda Maci paigalduse ega päris
Productioni kasutuse tõendeid. Valmis pakid ja päevikud säilivad. Ebaselget
kirjutust ei korrata automaatselt; seisu kinnitatakse eraldi lugemisega.
