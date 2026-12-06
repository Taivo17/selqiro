WITH names(signature) AS (VALUES ('public.claim_listing_account_source_cleanup_v1(uuid,uuid)'),('public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)')), facts AS (
 SELECT n.signature,jsonb_build_object(
  'signature',n.signature,'owner',pg_get_userbyid(p.proowner),'language',l.lanname,
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'security_definer',p.prosecdef,'volatility',p.provolatile,'configuration',p.proconfig,
  'kind',p.prokind,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'arguments',p.proargnames,'return_type',p.prorettype::regtype::text,
  'returns_set',p.proretset,'cost',p.procost,'rows',p.prorows,
  'default_count',p.pronargdefaults,'argument_modes',p.proargmodes,
  'support_function',p.prosupport::oid::bigint,'binary',p.probin,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type)
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a)) AS fact
 FROM names n LEFT JOIN pg_proc p ON p.oid=to_regprocedure(n.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
)
SELECT jsonb_agg(fact ORDER BY signature) AS contract FROM facts;
