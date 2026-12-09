-- Every existing status/account/provider/block predicate is retained. The
-- only location decision is now the selected ISO country and verified center.
CREATE FUNCTION discovery_private.eligible(p_kind text,p_id text,f jsonb,actor uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET plan_cache_mode='force_custom_plan' AS $fn$
DECLARE q text:=f->>'query';cat text:=f->>'category';sub text:=f->>'subcategory';
 detail text:=f->>'detail_category';cond text:=f->>'condition';p_transaction_kind text:=f->>'transaction_kind';
 query tsquery:=plainto_tsquery('pg_catalog.simple'::regconfig,f->>'query');result boolean;
BEGIN
 IF p_kind='listing' THEN
 SELECT EXISTS(SELECT 1
  FROM public.listings l
  LEFT JOIN listing_terms_private.listing_terms terms ON terms.listing_id=l.id
  JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=l.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
 WHERE l.id=p_id::bigint AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers vh WHERE vh.viewer_user_id=actor AND vh.hidden_until>statement_timestamp() AND vh.provider_identity_id=l.identity_id) AND l.status='active' AND (l.active_until IS NULL OR l.active_until>now())
  
   AND (p_transaction_kind IS NULL OR terms.transaction_kind=p_transaction_kind)
   AND (q='' OR public.public_listing_search_document_v1(l.title,l.description,l.category,l.subcategory,l.details)@@query)
   AND (cat IS NULL OR l.category=cat) AND (sub IS NULL OR l.subcategory=sub)
   AND (detail IS NULL OR (jsonb_typeof(l.details->'detailCategory')='string' AND l.details->>'detailCategory'=detail))
   AND (cond IS NULL OR l.condition=cond)
   AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL AND
    ((b.blocker_id=actor AND b.blocked_id=l.user_id) OR (b.blocked_id=actor AND b.blocker_id=l.user_id)))) INTO result;
 ELSIF p_kind='horse_offer' THEN
 SELECT EXISTS(SELECT 1
  FROM public.horse_offers h JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=h.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
 WHERE h.id=p_id::uuid AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers vh WHERE vh.viewer_user_id=actor AND vh.hidden_until>statement_timestamp() AND vh.provider_identity_id=h.identity_id) AND horse_publication_private.is_public(h.id)
   AND (p_transaction_kind IS NULL OR
    CASE h.offer_type WHEN 'lease' THEN 'rent' WHEN 'sale' THEN 'sale' WHEN 'wanted' THEN 'wanted'
     WHEN 'free_transfer' THEN 'free_transfer' END=p_transaction_kind)
   AND (cat IS NULL OR cat='horses') AND (sub IS NULL OR h.offer_type=sub) AND detail IS NULL AND cond IS NULL
   AND (q='' OR to_tsvector('pg_catalog.simple'::regconfig,coalesce(h.title,'')||' '||coalesce(h.description,'')||' '||
    coalesce(h.breed,'')||' '||coalesce(h.discipline,'')||' '||coalesce(h.details#>>'{wanted,preferred_breed}',''))@@query)
   AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL AND
    ((b.blocker_id=actor AND b.blocked_id=h.created_by_user_id) OR (b.blocked_id=actor AND b.blocker_id=h.created_by_user_id)))) INTO result;
 ELSIF p_kind='service' THEN
 SELECT EXISTS(SELECT 1 FROM public.services s WHERE s.id=p_id::uuid
  AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers vh WHERE vh.viewer_user_id=actor
    AND vh.hidden_until>statement_timestamp() AND vh.provider_identity_id=s.identity_id)
  AND service_publication_private.is_public(s.id) AND service_publication_private.visible_to_viewer(s.id)
  AND (cat IS NULL OR s.category=cat) AND (sub IS NULL OR s.subcategory=sub)
  AND (q='' OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(lower(q),'\s+') token
   WHERE token<>'' AND position(token IN lower(concat_ws(' ',s.title,s.description,s.category,s.subcategory,s.country,s.city,s.location)))=0))) INTO result;
 ELSIF p_kind='job' THEN
 SELECT EXISTS(SELECT 1 FROM public.jobs j WHERE j.id=p_id::uuid AND j.status='published'
  AND jobs_private.is_public(j) AND jobs_private.visible_to_viewer(j.identity_id)
  AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers vh WHERE vh.viewer_user_id=actor
    AND vh.hidden_until>statement_timestamp() AND vh.provider_identity_id=j.identity_id)
  AND (cat IS NULL OR j.category=cat)
  AND (CASE WHEN f->>'view'='remote' THEN j.workplace_type='remote' ELSE j.workplace_type IN ('on_site','hybrid') END)
  AND (f->>'workplace_type' IS NULL OR j.workplace_type=f->>'workplace_type')
  AND (f->>'employment_type' IS NULL OR ((f->>'employment_type'='employment' AND j.employment_type IS DISTINCT FROM 'task') OR j.employment_type=f->>'employment_type'))
  AND (f->>'working_time' IS NULL OR j.working_time=f->>'working_time')
  AND (q='' OR jobs_private.search_document(j.title,j.description,j.category,j.city,j.country_code)@@query)) INTO result;
 ELSE RETURN false;
 END IF;
 RETURN coalesce(result,false);
END $fn$;

CREATE FUNCTION discovery_private.card(p_kind text,p_id text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE result jsonb;
BEGIN
 IF p_kind='listing' THEN
  SELECT    jsonb_build_object('content_type','listing','content_id',l.id::text,'offer_type',NULL,
    'terms',listing_terms_private.project_terms(terms.transaction_kind,terms.rental_period),
    'title',l.title,'description_preview',left(l.description,280),
    'price',public.listing_price_read_model_v1(l.price_kind,l.price_amount,l.currency,l.price_revision,l.price),
    'category',l.category,'subcategory',l.subcategory,
    'detail_category',CASE WHEN jsonb_typeof(l.details->'detailCategory')='string' THEN l.details->>'detailCategory' END,
    'condition',l.condition,'country',l.country,'city',l.city,
    'image_url',coalesce(img.thumb_url,img.medium_url,img.original_url,l.image),
    'seller_name',ip.display_name,'seller_slug',ip.slug,'seller_avatar_url',CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END,'seller_type',i.type,'created_at',l.created_at)
  INTO result FROM public.listings l
  LEFT JOIN listing_terms_private.listing_terms terms ON terms.listing_id=l.id
  JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=l.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL(SELECT li.thumb_url,li.medium_url,li.original_url FROM public.listing_images li WHERE li.listing_id=l.id
   ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,li.created_at ASC NULLS LAST,li.id LIMIT 1) img ON true
  WHERE l.id=p_id::bigint;
 ELSIF p_kind='horse_offer' THEN
  SELECT    jsonb_build_object('content_type','horse_offer','content_id',h.id,'offer_type',h.offer_type,'terms',NULL,
    'title',h.title,'description_preview',left(h.description,280),'price',horse_publication_private.public_price(h),
    'category','horses','subcategory',h.offer_type,'detail_category',NULL,'condition',NULL,'country','EE',
    'city',CASE WHEN h.offer_type='wanted' THEN h.details#>>'{wanted,search_area,city_or_municipality}' ELSE h.city END,
    'image_url',img.original_url,'seller_name',ip.display_name,'seller_slug',ip.slug,
    'seller_avatar_url',CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END,'seller_type',i.type,'created_at',h.created_at)
  INTO result FROM public.horse_offers h JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=h.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL(SELECT im.original_url FROM public.horse_offer_images im WHERE im.horse_offer_id=h.id
   ORDER BY im.is_primary DESC,im.sort_order,im.created_at,im.id LIMIT 1) img ON true
  WHERE h.id=p_id::uuid;
 ELSIF p_kind='service' THEN
  SELECT service_publication_private.public_fields(s) INTO result FROM public.services s WHERE s.id=p_id::uuid;
 ELSIF p_kind='job' THEN
  SELECT jobs_private.public_fields(j) INTO result FROM public.jobs j WHERE j.id=p_id::uuid;
 END IF;
 RETURN result;
END $fn$;

REVOKE ALL ON FUNCTION discovery_private.eligible(text,text,jsonb,uuid),discovery_private.card(text,text)
 FROM PUBLIC,anon,authenticated,service_role;
