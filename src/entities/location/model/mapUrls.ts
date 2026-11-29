type MapPoint = Readonly<{latitude: number; longitude: number}>;
const MERCATOR_LIMIT = 85.05112878;
const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value));
const coordinate = (value: number) => String(Number(value.toFixed(6)));

/** Rendering only. Callers must establish whether this point may be displayed. */
export function pointMapUrls(point: MapPoint, zoom = 17, marker = true): Readonly<{embed: string; larger: string}> | null {
  if (!point || !Number.isFinite(point.latitude) || Math.abs(point.latitude) > 90
    || !Number.isFinite(point.longitude) || Math.abs(point.longitude) > 180
    || !Number.isInteger(zoom) || zoom < 1 || zoom > 19 || typeof marker !== "boolean") return null;
  const latitude = clamp(point.latitude, -MERCATOR_LIMIT, MERCATOR_LIMIT), longitude = point.longitude;
  const x = (longitude + 180) / 360;
  const sin = Math.sin(latitude * Math.PI / 180);
  const y = (1 - Math.log((1 + sin) / (1 - sin)) / (2 * Math.PI)) / 2;
  const halfWidth = 320 / (2 * 256 * 2 ** zoom), halfHeight = 240 / (2 * 256 * 2 ** zoom);
  const latFromY = (fraction: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * fraction))) * 180 / Math.PI;
  const west = clamp((x - halfWidth) * 360 - 180, -180, 180);
  const east = clamp((x + halfWidth) * 360 - 180, -180, 180);
  const south = latFromY(clamp(y + halfHeight, 0, 1)), north = latFromY(clamp(y - halfHeight, 0, 1));
  const embed = new URL("https://www.openstreetmap.org/export/embed.html");
  embed.searchParams.set("bbox", [west, south, east, north].map(coordinate).join(","));
  embed.searchParams.set("layer", "mapnik");
  const larger = new URL("https://www.openstreetmap.org/");
  if (marker) {
    embed.searchParams.set("marker", [point.latitude, longitude].map(coordinate).join(","));
    larger.searchParams.set("mlat", coordinate(point.latitude));
    larger.searchParams.set("mlon", coordinate(longitude));
  }
  larger.hash = `map=${zoom}/${coordinate(latitude)}/${coordinate(longitude)}`;
  return Object.freeze({embed: embed.href, larger: larger.href});
}
