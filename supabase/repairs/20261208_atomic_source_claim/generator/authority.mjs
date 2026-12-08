// Preserve actual schema and authorization metadata, not synthetic row values.
import {acl,fnFacts,relationFacts,array,hash,quote} from '../../20261122_job_owner_read_lock/generator/core.mjs';
export const schemas=['public','auth','storage','listing_publication_private','horse_publication_private',
 'service_publication_private','account_lifecycle_private'];
export const lockRelations=['public.profiles','public.identities','public.business_accounts','public.business_members',
 'public.publication_policy_documents','public.user_publication_policy_acceptances',
 'listing_publication_private.hosted_preview_settings','listing_publication_private.hosted_preview_actors',
 'listing_publication_private.attempts','listing_publication_private.slots','listing_publication_private.objects',
 'listing_publication_private.multipart_sessions','listing_publication_private.web_images',
 'storage.objects','storage.buckets'];
export function authoritySql(target){return `WITH relations AS MATERIALIZED (
 SELECT n.nspname||'.'||c.relname name,${relationFacts}||jsonb_build_object(
 'persistence',c.relpersistence,'options',c.reloptions,'partition_key',pg_get_partkeydef(c.oid),
 'partition_bound',pg_get_expr(c.relpartbound,c.oid),
 'inherits',(SELECT coalesce(jsonb_agg(i.inhparent::regclass::text ORDER BY i.inhseqno),'[]'::jsonb) FROM pg_inherits i WHERE i.inhrelid=c.oid),
 'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.rulename,'definition',pg_get_ruledef(r.oid)) ORDER BY r.rulename COLLATE "C"),'[]'::jsonb)
 FROM pg_rewrite r WHERE r.ev_class=c.oid)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname=ANY(${array(schemas)}) AND c.relkind IN('r','p','v','m','f')
),functions AS MATERIALIZED (
 SELECT p.oid::regprocedure::text signature,${fnFacts}||jsonb_build_object(
 'kind',p.prokind,'returns_set',p.proretset,'cost',p.procost,'rows',p.prorows,
 'support',p.prosupport::regproc::text,'variadic',p.provariadic::regtype::text,
 'argument_modes',p.proargmodes,'transforms',p.protrftypes::text,
 'definition_sha256',${hash('pg_get_functiondef(p.oid)')}) facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE p.prokind IN('f','p') AND n.nspname||'.'||p.proname<>${quote(target.split('(')[0])}
 AND (n.nspname=ANY(${array(schemas)}) OR EXISTS(SELECT 1 FROM pg_event_trigger e WHERE e.evtfoid=p.oid)
 OR EXISTS(SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace s ON s.oid=c.relnamespace
 WHERE t.tgfoid=p.oid AND s.nspname=ANY(${array(schemas)})))
),observed AS MATERIALIZED (
 SELECT jsonb_build_object(
 'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM relations),
 'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM functions),
 'schemas',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),
 'acl',${acl("coalesce(n.nspacl,acldefault('n',n.nspowner))")}) ORDER BY n.nspname COLLATE "C"),'[]'::jsonb)
 FROM pg_namespace n WHERE n.nspname=ANY(${array(schemas)})),
 'roles',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.rolname,'super',r.rolsuper,'inherit',r.rolinherit,
 'create_role',r.rolcreaterole,'create_db',r.rolcreatedb,'login',r.rolcanlogin,'replication',r.rolreplication,
 'bypass_rls',r.rolbypassrls,'connection_limit',r.rolconnlimit,'valid_until',r.rolvaliduntil,
 'config_sha256',${hash('to_jsonb(r.rolconfig)')}) ORDER BY r.rolname COLLATE "C"),'[]'::jsonb) FROM pg_roles r),
 'memberships',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(m.roleid),
 'member',pg_get_userbyid(m.member),'grantor',pg_get_userbyid(m.grantor),'admin',m.admin_option,
 'inherit',m.inherit_option,'set',m.set_option) ORDER BY pg_get_userbyid(m.roleid) COLLATE "C",
 pg_get_userbyid(m.member) COLLATE "C",pg_get_userbyid(m.grantor) COLLATE "C"),'[]'::jsonb) FROM pg_auth_members m),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(d.defaclrole),
 'schema',coalesce(n.nspname,'*'),'type',d.defaclobjtype,'acl',${acl('d.defaclacl')})
 ORDER BY pg_get_userbyid(d.defaclrole) COLLATE "C",coalesce(n.nspname,'*') COLLATE "C",d.defaclobjtype),'[]'::jsonb)
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
 WHERE d.defaclnamespace=0 OR n.nspname=ANY(${array(schemas)})),
 'role_database_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END,
 'database',CASE WHEN s.setdatabase=0 THEN 'ALL' ELSE current_database() END,'settings_sha256',${hash('to_jsonb(s.setconfig)')})
 ORDER BY s.setdatabase=0,CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END COLLATE "C"),'[]'::jsonb)
 FROM pg_db_role_setting s WHERE s.setdatabase=0 OR s.setdatabase=(SELECT oid FROM pg_database WHERE datname=current_database())),
 'event_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',e.evtname,'event',e.evtevent,
 'owner',pg_get_userbyid(e.evtowner),'function',e.evtfoid::regprocedure::text,'enabled',e.evtenabled,'tags',e.evttags)
 ORDER BY e.evtname COLLATE "C"),'[]'::jsonb) FROM pg_event_trigger e)) authority_facts,
 (${minimumContractSql(target)}) authority_contract_ready
),measured AS (SELECT *,${hash('authority_facts')} authority_sha256 FROM observed)
 SELECT authority_facts,authority_contract_ready,authority_sha256 FROM measured`;}
export function minimumContractSql(target){return `current_user='postgres'
 AND current_setting('server_version_num')::integer>=170000
 AND current_setting('transaction_isolation')='read committed'
 AND NOT EXISTS(SELECT 1 FROM unnest(${array(lockRelations)}) r(name) WHERE to_regclass(r.name) IS NULL)
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1'
 AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolbypassrls AND NOT rolinherit)
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
 AND (pg_has_role(r.oid,'postgres','MEMBER') OR pg_has_role(r.oid,'selqiro_listing_final_writer_v1','MEMBER')))
 AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role']) r(name)
 WHERE has_schema_privilege(r.name,'listing_publication_private','USAGE') OR has_schema_privilege(r.name,'public','CREATE'))
 AND NOT EXISTS(SELECT 1 FROM (VALUES
 ('listing_publication_private.multipart_sessions','protect_multipart_session','listing_publication_private.protect_multipart_session()',31),
 ('listing_publication_private.multipart_sessions','protect_multipart_session_truncate','listing_publication_private.protect_multipart_session()',34),
 ('listing_publication_private.web_images','guard_horse_web_key','horse_publication_private.guard_image_request_key()',7),
 ('listing_publication_private.web_images','guard_service_web_key','service_publication_private.guard_image_request_key()',7),
 ('listing_publication_private.web_images','protect_web_image','listing_publication_private.protect_web_image()',27),
 ('listing_publication_private.web_images','protect_web_image_truncate','listing_publication_private.protect_web_image()',34)) e(relation_name,name,function_name,trigger_type)
 WHERE NOT EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass(e.relation_name) AND t.tgname=e.name
 AND t.tgfoid=to_regprocedure(e.function_name) AND t.tgtype=e.trigger_type AND t.tgenabled='O' AND NOT t.tgisinternal))
 AND NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.pronamespace='public'::regnamespace
 AND p.proname=${quote(target.split('(')[0].split('.')[1])} AND
 (p.prokind<>'f' OR p.proretset OR p.procost<>100 OR p.prorows<>0 OR p.prosupport<>0 OR p.provariadic<>0
 OR p.proargmodes IS NOT NULL OR p.protrftypes IS NOT NULL OR p.prosqlbody IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid
 AND d.refclassid='pg_extension'::regclass AND d.deptype='e')))`;}
