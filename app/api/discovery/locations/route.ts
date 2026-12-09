import { discoveryLocationHandler, discoveryLocationUnavailableResponse } from "../../../../src/server/discovery-location/handler";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request: Request) {
  const handler = discoveryLocationHandler();
  return handler ? handler(request) : discoveryLocationUnavailableResponse();
}
export async function POST(request: Request) {
  const handler = discoveryLocationHandler();
  return handler ? handler(request) : discoveryLocationUnavailableResponse();
}
