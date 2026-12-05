-- Full retained definition with the reviewed terms projection/filter changes.
CREATE OR REPLACE FUNCTION messaging_private_v2.offer_snapshot_v1(p_conversation bigint, p_type text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
 SET lock_timeout TO '2s'
AS $function$
DECLARE c public.conversations%ROWTYPE;l public.listings%ROWTYPE;s jsonb;card jsonb;
 owner_user uuid;owner_identity uuid;expires timestamptz;
BEGIN
 PERFORM messaging_private_v2.validate_offer_intent_v1(p_type,p_id);
 IF p_type IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO c FROM public.conversations WHERE id=p_conversation;
 IF NOT FOUND THEN RAISE EXCEPTION 'message_thread_unavailable' USING ERRCODE='42501'; END IF;
 CASE p_type
 WHEN 'listing' THEN
  SELECT * INTO l FROM public.listings WHERE id=p_id::bigint FOR SHARE;
  IF NOT FOUND OR l.status<>'active' OR l.active_until IS NULL OR l.active_until<=clock_timestamp()
   OR (public.listing_contact_is_managed_v1(p_conversation,l.id) AND NOT EXISTS(
    SELECT 1 FROM listing_publication_private.publications p WHERE p.listing_id=l.id AND p.state='published')) THEN
   RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
  s:=jsonb_build_object('user_id',l.user_id,'identity_id',l.identity_id,
   'card',jsonb_build_object('id',l.id::text,'title',l.title,'image',l.image,'price',listing_terms_private.message_price(l)));
 WHEN 'horse_offer' THEN s:=horse_publication_private.contact_snapshot(p_id::uuid);
 WHEN 'service' THEN
  s:=service_publication_private.contact_snapshot(p_id::uuid);
  SELECT active_until INTO expires FROM service_publication_private.activity WHERE service_id=p_id::uuid FOR SHARE;
  IF NOT FOUND OR expires IS NULL OR expires<=clock_timestamp() THEN RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
 WHEN 'job' THEN
  s:=jobs_private.contact_snapshot(p_id::uuid);
  SELECT active_until INTO expires FROM public.jobs WHERE id=p_id::uuid;
  IF expires IS NULL OR expires<=clock_timestamp() THEN RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
 END CASE;
 owner_user:=(s->>'user_id')::uuid;owner_identity:=(s->>'identity_id')::uuid;
 IF owner_user IS NULL OR owner_identity IS NULL OR NOT (
  (owner_user=c.buyer_id AND owner_identity=c.buyer_identity_id)
  OR (owner_user=c.seller_id AND owner_identity=c.seller_identity_id)) THEN
  RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
 IF p_type='horse_offer' AND ((s->>'active_until') IS NULL OR (s->>'active_until')::timestamptz<=clock_timestamp()) THEN
  RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
 card:=s->'card';
 -- Match the bounded existing message-card contract while freezing sent values.
 card:=jsonb_build_object('id',p_id,'title',left(card->>'title',200),
  'image',CASE WHEN length(card->>'image')<=2048 THEN card->>'image' ELSE NULL END,
  'price',left(card->>'price',200)) || CASE WHEN p_type='listing' THEN '{}'::jsonb ELSE jsonb_build_object('content_type',p_type) END;
 RETURN card;
END $function$;
