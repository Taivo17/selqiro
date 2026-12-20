# Reklaami mustand ja eelvaade

20.12.2026 · konto privaatne reklaamimustand.

`/v2/my-area/advertising` avaneb Minu ala reklaamikaardilt ja külgmenüüst.
Vaade kasutab olemasolevat kontrollitud kontot ning aktiivset omanikku.
Lisaprofiili ega uut rahakotti ei looda.

## Sisu ja näitamise koht

- Reklaamija nimi, pealkiri, lühitekst, HTTPS-sihtlink ja üks pilt või logo.
- Näitamise leht: kuulutused, teenused või töö. Reklaami teema ei pea selle
  lehe tavapakkumiste liigiga kattuma.
- Sihtriik ja ulatus: kogu riik või valitud linna/asula keskpunktist
  kuni 10, 25 või 50 km. Valik tuleb asukohaotsingu soovitusest.
- Arvuti- ja telefonieelvaade hoiab kogu pildi nähtaval ning näitab
  normaliseeritud sihtdomeeni. Näidisnupp ei ava sihtlinki ega mõõda klikke.
- Pooliku mustandi võib teadlikult salvestada. Kohalik ulatus ilma kinnitatud
  kohata jääb poolikuks; eelvaate kontroll näitab puuduva valiku.

Sihtkoht talletatakse serveri väljastatud keskpunkti ID-ga. Klient ei saada
sihtala autoriteedina koordinaate ega vabateksti. Server kontrollib sama riigi
linna/asula kanoonilist keskpunkti ning lubatud raadiust. Kogu riigile või
teisele riigile lülitumine eemaldab vana keskpunkti. Tegelik avalik sihtimine
lisandub avaldamise etapis; praegune valik on privaatne kavatsus.

## Salvestamine ja konflikti käsitlus

`AdvertisingDraftSession` kasutab `EditableDraftStore` revisjonilepingut.
Tootmise adapter `createServerAdvertisingDraftStore` kasutab autentitud
omanikupäringuid. Ühel sisemisel omanikul on üks praegune serverimustand.
Salvestatud teksti ja privaatset pilti saab samale kontole sisse logides
jätkata teises seadmes. Salvestamata muudatusi ei nimetata salvestatuks.

Iga kirjutus võrdleb oodatud revisjoni. Kustutamine kirjutab tühistava uue
revisjoni, et hilinenud aken ei saaks vana mustandit taastada. Konflikt hoiab
kohalikud muudatused alles ja nõuab salvestatud versiooni teadlikku laadimist.
Kadunud vastuse järel tehakse ainult tulemuse lugemine: edu saab kinnitada
üksnes sama saadetud revisjoni ja sisu järgi. Kinnitamata tulemus blokeerib
uue kirjutuse kuni kasutaja kontrollib salvestatud versiooni. Automaatset
kirjutuse kordamist ei ole.

`ownerLease` säilitab töö sama konto tavalisel uuestikontrollil. Väljalogimine
ja omanikuvahetus tühistavad konteksti; hilinenud vastused ei ilmu teisele
omanikule. Server kontrollib õigust eraldi iga päringu ja muutmise juures.

## Varasem brauserimustand

Vana IndexedDB andmebaas `selqiro-advertising-drafts-v1` ja nimeruum
`advertising-create` jäävad alles. Vaade pakub varasema mustandi toomist
vormi. See on kasutaja teadlik tegevus, jätab brauserikoopia alles ja märgib
vormi salvestamata olekusse. Kontole kirjutatakse alles nupuga „Salvesta
mustand“ ning olemasoleva serverirevisjoni kontrolliga.

V1 tekstiformaat loetakse kadudeta V2 kujule: ulatus on kogu varasem sihtriik.
Puuduvat kohalikku ala ei oletata. Teiste kuulutuse-, teenuse- ega töömustri
andmebaase ei muudeta. Brauserikoopia leidmine eeldab sama brauserit ja
veebiaadressi, kus see varem salvestati.

## Privaatne pilt ja sihtlink

Valida saab kuni 25 MB JPG-, PNG- või WebP-pildi. Brauser valmistab saatmiseks
kuni 2 MiB pildi, säilitades logo läbipaistvuse. Server valideerib faili ise
ning talletab puhastatud WebP privaatsesse meediasse. Pildi saatmise tulemus
on seotud omaniku, mustandi, pildi ID ja lähtefaili kontrollsummaga.
Kadunud saatmisvastust kinnitatakse lugemisega, mitte pildi pimesi saatmisega.

Serveripilt loetakse autentitud päringuga, mis on seotud mustandi kehtiva
revisjoniga. Klient kontrollib baitide hulka ja serveri kirjeldatud
kontrollsummat ning loob eelvaateks ajutise kohaliku object URL-i. Avalikku
pildi aadressi ei väljastata. Object URL tühistatakse asendamisel ja lahkumisel.

Sihtlinki kontrollitakse ainult vormingu järgi. Aktsepteeritakse avaliku
domeeninimega HTTPS-aadressi; kohalikud aadressid, IP-aadressid, kasutajainfo
ja muud skeemid ei sobi. See ei kinnita saidi usaldusväärsust. Sihtlehte ei
laadita, ümbersuunamisi ei järgita ega OG-andmeid küsita.

## Selle etapi piir

Mustand ei ole reklaamitellimus, hinnapakkumine ega avaldatud reklaam.
Perioode, reklaamihindu, makset, Energy kulu ega kampaaniaõigust see moodul
ei loo. Avalikule otsingule reklaamipäringuid ega ajastatud vahetumist ei lisandu.
Google Web Risk ja sisemine AI-kontroll vajavad eraldi serveriühendust.

Järgmine tervik: külmutatud versiooni ülevaatamine ja sihtlingi kontroll,
seejärel hinnapakkumine/saadavus, Energy arvestus ja avalik reklaamikoht.
Avaldamine peab järgima [reklaami sisureegleid](../../../docs/architecture/advertising-safety-policy-20261220.md).

Kontrollid: `tests/advertising-draft/`; brauserikatse eeldused ja tõendi piir
on selle kausta README-s. Tegelik Auth, Maci paigaldus ja Productioni UI
kinnitatakse eraldi.
