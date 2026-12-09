# Ajalooline esimene jätk; uus praegune seis

See allolev dokument säilitab esimese jätku kavatsuse. Uus kinnitatud
21:05 vaatlus ja kehtiv parandus on `discovery-location-warn-recovery-20261209.md`;
käivitamiskäsk on `../continuity/HOSTED_PORTAL.md`.

---

# Asukohaotsingu paigalduse jätk — 09.12.2026

## Kinnitatud STOP

Kasutaja 20:02 jooks paigaldas 111 lähtefaili, läbis 155 TAP-kontrolli,
üleandmise ja Next 16.4.6 build’i. Kaks eraldi ainult lugemise päringut
kinnitasid sama täpse algse kataloogi. Järgnes üks SQL-rakendamise katse.
See sai täieliku HTTP 400 vastuse koos P0001
`discovery_location_release_target_inventory_changed` teatega.
Sõltumatu järelkontroll sai
`discovery_location_release_partial_installation` teate. Commit/push puudub.

Viimane täielik lähte- ja indexikontroll toimus pärast rakenduskatse viga
ning enne järelkontrolli. Vana raport ei sisalda järelkontrollijärgset
õnnestunud lähtekontrolli ega kinnitatud andmebaasitulemust. Selle
partial_installation haru käivitub ka siis, kui paigaldustabel puudub
pärast täielikku tagasipööramist. Seega ei nimetata teadet püsiva osalise
paigalduse tõendiks ega kuulutata tagasipööramist tõendatuks enne uut lugemist.

## Keskkonnakontrolli parandus

Algne lõppkontroll nõudis cube laiendi omanikuks postgres-rolli.
Supabase dokumenteerib laiendite loomise delegeerimist oma haldusrollile;
supautils kasutab selleks kontrollitud seadistust. Raport ei ütle,
milline lõppkontrolli atribuut erines. Delegeeritud omanik on põhjendatud
hüpotees, mitte juba loetud tootmisseadistus.

Parandus tuletab ühe eeldatava laiendi looja registreeritud seadistusest,
seob selle kontrollitud konteksti eel-, rakendus- ja järelkontrolliga ning
säilitab funktsioonide sisu, omanikud, privaatsed skeemid, õigused, kogu
varasema kataloogi ja kõik muud sihtobjektide kontrollid. Üldist
postgres-või-supabase_admin lubamist ega kontrolli vahelejätmist ei lisata.
Tundmatu, vastuoluline või muutunud kontekst peatab enne uut SQL-rakendust.
Teenusepakkuja rolle, liikmesusi ega vaikeõigusi ei muudeta.

Allikad:
- [Supabase: laiendite omanikud ja vaikeõigused](https://supabase.com/kb/troubleshooting/cant-change-the-default-privileges-of-supabase_admin-in-the-public-schema-448af9)
- [Supautils: Privileged Role, Privileged Extensions ja seadistus](https://github.com/supabase/supautils)

## Ühekordse rakendamise piir

Algne pakett, kasutatud rakendusmarker ja unknown-seisus päevik jäävad
muutmata. Jätk võtab nende lugemiseks lukustatud tõendipiiri ning kontrollib
värskelt täpset lähtepuud, indexit, remote’i, sõltuvusi ja varasemaid tõendeid.
Uus ainult lugemise päring peab kinnitama algse täpse kataloogi ja sihtskeemide,
laiendi ning paigaldustabeli puudumise. See on vana katse eraldi algseisu
kinnitus, mitte vana kavatsuse taasesitus.

Ainult selle tõendi järel võib parandatud ja uue sõrmejäljega väljalase
luua ühe uue püsiva rakenduskavatsuse. Uue katse tulemust kontrollitakse
eraldi SQL-lugemisega enne avaldamist. Ebaselge tulemus ei vabasta uut
kavatsust kordamiseks. Kataloogi või seadistuse kõrvalekalle peatab.

## Testide ja build’i säilitamine

Rakenduse TypeScript/React failid ja SQL-i otsingumoodulid jäävad muutmata.
Vana 155 kontrolli tulemus säilib oma algse manifesti juures: 150 rakenduse
kontrolli ning viis vana SQL-lepingu kontrolli. Vana SQL-lepingu kontrollide
tulemust ei kasutata uue lepingu tõendina. Parandatud lepingu värsked
kontrollid on eraldi etapp; vana 150 rakenduse kontrolli ei taasesitata.

Build’i võib säilitada ainult siis, kui kõik rakenduse ja sõltuvuste sisendid,
vana täielik build-logi ning 73 salvestatud artefaktiräsi vastavad täpselt.
SQL-paigaldusfailide, testide ja dokumentatsiooni lubatud erinevused
seotakse manifestidega eraldi. Üleandmisdokumentide kooskõla kontrollitakse
pärast parandatud dokumentide paigaldamist uuesti. Tundmatud failierinevused
ei ole tõendi taaskasutuse erand.

Kohalik sünteetiline laiendi- ja jätkamiskatse ei kinnita tegelikku hosted
supautils-seadistust, Verceli avaldamist ega päris kasutajaliidest. Need
vajavad uut jätkuraportit ja vastava commit’i kasutuskontrolli.
