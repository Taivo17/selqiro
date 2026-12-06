/** One ordinary-publication status read, including authentication and gates.
 * These are ceilings, not delays. A response settles immediately. The browser
 * must not abandon an otherwise permitted RPC merely because its gates took time.
 * No deadline establishes that PostgreSQL has stopped or a write rolled back. */
const browserSessionMs = 15_000;
const serverAuthMs = 10_000;
const serverReadinessMs = 10_000;
const rpcMs = 10_000;
const transportMarginMs = 5_000;
const httpMs = serverAuthMs + serverReadinessMs + rpcMs + transportMarginMs;

export const PUBLICATION_STATUS_READ_BUDGET = Object.freeze({
  browserSessionMs, serverAuthMs, serverReadinessMs, rpcMs, httpMs,
  totalMs: browserSessionMs + httpMs + transportMarginMs,
  automaticCooldownMs: 10_000,
});
