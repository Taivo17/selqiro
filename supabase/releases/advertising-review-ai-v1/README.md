# Private multilingual advertising review assistance

This guarded release extends the accepted manual-review installation at commit `7d8ab0c6106770763e224f6d7c6b4494d3a184b9`. It adds three tables in `advertising_review_ai_private` and eight service-only public RPCs. Existing v1 review bodies and JSON, draft catalog, storage permissions, administration membership and user rows are unchanged.

## Stored data and decisions

- `review_metadata` binds the advertiser-selected communication language to the first submitted review. Legacy reviews retain null language. Country never supplies a language.
- `command_bindings` binds the exact v2 command envelope, including communication language or correction source/recipient wording, to the existing idempotent command id.
- `jobs` stores a bounded analysis or translation result, the authenticated actor, exact review version, draft revision, image-inclusive snapshot digest, policy version and configured model. It stores no API keys, prompts, source images or raw provider errors.

Approval through v2 takes no explanation. A correction can retain the exact source explanation, source language, translated recipient wording and target language atomically with the decision. The old `reason` remains the exact recipient-facing text. Replaying a request with changed source or translation conflicts. A translation target must agree with the explicit communication language when present.

AI RPCs cannot change a review status or activate an advertisement. They cannot fetch the destination website, spend Energy, open a paid period or publish content. Human manual review remains available if the provider is disabled, unavailable or limited.

## Provider admission and unknown outcomes

The server reserves a `running` job in a committed RPC before any provider I/O. Claim ids are request ids. A duplicate request or matching in-flight analysis returns `existing` and must never start another provider call. Claim reservations serialize across concurrent requests. Admission caps are 100 globally per UTC day, 20 per actor account per UTC day, two analyses per review/version/policy and ten compositions per review/reviewer. Failed jobs count toward caps.

After 90 seconds, a still-running job displays `failed/interrupted`; its durable reservation remains running. Time expiry never grants a replacement provider attempt. A lost provider or database acknowledgment therefore cannot silently charge again. An exact late finish may still complete. Known finalized failures allow only the bounded subsequent attempt.

Claim, finish and read revalidate active account/profile/identity membership, administrator authorization where applicable, and the saved review. A changed draft/image/scope/radius makes a late result stale and discards its result payload. Revoked actors cannot attach a result. Completed payloads are immutable and can replay only with an identical finish envelope.

## Local verification and catalog sealing

Use the existing isolated native PostgreSQL 17.6 runtime; no hosted database or AI provider is used:

```sh
ADVERTISING_NATIVE_PG_RUNTIME=/absolute/path/to/sql-runtime/node_modules node tests/advertising-review-ai/sql/capture.mjs --write
ADVERTISING_NATIVE_PG_RUNTIME=/absolute/path/to/sql-runtime/node_modules node --test tests/advertising-review-ai/sql/*.test.mjs
```

The capture first independently matches the entire prior accepted decision catalog. The new catalog includes that retained surface and the whole new private namespace. `preflight.sql`, `apply.sql` and `verify.sql` have exact before/after pins. Apply takes retained draft/review and AI advisory locks, rejects unknown baselines, commits once, then performs a read-only confirmation. The installation runner must also run an independent verifier connection. Installation does not enable the AI provider; deployment configuration remains an explicit separate step.

`cli-pin.json` and the established receipt shape remain compatible with the existing guarded runner. The historical `news_verified` receipt field means the full private review catalog matches this sealed release; it does not imply publication.
