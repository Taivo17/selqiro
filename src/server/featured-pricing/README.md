# Featured pricing and non-purchasable preview

This source-only boundary implements the deterministic catalog rules in
`docs/architecture/advertising-pricing-self-service-plan.md`. It does not expose
an API or change the administrator TEST workflow. `production.ts` supplies a
closed catalog with no prices, markets, paid durations, currency, provider or
preview lifetime. There is no environment-variable or request override.

## Explicit catalog

`FeaturedPricingCatalog` accepts an explicit configuration with schema version,
the `featured` product, its enabled state, permitted offer kinds, duration
definitions, market availability and price versions. Unknown or omitted fields,
duplicate identifiers, invalid references, noncanonical countries and unsafe
numbers are errors. Country codes come from the existing location registry;
being present in that registry never opens a market for sale.

Each duration has an ID, exact positive integer seconds and an enabled state.
Each market separately lists allowed kinds and duration IDs. Each price version
belongs to one kind and duration, has a unique ID and UTC effective-from instant,
and supplies a positive safe-integer base Energy cost plus explicit country
overrides. An override may refer only to a declared market. Disabling a market
always wins over either price source.

Before the first applicable version, a price is unavailable. At the exact
effective instant the latest applicable version takes over, independently of
array order. Equal effective instants for the same kind and duration are
ambiguous and refused. A missing kind, duration or price never borrows another
offering's tariff. A base price applies only after the market and all offering
availability checks pass.

Inputs are copied and deeply frozen. Version terms and quote previews are
immutable within this catalog instance. This module has no persistent version
registry: preventing reuse or rewriting of version IDs across deployments is a
prerequisite of the future catalog publication/order system, not a guarantee of
an in-memory object. No price administration or publication function is added.

## Preview boundary

`createFeaturedQuotePreview` requires five explicit inputs: the constructed
catalog, a server-derived actor/active-identity/offer context, the exact
product/duration selection, a validity policy, and server time. Shape checks
and an owner/active-identity consistency check are not authentication. A future
caller must first verify the authenticated actor, current identity access,
account availability and the current eligible offer on the server. Never pass
the browser's claimed context, clock, eligibility or pricing configuration.

The selectable input contains only product and duration ID. Extra fields,
including prices, country and actor identifiers, are rejected. The target
country comes from the supplied server offer context. It is not inferred from
billing country, IP, browser location or a currency. No wallet is read or
created, and no paid/bonus usage policy or conversion rate is invented.

The preview copies the bound actor, identity and offer along with exact duration,
price version, Energy cost, price source, issue time and expiry. The policy must
provide positive whole `validForSeconds`; no default is selected. Time inputs
use finite four-digit-year UTC timestamps with optional exact milliseconds.
Invalid dates and arithmetic overflow are refused.

Preview expiry is not a featured start or end time. The module does not choose
an activation schedule, reserve a slot, guarantee future offer availability or
decide what happens when an offer expires before the paid period can finish.
A preview issued before a later price takes effect retains its original terms
until its stated expiry; interpreting that window in a purchase still requires
the future authoritative order contract.

## What this cannot authorize

Every preview is explicitly `non_purchasable_preview` and `purchasable: false`.
It is an unsigned DTO. Serialization removes the in-memory freeze, and a client
can edit its own copy. Neither the DTO, its version ID, its unexpired timestamp,
its boolean fields nor a successful return from this function authorizes a
purchase, payment, Energy reservation/debit, or featured entitlement.

Before paid activation, a persisted server order must bind reviewed commercial
terms to the authenticated actor, identity, exact offer and country; validate
current eligibility and remaining offer lifetime; and provide atomic,
idempotent accounting and entitlement creation. Provider-verified payment,
receipts, cancellation/refund policy and recovery of uncertain outcomes remain
separate prerequisites. A client success page or an unsigned preview must never
be accepted as payment evidence. Existing TEST grants retain their own authority.

## Verification

Run `node --test tests/featured-pricing/*.test.cjs` from the repository root.
The tests load the actual TypeScript through the existing
`tests/helpers/jobs-public-loader.cjs`. All amounts, periods, identities, offers
and preview lifetimes are synthetic fixtures. The tests cover country switching,
closed market fallback, distinct availability gates, price time boundaries,
malformed/ambiguous configuration, exact numeric/date limits, binding and
immutability, and the closed production accessor. They do not authenticate a
real account, query a database, contact a provider or prove paid fulfillment.
