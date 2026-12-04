-- Catalog-only installed contract. Used before/after installation and by the
-- synthetic native fixture; never issues a cleanup claim or mutates a ledger.
WITH target_names(signature) AS (VALUES
 ('listing_publication_private.terminal_upload_lineage_v1(uuid)'),
 ('listing_publication_private.terminal_upload_absent_v1(uuid)'),
 ('listing_publication_private.protect_terminal_web_cleanup_receipt_v1()'),
 ('listing_publication_private.hosted_terminal_web_deleted_v1(uuid)'),
 ('listing_publication_private.multipart_object_fully_deleted(uuid)'),
 ('listing_publication_private.lock_account_terminal_actor_v1(uuid,uuid)'),
 ('listing_publication_private.lock_account_terminal_cleanup_context_v1(uuid,uuid)'),
 ('listing_publication_private.account_terminal_cleanup_eligible_v1(uuid,uuid)'),
 ('public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)'),
 ('public.record_listing_account_terminal_cleanup_v1(uuid,uuid,uuid,uuid,text)')
), function_facts AS (
 SELECT n.signature,jsonb_build_object('signature',n.signature,'owner',pg_get_userbyid(p.proowner),
  'language',l.lanname,'prosrc_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'security_definer',p.prosecdef,'volatility',p.provolatile,'configuration',p.proconfig,
  'kind',p.prokind,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'arguments',p.proargnames,'return_type',p.prorettype::regtype::text,'returns_set',p.proretset,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY a.grantee::regrole::text,a.privilege_type)
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a)) AS facts
 FROM target_names n LEFT JOIN pg_proc p ON p.oid=to_regprocedure(n.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
), receipt AS (
 SELECT jsonb_build_object('name','listing_publication_private.terminal_web_cleanup_receipts_v1',
  'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'type',k.contype,'definition',pg_get_constraintdef(k.oid),
    'validated',k.convalidated,'deferrable',k.condeferrable,'deferred',k.condeferred) ORDER BY k.conname)
   FROM pg_constraint k WHERE k.conrelid=c.oid),
  'policies',(SELECT jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,
    'roles',(SELECT jsonb_agg(r::regrole::text ORDER BY r::regrole::text) FROM unnest(p.polroles) r),
    'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.polname)
   FROM pg_policy p WHERE p.polrelid=c.oid),
  'triggers',(SELECT jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,'definition',pg_get_triggerdef(t.oid)) ORDER BY t.tgname)
   FROM pg_trigger t WHERE t.tgrelid=c.oid AND NOT t.tgisinternal),
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY a.grantee::regrole::text,a.privilege_type)
   FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a)) AS facts
 FROM pg_class c WHERE c.oid=to_regclass('listing_publication_private.terminal_web_cleanup_receipts_v1')
), view_names(name) AS (VALUES
 ('listing_publication_private.hosted_storage_objects'),
 ('listing_publication_private.hosted_s3_multipart_uploads'),
 ('listing_publication_private.hosted_s3_multipart_uploads_parts')
), view_facts AS (
 SELECT n.name,jsonb_build_object('name',n.name,'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,
  'options',c.reloptions,'definition_sha256',encode(sha256(convert_to(pg_get_viewdef(c.oid),'UTF8')),'hex')) AS facts
 FROM view_names n LEFT JOIN pg_class c ON c.oid=to_regclass(n.name)
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(facts ORDER BY signature) FROM function_facts),
 'receipt',(SELECT facts FROM receipt),
 'metadata_views',(SELECT jsonb_agg(facts ORDER BY name) FROM view_facts)) AS contract;
