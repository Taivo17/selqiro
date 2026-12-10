import assert from 'node:assert/strict';
import {
  setup, declaration, bind, ids, uid, source,
} from '../discovery-location-v1/fixture.mjs';
export * from '../discovery-location-v1/fixture.mjs';

export const repairDirectory = 'supabase/repairs/20261210_discovery_publication_order/';
export const lifecycleSource = 'supabase/repairs/20261108_horse_lifecycle/01_lifecycle_core.sql';

export async function setupOrderFixture(db) {
  await setup(db);
  await db.exec(`ALTER TABLE public.horse_offers
    ADD COLUMN status text NOT NULL DEFAULT 'draft',
    ADD COLUMN published_at timestamptz,
    ADD COLUMN active_until timestamptz,
    ADD COLUMN updated_at timestamptz,
    ADD COLUMN edit_revision bigint NOT NULL DEFAULT 1;
    CREATE FUNCTION horse_publication_private.has_current_publication(p uuid)
    RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $fixture$
      SELECT coalesce((SELECT fixture_public AND published_at IS NOT NULL
        FROM public.horse_offers WHERE id=p),false)
    $fixture$;`);
  // Exact retained lifecycle predicates. Only full content/media-finality is a
  // synthetic fixture witness; this suite does not execute publication writers.
  // The earlier synthetic predicate names its argument `p`; PostgreSQL does
  // not allow CREATE OR REPLACE to rename it to retained `p_offer`.
  await db.exec('DROP FUNCTION horse_publication_private.is_public(uuid)');
  for (const name of ['horse_publication_private.effective_active_until', 'horse_publication_private.is_public']) {
    await db.exec(declaration(lifecycleSource, name));
  }
  await db.exec(`REVOKE ALL ON FUNCTION horse_publication_private.has_current_publication(uuid),
    horse_publication_private.effective_active_until(public.horse_offers),horse_publication_private.is_public(uuid)
    FROM PUBLIC,anon,authenticated,service_role;`);
}

export async function horse(db, n, {
  created = '2026-01-01T10:00:00Z', published = '2026-12-01T10:00:00Z',
  activeUntil = '2099-01-01T00:00:00Z', status = 'published', final = true,
  identity = ids.private, user = ids.owner, location = null,
} = {}) {
  const id = uid(n);
  await db.query(`INSERT INTO public.horse_offers(id,identity_id,created_by_user_id,
    created_at,title,description,offer_type,details,city,fixture_public,fixture_price,
    status,published_at,active_until,updated_at)
    VALUES($1,$2,$3,$4,'Synthetic horse','Synthetic description','sale','{}','Türi',$5,
      '{"kind":"fixed","amount":"100","currency":"EUR","period":null}',$6,$7,$8,$4)`,
  [id, identity, user, created, final, status, published, activeUntil]);
  if (location) await bind(db, 'horse_offer', id, location, identity, user);
  return id;
}

export async function clean(db) {
  await db.exec(`DELETE FROM offer_location_private.listing_locations;
    DELETE FROM offer_location_private.horse_locations;
    DELETE FROM offer_location_private.service_locations;
    DELETE FROM offer_location_private.job_locations;
    DELETE FROM public.listing_images;DELETE FROM listing_terms_private.listing_terms;
    DELETE FROM public.listings;DELETE FROM public.horse_offer_images;DELETE FROM public.horse_offers;
    DELETE FROM service_publication_private.activity;DELETE FROM service_publication_private.heads;
    DELETE FROM public.services;DELETE FROM public.jobs;
    DELETE FROM offer_location_private.command_locations;
    DELETE FROM public.user_blocks;DELETE FROM provider_controls_private.hidden_providers;
    UPDATE account_lifecycle_private.fixture_accounts SET available=true;
    UPDATE public.identities SET status='active';
    UPDATE profile_location_private.lookup_budget SET attempts=ARRAY[]::timestamptz[];
    UPDATE discovery_private.lookup_admission SET attempts=ARRAY[]::timestamptz[],provider_attempts=ARRAY[]::timestamptz[];
    SELECT set_config('fixture.actor','',false);`);
}

export const cardIds = page => page.items.map(x => x.card.content_id);
export const cardKeys = page => page.items.map(x => `${x.card.content_type}:${x.card.content_id}`);

export async function applyRepair(db) {
  await db.exec(source(repairDirectory + 'changes.sql'));
  await db.exec(source(repairDirectory + 'backfill.sql'));
}

export async function rowSnapshots(db) {
  const tables = ['public.horse_offers', 'public.listings', 'public.services', 'public.jobs',
    'public.horse_offer_images', 'public.listing_images',
    'offer_location_private.command_locations', 'offer_location_private.horse_locations',
    'offer_location_private.listing_locations', 'offer_location_private.service_locations',
    'offer_location_private.job_locations', 'service_publication_private.activity'];
  const out = {};
  for (const table of tables) {
    out[table] = (await db.query(`SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) rows FROM ${table} t`)).rows[0].rows;
  }
  return out;
}

export async function projectionRows(db, {omitSort = false, includeXmin = false} = {}) {
  const expression = omitSort ? "to_jsonb(o)-'sort_at'" : 'to_jsonb(o)';
  const xmin = includeXmin ? ", 'xmin', o.xmin::text" : '';
  return (await db.query(`SELECT jsonb_build_object('row',${expression}${xmin}) value
    FROM discovery_private.offers o ORDER BY kind,offer_id`)).rows.map(x => x.value);
}

export async function unchangedCatalog(db) {
  return (await db.query(`SELECT jsonb_build_object(
    'functions',(SELECT jsonb_agg(jsonb_build_object('signature',p.oid::regprocedure::text,
      'definition',pg_get_functiondef(p.oid),'owner',p.proowner::regrole::text,'acl',p.proacl::text) ORDER BY p.oid::regprocedure::text)
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='discovery_private'
       AND p.proname NOT IN ('refresh','search')),
    'target_authority',(SELECT jsonb_agg(jsonb_build_object('signature',p.oid::regprocedure::text,
      'owner',p.proowner::regrole::text,'acl',p.proacl::text,'config',p.proconfig,
      'definer',p.prosecdef,'volatility',p.provolatile) ORDER BY p.oid::regprocedure::text)
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='discovery_private' AND p.proname IN ('refresh','search')),
    'indexes',(SELECT jsonb_agg(indexdef ORDER BY indexname) FROM pg_indexes WHERE schemaname='discovery_private'),
    'triggers',(SELECT jsonb_agg(pg_get_triggerdef(t.oid) ORDER BY t.tgname) FROM pg_trigger t
      WHERE NOT t.tgisinternal AND (t.tgname LIKE '%discovery%')),
    'tables',(SELECT jsonb_agg(jsonb_build_object('name',c.relname,'owner',c.relowner::regrole::text,
      'acl',c.relacl::text,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity) ORDER BY c.relname)
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='discovery_private' AND c.relkind='r')
  ) value`)).rows[0].value;
}

export async function assertHorseTime(db, id, expected) {
  const row = (await db.query(`SELECT o.sort_at=$2::timestamptz AS matched,
    h.created_at,h.published_at,h.active_until FROM discovery_private.offers o
    JOIN public.horse_offers h ON h.id::text=o.offer_id WHERE o.kind='horse_offer' AND h.id=$1`, [id, expected])).rows[0];
  assert.equal(row?.matched, true);
  return row;
}
