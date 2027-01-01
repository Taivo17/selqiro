-- Read-only. Same checks as release.sql. Do not retry a write on an ambiguous response.
WITH
source_ok AS (
 SELECT current_user='postgres'
   AND to_regclass('provider_controls_private.hidden_providers') IS NOT NULL
   AND to_regclass('public.user_blocks') IS NOT NULL
   AND to_regclass('public.listings') IS NOT NULL
   AND NOT EXISTS (
    SELECT 1 FROM (VALUES
      ('auth.uid()','supabase_auth_admin',false,'9ab5ea099e74ec09e83b1505c51a3647791195aed7c742dcc3f257dfc7d2f300'),
      ('auth.role()','supabase_auth_admin',false,'925a4caecb62a7b1f09af87e75465847e16ea0c2c13207448c2c1c180ab2b215'),
      ('profile_location_private.lock_owner(uuid,uuid)','postgres',true,'2c3d19e4d5ffdf5795f292e3dbd966eee70cde41608914a27541d0703e97d4c3'),
      ('profile_location_private.require_account(uuid)','postgres',true,'03317fdf740621f3ffb917db41fbe60372c30e1cb41dae515db7dbd6f6f2855a'),
      ('account_lifecycle_private.account_is_available(uuid)','postgres',true,'48cca55f640923a39723e34a1034695f06affb874efde6af1d8bc0103f5d112d'),
      ('public.get_public_listing_detail_v1(text)','postgres',true,'bb2df1a1e7d972d00a90f4d4fe68a3feb007e4497a1917e7be8f205b0f66e5f7')
    ) v(signature,owner_name,definer,pin)
    LEFT JOIN pg_catalog.pg_proc p ON p.oid=to_regprocedure(v.signature)
    WHERE pg_get_userbyid(p.proowner) IS DISTINCT FROM v.owner_name
     OR p.prosecdef IS DISTINCT FROM v.definer
     OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') IS DISTINCT FROM v.pin
   ) AS ok
),
schedule AS (
 -- Look only for this exact private task. An existing job is never overwritten.
 SELECT CASE
  WHEN NOT EXISTS(SELECT 1 FROM pg_catalog.pg_extension WHERE extname='pg_cron') THEN 'on_access'
  WHEN to_regclass('cron.job') IS NULL OR to_regprocedure('cron.schedule(text,text,text)') IS NULL
    OR NOT EXISTS(SELECT 1 FROM pg_catalog.pg_depend d JOIN pg_catalog.pg_extension x ON d.refobjid=x.oid
      WHERE d.objid=to_regprocedure('cron.schedule(text,text,text)') AND d.classid='pg_catalog.pg_proc'::regclass
       AND d.refclassid='pg_catalog.pg_extension'::regclass AND d.deptype='e' AND x.extname='pg_cron')
    THEN 'unknown'
  ELSE (xpath('//mode/text()',query_to_xml($readjob$
    SELECT CASE WHEN count(*)=0 THEN 'empty'
     WHEN count(*)=1 AND bool_and(active AND username='postgres' AND database=current_database()
       AND schedule='*/10 * * * *' AND command='SELECT saved_listings_private.sweep(2000)')
     THEN 'pg_cron' ELSE 'unknown' END AS mode
    FROM cron.job WHERE jobname='selqiro_saved_listings_expiry_v1'
   $readjob$,false,true,'')))[1]::text
 END AS mode
),
objects AS (
 SELECT to_regnamespace('saved_listings_private') AS ns,
   to_regclass('saved_listings_private.entries') AS tab,
   to_regprocedure('public.saved_listings_v1(text,text,text,text,text)') AS rpc,
   (SELECT count(*) FROM pg_catalog.pg_proc WHERE pronamespace='public'::regnamespace
     AND proname='saved_listings_v1') AS signatures,
   (SELECT oid FROM pg_catalog.pg_trigger WHERE tgrelid=to_regclass('public.listings')
     AND tgname='saved_listings_invalidate_v1') AS trigger_oid
),
installation AS (
 SELECT CASE
  WHEN NOT src.ok THEN 'stop'
  WHEN os.ns IS NULL AND os.signatures=0 AND os.trigger_oid IS NULL AND s.mode IN ('on_access','empty') THEN 'ready'
  WHEN os.ns IS NOT NULL AND os.signatures=1 AND os.rpc IS NOT NULL AND os.tab IS NOT NULL
   AND s.mode IN ('on_access','pg_cron')
   AND EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid=os.tab AND relrowsecurity AND relowner='postgres'::regrole)
   AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_policy WHERE polrelid=os.tab)
   AND NOT EXISTS(SELECT 1 FROM (VALUES('authenticated'),('anon'),('service_role')) AS rolecheck(name)
     WHERE has_schema_privilege(name,os.ns,'USAGE,CREATE') OR has_table_privilege(name,os.tab,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
       OR has_function_privilege(name,os.rpc,'EXECUTE') IS DISTINCT FROM (name='authenticated')
       OR EXISTS(SELECT 1 FROM pg_catalog.pg_proc p WHERE p.pronamespace=os.ns AND has_function_privilege(name,p.oid,'EXECUTE')))
   AND (SELECT count(*) FROM pg_catalog.pg_constraint WHERE conrelid=os.tab AND contype='f' AND confdeltype='c'
     AND confrelid IN (to_regclass('auth.users'),to_regclass('public.identities'),to_regclass('public.listings'))) = 3
   AND (SELECT count(*) FROM pg_catalog.pg_index WHERE indrelid=os.tab AND indisvalid AND indisready)=4
   AND EXISTS(SELECT 1 FROM pg_catalog.pg_trigger WHERE oid=os.trigger_oid AND tgenabled IN ('O','A')
     AND tgfoid=to_regprocedure('saved_listings_private.listing_changed()') AND tgtype=17)
   AND (SELECT count(*) FROM pg_catalog.pg_proc WHERE pronamespace=os.ns)=4
   AND NOT EXISTS (
    SELECT 1 FROM (VALUES
      ('saved_listings_private.sweep(integer)','faec4dcc24d0cd84e6f8c10d2c1f4192c12303063f315c2f4307091402a12abc'),
      ('saved_listings_private.listing_changed()','a431c915a6fb569485f84b2f8e399b53d51e8300d4bf488476e3fdfd1389dd09'),
      ('saved_listings_private.detail(uuid,bigint)','630874ea8ad454119e7422604f218dcbbb23d783130de7faed186e4a2600839d'),
      ('saved_listings_private.page(uuid,uuid,text)','ec2be8c93d260ca77ed77eda9d9fe4e155a9b5355c69bfb24d2e1d473b009e50'),
      ('public.saved_listings_v1(text,text,text,text,text)','e3ce41089ab69a2320c3c3fa4259924e50e5f9a20c2feddc921860d9049ef7dd')
    ) v(signature,pin)
    LEFT JOIN pg_catalog.pg_proc p ON p.oid=to_regprocedure(v.signature)
    WHERE p.proowner IS DISTINCT FROM 'postgres'::regrole OR p.prosecdef IS DISTINCT FROM true
      OR ('search_path=pg_catalog'=ANY(p.proconfig)) IS DISTINCT FROM true
      OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') IS DISTINCT FROM v.pin
   ) THEN 'applied' ELSE 'stop' END AS result,
   CASE WHEN s.mode='empty' THEN 'pg_cron' ELSE coalesce(s.mode,'unknown') END AS cleanup
 FROM objects os CROSS JOIN schedule s CROSS JOIN source_ok src
)
SELECT 'verify'::text AS stage,'__RUN_NONCE__'::text AS run_nonce,CASE WHEN result='applied' THEN result ELSE 'stop' END AS result,cleanup FROM installation;
