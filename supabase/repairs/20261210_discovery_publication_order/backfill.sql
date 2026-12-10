-- Only existing derived horse rows change. Canonical source and other projections remain intact.
UPDATE discovery_private.offers o
SET sort_at=coalesce(h.published_at,h.created_at)
FROM public.horse_offers h
WHERE o.kind='horse_offer' AND o.offer_id=h.id::text
  AND o.sort_at IS DISTINCT FROM coalesce(h.published_at,h.created_at);
