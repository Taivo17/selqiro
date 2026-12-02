// Disposable local PostgreSQL transport for the retained fixture's PGlite API.
// Every SQL statement still executes on native PostgreSQL; no provider connection.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(process.env.SELQIRO_TEST_RUNTIME + '/package.json');
const {Client} = require('pg');
export class PGlite {
 static async create() {
  const port = Number(process.env.SELQIRO_LISTING_DETAILS_TEST_PORT);
  assert(Number.isInteger(port) && port > 1024 && port < 65536, 'explicit local test port');
  const client = new Client({host: '127.0.0.1', port, user: 'postgres', database: 'selqiro_listing_details_fixture'});
  await client.connect();
  const row = (await client.query("SELECT current_database() name,current_setting('data_directory') directory")).rows[0];
  assert.equal(row.name, 'selqiro_listing_details_fixture');
  assert.equal(row.directory, process.env.SELQIRO_LISTING_DETAILS_TEST_DATA);
  const parameters = values => values?.map(value => Array.isArray(value)
    && (value.length === 0 || value[0] !== null && typeof value[0] === 'object') ? JSON.stringify(value) : value);
  return {
   query: (sql, values) => client.query(sql, parameters(values)),
   exec: async sql => { const result = await client.query(sql); return Array.isArray(result) ? result : [result]; },
   close: () => client.end(),
  };
 }
}
