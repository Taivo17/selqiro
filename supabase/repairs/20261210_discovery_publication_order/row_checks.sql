-- Bound scans before checking only the required horse metadata and private projection.
-- This one-off migration ceiling is independent of normal runtime/search capacity.
IF (SELECT count(*) FROM (SELECT id FROM public.horse_offers LIMIT 10001) h)>10000
 OR (SELECT count(*) FROM (SELECT offer_id FROM discovery_private.offers WHERE kind='horse_offer' LIMIT 10001) o)>10000 THEN
 RAISE EXCEPTION 'discovery_publication_order_capacity';
END IF;
IF EXISTS(SELECT 1 FROM public.horse_offers h WHERE h.identity_id IS NULL
 OR h.created_at IS NULL OR NOT isfinite(h.created_at)
 OR (h.published_at IS NOT NULL AND NOT isfinite(h.published_at))) THEN
 RAISE EXCEPTION 'discovery_publication_order_source_time';
END IF;
IF EXISTS(SELECT 1 FROM public.horse_offers h LEFT JOIN discovery_private.offers o
 ON o.kind='horse_offer' AND o.offer_id=h.id::text
 WHERE o.offer_id IS NULL OR o.identity_id IS DISTINCT FROM h.identity_id OR o.scope<>'marketplace'
  OR o.country_code IS DISTINCT FROM 'EE')
 OR EXISTS(SELECT 1 FROM discovery_private.offers o LEFT JOIN public.horse_offers h
 ON o.offer_id=h.id::text WHERE o.kind='horse_offer' AND h.id IS NULL) THEN
 RAISE EXCEPTION 'discovery_publication_order_projection_membership';
END IF;
IF EXISTS(SELECT 1 FROM public.horse_offers h JOIN discovery_private.offers o
 ON o.kind='horse_offer' AND o.offer_id=h.id::text
 WHERE o.sort_at IS DISTINCT FROM CASE WHEN repair_state='after'
  THEN coalesce(h.published_at,h.created_at) ELSE h.created_at END) THEN
 RAISE EXCEPTION 'discovery_publication_order_projection_sort';
END IF;
-- These hashes stay inside the transaction. No ids, timestamps, points or user content are exported.
SELECT encode(sha256(convert_to(coalesce(jsonb_agg(jsonb_build_array(
 h.id,h.identity_id,h.created_at,h.published_at,h.active_until,h.updated_at) ORDER BY h.id),'[]'::jsonb)::text,'UTF8')),'hex')
 INTO source_fingerprint FROM public.horse_offers h;
SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(o)-'sort_at' ORDER BY o.offer_id),'[]'::jsonb)::text,'UTF8')),'hex')
 INTO projection_fingerprint FROM discovery_private.offers o WHERE o.kind='horse_offer';
