/** Retired first-result geocoder. A free-text city is not a trusted selection. */
export function POST() {
  return Response.json({error: "retired"}, {status: 410, headers: {"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"}});
}
