# Energy Payment Flow

## Current launch scope — 19 December 2026

Normal launch uses one login account and one chosen individual OR business
public profile, as decided in
[Account lifecycle](../architecture/account-model-lifecycle-20261122.md).
Private billing details do not add another public profile or a profile picker.
Legacy test identities are preserved.

The accepted initial payment direction is EUR Stripe hosted Checkout with
cards and supported wallets. The operator and legal seller is the Estonian
company 4orBuy OÜ, registry code 11926396, VAT number EE102375840. The
international billing record holds the seller details and register corroboration;
invoice address, billing contact and payment-provider setup remain open.
Approved EUR prices include applicable VAT: 100 Energy costs 1 EUR in total,
and the minimum EUR purchase is 1 EUR. Checkout must not add VAT on top of that
approved final price or reduce the purchased units when separating included tax.
[International billing](../architecture/international-billing-20261219.md)
defines the current automation/document requirements and remaining tax and
provider decisions. The paid flow is not yet deployed.

[Featured paid opening](../featured-paid-opening.md) is authoritative for
approved prices and periods. Other package amounts and discounts in this
blueprint are illustrative, not approved launch commercial terms. AI remains
closed and other future capabilities are not added by this payment work.

The accepted package scope is only Selqiro's own highlighting and advertising.
VAT at package purchase is the preferred design when single-purpose voucher
conditions are met; known use alone is insufficient without known place of supply
and VAT treatment. The purchase document and tax record are linked to later
redemptions, which must not create another VAT charge for the same value.
Service revenue is accounted for separately as the service is delivered.
Paid and free promotional grants retain separate provenance. Other historical
capability examples below do not expand this package's permitted use.

## Purpose

Energy Payment Flow describes how users and businesses buy Energy Credits and use them for paid Selqiro capabilities.

Energy is used for optional value-added actions.

Examples:

- Today's Story
- featured discovery
- service highlighting
- temporary service location access
- future AI actions
- future Knowledge Gateway actions

---

## Core principle

The user should not lose context when Energy is missing.

If a user starts a paid action and does not have enough Energy, Selqiro should calculate the missing amount and allow the user to add Energy without restarting the action.

---

## Two Energy purchase modes

Selqiro should support two Energy purchase modes.

### 1. Package purchase

Used when the user opens the Energy page directly.

Example packages:

- Starter
- Professional
- Business

Larger packages can have a better Energy unit price.

Purpose:

Let users or businesses prepare Energy balance for future use.

---

### 2. Missing Energy purchase

Used when the user is inside a specific paid action.

Examples:

- reserving Today's Story
- highlighting a service
- highlighting a listing
- buying temporary service location access

Selqiro shows:

Required Energy
Current balance
Missing Energy

Then offers:

Add missing Energy and continue

This is the default option inside a paid action.

---

## Example: Today's Story

Business wants to reserve Today's Story.

Required Energy:
5000

Current balance:
1200

Missing:
3800

Selqiro should show:

Add 3800 Energy and continue

After payment:

- Energy is added to wallet
- required Energy is reserved or spent depending on moderation flow
- user returns to the same Today's Story reservation

The user should not need to start again.

---

## Optional larger package

When missing Energy is shown, Selqiro may also suggest a larger package.

Example:

Missing:
330 Energy

Options:

- Add exactly 330 Energy and continue
- Buy 500 Energy with better unit price

The user chooses.

Do not force larger packages when exact missing Energy is more appropriate.

---

## Minimum purchase

Very small payments may not be practical.

Selqiro may define a minimum Energy purchase amount.

Example:

If missing Energy is very small, Selqiro may say:

The approved EUR minimum purchase is 1 EUR, corresponding to 100 Energy at
the approved base price. If the missing amount is smaller, show the actual
purchase amount and resulting balance before payment.

This prevents tiny payment transactions.

Keep the threshold configurable and versioned; do not silently change the
approved launch minimum. Tax-inclusive/exclusive price treatment is still
an open decision under the international billing record.

---

## Naming

Do not call this "custom amount" in the main UX.

Better wording:

- Add missing Energy
- Add required Energy
- Fill missing balance
- Lisa puuduv Energy

Reason:

The user should not calculate manually.

Selqiro calculates the missing Energy automatically.

---

## Reserve vs spend

Energy behavior depends on the paid action.

### Immediate activation

If the paid action can activate immediately, Energy can be spent immediately.

Example:

Listing highlight starts immediately.

Flow:

Energy spent
Highlight active

### Moderated action

If the paid action needs moderation, Energy should be reserved first.

Example:

Today's Story may require review.

Flow:

Energy reserved
Content sent to review
If approved:
Energy spent
Story active

If rejected:
Energy released or refunded
User may correct content if policy allows

This is fair and protects trust.

---

## Payment provider

Selqiro should not collect card data directly.

Payment should happen through trusted payment provider.

Launch target:

- payment provider checkout
- webhook confirmation
- payment record
- Energy transaction
- wallet balance update
- receipt or invoice link

Webhook confirmation is source of truth.

Frontend success alone is not enough.

---

## Business billing

When a business buys Energy, purchase must connect to the correct billing entity.

The user sees the account's chosen public profile and confirms the private
legal billing details needed for this purchase. Normal launch does not offer
additional profiles or a choice between multiple profile wallets.

The invoice uses the legal payer's name and billing address, which may differ
from the profile's public display name and public location. Legacy test
identities stay separate; this flow does not merge or delete them.

---

## User experience

The flow should feel like one continuous action.

Bad:

User starts reservation.
Energy missing.
User is sent elsewhere.
User returns and must start over.

Good:

User starts reservation.
Energy missing.
Selqiro shows missing Energy.
User pays.
User returns to same reservation.
Reservation continues.

---

## Final rule

Energy page uses packages.

Paid action flow uses automatically calculated missing Energy.

The user should always understand:

- how much Energy is required
- how much they have
- how much is missing
- what happens after payment

---

## Final launch UX wording decisions

Energy Payment Flow visual direction is accepted for V2 Launch.

Final wording decisions:

### Payment button

Use:

Jätka turvalisse maksesse

Instead of:

Ava makse

Reason:

The user should clearly understand that payment happens in a secure payment provider environment.

---

### Card data

Selqiro does not collect or store card data.

Launch payment should use trusted payment provider checkout.

The UI should clearly communicate:

Payment is handled securely by payment provider.

Selqiro does not store card details.

---

### Refund wording

Avoid harsh refund wording.

Do not say:

Energy cannot be refunded after use.

Better wording:

If Energy has already been used for an active service, refund may not always be possible.

Reason:

This is more fair, more human and leaves room for support decisions.

---

### Today's Story reservation wording

For moderated paid actions, especially Today's Story, use clear reserve wording.

Recommended text:

Energy is reserved until the review decision.

If approved:
Energy is spent and the story becomes active.

If rejected:
Energy is released or refunded according to policy.

---

## Final launch decision

Energy Payment Flow is locked for launch as:

1. User starts paid action.
2. Selqiro checks required Energy.
3. If Energy is missing, Selqiro calculates missing Energy.
4. User can add missing Energy and continue.
5. A larger package may be offered under separately approved pricing; no
   volume discount is approved by this flow description.
6. Payment happens through trusted payment provider.
7. Webhook confirms payment.
8. Energy is added to wallet.
9. User returns to the same action.
10. Energy is spent or reserved depending on the action.

This flow should not be redesigned unless implementation exposes a major issue.

---

## V2 Energy page wording refinement

The V2 Energy page structure is accepted.

Small wording decisions:

- Missing Energy block should be contextual.
- Use wording like "Kui Energy’t jääb puudu" rather than making it look like a normal always-active Energy page action.
- Reserved Energy should be shown when there is an active reserved action.
- User-facing Energy page should not use admin-facing wording like "Admin adjustment".
- Use user-facing wording such as "Selqiro tugi", "Parandused" or "Preemiad".

User should understand:

- Energy packages can be bought normally.
- Missing Energy appears when continuing a paid action.
- Reserved Energy appears when something is waiting for review.
- Support-added Energy appears in history.

---

## Welcome Energy UX

New users may receive Welcome Energy.

User-facing name:

Tervitus Energy

Purpose:

Help the user try Selqiro paid features before buying Energy.

Illustrative wording:

Uue liituja kingitus — +N Energy

The latest suggested amount is 300 Energy, but it has not been approved or
granted. Earlier 100 Energy examples do not establish an entitlement. The
proposed welcome benefit is once per login account, not once per public
profile or private billing record, including legacy test accounts. The
claim rule and chosen wallet need server enforcement before activation.

This should appear in Energy history.

The Energy page can mention Welcome Energy as an onboarding benefit.

Important:

Welcome Energy is not cash.

It is a Selqiro platform credit.

It can be used to test value-added features such as highlighting.

---

## Welcome Energy and conversion

Welcome Energy should help users understand the value of Energy.

Flow:

New user joins.
Selqiro grants Welcome Energy.
User tries a small paid feature.
User sees whether it works.
When Energy is used, user may buy more.

This supports revenue without forcing payment before the user understands the benefit.
