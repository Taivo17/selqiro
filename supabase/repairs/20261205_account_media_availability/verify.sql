-- Read-only current catalog, fixed project/instance. No account/content rows read.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '15s';
SET LOCAL lock_timeout = '2s';
SET LOCAL idle_in_transaction_session_timeout = '20s';
SET LOCAL transaction_timeout = '30s';
SET LOCAL search_path = pg_catalog, pg_temp;
WITH expected AS MATERIALIZED (
 SELECT $before$[{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_attempt uuid, p_ordinal integer, p_public boolean, p_identity uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"horse_publication_private.media_binding(uuid,integer,boolean,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":2220,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"30c1842199b7865841214579b1f06cbc79978cbd157c99059c6d858e07b3cf2b","definition_bytes":2479,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"6d561a61d0e1c3f9f693a7facc0e845abd0f612a57c760615ea4d9b05ae17c8f","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_attempt uuid, p_ordinal integer, p_public boolean, p_identity uuid"},{"acl":"{postgres=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_attempt_id uuid, p_ordinal integer","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp"],"signature":"public.get_public_listing_media_binding_v1(uuid,integer)","volatility":"v","result_type":"jsonb","prosrc_bytes":1837,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"6e0338e89b36e60ac123488120923c69d30774c37c09eed0725e8456bd8e91a9","definition_bytes":2082,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"6ae566f24c5f2f0e77a221e361ffff07840b34d7ac3494041942e6b6033903e0","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":true}],"identity_arguments":"p_attempt_id uuid, p_ordinal integer"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_attempt uuid, p_ordinal integer, p_public boolean, p_identity uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"service_publication_private.media_binding(uuid,integer,boolean,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":2197,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"e991655208792f052d314e83feabfe1f4535fdd2dd9ed13b4b02a83406302790","definition_bytes":2458,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"df355897813f533037867e93b2ccaf154eda643a5cc369b40b24506ce48dd2f0","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_attempt uuid, p_ordinal integer, p_public boolean, p_identity uuid"}]$before$::jsonb AS before_catalog,
        $after$[{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_attempt uuid, p_ordinal integer, p_public boolean, p_identity uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"horse_publication_private.media_binding(uuid,integer,boolean,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":2511,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"945b2e4535b60c88c0698bc7781f5f9fd09b09ab111d9c1a310f1940013c0817","definition_bytes":2770,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"0890f5fda0c194c570e021f25fb67f091b052ac67c54dfefaf70630913f7bfac","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_attempt uuid, p_ordinal integer, p_public boolean, p_identity uuid"},{"acl":"{postgres=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_attempt_id uuid, p_ordinal integer","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp"],"signature":"public.get_public_listing_media_binding_v1(uuid,integer)","volatility":"v","result_type":"jsonb","prosrc_bytes":2074,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"d7da3f2b078b44f4955f03e82be8f672983c587c82662e0689af1940078fc26f","definition_bytes":2319,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"a731b0f55ae700b68ed6616d4b860d414c14ca3b907581ec713422fd0b4e5c89","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":true}],"identity_arguments":"p_attempt_id uuid, p_ordinal integer"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_attempt uuid, p_ordinal integer, p_public boolean, p_identity uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"service_publication_private.media_binding(uuid,integer,boolean,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":2488,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"6dac9f5a665798cc5ac57138f9a9a3a942cfc30895fdbe34514a7741be68f448","definition_bytes":2749,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"850d9697d8e535b59b96608db59fba8ef6b7b1489169f509fe0975f229703274","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_attempt uuid, p_ordinal integer, p_public boolean, p_identity uuid"}]$after$::jsonb AS after_catalog,
        $dependencies$[{"acl":"{postgres=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_account_user_id uuid","leakproof":false,"proconfig":["search_path=pg_catalog"],"signature":"account_lifecycle_private.account_is_available(uuid)","volatility":"s","result_type":"boolean","prosrc_bytes":417,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"48cca55f640923a39723e34a1034695f06affb874efde6af1d8bc0103f5d112d","definition_bytes":628,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"35b2f752b263935eb8f9b9c9ee5ab4aa20d65cbf3fece7f929eca0faf6c145b1","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_account_user_id uuid"},{"acl":"{postgres=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"h public.horse_offers","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"horse_publication_private.effective_active_until(public.horse_offers)","volatility":"i","result_type":"timestamp with time zone","prosrc_bytes":72,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"7de3b8e6b7aba131fa939f6fef01d55a75d54d9703a64bdb05b78586c5dcda88","definition_bytes":298,"security_definer":false,"support_function":"-","body_within_limit":true,"definition_sha256":"093623703ceb943dd3dbcae80589158a75902f2a62c7b0df9295da3c5b64260f","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"h public.horse_offers"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_offer uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"horse_publication_private.has_current_publication(uuid)","volatility":"s","result_type":"boolean","prosrc_bytes":979,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"8a7a3db56f6cb997fd93d7955019e1453947490dcd5d97f324385b50c4c8ee0a","definition_bytes":1194,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"4c1778ce8118481219a7ac8e9584da25f7c1198792bf88366f490c0d46709698","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_offer uuid"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_offer uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"horse_publication_private.is_public(uuid)","volatility":"s","result_type":"boolean","prosrc_bytes":313,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"b8b05ff651e10027d069d4d4433dcac8f1482a9fd5ca5045e5b4d887fd717af6","definition_bytes":514,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"fd61e3a546b22237ae582379e284d91e8e0cefb633a33add27db9f139c9f4976","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_offer uuid"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"listing_publication_private.hosted_storage_contract_ready()","volatility":"s","result_type":"boolean","prosrc_bytes":358,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"2e41806725b8c4f9af82e4541d8fc4a17faae54aa36dc5d63be1c40c753f841f","definition_bytes":569,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"7274268b11305befb8c7af366ceaa00bd7a2f43b83e17f2fb186d5ef5ead59e1","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":""},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":1000,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_parent uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"listing_publication_private.managed_image_origins_v1(uuid)","volatility":"s","result_type":"TABLE(parent_attempt_id uuid, media_attempt_id uuid, slot_id uuid, media_ordinal integer, ordinal integer, canonical_url text, attached_ready_id uuid)","prosrc_bytes":590,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"da52bce397d85abf784763784bd458e63189eeb10e68d4e5dfd33579e6b3d043","definition_bytes":935,"security_definer":false,"support_function":"-","body_within_limit":true,"definition_sha256":"dcc075deb11f78a14a7c1e29b6334e060e68d3c72321f71270fa205ecaefb4fb","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_parent uuid"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_origin uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"listing_publication_private.managed_image_root_v1(uuid)","volatility":"s","result_type":"uuid","prosrc_bytes":258,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"b298c2f1969266f7378a1f87da9ef22553826b4a57e6f2b8d790f8d7ff2f7cfb","definition_bytes":454,"security_definer":false,"support_function":"-","body_within_limit":true,"definition_sha256":"ae56b03e3a91647a5e604f18122ed60694e3d5444557ca18d688cb5d1e741992","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_origin uuid"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres,selqiro_listing_contact_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_expected_user_id uuid, p_expected_identity_id uuid","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp"],"signature":"listing_publication_private.require_actor(uuid,uuid)","volatility":"v","result_type":"uuid","prosrc_bytes":478,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"9a86e4ca817793a77420dfc2e74d9e2df18298436638a7bf241428fca2c9a3f0","definition_bytes":719,"security_definer":false,"support_function":"-","body_within_limit":true,"definition_sha256":"6ef892a8a4bd1f80224bd61e40b61eaf3e4c014853a72703088922de8dd91a69","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_expected_user_id uuid, p_expected_identity_id uuid"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"listing_publication_private.require_upload_service()","volatility":"v","result_type":"void","prosrc_bytes":158,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"4ad0dfc376d427fd8f15bf9ecb854eedf6e6fc3623eae96b48d5d4fae7be8e81","definition_bytes":338,"security_definer":false,"support_function":"-","body_within_limit":true,"definition_sha256":"8c9127c432abef6163c2098df663ecee4088978a5ebbe1296ff2bd6ee84fae68","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":""},{"acl":"{postgres=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_offer_id uuid","leakproof":false,"proconfig":["search_path=public, pg_temp"],"signature":"public.build_horse_offer_content_snapshot_v1(uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":2011,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"1f70dfada3042811ec2b92238979aae30554cbfbac175f25cdc876536b69ab33","definition_bytes":2218,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"bceccfddf5079bb8e0b25bbbe25483b323aa13977b2e7bf430ce5355a629c240","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":true}],"identity_arguments":"p_offer_id uuid"},{"acl":"{postgres=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_expected_user_id uuid, p_expected_identity_id uuid, p_attempt_id uuid, p_ordinal integer","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"public.get_my_horse_media_binding_v1(uuid,uuid,uuid,integer)","volatility":"v","result_type":"jsonb","prosrc_bytes":289,"resolved_acl":[{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"66bd3045276fa550d7234ca96a1386164852581c4475da8663caa4d1a6bbee8a","definition_bytes":564,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"c49cd194d75fb7f2435eb3fbdc332a97a7965dca9aa32d761c6cfa7fada72c23","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_expected_user_id uuid, p_expected_identity_id uuid, p_attempt_id uuid, p_ordinal integer"},{"acl":"{postgres=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_expected_user_id uuid, p_expected_identity_id uuid, p_attempt_id uuid, p_ordinal integer","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"public.get_my_listing_media_binding_v2(uuid,uuid,uuid,integer)","volatility":"v","result_type":"jsonb","prosrc_bytes":1782,"resolved_acl":[{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"54f31d94fa21f4fbd9072a28511b8b37d1b655abac6fcc873bb7186c881f89e0","definition_bytes":2059,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"5873e52108940ab49bcc6e84da4f811a6915bc61938bbac79a7ce652986035f4","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_expected_user_id uuid, p_expected_identity_id uuid, p_attempt_id uuid, p_ordinal integer"},{"acl":"{postgres=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_expected_user_id uuid, p_expected_identity_id uuid, p_attempt_id uuid, p_ordinal integer","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"public.get_my_service_media_binding_v1(uuid,uuid,uuid,integer)","volatility":"v","result_type":"jsonb","prosrc_bytes":291,"resolved_acl":[{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"b75002951ddb08cf2b142b0a6f9e87ae700e47e1430a28a5d1046129a85ab595","definition_bytes":568,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"6ce051e8242dbd7fbd2a9d646d3c010f7c52cf52390022fb7b47603cb0f4377f","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_expected_user_id uuid, p_expected_identity_id uuid, p_attempt_id uuid, p_ordinal integer"},{"acl":"{postgres=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_attempt_id uuid, p_ordinal integer","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"public.get_public_horse_media_binding_v1(uuid,integer)","volatility":"v","result_type":"jsonb","prosrc_bytes":238,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"9e8cb88bea0318e0cbc325c67e3327a96b7a4841646744c0d16640d32958efb4","definition_bytes":463,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"76b47f5a4c20da751c962d0849999e65cfb327a206a5e53bc855255cdb772922","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":true}],"identity_arguments":"p_attempt_id uuid, p_ordinal integer"},{"acl":"{postgres=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_attempt_id uuid, p_ordinal integer","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"public.get_public_service_media_binding_v1(uuid,integer)","volatility":"v","result_type":"jsonb","prosrc_bytes":240,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"86f5c4d0667f2d5b411ac22aa52c6ad6222e97eea72d7dfda391202633ff7513","definition_bytes":467,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"0a25aa7432c0a40369958505c83a349d39413486cbef70d4569dde1bcab2716f","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":true}],"identity_arguments":"p_attempt_id uuid, p_ordinal integer"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_service uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"service_publication_private.content_snapshot(uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":206,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"a803653dcc427f849449c5280d71443760072d48cc137759a9b31f618e01d16f","definition_bytes":416,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"11484b85463e402c84c2ea3abcd6d95c5def62782a4c796b8cdd16042deeb49d","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_service uuid"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_service uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"service_publication_private.has_current_publication(uuid)","volatility":"s","result_type":"boolean","prosrc_bytes":886,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"266760b6d552c260445956311cd0d85304530a9c6a32e57592268da978cfa423","definition_bytes":1105,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"ccfbe03f937d9efa9ce17dddbd42fceb3d240e09703313b22f0d302e7154800d","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_service uuid"},{"acl":"{postgres=X/postgres,selqiro_listing_final_writer_v1=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"sql","parallel":"u","arguments":"p_service uuid","leakproof":false,"proconfig":["search_path=pg_catalog, pg_temp"],"signature":"service_publication_private.is_public(uuid)","volatility":"s","result_type":"boolean","prosrc_bytes":429,"resolved_acl":[{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"prosrc_sha256":"91de9608312b7f86448fe66b839bee2758a0dc9aef9b09596295f6d296c1fa91","definition_bytes":634,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"3578dc473ce8f4e28e76e9314016abec973cfe51957885b07937897b0186a27e","effective_execute":[{"role":"anon","allowed":false},{"role":"authenticated","allowed":false},{"role":"service_role","allowed":false}],"identity_arguments":"p_service uuid"}]$dependencies$::jsonb AS dependencies
),
dependency_targets AS MATERIALIZED (
 SELECT d.value AS expected_metadata,d.value->>'signature' AS signature
 FROM expected e CROSS JOIN LATERAL jsonb_array_elements(e.dependencies) d(value)
), dependency_catalog AS MATERIALIZED (

 SELECT t.*,p.oid,jsonb_build_object('signature',t.signature,'found',p.oid IS NOT NULL,
 'kind',p.prokind,'identity_arguments',pg_get_function_identity_arguments(p.oid),
 'arguments',pg_get_function_arguments(p.oid),'result_type',pg_get_function_result(p.oid),
 'owner',pg_get_userbyid(p.proowner),'language',l.lanname,'acl',p.proacl::text,'proconfig',p.proconfig,
 'volatility',p.provolatile,'security_definer',p.prosecdef,'strict',p.proisstrict,'leakproof',p.proleakproof,
 'parallel',p.proparallel,'cost',p.procost,'rows',p.prorows,'support_function',p.prosupport::regproc::text,
 'definition_bytes',octet_length(pg_get_functiondef(p.oid)),'prosrc_bytes',octet_length(p.prosrc),
 'body_within_limit',coalesce(octet_length(pg_get_functiondef(p.oid))<=65536 AND octet_length(p.prosrc)<=65536,false),
 'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
 'prosrc_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
 'resolved_acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
  'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege_type',a.privilege_type,'is_grantable',a.is_grantable)
  ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   pg_get_userbyid(a.grantor),a.privilege_type,a.is_grantable)
  FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),'[]'::jsonb),
 'effective_execute',coalesce((SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
  'allowed',has_function_privilege(r.oid,p.oid,'EXECUTE')) ORDER BY r.rolname)
  FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')),'[]'::jsonb)
 ) AS metadata
 FROM dependency_targets t LEFT JOIN pg_proc p ON p.oid=to_regprocedure(t.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang


), dependency_check AS MATERIALIZED (
 SELECT count(*)=18 AND bool_and(metadata=expected_metadata) AS exact
 FROM dependency_catalog
),
required_columns(relation_name,column_name,type_name) AS (VALUES
 ('public.identities','id','uuid'),('public.identities','type','text'),
 ('public.identities','user_id','uuid'),('public.identities','business_account_id','uuid'),
 ('public.identities','status','text'),('public.business_accounts','id','uuid'),
 ('public.business_accounts','owner_user_id','uuid'),
 ('account_lifecycle_private.account_states','account_user_id','uuid'),
 ('account_lifecycle_private.account_states','state','text'),
 ('account_lifecycle_private.account_states','revision','bigint'),
 ('auth.users','id','uuid'),('auth.users','deleted_at','timestamp with time zone'),
 ('auth.users','banned_until','timestamp with time zone'),('auth.users','created_at','timestamp with time zone')
), required_keys(relation_name,column_name) AS (VALUES
 ('public.identities','id'),('public.business_accounts','id'),
 ('account_lifecycle_private.account_states','account_user_id'),('auth.users','id')
), schema_check AS MATERIALIZED (
 SELECT (SELECT count(*)=14 AND bool_and(coalesce(c.relkind='r' AND a.attnum>0
  AND NOT a.attisdropped AND format_type(a.atttypid,a.atttypmod)=v.type_name,false))
  FROM required_columns v LEFT JOIN pg_class c ON c.oid=to_regclass(v.relation_name)
  LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=v.column_name)
 AND (SELECT count(*)=4 AND bool_and(EXISTS(SELECT 1 FROM pg_constraint k
  JOIN pg_attribute a ON a.attrelid=k.conrelid AND a.attname=v.column_name AND NOT a.attisdropped
  JOIN pg_index x ON x.indexrelid=k.conindid AND x.indisprimary AND x.indisunique AND x.indisvalid AND x.indisready
  WHERE k.conrelid=to_regclass(v.relation_name) AND k.contype='p' AND NOT k.condeferrable
   AND k.convalidated AND k.conkey=ARRAY[a.attnum]::smallint[])) FROM required_keys v) AS exact
),
settings_probe AS MATERIALIZED (
 SELECT singleton,project_ref,release_id,instance_id,enabled,release_ready,storage_authority_version
 FROM listing_publication_private.hosted_preview_settings ORDER BY singleton LIMIT 2
), context AS MATERIALIZED (
 SELECT current_user::text AS current_role,session_user::text AS session_role,
 current_database() AS database_name,current_setting('server_version') AS server_version,
 current_setting('transaction_read_only') AS read_only,
 current_setting('transaction_isolation') AS isolation,
 has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE') AS catalog_row_lock_allowed,
 coalesce((current_user='postgres' AND session_user='postgres' AND current_database()='postgres'
  AND current_setting('server_version')='17.6'
  AND (SELECT relkind FROM pg_class WHERE oid=to_regclass('listing_publication_private.hosted_preview_settings'))='r'
  AND (SELECT count(*) FROM settings_probe)=1
  AND EXISTS(SELECT 1 FROM settings_probe WHERE singleton
   AND project_ref='vyjletlmwoiwxsnsunlm' AND release_id='listing-publication-hosted-preview-v1'
   AND instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid AND enabled AND release_ready
   AND storage_authority_version='source-part-rfc3986-v1')
  AND listing_publication_private.hosted_storage_contract_ready()
  AND (SELECT exact FROM schema_check) AND (SELECT exact FROM dependency_check)),false) AS scope_valid
),
target_targets AS MATERIALIZED (
 SELECT b.value AS before_metadata,a.value AS after_metadata,b.value->>'signature' AS signature
 FROM expected e CROSS JOIN LATERAL jsonb_array_elements(e.before_catalog) b(value)
 JOIN LATERAL jsonb_array_elements(e.after_catalog) a(value)
 ON a.value->>'signature'=b.value->>'signature'
), target_catalog AS MATERIALIZED (

 SELECT t.*,p.oid,jsonb_build_object('signature',t.signature,'found',p.oid IS NOT NULL,
 'kind',p.prokind,'identity_arguments',pg_get_function_identity_arguments(p.oid),
 'arguments',pg_get_function_arguments(p.oid),'result_type',pg_get_function_result(p.oid),
 'owner',pg_get_userbyid(p.proowner),'language',l.lanname,'acl',p.proacl::text,'proconfig',p.proconfig,
 'volatility',p.provolatile,'security_definer',p.prosecdef,'strict',p.proisstrict,'leakproof',p.proleakproof,
 'parallel',p.proparallel,'cost',p.procost,'rows',p.prorows,'support_function',p.prosupport::regproc::text,
 'definition_bytes',octet_length(pg_get_functiondef(p.oid)),'prosrc_bytes',octet_length(p.prosrc),
 'body_within_limit',coalesce(octet_length(pg_get_functiondef(p.oid))<=65536 AND octet_length(p.prosrc)<=65536,false),
 'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
 'prosrc_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
 'resolved_acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
  'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege_type',a.privilege_type,'is_grantable',a.is_grantable)
  ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   pg_get_userbyid(a.grantor),a.privilege_type,a.is_grantable)
  FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),'[]'::jsonb),
 'effective_execute',coalesce((SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
  'allowed',has_function_privilege(r.oid,p.oid,'EXECUTE')) ORDER BY r.rolname)
  FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')),'[]'::jsonb)
 ) AS metadata
 FROM target_targets t LEFT JOIN pg_proc p ON p.oid=to_regprocedure(t.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang


), comparison AS MATERIALIZED (
 SELECT c.*,metadata=before_metadata AS before_exact,metadata=after_metadata AS after_exact
 FROM target_catalog c
), summary AS MATERIALIZED (
 SELECT (CASE WHEN (SELECT scope_valid FROM context) IS NOT TRUE THEN 'mismatch'
  WHEN count(*)=3 AND bool_and(before_exact) THEN 'before'
  WHEN count(*)=3 AND bool_and(after_exact) THEN 'after' ELSE 'mismatch' END) AS state,
 encode(sha256(convert_to(jsonb_agg(metadata ORDER BY signature)::text,'UTF8')),'hex') AS fingerprint,
 jsonb_agg(jsonb_build_object('signature',signature,'found',oid IS NOT NULL,
  'before_exact',before_exact,'after_exact',after_exact,
  'metadata_sha256',encode(sha256(convert_to(metadata::text,'UTF8')),'hex'),
  'prosrc_sha256',metadata->'prosrc_sha256','definition_sha256',metadata->'definition_sha256',
  'mismatched_before_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
   FROM jsonb_object_keys(before_metadata) k WHERE metadata->k IS DISTINCT FROM before_metadata->k),'[]'::jsonb),
  'mismatched_after_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
   FROM jsonb_object_keys(after_metadata) k WHERE metadata->k IS DISTINCT FROM after_metadata->k),'[]'::jsonb))
  ORDER BY signature) AS functions FROM comparison
),
diagnostic_columns AS MATERIALIZED (
 SELECT v.relation_name,v.column_name,v.type_name,
  format_type(a.atttypid,a.atttypmod) AS actual_type,c.relkind::text AS relation_kind,
  coalesce(a.attnum>0 AND NOT a.attisdropped,false) AS found,
  coalesce(c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped
   AND format_type(a.atttypid,a.atttypmod)=v.type_name,false) AS matches
 FROM required_columns v LEFT JOIN pg_class c ON c.oid=to_regclass(v.relation_name)
 LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=v.column_name
), diagnostic_keys AS MATERIALIZED (
 SELECT v.relation_name,v.column_name,k.oid IS NOT NULL AS found,
  coalesce((SELECT jsonb_agg(a.attname ORDER BY u.ord)
   FROM unnest(k.conkey) WITH ORDINALITY u(attnum,ord)
   JOIN pg_attribute a ON a.attrelid=k.conrelid AND a.attnum=u.attnum),'[]'::jsonb) AS actual_columns,
  coalesce(NOT k.condeferrable,false) AS nondeferrable,
  coalesce(k.convalidated,false) AS valid,
  coalesce(x.indisprimary AND x.indisunique AND x.indisvalid,false) AS index_valid,
  coalesce(x.indisready,false) AS index_ready
 FROM required_keys v LEFT JOIN pg_constraint k ON k.conrelid=to_regclass(v.relation_name) AND k.contype='p'
 LEFT JOIN pg_index x ON x.indexrelid=k.conindid
), diagnostic_checks AS MATERIALIZED (
 SELECT jsonb_build_object(
  'current_role',current_user='postgres','session_role',session_user='postgres',
  'database',current_database()='postgres','server_version',current_setting('server_version')='17.6',
  'settings_table',coalesce((SELECT relkind='r' FROM pg_class WHERE oid=to_regclass('listing_publication_private.hosted_preview_settings')),false),
  'settings_singleton',(SELECT count(*)=1 AND bool_and(singleton IS TRUE) FROM settings_probe),
  'project',EXISTS(SELECT 1 FROM settings_probe WHERE singleton AND project_ref='vyjletlmwoiwxsnsunlm'),
  'release',EXISTS(SELECT 1 FROM settings_probe WHERE singleton AND release_id='listing-publication-hosted-preview-v1'),
  'instance',EXISTS(SELECT 1 FROM settings_probe WHERE singleton AND instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid),
  'enabled',EXISTS(SELECT 1 FROM settings_probe WHERE singleton AND enabled),
  'release_ready',EXISTS(SELECT 1 FROM settings_probe WHERE singleton AND release_ready),
  'storage_authority',EXISTS(SELECT 1 FROM settings_probe WHERE singleton AND storage_authority_version='source-part-rfc3986-v1'),
  'storage_contract',coalesce(listing_publication_private.hosted_storage_contract_ready(),false),
  'schema_columns',(SELECT count(*)=14 AND bool_and(matches) FROM diagnostic_columns),
  'schema_keys',(SELECT count(*)=4 AND bool_and(found AND nondeferrable AND valid AND index_valid AND index_ready
    AND actual_columns=jsonb_build_array(column_name)) FROM diagnostic_keys),
  'dependencies',(SELECT coalesce(exact,false) FROM dependency_check)
 ) AS checks
), scope_diagnostic AS MATERIALIZED (
 SELECT jsonb_build_object(
  'format','selqiro-account-media-scope-details-v2','checks',dc.checks,
  'dependencies',(SELECT jsonb_agg(jsonb_build_object(
   'signature',d.signature,'found',d.oid IS NOT NULL,'exact',d.metadata=d.expected_metadata,
   'metadata',d.metadata,
   'mismatched_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
    FROM jsonb_object_keys(d.expected_metadata) k WHERE d.metadata->k IS DISTINCT FROM d.expected_metadata->k),'[]'::jsonb),
   'definition',CASE WHEN d.oid IS NOT NULL
     AND d.metadata->'definition_sha256' IS DISTINCT FROM d.expected_metadata->'definition_sha256'
     AND octet_length(pg_get_functiondef(d.oid))<=16384 THEN pg_get_functiondef(d.oid) ELSE NULL END,
   'definition_status',CASE WHEN d.oid IS NULL THEN 'missing'
     WHEN d.metadata->'definition_sha256' IS NOT DISTINCT FROM d.expected_metadata->'definition_sha256' THEN 'unchanged'
     WHEN octet_length(pg_get_functiondef(d.oid))<=16384 THEN 'captured' ELSE 'oversize' END
   ) ORDER BY d.signature) FROM dependency_catalog d),
  'columns',(SELECT jsonb_agg(jsonb_build_object('relation',relation_name,'column',column_name,
    'expected_type',type_name,'actual_type',actual_type,'relation_kind',relation_kind,'found',found,'matches',matches)
    ORDER BY relation_name,column_name) FROM diagnostic_columns),
  'keys',(SELECT jsonb_agg(jsonb_build_object('relation',relation_name,'column',column_name,
    'found',found,'actual_columns',actual_columns,'nondeferrable',nondeferrable,'valid',valid,
    'index_valid',index_valid,'index_ready',index_ready,
    'matches',found AND nondeferrable AND valid AND index_valid AND index_ready
      AND actual_columns=jsonb_build_array(column_name)) ORDER BY relation_name,column_name) FROM diagnostic_keys)
 ) AS details FROM diagnostic_checks dc
)
SELECT jsonb_build_object(
 'format','selqiro-account-media-availability-repair-state-20261205-v2','schema_version',1,'run_nonce','__SELQIRO_QUERY_NONCE__','mode','verify',
 'state',s.state,'scope_valid',c.scope_valid,
 'expected_project_ref','vyjletlmwoiwxsnsunlm','expected_instance_id','2d088814-0900-448a-a9d1-7b05470cb1d2',
 'catalog_row_lock_allowed',c.catalog_row_lock_allowed,
 'context',jsonb_build_object('current_role',c.current_role,'session_role',c.session_role,
  'database_name',c.database_name,'server_version',c.server_version,
  'read_only',c.read_only,'isolation',c.isolation),
 'catalog_fingerprint_sha256',s.fingerprint,
 'before_fingerprint_sha256',encode(sha256(convert_to(e.before_catalog::text,'UTF8')),'hex'),
 'after_fingerprint_sha256',encode(sha256(convert_to(e.after_catalog::text,'UTF8')),'hex'),
 'source_report_sha256','60ed00558bd87eaea3fe8cfa31bbb4b3397e9b9c37ed204d7d5b1ed351bf9606','functions',s.functions,
 'commit_confirmed',false,'independent_readback_required',true,
 'application_data_writes',0,'storage_operations',0,'catalog_function_replacements',0, 'scope_details',(SELECT details FROM scope_diagnostic)
) AS result FROM summary s CROSS JOIN context c CROSS JOIN expected e
;
ROLLBACK;
