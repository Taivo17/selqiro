# V2 profiilide jälgimine — 12.12.2026

## Eesmärk ja piir

Avalikul profiilil saab sisse logitud kasutaja jälgida teist profiili või selle
jälgimise lõpetada. Valik kuulub kasutaja **aktiivsele identiteedile**. Eraisiku
ja ettevõtte profiilid kasutavad sama lepingut, kuid nende jälgimised on eraldi.
Ühe konto enda profiile omavahel jälgida ei saa.

See muudatus teeb jälgimise aluse valmis koos vana ligipääsu sulgemisega.
Piltidega teated ja jälgitavate profiilide Uudised on järgmised eraldi tööd.
Tutvustus jääb tekstipõhiseks; eemaldatud tootenäidiste plokki ei taastata.
Jälgijate arvu, teavituslubadusi ega tühja uudistevoogu kasutajale ei näidata.

## Autentimine ja omand

Klient seob iga olekulugemise ja tegevuse konto, aktiivse identiteedi,
sihtprofiili ja selle seansi ligipääsutõendiga. Konto, identiteedi, profiili,
seansi või nähtavuse muutumisel vana vaade lõpetatakse. Hilinenud vastus ei
tohi uue profiili nuppu muuta.

Server kontrollib iga kutse juures autentitud kontot, oodatud aktiivset
identiteeti, selle kanoonilist omanikku ja saadavust. Ettevõtte omand ei tulene
profiili loomisautori väljast. Sihtprofiil peab olema olemas, avalikult leitav,
aktiivne ning mõlema konto vahel ei tohi olla blokeeringut. Privaatne või
puuduv siht ei anna vastuses selle kohta täiendavaid üksikasju.

Paari juurde salvestatakse mõlema profiili kanooniline omanik. Omandi
muutumine ei aktiveeri vana jälgimist uuele omanikule automaatselt.
Kasutaja uus selgesõnaline tegevus saab paari siduda profiili **praeguse**
omanikuga. Omaniku muutust eelvaate lugemise ja tegevuse vahel eraldi
omandiversiooniga ei lukustata; jälgitav siht on profiili identiteet.
Omandi üleandmise iseteenindust see väljalase ei lisa.

Kui vajalik serverileping puudub või siht pole jälgitav, ei avane näiliselt
töötavat nuppu. Brauseris tehtud kontrollid ei asenda serveri õiguskontrolli.

## Selge soovitud olek ja vastuse kadumine

Kirjutus saadab soovitud oleku, varem loetud revisjoni ja uue juhusliku
revisjoni. See on võrdle-ja-muuda leping: sama paari vahepealne muutus
takistab vana käsu rakendamist. Ka lõpetatud jälgimise paar säilitab revisjoni;
vana hilinenud käsk ei saa kustutatud rea asemele jälgimist uuesti tekitada.

Ühenduse katkemisel kirjutust automaatselt ei korrata. Kasutaja saab
kontrollida tulemust uue lugemisega. Ainult sama katse revisjon ja soovitud
olek kinnitavad selle katse õnnestumist. Kui värske seis erineb, kuvatakse
kontrollitud hetkeseis ilma vale eduteate ja automaatse uue kirjutuseta.

## V1 seoste ja õiguste käsitlus

V2 paariseis paikneb eraldi privaatses tabelis. Vana `store_follows` tabel
ja selle read jäävad alles olemasolevate halduslugejate jaoks. Neid ridu ei
võeta V2-s vaikimisi usaldatud jälgimistena üle: vastu võetud kataloog näitas,
et varasemad õigused ei sidunud konto- ja identiteedivälju usaldusväärselt.
Uus jälgimine saab alguse kasutaja selgesõnalisest, kontrollitud tegevusest.

Samasse tehingusse kuulub nelja vana jälgimisfunktsiooni API-rollide
käivitusõiguste ning vana tabeli aegunud otseõiguste sulgemine. Jagatud
asukoha-, omandi- ja blokeerimisabilisi ei suleta nime või V1 päritolu järgi.
Vana tabeli andmeid ei kustutata ega täideta oletuslikult tagantjärele.

## Väljalaske kontroll

Paigaldus peab enne kirjutamist võrdlema seotud definitsioone, tabelikuju ja
õigusi 12.12 vastu võetud kataloogiga. Erinev lähteseis peatab paigalduse.
Rakenduse lähtekood peab läbima värsked testid ja build'i enne andmebaasietappi.
Andmebaasi muutmisele järgneb eraldi lugemine, mis kontrollib nii uut lepingut
kui ka vanade teede sulgumist. Ebaselge kirjutusvastus lubab taastamisel
ainult kontrolllugemist, mitte sama migratsiooni pimedat kordamist.

Olekulugemine kasutab ühte MVCC-lugemist ja ei võta blokeeringute tabeli
kirjutajaid takistavaid lukke. Mutatsioonide lukkudel on 2 s ooteaeg ning
kliendipäringul 15 s piir. Funktsiooni konfiguratsiooni `statement_timeout`
väljast ei järeldata absoluutset 5 s täitmisaega juba alanud päringule.

Kohaliku fixture'i või tööharu kontroll ei tähenda Production-vastuvõttu.
Täpne kontrollitõend ja paigaldatud commit tuleb järgmises vastuvõtus siduda
Maci raporti, Verceli tulemuse ning alloleva kasutuskatsega.

## Lühike tegeliku portaali vastuvõtt

1. Ava teise konto avalik profiil, vali **Jälgi** ja laadi leht uuesti.
   Nupp peab näitama **Lõpeta jälgimine**. Lõpeta jälgimine ja kontrolli
   sama ka pärast lehe uuesti laadimist.
2. Vaheta enda aktiivset profiili. Teise identiteedi jälgimisvalik peab olema
   eraldi. Tagasi vahetades peab algse profiili valik säilima.
3. Kontrolli sama põhivoogu telefonis. Enda profiilil ja välja logitud vaates
   ei tohi olla töötavat jälgimistegevust.

Katse ei eelda uusi kuulutusi, mustandite kustutamist ega varasemate foto- ja
asukoha vastuvõtukatsete kordamist. Blokeeringu ja katkenud ühenduse
tehnilised kontrollid kuuluvad sihitud automatiseeritud katsetesse; päris
kontoga tehakse neid juurde ainult tuvastatud kõrvalekalde lahendamiseks.
