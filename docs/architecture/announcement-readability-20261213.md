# Teadete loetavus ja foto edenemine

13.12.2026 Europe/Tallinn. Alus on vastu võetud `3b8b444`:
Maci lõpetatud jätkamisraport, GitHubi main ja kasutaja Ready / Production
kuvatõmmis kattuvad. Kasutaja kinnitas teadete ning pisipildist galerii avamist.
Vastuvõtt: `docs/continuity/announcement-presentation-accepted-20261213.json`.

## Kasutaja leitud puudused

Töö sinine ja teadete lilla taust olid liiga lähedased. Pikk teade täitis
suure osa lehest. Foto juures kuvati kinnitamata tulemuse hoiatust juba
üleslaadimise ajal, kuigi fotod salvestusid ja teade ilmus.

## Ühine soe roosakas tunnusvärv

`src/shared/marketplace/announcementTheme.ts` kasutab teadetel `rose-*`
paletti: hele roosakas taust, valged sisukaardid ja tume põhitegevus.
Sama allikas määrab Värske info, Minu ala teadete, lisamisnupu, märgise,
linkide ja fookuse värvi. Töö sinine ning teiste pakkumiste teemad säilivad.
Värv tähistab sisuliiki; puudub uus pakkumiste liik või andmeolek.

## Pika teate avamine

Avalik kaart kasutab väikest `AnnouncementText` komponenti. Puhas
`announcementTextPreview` abiline valib algusest kuni 350 Unicode'i
koodipunkti või viis tekstis olevat rida ning võimalusel lõpetab sõnapiiril.
See on sisupõhine piir, mitte viie visuaalselt murtud rea lubadus.
Nii jäävad serveri ja kliendi algvaated võrdseks ning laiuse mõõtmiseks
ei lisata renderdusejärgset olekuvahetust.

Pikemal teatel on „Näita kogu teksti”; avatud teatel „Näita vähem”.
Lühike tekst säilib algsel kujul ja nuppu ei näita. Avatud tekst vastab
täpselt salvestatud tekstile koos reavahetustega. `useAnnouncementText`
hoiab avatud olekut eraldi kaardi ning täpse teksti kohta. Uus kaardi ID
või muutunud tekst ei päri vana avatud olekut.

Nupp on tavaline `type=button`, minimaalse 44 px kõrgusega, nähtava
fookusega ning `aria-expanded`/unikaalse `aria-controls` seosega. Tekst
murdub ka pika URL-i korral. Pisipildid ja senine galerii jäävad teksti
alla. Avamine ei tee võrgupäringut ega muuda salvestatud sisu.

## Foto edenemisteate põhjus ja parandus

`AnnouncementEditorSession` määrab foto `unknown` olekusse enne
üleslaadimispäringu saatmist. See takistab kinnitamata kirjutuse kordamist.
Senine komponent tõlgendas seda kohe `photoUnknown` hoiatusena, kuigi
seansi faas oli alles `uploading`.

`photoStatusMessage` ja `AnnouncementPhotoStatus` eristavad nüüd:

| Foto olek ja faas | Nähtav tekst |
| --- | --- |
| `ready`, mis tahes faas | Pilt on valmis |
| `local`, mis tahes faas | Uus pilt |
| `unknown` + `uploading` | Laadin pilti üles… |
| `unknown` + `checking` | Kontrollin pilti… |
| Muu kinnitamata tulemus | Senine hoiatus ja käsitsi kontrollimise nõue |

Üleslaadimise, omandiõiguse, kirjutusluku, lõpliku salvestamise ja
taastamise loogika ei muutu. Tegelikku ebaselget tulemust ei peideta,
fotot ei saadeta automaatselt teist korda ning edukat salvestust ei
järeldata ainult edenemisolekust.

## Kontroll ja paigaldus

78 sihitud rakenduse kontrolli, kümne TS/TSX faili ESLint, TypeScript ja
värske Next.js 16.4.6 build läbisid. Kontrollid hoiavad üleslaadimis- ja
kontrollpäringuid ootel ning katavad nii eduka tulemuse kui ka tegeliku
vea ilma korduskirjutuseta. Uue paigaldaja 23 kontrollrühma ning päris
build'i sõltuvuslinkide lugemiskontroll läbisid.

Brauserikatse ei käivitunud puuduva Chromiumi binaari tõttu; brauseri
allalaadimine tagastas HTTP 403. Komponendikatse ei tõenda Safari või
füüsilise telefoni kasutust. Täpne tõend:
`docs/continuity/proofs/announcement-readability-20261213/verification.json`.

Uus `scripts/releases/announcement_readability` pakett seob ühe uue
commit'i otse `3b8b444` alusega. Eraldi päevik, täpne Git/sisendkontroll,
78 testi, genereeritud üleandmine ja üks värske build eelnevad push'ile.
Next.js-i sõltuvuslinkide kontroll kasutab eelmisel edukal jätkamisel
kinnitatud algoritmi. SQL-i ega Storage'i selles väljalaskes ei muudeta.
Väljastatud varasemad pakid ja päevikud jäävad puutumata.
