# Kui halduri kinnituse vastus katkeb

Katse avab versiooni `a698327` haldurikomponendi Chrome’i arvutivaates ja
WebKiti iPhone 13 profiiliga. Kummaski brauseris läbitakse mõlemad teed eesti
ja inglise keeles. WebKit töötab Linuxis. Füüsilist telefoni katse ei vaja.

1. Haldur leiab blokeeritud juhtumi ja algatab ühe sõltumatu järelkontrolli.
   Ohu puudumise vastuse järel püsib blokeering kuni eraldi kinnitamiseni.
2. Haldur kinnitab eemaldamise. Katse kontrollib ajutises PostgreSQL-is, et
   just selle juhtumi ja toimingu kinnituskirje on olemas ning blokeering
   eemaldatud. Alles siis katkestab HTTP-server vastuse poolelt sõnalt.
3. Vaade peab teatama, et tulemus jäi ebaselgeks. Haldur valib
   **Kontrolli kinnituse tulemust**. Teisel teel laadib ta enne sama vahelehe
   uuesti. Katse katkestab ka esimese lugemise vastuse. Haldur peab saama
   korrata üksnes tulemuse lugemist.
4. Õige kinnituskirje tõendab varasemat eemaldamist. See ei kinnita lingi
   praegust ohutust. Pärast vastust peab toimingu tunnus vahelehe mälust kaduma.

Katse võrdleb brauseri ja serveri päringute järjestust ning jälgib kinnituskirje
versiooni, päevast päringute arvu ja teise reklaami puutumata blokeeringut.
Ettevalmistus kasutab kaht näidisreklaami. Kumbki lisab päevaarvestusse ühe
algse kontrolli. Haldur teeb ühe järelkontrolli ainult esimesele reklaamile. Pärast kinnitamist ei tohi teha
lisapäringut kontrolliteenusele ega korrata eemaldamist.

Kasutusel on muutmata vaatekomponent ja selle stiilid, näidisõigustega
haldur, teenuse testvastused ja eraldi ajutine andmebaas. Katse algab kahest
salvestatud HTTP 302 näidisjuhtumist (`pairedFixture`). Esimeses märgitakse
ohu ooteaeg möödunuks. Lüüsiprotsessi käivitamist ja ümbersuunamist ennast
kontrollitakse eraldi. Testiserver taastab juhtumi igal päringul. Vahelehe
taastamine eeldab sama juhtumit ja allesolevat sessionStorage'i kirjet.
Päris sisselogimist, Google'it, Supabase'i ja Productionit katse ei kasuta.

Töövoog `selqiro-redirect-receipt.yml` kontrollib alusversiooni ning käivitab
Node 24 ja Linux x64 keskkonnas `check.mjs chrome` ja `check.mjs webkit`.
Katse salvestab näidisvaadete kuvatõmmised ja faili `results.json` seitsmeks
päevaks. `check.mjs --bundle` kontrollib eraldi ainult brauserikoodi koostamist.
