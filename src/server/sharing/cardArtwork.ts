import type { ShareImageKind } from "../../shared/sharing/shareImageLink";

const amber = {label:"Kuulutus", ink:"#793D08", soft:"#FFF0C8", bright:"#FFBD34", shade:"#DB7218"};
const themes = {
  listing: amber,
  horse: {...amber, label:"Hobused"},
  service: {label:"Teenus", ink:"#075E54", soft:"#D9F7EE", bright:"#3ACAA7", shade:"#0D8877"},
  job: {label:"Tööpakkumine", ink:"#1F4599", soft:"#E2EDFF", bright:"#6DA8FF", shade:"#3265CC"},
  shop: {label:"Pood", ink:"#883343", soft:"#FFE4DD", bright:"#FC937C", shade:"#CF4858"},
};
export const cardTheme = (kind: ShareImageKind) => themes[kind];

// Only fixed paths and colours. User content is drawn separately as escaped text.
export function artwork(kind: ShareImageKind, logo: boolean) {
  const {bright, ink, soft, shade} = themes[kind];
  const art = kind === "job" ? `
    <rect x="224" y="146" width="124" height="90" rx="26" fill="none" stroke-width="24"/>
    <rect x="108" y="198" width="356" height="242" rx="38" fill="${shade}"/>
    <path d="M108 288V228Q108 191 146 191H426Q464 191 464 228V288Q286 350 108 288Z" fill="#FFF9EF"/>
    <rect x="255" y="287" width="62" height="58" rx="13" fill="#FFCF58"/>
    <path d="M152 358V397M420 358V397" stroke="${bright}"/>`
    : kind === "shop" ? `
    <rect x="125" y="190" width="322" height="244" rx="12" fill="#FFF8EC"/>
    <rect x="161" y="291" width="118" height="99" rx="9" fill="#ACDEDC"/>
    <path d="M185 340L211 314M197 362L229 330" stroke="#fff" stroke-width="10"/>
    <path d="M316 434V292H408V434" fill="${bright}"/><path d="M341 355V370"/>
    <path d="M106 225L151 133H421L466 225Z" fill="#FFF8EC"/>
    <path d="M151 133H196L166 225H106ZM241 133H286V225H226ZM331 133H376L406 225H346Z" fill="${shade}"/>
    ${Array.from({length:6},(_,i)=>`<path d="M${106+60*i} 225h60v9a30 30 0 0 1-60 0Z" fill="${i%2?"#FFF8EC":shade}"/>`).join("")}
    <path d="M102 437H470"/>`
    : kind === "service" ? `
    <path d="M151 365L306 210C300 155 352 96 417 121L359 179L370 213L405 223L462 164C486 231 437 286 378 282L216 442A51 51 0 0 1 151 365Z" fill="#FFF9EF"/>
    <circle cx="185" cy="404" r="13" fill="${bright}"/>
    <path d="M135 141L171 106L233 146L238 178L408 348L374 382L205 213L175 207Z" fill="#FFE598"/>
    <path d="M279 302L329 252Q341 240 354 253L448 347Q486 385 447 424Q408 462 370 424L277 331Q264 317 279 302Z" fill="${shade}"/>
    <path d="M330 308L413 391" stroke="${soft}"/>`
    : `
    <path d="M212 238V180a74 74 0 1 1 148 0v58" fill="none" stroke-width="21"/>
    <path d="M145 196H427L455 417Q458 439 434 439H138Q114 439 117 417Z" fill="#FFF8EA"/>
    <path d="M395 197L385 406L421 439H437Q458 439 455 417L427 196Z" fill="${shade}"/>
    <path d="M209 292Q273 374 338 292" fill="none" stroke-width="15"/>
    <path d="M207 232V213M361 232V213" stroke-width="18"/>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="572" height="566">
    <rect width="572" height="566" fill="${soft}"/>
    <circle cx="283" cy="275" r="210" fill="${bright}"/>
    <path d="M0 464Q150 380 323 445Q485 493 572 390V566H0Z" fill="${shade}" opacity=".22"/>
    <ellipse cx="288" cy="458" rx="179" ry="17" fill="${ink}" opacity=".16"/>
    <path d="M108 69q3 35 33 37q-30 4-33 38q-3-34-33-38q30-2 33-37M463 62q4 24 24 26q-20 1-24 25q-2-24-23-25q21-2 23-26" fill="${ink}"/>
    <circle cx="497" cy="361" r="12" fill="${shade}"/><circle cx="63" cy="308" r="11" fill="white"/>
    ${logo?'<rect x="85" y="117" width="402" height="332" rx="36" fill="white"/>':
      `<g transform="rotate(-6 286 283)" stroke="${ink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${art}</g>`}
    </svg>`);
}
