// Trusted fixture driver only. A single transaction may remove the hold and
// insert its receipt. Close the real test client at one of two boundaries.
import assert from 'node:assert/strict';

export const confirmationModes=['acknowledged','before-commit','after-commit','lost-response'];

export function confirmationConnection(db,mode) {
  assert.ok(confirmationModes.includes(mode));
  const trace=[];
  async function connect() {
    const client=await db.connect();
    let writing=false,closed=false;
    const end=async()=>{
      if (!closed) {
        await client.end();
        closed=true;
      }
    };
    async function disconnect() {
      await end();
      trace.push('closed');
      throw Error('fixture_confirmation_disconnected');
    }
    return {end,async query(sql,...values) {
      if (closed) throw Error('fixture_closed');
      const commit=writing && sql==='COMMIT';
      if (commit && mode==='before-commit') return disconnect();
      const result=await client.query(sql,...values);
      if (sql.includes('DELETE FROM advertising_observation_private.destination_hold h') && result.rowCount===1)
        trace.push('deleted');
      if (sql.includes('INSERT INTO advertising_observation_private.confirmation_receipt') && result.rowCount===1) {
        trace.push('inserted');
        writing=true;
      }
      if (commit && result.command==='COMMIT') {
        trace.push('committed');
        // The driver observed COMMIT. Its caller gets no acknowledgement.
        if (mode==='after-commit') return disconnect();
      }
      return result;
    }};
  }
  return {
    database:{...db,connect},
    verify() {
      const expected=['deleted','inserted'];
      if (mode!=='before-commit') expected.push('committed');
      if (mode.endsWith('-commit')) expected.push('closed');
      assert.deepEqual(trace,expected);
      return trace;
    },
  };
}
