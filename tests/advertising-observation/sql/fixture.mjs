// Disposable native fixture only. No bridge or EXECUTE grant in the candidate.
// Simulate the trusted server context expected by require_service and require_admin.
// The test setting is synthetic. No API credentials, DNS, HTTP or provider calls.
export async function installTestBridge(db) {
  for (const [action, length] of [['take', 6], ['read', 7]]) {
    const fn = 'public.observation_' + action;
    const signature = fn + '(' + Array(length).fill('uuid').join(',') + ')';
    const args = Array.from({length}, (_,i) => '$' + (i + 1)).join(',');
    await db.exec(`
      CREATE FUNCTION ${signature} RETURNS jsonb
      LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $fixture$
        SELECT advertising_observation_private.${action}(${args},
          coalesce(current_setting('fixture.lookup_enabled',true),'on')='on')
      $fixture$;
      REVOKE ALL ON FUNCTION ${signature} FROM PUBLIC, anon, authenticated;
      GRANT EXECUTE ON FUNCTION ${signature} TO service_role;
    `);
  }
}
