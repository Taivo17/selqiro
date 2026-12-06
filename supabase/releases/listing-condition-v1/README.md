# Category-aware ordinary listing condition

This release replaces four existing functions. It does not create columns, tables, indexes, policies or grants, and does not rewrite listings or publication attempts.

- `01_basics.sql` adds the six canonical property condition codes to the existing closed basic-input allowlist.
- `02_creation.sql` accepts a null condition only for the exact `real_estate/land` path and requires property condition codes to belong to one of the five building-category leaves.
- `03_owner.sql` verifies a new property condition against the locked listing row after the existing actor/row authorization and expected-basics comparison. Price updates and basic updates remain in the existing atomic transaction.
- `04_search.sql` admits the new codes in the current terms-aware marketplace search. Existing exact equality, visibility, account availability, count and pagination behavior is retained.

The building leaves are `apartments`, `houses`, `commercial_property`, `garages` and `vacation_property`. Codes are `property_new`, `property_renovated`, `property_good`, `property_needs_refresh`, `property_needs_renovation` and `property_unfinished`. Fresh UI choices come from the shared TypeScript condition model.

Historical `new`, `used` and `damaged` values remain accepted without a category reinterpretation. Existing owner-edit null values remain accepted under the preceding nullable basic-edit contract. New ordinary creation still requires a condition except for land. This preserves existing canonical normalized bytes, hashes and open-attempt replay/final-publication behavior. New UI choices are more specific than the historical server compatibility allowance.

The input's canonical version and seven top-level keys do not change. The public and owner envelopes already transport nullable condition text. No second `details.condition` value is introduced.

The exact before state is derived from the accepted 2026-12-05 terms catalogue and independent readback. The updater must verify the full expected catalogue immediately before its one bounded apply, and independently read back the after state. It must not infer a committed change from a transport acknowledgement or blindly retry an uncertain apply.

Local verification uses a disposable PostgreSQL 17.6 fixture. Its 605 catalogue facts include all 82 scoped function signatures; production guards use the accepted 762-fact catalogue. Native deltas are limited to the four function definitions and their corresponding byte/hash metadata. Function owners, ACLs, security attributes and configurations are unchanged. Fixture-only expected fingerprints used in guard tests are never production expectations.

The native behavior proof covers unchanged old normalization/replay, all six property conditions on all five building leaves, new land null, actual prepare/publish/read/search round trips, mismatched-category rejection, owner compare-and-set, wrong-actor and direct-category-write rejection, and account availability. This is local implementation evidence; installation and user-path confirmation are separate stages.
