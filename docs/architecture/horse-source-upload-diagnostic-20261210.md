# Hobusekuulutuse SOURCE-saatmise ja taastamisvaate tõrge

Seis 10.12.2026; lähtekood main `46a5e53a4d56ce2026c765319263c3a54200f593`.
Rakendust pole selles sammus muudetud ega avaldatud. Järgmine tegevus on
`docs/continuity/HOSTED_PORTAL.md` ainult lugemise käsk.

## Kinnitatud katkekoht ja teadmata põhjus

Arvuti algses katses valmisid enne avaldamist kaks fotot. Avaldamiskatse
4,434 sekundist kulus ühele SOURCE PUT-ile 0,5344 sekundit. Ajatabelis on
prepare ja image-prepare, kuid puuduvad image-verify, WEB-töötlus ning publish.
Maci „hobutest” säilis piltideta serverimustandina. Telefonis Jaani poe alt
jätkamine mõõtis image-verify ja status, uusi ettevalmistusi/saatmisi ei olnud.
Kaks identiteeti ei tähenda sama avaldamispäevikut.

Tegelik ahel on useHorsePublication → HorsePublicationSession.complete →
completePublicationImage → publicationJourneyClient.putPublicationPart.
Viimane nõuab ühelt allkirjastatud SOURCE PUT-ilt HTTP 200 tulemust. Praegune
kood eemaldab vastuse keha ja teisendab veavastused üldiseks outcome_unknown
olekuks. Seetõttu ei saa piltide ajamõõtmisest taastada täpset HTTP staatust
või keeldumise põhjust. 0,5344 s ei vasta 120 s ootepiirile.

Päeviku dispatched-kirje salvestatakse enne saatmist. Jätkamine kontrollib
image-verify kaudu olemasolevat osa ning ei korda sama osa saatmist pimesi.
Puuduv osa võib seetõttu jääda kinnitamata. Pildi seos hobuse galeriis valmib
avaldamisel: piltideta mustand ei tõenda üksi, kas osa jõudis teenusesse.

Avaldamise kasutatav saatja ja allkirjastaja on 72cc75c–46a5e53 võrdluses
muutumata. 04bf9e0 piiras kolme public-tabeli haldusõigusi, mitte pildi
saateõigusi. Asukoha ümbris läbis prepare-etapi. Neist faktidest ei järeldu
konkreetne RLS-, CORS-, JWT- või allkirjaviga; neid ei nimetata kinnitatud põhjuseks.

Kasutamata issuePrivateUpload/uploadPrivateListingSource/supabaseUploadBroker
tee muutmine ei paranda seda tegelikku saatmisahelat.

## Eraldi kinnitatud taastamisvaate viga

ListingCreateIdentityForm.tsx kuvab horseLocked korral taastatud hobusepaneeli
sõltumata redigeeritava mustandi contentType'ist. Vormi fieldset arvestab sama
lukku aga ainult horseMode korral, ning OrdinaryPublicationAction vajab ainult
!horseMode. Värske createListingCreateDraft alustab contentType=listing.
useHorsePublication taastab vana hobusepäeviku eraldi. Tulemusena saavad
horse phase=resume ning ordinary phase=editing olla korraga nähtavad.

Kuvatõmmised 10.25–10.26 ja 10.41 näitavad ülemises hobusetoimingus hobutest,
Tarbja ning 2 foto kirjeldust. Alumine tühi tavakuulutuse vorm kuvab profiilist
Türi linna. See ei ole tõend hobuse Tarbja asukoha ülekirjutamisest. „Vaata
toimingu andmeid” avab sisestatud sisu, mitte diagnostilist veakoodi.

Kitsas kavandatud parandus: taastatud hobusesessioon omab kogu loomise tööala.
Üks keskne luba juhib uue vormi nähtavust/keelamist, ordinary tegevusi ja
pildisisendit, asukoha/valuuta eeltäidet ning fotode ettevalmistust. Esimese
päevikukontrolli ajal uut redigeeritavat vormi ei avata. Ülaosa kirjeldab
pooleli hobusetoimingut. Päevikut ei kopeerita teise redigeeritavasse mustandisse
ega muudeta automaatselt contentType'i: olemasolev ordinary-mustand peab säilima.
Senine kaitstud reset vabastab uue vormi alles kinnitatud lõppoleku järel.

Senine horse-publication-timing-fixture sunnib draft.contentType=horse_offer;
horse-create-next-listing test tühjendab vaid teksti ja failid. Päris värske
contentType=listing mount jäi katmata. Vajalik regressioonitest: olemasolev
hobusepäevik + päris värske default-mustand + viibitatud status; ordinary
vorm/avaldamine pole saadaval; Jätka kasutab sama hobuse katset ega tee uut PUT-i.
Lisaks tuleb kontrollida päevikuta mount'i ning ainult kontrollitud reset'i
järel uue vormi avanemist, säilitades teise ordinary-mustandi ja uuema päeviku.

Seda rakendusparandust ega UI regressioonitesti pole veel tehtud. Esmalt loetakse
SOURCE-tõrke teenusepoolne tõend, et järgmine muudatus lahendaks avaldamise
tegeliku takistuse ja arusaamatu taastamisvaate ühe põhjendatud sammuna.

## Lugemiskontroll ja privaatsus

Uus eraldi pakett kontrollib main/HEAD/tree/clean tracked worktree/index,
kinnitatud remote'i, üheksat lähtefaili ning Supabase'i projektiseost.
See kasutab varasema kontrollitud Maci diagnostika muutumatut Keychain-moodulit
ainult piiratud töötajas. Üks DB-päring on räsiga seotud BEGIN READ ONLY /
ROLLBACK tehing, piiratud ajavahemikule 07:00–09:00 UTC ja kuni 20 samal ajal
loodud mitteavaldatud hobusekatsele. Ainult leitud katsete SOURCE PUT/OPTIONS
sündmustest küsitakse üks Management API logs GET, kuni 100 rida.

Raporti lubatud skeem sisaldab katse- ja pesatunnuseid, staatuseid, suurusi,
loendureid, kataloogi sõrmejälgi ja piiratud veakoodiliigitust. Kuulutuse tekst,
pildid, konto/identiteedi ID-d, IP-d, täielikud URL-id, allkirjad ning tokenid
jäävad raportist välja. HTTP-veavastuste vaba teksti ei ekspordita. Korduspäringut,
üleslaadimist, õiguste laiendamist ega rakenduse/Storage'i/Giti muutmist ei tehta.

Põhiveergude sobimatuse korral antakse partial/attempt_selection_unavailable,
mitte kinnitatud nulltulemus. SOURCE metaandmete sobimatuse korral säilib
võimalus põhivalikust saadud katsete logisid lugeda, tulemus jääb partial.
DB-tõend salvestub enne logiküsimist ning säilib viimase keeldumisel.

Praegune seansi aegumine/aktiivse identiteedi vastavus ei tõenda nurjumise hetke
seisu. Storage'i osakirje size=0 pole tühja pildi tõend. HTTP 403 ega AccessDenied
pole üksi RLS-i tõend. Tühi logitulemus ei tõenda puuduvat saatmist, sest
ajavahemik, säilitus või väljade täitumine võivad piirata tõendit.

Kohalikud 77 kontrolli, nende sünteetiline ulatus ja runtime'i piirid on
väljastatud ZIP-i proof-kaustas ning paketi JSON-tõendis. SQL-fixture kasutab
PGlite 0.3.14 / PG17.5 ainult lokaalse current_database() kohandusega; muutumatu
production-SQL keeld testitakse eraldi. Management API HTTP-ümbris vajab
päris Maci jooksu. Rakenduse build'i ei korratud, kuna kood jäi muutmata.

API ametlik alus, kontrollitud 10.12.2026:

- https://supabase.com/docs/reference/api/v1-get-project-logs
- https://supabase.com/docs/guides/observability/log-field-reference
- https://supabase.com/docs/guides/observability/advanced-log-filtering
