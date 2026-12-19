# Identity entity

Identity is the internal actor and ownership key behind a public profile.

The accepted launch flow is one Auth login account followed by one selected
personal OR business profile. Normal use has no flow for creating extra profiles. See the
[account and profile contract](../../../docs/architecture/account-model-lifecycle-20261122.md).

The internal model retains compatibility with existing legacy test accounts that
have multiple identities. Their ownership, history and wallet associations remain
intact; this documentation does not merge, migrate or delete those records.

Private billing data is separate from authentication and public presentation.
A billing record is not another public profile; see the
[international billing plan](../../../docs/architecture/international-billing-20261219.md).
These contracts do not establish deployment of onboarding, payments or welcome
grants.

The active identity controls:

- My Area context
- messages context
- listings context
- services context
- Energy wallet context (the current repository foundation is keyed by `identity_id`)
- public profile context

Existing technical references:

- profiles.active_identity_id
- get_my_identities RPC
- identity_profiles table
- get_my_active_identity_profile / details RPCs

V2 production goal:

Create one clean active identity module.

Do not duplicate active identity logic across many pages.
