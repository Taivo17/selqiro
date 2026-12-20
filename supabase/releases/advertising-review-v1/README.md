# Saved advertisement manual review

This additive stage allows the verified owner to submit one complete, saved
private advertising draft for review. An active existing administrator can
inspect its exact current creative and return a reasoned `approved` or
`needs_changes` content decision. Every response reports
`linkCheck: not_configured` and `publishable: false`. There is no Web Risk or AI
call, external destination fetch, public image, campaign, payment, Energy
mutation, public advertisement delivery, administrator grant or Storage change.

## Version and authorization boundary

The immutable submission binding contains the current draft revision, draft id,
content revision, image id and a digest over exact serialized fields, presentation,
location and verified image descriptor. Text, destination, country/surface,
local radius, either device fitting, image changes or a draft deletion make the
effective review status `stale`. An administrator cannot decide or obtain image
bytes for that stale version. A fresh complete save must be submitted again.

The database retains only the binding, timestamps, decision and reason. It does
not duplicate the creative or its private image. Current draft references retain
the image through the existing cleanup rules; stale submissions do not retain
deleted or replaced media indefinitely. Account/identity deletion cascades the
review and request metadata through explicit foreign keys. No existing draft,
asset, cleanup function, Storage policy, bucket or object is changed.

All six public RPCs are service-role-only. The HTTP boundary verifies the Auth
user before passing that actor to SQL. Owner operations reuse the established
active account/profile/identity checks. Administrator operations require the
same active owner semantics and an existing active `public.admin_users` row.
Shared account/profile/identity/admin-membership locks prevent revocation or
identity switches during a decision without forming exclusive identity lock
cycles between administrators. Subject availability is checked independently of
the profile the advertiser is currently viewing.

Submissions use exact saved-revision CAS. Decisions use the current review
version and require a trimmed 10–1000 UTF-16-unit reason. Every mutation has an
actor-bound request id and command digest. Exact replay returns evidence without
another change; reuse for a different command conflicts. Only a pending,
unchanged review may receive a decision. A manual approval does not override the
missing external destination safety checks. The pending queue uses pages of at
most 20 current, available-owner submissions with integer-millisecond/id keyset
cursors. A request budget limits new submissions and decisions.

## Guarded installation

`preflight.sql` and `verify.sql` inspect metadata only and roll back their read
transactions. `apply.sql` takes the established advertising lock and the new
review lock, requires the exact baseline, installs the new namespace/RPCs and
verifies the entire target catalog in one transaction. Its receipt follows
commit; the installer must then obtain an independent readback before pushing
application code. A second apply is refused. An exact already-installed catalog
can be recognized without another write.

The baseline independently reconstructs the accepted `advertising-banner-v1`
catalog (`a8e65ccd…`) and matches the actual administrator column types from the
accepted featured-discovery contract. The target retains that whole draft/media
catalog unchanged and adds the complete private review schema, grants, indexes,
constraints and six service RPCs. Unexpected objects, overloads, grants or
dependency changes block the update. Historical release files are pinned and
never rewritten.

The historical `selqiro-profile-news-release-v1` installer receipt wire is
retained. Its `news_verified` field here means the private draft and manual review
catalogs match the sealed installation, not that advertisements are public.

## Local verification

The existing isolated native PostgreSQL 17.6 fixture is used; there is no linked
database or new cloud project. Generate the frozen catalog only after a source
change:

```bash
node tests/advertising-review/sql/capture.mjs --write
```

Check permissions, completeness, revision/command binding, stale review/media,
Unicode reasons, concurrent decisions and owner edits, stable queue pagination,
non-superuser installation authority, exact readback and drift refusal:

```bash
node --test tests/advertising-review/sql/review.test.mjs tests/advertising-review/sql/release.test.mjs
```

The schema and SQL files are generation inputs. `changes.sql` and the three
guarded scripts are derived from them; do not hand-edit a released artifact.
