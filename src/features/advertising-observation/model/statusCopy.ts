import type {RedirectStatus} from "../../../entities/advertising-observation/model/redirectStatus";

type Text = {
  reason: Record<RedirectStatus["reason"], string>;
  next: Record<RedirectStatus["next"], string>;
  gate: Record<NonNullable<RedirectStatus["gate"]>, string>;
  title:string; blocked:string; reasonLabel:string; stepLabel:string; refresh:string;
  info:string; when:string; asOf:string; loading:string; stale:string; unavailable:string;
};

const et:Text = {
  title:"Sihtlingi turvakontroll", blocked:"Blokeeritud", reasonLabel:"Blokeeringu põhjus",
  stepLabel:"Järgmine samm", refresh:"Värskenda olekut", asOf:"Andmed seisuga", when:"Ooteaja lõpp",
  info:"Värskendamine loeb salvestatud olekut. See ei ava linki ega alusta uut kontrolli.",
  loading:"Loen salvestatud olekut…",
  stale:"Olek võib olla muutunud. Värskenda andmeid enne jätkamist.",
  unavailable:"Olekut ei saa kinnitada. Kontrolli ühendust ja aktiivset profiili ning värskenda olekut. Ära ava linki.",
  reason:{
    unverified:"Ümbersuunamise kontrolli tulemust ei õnnestunud kinnitada.",
    threat:"Järelkontroll tuvastas sihtaadressil ohu.",
    failed:"Kontrolliteenus ei andnud kasutatavat vastust.",
    interrupted:"Viimane kontroll katkes enne tulemuse kinnitamist.",
    checking:"Sihtaadressi kontroll on pooleli.",
    expired:"Ümbersuunamise tõend vajab uuendamist.",
    clear_recorded:"Järelkontroll ei leidnud teadaolevaid ohte. Salvestatud tulemus ootab kinnitamist.",
    renewed:"Ümbersuunamine on uuesti tõendatud. Sihtaadress vajab veel sõltumatut kontrolli.",
    spent:"Selle kontrolli vaatlusluba on kasutatud. Uut tõendit ei salvestatud.",
    source_blocked:"Algne reklaamilink on blokeeritud.",
    direct:"Sihtaadressil on eraldi otselingikontroll.",
  },
  next:{
    wait:"Pärast ooteaja lõppu värskenda olekut. Blokeering jääb jõusse.",
    check_source:"Kontrolli esmalt reklaami algset linki uuesti.",
    renew:"Uuenda suunamistõendit algse reklaamilingi kaudu. Sihtaadressi ei avata.",
    recheck:"Vajalik on sihtaadressi sõltumatu järelkontroll.",
    confirm:"Kinnita salvestatud tulemus eraldi toiminguga. Seni jääb link blokeerituks.",
    review:"Vaata juhtum üle enne jätkamist.",
  },
  gate:{
    window:"Aadressi korduskontrolli ooteaeg kestab.",
    provider:"Kontrolliteenus on ajutiselt pausil.",
    daily:"Päevane päringupiir on täis.",
    observation:"Uue vaatlusloa saamiseks tuleb oodata.",
    source:"Algse lingi varasem kontrollitulemus veel kehtib.",
  },
};

const en:Text = {
  title:"Destination link check", blocked:"Blocked", reasonLabel:"Reason for the block",
  stepLabel:"Next step", refresh:"Refresh status", asOf:"As of", when:"Wait until",
  info:"Refreshing reads the saved status. It never opens the link or starts a check.",
  loading:"Reading saved status…",
  stale:"This status may be out of date. Refresh before continuing.",
  unavailable:"Status unavailable. Check your connection and active profile, then refresh. Do not open the link.",
  reason:{
    unverified:"The redirect check could not be verified.",
    threat:"A follow-up check detected a threat at the destination.",
    failed:"The checking service did not return a usable response.",
    interrupted:"The last check was interrupted before its result could be confirmed.",
    checking:"A destination check is in progress.",
    expired:"The redirect evidence needs to be renewed.",
    clear_recorded:"The follow-up check found no known threats. The saved result still needs confirmation.",
    renewed:"The redirect has been verified again. The destination still needs an independent check.",
    spent:"The observation permit was used. No new evidence was saved.",
    source_blocked:"The original advertisement link is blocked.",
    direct:"A separate direct check exists for the destination.",
  },
  next:{
    wait:"Refresh status after the waiting period. The block stays in place.",
    check_source:"Check the original advertisement link again first.",
    renew:"Renew the redirect evidence using only the original link. The destination will stay closed.",
    recheck:"The destination needs an independent follow-up check.",
    confirm:"Confirm the saved result separately. Until then the link remains blocked.",
    review:"Review this case before continuing.",
  },
  gate:{
    window:"The waiting period for this address is still in effect.",
    provider:"The checking service is temporarily paused.",
    daily:"The daily request limit has been reached.",
    observation:"Please wait before requesting another observation permit.",
    source:"The earlier result for the original link is still valid.",
  },
};
export const statusCopy = {et,en};
