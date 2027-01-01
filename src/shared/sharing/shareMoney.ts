const periods = {
  hour: "tunnis", day: "päevas", week: "nädalas", month: "kuus", year: "aastas",
  task: "töö eest", agreed_period: "kokkulepitud perioodi eest",
};

// Public parsers supply decimal strings. Group digits without rounding even
// when a listing price is larger than Number.MAX_SAFE_INTEGER.
export function decimal(value: string) {
  const [whole, fraction = ""] = value.split(".");
  const digits = whole.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const cents = fraction.replace(/0+$/, "");
  return digits + (cents ? "," + cents : "");
}
export function money(value: string, currency: string, period: keyof typeof periods | null = null) {
  return value + " " + (currency === "EUR" ? "€" : currency) + (period ? " " + periods[period] : "");
}
