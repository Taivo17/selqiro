-- The full fresh catalog is bound before mutation. The invariant authority
-- digest excludes only the 20 target table and 8 postgres default ACL tuples
-- which this repair is authorized to remove. Exact guards reject all other
-- table/default states before these hashes can authorize a write.
WITH raw AS (__CATALOG__), normalized AS (
 SELECT result, result || jsonb_build_object(
  'relations',(SELECT coalesce(jsonb_agg(
   CASE WHEN v->>'name' IN ('public.listings','public.listing_images','public.user_blocks')
    THEN v || jsonb_build_object('acl',(
     SELECT coalesce(jsonb_agg(g ORDER BY ord),'[]'::jsonb)
      FROM jsonb_array_elements(v->'acl') WITH ORDINALITY AS a(g,ord)
      WHERE NOT (g->>'grantee' IN ('anon','authenticated')
        AND g->>'grantor'='postgres' AND g->'grantable'='false'::jsonb
        AND g->>'privilege' IN ('TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'))))
    ELSE v END ORDER BY v->>'name'),'[]'::jsonb)
    FROM jsonb_array_elements(result->'relations') v),
  'default_acl',(SELECT coalesce(jsonb_agg(
   CASE WHEN v->>'owner'='postgres' AND v->>'namespace'='public' AND v->>'type'='r'
    THEN v || jsonb_build_object('acl',(
     SELECT coalesce(jsonb_agg(g ORDER BY ord),'[]'::jsonb)
      FROM jsonb_array_elements(v->'acl') WITH ORDINALITY AS a(g,ord)
      WHERE NOT (g->>'grantee' IN ('anon','authenticated')
        AND g->>'grantor'='postgres' AND g->'grantable'='false'::jsonb
        AND g->>'privilege' IN ('TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'))))
    ELSE v END ORDER BY v->>'owner',v->>'namespace',v->>'type'),'[]'::jsonb)
    FROM jsonb_array_elements(result->'default_acl') v)
 ) authority FROM raw
)
SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') target_fingerprint,
 encode(sha256(convert_to(authority::text,'UTF8')),'hex') authority_fingerprint FROM normalized;
