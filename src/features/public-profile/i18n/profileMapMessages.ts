export const profileMapMessages = {
  en: {
    location: "Location", mapTitle: "Map of the city or area: {location}",
    areaCaption: "The map shows the selected city or area.",
    addressMapTitle: "Business address map: {address}",
    addressCaption: "The marker shows the address point confirmed by the business.",
    addressSource: "Address lookup:",
    openMap: "View larger map", openAddress: "Open address in Google Maps",
    unavailable: "The map is not available for this location yet.",
    loadError: "The map could not be loaded. You can open it separately.",
    newWindow: "opens in a new window",
  },
  et: {
    location: "Asukoht", mapTitle: "Linna või piirkonna kaart: {location}",
    areaCaption: "Kaart näitab valitud linna või piirkonda.",
    addressMapTitle: "Ettevõtte aadressi kaart: {address}",
    addressCaption: "Kaarditähis näitab ettevõtte kinnitatud aadressipunkti.",
    addressSource: "Aadressiotsing:",
    openMap: "Vaata suuremat kaarti", openAddress: "Ava aadress Google Mapsis",
    unavailable: "Selle asukoha kaart ei ole veel saadaval.",
    loadError: "Kaarti ei saanud laadida. Saad selle avada eraldi.",
    newWindow: "avaneb uues aknas",
  },
} as const;
