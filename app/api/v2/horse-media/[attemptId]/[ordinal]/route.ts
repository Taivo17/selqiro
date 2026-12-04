import { publicMediaRoute } from "../../../../../../src/server/listing-publication/final/publicMediaRoute";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request, context: { params: Promise<{ attemptId: string; ordinal: string }> }) {
  return publicMediaRoute("horse_offer", request, context);
}
