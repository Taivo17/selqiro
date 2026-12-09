import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { isLocationCountry } from "../../entities/location/model/countries";
import { exactLocationKeys, parseSelectedLocation, type SelectedLocation } from "../../entities/location/model/location";
import { discoveryLocationFail } from "./errors";

const PURPOSE = "selqiro.discovery-location.selection.v1", TTL = 1800;
/** This actor-free proof can register only a public, coarse search center.
 * It has a distinct derived key and payload from profile/offer write proofs. */
export function createDiscoveryLocationProofs(serviceKey: string, projectOrigin: string, appOrigin: string, now = () => Date.now()) {
  const key = createHmac("sha256", serviceKey).update(`${PURPOSE}\n${projectOrigin}\n${appOrigin}`).digest();
  const sign = (payload: string) => createHmac("sha256", key).update(payload, "ascii").digest();
  return Object.freeze({
    issue(location: SelectedLocation) {
      const checked = parseSelectedLocation(location) ?? discoveryLocationFail("unavailable");
      const issued_at = Math.floor(now() / 1000), expires_at = issued_at + TTL;
      if (!Number.isSafeInteger(issued_at) || issued_at < 0) return discoveryLocationFail("unavailable");
      const payload = Buffer.from(JSON.stringify({purpose: PURPOSE, version: 1, issued_at, expires_at, location: checked}), "utf8").toString("base64url");
      const proof = `${payload}.${sign(payload).toString("base64url")}`;
      if (proof.length > 16384) return discoveryLocationFail("unavailable");
      return Object.freeze({location: checked, proof, expires_at});
    },
    verify(proof: unknown, country: string): SelectedLocation {
      if (!isLocationCountry(country) || typeof proof !== "string" || proof.length > 16384
        || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(proof)) return discoveryLocationFail("invalid");
      const [payload, signature] = proof.split("."), bytes = Buffer.from(signature, "base64url");
      if (bytes.length !== 32 || bytes.toString("base64url") !== signature || !timingSafeEqual(bytes, sign(payload))) return discoveryLocationFail("invalid");
      let value: unknown;
      try {
        const decoded = Buffer.from(payload, "base64url");
        if (decoded.toString("base64url") !== payload) return discoveryLocationFail("invalid");
        value = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(decoded));
      } catch {return discoveryLocationFail("invalid");}
      const current = Math.floor(now() / 1000);
      if (!exactLocationKeys(value, ["purpose", "version", "issued_at", "expires_at", "location"])
        || value.purpose !== PURPOSE || value.version !== 1 || !Number.isSafeInteger(value.issued_at)
        || Number(value.issued_at) < 0 || !Number.isSafeInteger(value.expires_at) || !Number.isSafeInteger(current)
        || Number(value.expires_at) !== Number(value.issued_at) + TTL || Number(value.issued_at) > current + 30) return discoveryLocationFail("invalid");
      if (Number(value.expires_at) <= current) return discoveryLocationFail("selectionExpired");
      const location = parseSelectedLocation(value.location);
      if (!location || location.country_code !== country) return discoveryLocationFail("invalid");
      return location;
    },
  });
}
