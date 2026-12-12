import {publicationAnnouncementPublicMediaHandler} from "../../../../../../../src/server/profile-announcements/publicMediaHandler";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(request: Request, context: {params: Promise<{announcementId: string; assetId: string}>}) {
  const handler = publicationAnnouncementPublicMediaHandler();
  if (!handler) return new Response(null, {status: 404, headers: {"Cache-Control": "private, no-store"}});
  const {announcementId, assetId} = await context.params;
  return handler(request, announcementId, assetId);
}
