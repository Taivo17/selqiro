# Reklaamide vahetumine ja nähtavuse õiglane jaotus

20.12.2026 · Europe/Tallinn · tootesoovitus, mitte paigaldatud reklaamimootor.

## Staatus ja ulatus

Kasutaja küsis ajastatud vahetumise kohta, et ainult lehevahetusel valitav
reklaam ei jätaks osa kampaaniaid tähelepanuta. Soovitus ühendab õiglase
esimese reklaami valiku ja rahuliku ajastatud vahetuse. **15 sekundit on
soovitus, mitte kasutaja kinnitatud arv ega standardi nõue.**

See puudutab eraldi märgistatud tasulist reklaamipinda (`top_ad`).
Esiletõstetud pakkumiste rida (`featured`) jääb kasutaja juhitavaks:
loomulik külgkerimine ning senised valikulised nooled/klaviatuur säilivad.
Automaatset külgkerimist ei lisata tavalistele pakkumiskaartidele.

Kohaliku reklaami kuni 50 km raadiuse ülempiir on kasutaja kinnitatud;
väiksemad astmed, hinnad, kampaaniamahud ja nähtavusrühmade osakaalud on
eraldi kavandis. Kõik allolevad käitumised vajavad teostust ja kontrolli.

## Millal järgmine reklaam kuvatakse?

Ühes reklaamikohas on korraga üks reklaam. Vahetus toimub soovituslikult
pärast 15 sekundit nõuetele vastavat nähtavalolekut. Näidislävend on
vähemalt pool reklaamialast kasutatavas vaatealas ning nähtav vaheleht;
lävend ei ole kinnitatud müügimõõdik ega tähelepanu tõend.

- Peidetud vahelehes, ekraanilt ära keritud reklaami või avatud katva
  filtripaneeli/modaali korral taimer peatub.
- Tagasitulekul jätkub alles jäänud aeg; peidus möödunud aja eest ei
  vahetata reklaame tagantjärele kiiresti läbi.
- Järgmine pilt ja sisu peavad olema valmis enne asendust; tühi laadimishetk
  ei ole järgmise reklaami nähtavalolek. Laadimise ebaõnnestumine ei tekita
  nähtavussündmust. Uue sihi olek kontrollitakse enne väljastamist.
- Reklaamiala mõõtmed jäävad stabiilseks. Vahetus ei liiguta lehte, fookust
  ega kerimisasendit; ei kasutata vilkumist ega külgsuunalist tõmbamist.
- Ainult ühe sobiva kampaania korral pole vahetustaimerit ega tarbetuid nooli.

Vahelehe nähtavus ja reklaamiala geomeetria on eri kontrollid. Teostuses
arvestatakse Selqiro teadaolevaid katvaid paneele, päist ja telefoni alumist
riba. Kõigi võimalike katmiste või inimese tegeliku pilgu tuvastamist ei
lubata. Senine featured diagnostika ei tõenda uue reklaamimõõtmise valmidust.

## Kasutaja saab vahetumise peatada

Reklaami juures on nähtav **Peata/Jätka** ning eelmise/järgmise reklaami valik.
Juhtimine töötab hiire, puute ja klaviatuuriga; ainult hover-pausist ei piisa.
Nuppude ligipääsetavad nimed lokaliseeritakse ja fookus jääb nähtavaks.

Kursori viimine reklaamialale peatab automaatika. Klaviatuurifookuse sisenemine
peatab vahetumise kuni kasutaja teadliku jätkamiseni. Ka käsitsi Peata-valik
ei kao fookuse, kerimise ega paneeli sulgemisega. Peatamise eelistust tuleb
säilitada sama külastuse navigeerimisel, ilma veebideülese jälgimiseta.

Puute või hiirenupu vajutuse alguses külmutatakse nähtava reklaamiversiooni
identiteet ja siht, et vahetus ei saaks vajutuse ajal avada teist reklaami.
Peatatud või aegunud kampaania puhul blokeeritakse välislink ka siis, kui
vana kaart on veel brauseris. Vahelink seotakse serveri väljastuse ja nähtud
reklaamiversiooniga; uueks muutunud sihti ei asendata vana kaardi kliki all.
Brauser ei saa määrata suvalist edasisuunamise URL-i.

Väiksema liikumise süsteemieelistuse korral soovitame käivitada automaatika
peatatult. Nähtav Jätka-valik võimaldab soovi korral selle lubada.
Ekraanilugejat ei katkestata iga automaatse muutusega; käsitsi liikumisel
antakse sobiv napp olekuteade. Peidetud reklaami lingid ei jää tab-järjekorda.

W3C APG karussellimuster kirjeldab peatamisnuppu, hover-pausi ja püsivat
fookuspausi. WCAG automaatselt uueneva info peatamise nõue ei kao pikema
vahetusintervalliga. Need juhised ei määra Selqiro reklaami täpset sekundiarvu.

## Esimene reklaam ei tohi alati sama olla

Taimer ei paranda olukorda, kus kõik külastajad alustavad kampaaniast A ja
lahkuvad enne B-ni jõudmist. Server jaotab esimese koha sobivate kampaaniate
vahel ning arvestab sama nähtavusrühma seniseid võimalusi ja nähtavalolekut.
Juhuslik valik üksi ei ole väikese liikluse korral piisav jaotusreegel.

Kolme võrdse ja samasse konteksti sobiva kampaania lihtne näide:

| Külastus | Esimene reklaam | Järgmised |
| --- | --- | --- |
| 1 | A | B, C |
| 2 | B | C, A |
| 3 | C | A, B |

Näide selgitab alguskoha jaotust, mitte täpset globaalset külastusjärjestust.
Tegelik valik peab taluma samaaegseid külastajaid ja korduvaid päringuid.
Sama konteksti aktiivne järjekord väldib kohe sama reklaami kordamist, kui
teised sobivad kampaaniad pole veel võimalust saanud.

Esmalt kontrollitakse lehte, valitud riiki/asulat, aega, avaldamisõigust ja
turvaolekut. Seejärel valitakse kokkulepitud jaotusega kohaliku või laia
ulatusega rühm ning selle sobiv kampaania. Paide reklaam ei lähe jaotuse
tasakaalustamiseks Tartu vaatesse. Asukoha/lehe muutus tühistab vana järjekorra.

Kohaliku ning riikliku/ülemaailmse rühma kokkulepitud osakaal säilib.
Võrdsete tingimustega kampaaniaid võrreldakse samas kontekstis; eri linnade
ja eri pakettide absoluutset näitamiste võrdsust ei lubata. Madalama liiklusega
piirkond ei saa taimeriga uusi külastajaid juurde.

## Mõõtmine, piirid ja tõendi tähendus

Eristatakse serveri väljastust, kvalifitseeruvat nähtavalolekut, nähtaval
kogunenud aega, sessioone kampaania kohta ja klikke. Sama kampaania kordus
ühes sessioonis ei muutu uueks inimeseks. Neid näitajaid ei nimetata inimese
tähelepanuks, müügiks ega tõendatud unikaalsete isikute arvuks.

Taimeri tiksumine, renderdamine ja taustavahetus ei loo uut näitamist.
Sündmus on seotud serveri väljastuse ja reklaamiversiooniga; kordussaatmised
ei dubleeri arvestust. Kliendi esitatud kestust piiratakse tegeliku ajavahemiku
ja mõistliku ülempiiriga; robotid ning testliiklus eristatakse koondmõõtmisest.
Mõõtmine ei vaja väliste veebide jälgimist, sõnumite lugemist ega sõrmejälge.

Selline jaotus parandab näitamisvõimaluste õiglust, kuid ei taga, et iga
külastaja näeb kõiki reklaame või et kõik kampaaniad saavad sama tähelepanu.
Kampaaniamahu piirid ja kattuvate sihtalade saadavus jäävad vajalikuks.
Taimer ei ole alus müüa sama publikuga reklaame piiramatus koguses.

Enne avamist tuleb kontrollida tegelikul telefonil/arvutis pausi ja jätkamist,
fookust, tab-vahetust, modaalide katmist, vajutuse ajal vahetumise piiri ning
serveris esimesi ja järgnevaid valikuid koos peatatud/aegunud kampaaniatega.
15 sekundi ettepanekut saab hiljem muuta mõõdetud kasutuskogemuse põhjal;
ostetud nähtavustingimusi ei muudeta tagantjärele vaikimisi.

## Allikad ja seotud plaanid

- [W3C APG karussellimuster](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/).
- [WCAG 2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html).
- [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API).
- [MDN Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API).
- [Kohalik sihtimine ja mahud](advertising-local-targeting-20261220.md).
- [Reklaami hinnad ja ostutingimused](advertising-launch-prices-20261220.md).
- [Sihtlingi kontrollid ja peatamine](advertising-safety-policy-20261220.md).

Rakendust, hinnakataloogi, tellimusi, makseid ega avalikku reklaami ei muudeta.
