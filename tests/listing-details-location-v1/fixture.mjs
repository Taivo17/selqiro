import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import * as base from '../offer-location-v1/listing-fixture.mjs';
import {retainedFunction} from '../../supabase/repairs/20261108_service_publication/tests/fixture.mjs';
export * from '../offer-location-v1/listing-fixture.mjs';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const owner = fs.readFileSync(path.join(root, 'supabase/releases/listing-publication-hosted-preview-v1/40_read_models_and_owner.sql'), 'utf8');
const price = fs.readFileSync(path.join(root, 'supabase/releases/listing-publication-hosted-preview-v1/10_price_core.sql'), 'utf8');
export const dependencies = [];
for (const [sql, name, args] of [
 [owner, 'public.lock_my_listing_basics_v1', 'text,uuid,boolean'],
 [owner, 'public.public_listing_detail_field_spec_v1', 'text[]'],
 [owner, 'public.public_listing_detail_values_v1', 'public.listings'],
 [price, 'public.listing_basics_search_text_v1', 'public.listings'],
]) {
 const declaration = retainedFunction(sql, name);
 const delimiter = /\bas\s+(\$[a-z_0-9]*\$)/i.exec(declaration);
 const start = delimiter.index + delimiter[0].length;
 const expected = declaration.slice(start, declaration.indexOf(delimiter[1], start));
 if ((await base.db.query('SELECT to_regprocedure($1)::text signature', [name + '(' + args + ')'])).rows[0].signature === null) {
  await base.db.exec(declaration);
  await base.db.exec('REVOKE ALL ON FUNCTION ' + name + '(' + args + ') FROM PUBLIC,anon,authenticated,service_role');
 }
 const observed = (await base.db.query('SELECT prosrc FROM pg_proc WHERE oid=$1::regprocedure', [name + '(' + args + ')'])).rows[0].prosrc;
 assert.equal(observed, expected, 'exact retained declaration ' + name);
 dependencies.push({signature: name + '(' + args + ')', sha256: crypto.createHash('sha256').update(expected).digest('hex')});
}
// Exact retained non-API definer grants survive the hosted close-public-functions
// block. Omitting these would make a misleading dependency catalogue baseline.
await base.db.exec(`
 GRANT EXECUTE ON FUNCTION public.lock_my_listing_basics_v1(text,uuid,boolean) TO selqiro_listing_price_writer_v1;
 GRANT EXECUTE ON FUNCTION public.listing_basics_search_text_v1(public.listings) TO selqiro_listing_final_writer_v1;
`);
export async function applyDetails() {
 await base.db.exec(fs.readFileSync(path.join(root, 'supabase/releases/listing-details-location-v1/changes.sql'), 'utf8'));
}
export async function readDetails(id, user = base.actors.owner, identity = base.actors.ownerIdentity) {
 return base.call(user, 'get_my_listing_details_v1', [String(id), identity, user]);
}
export async function saveDetails(id, baseline, changes = {}, location = {action: 'keep'},
 user = base.actors.owner, identity = base.actors.ownerIdentity, key = crypto.randomUUID()) {
 return base.call(user, 'save_my_listing_details_v1', [String(id), identity, user, key, baseline, changes, location]);
}
