-- Nullable second asset role; existing one-image rows and immutable asset keys
-- are retained. The save RPC checks exact owner, identity, draft and readiness.
ALTER TABLE advertising_drafts_private.drafts ADD COLUMN mobile_photo_id uuid;
ALTER TABLE advertising_drafts_private.drafts ADD CONSTRAINT advertising_draft_mobile_photo_role
 CHECK(mobile_photo_id IS NULL OR (photo_id IS NOT NULL AND mobile_photo_id<>photo_id
  AND advertising_drafts_private.valid_id(mobile_photo_id)));
CREATE INDEX advertising_draft_mobile_photo_ref ON advertising_drafts_private.drafts(mobile_photo_id)
 WHERE mobile_photo_id IS NOT NULL;
