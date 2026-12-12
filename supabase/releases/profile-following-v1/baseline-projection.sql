-- `observed` is the accepted audit's bounded catalogue object. Ignore OIDs and
-- descriptive bodies; keep their hashes, structural evidence and exact grants.
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(
  (f - ARRAY['oid','definition','effective','acl']) || jsonb_build_object(
   'acl',(SELECT coalesce(jsonb_agg(a ORDER BY a->>'grantee' COLLATE "C",a->>'grantor' COLLATE "C",a->>'privilege' COLLATE "C"),'[]'::jsonb) FROM jsonb_array_elements(f->'acl') a),
   'effective',(SELECT coalesce(jsonb_agg(a ORDER BY a->>'role'),'[]'::jsonb) FROM jsonb_array_elements(f->'effective') a WHERE a->>'role' IN ('anon','authenticated','service_role')))
  ORDER BY f->>'signature' COLLATE "C") FROM jsonb_array_elements(observed->'functions') f),
 'relations',(SELECT jsonb_agg(
  (r - ARRAY['oid','effective','acl','columns']) || jsonb_build_object(
   'acl',(SELECT coalesce(jsonb_agg(a ORDER BY a->>'grantee' COLLATE "C",a->>'grantor' COLLATE "C",a->>'privilege' COLLATE "C"),'[]'::jsonb) FROM jsonb_array_elements(r->'acl') a),
   'columns',(SELECT jsonb_agg(c-'effective' ORDER BY (c->>'number')::integer) FROM jsonb_array_elements(r->'columns') c),
   'effective',CASE WHEN r->>'name'='public.store_follows' THEN
    (SELECT jsonb_agg(a ORDER BY a->>'role') FROM jsonb_array_elements(r->'effective') a WHERE a->>'role' IN ('anon','authenticated','service_role')) ELSE NULL END)
  ORDER BY r->>'name' COLLATE "C") FROM jsonb_array_elements(observed->'relations') r),
 'schemas',(SELECT jsonb_agg((s - ARRAY['effective','acl'])||jsonb_build_object(
  'acl',(SELECT coalesce(jsonb_agg(a ORDER BY a->>'grantee' COLLATE "C",a->>'grantor' COLLATE "C",a->>'privilege' COLLATE "C"),'[]'::jsonb) FROM jsonb_array_elements(s->'acl') a))
  ORDER BY s->>'name' COLLATE "C") FROM jsonb_array_elements(observed->'schemas') s),
 'roles',(SELECT jsonb_agg(r ORDER BY r->>'name') FROM jsonb_array_elements(observed->'roles') r WHERE r->>'name' IN ('anon','authenticated','service_role')),
 'api_role_memberships',(SELECT coalesce(jsonb_agg(m ORDER BY m->>'role',m->>'member',m->>'grantor'),'[]'::jsonb) FROM jsonb_array_elements(observed->'memberships') m WHERE m->>'member' IN ('anon','authenticated','service_role')),
 'store_follows',observed->'store_follows',
 'triggers',observed->'triggers','triggers_overflow',observed->'triggers_overflow',
 'unexpected_overloads',observed->'unexpected_overloads','unexpected_overloads_overflow',observed->'unexpected_overloads_overflow',
 'roles_overflow',observed->'roles_overflow','output_overflow',observed->'output_overflow','memberships_overflow',observed->'memberships_overflow'
) AS result;
