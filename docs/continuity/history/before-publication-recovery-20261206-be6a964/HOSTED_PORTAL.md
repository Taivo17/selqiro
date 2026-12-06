# Selqiro — avaldamise tulemuse automaatne taastamine

Seis: 06.12.2026 Europe/Tallinn. Kinnitatud lähtealus on `9f6733a`.
Valuuta säilimine müük → tasuta üleandmine → rent on sinu katse järgi korras.

## Üks käsk

Laadi `selqiro-avaldamise-tulemuse-parandus-20261206.zip` alla ja paki Downloads-kaustas lahti. Käivita Terminalis:

```bash
python3 -I -B "$HOME/Downloads/selqiro-avaldamise-tulemuse-parandus-20261206/uuenda.py" --publish
```

Uuendaja kontrollib projekti `/Users/taivo/selqiro` täpset lähteolekut ja remote’i,
rakendab pakitud lähtefailid ning teeb sihitud katsed, tööüleandmise kontrolli ja
värske build’i. Seejärel teeb ta täpse muudatuse commit/push’i ning kontrollib
remote’i tulemust. Kasutatakse olemasolevaid sõltuvusi.

See on vormi lähtekoodi parandus. Pakett ei tee andmebaasipäringuid ega küsi
Supabase CLI võtmehoidla kirjet. Vanu kuulutusi, pilte ja kontosid ei kustutata.
Eelmine valuuta ja seisukorra paigaldus on vastu võetud; seda pole vaja korrata.

Saada lõpus `SAADA SEE FAIL:` real näidatud täpne JSON-raport. Sama käivituse fail
valitakse Finderis. Peatuse korral saada samuti see fail; kui seda ei tekkinud,
saada `STOP:` rida. Säilita failid ja päevikud.

## Pärast selle uue commit’i Ready / Production

Laadi portaal uuesti ning tee üks kasutuskatse.

1. Avalda üks testkuulutus. Oota teadet **Kuulutus on avaldatud**.
2. Mine enne **Lisa järgmine kuulutus** vajutamist avalikku kuulutuste loendisse.
3. Ava Minu alast uuesti **Lisa uus kuulutus**. Portaal peab eelmise avaldamise
   tulemuse ise tuvastama ning näitama avaldamise kinnitust ja **Lisa järgmine
   kuulutus** nuppu. Selleks ei peaks olema vaja **Kontrolli tulemust** vajutada.
4. Vajuta **Lisa järgmine kuulutus**. Uus vorm peab avanema senise asukoha ja
   valuuta eeltäitega. Seda järgmist kuulutust ei ole vaja avaldada.

Tavaliselt piisab ühest tulemuse lugemisest. Ajutise tõrke korral teeb portaal
ühe lisakatse ühise ligikaudu 8-sekundilise piiri sees. Püsiva tõrke korral jääb
alles teade, et kinnitust ei õnnestunud laadida, ning käsitsi kontrollimise nupp.
Automaatne kontroll ei avalda sama kuulutust uuesti.

## Seisukorra väli

**Kinnisvara → Maa** puhul seisukorda ei küsita. **Korterid** või **Majad**
valimisel peavad ilmuma kuus hoone seisukorravalikut: uus/uusarendus,
renoveeritud, heas seisukorras, vajab värskendamist, vajab renoveerimist ja
pooleliolev ehitus. Ainult kinnisvara põhikategooria valimine ei määra veel,
kas kuulutus puudutab maad või hoonet. Seda saab vaadata midagi avaldamata.

V2 poe-rubriigi omanikukontrolliga lugemine ja laia tabeli SELECT-pinna sulgemine
jäävad eraldi tööks. Käesolev parandus lõpetab kirjeldatud vormi taastamise sammu.
