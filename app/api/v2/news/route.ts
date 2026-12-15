import {profileNewsHandler} from "../../../../src/server/profile-news/handler";
import {newsJson} from "../../../../src/server/profile-news/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export async function POST(request: Request) {
  return profileNewsHandler()?.(request) ?? newsJson({error: "release_unavailable"}, 503);
}
