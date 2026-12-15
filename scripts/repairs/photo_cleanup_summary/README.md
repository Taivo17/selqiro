# Recovered photo-maintenance summary repair

This is the source archive of the SQL repair **already installed on 14 December
2026**, recovered on 15 December for the user's authorized GitHub publication.
It is not a new installation step. Do not rerun the released installer to
publish these sources or to continue product development.

`released/` preserves all 21 files from the original ZIP byte-for-byte, including
its historical `README.txt`, bootstrap, 19 sealed payloads and manifest. The
archived instructions describe the completed run. The immutable SQL module in
`supabase/releases/photo-cleanup-summary-v1/changes.sql` is decoded directly
from the one embedded module in `released/apply.sql`; no SQL has been regenerated.

The original unpushed preparation and acceptance Git objects, native fixture
test sources, runner test sources and detailed historical proof files were not
available after the workspace reset. Previously reported 77 native checks,
33 runner checks and 81 acceptance-audit checks are historical evidence only.
They have not been recreated or rerun. Release bytes and report provenance can
be recovered independently of those unavailable Git objects.

## Offline recovery verification

`recovery.py` verifies pinned private inputs without executing the released
workflow. `test_recovery.py` adds 13 new checks for this recovery, including
source tampering, nonce mismatch, receipt inconsistency, repeated apply, lost
process completion and changed local Git state. It reads known Git objects and
never runs database or Storage commands. The private ZIP and two reports are
inputs, not repository files:

```bash
python3 -I -B scripts/repairs/photo_cleanup_summary/test_recovery.py \
  --archive /path/to/private/original-repair.zip \
  --report /path/to/private/completed-repair-report.json \
  --diagnostic /path/to/private/original-diagnostic-report.json
```

The saved result is
`docs/continuity/proofs/photo-cleanup-summary-20261214/recovery-20261215.json`.
It contains only allowlisted hashes, anonymous slots, counts and limitations.
Raw CLI streams are unavailable: the parsed receipts can be checked against
their sealed schemas, but raw stream digests cannot be reproduced. Each SQL
command recorded 252 stderr bytes with the same digest and exit zero; the
content of those stderr bytes is unknown.

The sealed files retain the previously public Mac-path guard, project ref and
instance marker. They contain no recovered account/profile IDs, raw reports or
credentials. The acceptance and remaining-backlog boundaries are documented in
`docs/architecture/photo-cleanup-summary-20261214.md` and
`docs/architecture/photo-maintenance-backlog-20261214.md`.
