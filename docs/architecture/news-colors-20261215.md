# Uudiste sisuliikide värvid — 15.12.2026

## Kasutaja soov ja vastu võetud alus

Kasutaja kinnitas pärast `475cc07` paigaldamist: „nüüd on telefonis
scrollitav vasakule paremale”. Lõpetatud Maci raport, sama commit’i
Ready / Production kuvatõmmis ning eraldi loetud GitHubi main ja PR #21
kattuvad. Minimeeritud vastuvõtt on
`../continuity/news-mobile-strip-accepted-20261215.json`.

Järgmine soov on eristada Uudistes sisu liiki tuttavate värvidega.
Ühine värviallikas on juba olemas:

| Sisuliik | Toon | Allikas |
| --- | --- | --- |
| Kuulutused, sh hobusepakkumised | Kollane / merevaik | `getOfferTheme("listing")`; hobustel sama teema |
| Teenused | Türkiissinine | `getOfferTheme("service")` |
| Töö | Sinine | `getOfferTheme("job")` |
| Teated | Roosa | `announcementTheme` |

Praegune Uudiste leping sisaldab avalikke tava- ja hobusekuulutusi ning
teateid. Värvide muudatus ei lisa teenuse- ega töösündmusi sellesse lepingusse.
Nende hilisem kuvamine kasutab sama olemasolevat värviallikat.

## Kujundus

Avaldaja ühine raam jääb neutraalseks, sest ühe profiili plokis võib olla
mitut tüüpi sisu. Kuulutuste osa saab heleda kollase tausta, tugevama
ülaserva ja loetava tüübinimetuse. Valged sisukaardid hoiavad fotod ning
hinnad selgelt eristatavana. Ühe tüübi laiendatud kogu kasutab sama teemat.

Teate kaardil kasutatakse Uudiste rühmavaates heledat roosat sektsiooniteemat.
Olemasolev „Teated” märgis eristab tüüpi ka värvita. Ühise teatekaardi
tavaline valge variant säilib profiili teistes vaadetes ja roosal kogu taustal.
Uut värvipaletti ega sisuliigi tuletamist pealkirjast ei lisata.

Telefonis säilib üks loomulikult küljele keritav kuulutusterida,
mittekahanevad kaardid ja järgmise kaardi serv. Töölaua kaks/neli veergu,
detailist tagasitee, aktiivne profiil, päise käitumine ja nelja rea teate
eelvaade säilivad. Sisu eristamiseks kasutatakse nii värvi kui ka nimetust.

## Kontroll ja väljastamine

Kontrollitakse olemasolevat sihitud 28 testi, muudetud TS/TSX failide linti,
värsket build’i ja tegelikku brauseripaigutust. Eriti oluline on telefoni
rea laiuse ja külgkerimise säilimine ning mõlema teema loetavus. Tulemused
on `../continuity/proofs/news-colors-20261215/verification.json` failis.

Uus väljalase on täpse `475cc07` aluse üks laps tööharul
`work/uudiste-varvid-20261215`. `scripts/releases/news_colors/package.py`
seob uue commit’i, puu ja 28 testi. Ta kasutab muutmata vastu võetud
pakendajat ning 15 varasemat käitusfaili. Uut SQL-i, sõltuvuste paigaldust,
Storage’i toimingut ega kasutaja sisu muutmist ei ole.

Varem väljastatud paketid, raportid ja ajaloolised tõendid säilivad.
Uue värvimuudatuse Maci paigaldus ja sama commit’i Productioni kujundus
kinnitatakse eraldi. Külgkerimise juba vastu võetud paigaldust ei korrata.
