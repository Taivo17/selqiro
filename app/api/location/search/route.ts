/** Retired legacy provider proxy. No request-body read, network or cache write. */
export function POST() {
  return Response.json({error: "retired"}, {status: 410, headers: {"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"}});
}
