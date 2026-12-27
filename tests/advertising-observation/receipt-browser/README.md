# Kui halduri kinnituse vastus katkeb

Katse avab versiooni `a6983279` haldurikomponendi Chrome’i arvutivaates ja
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
versiooni, päringute päevast arvu ja sihtlehe avamisi. Igas juhtumis on kaks
algset reserveeringut ning üks järelkontroll. Pärast kinnitamist ei tohi teha
lisapäringut kontrolliteenusele ega korrata eemaldamist.

Kasutusel on muutmata vaatekomponent ja selle stiilid, katselise turvalüüsi
kohalik HTTPS-ümbersuunamine, näidisõigustega haldur, teenuse testvastused
ja eraldi ajutine andmebaas. Testiserver seob toimingu juhtumiga igal
päringul uuesti. Ooteaega lühendatakse ainult katseandmetes. Vahelehe
taastamine eeldab sama juhtumit ja allesolevat sessionStorage'i kirjet.
Päris sisselogimist, Google'it, Supabase'i ja Productionit katse ei kasuta.

Töövoog `selqiro-redirect-receipt.yml` kontrollib alusversiooni ning käivitab
Node 24 ja Linux x64 keskkonnas `check.mjs chrome` ja `check.mjs webkit`.
Katse salvestab näidisvaadete kuvatõmmised ja faili `results.json` seitsmeks
päevaks. `check.mjs --bundle` kontrollib eraldi ainult brauserikoodi koostamist.
