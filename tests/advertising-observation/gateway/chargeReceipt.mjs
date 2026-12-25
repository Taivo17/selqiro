// Both synthetic request types share the installed direct lookup counter.
export async function lockedBudget(client) {
  // Lock first, then sample the UTC day. The installed trigger charges the
  // same counter as direct requests and rejects a crossing of UTC midnight.
  const [budget] = (await client.query(`
    SELECT utc_day::text AS day, reservations AS used
    FROM advertising_link_safety_private.lookup_budget WHERE singleton FOR UPDATE
  `)).rows;
  return budget;
}

export async function charged(client,budget,row,kind) {
  // A disabled or missing trigger must not authorize even a simulated lookup.
  const receipt = await client.query(`
    SELECT 1 FROM advertising_link_safety_private.lookup_budget
    WHERE singleton AND utc_day = DATE '1970-01-01' + ($1::bigint / 86400000)::integer
      AND utc_day >= $2::date AND reservations = CASE WHEN utc_day = $2::date THEN $3::integer+1 ELSE 1 END
      AND advertising_observation_private.account_receipt($5,$4)
  `,[row.created_at,budget.day,budget.used,row.check_id,kind]);
  return receipt.rowCount === 1;
}
