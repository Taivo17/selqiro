import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { exactLocationKeys, parseSelectedLocation, type SelectedLocation } from "../../entities/location/model/location";
import type { OfferLocationActor, OfferLocationKind } from "../../entities/location/model/offerLocation";
import { locationFail } from "../profile-location/errors";

const PURPOSE = "selqiro.offer-location.selection.v1", TTL = 1800;
export function createOfferLocationProofs(serviceKey: string, projectOrigin: string, appOrigin: string, now = () => Date.now()) {
  const key = createHmac("sha256", serviceKey).update(`${PURPOSE}\n${projectOrigin}\n${appOrigin}`).digest();
  const sign = (payload: string) => createHmac("sha256", key).update(payload, "ascii").digest();
  return Object.freeze({
    issue(location: SelectedLocation, actor: OfferLocationActor, kind: OfferLocationKind) {
      const checked = parseSelectedLocation(location) ?? locationFail("invalid");
      const issued_at = Math.floor(now() / 1000), expires_at = issued_at + TTL;
      const payload = Buffer.from(JSON.stringify({purpose: PURPOSE, user_id: actor.userId, identity_id: actor.identityId,
        offer_kind: kind, issued_at, expires_at, location: checked}), "utf8").toString("base64url");
      return Object.freeze({location: checked, proof: `${payload}.${sign(payload).toString("base64url")}`, expires_at});
    },
    verify(proof: unknown, actor: OfferLocationActor, kind: OfferLocationKind): SelectedLocation {
      if (typeof proof !== "string" || proof.length > 16384 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(proof)) return locationFail("invalid");
      const [payload, signature] = proof.split("."), bytes = Buffer.from(signature, "base64url");
      if (bytes.length !== 32 || bytes.toString("base64url") !== signature || !timingSafeEqual(bytes, sign(payload))) return locationFail("invalid");
      let value: unknown;
      try {
        const decoded = Buffer.from(payload, "base64url");
        if (decoded.toString("base64url") !== payload) return locationFail("invalid");
        value = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(decoded));
      } catch {return locationFail("invalid");}
      if (!exactLocationKeys(value, ["purpose", "user_id", "identity_id", "offer_kind", "issued_at", "expires_at", "location"])
        || value.purpose !== PURPOSE || value.user_id !== actor.userId || value.identity_id !== actor.identityId || value.offer_kind !== kind
        || !Number.isSafeInteger(value.issued_at) || !Number.isSafeInteger(value.expires_at)
        || Number(value.expires_at) !== Number(value.issued_at) + TTL || Number(value.issued_at) > Math.floor(now() / 1000) + 30)
        return locationFail("invalid");
      if (Number(value.expires_at) <= Math.floor(now() / 1000)) return locationFail("selectionExpired");
      return parseSelectedLocation(value.location) ?? locationFail("invalid");
    },
  });
}
