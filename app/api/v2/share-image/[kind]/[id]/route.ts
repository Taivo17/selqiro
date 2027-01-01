import { shareImageResponse } from "../../../../../../src/server/sharing/shareImageResponse";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request, context: {params: Promise<{kind: string; id: string}>}) {
  const {kind,id} = await context.params;
  return shareImageResponse(request,kind,id);
}
