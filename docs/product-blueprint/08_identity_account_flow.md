# Identity and Account Flow

## Launch decision — one selected profile

The [22.11.2026 account and profile contract](../architecture/account-model-lifecycle-20261122.md)
is the authority for launch: create one Auth login account, then choose one
personal OR business profile. Normal use has no flow for creating extra profiles. Existing
legacy test identities remain intact; their compatibility does not expand the
new user journey.

The [international billing plan](../architecture/international-billing-20261219.md)
keeps private payer information separate from the public profile. This is a
product/documentation contract, not evidence that onboarding for the first profile,
payments or welcome grants have been deployed.

## Purpose

Identity is one of Selqiro's core concepts.

A new user has one login account and selects one personal OR business profile.
The internal `identity_id` records who owns and performs public actions; users
do not need to manage additional identities in the normal launch flow.

Examples:

- personal seller
- small business
- garage
- transport service
- future brand identity

---

## Core principle

Account is private.

Identity is public.

The user logs in with an account.

The world sees the active public identity.

---

## Account

The account contains private ownership information.

Account-level data may include:

- email
- authentication
- language preference
- security settings
- selected profile ownership and preserved legacy identity associations
- payment ownership later
- admin role if applicable

The account is not what the marketplace mainly displays.

---

## Identity

Identity is the public actor inside Selqiro.

Identity may represent:

- a person
- a business
- a service provider
- a professional seller
- a future brand
- a future organization

Identity may own:

- listings
- services
- jobs later
- Brand Space
- messages
- follows
- store sections
- the Energy wallet attached to its internal `identity_id`

---

## Active identity

The active identity is the identity the user is currently acting as.

It must always be clear in the UI.

Example:

Acting as:
Example business

The active identity should be visible in the top navigation for logged-in users.

Email does not need to be constantly visible.

The active identity does.

---

## Identity switcher — legacy compatibility

The existing switcher serves accounts that already have multiple legacy
identities. The normal journey with one profile needs clear profile/account access,
not a chooser for adding another profile. Creation of additional profiles, member
management and ownership transfer require separate future scope.

Where legacy switching is available, show:

- active identity
- available existing identities
- identity type if useful
- account settings link

Switching identity should update:

- listings shown in My Space
- messages inbox
- store/Brand Space management
- follow state
- service management
- the Energy wallet read for the active identity

---

## Email visibility

Email is private account information.

It should not be shown constantly in the main UI.

It can be shown in:

- account settings
- identity switcher expanded menu
- security page
- admin tools

Public visitors should see identity name, not email.

---

## Public identity display

A public identity should show:

- display name
- avatar/logo
- short description
- location
- listings or services
- Brand Space if business
- trust signals when available

It should not expose private account details.

---

## Multiple identities — preserved legacy data

Existing legacy test data includes more than one identity under a login account.
The internal model continues to preserve those ownership links, public activity,
messages and wallet associations.

The launch decision to use one profile does not merge, migrate or delete these records.
This exception does not introduce normal creation of additional profiles. Any
future operation affecting a legacy account must make its scope explicit.

---

## Self-interaction rules

A user should not interact with their own identities as if they were separate people when it creates confusion.

Examples:

- cannot message own identity
- cannot block own identity
- cannot report own identity
- should not create dead-end conversations

Selqiro should show friendly messages instead of allowing confusing actions.

---

## Identity-based messaging

Messaging is identity-based.

Each active identity has its own inbox.

Where legacy identity switching is available, it should show conversations
belonging to the selected identity.

If a legacy user switches identity while a conversation is open, Selqiro should
return to the inbox list with the new context.

---

## Identity-based follow

Following should be identity-based.

Existing legacy identities under one account can retain independent follow
state. Their state must not conflict or be combined merely because the login
account is the same. This preserves existing data without adding a normal
flow for a second profile.

---

## Blocking

Blocking is account-level for safety.

If one identity blocks another user's account, blocking should protect all identities owned by that account from bypass attempts.

This prevents a blocked person from using another identity to bypass the block.

Block is stronger than follow.

---

## Reports

Reports should support identity context.

Report should know:

- reporter account
- reporter identity when available
- reported account
- reported identity when available
- reason
- details
- related object if any

This helps admin understand the exact situation.

---

## Brand Space

Business identity can have a Brand Space.

Brand Space is the public home of an identity.

It can show:

- overview
- products
- services
- jobs later
- Today's Story later
- contact
- knowledge later
- future commerce modules

A Brand Space should not be tied only to marketplace listings.

---

## Personal identity

Personal identity can be simpler.

It may show:

- public name
- listings
- location
- basic trust signals

Personal identity does not need full Brand Space modules unless enabled later.

---

## Identity lifecycle

Identity should support lifecycle states.

Possible future states:

- active
- hidden
- archived
- deleted

Deletion should be handled carefully.

In many cases, hiding or archiving is safer than hard delete.

Reason:

Identities may be linked to listings, messages, reports, follows, services and payments.

---

## Admin identity management

Admin should be able to view:

- identity name
- owner account
- listings count
- services count later
- followers
- reports
- plan/energy state later
- status
- created date

Admin actions later may include:

- hide identity
- restore identity
- review reports
- manage plan/energy adjustments
- verify business

All admin actions should be audit logged.

---

## Identity and Energy

The current repository [Energy foundation](../../supabase/migrations/20260817130000_add_energy_wallet_foundation.sql)
uses one wallet per `identity_id`, with paid, promotional and reserved balances
kept distinct. The normal launch account uses its selected profile's wallet;
legacy wallet associations remain unchanged.

Private billing information connects the financial payer to purchases and
documents. It does not create another public profile or require a shared account
balance. Any future change to the wallet model needs its own explicit design and scope.
See [Energy architecture](../architecture/energy.md) for the implementation boundary.

If welcome Energy is separately approved and implemented, eligibility for a single grant
belongs to the verified Auth account even though the credit goes to a profile's
wallet. Switching a legacy identity must not grant a second welcome entitlement.

---

## Identity and payments

The payment design records the correct private financial payer and the account
actor separately from public profile presentation. A private billing record is
not a second public profile. Invoices should show the correct payer details;
public display names and login details are not automatically legal billing data.

Business billing requires the applicable legal and tax details before paid
checkout is opened:

- company name
- registration number
- VAT number
- invoice address
- accounting export

Identity and billing may be related but should not be confused.

---

## Mobile behavior

On mobile, the selected profile and account access must remain visible or easily
accessible. Existing legacy switching should remain accessible where applicable.
A small profile chip in the header or menu is recommended; it need not imply
that a normal user can create another profile.

Example:

Example business

---

## Desktop behavior

On desktop, identity can be shown in the top-right area.

Example:

Messages
Notifications
Example business

The interface should feel calm and clear.

---

## What identity should feel like

The user should always feel:

I know who I am acting as.

The public should see:

A clear seller, business or brand identity.

The system should preserve:

private account ownership behind the scenes.

---

## Final rule

Normal launch use is one Auth login account and one selected personal OR
business profile. Existing legacy identities remain supported and preserved.
Every public action must clearly belong to its internal identity; private billing
records do not create additional public profiles.


## Aktiivse identiteedi lugemine — täpsustus 16.11.2026

Aktiivne ID tuleb profiles.active_identity_id väljast ja peab leiduma sama
konto get_my_identities vastuses. Identiteedi tüüp tuleb selle täpse rea
type väljast. Tüübita profiilivastus, nimi ega e-post ei tõenda eraisiku
või ettevõtte tüüpi. Profiili avalik nimi/pilt võib täiendada ainult sama
identity_id rida; profiilirea id ei ole identiteedi tunnus.

Konto ja aktiivne ID kontrollitakse lugemise piiril. Puuduva rea või
muutunud konteksti korral ei valita esimest identiteeti ega luua võltsitud
fallback-private tulemust. Kliendi tüüp ei asenda serveri omandi või
ettevõtteliikmesuse kontrolli. Täpne kasutuselevõtu piir on CURRENT_STATE.json-is.
