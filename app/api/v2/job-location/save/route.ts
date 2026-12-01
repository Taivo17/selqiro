import { jobLocationHandler } from "../../../../../src/server/job-location/handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export async function POST(request: Request) {
  const handler = jobLocationHandler();
  return handler ? handler(request) : Response.json({error: "unknown"}, {status: 503, headers: {"Cache-Control": "private, no-store"}});
}
