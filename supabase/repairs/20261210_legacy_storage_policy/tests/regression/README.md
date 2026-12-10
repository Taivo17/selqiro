# Legacy Storage policy privilege regression

## Finding

Commit `88f551859c8fc9d10247c48c0d520478202e2ec5` revoked browser table and column privileges from `public.messages`, `public.conversations` and `public.conversation_participants`. Two older permissive `storage.objects` policies still contain a direct subquery against `public.conversation_participants`:

- `Participants can upload message images`: `INSERT`, authenticated, `WITH CHECK` expression.
- `Participants can view message images`: `SELECT`, authenticated, `USING` expression.

Both expressions have SHA-256 `266a26e16f00fadd7d0bb8bd2014f47a43da0de4cbe7fac69a8de454b086b089`. The names, expressions, roles, commands and permissiveness match the supplied 10:22 UTC database metadata. PostgreSQL checks the referenced table privilege even when this policy's `bucket_id = 'messages'` condition cannot admit the current SOURCE row.

## Reproduction

Run `node reproduce.mjs` in this folder. It uses the sibling `../runtime/node_modules/@electric-sql/pglite` installation pinned to **0.3.14**, PostgreSQL **17.5**, the pinned repository and the two exact uploaded reports in the same workspace. A copied test can set `SELQIRO_POLICY_AUDIT_WORKSPACE` to the original workspace root, and optionally `SELQIRO_POLICY_PGLITE_PATH` to an equivalent pinned module entry. The script does not use a network client or contact production.

`fixture.sql` contains synthetic schema/helper definitions and the original policy statements. `retirement-exact.sql` is copied unchanged from the pinned repository. `obsolete-policies-exact.sql` contains the exact two obsolete CREATE POLICY statements. `proof.json` records report and input hashes, PostgreSQL version, all 26 policy comparisons, actual catalog dependency edges and 21 test cases.

The before/after cases establish:

1. SOURCE INSERT RETURNING, conflict-update UPSERT RETURNING and SELECT work before the retirement change.
2. Applying the actual retirement SQL makes SOURCE INSERT, new-row UPSERT, conflict-update UPSERT and SELECT fail with SQLSTATE `42501`, `permission denied for table conversation_participants`.
3. Removing only the INSERT policy leaves UPSERT RETURNING broken because the SELECT policy still has the same dependency.
4. Removing both obsolete policies restores SOURCE INSERT, both UPSERT branches and SELECT.
5. The remaining 24 Storage policies are unchanged. Existing restrictive message rules still deny message writes and return no message rows to anonymous and authenticated callers. Revoked table and column privileges remain revoked.
6. If the SOURCE helper refuses, SOURCE access remains refused after removing the obsolete policies.

## Dependency scope

All 26 current Storage policy expressions, roles, commands and permissiveness match the recorded metadata. PostgreSQL's own `pg_depend` catalog identifies only the two obsolete policies as directly referencing any of the three newly revoked public tables. The other direct relation dependencies are `storage.objects` and `storage.buckets` themselves.

The seven function names called by these policies are `auth.uid()`, `storage.foldername(text)`, `public.can_manage_product_showcase_storage_v2(text)`, `public.can_upload_product_showcase_storage_v2(text)`, `public.can_manage_service_storage_v2(text)`, `public.message_photo_write_available_v1(text)` and `public.listing_source_part_allowed_hosted_v1(text,text)`.

The repository implementations of the product/service helpers are SECURITY DEFINER and query product/service/profile/identity data, not the revoked messaging tables. The message helper is SECURITY DEFINER and appears inside a CASE branch limited to the messages bucket. The SOURCE helper and its relevant application dependency declarations were separately matched against the supplied function hashes and ACL metadata in `../audit-result.json`. Neither the table privilege change in `04bf9e0` nor the V1 retirement SQL revokes these function grants. The present diagnostic did not record every auxiliary helper's live body and grants; this does not assert a complete live transitive-function audit.

## Evidence boundary

The two received HTTP logs show `403 AccessDenied`, with a content length equal to each SOURCE slot's expected bytes. The PUT timestamps are respectively 1.387 and 1.289 seconds after the recorded signing epoch, inside its 600-second limit. Neither content-length mismatch nor expiration at the later metadata observation explains these original requests.

The policy hashes are supplied production evidence. The PostgreSQL failure and recovery are local reproducible evidence. Auth, SOURCE gate and other helper implementations in this particular fixture are deliberately synthetic; a SOURCE-allowing shim isolates the independently sufficient legacy policy failure. Function `prosrc` hashes belong to the separate supplied function metadata, not to policies themselves.

This is not a production repair, a successful production upload, a reproduction of historical JWT/request context, or a new live ACL check. It demonstrates a concrete catalog regression consistent with the observed failure. An applied guarded repair and a subsequent real user action remain separate evidence.
