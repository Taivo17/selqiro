# Accounting and Payments Architecture

## Current decisions — 19 December 2026

The current international billing requirements and open decisions are recorded in
[International billing](international-billing-20261219.md). That dated record
supersedes older launch assumptions below where they conflict.

- The operator and legal seller is 4orBuy OÜ, Estonian registry code 11926396,
  VAT number EE102375840, registered for VAT since 27 May 2021. The user supplied
  these details and the e-Business Register company page corroborates them.
  The international billing record holds the canonical seller details and source;
  invoice address, billing contact and payment-provider account setup remain open.
- The user confirmed VAT-inclusive EUR prices: 100 Energy costs 1 EUR in total,
  and the EUR minimum purchase is 1 EUR. Applicable VAT is included in the price;
  extracting it must not reduce purchased units. The international billing plan
  records the fixed-total interpretation and treatment of foreign buyers.
- The accepted first payment direction is EUR Stripe hosted Checkout with cards
  and supported wallets. Payments remain closed; this is not an implemented flow.
- Normal launch has one login account and one chosen individual OR business
  public profile. A private billing record is not an additional public profile.
  See [Account lifecycle](account-model-lifecycle-20261122.md).
- International customer documents, tax handling, bookkeeping transfer and
  reconciliation must be designed for automation from the first paid release.
  Country-specific requirements apply when relevant to this seller/transaction;
  one generic PDF is not a worldwide compliance guarantee.
- Payment processing, tax calculation, tax registration, filing/remittance and
  company accounting are separate responsibilities. Stripe Checkout alone does
  not complete them all.

The user has chosen restricted-purpose purchased Energy for Selqiro's own
highlighting and advertising only. The preferred model determines VAT at the
package purchase, subject to verified single-purpose voucher conditions:
place of supply and VAT treatment must already be known at issue. Redemption
must not create a second VAT charge on the same value. Revenue recognition
follows service delivery separately, with automated usage and liability records.
Paid and promotional grants remain distinguishable. This decision does not
confirm the final tax classification or open payments.

Advertising implementation follows paid highlighting in the existing sequence.
Examples involving AI, other capabilities or multiple staff are future scope;
they do not become eligible uses of the accepted purchased package.
The approved launch prices are in [Featured paid opening](../featured-paid-opening.md).

## Purpose

Accounting and Payments Architecture defines how Selqiro handles money, Energy purchases, invoices, receipts, business billing and future accounting integrations.

Selqiro should not build its own payment infrastructure from scratch.

Selqiro should use trusted payment providers and keep its own internal Energy ledger.

---

## Core principle

Payments and Energy are different things.

Money buys Energy.

Energy is used inside Selqiro.

This separation makes the system flexible and easier to maintain.

---

## Main model

Recommended model:

Payment Provider
↓
Selqiro Payment Record
↓
Energy Wallet
↓
Energy Transaction Ledger
↓
Invoice / Receipt / Accounting Export

Payment provider handles real money.

Selqiro handles Energy balance and usage.

---

## Do not store card data

Selqiro should never store card details.

Card data, Apple Pay, Google Pay and similar payment methods should be handled by a trusted payment provider.

Reason:

- security
- compliance
- trust
- lower technical risk

---

## Payment provider

Recommended launch provider:

Stripe

Reason:

Stripe supports:
- card payments
- Apple Pay
- Google Pay
- hosted checkout
- invoices
- receipts
- webhooks
- refunds
- tax tools
- payment links
- international payments

Selqiro can start with Stripe and add other providers later if needed.

---

## Stripe role

Stripe handles:

- payment collection
- payment security
- payment methods
- hosted payment pages
- receipts
- invoices where applicable
- webhooks
- refunds
- configured tax tools where required for the markets being opened

Selqiro handles:

- Energy balance
- Energy transaction history
- user flow
- billing entity connection
- internal audit trail
- business logic
- admin support

---

## Energy purchase flow

Example:

User wants to reserve Today's Story.

Energy required:
900

Current wallet balance:
620

Missing:
280

Selqiro shows:

You need 280 more Energy Credits.

Add Energy and continue.

User pays through payment provider.

Payment succeeds.

Webhook confirms payment.

Selqiro adds Energy to the correct wallet.

User returns to the same Today's Story reservation flow.

The user should not need to start again.

---

## Billing entity

All business purchases should connect to a billing entity.

Billing entity represents who pays.

It is a private legal/billing record attached to the account's chosen profile.
It does not create another public identity or add a profile-selection step to
normal launch checkout. Existing legacy test identities remain intact. Billing
addresses and tax identifiers must not be copied into public profile fields.

Types:
- personal
- business
- organization later

Business billing entity may include:
- company name
- registration number
- VAT number
- billing address
- billing email
- country
- accounting provider later

This prevents mixing personal and business purchases.

---

## Personal billing

Personal users need a simple purchase history.

They may need:
- receipt
- payment date
- Energy amount
- payment method
- refund history if any

Personal users do not need full company invoice fields by default.

---

## Business billing

Business users need more.

Business billing should support:

- invoice or receipt
- company name
- registration number
- VAT number
- billing address
- billing email
- payment history
- Energy purchase history
- Energy usage history
- export later

Businesses need documents for accounting.

This is trust-critical.

---

## Invoice and receipt

Selqiro should support downloadable documents.

Launch target:
- correctly configured invoice/receipt appropriate to the transaction
- automatic delivery and a downloadable copy in payment history
- payment history in Selqiro
- Energy transaction history in Selqiro
- structured invoice data and an auditable connection to the payment
- required e-invoice output when applicable to an opened market/customer

Future:
- additional optional formats and accounting providers

Choose one authoritative invoice issuer for each transaction. If Stripe issues
the invoice, accounting imports that invoice rather than generating a second
sale. A payment receipt and an invoice have different purposes; the configured
fields, tax treatment and applicable format determine their adequacy.

---

## Global invoicing reality

One universal invoice format does not automatically satisfy every country.

Different countries may require different tax, invoice and reporting rules.

Selqiro should not try to manually build every country's accounting system at launch.

Instead:

- use trusted payment provider invoices/receipts
- store billing country
- store business tax details
- support exports
- enable applicable country-specific outputs before selling into that scope

---

## Tax handling

Tax can become complex internationally.

Launch should avoid custom tax logic where possible.

Recommended approach:

- use payment provider tax tools where available
- collect billing country
- collect VAT or tax ID when needed
- keep tax data connected to billing entity
- avoid hardcoded tax rules in marketplace code

---

## Merit accounting

Earlier planning identified Merit as the owner's accounting software. The
current product, integration access and accountant's workflow still need
confirmation; no working connector is claimed.

The 19 December requirement is to avoid routine manual entry. Prepare a
structured, reconcilable export or API integration for the chosen system as
part of the paid rollout. Keep customer charges, applicable taxes, Energy
liabilities/revenue, provider fees, refunds and bank payouts separate. The
accountant must be able to trace every aggregate back to original transactions.

Merit or another accounting adapter does not by itself establish coverage of
foreign tax registrations and returns. Arrange that coverage separately.

---

## Accounting provider abstraction

Selqiro should not hardcode only Merit.

Future accounting providers may include:

- Merit
- Directo
- Standard Books
- QuickBooks
- Xero
- local country systems
- Peppol / e-invoice systems when applicable to an opened market/customer

Architecture should support:

Accounting Provider
↓
Adapter
↓
Export / API sync

This keeps Selqiro flexible.

---

## Energy ledger

Energy ledger is mandatory.

Every Energy movement must be stored.

Transaction types:
- purchase
- spend
- refund
- recognition
- adjustment
- correction
- expiration later

Every transaction should include:

- wallet id
- billing entity id
- actor user id
- active identity id if relevant
- transaction type
- amount
- balance after
- reference type
- reference id
- created at
- description
- admin id if manual

Energy ledger must be reliable.

Do not silently edit balances.

---

## Payment records

Selqiro should store payment records separate from Energy transactions.

Payment record may include:

- payment provider
- provider payment id
- billing entity id
- wallet id
- amount paid
- currency
- Energy amount purchased
- status
- invoice id
- receipt url
- created at

Payment status should be synced from provider webhooks.

---

## Webhooks

Payment provider webhooks are required.

Example:

payment succeeded
↓
Selqiro verifies webhook
↓
creates payment record
↓
adds Energy transaction
↓
updates wallet balance

Never trust frontend alone for payment success.

Webhook confirmation is source of truth.

---

## Refunds

Refunds must be handled carefully.

If money is refunded, Energy may need to be removed or marked.

Refund should create transactions.

Example:
- refund payment
- reverse unused Energy if possible
- admin review if Energy already spent

Refund rules must be clear.

Do not create negative confusion for users.

---

## Failed payment

If payment fails:

- do not add Energy
- show clear message
- keep user in same flow if possible
- allow retry

If the user was reserving Today's Story, the reservation should not be confirmed until payment and Energy are successful.

---

## Today's Story billing

Today's Story can require significant Energy.

Rules:

- show Energy requirement before reservation
- show wallet balance
- allow add Energy and continue
- do not publish until payment/Energy/reservation conditions are met
- connect reservation to billing entity
- create Energy spend transaction
- provide invoice/receipt for Energy purchase
- provide reservation history for business records

---

## Discovery spending

Discovery spending should be traceable.

Business should later see:

- what was purchased
- when
- Energy spent
- placement
- region
- duration
- performance metrics later

This helps businesses understand value.

---

## Knowledge Gateway billing later

Knowledge Gateway may use external data providers.

User sees one Energy cost.

Selqiro internally covers:
- provider cost
- AI cost
- infrastructure
- margin

The user should not see raw provider costs.

Energy cost should be based on value delivered.

---

## Business reports

Businesses need clear reports.

Future business billing section may show:

- Energy balance
- Energy purchases
- Energy usage
- invoices
- receipts
- Today's Story reservations
- Discovery spend
- AI spend
- Knowledge spend later
- CSV export
- PDF documents

This should be easy to hand to accounting.

---

## Admin tools

Admin should see:

- payments
- failed payments
- Energy purchases
- Energy spend
- refunds
- manual adjustments
- billing entity details
- invoice references
- wallet history

Admins should not edit balances directly.

Admins create adjustments that are logged.

---

## Audit trail

All financial and Energy actions must be audit logged.

Important events:
- payment success
- payment failure
- refund
- Energy purchase
- Energy spend
- manual adjustment
- invoice generation
- billing entity change
- admin correction

Financial history must be explainable later.

---

## Staff permissions

Not every admin should access financial tools.

Possible permission groups:

- view payments
- refund payments
- adjust Energy
- view invoices
- manage billing entities
- export accounting data

Developer access should not automatically mean financial access.

---

## User experience

Payment UX should feel simple.

User should never think:

I lost my place.

If payment is needed during an action, payment should feel like a step inside the same flow.

Example:

Reserve Today's Story
↓
Need Energy
↓
Add Energy
↓
Return to reservation
↓
Confirm

---

## Launch scope

The marketplace can remain available without opening paid features. When paid
Energy features open, they require a complete payment, ledger, customer-document
and accounting-transfer flow for the supported markets. The current source-only
pricing preparation is not proof of any of those integrations.

The dated international billing record defines this boundary. It does not
require building an accounting system inside Selqiro or supporting every
optional accounting product at launch.

---

## Future scope

Integration roadmap; items needed for an opened paid market are release
requirements, not permission to postpone them:

- Stripe Checkout
- Stripe invoices
- Stripe Tax
- Energy packages
- subscription packages
- business billing profiles
- invoices list
- accounting export
- Merit integration
- other accounting providers
- e-invoice support
- VAT validation
- automatic bookkeeping sync

---

## What payments should feel like

Users should feel:

I know what I am buying.

Businesses should feel:

I can account for this properly.

Admins should feel:

Every transaction is traceable.

---

## Final rule

Selqiro should not build a bank or accounting system.

Selqiro should build a reliable Energy ledger and integrate with trusted payment and accounting systems.

---

## Launch-critical payment decision

Payment provider integration must be part of V2 Launch if paid Energy features are available.

Updated decision:

Energy purchases and payment confirmation are Launch-critical.

Launch should include:

- payment provider checkout or payment flow
- payment provider webhook
- Selqiro payment record
- Energy purchase transaction
- wallet balance update
- payment history
- receipt or invoice link
- admin payment visibility

Paid launch must minimize manual accounting work and allow a business to pay
for Energy and receive a usable document with the required billing/tax details.

---

## Minimum launch payment flow

Minimum required flow:

1. User chooses Energy package or needs Energy inside paid action.
2. Selqiro creates payment session with payment provider.
3. User pays.
4. Payment provider sends webhook.
5. Selqiro verifies webhook.
6. Selqiro creates payment record.
7. Selqiro creates Energy transaction.
8. Wallet balance is updated.
9. User can continue original action.

Frontend success alone is not enough.

Webhook is source of truth.

---

## Launch business payment document

For Launch, business users should be able to access at least:

- an invoice/receipt appropriate to the transaction and its applicable rules
- payment date
- payment amount
- currency
- Energy amount purchased
- required private billing details confirmed before document finalization

Structured accounting transfer and any applicable e-invoice requirement must
be addressed for the markets being opened. Further optional adapters can follow.

The launch requirement is:

Business can pay and obtain a usable document for accounting.

---

## Exact missing Energy payment

When a user is inside a paid action, Selqiro can create a payment for exactly the missing Energy amount.

Example:

Today's Story requires 5000 Energy.
Wallet has 1200 Energy.
Missing amount is 3800 Energy.

Selqiro may create payment for 3800 Energy.

This payment is linked to the original action.

Payment record should include:

- billing entity
- wallet
- actor user
- active identity
- Energy amount purchased
- money amount
- currency
- payment provider id
- reference to original paid action
- receipt or invoice link

After successful payment, the user returns to the original action.

---

## Package purchase vs action-based purchase

Package purchase:
User buys Energy from Energy page.

Action-based purchase:
User buys exactly missing Energy during a paid action.

Both create normal payment records and Energy purchase transactions.

The difference is UX context, not ledger structure.

---

## Locked launch payment UX wording

Final payment UX wording for launch:

Use:

Jätka turvalisse maksesse

This should lead to trusted payment provider checkout.

Do not present Selqiro as directly collecting card data.

Launch should not include a "save card" option unless payment provider handles it in a trusted and compliant way and the UX is intentionally enabled later.

For V2 Launch, keep payment simple and trust-focused.

Payment provider checkout handles payment.

Selqiro records:

- payment record
- Energy purchase transaction
- wallet balance update
- receipt or invoice link
- reference to original paid action when applicable

---

## Admin Energy adjustments and accounting

Admin Energy adjustments may affect accounting or business reporting.

Examples:

- goodwill Energy
- technical correction
- refund replacement
- fraud reversal
- recognition reward

Every adjustment must be traceable.

Admin adjustment should create:

- Energy transaction
- audit log entry
- optional support case reference

If the adjustment relates to a payment or invoice, the relation should be stored.

Do not change Energy balance without ledger history.

Business users should be able to see admin-added Energy in their Energy history, but internal admin notes remain private.
