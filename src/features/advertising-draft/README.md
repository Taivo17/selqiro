# Reklaami mustand ja eelvaade

22.12.2026 · konto privaatne reklaamimustand, vabatahtlik telefonipilt ja mõlema kujunduse pildi sobitamine.

`/v2/my-area/advertising` avaneb Minu ala reklaamikaardilt ja külgmenüüst.
Vaade kasutab olemasolevat kontrollitud kontot ning aktiivset omanikku.
Lisaprofiili ega uut rahakotti ei looda.

## Sisu ja näitamise koht

- Reklaamija nimi, pealkiri, lühitekst, HTTPS-sihtlink ja põhipilt või logo.
  Telefonile saab soovi korral lisada eraldi pildi. Kui seda ei ole, kasutatakse
  telefonis põhipilti. Valik töötab nii valmis bänneri kui ka pildi ja tekstiga kaardi puhul.
- Näitamise leht: kuulutused, teenused või töö. Reklaami teema ei pea selle
  lehe tavapakkumiste liigiga kattuma.
- Sihtriik ja ulatus: kogu riik või valitud linna/asula keskpunktist
  kuni 10, 25 või 50 km. Valik tuleb asukohaotsingu soovitusest.
- Uus mustand pakub valmis reklaampildi bännerit; senine pildi ja tekstiga
  kaart jääb eraldi kujunduseks. Vanad mustandid avanevad senise kaardina.
- Bänneri arvutivaade on 5 : 1 ja telefonivaade 2 : 1. Mõlemad alustavad
  tervikpildi kuvamisega. Teadlik ala täitmine lubab eraldi paigutamist,
  lohistamist ning suurendust; ettevalmistatud teksti loetavust peab kontrollima.
- Kujundusel „Pilt ja tekst” saab samuti sobitada arvuti- ja telefonipildi
  eraldi. Arvuti pildiala on 1 : 1, telefoni oma 2 : 1. Tööriist ja eelvaated
  kasutavad samu suhteid ka kitsas aknas. „Kogu pilt” säilitab terve pildi;
  „Täida raam” võimaldab nihutada ja suurendada. Valikute rakendamise järel
  tuleb mustand salvestada ning muudetud versioon uuesti kontrolli saata.
- Eelvaade näitab normaliseeritud sihtdomeeni. Näidis ei ava sihtlinki ega
  mõõda klikke. Reklaamija nimi ja märgis jäävad bänneripildist väljapoole.
- Valmis reklaampilt kannab kogu nähtavat reklaamteksti nii arvutis kui ka
  telefonis. Pildi all pole lisapealkirja ega kirjeldust; lühike pildikirjeldus
  on ainult ekraanilugejale. Kirjelduse vormiväli ja nähtav reklaamtekst on
  kujundusel „Pilt ja tekst”. Valiku vahetamine ei kustuta salvestatud teksti.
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
Salvestatud teksti ja privaatseid pilte saab samale kontole sisse logides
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

Uus klient saadab alati `mobilePhotoId` väärtuse: pildi ID või `null`, kui
telefonis kasutatakse põhipilti. Sisemises `EditableDraftData.photos` loendis
on põhipilt kohal 0 ja vabatahtlik telefonipilt kohal 1. Varasem ühe pildiga
mustand avaneb muutmata kujul. Kadunud salvestusvastuse kinnitamine kontrollib
ka mõlema pildi ID-d; teise pildi viga ei saa kinnitada osalist salvestust.

## Varasem brauserimustand

Vana IndexedDB andmebaas `selqiro-advertising-drafts-v1` ja nimeruum
`advertising-create` jäävad alles. Vaade pakub varasema mustandi toomist
vormi. See on kasutaja teadlik tegevus, jätab brauserikoopia alles ja märgib
vormi salvestamata olekusse. Kontole kirjutatakse alles nupuga „Salvesta
mustand“ ning olemasoleva serverirevisjoni kontrolliga.

V1 tekstiformaadis on ulatus kogu varasem sihtriik. V1 ja V2 taastatakse
senise kaardina. V3 salvestab üheksast tekstiväljast eraldi `presentation`
objekti, mis sisaldab kujundust ja arvuti/telefoni paigutust. Vigast lepingut
ei parandata vaikimisi. Puuduvat kohalikku ala ei oletata. Teiste kuulutuse-, teenuse- ega töömustri
andmebaase ei muudeta. Brauserikoopia leidmine eeldab sama brauserit ja
veebiaadressi, kus see varem salvestati.

## Privaatsed pildid ja sihtlink

Põhipildiks ja vabatahtlikuks telefonipildiks saab valida kuni 25 MB JPG-, PNG-
või WebP-faili. Brauser valmistab kummagi saatmiseks
kuni 2 MiB pildi, säilitades logo läbipaistvuse. Server valideerib faili ise
ning talletab puhastatud WebP privaatsesse meediasse. Pildi saatmise tulemus
on seotud omaniku, mustandi, pildi ID ja lähtefaili kontrollsummaga.
Kadunud saatmisvastust kinnitatakse lugemisega, mitte pildi pimesi saatmisega.

Serveripilt loetakse autentitud päringuga, mis on seotud mustandi kehtiva
revisjoniga. Klient kontrollib baitide hulka ja serveri kirjeldatud
kontrollsummat ning loob eelvaateks ajutise kohaliku object URL-i. Avalikku
pildi aadressi ei väljastata. Object URL tühistatakse asendamisel ja lahkumisel.

Paigutus kasutab jagatud `coverFit` geomeetriat ja jääb algse normaliseeritud
pildi suhtes mittedestruktiivseks. Rakenda muudab kohalikku mustandit; kontole
kirjutab Salvesta mustand. Põhipildi vahetamine lähtestab arvutipaigutuse
ja ühise pildi korral ka telefonipaigutuse. Eraldi telefonipildi vahetamine
või eemaldamine lähtestab ainult telefonipaigutuse; põhipildi vahetamine
jätab eraldi telefonipildi ja selle paigutuse alles. Põhipildi eemaldamisel
küsitakse mõlema pildi eemaldamise kinnitust, kui telefonipilt on lisatud.
Kujunduse vahetamine säilitab mõlemad pildid. Sama pildi teadlik salvestuse
korduskatse säilitab paigutuse ja uuendab ainult ebaõnnestunud pildi ID-d.
Ühe pildi kasutamisel
võib telefonis jääda vaba ruumi; ala täitmine võib pildi servad ära lõigata.
Täpsustus: [bänneri kujundusleping](../../../docs/architecture/advertising-banner-20261220.md).

Sihtlinki kontrollitakse ainult vormingu järgi. Aktsepteeritakse avaliku
domeeninimega HTTPS-aadressi; kohalikud aadressid, IP-aadressid, kasutajainfo
ja muud skeemid ei sobi. See ei kinnita saidi usaldusväärsust. Sihtlehte ei
laadita, ümbersuunamisi ei järgita ega OG-andmeid küsita.

## Selle etapi piir

Mustand ei ole reklaamitellimus, hinnapakkumine ega avaldatud reklaam.
Perioode, reklaamihindu, makset, Energy kulu ega kampaaniaõigust see moodul
ei loo. Avalikule otsingule reklaamipäringuid ega ajastatud vahetumist ei lisandu.
Sihtlingi turvakontroll vajab eraldi serveriühendust. Olemasolev AI abi
analüüsib kontrolli saadetud versiooni põhipilti ja võimalikku telefonipilti.
Valmis bänneri puhul saab AI ka mõlema vaate paigutused; pildi ja tekstiga
kaardi puhul ainult algpildid. Kaardi tegelikke lõikeid kontrollib inimene
arvuti- ja telefonieelvaates.
Valitud telefonipildi laadimise viga ei asendata varjatult põhipildiga.
Haldur saab sisu heaks kiita alles siis, kui kõik valitud pildid on eraldi
laaditud, kontrollitud ja brauseris dekodeeritavad.

Tervikliku salvestatud versiooni saab saata käsitsi sisukontrolli. Omaniku
olek ja halduri põhjendus on samal lehel; muudatus nõuab uut kontrolli.
Teostus: `src/features/advertising-review/` ja
[ülevaatuse leping](../../../docs/architecture/advertising-review-20261220.md).
Sisuline heakskiit ei ole sihtlingi turvakinnitus ega avaldamisluba.
Järgnevad väliste kontrollide ühendused, hinnapakkumine/saadavus, Energy
arvestus ja avalik reklaamikoht.
Avaldamine peab järgima [reklaami sisureegleid](../../../docs/architecture/advertising-safety-policy-20261220.md).

Kontrollid: `tests/advertising-draft/`; brauserikatse eeldused ja tõendi piir
on selle kausta README-s. Tegelik Auth, Maci paigaldus ja Productioni UI
kinnitatakse eraldi.

Kaardi sobitamise leping ja varasemate salvestatud paigutuste ühilduvus:
[pildi ja tekstiga reklaami sobitamine](../../../docs/architecture/advertising-card-image-fit-20261222.md).
