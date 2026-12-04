-- No new generic worker grants, API schema exposure or Storage privileges.
REVOKE ALL ON FUNCTION
 listing_publication_private.terminal_upload_lineage_v1(uuid),
 listing_publication_private.terminal_upload_absent_v1(uuid),
 listing_publication_private.protect_terminal_web_cleanup_receipt_v1(),
 listing_publication_private.hosted_terminal_web_deleted_v1(uuid),
 listing_publication_private.lock_account_terminal_actor_v1(uuid,uuid),
 listing_publication_private.lock_account_terminal_cleanup_context_v1(uuid,uuid),
 listing_publication_private.account_terminal_cleanup_eligible_v1(uuid,uuid),
 public.claim_listing_account_terminal_cleanup_v1(uuid,uuid),
 public.record_listing_account_terminal_cleanup_v1(uuid,uuid,uuid,uuid,text)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION
 listing_publication_private.terminal_upload_lineage_v1(uuid),
 listing_publication_private.terminal_upload_absent_v1(uuid),
 listing_publication_private.protect_terminal_web_cleanup_receipt_v1(),
 listing_publication_private.hosted_terminal_web_deleted_v1(uuid),
 listing_publication_private.lock_account_terminal_actor_v1(uuid,uuid),
 listing_publication_private.lock_account_terminal_cleanup_context_v1(uuid,uuid),
 listing_publication_private.account_terminal_cleanup_eligible_v1(uuid,uuid)
 TO selqiro_listing_final_writer_v1;
GRANT SELECT,INSERT ON listing_publication_private.terminal_web_cleanup_receipts_v1 TO selqiro_listing_final_writer_v1;
CREATE POLICY terminal_web_cleanup_receipt_writer_v1 ON listing_publication_private.terminal_web_cleanup_receipts_v1
 FOR ALL TO selqiro_listing_final_writer_v1 USING(true) WITH CHECK(true);
GRANT EXECUTE ON FUNCTION public.claim_listing_account_terminal_cleanup_v1(uuid,uuid),
 public.record_listing_account_terminal_cleanup_v1(uuid,uuid,uuid,uuid,text) TO service_role;
GRANT CREATE ON SCHEMA public TO selqiro_listing_final_writer_v1;
ALTER FUNCTION public.claim_listing_account_terminal_cleanup_v1(uuid,uuid) OWNER TO selqiro_listing_final_writer_v1;
ALTER FUNCTION public.record_listing_account_terminal_cleanup_v1(uuid,uuid,uuid,uuid,text) OWNER TO selqiro_listing_final_writer_v1;
REVOKE CREATE ON SCHEMA public FROM selqiro_listing_final_writer_v1;
COMMENT ON TABLE listing_publication_private.terminal_web_cleanup_receipts_v1 IS
 'Exact completed hosted WEB logical-deletion receipt after scoped terminal DELETE/fresh absent GET; not a physical-volume receipt.';
