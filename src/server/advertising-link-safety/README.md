# Advertisement link reputation service

See `docs/architecture/advertising-link-safety-20261221.md` for the public contract,
boundaries, configuration and provider references.

| Module | Responsibility |
| --- | --- |
| `config.ts` | Explicit server-only enablement and key validation. |
| `target.ts` | Existing public HTTPS syntax plus obvious credential-key disclosure guard. |
| `provider.ts` | One bounded request to Google Web Risk Lookup; strict result validation. |
| `transport.ts` | Auth and the three allowlisted service-only SQL RPCs. |
| `service.ts` | Owner/admin binding, durable claim, saved target, provider and finish/readback. |
| `automatic.ts` | New-submission-only bounded Next after lifecycle. |
| `handler.ts` | Fixed action, same-origin authenticated bounded HTTP requests. |

Only a `claimed` job allows a provider call. A cached/existing job or failed claim
does not. Lost responses and request cancellation never cause an automatic retry.
Normal saved reads never contact Google. The service never fetches a destination
website, approves content, creates an order or changes an Energy balance.

The browser protocol is under `src/entities/advertising-link-safety/model/`.
Private UI state is under `src/features/advertising-link-safety/`. The SQL schema
and guarded release are under `supabase/releases/advertising-link-safety-v1/`.

Run the four `tests/advertising-link-safety/*.test.cjs` suites for synthetic
protocol/provider/server/client verification. They make no real provider calls.
The native SQL and browser suites document their own isolated boundaries.
