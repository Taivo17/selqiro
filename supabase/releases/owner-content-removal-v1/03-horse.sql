-- Horse removal retires live content and gallery while retaining immutable
-- publication/audit lineage. It is not the ordinary archived status: the root
-- transaction creates a permanent receipt, and every live path checks it.
CREATE FUNCTION owner_content_removal_private.remove_horse(
 p_user uuid,p_identity uuid,p_id uuid,p_revision bigint)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE h public.horse_offers%ROWTYPE; command record; retained integer; t timestamptz:=clock_timestamp();
BEGIN
 PERFORM owner_content_removal_private.require_actor(p_user,p_identity);
 IF p_id IS NULL OR p_revision IS NULL OR p_revision<1 THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INPUT' USING ERRCODE='22023'; END IF;
 -- Publication locks its attempt before the canonical horse. Use that same
 -- order for all existing command lineages, including unfinished photo edits.
 PERFORM 1 FROM listing_publication_private.attempts a
 JOIN horse_publication_private.commands c ON c.attempt_id=a.id
 WHERE c.horse_offer_id=p_id AND c.identity_id=p_identity ORDER BY a.id FOR UPDATE OF a;
 SELECT * INTO h FROM public.horse_offers WHERE id=p_id AND identity_id=p_identity FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'OWNER_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF h.edit_revision IS DISTINCT FROM p_revision
  OR owner_content_removal_private.is_removed('horse_offer',h.id) THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
 IF EXISTS(SELECT 1 FROM horse_publication_private.gallery g
  LEFT JOIN horse_publication_private.commands c ON c.attempt_id=g.attempt_id
  LEFT JOIN listing_publication_private.objects o ON o.id=g.object_id
  LEFT JOIN public.horse_offer_images i ON i.id=g.image_id
  WHERE g.horse_offer_id=h.id AND (c.horse_offer_id IS DISTINCT FROM h.id
   OR c.identity_id IS DISTINCT FROM h.identity_id OR c.state IS DISTINCT FROM 'published'
   OR o.attempt_id IS DISTINCT FROM g.attempt_id OR o.slot_id IS DISTINCT FROM g.slot_id
   OR o.kind IS DISTINCT FROM 'web' OR o.bucket_id IS DISTINCT FROM 'listing-publication-private'
   OR o.object_path IS DISTINCT FROM 'v1/'||g.attempt_id::text||'/'||g.slot_id::text||'/web-v1.webp'
   OR i.horse_offer_id IS DISTINCT FROM h.id OR i.identity_id IS DISTINCT FROM h.identity_id)) THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_MEDIA_UNCONFIRMED' USING ERRCODE='55000'; END IF;
 -- Close, do not replay, any prepared edit. Its exact queued paths and uncertain
 -- multipart writes remain under the already installed cleanup contracts.
 FOR command IN SELECT c.attempt_id FROM horse_publication_private.commands c
  WHERE c.horse_offer_id=h.id AND c.identity_id=h.identity_id AND c.state='prepared'
  ORDER BY c.attempt_id FOR UPDATE LOOP
  PERFORM listing_publication_private.close_locked_attempt(command.attempt_id,'cancelled');
  UPDATE horse_publication_private.commands SET state='cancelled' WHERE attempt_id=command.attempt_id;
 END LOOP;
 -- Unknown legacy references have no proven managed storage lineage. Retain an
 -- explicit count; never send arbitrary URLs or guessed paths to Storage.
 SELECT count(*)::integer INTO retained FROM public.horse_offer_images i
 LEFT JOIN horse_publication_private.gallery g ON g.image_id=i.id AND g.horse_offer_id=h.id
 WHERE i.horse_offer_id=h.id AND g.image_id IS NULL;
 IF h.image_url IS NOT NULL AND btrim(h.image_url)<>'' AND NOT EXISTS(
  SELECT 1 FROM public.horse_offer_images i WHERE i.horse_offer_id=h.id
   AND h.image_url IN(i.original_url,i.medium_url,i.thumb_url)) THEN retained:=retained+1; END IF;
 -- Queue exact managed WEB keys before CASCADE removes their live membership.
 INSERT INTO listing_publication_private.cleanup(object_id,bucket_id,object_path,reason,state,enqueued_at)
 SELECT o.id,o.bucket_id,o.object_path,'published_image_removed',listing_publication_private.object_cleanup_state(o.id),t
 FROM horse_publication_private.gallery g JOIN listing_publication_private.objects o ON o.id=g.object_id
 WHERE g.horse_offer_id=h.id ON CONFLICT(object_id) DO NOTHING;
 DELETE FROM public.horse_offer_images WHERE horse_offer_id=h.id AND identity_id=h.identity_id;
 UPDATE public.horse_offers SET status='archived',archived_at=t,image_url=NULL,updated_by_user_id=p_user
 WHERE id=h.id AND identity_id=h.identity_id AND edit_revision=p_revision;
 IF NOT FOUND THEN RAISE EXCEPTION 'OWNER_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
 RETURN retained;
END;
$fn$;
REVOKE ALL ON FUNCTION owner_content_removal_private.remove_horse(uuid,uuid,uuid,bigint)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE TRIGGER owner_removal_horse_canonical BEFORE INSERT OR UPDATE ON public.horse_offers
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.reject_removed_write('horse_offer','id');
CREATE TRIGGER owner_removal_horse_images BEFORE INSERT OR UPDATE ON public.horse_offer_images
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.reject_removed_write('horse_offer','horse_offer_id');
CREATE TRIGGER owner_removal_horse_commands BEFORE INSERT OR UPDATE ON horse_publication_private.commands
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.reject_removed_write('horse_offer','horse_offer_id');
CREATE TRIGGER owner_removal_horse_events BEFORE INSERT ON public.horse_offer_publication_events
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.reject_removed_write('horse_offer','horse_offer_id');

-- Retained owner projections, with the removal predicate applied before
-- pagination. This also covers v2/v3 wrappers without filtering client data.
create or replace function
  public.get_my_marketplace_items_v1(
    p_result_limit integer default 30,
    p_result_offset integer default 0,
    p_status_filter text default 'all',
    p_search_query text default '',
    p_store_category_filter uuid default null
  )
returns table (
  content_type text,
  content_id text,
  identity_id uuid,
  owner_user_id uuid,
  source_status text,
  lifecycle_status text,
  content_variant text,
  title text,
  description text,
  price_text text,
  price_amount numeric,
  price_type text,
  currency text,
  image_url text,
  category text,
  subcategory text,
  condition text,
  city text,
  region text,
  location_label text,
  active_until timestamptz,
  published_at timestamptz,
  created_at timestamptz,
  sort_at timestamptz,
  search_text text
)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $function$
  with request_context as materialized (
    select
      public.require_my_active_identity_v2()
        as active_identity_id,
      least(
        greatest(
          coalesce(p_result_limit, 30),
          1
        ),
        500
      ) as bounded_limit,
      least(
        greatest(
          coalesce(p_result_offset, 0),
          0
        ),
        1000000
      ) as bounded_offset,
      coalesce(
        nullif(
          lower(
            btrim(
              coalesce(p_status_filter, '')
            )
          ),
          ''
        ),
        'all'
      ) as normalized_status,
      btrim(
        coalesce(p_search_query, '')
      ) as normalized_search
  ),
  selected_category_scope as materialized (
    select scope.category_id
    from request_context context
    cross join lateral
      public.get_store_category_scope_ids(
        context.active_identity_id,
        p_store_category_filter
      ) scope
    where p_store_category_filter is not null
  )
  select
    item.content_type,
    item.content_id,
    item.identity_id,
    item.owner_user_id,
    item.source_status,
    item.lifecycle_status,
    item.content_variant,
    item.title,
    item.description,
    item.price_text,
    item.price_amount,
    item.price_type,
    item.currency,
    item.image_url,
    item.category,
    item.subcategory,
    item.condition,
    item.city,
    item.region,
    item.location_label,
    item.active_until,
    item.published_at,
    item.created_at,
    item.sort_at,
    item.search_text
  from request_context context
  join public.marketplace_item_projection_v1 item
    on item.identity_id =
      context.active_identity_id
  where (
    context.normalized_status = 'all'
    or item.source_status =
      context.normalized_status
    or item.lifecycle_status =
      context.normalized_status
    or (
      context.normalized_status = 'sold'
      and item.lifecycle_status = 'closed'
    )
  )
  and (
    context.normalized_search = ''
    or concat_ws(
      ' ',
      item.title,
      item.description,
      item.search_text,
      item.content_variant,
      item.category,
      item.subcategory,
      item.condition,
      item.city,
      item.region,
      item.location_label
    ) ilike
      '%' || context.normalized_search || '%'
  )
  and (
    p_store_category_filter is null
    or (
      item.content_type = 'listing'
      and exists (
        select 1
        from public.listing_store_categories
          relation
        join selected_category_scope scope
          on scope.category_id =
            relation.store_category_id
        where relation.listing_id::text =
          item.content_id
      )
    )
  )
  and case when item.content_type = 'horse_offer' then
    not owner_content_removal_private.is_removed('horse_offer',item.content_id::uuid) else true end
  order by
    item.sort_at desc nulls last,
    item.created_at desc,
    item.content_type,
    item.content_id desc
  limit (
    select context.bounded_limit
    from request_context context
  )
  offset (
    select context.bounded_offset
    from request_context context
  );
$function$;

create or replace function
  public.get_my_horse_offer_v1(
    p_offer_id uuid
  )
returns table (
  content_type text,
  content_id text,
  offer_id uuid,
  identity_id uuid,
  offer_type text,
  status text,
  market_country_code text,
  horse_location_country_code text,
  title text,
  description text,
  price_amount numeric,
  price_type text,
  currency text,
  image_url text,
  horse_name text,
  birth_year integer,
  sex text,
  breed text,
  color text,
  height_cm numeric,
  discipline text,
  training_level text,
  suitability text,
  health_notes text,
  behavior_notes text,
  city text,
  region text,
  location_text text,
  horse_lat double precision,
  horse_lng double precision,
  details jsonb,
  published_at timestamptz,
  held_at timestamptz,
  paused_at timestamptz,
  closed_at timestamptz,
  rejected_at timestamptz,
  archived_at timestamptz,
  active_until timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  images jsonb
)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $function$
  with request_context as materialized (
    select
      public.require_my_active_identity_v2()
        as active_identity_id
  )
  select
    'horse_offer'::text,
    offer.id::text,
    offer.id,
    offer.identity_id,
    offer.offer_type,
    offer.status,
    offer.market_country_code,
    offer.horse_location_country_code,
    offer.title,
    offer.description,
    offer.price_amount,
    offer.price_type,
    offer.currency,
    offer.image_url,
    offer.horse_name,
    offer.birth_year,
    offer.sex,
    offer.breed,
    offer.color,
    offer.height_cm,
    offer.discipline,
    offer.training_level,
    offer.suitability,
    offer.health_notes,
    offer.behavior_notes,
    offer.city,
    offer.region,
    offer.location_text,
    offer.horse_lat,
    offer.horse_lng,
    offer.details,
    offer.published_at,
    offer.held_at,
    offer.paused_at,
    offer.closed_at,
    offer.rejected_at,
    offer.archived_at,
    offer.active_until,
    offer.created_at,
    offer.updated_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id',
            image.id,
            'url',
            coalesce(
              image.medium_url,
              image.original_url,
              image.thumb_url
            ),
            'original_url',
            image.original_url,
            'medium_url',
            image.medium_url,
            'thumb_url',
            image.thumb_url,
            'is_primary',
            image.is_primary,
            'sort_order',
            image.sort_order
          )
          order by
            image.is_primary desc,
            image.sort_order,
            image.created_at,
            image.id
        )
        from public.horse_offer_images image
        where image.horse_offer_id =
          offer.id
          and image.identity_id =
            offer.identity_id
      ),
      '[]'::jsonb
    )
  from request_context context
  join public.horse_offers offer
    on offer.identity_id =
      context.active_identity_id
  where offer.id =
    p_offer_id
  and not owner_content_removal_private.is_removed('horse_offer',offer.id)
  limit 1;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_horse_offer_lifecycle_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_offer_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF p_offer_id IS NULL THEN RAISE EXCEPTION 'horse_offer_activity_invalid' USING ERRCODE='22023'; END IF;
 IF owner_content_removal_private.is_removed('horse_offer',p_offer_id) THEN
  RAISE EXCEPTION 'horse_offer_unavailable' USING ERRCODE='42501'; END IF;
 RETURN horse_publication_private.lifecycle_snapshot(p_offer_id,p_expected_user_id,p_expected_identity_id,false);
END $f$;

CREATE OR REPLACE FUNCTION horse_publication_private.is_public(p_offer uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT EXISTS(SELECT 1 FROM public.horse_offers h
  WHERE h.id=p_offer AND h.status='published'
   AND NOT owner_content_removal_private.is_removed('horse_offer',h.id)
   AND isfinite(horse_publication_private.effective_active_until(h))
   AND horse_publication_private.effective_active_until(h)>statement_timestamp()
   AND horse_publication_private.has_current_publication(h.id));
$f$;
