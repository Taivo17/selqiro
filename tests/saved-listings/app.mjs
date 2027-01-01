import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
/* Local Next.js production build. Never forward a request to a hosted service. */
const {createServer} = require("node:http");
const {jwt,I,origin,project,root} = require("../helpers/jobs-public-loader.cjs");
const ref = new URL(project).hostname.split(".")[0];
Object.assign(process.env, {NEXT_TELEMETRY_DISABLED:"1",NODE_ENV:"production",VERCEL:"1",VERCEL_ENV:"production",
  VERCEL_URL:new URL(origin).hostname, SELQIRO_V2_APP_ORIGIN:origin,SELQIRO_V2_HOSTED_PROJECT_REF:ref,SELQIRO_V2_HOSTED_INSTANCE_ID:I,
  SELQIRO_V2_HOSTED_REGION:"eu-central-1",SELQIRO_V2_S3_ACCESS_KEY_ID:"example",SELQIRO_V2_S3_SECRET_ACCESS_KEY:"example",
  SELQIRO_V2_HOSTED_PORTAL:"v1",NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL:"v1",NEXT_PUBLIC_SUPABASE_URL:project,
  NEXT_PUBLIC_SUPABASE_ANON_KEY:jwt("anon"),SUPABASE_SERVICE_ROLE_KEY:jwt("service_role")});
const host = "127.0.0.1";
export default async function localPortal(publicDetail) {
  const localFetch = global.fetch;
  global.fetch = async (input) => {
    const url = typeof input === "string" ? input : input.url || String(input);
    if(url.startsWith("http://127.0.0.1:")) return localFetch(input);
    if (url === project+"/rest/v1/rpc/get_selqiro_hosted_preview_readiness_v1") return Response.json({
      schema_version:1,scope:"hosted-preview-v1",storage_contract:"supabase-s3-session-v1",cleanup_mode:"held",project_ref:ref,
      release_id:"listing-publication-hosted-preview-v1",instance_id:I,enabled:true,actor_user_id:null,actor_allowed:false});
    if (url === project+"/rest/v1/rpc/get_public_listing_detail_v1") return Response.json(publicDetail);
    throw Error("not_local");
  };
  const app = require("next")({dev:false,dir:root,hostname:host});
  const handle = app.getRequestHandler();
  await app.prepare();
  const server = createServer((req,res) => {
    if(req.method!=="GET" || !/^\/(?:v2\/(?:listing\/206|my-area)(?:\?|$)|_next\/static\/)/.test(req.url)) {
      res.writeHead(404); res.end(); return;
    }
    return handle(req,res);
  });
  await new Promise(resolve => server.listen(0,host,resolve));
  return { url:"http://"+host+":"+server.address().port, fetch:localFetch, close:async()=>{
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
    await app.close();
    global.fetch=localFetch;
  }};
};
