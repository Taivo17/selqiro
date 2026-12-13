import assert from 'node:assert/strict';
import {read} from './fixture.mjs';

// Add the retained inbound FK topology missing from the older focused media
// fixture. Hard deletion must execute the real CASCADE/SET NULL behaviors.
export async function legacyFoundation(db) {
  const baseline = read('supabase/migrations/20260722173530_baseline_20260722.sql');
  for (const name of ['ai_category_corrections','listing_boosts','listing_translations','reports']) {
    if ((await db.query('SELECT to_regclass($1) value', ['public.' + name])).rows[0].value) continue;
    const start = baseline.indexOf('CREATE TABLE IF NOT EXISTS "public"."' + name + '" (');
    assert(start >= 0, name);
    const end = baseline.indexOf('\n);', start) + '\n);'.length;
    await db.exec(baseline.slice(start,end));
    const primary = new RegExp('ALTER TABLE ONLY "public"\\."' + name + '"\\s+ADD CONSTRAINT "[^"\\n]+" PRIMARY KEY[^;]+;').exec(baseline);
    assert(primary, name); await db.exec(primary[0]);
  }
  const foreignKeys = [...baseline.matchAll(/ALTER TABLE ONLY "public"\."([^"\n]+)"\s+ADD CONSTRAINT "([^"\n]+)" FOREIGN KEY[^;]+REFERENCES "public"\."listings"\("id"\)[^;]+;/g)];
  assert.equal(foreignKeys.length,8);
  for (const [statement, table, name] of foreignKeys) {
    const found = (await db.query('SELECT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid=$1::regclass AND conname=$2) value', ['public.'+table,name])).rows[0].value;
    if (!found) await db.exec(statement);
  }
  await db.exec(read('supabase/releases/offer-location-v1/02_listing.sql'));
  await db.exec(read('supabase/releases/listing-offer-terms-v1/01_terms.sql'));
  // Restore the retained trigger names instead of serializing a fixture alias
  // into a release guard. Its function body and row timing are already exact.
  await db.exec('ALTER TRIGGER fixture_price_guard ON public.listings RENAME TO trg_listing_price_guard_v2');
  const prices = read('supabase/releases/listing-publication-hosted-preview-v1/10_price_core.sql');
  const trigger = /CREATE TRIGGER trg_listing_price_truncate_guard_v2[^;]+;/.exec(prices);
  assert(trigger); await db.exec(trigger[0]);
}
