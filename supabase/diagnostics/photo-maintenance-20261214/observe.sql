
SET LOCAL statement_timeout='7s';
DO $observe$
DECLARE result jsonb:=current_setting('selqiro.photo_diagnostic_result')::jsonb;
 selected jsonb:=current_setting('selqiro.photo_diagnostic_internal')::jsonb;
 actor uuid; identity_id uuid; summary jsonb:=NULL; status text:='not_selected';
 error_code text:=NULL; started timestamptz:=clock_timestamp(); elapsed integer:=0;
BEGIN
 IF result#>>'{settings,metadata_status}'<>'ok' OR result#>>'{scope,definitions_match}'<>'true'
    OR (result#>>'{scope,limit_exceeded}')::boolean
    OR EXISTS(SELECT 1 FROM jsonb_each_text(result->'target') WHERE value<>'true')
    OR EXISTS(SELECT 1 FROM jsonb_each_text(result#>'{settings,hosted}') WHERE value IS DISTINCT FROM 'true') THEN
  status:='skipped';
 ELSIF jsonb_array_length(selected)>=__SLOT__ THEN
  actor:=(selected->(__SLOT__-1)->>'actor')::uuid;
  identity_id:=(selected->(__SLOT__-1)->>'identity')::uuid;
  BEGIN
   IF current_user<>'postgres' OR current_setting('transaction_read_only')<>'on' THEN
    RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_READ_ONLY_REQUIRED' USING ERRCODE='25006'; END IF;
   -- Refuse a scope changed since the metadata statement. No actor impersonation,
   -- active-identity setting, row locks, worker call, Storage API or object writes.
   IF NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_actors a
      JOIN public.profiles p ON p.id=a.actor_user_id JOIN public.identities i ON i.id=p.active_identity_id
      WHERE a.actor_user_id=actor AND p.active_identity_id=identity_id AND i.status='active') THEN
    RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_SCOPE_CHANGED' USING ERRCODE='40001'; END IF;
   EXECUTE $summary$__SUMMARY_QUERY__$summary$ INTO summary USING actor,identity_id;
   status:='ok';
  EXCEPTION WHEN query_canceled THEN
   status:='query_canceled'; error_code:=SQLSTATE; summary:=NULL;
  WHEN OTHERS THEN
   status:='error'; error_code:=SQLSTATE; summary:=NULL;
  END;
  elapsed:=greatest(0,least(60000,floor(extract(epoch FROM clock_timestamp()-started)*1000)))::integer;
 END IF;
 result:=jsonb_set(result,'{observations}',(result->'observations')||jsonb_build_array(jsonb_build_object(
  'slot',__SLOT__,'status',status,'sqlstate',error_code,'elapsed_ms',elapsed,'summary',summary)));
 PERFORM set_config('selqiro.photo_diagnostic_result',result::text,true);
END $observe$;
