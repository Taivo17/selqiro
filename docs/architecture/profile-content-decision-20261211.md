# Profiili sisu — kasutaja otsus 11.12.2026

Kasutaja kinnitas pärast tutvustuse päris profiilil nägemist:

> jätame tutvustuse tekstipõhise, värske info teeme piltidega ja loobume tootenäidiste plokist

See otsus täpsustab `PRODUCT_WORK_QUEUE.md` kolmandat etappi. Tutvustuse
väljalase `9d893f0` on paigaldatud ning selle nähtavus eraldi vastu võetud.

## Sisude ülesanded

| Sisu | Ülesanne | Pildid |
| --- | --- | --- |
| Tutvustus | Püsiv ja valikuline kirjeldus inimesest või ettevõttest ning tema tegevusest. | Tutvustuse tekstivälja juurde galeriid ei lisata. Profiilipilt ja kaanepilt täidavad visuaalse identiteedi ülesannet. |
| Kuulutused, teenused ja tööpakkumised | Konkreetsed pakkumised koos vastava liigi andmete ja tingimustega. | Senised pakkumise fotod. |
| Teated | Värske info, tegevuse uudised, saabunud kaup või piltidega tehtud töö tutvustus. | Tekst ja fotod; avaldamine arendatakse eraldi etapis. |

Teated on uusim ees ja vanemad jäävad piiratud lehekülgedena avatavaks.
Profiilil ei avata kogu teadete ajalugu korraga. Eelvaadete täpne arv ja
muud varem pakutud arvulised piirid jäävad teostusettepanekuteks, kuni
konkreetne lahendus on üle vaadatud.

## Käesolev väike väljalase

Avalikku profiili koostav `PublicProfilePage.tsx` lõpetab
`PublicProfileProductShowcasesSection` kuvamise. Eemaldatakse selle import,
ainult tootenäidistele vajalik avamisolek ja callback ning JSX-plokk.
Tutvustusele järgnevad teenused, kuulutused ja sobiva profiili tööpakkumised.

Kõik avaliku profiili aktiivsed sisenemisteed kasutavad sama V2 komponenti;
vana `/store/[slug]` aadress suunab V2 profiilile. Eraldi tootenäidiste
avaliku ploki jaoks ei jäeta tühja kaarti ega asendusnäidissisu.

`product_showcases` ja `product_showcase_images` sisaldavad eraldi kirjeid.
Selle kuvamuudatuse ulatus ei hõlma tabelite, kirjete, pildifailide ega
serverilepingute kustutamist. Olemasolevat tootenäidet ei muudeta automaatselt
uueks teateks. Selle sisu võimalik edasine kasutus nõuab omaniku teadlikku
avaldamist, et vanad tööd ei ilmuks jälgijatele ekslikult uute uudistena.

Integreeritud V2 Minu alas on vana tootenäidiste haldus juba `!integrated`
haru taga. Käesolev samm ei kirjelda seal olematut lisamisnuppu eemaldatuna.
Vana omaniku eelvaate tee ja säilinud moodulid ei ole selle avaliku profiili
kuvamuudatuse kustutussiht.

## Edasine tööjärjekord

1. Võta vastu käesolev avaliku profiili lihtsustamine.
2. Rakenda toimiv jälgimine pärast kitsast värsket serverikataloogi kontrolli.
3. Lisa päris piltidega teadete koostamine ja avaldamine.
4. Lisa valitud jälgitavate profiilide sisu koondav Uudiste vaade.

Jälgimise ja Uudiste tehniline lähtekoht on
`profile-introduction-following-audit-20261210.md`. Käesolev otsus ei ava
veel neid funktsioone ega muuda nende autentimise, nähtavuse, lehekülgede
või uue sündmuse eristamise nõudeid.
