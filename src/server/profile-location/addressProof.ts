import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { normalizeBusinessAddressText, parseBusinessAddressPoint, type BusinessAddressPoint } from "../../entities/location/model/businessAddress";
import { exactLocationKeys, parseSelectedLocation, sameSelectedLocation, type SelectedLocation } from "../../entities/location/model/location";
import { profileUuid } from "../../features/profile-editor/model/profileEditor";
import { locationFail } from "./errors";

const PURPOSE = "selqiro.profile-address.selection.v1";
const TTL = 1800;
type Actor = Readonly<{user_id: string; identity_id: string}>;
export type BusinessAddressProofContext = Readonly<{expected_revision: string | null; location: SelectedLocation; address_text: string}>;
function validContext(context: BusinessAddressProofContext): boolean {
  return (context.expected_revision === null || profileUuid(context.expected_revision))
    && !!parseSelectedLocation(context.location) && normalizeBusinessAddressText(context.address_text) === context.address_text;
}
export function createBusinessAddressProofs(serviceKey: string, projectOrigin: string, appOrigin: string, now = () => Date.now()) {
  const key = createHmac("sha256", serviceKey).update(PURPOSE + "\n" + projectOrigin + "\n" + appOrigin).digest();
  const signature = (payload: string) => createHmac("sha256", key).update(payload, "ascii").digest();
  return Object.freeze({
    issue(point: BusinessAddressPoint, actor: Actor, context: BusinessAddressProofContext) {
      if (!profileUuid(actor.user_id) || !profileUuid(actor.identity_id) || !validContext(context)
        || !parseBusinessAddressPoint(point) || point.address_text !== context.address_text
        || point.country_code !== context.location.country_code) return locationFail("invalid");
      const issued_at = Math.floor(now() / 1000), expires_at = issued_at + TTL;
      const payload = Buffer.from(JSON.stringify({purpose: PURPOSE, ...actor, issued_at, expires_at, ...context, point}), "utf8").toString("base64url");
      const proof = payload + "." + signature(payload).toString("base64url");
      if (proof.length > 32768) return locationFail("invalid");
      return Object.freeze({point, proof, expires_at});
    },
    verify(proof: unknown, actor: Actor, context: BusinessAddressProofContext): BusinessAddressPoint {
      if (!validContext(context) || typeof proof !== "string" || proof.length > 32768
        || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(proof)) return locationFail("invalid");
      const [payload, signed] = proof.split("."), bytes = Buffer.from(signed, "base64url");
      if (bytes.length !== 32 || bytes.toString("base64url") !== signed || !timingSafeEqual(bytes, signature(payload))) return locationFail("invalid");
      let value: unknown;
      try {
        const decoded = Buffer.from(payload, "base64url");
        if (decoded.toString("base64url") !== payload) return locationFail("invalid");
        value = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(decoded));
      } catch { return locationFail("invalid"); }
      if (!exactLocationKeys(value, ["purpose", "user_id", "identity_id", "issued_at", "expires_at", "expected_revision", "location", "address_text", "point"])
        || value.purpose !== PURPOSE || value.user_id !== actor.user_id || value.identity_id !== actor.identity_id
        || value.expected_revision !== context.expected_revision || value.address_text !== context.address_text
        || !sameSelectedLocation(parseSelectedLocation(value.location), context.location)
        || !Number.isSafeInteger(value.issued_at) || !Number.isSafeInteger(value.expires_at)
        || Number(value.expires_at) !== Number(value.issued_at) + TTL || Number(value.issued_at) > Math.floor(now() / 1000) + 30) return locationFail("invalid");
      if (Number(value.expires_at) <= Math.floor(now() / 1000)) return locationFail("selectionExpired");
      const point = parseBusinessAddressPoint(value.point);
      if (!point || point.address_text !== context.address_text || point.country_code !== context.location.country_code) return locationFail("invalid");
      return point;
    },
  });
}
