# Sihtlehe kontrollija eralduskatse

See katse käivitab iga näite eraldi protsessis. Sisendiks on ühe etteantud
näite nimi. DNS-i ja veebilehe vastused on matkitud. Katse ei ava veebilehti.

## Käivitamine

Katse eeldab Linuxi x86-64 keskkonda, Node.js 24, projekti arendussõltuvusi,
C-kompilaatorit asukohas `/usr/bin/cc`, Linuxi arenduspäiseid ja seccomp TSYNC
tuge. Käivita hoidla juurkaustas järgmine käsk.

```sh
node --test tests/advertising-observation/isolation/*.test.mjs
```

## Mida tulemus näitab

1. Test valmistab ajutises kaustas ette kontrollija ja näidisandmed.
   Käivituskood ja kohalikud tööriistad peavad olema usaldatud.
2. Enne näite edastamist peab protsess kinnitama, et failide avamine ja
   võrgusoklite loomine on blokeeritud. Kui kaitse puudub või ei rakendu,
   näidet edasi ei anta. Puudub nõrgemate piirangutega korduskatse.
3. Lubatud vastuses on ainult põhjuse kood, suunamiste arv, kaks keeldu ja
   läbitud etappide nimed. Vigane või liiga suur vastus jäetakse kõrvale.
   Ajapiiri ületanud protsess lõpetatakse.

20 kontrolli hõlmavad 12 näidisjuhtu ja kaheksat protsessi või andmevahetuse
katset. Käivitamisel Node.js 24.24.0-ga läbisid kõik 20. Eraldi prooviti
neljas paralleelses jadas 48 ühekordset tööd. Kõik andsid oodatud tulemuse.

Tulemus kehtib nende näidete kohta pärast usaldatud käivitust. See ei kinnita
päris võrguliikluse turvalisust ega anna luba ühtegi linki avada. Järgmises
katses tuleb kontrollida ühe päringu piirangut kohaliku näidisteenusega.
